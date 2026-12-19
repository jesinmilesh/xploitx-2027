'use strict';

const helmet = require('helmet');

function createSecurityHeadersMiddleware(prod) {
    const helmetMiddleware = helmet({
        contentSecurityPolicy: prod ? {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'", 'blob:', 'https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net', 'https://unpkg.com', 'https://static.cloudflareinsights.com'],
                scriptSrcAttr: ["'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com', 'https://use.fontawesome.com'],
                fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com', 'https://use.fontawesome.com'],
                imgSrc: ["'self'", 'data:', 'blob:', 'https://img.icons8.com', 'https://quickchart.io', 'https://*.google.com', 'https://*.googleapis.com'],
                connectSrc: ["'self'", 'blob:', 'data:', 'https://quickchart.io', 'https://*.google.com', 'https://*.googleapis.com', 'https://static.cloudflareinsights.com'],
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
    });

    return (req, res, next) => {
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
        return helmetMiddleware(req, res, next);
    };
}

module.exports = {
    createSecurityHeadersMiddleware
};
