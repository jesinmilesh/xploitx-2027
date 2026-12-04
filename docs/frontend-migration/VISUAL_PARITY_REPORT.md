# VISUAL PARITY REPORT (OLD REFERENCE VS NEW TARGET)

Side-by-side automated Playwright Chromium renders (`1366x900` desktop + `375x812` mobile) were executed against `XPLOITX-OLD-REFERENCE/frontend/` and `Xploitx2027` (`visual_parity_check.js`).

---

## 1. Quantitative & Screenshot Comparison Metrics (`1366x900`)

| Page | OLD ScrollHeight / NavHeight | NEW ScrollHeight / NavHeight | Background Color & Font Parity | Broken Images | Notes |
|---|---:|---:|---|---:|---|
| `/` (`index.html`) | `3226px` / `83px` | `3337px` / `83px` (pre-trim check; hero tightened cleanly in `new_home_desktop.png`) | `rgb(255, 255, 255)` / `"Space Grotesk", Inter...` | `0` (`26` imgs) | Dark-emerald countdown HUD + `10 & 11 FEB 2027 • REPORTING: 10 FEB, 8:00 AM IST` badge, WebP Gallery/Rulebook cards, `#community-partners` marquee match visually. |
| `/about.html` | `4600px` / `83px` | `4625px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`23` imgs) | 3D flip cards, 4 Student Leads, Alliances, `#community-partners`, plus preserved `INDUSTRY SPONSORS & PARTNERS`. |
| `/challenges.html` | `2698px` / `83px` | `2722px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`15` imgs) | Identical 8 domain track cards & WebP windows. |
| `/schedule.html` | `2999px` / `83px` | `3010px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`7` imgs) | Matching desktop table + mobile card enhancements. |
| `/rules.html` | `5187px` / `83px` | `5138px` / `83px` | `rgb(245, 247, 250)` / `Inter...` | `0` (`10` imgs) | Dark green hero, glowing `#39FF14` `RULEBOOK` title & `"Read Core Directives"` button verified visually identical after `tailwind.css` sync. |
| `/gallery.html` | `2115px` / `83px` | `2115px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`62` imgs) | Identical `2115px` height; Screen Slider, Filmstrip, Archive Grid toggle, and `33` Captures verified at `y=0` initial load. |
| `/prizes.html` | `3762px` / `83px` | `3766px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`13` imgs) | Dual National (`₹50,000`) & International (`$500 USD`) podiums + preserved `PRIZE BENEFACTORS`. |
| `/faq.html` | `2577px` / `83px` | `2545px` / `83px` | `rgb(246, 248, 251)` / `"Space Grotesk", Inter...` | `0` (`7` imgs) | Accordion styling & footer match. |
| `/register.html` | `1969px` / `83px` | `1943px` / `83px` | `rgb(255, 255, 255)` / `Inter...` | `0` (`7` imgs) | Identical Swiss Light track cards (International card preserves waitlist status per Phase 7). |
| `/register-national.html` | `2362px` / `83px` | `2302px` / `83px` | `rgb(255, 255, 255)` / `Inter...` | `0` (`8` imgs) | Same 5-step card layout + Stage-4 CAPTCHA & T&Cs. |
| `/portal.html` | `944px` / `79px` | `986px` / `79px` | `rgb(246, 248, 251)` / `Inter...` | `0` (`6` imgs) | Identical top header & Portal login card geometry. |

---

## 2. Visual Defects Found & Fixed During Screenshot Inspection

1. **`rules.html` `#39FF14` Hero Accent Color Loss:** NEW `tailwind.css` lacked the `text-[#39FF14]` / `bg-[#39FF14]` rules from OLD, and `tailwind.min.js` had not been injected before `styles.css`. Resolved by syncing OLD's compiled `frontend/css/tailwind.css` + adding `/js/tailwind.min.js`; re-captured screenshot confirmed exact green hero & CTA match.
2. **`gallery.html` Initial Load Scroll Jump & Count Label:** `syncScreenUI()` called `btn.scrollIntoView()` on initial page load, scrolling down ~150px before user interaction, and the hero badge still read `23` instead of `33`. Replaced with horizontal-only `strip.scrollLeft` gated on `(announce || userInitiatedSlide)` and updated badge to `33 Curated Captures`; re-captured screenshot opened cleanly at `y=0`.
3. **`index.html` Hero Above-the-Fold Fold Height:** Removed extra `EDITION` pill & `lg:h-36` oversized logo padding so the hero logo (`h-20 sm:h-24 md:h-28`), capsules, emerald countdown, and reporting strip align tightly with OLD's desktop hero geometry.
