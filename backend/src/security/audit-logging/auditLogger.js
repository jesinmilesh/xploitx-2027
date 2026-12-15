'use strict';

const crypto = require('crypto');

function requestCorrelationMiddleware(req, res, next) {
    const incoming = req.headers && req.headers['x-request-id'];
    const cleanIncoming = incoming && /^[a-zA-Z0-9._-]{8,64}$/.test(String(incoming).trim())
        ? String(incoming).trim()
        : null;
    const correlationId = cleanIncoming || crypto.randomUUID();
    req.correlationId = correlationId;
    res.setHeader('X-Request-Id', correlationId);
    return next();
}

function redactSensitiveText(text) {
    return String(text || '')
        .replace(/(\b(?:otp|code|password|token|secret|pass|mfa_secret|apiKey)\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
        .replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, 'Bearer [REDACTED]')
        .replace(/xkeysib-[a-zA-Z0-9-]+/gi, 'xkeysib-[REDACTED]')
        .replace(/mongodb\+srv:\/\/[^@\s]+@/gi, 'mongodb+srv://[REDACTED]@');
}

module.exports = {
    requestCorrelationMiddleware,
    redactSensitiveText
};
