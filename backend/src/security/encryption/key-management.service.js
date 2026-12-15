'use strict';

const crypto = require('crypto');
const { getMessageEncryptionKey, isProduction } = require('../../config/env');
const { KEY_LENGTH_BYTES } = require('./encryption.types');

function getActiveKeyId() {
    const raw = String(process.env.ENCRYPTION_KEY_VERSION || 'k1').trim();
    return /^[a-zA-Z0-9_-]{1,16}$/.test(raw) ? raw : 'k1';
}

function getMasterSecretSource() {
    const dedicated = String(process.env.ENCRYPTION_MASTER_KEY || '').trim();
    if (dedicated) {
        return { secret: dedicated, source: 'ENCRYPTION_MASTER_KEY', configured: true };
    }
    const msgKey = String(process.env.MESSAGE_ENCRYPTION_KEY || '').trim();
    if (msgKey) {
        return { secret: msgKey, source: 'MESSAGE_ENCRYPTION_KEY', configured: true };
    }
    const fallback = getMessageEncryptionKey();
    return {
        secret: String(fallback),
        source: process.env.JWT_SECRET ? 'JWT_SECRET_DERIVED' : 'EPHEMERAL_RUNTIME',
        configured: Boolean(process.env.JWT_SECRET)
    };
}

function deriveAes256Key(masterSecret, keyId, purpose = 'aes-256-gcm') {
    const envName = isProduction() ? 'production' : (process.env.NODE_ENV || 'development');
    const salt = Buffer.from(`xploitx-2027:${envName}:${keyId}`, 'utf8');
    const info = Buffer.from(`xploitx:${purpose}:${keyId}`, 'utf8');
    const derived = crypto.hkdfSync('sha256', Buffer.from(String(masterSecret), 'utf8'), salt, info, KEY_LENGTH_BYTES);
    return Buffer.from(derived);
}

function parsePreviousKeyMap() {
    const map = new Map();
    const raw = String(process.env.ENCRYPTION_PREVIOUS_KEYS || '').trim();
    if (!raw) return map;

    if (raw.startsWith('{')) {
        try {
            const parsed = JSON.parse(raw);
            for (const [keyId, secret] of Object.entries(parsed)) {
                if (/^[a-zA-Z0-9_-]{1,16}$/.test(keyId) && typeof secret === 'string' && secret.trim()) {
                    map.set(keyId, secret.trim());
                }
            }
            return map;
        } catch {
            return map;
        }
    }

    for (const pair of raw.split(',')) {
        const idx = pair.indexOf(':');
        if (idx <= 0) continue;
        const keyId = pair.slice(0, idx).trim();
        const secret = pair.slice(idx + 1).trim();
        if (/^[a-zA-Z0-9_-]{1,16}$/.test(keyId) && secret) {
            map.set(keyId, secret);
        }
    }
    return map;
}

function getActiveKeyEntry() {
    const keyId = getActiveKeyId();
    const { secret } = getMasterSecretSource();
    return {
        keyId,
        key: deriveAes256Key(secret, keyId, 'aes-256-gcm')
    };
}

function getKeyEntryById(keyId) {
    const cleanId = String(keyId || '').trim();
    if (!cleanId) return null;

    const activeId = getActiveKeyId();
    const { secret } = getMasterSecretSource();
    if (cleanId === activeId) {
        return {
            keyId: activeId,
            key: deriveAes256Key(secret, activeId, 'aes-256-gcm')
        };
    }

    const previousKeys = parsePreviousKeyMap();
    if (previousKeys.has(cleanId)) {
        return {
            keyId: cleanId,
            key: deriveAes256Key(previousKeys.get(cleanId), cleanId, 'aes-256-gcm')
        };
    }

    return null;
}

function getLegacyV1KeyBuffer() {
    const rawKey = getMessageEncryptionKey();
    return crypto.createHash('sha256').update(String(rawKey).trim()).digest();
}

function computeSearchableHmac(value, purpose = 'lookup') {
    const clean = String(value || '').trim().toLowerCase();
    if (!clean) return '';
    const { secret } = getMasterSecretSource();
    const hmacKey = deriveAes256Key(secret, 'hmac-index', `blind-index:${purpose}`);
    return crypto.createHmac('sha256', hmacKey).update(`${purpose}:${clean}`).digest('hex');
}

function getKeyManagementStatus() {
    const { source, configured } = getMasterSecretSource();
    const previousKeys = parsePreviousKeyMap();
    return {
        algorithm: 'AES-256-GCM',
        kdf: 'HKDF-SHA256',
        activeKeyVersion: getActiveKeyId(),
        rotatedKeysAvailable: previousKeys.size,
        keySource: source,
        externalKeyConfigured: configured,
        environmentSeparated: true
    };
}

module.exports = {
    getActiveKeyId,
    getActiveKeyEntry,
    getKeyEntryById,
    getLegacyV1KeyBuffer,
    computeSearchableHmac,
    getKeyManagementStatus
};
