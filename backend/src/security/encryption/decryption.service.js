'use strict';

const crypto = require('crypto');
const {
    CIPHER_ALGORITHM,
    IV_LENGTH_BYTES,
    AUTH_TAG_LENGTH_BYTES,
    LEGACY_ENCRYPTION_PREFIX,
    VERSIONED_ENCRYPTION_PREFIX
} = require('./encryption.types');
const { getKeyEntryById, getLegacyV1KeyBuffer } = require('./key-management.service');
const { encryptString } = require('./encryption.service');

function decryptWithKey(key, ivHex, tagHex, cipherHex) {
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    if (iv.length !== IV_LENGTH_BYTES || tag.length !== AUTH_TAG_LENGTH_BYTES) {
        throw new Error('Invalid AES-GCM IV or authentication tag length.');
    }
    const decipher = crypto.createDecipheriv(CIPHER_ALGORITHM, key, iv, {
        authTagLength: AUTH_TAG_LENGTH_BYTES
    });
    decipher.setAuthTag(tag);
    let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}

function decryptString(storedText, options = {}) {
    const {
        throwOnError = false,
        fallbackText = '[Encrypted message - Decryption unavailable]'
    } = options;

    if (storedText === null || storedText === undefined || typeof storedText !== 'string') {
        return '';
    }

    if (storedText.startsWith(VERSIONED_ENCRYPTION_PREFIX)) {
        try {
            const parts = storedText.slice(VERSIONED_ENCRYPTION_PREFIX.length).split(':');
            if (parts.length !== 4) {
                throw new Error('Malformed v2 ciphertext envelope.');
            }
            const [keyId, ivHex, tagHex, cipherHex] = parts;
            const entry = getKeyEntryById(keyId);
            if (!entry) {
                throw new Error(`Encryption key version "${keyId}" not available.`);
            }
            return decryptWithKey(entry.key, ivHex, tagHex, cipherHex);
        } catch (err) {
            if (throwOnError) throw err;
            return fallbackText;
        }
    }

    if (storedText.startsWith(LEGACY_ENCRYPTION_PREFIX)) {
        try {
            const parts = storedText.slice(LEGACY_ENCRYPTION_PREFIX.length).split(':');
            if (parts.length !== 3) {
                throw new Error('Malformed v1 ciphertext envelope.');
            }
            const [ivHex, tagHex, cipherHex] = parts;
            return decryptWithKey(getLegacyV1KeyBuffer(), ivHex, tagHex, cipherHex);
        } catch (err) {
            if (throwOnError) throw err;
            return fallbackText;
        }
    }

    return storedText;
}

function decryptFieldIfPresent(value, options = {}) {
    if (value === null || value === undefined) return value;
    if (typeof value !== 'string' || !value) return value;
    return decryptString(value, { fallbackText: '', ...options });
}

function decryptJson(storedText, fallbackObj = {}) {
    if (!storedText || typeof storedText !== 'string') return fallbackObj;
    const plain = decryptString(storedText, { throwOnError: false, fallbackText: '' });
    if (!plain) return fallbackObj;
    try {
        return JSON.parse(plain);
    } catch {
        return fallbackObj;
    }
}

function rotateEncryptedPayload(storedText) {
    if (!storedText || typeof storedText !== 'string') return storedText;
    const plain = decryptString(storedText, { throwOnError: true });
    return encryptString(plain);
}

module.exports = {
    decryptString,
    decryptFieldIfPresent,
    decryptJson,
    rotateEncryptedPayload
};
