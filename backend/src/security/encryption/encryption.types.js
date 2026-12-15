'use strict';

const CIPHER_ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH_BYTES = 32;
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

const LEGACY_ENCRYPTION_PREFIX = 'v1:';
const VERSIONED_ENCRYPTION_PREFIX = 'v2:';

const SENSITIVE_FIELD_CATALOG = Object.freeze({
    Team: ['transaction_id'],
    Member: ['register_no'],
    RegistrationDraft: ['draft_data'],
    PaymentProofBlob: ['data_base64'],
    AdminUser: ['mfa_secret'],
    TeamMessage: ['message_text'],
    SponsorInquiry: ['notes']
});

module.exports = {
    CIPHER_ALGORITHM,
    KEY_LENGTH_BYTES,
    IV_LENGTH_BYTES,
    AUTH_TAG_LENGTH_BYTES,
    LEGACY_ENCRYPTION_PREFIX,
    VERSIONED_ENCRYPTION_PREFIX,
    SENSITIVE_FIELD_CATALOG
};
