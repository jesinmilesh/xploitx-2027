# Security Overview — XPLOITX International 2027

## Architecture Summary
XPLOITX International 2027 uses a layered security architecture across the Express 5 backend (`backend/src/`), static/browser frontend (`frontend/`), shared validation layer (`shared/`), and Docker deployment (`Dockerfile`, `docker-compose.yml`).

## Centralized Security Modules (`backend/src/security/`)
- **Encryption & Key Management (`backend/src/security/encryption/`)**:
  - `encryption.types.js` — Cipher constants (`aes-256-gcm`, 12-byte IV, 16-byte tag) and sensitive field catalog.
  - `key-management.service.js` — HKDF-SHA256 key derivation, versioned key lookup (`v2:k1:...`), key rotation support (`ENCRYPTION_PREVIOUS_KEYS`), environment separation, and keyed HMAC-SHA256 blind indexing (`computeSearchableHmac`).
  - `encryption.service.js` — Authenticated AES-256-GCM encryption (`encryptString`, `encryptJson`, `encryptFieldIfPresent`).
  - `decryption.service.js` — Authenticated decryption with tag verification (`decryptString`, `decryptJson`, `rotateEncryptedPayload`), supporting both `v2:` and legacy `v1:` envelopes.
  - `encryption.middleware.js` — Record-level sensitive field encryption/decryption helpers.
- **Cryptography & OTP Utilities (`backend/src/security/crypto.js`)**: HMAC-SHA256 purpose-bound OTP hashing, CSPRNG 6-digit OTP generation, constant-time comparisons (`crypto.timingSafeEqual`), and OD verification HMACs.
- **Authentication & Sessions (`backend/src/security/secrets.js`, `backend/src/middleware/authMiddleware.js`, `backend/src/services/authService.js`)**: HS256 JWTs with `jti` (`crypto.randomUUID()`), persistent token revocation (`RevokedToken` / `revoked_tokens`), `HttpOnly`/`SameSite=Lax`/`Secure` cookies, and `bcrypt` password hashing (cost 12).
- **MFA & RBAC (`backend/src/security/mfa.js`, `backend/src/security/rbac.js`)**: RFC 6238 TOTP verification and role-based permission enforcement (`ROLE_PERMISSIONS`).
- **CSRF Protection (`backend/src/security/csrf/csrfProtection.js`)**: Double-submit `xploitx_csrf_token` cookie + `X-CSRF-Token` header verification and `Origin`/`Referer` allowlist validation.
- **Security Headers (`backend/src/security/headers/securityHeaders.js`)**: Helmet CSP (without `'unsafe-eval'`), HSTS (production), `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Input & NoSQL Sanitization (`backend/src/security/sanitize.js`, `backend/src/validators/schemas.js`)**: Recursive `$`/dot-notation/prototype-pollution stripping + Zod schema validation.
- **File Upload Security (`backend/src/security/uploadSecurity.js`)**: 5 MB limit, memory storage, magic-byte inspection (`PNG`, `JPEG`, `WEBP`, clean `PDF`), active content rejection (`<script>`, `<svg>`, PE/ELF, PDF `/JS`), private storage outside webroot, and authenticated download (`backend/src/controllers/uploadController.js`).
- **SSRF Protection (`backend/src/security/ssrf/ssrfGuard.js`)**: Blocks loopback, private RFC1918, CGNAT, link-local/cloud metadata (`169.254.169.254`), IPv6 ULA/link-local, and embedded credentials.
- **Rate Limiting & Honeypot (`backend/src/middleware/rateLimiters.js`)**: Endpoint-specific rate limiters + scanner/dotfile blocking (`/.env`, `/.git`, `.db`, `.sqlite`, `.log`).
- **Audit Logging & Monitoring (`backend/src/security/audit-logging/auditLogger.js`, `backend/src/utils/logger.js`, `backend/src/security/security-monitoring/securityStatusService.js`)**: Request correlation IDs (`X-Request-Id`), secret redaction, persistent audit logs, and admin-only `/api/security/status`.
