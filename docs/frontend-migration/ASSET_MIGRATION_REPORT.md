# ASSET MIGRATION REPORT

All frontend assets are consolidated cleanly under the canonical `frontend/` asset hierarchy (`frontend/assets/`, `frontend/css/`, `frontend/js/`) without duplicating legacy root files or `public/`.

---

## 1. Migrated Assets Added from `XPLOITX-OLD-REFERENCE`

| Source Path (OLD Reference) | Target Path (`Xploitx2027`) | Size (Bytes) | Used By |
|---|---|---:|---|
| `frontend/js/three.min.js` | `frontend/js/three.min.js` | 603,451 | `frontend/js/script.js` lazy 3D backdrop loader |
| `frontend/css/tailwind.css` | `frontend/css/tailwind.css` | 67,126 | All public HTML pages (adds `#39FF14` rulebook utilities) |
| `frontend/assets/brand/feature_gallery.jpg` | `frontend/assets/brand/feature_gallery.jpg` | 19,942 | `frontend/index.html` Gallery card fallback |
| `frontend/assets/brand/feature_gallery.webp` | `frontend/assets/brand/feature_gallery.webp` | 16,118 | `frontend/index.html` Gallery card `<picture>` |
| `frontend/assets/brand/feature_rulebook.jpg` | `frontend/assets/brand/feature_rulebook.jpg` | 16,874 | `frontend/index.html` Rulebook card fallback |
| `frontend/assets/brand/feature_rulebook.webp` | `frontend/assets/brand/feature_rulebook.webp` | 11,810 | `frontend/index.html` Rulebook card `<picture>` |
| `frontend/assets/brand/Header(2nd).webp` | `frontend/assets/brand/Header(2nd).webp` | 16,652 | Institutional accreditation strip `<picture>` |
| `frontend/assets/brand/PEC Logo.webp` | `frontend/assets/brand/PEC Logo.webp` | 21,212 | Header & Footer PEC seal `<picture>` |
| `frontend/assets/brand/xploitx_logo.webp` | `frontend/assets/brand/xploitx_logo.webp` | 41,118 | Brand navigation & footer logo |
| `frontend/assets/sponsors/dragoz.jpg` | `frontend/assets/sponsors/dragoz.jpg` | 13,823 | `#community-partners` marquee & `about.html` |
| `frontend/assets/sponsors/dragoz.webp` | `frontend/assets/sponsors/dragoz.webp` | 6,996 | `#community-partners` `<picture>` |
| `frontend/assets/sponsors/secure_worldz.jpg` | `frontend/assets/sponsors/secure_worldz.jpg` | 7,014 | `#community-partners` marquee & `about.html` |
| `frontend/assets/sponsors/secure_worldz.webp` | `frontend/assets/sponsors/secure_worldz.webp` | 3,964 | `#community-partners` `<picture>` |
| `frontend/Jesin Milesh.webp` | `frontend/assets/team/Jesin Milesh.webp` | 6,822 | `frontend/pages/about.html` Student Lead portrait |
| `frontend/Libinesh.webp` | `frontend/assets/team/Libinesh.webp` | 7,682 | `frontend/pages/about.html` Student Lead portrait |
| `frontend/assets/docs/sponsors.pdf` | `frontend/assets/docs/sponsors.pdf` | 4,662,736 | Organizer documentation asset |
| `frontend/assets/docs/XploitX 2.0 Beta final OD pdf.pdf` | `frontend/assets/docs/XploitX 2.0 Beta final OD pdf.pdf` | 1,304,462 | Reference OD template PDF |

---

## 2. Asset Verification Summary

- **`scripts/verify-build.js` Check:** Verified every `<img src>`, `<source srcset>`, `<link href>`, and `<script src>` across `frontend/index.html` and all `14` files in `frontend/pages/` -> **0 broken references**.
- **Playwright Live `naturalWidth` Audit (`visual_parity_check.js`):** Loaded `12` rendered pages and verified every rendered `<img>` (`26` on Home, `23` on About, `62` on Gallery including thumbnails, `15` on Challenges, `13` on Prizes, etc.) completed decoding with `naturalWidth > 0` -> **0 broken images**.
- **Gallery Assets:** Preserved all `33` high-resolution captures (`18` XPLOITX 2.0 Beta under `/assets/gallery/xploitx_2_beta/` and `15` XPLOITX 1.0 under `/assets/gallery/`), referenced cleanly inside the migrated `gallery.html` Screen Slider, Filmstrip, Archive Grid, and Lightbox.
