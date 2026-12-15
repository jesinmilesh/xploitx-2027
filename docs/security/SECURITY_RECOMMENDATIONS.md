# Security Recommendations & Remaining Infrastructure Controls

## Application-Level Follow-Ups
1. **Migrate `portal.html` reload state to cookie-only**: `portal.html` currently stores `xploitx_portal_token` in `sessionStorage` for page-reload convenience alongside the `HttpOnly` cookie. Switching page-load initialization to call `GET /api/portal/team` with `HttpOnly` cookies + `X-CSRF-Token` will eliminate all browser-accessible JWT storage.
2. **Eliminate inline `onclick=` attributes**: Refactoring remaining inline event handlers in HTML templates to `addEventListener` will allow removing `'unsafe-inline'` from `scriptSrc` / `scriptSrcAttr` in `backend/src/security/headers/securityHeaders.js`.

## Infrastructure & Deployment Controls (Owner Configuration)
1. **TLS 1.2+/1.3 Reverse Proxy**: Terminate HTTPS in Nginx/Caddy/Cloudflare in front of the Docker container (`PORT=3000`) and ensure `X-Forwarded-Proto: https` is forwarded.
2. **DDoS & WAF Protection**: Application-level `express-rate-limit` cannot stop volumetric L3/L4/L7 DDoS floods. Enable Cloudflare / GCP Cloud Armor WAF and rate-limiting rules at the edge.
3. **Database Least Privilege & Backups**: Restrict MongoDB Atlas network access to the production VM IP and use a dedicated database user with read/write permissions only on the `xploitx_2027` database, with automated encrypted snapshots enabled.
4. **Egress Firewall**: Restrict outbound network access from the application VM/container to required destinations only (MongoDB Atlas, Brevo API, DNS).
5. **Centralized Log Aggregation**: Ship Docker container logs and `admin_activity.log` to an immutable log sink (e.g., GCP Cloud Logging).
