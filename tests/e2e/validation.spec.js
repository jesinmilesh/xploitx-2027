'use strict';

const assert = require('node:assert/strict');
const { VALID_SQUAD } = require('../fixtures/test-registration');

module.exports = async function runValidationSpec({ page, baseUrl, smtp, results }) {
    const email = 'validation.qa@xploitx.test';
    await page.goto(`${baseUrl}/register-national.html`, { waitUntil: 'domcontentloaded' });

    // 1. Submit button locked on empty form & defensive validation rejects without API request
    assert.equal(await page.isDisabled('#submit-btn'), true);
    await page.evaluate(() => window.handleFinalSubmit());
    await page.waitForSelector('#err-teamName.visible', { timeout: 3000 });
    assert.equal(await page.getAttribute('#teamName', 'aria-invalid'), 'true');
    assert.ok((await page.locator('#reg-alert-text').innerText()).length > 0);
    results.push({ id: 'VAL-01', page: 'register-national.html', element: '#submit-btn', scenario: 'Submit button locked on empty form & defensive validation rejects cleanly', status: 'PASS' });

    // 2. Whitespace-only & unsupported chars in Team Name + invalid age boundaries
    await page.fill('#teamName', '   ');
    await page.fill('#leaderAge', '14');
    await page.fill('#leaderEmail', 'not-an-email');
    await page.fill('#leaderPhone', '12345abcde');
    await page.evaluate(() => window.handleFinalSubmit());
    assert.ok(await page.locator('#err-teamName.visible').isVisible());
    assert.ok(await page.locator('#err-leaderAge.visible').isVisible());
    assert.ok(await page.locator('#err-leaderEmail.visible').isVisible());
    assert.ok(await page.locator('#err-leaderPhone.visible').isVisible());
    results.push({ id: 'VAL-02', page: 'register-national.html', element: 'Leader inputs', scenario: 'Whitespace team, age 14, bad email, alpha phone', status: 'PASS' });

    await page.fill('#teamName', '<script>evil</script>');
    await page.fill('#leaderAge', '66');
    await page.evaluate(() => window.handleFinalSubmit());
    assert.match(await page.locator('#err-teamName').innerText(), /unsupported/i);
    assert.match(await page.locator('#err-leaderAge').innerText(), /15/);
    results.push({ id: 'VAL-03', page: 'register-national.html', element: '#teamName, #leaderAge', scenario: 'Special chars / age > 65 validation parity', status: 'PASS' });

    // 3. Populate valid Leader details -> verify Terms consent stays blocked until scrolled
    await page.fill('#teamName', VALID_SQUAD.teamName);
    await page.fill('#leaderName', VALID_SQUAD.leaderName);
    await page.fill('#leaderAge', VALID_SQUAD.leaderAge);
    await page.fill('#leaderCollege', VALID_SQUAD.leaderCollege);
    await page.selectOption('#leaderState', VALID_SQUAD.leaderState);
    await page.fill('#leaderCity', VALID_SQUAD.leaderCity);
    await page.fill('#leaderEmail', email);
    await page.fill('#leaderPhone', VALID_SQUAD.leaderPhone);

    const beforeCount = smtp.capturedEmails.length;
    await page.click('#btn-send-email-otp');
    await page.waitForSelector('#email-otp-input-row', { state: 'visible', timeout: 5000 });
    assert.ok(smtp.capturedEmails.length > beforeCount);
    const otpCode = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;
    await page.fill('#emailOtpCode', otpCode);
    await page.click('#btn-verify-email-otp');
    await page.waitForSelector('#email-otp-verified-badge', { state: 'visible', timeout: 5000 });

    // Advance Step 1 -> Step 2 (Squad Members)
    await page.click('#btn-step1-next');
    await page.waitForSelector('#step-3-content', { state: 'visible', timeout: 3000 });

    // Technical Readiness & Terms gates blocked before opening modal + scrolling/checking
    assert.equal(await page.isDisabled('#techReadinessConsent'), true);
    assert.equal(await page.isDisabled('#termsConsent'), true);
    await page.click('#btn-step2-next');
    assert.ok(await page.locator('#err-techReadinessConsent.visible').isVisible());
    results.push({ id: 'VAL-04', page: 'register-national.html', element: '#termsConsent, #techReadinessConsent', scenario: 'Blocked progression without modal scroll & consent', status: 'PASS' });

    // 4. Same-as-Leader live sync on leader change + independent edit + duplicate member email check
    await page.check('#member_2_same_as_leader');
    assert.equal(await page.inputValue('#member_2_college'), VALID_SQUAD.leaderCollege);
    assert.equal(await page.isDisabled('#member_2_state'), true);

    // Go back to Step 1, edit leaderCollege, return to Step 2 and verify Member 2 synced!
    await page.click('#step-node-1');
    await page.waitForSelector('#step-1-content', { state: 'visible', timeout: 3000 });
    await page.fill('#leaderCollege', 'Anna University CEG');
    await page.click('#btn-step1-next');
    await page.waitForSelector('#step-3-content', { state: 'visible', timeout: 3000 });
    assert.equal(await page.inputValue('#member_2_college'), 'Anna University CEG');

    // Uncheck Same as Leader, edit Member 2 independently, verify Leader remains unchanged
    await page.uncheck('#member_2_same_as_leader');
    await page.fill('#member_2_college', 'MIT Chromepet');
    assert.equal(await page.inputValue('#leaderCollege'), 'Anna University CEG');
    results.push({ id: 'SAL-01', page: 'register-national.html', element: '#member_2_same_as_leader', scenario: 'Enable, live leader update sync, disable & independent edit', status: 'PASS' });

    // Duplicate email within squad check
    await page.fill('#member_2_name', VALID_SQUAD.member2Name);
    await page.fill('#member_2_age', VALID_SQUAD.member2Age);
    await page.selectOption('#member_2_state', 'Tamil Nadu');
    await page.fill('#member_2_city', 'Chennai');
    await page.fill('#member_2_email', email); // Same as leader!
    await page.fill('#member_2_phone', VALID_SQUAD.member2Phone);
    await page.click('#btn-open-tech-modal');
    await page.waitForSelector('#tech-readiness-modal:not(.hidden)', { timeout: 3000 });
    await page.evaluate(() => {
        const box = document.getElementById('tech-readiness-scroll-box');
        box.scrollTop = box.scrollHeight;
        if (typeof window.handleTechReadinessScroll === 'function') window.handleTechReadinessScroll(box);
    });
    await page.evaluate(() => window.closeTechReadinessModal());
    await page.waitForFunction(() => !document.getElementById('techReadinessConsent').disabled);
    await page.check('#techReadinessConsent');
    await page.click('#btn-step2-next');
    assert.ok(await page.locator('#err-member_2_email.visible').isVisible());
    results.push({ id: 'VAL-05', page: 'register-national.html', element: '#member_2_email', scenario: 'Reject duplicate member/leader email client-side', status: 'PASS' });
};
