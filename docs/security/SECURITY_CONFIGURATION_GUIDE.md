# Security Configuration Guide — XPLOITX International 2027

## Required Production Environment Variables
Configure these in `backend/.env` (never commit `.env` to Git):

```env
NODE_ENV=production
PORT=3000
APP_URL=https://www.xploitxctf.me
ALLOWED_ORIGINS=https://www.xploitxctf.me,https://xploitxctf.me

# Database (MongoDB Atlas with least-privilege user)
MONGODB_URI=mongodb+srv://<app_user>:<strong_password>@<cluster>/<db>?retryWrites=true&w=majority

# Cryptographic Secrets (generate each with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
JWT_SECRET=<64-hex-chars>
OTP_SALT=<64-hex-chars>
CAPTCHA_SECRET=<64-hex-chars>
ENCRYPTION_MASTER_KEY=<64-hex-chars>
ENCRYPTION_KEY_VERSION=k1
# Optional during key rotation:
# ENCRYPTION_PREVIOUS_KEYS=k0:<previous-64-hex-chars>

# Email OTP Transport (Brevo / SMTP)
BREVO_API_KEY=<brevo-api-key>
BREVO_SENDER_EMAIL=noreply@xploitxctf.me
BREVO_SENDER_NAME=XPLOITX 2027

# Cookie Settings
COOKIE_SAME_SITE=lax
```

## Key Rotation Procedure
1. Keep the current secret under its old version ID in `ENCRYPTION_PREVIOUS_KEYS` (e.g., `k1:<old_master_key>`).
2. Set `ENCRYPTION_KEY_VERSION=k2` and `ENCRYPTION_MASTER_KEY=<new_master_key>`.
3. Restart the container (`docker compose up -d --build`). Existing `v2:k1:` and `v1:` records remain readable while all new writes use `v2:k2:`.
4. Run an offline/maintenance migration script using `rotateEncryptedPayload()` from `backend/src/security/encryption` before retiring `k1` from `ENCRYPTION_PREVIOUS_KEYS`.
