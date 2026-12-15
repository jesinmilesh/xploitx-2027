'use strict';

const dns = require('dns').promises;
const net = require('net');

const BLOCKED_HOSTNAMES = new Set([
    'localhost',
    'localhost.localdomain',
    'metadata.google.internal',
    'metadata',
    '169.254.169.254'
]);

function isPrivateIpv4(ip) {
    const parts = ip.split('.').map((n) => parseInt(n, 10));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // Multicast & reserved
    return false;
}

function isPrivateOrReservedIp(ip) {
    const clean = String(ip || '').trim().toLowerCase();
    if (!clean) return true;
    if (clean.startsWith('::ffff:')) {
        return isPrivateIpv4(clean.slice(7));
    }
    const ver = net.isIP(clean);
    if (ver === 4) return isPrivateIpv4(clean);
    if (ver === 6) {
        if (clean === '::1' || clean === '::') return true;
        if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // Unique local fc00::/7
        if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) return true; // Link-local fe80::/10
        return false;
    }
    return true;
}

async function validateOutboundUrl(rawUrl, { resolveDns = false, allowedProtocols = ['https:', 'http:'] } = {}) {
    const input = String(rawUrl || '').trim();
    if (!input) return { valid: false, error: 'URL is required.' };

    let parsed;
    try {
        parsed = new URL(input);
    } catch {
        return { valid: false, error: 'Malformed URL.' };
    }

    if (!allowedProtocols.includes(parsed.protocol)) {
        return { valid: false, error: 'Unsupported URL protocol.' };
    }
    if (parsed.username || parsed.password) {
        return { valid: false, error: 'Embedded credentials in URLs are prohibited.' };
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!hostname || BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
        return { valid: false, error: 'Internal or loopback hostnames are prohibited.' };
    }

    if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
        return { valid: false, error: 'Private, loopback, or metadata IP addresses are prohibited.' };
    }

    if (resolveDns && !net.isIP(hostname)) {
        try {
            const records = await dns.lookup(hostname, { all: true });
            for (const rec of records) {
                if (isPrivateOrReservedIp(rec.address)) {
                    return { valid: false, error: 'Target hostname resolves to a restricted internal IP.' };
                }
            }
        } catch {
            return { valid: false, error: 'Unable to resolve external hostname safely.' };
        }
    }

    return { valid: true, url: parsed.toString(), hostname };
}

module.exports = {
    isPrivateOrReservedIp,
    validateOutboundUrl
};
