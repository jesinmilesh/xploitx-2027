# Encryption and Decryption Architecture — XPLOITX International 2027

## 1. Encryption at Rest (`backend/src/security/encryption/`)
- **Cipher**: `aes-256-gcm` (authenticated encryption with associated data / authentication tag).
- **Key Derivation**: `crypto.hkdfSync('sha256', masterSecret, salt, info, 32)` in `key-management.service.js`, separating keys by environment (`production` vs `development`) and key version (`ENCRYPTION_KEY_VERSION`, default `k1`).
- **Nonce / IV**: Unique 12-byte (`96-bit`) `crypto.randomBytes(12)` generated per encryption call.
- **Envelope Format**:
  - Current (`v2`): `v2:<keyId>:<ivHex>:<authTagHex>:<cipherHex>`
  - Legacy (`v1`, read-compatible): `v1:<ivHex>:<authTagHex>:<cipherHex>` (SHA-256 derived key)

## 2. Encrypted Fields & Searchable Blind Indexes
| Model / Table | Field | Protection |
|---|---|---|
| `Team` / `teams` | `transaction_id` | AES-256-GCM encrypted; `transaction_id_hmac` stores keyed HMAC-SHA256 for duplicate UTR checks |
| `Member` / `members` | `register_no` | AES-256-GCM encrypted |
| `RegistrationDraft` / `registration_drafts` | `draft_data` | AES-256-GCM encrypted JSON |
| `PaymentProofBlob` / `payment_proof_blobs` | `data_base64` | AES-256-GCM encrypted |
| `AdminUser` / `admin_users` | `mfa_secret` | AES-256-GCM encrypted |
| `TeamMessage` / `team_messages` | `message_text` | AES-256-GCM encrypted |
| `SponsorInquiry` / `sponsor_inquiries` | `notes` | AES-256-GCM encrypted |

## 3. Key Management & Rotation
- Keys are loaded from `ENCRYPTION_MASTER_KEY` (or `MESSAGE_ENCRYPTION_KEY` / derived fallback) and never hardcoded in source or exposed to frontend JS.
- Key rotation is supported via `ENCRYPTION_KEY_VERSION` + `ENCRYPTION_PREVIOUS_KEYS` (`k1:<oldSecret>,...` or JSON map) and `rotateEncryptedPayload(storedText)` in `decryption.service.js`.
- Existing plaintext records remain readable during gradual migration because `decryptString` passes through unprefixed legacy values.

## 4. Password & OTP Hashing
- **Admin/Operator passwords**: `bcrypt` (`^6.0.0`, cost factor `12`) in `backend/src/config/database.js` and `backend/src/services/authService.js`. Never reversibly encrypted.
- **OTPs**: Purpose-bound keyed HMAC-SHA256 (`hashOtp(identifier, otp, purpose)`) in `backend/src/security/crypto.js` with `crypto.timingSafeEqual` verification.
