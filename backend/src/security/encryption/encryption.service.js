'use strict';

const crypto = require('crypto');
const {
    CIPHER_ALGORITHM,
    IV_LENGTH_BYTES,
    LEGACY_ENCRYPTION_PREFIX,
    VERSIONED_ENCRYPTION_PREFIX
} = require('./encryption.types');
const { getActiveKeyEntry } = require('./key-management.service');

function isEncryptedValue(value) {
    if (typeof value !== 'string') return false;
    return value.startsWith(VERSIONED_ENCRYPTION_PREFIX) || value.startsWith(LEGACY_ENCRYPTION_PREFIX);
}

function encryptString(plainText) {
    if (plainText === null || plainText === undefined) return '';
    const textStr = String(plainText);
    const { keyId, key } = getActiveKeyEntry();
    const iv = crypto.randomBytes(IV_LENGTH_BYTES);
    const cipher = crypto.createCipheriv(CIPHER_ALGORITHM, key, iv);
    let encrypted = cipher.update(textStr, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag().toString('hex');
    return `${VERSIONED_ENCRYPTION_PREFIX}${keyId}:${iv.toString('hex')}:${tag}:${encrypted}`;
}

function encryptFieldIfPresent(value) {
    if (value === null || value === undefined) return value;
    const str = String(value);
    if (!str) return str;
    if (isEncryptedValue(str)) return str;
    return encryptString(str);
}

function encryptJson(value) {
    if (value === null || value === undefined) return '';
    return encryptString(JSON.stringify(value));
}

module.exports = {
    isEncryptedValue,
    encryptString,
    encryptFieldIfPresent,
    encryptJson
};
