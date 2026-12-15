'use strict';

const crypto = require('crypto');
const { getOtpSalt } = require('../config/env');
const {
    VERSIONED_ENCRYPTION_PREFIX,
    encryptString,
    decryptString
} = require('./encryption');

const MESSAGE_ENCRYPTION_PREFIX = VERSIONED_ENCRYPTION_PREFIX;

function encryptMessagePayload(plainText) {
    if (plainText === null || plainText === undefined) return '';
    return encryptString(String(plainText));
}

function decryptMessagePayload(storedText) {
    if (!storedText || typeof storedText !== 'string') return '';
    return decryptString(storedText, {
        throwOnError: false,
        fallbackText: '[Encrypted message - Decryption unavailable]'
    });
}

function hashOtp(identifier, rawOtp, purpose = 'default') {
    const salt = getOtpSalt();
    const cleanId = String(identifier || '').trim().toLowerCase();
    const cleanPurpose = String(purpose || 'default').trim().toLowerCase();
    return crypto
        .createHmac('sha256', salt)
        .update(`${cleanPurpose}:${cleanId}:${String(rawOtp || '').trim()}`)
        .digest('hex');
}

function generateSecureOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}

function sha256Hex(value) {
    return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

function timingSafeEqualHex(aHex, bHex) {
    if (typeof aHex !== 'string' || typeof bHex !== 'string' || aHex.length === 0 || aHex.length !== bHex.length) {
        return false;
    }
    try {
        const aBuf = Buffer.from(aHex, 'hex');
        const bBuf = Buffer.from(bHex, 'hex');
        return aBuf.length > 0 && aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
    } catch {
        return false;
    }
}

function timingSafeEqualStr(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const aBuf = Buffer.from(a, 'utf8');
    const bBuf = Buffer.from(b, 'utf8');
    return aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
}

function buildOdVerificationHash({ referenceId, teamId, rosterSnapshot }) {
    const normalizedRoster = typeof rosterSnapshot === 'string'
        ? rosterSnapshot
        : JSON.stringify(rosterSnapshot || []);
    return crypto
        .createHmac('sha256', getOtpSalt())
        .update(`${referenceId}|${teamId}|${normalizedRoster}`)
        .digest('hex');
}

module.exports = {
    MESSAGE_ENCRYPTION_PREFIX,
    encryptMessagePayload,
    decryptMessagePayload,
    hashOtp,
    generateSecureOtp,
    sha256Hex,
    timingSafeEqualHex,
    timingSafeEqualStr,
    buildOdVerificationHash
};
