'use strict';

const { encryptFieldIfPresent } = require('./encryption.service');
const { decryptFieldIfPresent } = require('./decryption.service');

function encryptSensitiveFields(record, fields = []) {
    if (!record || typeof record !== 'object') return record;
    const copy = { ...record };
    for (const field of fields) {
        if (Object.prototype.hasOwnProperty.call(copy, field) && copy[field]) {
            copy[field] = encryptFieldIfPresent(copy[field]);
        }
    }
    return copy;
}

function decryptSensitiveFields(record, fields = []) {
    if (!record || typeof record !== 'object') return record;
    const copy = { ...record };
    for (const field of fields) {
        if (Object.prototype.hasOwnProperty.call(copy, field) && typeof copy[field] === 'string' && copy[field]) {
            copy[field] = decryptFieldIfPresent(copy[field]);
        }
    }
    return copy;
}

module.exports = {
    encryptSensitiveFields,
    decryptSensitiveFields
};
