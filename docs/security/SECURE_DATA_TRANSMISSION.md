# Secure Data Transmission — XPLOITX International 2027

## 1. HTTPS / TLS & HSTS
- `backend/src/app.js` trusts the first reverse-proxy hop (`app.set('trust proxy', 1)`) and issues a `301` redirect to `https://` in production whenever `x-forwarded-proto` is `http` (unless `ALLOW_HTTP_LOCALHOST` is set).
- `backend/src/security/headers/securityHeaders.js` enables HSTS in production (`maxAge: 63072000` / 2 years, `includeSubDomains: true`, `preload: true`).
- TLS termination and certificate management (TLS 1.2+ / 1.3) occur at the reverse proxy / hosting layer in front of the Docker container (`PORT=3000`).

## 2. HTTP Security Headers
Implemented via Helmet + custom middleware in `backend/src/security/headers/securityHeaders.js`:
- `Content-Security-Policy` (enforced in production, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, no `'unsafe-eval'`)
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
- `X-Powered-By` disabled (`app.disable('x-powered-by')`)

## 3. CORS & Payload Limits
- CORS (`backend/src/app.js`) validates `Origin` against `getAllowedOrigins()`, localhost origins (dev), and HTTPS same-host origins in production.
- Request body limits: `express.json({ limit: '6mb' })`, `express.urlencoded({ extended: true, limit: '2mb' })`, and `multer` file size limit `5MB` (`getMaxProofBytes()`).
