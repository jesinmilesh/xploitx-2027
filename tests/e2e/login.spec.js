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

    // 2. Team Portal wrong OTP rejected cleanly + valid 2-step OTP login + Portal Requests filter buttons test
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

    // Test fixed filterRequestsList buttons on Requests tab
    await page.click('#sb-tab-requests');
    await page.click('#rf-pending');
    await page.click('#rf-approved');
    await page.click('#rf-rejected');
    await page.click('#rf-all');
    assert.match(await page.locator('#rf-all').getAttribute('class'), /bg-white/);

    // Click Team Portal Logout & verify session closes
    await page.click('button:has-text("Logout")');
    await page.waitForSelector('#login-section:not(.hidden)', { timeout: 5000 });
    results.push({ id: 'AUTH-02', page: 'portal.html', element: '#login-submit-btn, #rf-*, Logout', scenario: 'Portal OTP rejects wrong code, allows valid OTP, filters requests, logs out cleanly', status: 'PASS' });
};
