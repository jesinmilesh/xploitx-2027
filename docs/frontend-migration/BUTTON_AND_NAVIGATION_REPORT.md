# BUTTON AND NAVIGATION REPORT

All interactive buttons, internal links, modals, mobile drawers, and login/registration routes were verified across the migrated frontend by `scripts/verify-build.js`, `tests/e2e/run-functional.js`, and `visual_parity_check.js`.

---

## 1. Mandatory Login & Register Routing Verification

| Route Target | Controls Checked | Verification Method | Status |
|---|---|---|---|
| `/register.html` | Sticky Navbar `Register`, Mobile Drawer `Register Now →`, Hero `Register Now`, Homepage `#floating-reg-btn`, Track Preview Modal `Register to Compete →`, Rulebook CTA `Register Now`, All subpage header/drawer `Register` links, Footer `Register Team`. | `homepage.spec.js` (`HOM-04`) clicked every homepage CTA + reloaded `/register.html` asserting `CHOOSE YOUR COMPETITION TRACK`; `navigation.spec.js` (`NAV-01`) enforced exact `/register.html` root-relative `href` across all 14 public HTML pages. | PASS |
| `/portal.html` | Sticky Navbar `Team Portal`, Mobile Drawer `Team Portal` / `Team Portal Login`, Hero `Team Portal`, Registration Confirmation `GO TO TEAM PORTAL →`, Homepage & subpage Footer `Team Portal Login` / `Team Portal`. | `run-e2e.js` & `homepage.spec.js` (`HOM-04`) verified footer `Portal Login` routes to `/portal.html`; `navigation.spec.js` verified HTTP `< 400`. | PASS |
| `/register-national.html` & `/register-international.html` | `register.html` track cards + `registerModal` division submit + cross-track switcher pills. | `homepage.spec.js` (`HOM-03`), `run-e2e.js` (both waitlist & 5-stage National registration tested end-to-end). | PASS |

---

## 2. Internal Links, Security Attributes & Interactive Buttons

- **Internal Links Resolved (`NAV-01`):** `12` unique internal HTML targets across all `14` public/portal pages fetched cleanly (`HTTP status < 400`); non-existent `/api/*` probes returned clean `404` JSON without internal paths (`NAV-02`).
- **External Links (`NAV-01`):** All external `target="_blank"` anchors (Prathyusha Engineering College, Google Maps, Instagram `@xploitxctf`, DragoZ, Cyber Sanskar, Cyber Heals, K7 Academy) include `rel="noopener noreferrer"`.
- **Migrated Interactive UI Controls Verified:**
  - `index.html`: Keyboard `Enter` on track cards opens `#trackModal`, `Escape` closes (`HOM-02`); `#registerModal` division tabs switch cleanly (`HOM-03`).
  - `rules.html`: Category filter buttons (`.rb-cat-btn`), keyword search (`#rb-search-input`), Expand/Collapse All (`#rb-toggle-all-btn`), and `<details>` accordions tested via Playwright (`visual_parity_check.js`).
  - `gallery.html`: Screen Slider `stepScreenSlide(1)`, `#view-btn-grid` / `#view-btn-screen` mode switch, `v2`/`v1` Edition tabs, Lightbox keyboard `Enter` / `ArrowRight` / `Escape` (`ACC-02` & `visual_parity_check.js`).
  - `about.html`: 3D profile flip cards (`[data-3d-flip-card]`) toggle `.is-flipped` on click (`visual_parity_check.js`).
  - `faq.html`: Keyboard `Enter`/`Space` toggles `.swiss-accordion-header` and `aria-expanded` (`ACC-01`).
  - `Admin` & `Attendance` & `Portal`: Login, MFA TOTP challenge, password visibility toggle, Search, CSV export, Payment receipt modal, Broadcast & OD action buttons (`AUTH-01`–`AUTH-05`, `ADM-01`–`ADM-04`, `OD-01`–`OD-04`, `ATT-01`–`ATT-02`).
