'use strict';

const assert = require('node:assert/strict');
const { OPERATORS } = require('../fixtures/test-users');
const { generateTotpCode } = require('../../backend/src/security/mfa');

module.exports = async function runLoginSpec({ page, baseUrl, smtp, teamInfo, results }) {
    // 1. Unauthenticated access to private upload blocked (401) & separated admin/attendance routes return 404
    await page.goto(`${baseUrl}/portal.html?teamId=${encodeURIComponent(teamInfo.teamId)}`, { waitUntil: 'domcontentloaded' });
    const unauthProofRes = await page.evaluate(async () => {
        const u = await fetch('/uploads/XCTF-26-0001_sample.png');
        const a = await fetch('/api/admin/data');
        const att = await fetch('/api/attendance/login', { method: 'POST' });
        return { proofStatus: u.status, adminStatus: a.status, attStatus: att.status };
    });
    assert.equal(unauthProofRes.proofStatus, 401);
    assert.equal(unauthProofRes.adminStatus, 404);
    assert.equal(unauthProofRes.attStatus, 404);
    results.push({ id: 'AUTH-01', page: 'API AuthZ', element: '/uploads/*, /api/admin/data, /api/attendance/login', scenario: 'Unauthenticated user blocked from private upload (401) & separated admin/attendance routes return 404', status: 'PASS' });

    // 2. Verify Team ID & Email mismatch checks before OTP dispatch
    await page.fill('#login-team-id', 'XCTF-27-9999');
    await page.fill('#login-email', 'unknown.team@xploitx.test');
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#login-error-banner:not(.hidden)', { timeout: 5000 });
    assert.match(await page.locator('#login-error-text').innerText(), /Team not registered/i);
    assert.equal(await page.isVisible('#portal-otp-group'), false);

    await page.fill('#login-team-id', 'XCTF-27-9999');
    await page.fill('#login-email', teamInfo.email);
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#login-error-banner:not(.hidden)', { timeout: 5000 });
    assert.match(await page.locator('#login-error-text').innerText(), /Team ID is invalid/i);
    assert.equal(await page.isVisible('#portal-otp-group'), false);

    await page.fill('#login-team-id', teamInfo.teamId);
    await page.fill('#login-email', 'wrong.email@xploitx.test');
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#login-error-banner:not(.hidden)', { timeout: 5000 });
    assert.match(await page.locator('#login-error-text').innerText(), /Mail ID does not have a match/i);
    assert.equal(await page.isVisible('#portal-otp-group'), false);

    // 3. Team Portal wrong OTP rejected cleanly + valid 2-step OTP login
    await page.fill('#login-team-id', teamInfo.teamId);
    await page.fill('#login-email', teamInfo.email);
    const mailBefore = smtp.capturedEmails.length;
    await page.click('#portal-send-otp-btn');
    await page.waitForSelector('#portal-otp-group:not(.hidden)', { timeout: 5000 });
    const portalOtp = smtp.capturedEmails[mailBefore].extractedOtp;

    await page.fill('#login-otp', '999999');
    await page.click('#login-submit-btn');
    await page.waitForSelector('#login-error-banner:not(.hidden)', { timeout: 5000 });
    assert.match(await page.locator('#login-error-text').innerText(), /Invalid OTP/i);

    await page.fill('#login-otp', portalOtp);
    await page.click('#login-submit-btn');
    await page.waitForSelector('#dashboard-section:not(.hidden)', { timeout: 8000 });

    // Verify Team ID & member/slot counts match across header, sidebar, and mobile drawer
    assert.equal((await page.locator('#dash-team-id').textContent()).trim(), teamInfo.teamId);
    assert.equal((await page.locator('#sb-dash-team-id').textContent()).trim(), teamInfo.teamId);
    assert.equal((await page.locator('#mobile-team-id').textContent()).trim(), teamInfo.teamId);
    assert.equal((await page.locator('#mobile-drawer-team-id').textContent()).trim(), teamInfo.teamId);
    assert.equal(await page.locator('#sb-tab-messages').count(), 0);
    assert.equal(await page.locator('#sb-tab-announcements').count(), 0);
    assert.equal(await page.locator('#sb-tab-updates').count(), 0);
    assert.equal(await page.locator('#sb-tab-requests').count(), 0);
    assert.match((await page.locator('#sb-badge-roster').textContent()).trim(), /^\d+\/4$/);

    // Switch to My Team & Resources tabs cleanly
    await page.click('#sb-tab-roster');
    await page.waitForSelector('#tab-content-roster:not(.hidden)', { timeout: 3000 });
    await page.click('#sb-tab-resources');
    await page.waitForSelector('#tab-content-resources:not(.hidden)', { timeout: 3000 });

    // Click Team Portal Logout & verify session closes
    await page.click('button:has-text("Logout")');
    await page.waitForSelector('#login-section:not(.hidden)', { timeout: 5000 });
    results.push({ id: 'AUTH-02', page: 'portal.html', element: '#login-submit-btn, #sb-tab-*, Logout', scenario: 'Portal OTP rejects wrong code, syncs Team ID & counts, hides removed tabs, logs out cleanly', status: 'PASS' });
};
