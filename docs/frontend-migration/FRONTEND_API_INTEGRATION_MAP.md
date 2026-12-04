# FRONTEND API INTEGRATION MAP (`Xploitx2027` Backend Contracts)

All migrated frontend pages in `frontend/` MUST integrate exclusively with the canonical backend router in `backend/src/routes/index.js` (`api/index.js`). No obsolete OLD-repo endpoints or unconfigured payment routes may be called unless backed cleanly by `backend/src/`.

---

## 1. Public Info, Config & Registration Endpoints

| Frontend Page | JS Handler / Caller | Endpoint | Method | Payload / Params | Auth | Expected Response & Error Handling |
|---|---|---|---|---|---|---|
| All pages | `config.js:warmBackend()` | `/api/health` | `GET` | None | Public | `200 { status, db, ... }`; non-blocking background warmup (`sessionStorage.xploitx_warmed`). |
| National Registration (`register-national.html`) | `js/register.js:loadCapabilitiesConfig()` | `/api/registration/pricing-config` | `GET` | None | Public | `200 { pricing, smsOtpAvailable, features }`; controls `#phone-otp-box` vs `#phone-sms-unavailable-note` visibility. |
| National Registration | `js/register.js` T&C Viewer | `/api/registration/terms` | `GET` | None | Public | `200 { version, sections }`; graceful static HTML fallback. |
| National Registration | `js/register.js` CAPTCHA widget | `/api/auth/captcha-challenge` | `GET` | None | Public | `200 { challengeId, question }`; displays math challenge; refreshes on expiry or Stage-4 submit failure. |
| National Registration | `js/register.js` Email uniqueness / OTP | `/api/auth/check-email` / `/api/auth/send-otp` / `/api/auth/verify-otp` | `GET` / `POST` | `{ email }` / `{ email, otp, captchaId, captchaAnswer }` | Public (Rate-limited) | `200 { verified: true, verificationToken }` + optional 24h persisted `VerifiedEmail` lookup via `GET /api/auth/check-email?verificationToken=...`; errors surfaced inline under email field. |
| National Registration | `js/register.js` Phone OTP (when SMS enabled) | `/api/auth/check-phone` / `/api/auth/send-phone-otp` / `/api/auth/verify-phone-otp` | `GET` / `POST` | `{ phone, code }` | Public | `200` when SMS provider configured; `503` if unconfigured (hidden automatically via `pricing-config`). |
| National Registration | `js/register.js` Draft persistence | `/api/registration/draft` / `/api/registration/draft/:token` | `POST`/`GET`/`DELETE` | `{ teamName, leader, members, ... }` | Draft token | Saves/restores in-progress form state & rehydrates `emailVerificationToken` cleanly. |
| National Registration | `js/register.js` Final submit (`Step 4`) | `/api/auth/register-with-payment` | `POST` (`multipart/form-data`) | `teamData` JSON + `paymentProof` file + OTP/CAPTCHA tokens | Email OTP + CAPTCHA | `201 { teamId: "XCTF-27-XXXX", status }` after magic-byte & DB checks; on CAPTCHA error refreshes `#stage4-captcha-box`. |
| International Waitlist (`register-international.html`) | `handleInternationalInterest()` | `/api/international/interest` | `POST` | `{ email, teamSize, teamName, country }` | Public (Rate-limited) | `201` logs early-access notification request. **(Replaces OLD unconfigured `/api/auth/register-international` `$5 USD` route which does not exist in NEW backend).** |
| Registration / Team Status | `js/register.js` / QR Helper | `/api/qr` & `/api/registration/count` | `GET` | `?upi=...` / None | Public | `200` QR PNG/DataURL & active slot count. |
| Public Verification | Portal / QR Scan | `/verify-od/:referenceId` & `/api/verify/od/:referenceId` | `GET` | `:referenceId` | Public | Verifies issued OD letter authenticity (`200` valid / `404` unknown or revoked). |

