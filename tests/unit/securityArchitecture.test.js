'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { setupIsolatedAppEnvironment, createValidPngBuffer } = require('../helpers/testEnv');
const { getSqliteDb } = require('../../backend/src/config/database');
const { findTeamById, findTeamByUTR, getTeamMembers } = require('../../backend/src/services/dataAccess');
const { generateCaptchaChallenge } = require('../../backend/src/security/captcha');
const { createEmailVerificationToken } = require('../../backend/src/services/otpService');
const { signSessionToken } = require('../../backend/src/security/secrets');
const {
    encryptString,
    decryptString,
    rotateEncryptedPayload,
    computeSearchableHmac,
    getKeyManagementStatus
} = require('../../backend/src/security/encryption');
const { validateOutboundUrl, isPrivateOrReservedIp } = require('../../backend/src/security/ssrf/ssrfGuard');
const { redactSensitiveText } = require('../../backend/src/security/audit-logging/auditLogger');
const { validateCookieCsrf } = require('../../backend/src/security/csrf/csrfProtection');

test('Centralized AES-256-GCM encryption, tamper detection, key rotation, and blind-index HMAC', () => {
    const plain = 'UTR9876543210XYZ';
    const cipher = encryptString(plain);
    assert.ok(cipher.startsWith('v2:k1:'), 'Expected versioned v2:k1: envelope');
    assert.equal(decryptString(cipher, { throwOnError: true }), plain);

    // Tamper ciphertext last byte -> must fail authentication tag verification
    const parts = cipher.split(':');
    const lastChar = parts[4].slice(-1);
    parts[4] = parts[4].slice(0, -1) + (lastChar === 'a' ? 'b' : 'a');
    assert.throws(() => decryptString(parts.join(':'), { throwOnError: true }));

    // Tamper auth tag -> must fail
    const tagParts = cipher.split(':');
    tagParts[3] = '00'.repeat(16);
    assert.throws(() => decryptString(tagParts.join(':'), { throwOnError: true }));

    // Key rotation: k1 -> k2 with k1 retained in ENCRYPTION_PREVIOUS_KEYS
    const prevMaster = process.env.ENCRYPTION_MASTER_KEY;
    const prevVersion = process.env.ENCRYPTION_KEY_VERSION;
    const prevMap = process.env.ENCRYPTION_PREVIOUS_KEYS;
    try {
        process.env.ENCRYPTION_MASTER_KEY = 'master-secret-k1-test-value-32bytes';
        process.env.ENCRYPTION_KEY_VERSION = 'k1';
        delete process.env.ENCRYPTION_PREVIOUS_KEYS;
        const k1Cipher = encryptString('sensitive-mfa-secret');
        assert.ok(k1Cipher.startsWith('v2:k1:'));

        process.env.ENCRYPTION_MASTER_KEY = 'master-secret-k2-test-value-32bytes';
        process.env.ENCRYPTION_KEY_VERSION = 'k2';
        process.env.ENCRYPTION_PREVIOUS_KEYS = 'k1:master-secret-k1-test-value-32bytes';

        assert.equal(decryptString(k1Cipher, { throwOnError: true }), 'sensitive-mfa-secret');
        const rotated = rotateEncryptedPayload(k1Cipher);
        assert.ok(rotated.startsWith('v2:k2:'));
        assert.equal(decryptString(rotated, { throwOnError: true }), 'sensitive-mfa-secret');
        assert.equal(getKeyManagementStatus().activeKeyVersion, 'k2');
    } finally {
        if (prevMaster === undefined) delete process.env.ENCRYPTION_MASTER_KEY;
        else process.env.ENCRYPTION_MASTER_KEY = prevMaster;
        if (prevVersion === undefined) delete process.env.ENCRYPTION_KEY_VERSION;
        else process.env.ENCRYPTION_KEY_VERSION = prevVersion;
        if (prevMap === undefined) delete process.env.ENCRYPTION_PREVIOUS_KEYS;
        else process.env.ENCRYPTION_PREVIOUS_KEYS = prevMap;
    }

    // Blind-index HMAC consistency
    const h1 = computeSearchableHmac('UTR123456', 'utr');
    const h2 = computeSearchableHmac(' utr123456 ', 'utr');
    assert.equal(h1, h2);
    assert.equal(h1.length, 64);
});

