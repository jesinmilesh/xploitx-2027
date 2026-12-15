'use strict';

const crypto = require('crypto');
const { getAllowedOrigins, isProduction } = require('../../config/env');
const { timingSafeEqualStr } = require('../crypto');
const { parseCookies } = require('../secrets');

const CSRF_COOKIE_NAME = 'xploitx_csrf_token';
const CSRF_HEADER_NAME = 'x-csrf-token';

function getCsrfCookieOptions() {
    const prod = isProduction();
    const sameSiteRaw = String(process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
    const sameSite = ['strict', 'lax', 'none'].includes(sameSiteRaw) ? sameSiteRaw : 'lax';
    return {
        httpOnly: false,
        secure: prod || sameSite === 'none',
        sameSite,
        path: '/',
        maxAge: 24 * 60 * 60 * 1000
    };
}

function issueCsrfToken(req, res) {
    const cookies = parseCookies(req);
    const existing = cookies && cookies[CSRF_COOKIE_NAME];
    const token = existing && /^[a-f0-9]{64}$/i.test(existing)
        ? existing
        : crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
    return token;
}

function getCsrfTokenHandler(req, res) {
    const csrfToken = issueCsrfToken(req, res);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate, max-age=0');
    return res.json({ success: true, csrfToken });
}

function isAllowedOriginHeader(req) {
    const origin = req.headers && req.headers.origin;
    const referer = req.headers && req.headers.referer;
    const candidate = origin || (referer ? (() => {
        try { return new URL(referer).origin; } catch { return ''; }
    })() : '');

    if (!candidate) return false;
    if (candidate.startsWith('http://localhost') || candidate.startsWith('http://127.0.0.1')) return true;
    return getAllowedOrigins().includes(candidate.toLowerCase());
}

function validateCookieCsrf(req, source) {
    if (source !== 'cookie') return true;
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;

    const cookies = parseCookies(req);
    const cookieToken = String((cookies && cookies[CSRF_COOKIE_NAME]) || '').trim();
    const headerToken = String((req.headers && req.headers[CSRF_HEADER_NAME]) || '').trim();

    if (cookieToken) {
        if (!headerToken || !timingSafeEqualStr(cookieToken, headerToken)) {
            return false;
        }
        return isAllowedOriginHeader(req) || !req.headers.origin;
    }

    return isAllowedOriginHeader(req);
}

module.exports = {
    CSRF_COOKIE_NAME,
    CSRF_HEADER_NAME,
    issueCsrfToken,
    getCsrfTokenHandler,
    validateCookieCsrf
};
