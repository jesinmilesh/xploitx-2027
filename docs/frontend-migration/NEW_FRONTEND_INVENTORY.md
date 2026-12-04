# NEW REPOSITORY FRONTEND INVENTORY (`jesinmilesh/xploitx-2027`) — Pre-Migration Baseline

- **Target Directory:** `Xploitx2027/`
- **Architecture:** Canonical `frontend/` root (`index.html`, `pages/`, `css/`, `js/`, `assets/`) served by Express (`backend/src/app.js` via `api/index.js`) and Vercel (`vercel.json` `outputDirectory: "frontend"`, `cleanUrls: false`, explicit static + API rewrites). Verified by `scripts/verify-build.js` (`61` JS files, `15` HTML files).

---

## 1. HTML Pages Inventory (Baseline)

| Page | Canonical Path | Line Count | Key Existing Differences & NEW-Repo Features to Preserve |
|---|---|---:|---|
| Homepage | `frontend/index.html` | 1513 | Has `#xploitx-intro-overlay` & `#floating-reg-btn`; light-mode `#launch-countdown-hud` with `10 & 11 FEB 2027` & `REPORTING: 10 FEB, 8:00 AM IST`; inline SVGs on Gallery/Rulebook cards (missing `feature_gallery.webp`/`.jpg` & `feature_rulebook.webp`/`.jpg`); missing `#community-partners` scrolling marquee; uses stale `6 DOMAINS` / `₹1,00,000+` pill labels despite rendering 8 track cards; missing GSAP & `three.min.js`. Footer checked by `run-e2e.js` (`Portal Login`). |
| About | `frontend/pages/about.html` | 858 | Keeps the 4 designated student coordinators (`N Ashish`, `M Jesin Milesh`, `Libinesh R U`, `Jeshwanth V`) and adds `INDUSTRY SPONSORS & PARTNERS` (`DragoZ`, `Learncorp`, `CyberDefenders`, `ThunderCipher`, `K7`, `Rocheston`); missing 3D flip cards (`data-3d-flip-card`), `#community-partners` static display, WebP portraits, and GSAP/Three motion. |
| Challenges | `frontend/pages/challenges.html` | 584 | Lists all 8 domains cleanly; adds `#floating-reg-btn`; uses regex flag note; missing GSAP motion & unified OLD footer links. |
| Schedule | `frontend/pages/schedule.html` | 579 | Adds `.swiss-timetable-mobile-cards` responsive vertical cards on `< 768px` viewports & updated venue food tokens note; adds `#floating-reg-btn`. |
| Rules | `frontend/pages/rules.html` | 479 | Static 6-card grid + `INDUSTRY MoU PARTNERS` (`Junisys`, `KnightSquad`, `White-Hub`, `Omega`, `TamilCTF`, `CyberSanskar`, `CyberHeals`, `Knowafest`, `Eventopia`); missing OLD's full interactive Rulebook (overview strip, sticky `.rb-cat-btn` filters, `#rb-search-input`, `#rb-toggle-all-btn`, 6 expandable `<details>` directives, `#operational-protocols`, `#before-you-start`, `#ready-to-compete`). |
| Gallery | `frontend/pages/gallery.html` | 1517 | Static masonry grids (`#edition-v2-section` 18 captures + `#edition-v1-section` 15 captures = 33 captures) + Lightbox; missing OLD's `#gallery-screen-showcase` carousel, Autoplay, and Screen/Grid switcher (`#view-btn-screen` / `#view-btn-grid`). |
| Prizes | `frontend/pages/prizes.html` | 480 | Single podium (`₹1,00,000+`: ₹50k / ₹30k / ₹20k) + `PRIZE BENEFACTORS` (`DragoZ`, `Learncorp`, `CyberDefenders`, `ThunderCipher`); missing OLD's dual National (`₹50,000`: ₹25k/₹15k/₹10k) + International (`$500 USD`: $250/$150/$100) podiums under `₹5,00,000+` banner. |
| FAQ | `frontend/pages/faq.html` | 516 | Has `noopener noreferrer` hardening, UPS power + food tokens wording, `#floating-reg-btn`. |
| Leaderboard | `frontend/pages/leaderboard.html` | 549 | Uses unicode podium emojis instead of FontAwesome trophy icons; `#floating-reg-btn`. |
| Registration Hub | `frontend/pages/register.html` | 471 | Dual-track hub where International card links to waitlist ("Opening Soon / Configuring Gateway") rather than OLD unconfigured `$5 USD` registration. |
| National Registration | `frontend/pages/register-national.html` | 1396 | Enhanced with Phone OTP UI (`#phone-otp-box` dynamically shown when SMS gateway active), proof Replace/Remove controls (`#proof-file-actions`), Stage-4 CAPTCHA recovery (`#stage4-captcha-box`), and updated 7-section National Track T&Cs (`cdc2ec1`). |
| International Waitlist | `frontend/pages/register-international.html` | 507 | Early-access waitlist (`#intl-interest-form` -> `POST /api/international/interest`) matched to NEW backend. |
| Team Portal | `frontend/pages/portal.html` | 3772 | Adds `/api/portal/request-otp`, strict `escapeHtml` rendering, chat, announcements, change requests, OD request/download & `/verify-od/:ref`. |
| Attendance Scanner | `frontend/pages/attendance.html` | 2095 | Adds `escapeHtml` XSS protections on QR scan team cards + Bearer/cookie session auth. |
| Admin Dashboard | `frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html` | 4009 | Adds TOTP MFA login support, RBAC role badges, `XCTF-27-0001+` team edits, OD letter PDF download/approval/revocation, activity logs, DB backup. Missing OLD's `/api/admin/payment-proof/:teamId` persistent receipt fallback & "Open Full-Size Receipt" button. |

---

## 2. CSS, JavaScript & Asset Organization

- **Stylesheets:** `frontend/css/tailwind.css`, `frontend/css/styles.css` (`7576` lines — includes `.swiss-timetable-mobile-cards` & mobile safe-area drawer rules, missing `@container`, `.flip-3d-*`, `#xploitx-three-bg`, compact `1024–1180px` desktop navbar, and `< 639px` sticky navbar spacing), `frontend/css/register.css`.
- **Scripts:** `frontend/js/config.js` (identical logic to OLD), `frontend/js/script.js` (`1800` lines — missing `isLowBandwidthOrReducedMotion`, `scheduleThreeLazyLoad`, `initThreeMotionBackdrop`, `initScrollMotionGraphics`, `init3DProfileCards`, `initXploitxMotionSuite`), `frontend/js/register.js` (`1953` lines — has `loadCapabilitiesConfig`, `applyLeaderOrgToMember`, `syncSameAsLeaderMembers`, Stage-4 CAPTCHA recovery; missing `saveEmailVerificationToken`/`getEmailVerificationToken`), `frontend/js/tailwind.min.js`. Missing `frontend/js/three.min.js`.
- **Assets:** `frontend/assets/brand/`, `frontend/assets/tracks/`, `frontend/assets/gallery/` (33 curated photos + unused `IMG_2954` etc. absent), `frontend/assets/sponsors/` (includes 15+ partner logos), `frontend/assets/team/`. Missing WebP assets (`feature_gallery.webp`, `feature_rulebook.webp`, `PEC Logo.webp`, `Header(2nd).webp`, `xploitx_logo.webp`, `dragoz.webp`, `secure_worldz.webp`) and `frontend/assets/docs/*.pdf`.
