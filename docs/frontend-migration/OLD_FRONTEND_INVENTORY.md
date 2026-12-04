# OLD REPOSITORY FRONTEND INVENTORY (`libineshr7-cyber/Xploitx2027`)

- **Source Directory (Read-Only Reference):** `XPLOITX-OLD-REFERENCE/`
- **Architecture:** Multi-entry static/express frontend with duplicated builds across `frontend/`, `frontend/pages/`, and `public/` (`vercel.json` `outputDirectory: "public"`, `cleanUrls: true`).

---

## 1. HTML Pages Inventory

| Page | Source Path | Line Count | Key Sections & Unique Capabilities |
|---|---|---:|---|
| Homepage | `frontend/index.html` | 1579 | 3-tier PEC header, sticky navbar (`Team Portal`, `Register`), mobile drawer (`w-[min(85dvw,20rem)]`, 44px touch targets), Hero with `XPLOITX 2027` logo + `FEB 10–11 • 10AM–2PM` / `₹5,00,000+` / `8 DOMAINS` capsules + dark-emerald `#launch-countdown-hud` + Globe (`cyber_globe_art.webp/.png`), 5-col info strip, 8 Track cards (`/assets/tracks/track_*.webp/.jpg`), 5 Phases, Gallery & Rulebook WebP feature cards (`feature_gallery.webp`, `feature_rulebook.webp`), `#community-partners` infinite scrolling marquee (`Secure Worldz`, `DragoZ`), Unified Swiss footer (Instagram, PEC map, email). |
| About | `frontend/pages/about.html` | 1060 | Institution & Department Tailwind cards, Event Vision, Patrons (`data-3d-flip-card`), Faculty (`data-3d-flip-card`), 4 Student Command Leads (`N Ashish`, `M Jesin Milesh`, `Libinesh R U`, `Jeshwanth V`) with interactive 3D flip cards (`Tap for 3D Brief`), Organizing Alliances (`Ethical Hacking Club`, `Hackshield`), `#community-partners` static showcase, Unified footer, GSAP + `ScrollTrigger`. |
| Challenges | `frontend/pages/challenges.html` | 576 | 8 CTF domain breakdown cards with WebP/JPG track art, scoring model & flag format (`XPLOITX{...}`), Unified header/footer, GSAP. |
| Schedule | `frontend/pages/schedule.html` | 571 | 5 competition phases + Day 1 & Day 2 timetable (`min-width: 680px` horizontal table wrapper), National `₹50,000` & International `$500` notice. |
| Rules / Rulebook | `frontend/pages/rules.html` | 1428 | Full Interactive Rulebook: `#rulebook-overview`, sticky category filter pills (`.rb-cat-btn`), live keyword search (`#rb-search-input`), Expand/Collapse All (`#rb-toggle-all-btn`), 6 deep `<details>` directives (`#directive-01`..`#directive-06`) with "What This Rule Means" + Allowed/Prohibited/Consequences grids, `#operational-protocols`, `#before-you-start`, `#ready-to-compete`. |
| Gallery | `frontend/pages/gallery.html` | 1589 | `#gallery-screen-showcase` interactive carousel (Autoplay/Pause, Next/Prev, Slide progress bar, keyboard arrows), Screen/Grid toggle (`#view-btn-screen` / `#view-btn-grid`), Edition tabs (`v2`, `v1`, `all`), Full-screen Lightbox (`#swiss-lightbox`). |
| Prizes | `frontend/pages/prizes.html` | 503 | Total Prize Pool `₹5,00,000+` banner, National Track Podium (`₹50,000`: ₹25k / ₹15k / ₹10k), International Track Podium (`$500 USD`: $250 / $150 / $100), Special Track Bounties (`Master Binary Exploiter`, `Zero-Day Web Hunter`, `First Blood Champion`, `Best Technical Write-up`). |
| FAQ | `frontend/pages/faq.html` | 506 | Accordion FAQ items + support links (`Instagram @xploitxctf`, email, campus venue details). |
| Leaderboard | `frontend/pages/leaderboard.html` | 547 | Top 3 Podium showcase (`.swiss-podium-card` with FontAwesome medal/crown/award icons), live scoreboard table & refresh state. |
| Registration Hub | `frontend/pages/register.html` | 498 | Dual-track selector: National Offline Track (`₹150/participant`, Chennai) and International Online Track (`$5 USD/participant`). |
| National Registration | `frontend/pages/register-national.html` | 1342 | 4-stage registration wizard, team leader + up to 3 members, `Same Institution` sync, Email OTP verification, CAPTCHA, QR UPI payment + proof upload, Draft save/resume, OD/T&Cs modal. |
| International Registration | `frontend/pages/register-international.html` | 527 | Direct server enlistment form posting to `/api/auth/register-international` (`$5 USD/member`) + CAPTCHA (`register-international.js`). |
| Team Portal | `frontend/pages/portal.html` | 3657 | Team login (`Team ID / Email` + password), Profile overview, Roster Change Requests, Notification Panel, Team Support Chat (`/api/portal/messages`), Announcements (`/api/portal/announcements`), OD Letter Request / Status / Download / QR Verify. |
| Attendance Scanner | `frontend/pages/attendance.html` | 2045 | Organizer gate login, QR camera scanner (`html5-qrcode`) + manual team lookup, per-member check-in toggle, PDF attendance export (`jspdf` + `jspdf-autotable`). |
| Admin Dashboard | `frontend/pages/a1109a6e893d27842e1a57a5f5c9d9749d424e2e6605714b301221fce68d799d.html` | 3790 | Team management table, Payment proof modal (`/api/admin/payment-proof/:teamId` persistent image + "Open Full-Size Receipt"), Change requests review, Communications & Announcements manager, OD approvals/revocations, Activity logs & DB backup. |