---

## 2. Team Portal Endpoints (`frontend/pages/portal.html`)

| Section / Action | Endpoint | Method | Auth | Contract Notes |
|---|---|---|---|---|
| Portal OTP / Login | `/api/portal/request-otp`, `/api/portal/login`, `/api/portal/logout` | `POST` | Public -> Team JWT cookie/Bearer | Authenticates Team ID / Leader Email + Password/OTP. |
| Team Profile & Edits | `/api/portal/team`, `/api/team/:id/update` | `GET`, `POST` | Team Auth | Loads roster (`XCTF-27-XXXX`), payment status (`escapeHtml` enforced). |
| Payment Proof Re-upload | `/api/payment/upload` | `POST` | Team Auth | `multipart/form-data` magic-byte verified receipt upload. |
| Change Requests & Notifications | `/api/portal/change-requests`, `/api/portal/notifications/mark-read` | `GET`/`POST`, `POST` | Team Auth | Submits squad modification requests (OD letters auto-revoked on approved roster change). |
| Team Support Chat & Announcements | `/api/portal/messages`, `/api/portal/messages/mark-read`, `/api/portal/announcements`, `/api/portal/announcements/:id/mark-read` | `GET`/`POST` | Team Auth | Preserved NEW interactive support messaging and global broadcasts. |
| OD Letter Lifecycle | `/api/portal/od-letter/status`, `/api/portal/od-letter/request`, `/api/portal/od-letter/download` | `GET`/`POST` | Team Auth | Generates/downloads PDF OD letter with verification QR (`pdfkit`). |

---

## 3. Attendance & Admin Overwatch Endpoints (`attendance.html`, `a1109...html`)

| Dashboard / Action | Endpoint | Method | Auth | Contract Notes |
|---|---|---|---|---|
| Attendance Auth & Check-In | `/api/attendance/login`, `/api/attendance/verify-session`, `/api/attendance/logout`, `/api/attendance/scan_info/:teamId`, `/api/attendance/mark_members`, `/api/attendance/toggle_member`, `/api/attendance/all` | `GET`/`POST` | Organizer Session | Escape HTML on scanned team/member names (`escapeHtml`). |
| Admin Auth (MFA + RBAC) | `/api/admin/login`, `/api/admin/logout` | `POST` | Credentials + optional TOTP MFA (`X-Admin-OTP`) | Preserves NEW RBAC (`SUPER_ADMIN`, `FINANCE`, `OPS`) & TOTP MFA verification. |
| Admin Team & Payment Review | `/api/admin/data`, `/api/admin/update_team`, `/api/admin/verify_payment`, `/api/admin/reject_payment`, `/api/admin/restore_payment`, `/api/admin/resend_confirmation`, `/api/admin/delete_team` | `GET`/`POST` | Admin + RBAC Permission | `delete_team` requires `SUPER_ADMIN`. |
| Protected Payment Proof Image | `/uploads/:filename` & **NEW ported `/api/admin/payment-proof/:teamId`** | `GET` | Admin (`uploads:read`) / Owner Team JWT | Serves disk / Mongo `PaymentProofBlob` / SQLite blob / legacy inline base64 with `X-Content-Type-Options: nosniff` & `Content-Security-Policy: default-src 'none'`. |
| Admin Change Requests, OD, Comms | `/api/admin/change-requests/*`, `/api/admin/od-letters/*`, `/api/admin/od_letter/:teamId`, `/api/admin/communications/*` | `GET`/`POST`/`DELETE` | Admin + RBAC Permission | Preserves NEW RBAC permissions and OD auto-revocation. |
| Audit Logs & Backups | `/api/admin/activity-log`, **`/admin_activity.log`**, `/api/admin/clear-activity-log`, `/api/admin/backup-db` | `GET`/`POST` | `logs:read` / `SUPER_ADMIN` | Secured behind `verifyAdmin` + RBAC; zero unauthenticated log exposure. |
