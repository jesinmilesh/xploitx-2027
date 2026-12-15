# API Security — XPLOITX International 2027

## Protected & Public Endpoint Inventory (`backend/src/routes/index.js`)

| Endpoint Group | Routes | Authentication / Guard | Rate Limiter | Input Validation |
|---|---|---|---|---|
| Health & Config | `GET /api/health`, `GET /api/visitors/count`, `POST /api/visitors/hit`, `GET /api/registration/pricing-config`, `GET /api/registration/terms`, `GET /api/qr` | Public (`POST /api/visitors/hit` & `GET /api/qr` throttled) | `apiGeneralLimiter`, `qrRateLimiter` | Query length check (QR <= 500 chars) |
| Security & CSRF | `GET /api/auth/csrf-token` | Public CSRF cookie/token issuer | `apiGeneralLimiter` | — |
| Security Monitoring | `GET /api/security/status` | `verifyAdmin` + `requirePermission('logs:read')` | `apiGeneralLimiter` | — |
| OTP & CAPTCHA | `GET /api/auth/captcha-challenge`, `POST /api/auth/send-verification-otp`, `POST /api/auth/verify-email-otp`, `POST /api/auth/send-phone-otp`, `POST /api/auth/verify-phone-otp` | Public; anti-enumeration timing on registration OTP | `otpRequestLimiter`, `otpVerifyLimiter` | `otpEmailSchema`, `verifyEmailOtpSchema`, `otpPhoneSchema`, `verifyPhoneOtpSchema` |
| Registration & Payment Proof | `POST /api/auth/register-with-payment`, `POST /api/payment/upload`, `POST/GET/DELETE /api/registration/draft*` | CAPTCHA + Email OTP token (`/register-with-payment`), `verifyTeamAuth` (`/payment/upload`) | `registrationLimiter`, `otpRequestLimiter` | `registrationPayloadSchema`, `validateUtrFormat`, `validateVerifiedPaymentProof` |
| Sponsor & Waitlist | `POST /api/sponsors/inquiry`, `POST /api/international/interest` | Single-use CAPTCHA (sponsors), uniqueness checks | `registrationLimiter` | `sponsorInquirySchema`, `internationalInterestSchema`, `validateOutboundUrl` |
| Team Portal | `POST /api/portal/request-otp`, `POST /api/portal/login`, `POST /api/portal/logout`, `GET /api/portal/team`, `POST /api/portal/change-requests`, `GET/POST /api/portal/messages*`, `GET/POST /api/portal/announcements*`, `GET/POST /api/portal/od-letter/*` | Team Leader email verification + `verifyTeamAuth` + CSRF origin/token check | `otpRequestLimiter`, `portalLoginLimiter`, `portalRequestLimiter` | `portalLoginSchema`, `changeRequestSchema`, `teamMessageSchema` |
| Protected Uploads | `GET /uploads/:filename` | `authorizeUploadViewer` (Admin OR owning Team) | `apiGeneralLimiter` | `getSafeStoredFilename` (no `..` traversal) |
| OD Verification | `GET /verify-od/:referenceId`, `GET /api/verify/od/:referenceId` | Public verification by reference ID; HMAC integrity check | `apiGeneralLimiter` | `escapeHtml` / `escapeRegex` |

## Error Handling (`backend/src/middleware/errorHandler.js`)
- Production `500` responses return generic safe text (`"An unexpected internal error occurred. Please try again later."`) without stack traces or database internals.
- API `404` responses return `{ error: 'API endpoint not found.' }` without leaking filesystem paths.
