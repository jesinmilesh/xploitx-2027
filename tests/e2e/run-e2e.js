'use strict';

const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { setupIsolatedAppEnvironment, createValidPngBuffer, findChromiumExecutable } = require('../helpers/testEnv');
const { generateBase32Secret, generateTotpCode } = require('../../backend/src/security/mfa');

async function runE2E() {
    const execPath = findChromiumExecutable(chromium);
    const mfaSecret = generateBase32Secret(20);
    const env = await setupIsolatedAppEnvironment({ mfaSecret });
    const { baseUrl, smtp, tmpDir } = env;

    const browser = await chromium.launch({
        executablePath: execPath,
        headless: true,
        args: ['--no-sandbox', '--disable-gpu']
    });

    const summary = {
        browser: path.basename(execPath),
        viewportsChecked: [],
        pagesVisited: [],
        localNetworkFailures: [],
        pageErrors: [],
        lifecycleStepsPassed: []
    };

    try {
        const context = await browser.newContext({
            viewport: { width: 1366, height: 800 },
            acceptDownloads: true
        });

        // Stub ONLY external third-party CDNs in isolated environment so local offline test never flakes on Google Fonts / external icons
        await context.route('**/*', (route) => {
            const url = route.request().url();
            if (url.startsWith(baseUrl) || url.startsWith('data:') || url.startsWith('blob:')) {
                return route.continue();
            }
            if (url.includes('fonts.googleapis.com') || url.includes('cdnjs.cloudflare.com') || url.includes('use.fontawesome.com')) {
                return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
            }
            if (url.includes('api.qrserver.com')) {
                return route.fulfill({ status: 200, contentType: 'image/png', body: createValidPngBuffer() });
            }
            return route.fulfill({ status: 200, contentType: 'text/plain', body: '' });
        });

        const page = await context.newPage();

        page.on('pageerror', (err) => {
            summary.pageErrors.push(err.message);
        });
        page.on('response', (res) => {
            const u = res.url();
            if (u.startsWith(baseUrl) && res.status() >= 500) {
                summary.localNetworkFailures.push(`${res.status()} ${u}`);
            }
        });

        // Auto-accept alert/confirm dialogs cleanly during Admin workflow
        page.on('dialog', async (dialog) => {
            if (dialog.type() === 'prompt') {
                await dialog.accept('Approved during E2E test');
            } else {
                await dialog.accept();
            }
        });

        // 1. Check all public pages load cleanly without JS exceptions
        const publicPaths = [
            '/', '/about.html', '/challenges.html', '/schedule.html', '/rules.html',
            '/leaderboard.html', '/gallery.html', '/prizes.html', '/faq.html',
            '/register.html', '/register-international.html', '/register-national.html',
            '/portal.html'
        ];
        for (const p of publicPaths) {
            await page.goto(`${baseUrl}${p}`, { waitUntil: 'domcontentloaded' });
            summary.pagesVisited.push(p);
        }
        assert.equal(summary.pageErrors.length, 0, `JS page errors detected: ${summary.pageErrors.join(' | ')}`);
        summary.lifecycleStepsPassed.push('All 13 public/portal HTML pages loaded cleanly with 0 JS exceptions');

        // 2. Verify homepage links & reduced motion handling
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
        const portalHref = await page.locator('footer a:has-text("Portal Login")').getAttribute('href');
        assert.equal(portalHref, '/portal.html', 'Homepage footer Portal Login link must route to /portal.html');
        const globeAnimName = await page.locator('.animate-float-globe').evaluate((el) => getComputedStyle(el).animationName);
        assert.equal(globeAnimName, 'none', 'Globe float animation must halt under prefers-reduced-motion: reduce');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        summary.lifecycleStepsPassed.push('Homepage footer link & prefers-reduced-motion verification passed');

        // 3. Responsive & horizontal overflow checks across all 12 mandated widths
        const viewports = [
            [320, 568], [360, 800], [375, 812], [390, 844], [414, 896], [430, 932],
            [768, 1024], [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]
        ];
        for (const [w, h] of viewports) {
            await page.setViewportSize({ width: w, height: h });
            for (const routePath of ['/', '/register.html', '/register-national.html', '/portal.html']) {
                await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded' });
                const overflow = await page.evaluate(() => {
                    return document.documentElement.scrollWidth - window.innerWidth;
                });
                assert.ok(overflow <= 2, `Horizontal overflow (${overflow}px) detected on ${routePath} at ${w}x${h}`);
            }
            summary.viewportsChecked.push(w);
        }
        await page.setViewportSize({ width: 1366, height: 900 });
        summary.lifecycleStepsPassed.push('All 12 responsive viewport widths (320x568-1920x1080) passed with <=2px horizontal overflow');

        // 4. International Interest Waitlist E2E
        await page.goto(`${baseUrl}/register-international.html`, { waitUntil: 'domcontentloaded' });
        await page.fill('#intlTeamName', 'E2E Global Knights');
        await page.fill('#intlLeaderName', 'Alice International');
        await page.fill('#intlCountry', 'Singapore');
        await page.fill('#intlEmail', 'alice.intl@xploitx.test');
        await page.fill('#intlDiscord', 'alice_e2e#0001');
        await page.click('#btn-submit-intl');
        await page.waitForSelector('#intl-success-msg:not(.hidden)', { timeout: 5000 });
        summary.lifecycleStepsPassed.push('International waitlist submission persisted via /api/international/interest');

        // 5. National Offline 5-Stage Registration Wizard E2E
        const leaderEmail = 'e2e.leader@xploitx.test';
        await page.goto(`${baseUrl}/register-national.html`, { waitUntil: 'domcontentloaded' });

        await page.fill('#teamName', 'XPLOITX E2E SQUAD');
        await page.fill('#leaderName', 'Karthik Raja');
        await page.fill('#leaderAge', '21');
        await page.fill('#leaderCollege', 'Prathyusha Engineering College');
        await page.selectOption('#leaderState', 'Tamil Nadu');
        await page.fill('#leaderCity', 'Tiruvallur');
        await page.fill('#leaderEmail', leaderEmail);
        await page.fill('#leaderPhone', '9840011223');

        const emailBefore = smtp.capturedEmails.length;
        await page.click('#btn-send-email-otp');
        await page.waitForSelector('#email-otp-input-row', { state: 'visible', timeout: 5000 });
        assert.ok(smtp.capturedEmails.length > emailBefore);
        const regOtp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;

        await page.fill('#emailOtpCode', regOtp);
        await page.click('#btn-verify-email-otp');
        await page.waitForSelector('#email-otp-verified-badge', { state: 'visible', timeout: 5000 });

        // Step 1 -> Step 2 (Squad Members)
        await page.click('#btn-step1-next');
        await page.waitForSelector('#step-3-content', { state: 'visible', timeout: 3000 });

        // Section 3: Same as Leader toggle & independent member fields + declarations
        await page.fill('#member_2_name', 'Divya Bharathi');
        await page.fill('#member_2_age', '20');
        await page.fill('#member_2_email', 'e2e.member2@xploitx.test');
        await page.fill('#member_2_phone', '9840011224');

        // Verify Same as Leader check syncs & locks org fields
        await page.check('#member_2_same_as_leader');
        assert.equal(await page.inputValue('#member_2_college'), 'Prathyusha Engineering College');
        assert.equal(await page.isDisabled('#member_2_state'), true);

        // Verify unchecking unlocks & keeps independent editability
        await page.uncheck('#member_2_same_as_leader');
        assert.equal(await page.isDisabled('#member_2_state'), false);

        // Re-check for synchronized squad test
        await page.check('#member_2_same_as_leader');

        // Mandatory Technical Readiness modal scroll & confirmation checkbox
        await page.click('#btn-open-tech-modal');
        await page.waitForSelector('#tech-readiness-modal:not(.hidden)', { timeout: 3000 });
        await page.evaluate(() => {
            const box = document.getElementById('tech-readiness-scroll-box');
            if (box) {
                box.scrollTop = box.scrollHeight;
                box.dispatchEvent(new Event('scroll'));
            }
            if (typeof window.handleTechReadinessScroll === 'function' && box) {
                window.handleTechReadinessScroll(box);
            }
        });
        await page.evaluate(() => window.closeTechReadinessModal());
        await page.waitForFunction(() => !document.getElementById('techReadinessConsent').disabled);
        await page.check('#techReadinessConsent');

        // Step 2 -> Step 3 (Review & Pay)
        await page.click('#btn-step2-next');
        await page.waitForSelector('#step-4-content', { state: 'visible', timeout: 3000 });

        // Section 3: UTR + PNG proof upload + Terms modal + CAPTCHA -> Confirmation
        assert.equal(await page.isDisabled('#submit-btn'), true);
        const pngFilePath = path.join(tmpDir, 'synthetic_upi_proof.png');
        fs.writeFileSync(pngFilePath, createValidPngBuffer());
        await page.fill('#utrNumber', 'E2EUTR4081929901');
        await page.setInputFiles('#paymentProof', pngFilePath);

        await page.click('#btn-open-terms-modal');
        await page.waitForSelector('#terms-modal:not(.hidden)', { timeout: 3000 });
        await page.evaluate(() => {
            const box = document.getElementById('terms-scroll-box');
            if (box) {
                box.scrollTop = box.scrollHeight;
                box.dispatchEvent(new Event('scroll'));
            }
            if (typeof window.handleTermsScroll === 'function' && box) {
                window.handleTermsScroll(box);
            }
        });
        await page.evaluate(() => window.closeTermsModal());
        await page.waitForFunction(() => !document.getElementById('termsConsent').disabled);
        await page.check('#termsConsent');

        const captchaPrompt = await page.locator('#captcha-question-display').innerText();
        const capMatch = captchaPrompt.match(/(\d+)\s*\+\s*(\d+)/);
        assert.ok(capMatch, `Could not parse CAPTCHA prompt: ${captchaPrompt}`);
        await page.fill('#captchaAnswer', String(Number(capMatch[1]) + Number(capMatch[2])));

        await page.waitForFunction(() => !document.getElementById('submit-btn').disabled, { timeout: 3000 });
        const [regHttpRes] = await Promise.all([
            page.waitForResponse((r) => r.url().includes('/api/auth/register-with-payment'), { timeout: 10000 }).catch(() => null),
            page.click('#submit-btn')
        ]);
        if (regHttpRes && !regHttpRes.ok()) {
            const errBody = await regHttpRes.text().catch(() => '');
            throw new Error(`Registration POST failed (${regHttpRes.status()}): ${errBody}`);
        }
        if (!regHttpRes) {
            const alertTxt = await page.locator('#reg-alert-text').innerText().catch(() => '');
            const utrErr = await page.locator('#err-utrNumber').innerText().catch(() => '');
            const proofErr = await page.locator('#err-paymentProof').innerText().catch(() => '');
            throw new Error(`Registration POST did not fire! alert="${alertTxt}" utrErr="${utrErr}" proofErr="${proofErr}"`);
        }

        await page.waitForSelector('#step-5-content', { state: 'visible', timeout: 10000 });
        const generatedTeamId = (await page.locator('#conf-team-id').innerText()).trim();
        assert.equal(generatedTeamId, 'XCTF-27-0001');
        const confStatus = (await page.locator('#conf-status-text').innerText()).trim();
        assert.match(confStatus, /Pending Manual Payment Verification/i);
        summary.lifecycleStepsPassed.push(`5-stage registration wizard created ${generatedTeamId} with Same-as-Leader, CAPTCHA, Email OTP & PNG proof`);

        // 6. Verify admin and attendance pages are separated (404 on registration site)
        const adminPageRes = await page.request.get(`${baseUrl}/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html`);
        assert.equal(adminPageRes.status(), 404);
        const attPageRes = await page.request.get(`${baseUrl}/attendance.html`);
        assert.equal(attPageRes.status(), 404);
        summary.lifecycleStepsPassed.push('Admin and attendance pages confirmed separated (404 on registration site)');

        // 7. Team Portal E2E (OTP Sign-In -> Encrypted Message)
        await page.goto(`${baseUrl}/portal.html?teamId=${encodeURIComponent(generatedTeamId)}`, { waitUntil: 'domcontentloaded' });
        assert.equal((await page.inputValue('#login-team-id')).trim(), generatedTeamId);
        await page.fill('#login-email', leaderEmail);

        const portalEmailBefore = smtp.capturedEmails.length;
        await page.click('#portal-send-otp-btn');
        await page.waitForSelector('#portal-otp-group:not(.hidden)', { timeout: 5000 });
        assert.ok(smtp.capturedEmails.length > portalEmailBefore);
        const portalOtp = smtp.capturedEmails[smtp.capturedEmails.length - 1].extractedOtp;

        await page.fill('#login-otp', portalOtp);
        await page.click('#login-submit-btn');
        await page.waitForSelector('#dashboard-section:not(.hidden)', { timeout: 8000 });
        summary.lifecycleStepsPassed.push('Team Portal OTP login and dashboard load passed');

        assert.equal(summary.localNetworkFailures.length, 0, `Local 5xx responses observed: ${summary.localNetworkFailures.join(', ')}`);
        assert.equal(summary.pageErrors.length, 0, `Page errors observed: ${summary.pageErrors.join(', ')}`);

        console.log(JSON.stringify({ ok: true, summary }, null, 2));
    } finally {
        await browser.close();
        await env.cleanup();
    }
}

runE2E().catch((err) => {
    console.error('E2E FAILED:', err);
    process.exit(1);
});