test('SSRF guard blocks loopback, private, and cloud metadata targets while allowing valid HTTPS URLs', async () => {
    assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
    assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
    assert.equal(isPrivateOrReservedIp('10.20.30.40'), true);
    assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
    assert.equal(isPrivateOrReservedIp('::1'), true);
    assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

    assert.equal((await validateOutboundUrl('http://169.254.169.254/latest/meta-data')).valid, false);
    assert.equal((await validateOutboundUrl('http://127.0.0.1:3000/api/health')).valid, false);
    assert.equal((await validateOutboundUrl('http://localhost/admin')).valid, false);
    assert.equal((await validateOutboundUrl('https://user:pass@example.com')).valid, false);
    assert.equal((await validateOutboundUrl('file:///etc/passwd')).valid, false);
    assert.equal((await validateOutboundUrl('https://example.com/sponsor')).valid, true);
});

test('Audit logger redacts Bearer JWTs, Brevo API keys, passwords, OTPs, and MongoDB URIs', () => {
    const sample = 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig key=xkeysib-abc12345 otp=123456 mongodb+srv://user:pass@cluster.mongodb.net/db';
    const redacted = redactSensitiveText(sample);
    assert.ok(!redacted.includes('eyJhbGciOiJIUzI1NiJ9'));
    assert.ok(!redacted.includes('xkeysib-abc12345'));
    assert.ok(!redacted.includes('123456'));
    assert.ok(!redacted.includes('user:pass@'));
});

test('CSRF double-submit validation enforces matching cookie and X-CSRF-Token header', () => {
    const csrfHex = 'a'.repeat(64);
    const badReq = {
        method: 'POST',
        headers: {
            cookie: `xploitx_csrf_token=${csrfHex}`,
            origin: 'http://localhost:3000'
        }
    };
    assert.equal(validateCookieCsrf(badReq, 'cookie'), false);

    const goodReq = {
        method: 'POST',
        headers: {
            cookie: `xploitx_csrf_token=${csrfHex}`,
            'x-csrf-token': csrfHex,
            origin: 'http://localhost:3000'
        }
    };
    assert.equal(validateCookieCsrf(goodReq, 'cookie'), true);
});

