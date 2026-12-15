# Authentication and Authorization — XPLOITX International 2027

## 1. Participant Team Portal Authentication
- **Passwordless Email OTP (`backend/src/controllers/portalController.js`, `backend/src/services/otpService.js`)**:
  - Only the registered Team Leader email for a given `team_id` can request and verify a `portal_login` OTP.
  - OTPs are 6-digit CSPRNG codes (`crypto.randomInt(100000, 1000000)`), hashed with HMAC-SHA256 (`purpose: 'portal_login'`), expire in 10 minutes, enforce a 30-second resend cooldown, and lock out after 5 invalid attempts.
- **Session Issuance & Revocation (`backend/src/security/secrets.js`)**:
  - Signs an HS256 JWT (`jti` UUID, `type: 'team_portal'`, `team_id`, `member_role`) and sets `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookie `xploitx_portal_session`, alongside CSRF token cookie `xploitx_csrf_token`.
  - Logout (`POST /api/portal/logout`) revokes the JWT hash in `RevokedToken` / `revoked_tokens` and clears cookies.

## 2. Administrative & Attendance Authentication (`backend/src/services/authService.js`)
- Passwords verified with `bcrypt.compare` (cost 12) + dummy hash comparison on unknown accounts.
- 5 failed login attempts lock the account for 15 minutes (`locked_until`).
- Supports RFC 6238 TOTP MFA (`backend/src/security/mfa.js`) with `mfa_secret` encrypted at rest, or email OTP MFA fallback.
- Note: Admin and Attendance routes are separated from the public portal deployment (`tests/integration/apiLifecycle.test.js` verifies separated `/api/admin/data` and `/api/attendance/login` return `404` on the public server), while `verifyAdmin`, `requireRole`, `requirePermission`, and `verifyAttendanceAuth` remain enforced in `backend/src/middleware/authMiddleware.js` and protect `/api/security/status`.

## 3. RBAC & Object-Level Authorization (IDOR Prevention)
- `backend/src/security/rbac.js` + `shared/constants.js` define `ROLE_PERMISSIONS` for `super_admin`, `admin`, `coordinator`, `registration_manager`, `attendance_manager`, and `participant`.
- Portal endpoints (`GET /api/portal/team`, `/api/portal/messages`, `/api/portal/od-letter/*`, `/api/portal/change-requests`) derive `team_id` exclusively from `req.teamUser.team_id` (verified JWT), preventing cross-team IDOR.
- Protected file downloads (`GET /uploads/:filename`) verify either an active admin session or an active portal session whose `team.payment_proof` matches the requested filename.
