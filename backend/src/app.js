'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const zlib = require('zlib');

const { getAllowedOrigins, normalizeOriginValue, isProduction } = require('./config/env');
const { initialiseDatabase, isDbMongo, getSqliteDb } = require('./config/database');
const { requestSanitizerMiddleware } = require('./security/sanitize');
const { apiGeneralLimiter, honeypotAndSystemFileGuard } = require('./middleware/rateLimiters');
const { notFoundApiHandler, globalErrorHandler } = require('./middleware/errorHandler');
const { createRouter } = require('./routes');

const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

function createApp() {
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', 1);

    const prod = isProduction();

    app.use((req, res, next) => {
        if (prod && !process.env.ALLOW_HTTP_LOCALHOST) {
            const proto = req.headers['x-forwarded-proto'];
            if (proto && String(proto).toLowerCase() === 'http') {
                return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
            }
        }
        return next();
    });

    // Lightweight gzip compression for text/CSS/JS/JSON/SVG/XML responses >= 1 KiB
    app.use((req, res, next) => {
        const acceptEncoding = String(req.headers['accept-encoding'] || '');
        if (req.method === 'HEAD' || !/\bgzip\b/i.test(acceptEncoding)) {
            return next();
        }
        const origWrite = res.write.bind(res);
        const origEnd = res.end.bind(res);
        const chunks = [];
        let bypassed = false;

        function shouldCompress() {
            if (res.headersSent || res.getHeader('Content-Encoding')) return false;
            const ct = String(res.getHeader('Content-Type') || '').toLowerCase();
            return /^(text\/|application\/(javascript|json|xml|xhtml\+xml)|image\/svg\+xml)/.test(ct);
        }

        res.write = function (chunk, encoding, cb) {
            if (bypassed) return origWrite(chunk, encoding, cb);
            if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
            if (typeof encoding === 'function') encoding();
            else if (typeof cb === 'function') cb();
            return true;
        };

        res.end = function (chunk, encoding, cb) {
            if (bypassed) return origEnd(chunk, encoding, cb);
            if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
            const raw = Buffer.concat(chunks);
            if (raw.length < 1024 || !shouldCompress()) {
                bypassed = true;
                return origEnd(raw, cb);
            }
            zlib.gzip(raw, (err, compressed) => {
                if (err || compressed.length >= raw.length) {
                    bypassed = true;
                    return origEnd(raw, cb);
                }
                res.removeHeader('Content-Length');
                res.setHeader('Content-Encoding', 'gzip');
                res.setHeader('Vary', 'Accept-Encoding');
                bypassed = true;
                return origEnd(compressed, cb);
            });
        };
        return next();
    });

    app.use(helmet({
        contentSecurityPolicy: prod ? {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'blob:', 'https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net', 'https://unpkg.com'],
                scriptSrcAttr: ["'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com', 'https://use.fontawesome.com'],
                fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com', 'https://use.fontawesome.com'],
                imgSrc: ["'self'", 'data:', 'blob:', 'https://img.icons8.com', 'https://quickchart.io', 'https://*.google.com', 'https://*.googleapis.com'],
                connectSrc: ["'self'", 'blob:', 'data:', 'https://quickchart.io', 'https://*.google.com', 'https://*.googleapis.com'],
                frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com', 'https://*.google.com'],
                workerSrc: ["'self'", 'blob:'],
                frameAncestors: ["'none'"],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                formAction: ["'self'"]
            }
        } : false,
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: false,
        frameguard: { action: 'deny' },
        hsts: prod ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
        permittedCrossDomainPolicies: { permittedPolicies: 'none' }
    }));

    const LOCAL_ORIGIN_RX = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

    app.use(cors((req, callback) => {
        const rawOrigin = String(req.headers.origin || '').trim();
        if (!rawOrigin) {
            return callback(null, { origin: true, credentials: true });
        }

        const normalizedOrigin = normalizeOriginValue(rawOrigin);
        const allowedOrigins = getAllowedOrigins();
        const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
            .split(',')[0]
            .trim()
            .toLowerCase();

        let sameHost = false;
        try {
            const parsedOrigin = new URL(rawOrigin);
            const originHost = parsedOrigin.host.toLowerCase();
            if (requestHost && originHost === requestHost) {
                sameHost = !prod || parsedOrigin.protocol === 'https:';
            }
        } catch {
            sameHost = false;
        }

        if (
            LOCAL_ORIGIN_RX.test(normalizedOrigin) ||
            allowedOrigins.includes(normalizedOrigin) ||
            sameHost
        ) {
            return callback(null, { origin: true, credentials: true });
        }

        return callback(new Error(`CORS Policy Blocked: Origin ${rawOrigin} not permitted.`));
    }));

    app.use(express.json({ limit: '6mb' }));
    app.use(express.urlencoded({ extended: true, limit: '2mb' }));
    app.use(requestSanitizerMiddleware);
    app.use(honeypotAndSystemFileGuard);
    app.use('/api', apiGeneralLimiter);

    // Ensure lazy DB initialization for every serverless invocation or API call
    app.use(async (req, res, next) => {
        if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads') && !req.path.startsWith('/verify-od')) {
            return next();
        }
        try {
            if (!isDbMongo() && !getSqliteDb()) {
                await initialiseDatabase();
            }
            return next();
        } catch (err) {
            return res.status(503).json({ error: 'Database initialization unavailable. Please try again later.' });
        }
    });

    // Mount structured routes first
    app.use('/', createRouter());

    // Canonical structured frontend asset routes
    app.use('/css', express.static(path.join(FRONTEND_DIR, 'css'), { maxAge: prod ? '7d' : 0 }));
    app.use('/js', express.static(path.join(FRONTEND_DIR, 'js'), { maxAge: prod ? '7d' : 0 }));
    app.use('/assets', express.static(path.join(FRONTEND_DIR, 'assets'), { maxAge: prod ? '30d' : 0 }));
    app.use('/pages', express.static(path.join(FRONTEND_DIR, 'pages'), { index: false }));

    // Compatibility static fallback folders (non-executable assets only)
    app.use('/tracks', express.static(path.join(FRONTEND_DIR, 'assets/tracks'), { maxAge: prod ? '30d' : 0 }));
    app.use('/gallery', express.static(path.join(FRONTEND_DIR, 'assets/gallery'), { maxAge: prod ? '30d' : 0 }));
    app.use(express.static(path.join(FRONTEND_DIR, 'assets/brand'), { index: false, maxAge: prod ? '30d' : 0 }));
    app.use(express.static(path.join(FRONTEND_DIR, 'assets/team'), { index: false, maxAge: prod ? '30d' : 0 }));
    app.use(express.static(path.join(FRONTEND_DIR, 'assets/sponsors'), { index: false, maxAge: prod ? '30d' : 0 }));
    app.use(express.static(path.join(FRONTEND_DIR, 'assets/docs'), { index: false, maxAge: prod ? '7d' : 0 }));

    app.use('/api', notFoundApiHandler);
    app.use(globalErrorHandler);

    return app;
}

module.exports = {
    createApp
};
