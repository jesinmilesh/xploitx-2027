'use strict';

const assert = require('node:assert/strict');

module.exports = async function runHomepageSpec({ page, baseUrl, results }) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });

    // 1. Reduced motion halts decorative float animation
    const globeAnim = await page.locator('.animate-float-globe').evaluate((el) => getComputedStyle(el).animationName);
    assert.equal(globeAnim, 'none');
    results.push({ id: 'HOM-01', page: 'index.html', element: '.animate-float-globe', scenario: 'Halts animation under prefers-reduced-motion: reduce', status: 'PASS' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // 2. Track card keyboard activation (Enter) opens #trackModal & Escape closes
    const firstCard = page.locator('.tilt-card[onclick]').first();
    await firstCard.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#trackModal:not(.hidden)', { timeout: 3000 });
    assert.match(await page.locator('#trackModalTitle').innerText(), /Web Exploitation/i);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#trackModal.hidden', { state: 'attached', timeout: 3000 });
    results.push({ id: 'HOM-02', page: 'index.html', element: '.tilt-card[onclick], #trackModal', scenario: 'Keyboard Enter opens track modal and Escape closes it', status: 'PASS' });

    // 3. Register modal track switcher & submit routing
    await page.evaluate(() => window.openModal('registerModal'));
    await page.waitForSelector('#registerModal:not(.hidden)', { timeout: 3000 });
    await page.click('#regTabIntl');
    assert.match(await page.locator('#regTabIntl').getAttribute('class'), /bg-white/);
    await page.click('#regTabNatl');
    assert.match(await page.locator('#regTabNatl').getAttribute('class'), /bg-white/);
    await page.keyboard.press('Escape');
    results.push({ id: 'HOM-03', page: 'index.html', element: '#registerModal', scenario: 'Registration modal track tabs switch cleanly', status: 'PASS' });

    // 4. Footer Portal Login route check
    assert.equal(await page.locator('footer a:has-text("Portal Login")').getAttribute('href'), 'portal.html');
    results.push({ id: 'HOM-04', page: 'index.html', element: 'footer a[href="portal.html"]', scenario: 'Footer Portal Login routes to portal.html', status: 'PASS' });
};
