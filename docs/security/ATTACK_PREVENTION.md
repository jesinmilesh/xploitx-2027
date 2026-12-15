# Attack Prevention — XPLOITX International 2027

## 1. SQL & NoSQL Injection
- `requestSanitizerMiddleware` (`backend/src/security/sanitize.js`) recursively removes `$`-prefixed keys, dot-notation keys, and `__proto__` / `constructor` / `prototype` from `req.body`, `req.params`, and `req.query`.
- All SQLite queries (`backend/src/services/dataAccess.js`, controllers) use parameterized `?` bindings.
- All MongoDB regex queries escape user input with `escapeRegex()`.
- All request payloads are validated with strict Zod schemas (`backend/src/validators/schemas.js`).

## 2. Cross-Site Scripting (XSS)
- Production CSP (`backend/src/security/headers/securityHeaders.js`) restricts `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, and omits `'unsafe-eval'`.
- Server-rendered HTML responses (`verifyOdHtmlPage` in `odController.js`) and email templates escape dynamic text via `escapeHtml()`.
- Uploaded payment proofs are served with `Content-Security-Policy: default-src 'none'; sandbox` and `X-Content-Type-Options: nosniff`.

## 3. Cross-Site Request Forgery (CSRF)
- `backend/src/security/csrf/csrfProtection.js` implements double-submit CSRF token verification (`xploitx_csrf_token` cookie + `X-CSRF-Token` header compared via `timingSafeEqualStr`) combined with `Origin`/`Referer` allowlist validation on cookie-authenticated mutations.

## 4. Brute Force, Resource Abuse & Honeypot
- `backend/src/middleware/rateLimiters.js` enforces per-endpoint rate limits (`adminLoginLimiter`: 5/15m, `otpRequestLimiter`: 6/10m, `otpVerifyLimiter`: 12/10m, `registrationLimiter`: 10/15m, `portalLoginLimiter`: 15/15m, `apiGeneralLimiter`: 600/15m in production).
- Single-use HMAC-signed math CAPTCHA (`backend/src/security/captcha.js`) protects registration and sponsor inquiry endpoints.
- `honeypotAndSystemFileGuard` blocks probes for `/.env`, `/.git`, `/wp-admin`, `.db`, `.sqlite`, `.log`, `.key`, `.pem`, and `/backend`.
- **Infrastructure note**: Application-level rate limiting mitigates credential stuffing and API abuse, but volumetric DDoS protection requires upstream reverse-proxy/CDN/WAF filtering (e.g., Cloudflare).

## 5. File Upload & Path Traversal Security
- `backend/src/security/uploadSecurity.js` validates file extensions, MIME types, and binary magic bytes (`PNG`, `JPEG`, `WEBP`, clean `PDF` without `/JavaScript`/`/JS`), rejects executables (`MZ`, `\x7FELF`, `#!`) and active HTML/SVG payloads, and stores files in `private_uploads` + encrypted DB blobs.
- `getSafeStoredFilename` strips directory components and rejects `..` traversal.

## 6. SSRF Protection
- `backend/src/security/ssrf/ssrfGuard.js` blocks loopback, RFC1918 private, CGNAT, link-local/cloud metadata (`169.254.169.254`), IPv6 ULA/link-local, non-HTTP(S) schemes, and embedded URL credentials. Applied to external website inputs in `sponsorController.js`.
