# MOBILE RESPONSIVENESS REPORT

**Viewports Tested Across All 15 HTML Routes:**  
`320x568`, `360x800`, `375x812`, `390x844`, `414x896`, `430x932`, `768x1024`, `1024x768`, `1280x720`, `1366x768`, `1440x900`, `1920x1080`.

---

## 1. Verification Results (`tests/e2e/run-e2e.js` & `tests/e2e/responsive.spec.js`)

| Check Category | Scope | Outcome | Details Observed |
|---|---|---|---|
| Zero Horizontal Overflow | All `15` HTML routes × `12` viewports (`180` checks in `responsive.spec.js` + `168` in `run-e2e.js`) | PASS | `document.documentElement.scrollWidth - window.innerWidth <= 2px` across every route and viewport. |
| Mobile Sticky Header (`320–639px`) | All public pages (`styles.css` `@media (max-width: 639px)` + `max-width: 767px`) | PASS | Logo scaled cleanly (`max-height: 28px`), `Team Portal` and `Register` fit side-by-side without clipping, `#hamburger-btn` measured `>= 44x44px` touch target (`RSP-01`). |
| Mobile Navigation Drawer | `375x812` click test (`RSP-01`) | PASS | Opening `#mobile-nav-drawer` displays XPLOITX logo and `Home` link cleanly at top (`z-index` verified via `document.elementFromPoint`) and navigates cleanly to `/register.html`. |
| 24-Hour Timetable (`schedule.html`) | `.swiss-timetable-mobile-cards` at `375x812` (`RSP-01`) | PASS | `tbody tr` renders with `display: block` stacked card layout; `wrap.scrollWidth <= wrap.clientWidth + 1` (zero horizontal table scrolling). |
| Compact Desktop Navbar (`1024–1180px`) | All public navbars | PASS | Ported OLD `@media (min-width: 1024px) and (max-width: 1180px)` rules keeping all 8 links single-line without wrapping. |
| Gallery Screen Slider & Rulebook Bar | `gallery.html` & `rules.html` mobile (`375x812`) | PASS | Edition tabs wrap cleanly, nav arrows scale (`36x36px`), sticky rulebook category pills scroll horizontally inside dock without widening `body`. |