---

## 2. CSS, JavaScript & Animation Architecture

- **`frontend/css/tailwind.css` & `frontend/css/styles.css` (7807 lines):**
  - Swiss Light design tokens, institutional 3-tier header, ticker marquee, community partners marquee, `@supports (container-type: inline-size)` container queries (`@container`), `[data-3d-flip-card]` (`rotateY(180deg)`, `.flip-3d-front`, `.flip-3d-back`, `.flip-3d-hint`), `.swiss-motion-fade`, `#xploitx-three-bg`, WCAG 1.4.4 `clamp()` headings, compact 1024–1180px desktop navbar, `< 639px` mobile sticky navbar spacing.
- **`frontend/js/script.js` (1996 lines):**
  - `initDeterministicIntro()`, `initCountdown()`, `initParticleSystem()`, `initNavbarScroll()`, `initActiveNavbarRoute()`, `initMobileNav()`, `initAccordions()`, `initLegacyGalleryModal()`, `initSwissCyberGlobe()`, `initSwissCrosshairs()`, `init3DTiltCards()`, `initLogoIntroTriggers()`.
  - Motion & 3D suite: `isLowBandwidthOrReducedMotion()`, `scheduleThreeLazyLoad()` (`three.min.js`), `initThreeMotionBackdrop()`, `initScrollMotionGraphics()` (`GSAP` + `ScrollTrigger` or `IntersectionObserver` fallback), `init3DProfileCards()`, `initXploitxMotionSuite()`.
- **`frontend/js/register.js` (1869 lines):**
  - 4-stage wizard validation, `saveEmailVerificationToken` / `getEmailVerificationToken` (24h VerifiedEmail persistence across draft resumes), QR code fetch, file compression/validation, registration submit.
- **`frontend/js/register-international.js`:** International registration + CAPTCHA handler (targets OLD `/api/auth/register-international`).
- **`frontend/js/config.js`:** Runtime `API_BASE_URL` resolver (`http://localhost:3000` locally, relative `''` in production) + background `/api/health` warmup.
- **External & Vendor Scripts:** `gsap.min.js`, `ScrollTrigger.min.js`, `three.min.js`, `html5-qrcode`, `jspdf.umd.min.js`, `jspdf.plugin.autotable.min.js`, FontAwesome 6.4.0, Google Fonts.

---

## 3. Assets Inventory

- **Brand & Feature Visuals (`frontend/` root + `frontend/assets/brand/`):** `PEC Logo.{png,webp}`, `Header(2nd).{jpeg,webp}`, `xploitx_logo.{png,webp}`, `cyber_globe_art.{png,webp}`, `feature_gallery.{jpg,webp}`, `feature_rulebook.{jpg,webp}`, `feature_trophy.jpg`, `Favicon.jpeg`, `Poster.jpeg`.
- **Track Artworking (`frontend/assets/tracks/`):** `track_{web,pwn,network,forensics,osint,crypto,stego,misc}.{jpg,webp}`.
- **Sponsors & Alliances (`frontend/assets/sponsors/` + root):** `dragoz.{jpg,webp}`, `secure_worldz.{jpg,webp}`, `Ethical Hacking Logo.jpeg`, `Hackshield.jpeg`.
- **Team Portraits (`frontend/` root + `frontend/assets/team/`):** `Ashish(1st).jpeg`, `Jesin Milesh.{png,webp}`, `Libinesh.{png,webp}`, `Jeswanth.jpeg`, `Devi Mam.jpeg`, `Ramya Mam.jpeg`, `Rama Mam.jpeg`, `Aswini Mam.jpeg`, `Kalai.jpeg`, `Keerthana.jpeg`, `Raja Rao.jpeg`, `Anithalakshmi Mam.jpeg`.
- **Gallery (`frontend/assets/gallery/` + `frontend/pages/gallery/`):** `0D4A*.JPG`, `xploitx_2_beta/`, `xploitx_v1/`.
- **Documents (`frontend/assets/docs/`):** `sponsors.pdf`, `XploitX 2.0 Beta final OD pdf.pdf`.