test('HTTP security headers, CSRF endpoint, and protected /api/security/status', async () => {
    const env = await setupIsolatedAppEnvironment();
    try {
        const csrfRes = await fetch(`${env.baseUrl}/api/auth/csrf-token`);
        assert.equal(csrfRes.status, 200);
        const csrfJson = await csrfRes.json();
        assert.ok(csrfJson.csrfToken && csrfJson.csrfToken.length === 64);
        assert.ok(csrfRes.headers.get('x-request-id'));
        assert.equal(csrfRes.headers.get('x-frame-options'), 'DENY');
        assert.equal(csrfRes.headers.get('x-content-type-options'), 'nosniff');
        assert.ok(csrfRes.headers.get('permissions-policy'));

        const secUnauth = await fetch(`${env.baseUrl}/api/security/status`);
        assert.equal(secUnauth.status, 401);

        const adminToken = signSessionToken({
            username: 'SuperAdmin',
            role: 'super_admin',
            scope: 'admin',
            mfaVerified: true
        }, '15m');
        const secAuth = await fetch(`${env.baseUrl}/api/security/status`, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        assert.equal(secAuth.status, 200);
        const secJson = await secAuth.json();
        assert.equal(secJson.success, true);
        assert.equal(secJson.posture.encryption.algorithm, 'AES-256-GCM');
        assert.equal(secJson.posture.controls.csrfDoubleSubmitAndOriginCheck, true);
        assert.equal(secJson.posture.controls.ssrfGuard, true);
    } finally {
        await env.cleanup();
    }
});

test('Registration and draft persistence encrypt sensitive fields in DB and decrypt cleanly on read', async () => {
    const env = await setupIsolatedAppEnvironment();
    try {
        // 1. Draft encryption at rest + decryption on GET
        const draftRes = await fetch(`${env.baseUrl}/api/registration/draft`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                track: 'offline',
                step: 2,
                formData: { teamName: 'CipherSquad', leaderEmail: 'cipher@pec.edu', secretNote: 'sensitive-draft-data' }
            })
        });
        assert.equal(draftRes.status, 200);
        const draftJson = await draftRes.json();
        assert.ok(draftJson.draftToken);

        const db = getSqliteDb();
        const rawDraft = await db.get('SELECT draft_data FROM registration_drafts WHERE draft_token = ?', [draftJson.draftToken]);
        assert.ok(rawDraft.draft_data.startsWith('v2:'), 'Draft data must be AES-256-GCM encrypted in DB');
        assert.ok(!rawDraft.draft_data.includes('sensitive-draft-data'));

        const getDraftRes = await fetch(`${env.baseUrl}/api/registration/draft/${draftJson.draftToken}`);
        assert.equal(getDraftRes.status, 200);
        const getDraftJson = await getDraftRes.json();
        assert.equal(getDraftJson.formData.secretNote, 'sensitive-draft-data');

        // 2. Full registration persistence: encrypted UTR, register_no, proof blob + HMAC duplicate UTR check
        const cap = generateCaptchaChallenge();
        const mathMatch = cap.question.match(/(\d+)\s*\+\s*(\d+)/);
        const answer = String(Number(mathMatch[1]) + Number(mathMatch[2]));
        const emailToken = createEmailVerificationToken('cipher.lead@pec.edu');
        const pngBuf = createValidPngBuffer();
        const utrPlain = 'UTR9988776655AA';
        const regNoPlain = '211423104099';

        const fd = new FormData();
        fd.append('teamName', 'Cipher Squad');
        fd.append('email', 'cipher.lead@pec.edu');
        fd.append('participationType', 'offline');
        fd.append('utrNumber', utrPlain);
        fd.append('captchaToken', cap.token);
        fd.append('captchaAnswer', answer);
        fd.append('emailVerificationToken', emailToken);
        fd.append('members', JSON.stringify([{
            name: 'Cipher Leader',
            age: 20,
            email: 'cipher.lead@pec.edu',
            phone: '9876543210',
            college: 'Prathyusha Engineering College',
            department: 'Cyber Security',
            year: '3rd Year',
            registerNo: regNoPlain,
            district: 'Tiruvallur',
            state: 'Tamil Nadu',
            country: 'India',
            role: 'LEADER',
            laptopAck: true,
            internetAck: true
        }]));
        fd.append('paymentProof', new Blob([pngBuf], { type: 'image/png' }), 'proof.png');

        const regRes = await fetch(`${env.baseUrl}/api/auth/register-with-payment`, {
            method: 'POST',
            body: fd
        });
        assert.equal(regRes.status, 201);
        const regJson = await regRes.json();
        assert.equal(regJson.success, true);
        assert.ok(regJson.teamId);

        // Verify raw SQLite rows are encrypted
        const rawTeam = await db.get('SELECT * FROM teams WHERE team_id = ?', [regJson.teamId]);
        assert.ok(rawTeam.transaction_id.startsWith('v2:'), 'transaction_id must be encrypted at rest');
        assert.ok(!rawTeam.transaction_id.includes(utrPlain));
        assert.match(rawTeam.transaction_id_hmac, /^[a-f0-9]{64}$/);

        const rawMember = await db.get('SELECT * FROM members WHERE team_db_id = ?', [rawTeam.id]);
        assert.ok(rawMember.register_no.startsWith('v2:'), 'register_no must be encrypted at rest');
        assert.ok(!rawMember.register_no.includes(regNoPlain));

        const rawBlob = await db.get('SELECT * FROM payment_proof_blobs WHERE team_id = ?', [regJson.teamId]);
        assert.ok(rawBlob.data_base64.startsWith('v2:'), 'payment proof blob must be encrypted at rest');

        // Verify dataAccess decrypts cleanly and UTR lookup works via HMAC blind index
        const loadedTeam = await findTeamById(regJson.teamId);
        assert.equal(loadedTeam.transaction_id, utrPlain);
        const dupByUtr = await findTeamByUTR(utrPlain);
        assert.equal(dupByUtr.team_id, regJson.teamId);
        const loadedMembers = await getTeamMembers(loadedTeam);
        assert.equal(loadedMembers[0].register_no, regNoPlain);

        // Verify authenticated download of encrypted proof blob returns original PNG bytes
        const portalToken = signSessionToken({
            type: 'team_portal',
            role: 'participant',
            team_id: regJson.teamId,
            team_db_id: String(rawTeam.id),
            member_id: String(rawMember.id),
            email: 'cipher.lead@pec.edu',
            name: 'Cipher Leader',
            member_role: 'LEADER'
        }, '15m');
        const dlRes = await fetch(`${env.baseUrl}${loadedTeam.payment_proof}`, {
            headers: { Authorization: `Bearer ${portalToken}` }
        });
        assert.equal(dlRes.status, 200);
        const dlBytes = Buffer.from(await dlRes.arrayBuffer());
        assert.equal(Buffer.compare(dlBytes, pngBuf), 0);
    } finally {
        await env.cleanup();
    }
});
