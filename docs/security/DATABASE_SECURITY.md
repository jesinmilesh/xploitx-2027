# Database Security — XPLOITX International 2027

## 1. Supported Engines & Connection Hygiene (`backend/src/config/database.js`)
- **Production**: MongoDB / MongoDB Atlas via Mongoose (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 4500`, `connectTimeoutMS: 4500`, `socketTimeoutMS: 45000`). Production refuses to fall back to SQLite unless `ALLOW_SQLITE_IN_TEST === 'true'`.
- **Development / Isolated Test**: SQLite with `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000`, `PRAGMA foreign_keys = ON`.
- **URI Sanitization**: `getMongoUri()` strips copy-paste angle brackets from database paths.

## 2. Application-Layer Encryption at Rest
Sensitive fields are encrypted before persistence via `backend/src/security/encryption/` (`AES-256-GCM` with `HKDF-SHA256` keys):
- `Team.transaction_id` / `teams.transaction_id` (plus keyed HMAC-SHA256 `transaction_id_hmac` for duplicate UTR detection)
- `Member.register_no` / `members.register_no`
- `RegistrationDraft.draft_data` / `registration_drafts.draft_data`
- `PaymentProofBlob.data_base64` / `payment_proof_blobs.data_base64`
- `AdminUser.mfa_secret` / `admin_users.mfa_secret`
- `TeamMessage.message_text` / `team_messages.message_text`
- `SponsorInquiry.notes` / `sponsor_inquiries.notes`

## 3. Injection & Production Safety Guards
- `requestSanitizerMiddleware` (`backend/src/security/sanitize.js`) blocks MongoDB `$` operators, dot-notation injection, and prototype pollution.
- SQLite queries use parameterized `?` placeholders.
- `checkProductionSafety()` (`backend/src/config/env.js`) blocks destructive production operations unless `ALLOW_DESTRUCTIVE_PRODUCTION_OPERATIONS === 'CONFIRMED_AND_APPROVED'`.
- `scripts/verify-build.js` and `.github/workflows/ci-cd.yml` fail the build if `.db`/`.sqlite` or `.env` files are tracked in Git.
