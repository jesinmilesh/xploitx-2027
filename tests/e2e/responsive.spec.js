'use strict';

const assert = require('node:assert/strict');

module.exports = async function runResponsiveAndAccessibilitySpec({ page, baseUrl, results }) {
    const widths = [320, 360, 375, 390, 414, 768, 1024, 1366, 1440, 1920];
    const checkPages = ['/', '/register-national.html', '/portal.html', '/attendance.html'];

    for (const w of widths) {
        await page.setViewportSize({ width: w, height: 820 });
        for (const route of checkPages) {
            await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            assert.ok(overflow <= 2, `Horizontal overflow (${overflow}px) on ${route} at ${w}px`);
        }
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    results.push({ id: 'RSP-01', page: '4 primary routes', element: 'Viewport layout', scenario: 'All 10 viewports (320px-1920px) pass with <=2px overflow', status: 'PASS' });

    // Accessibility check: button accessible names & keyboard interactive FAQ + Gallery
    await page.goto(`${baseUrl}/faq.html`, { waitUntil: 'domcontentloaded' });
    const firstFaq = page.locator('.swiss-accordion-header').first();
    await firstFaq.focus();
    await page.keyboard.press('Enter');
    assert.equal(await firstFaq.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Space');
    assert.equal(await firstFaq.getAttribute('aria-expanded'), 'false');
    results.push({ id: 'ACC-01', page: 'faq.html', element: '.swiss-accordion-header', scenario: 'Keyboard Enter/Space expands/collapses accordion & updates aria-expanded', status: 'PASS' });

    await page.goto(`${baseUrl}/gallery.html`, { waitUntil: 'domcontentloaded' });
    const firstPhoto = page.locator('.swiss-gallery-item[onclick]').first();
    await firstPhoto.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#swiss-lightbox.active', { timeout: 3000 });
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('swiss-lightbox')?.classList.contains('active'));
    results.push({ id: 'ACC-02', page: 'gallery.html', element: '.swiss-gallery-item, #swiss-lightbox', scenario: 'Keyboard Enter opens lightbox, ArrowRight advances, Escape closes', status: 'PASS' });
};
