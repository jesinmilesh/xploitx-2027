'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const { createProofUploader } = require('../security/uploadSecurity');
const { getCsrfTokenHandler } = require('../security/csrf/csrfProtection');
const { getSecurityPostureSummary } = require('../security/security-monitoring/securityStatusService');
const {
    verifyTeamAuth,
    verifyAdmin,
    requirePermission
} = require('../middleware/authMiddleware');
const {
    otpRequestLimiter,
    otpVerifyLimiter,
    registrationLimiter,
    portalLoginLimiter,
    portalRequestLimiter,
    qrRateLimiter
} = require('../middleware/rateLimiters');

const healthController = require('../controllers/healthController');
const otpController = require('../controllers/otpController');
const registrationController = require('../controllers/registrationController');
const sponsorController = require('../controllers/sponsorController');
const portalController = require('../controllers/portalController');
const odController = require('../controllers/odController');
const uploadController = require('../controllers/uploadController');

const upload = createProofUploader();
const FRONTEND_DIR = path.resolve(__dirname, '../../../frontend');

function sendPageFile(res, relPath, { cachePublic = false } = {}) {
    const target = path.join(FRONTEND_DIR, relPath);
    if (fs.existsSync(target)) {
        if (cachePublic) {
            res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
        }
        return res.sendFile(target);
    }
    return res.status(404).send('Page not found.');
}

function createRouter() {
    const router = express.Router();

    // ==========================================
    // FRONTEND CLEAN URLS & DOCUMENT VERIFICATION
    // ==========================================
    router.get(['/', '/index', '/index.html', '/home'], (req, res) => sendPageFile(res, 'index.html', { cachePublic: true }));
    router.get(['/robots.txt'], (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return sendPageFile(res, 'robots.txt');
    });
    router.get(['/sitemap.xml'], (req, res) => {
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return sendPageFile(res, 'sitemap.xml');
    });
    router.get(['/google055d25ee15558478', '/google055d25ee15558478.html'], (req, res) => sendPageFile(res, 'google055d25ee15558478.html'));

    const pageMappings = [
        [['/portal', '/portal.html'], 'pages/portal.html'],
        [['/register', '/register.html'], 'pages/register.html'],
        [['/register-international', '/register-international.html'], 'pages/register-international.html'],
        [['/register-national', '/register-national.html'], 'pages/register-national.html'],
        [['/about', '/about.html'], 'pages/about.html'],
        [['/challenges', '/challenges.html'], 'pages/challenges.html'],
        [['/schedule', '/schedule.html'], 'pages/schedule.html'],
        [['/rules', '/rules.html', '/rulebook'], 'pages/rules.html'],
        [['/leaderboard', '/leaderboard.html'], 'pages/leaderboard.html'],
        [['/gallery', '/gallery.html'], 'pages/gallery.html'],
        [['/prizes', '/prizes.html'], 'pages/prizes.html'],
        [['/faq', '/faq.html'], 'pages/faq.html'],
        [['/sponsor', '/sponsor.html', '/sponsors', '/sponsors.html'], 'pages/sponsor.html']
    ];
    for (const [routes, relPath] of pageMappings) {
        const isStaticInfoPage = !relPath.includes('portal') && !relPath.includes('register');
        router.get(routes, (req, res) => sendPageFile(res, relPath, { cachePublic: isStaticInfoPage }));
    }

    // Public OD verification view (QR scan target)
    router.get('/verify-od/:referenceId', odController.verifyOdHtmlPage);
    router.get('/api/verify/od/:referenceId', odController.verifyOdJsonEndpoint);

    // Legacy core script paths redirected safely to frontend canonical JS
    router.get('/api/core/system.js', (req, res) => sendPageFile(res, 'js/script.js'));
    router.get('/api/core/registration.js', (req, res) => sendPageFile(res, 'js/register.js'));

    // Protected payment proof downloads (no static /uploads exposure)
    router.get('/uploads/:filename', uploadController.getProtectedUpload);

    // ==========================================
    // HEALTH & REGISTRATION CAPABILITIES / CONFIG
    // ==========================================
    router.get('/api/health', healthController.getHealth);
    router.get('/api/visitors/count', healthController.getVisitorCount);
    router.post('/api/visitors/hit', qrRateLimiter, healthController.recordVisitorHit);
    router.get('/api/qr', qrRateLimiter, registrationController.generateQrEndpoint);
    router.get('/api/registration/pricing-config', registrationController.getPricingConfig);
    router.get('/api/registration/terms', registrationController.getRegistrationTerms);

    router.post('/api/registration/draft', otpRequestLimiter, registrationController.saveDraftHandler);
    router.get('/api/registration/draft/:token', registrationController.getDraftHandler);
    router.delete('/api/registration/draft/:token', registrationController.deleteDraftHandler);

    router.post('/api/international/interest', registrationLimiter, registrationController.registerInternationalInterest);
    router.post('/api/sponsors/inquiry', registrationLimiter, sponsorController.submitSponsorInquiry);

    // ==========================================
    // OTP, CAPTCHA & REGISTRATION WIZARD
    // ==========================================
    router.get('/api/auth/check-email', otpRequestLimiter, otpController.checkEmailAvailability);
    router.get('/api/auth/check-phone', otpRequestLimiter, otpController.checkPhoneAvailability);
    router.get('/api/auth/captcha-challenge', otpController.getCaptchaChallenge);
    router.get('/api/auth/csrf-token', getCsrfTokenHandler);
    router.get('/api/security/status', verifyAdmin, requirePermission('logs:read'), async (req, res) => {
        const posture = await getSecurityPostureSummary();
        return res.json({ success: true, posture });
    });

    router.post(['/api/auth/send-verification-otp', '/api/auth/send-otp'], otpRequestLimiter, otpController.sendVerificationOtp);
    router.post(['/api/auth/verify-email-otp', '/api/auth/verify-otp'], otpVerifyLimiter, otpController.verifyEmailOtpHandler);
    router.post('/api/auth/send-phone-otp', otpRequestLimiter, otpController.sendPhoneOtpHandler);
    router.post('/api/auth/verify-phone-otp', otpVerifyLimiter, otpController.verifyPhoneOtpHandler);

    router.post(
        '/api/auth/register-with-payment',
        registrationLimiter,
        upload.single('paymentProof'),
        registrationController.registerWithPayment
    );
    router.post(
        '/api/payment/upload',
        registrationLimiter,
        verifyTeamAuth,
        upload.single('paymentProof'),
        registrationController.uploadTeamPaymentProof
    );

    // ==========================================
    // PARTICIPANT TEAM PORTAL API
    // ==========================================
    router.post('/api/portal/request-otp', otpRequestLimiter, portalController.requestPortalOtp);
    router.post('/api/portal/login', portalLoginLimiter, portalController.portalLogin);
    router.post('/api/portal/logout', verifyTeamAuth, portalController.portalLogout);
    router.get('/api/portal/team', verifyTeamAuth, portalController.getPortalTeamDashboard);
    router.post('/api/portal/notifications/mark-read', verifyTeamAuth, portalController.markPortalNotificationsRead);
    router.post('/api/portal/change-requests', verifyTeamAuth, portalRequestLimiter, portalController.submitChangeRequest);
    router.get('/api/portal/messages', verifyTeamAuth, portalController.getPortalMessages);
    router.post('/api/portal/messages', verifyTeamAuth, portalRequestLimiter, portalController.postPortalMessage);
    router.post('/api/portal/messages/mark-read', verifyTeamAuth, portalController.markPortalMessagesRead);
    router.get('/api/portal/announcements', verifyTeamAuth, portalController.getPortalAnnouncements);
    router.post('/api/portal/announcements/:id/mark-read', verifyTeamAuth, portalController.markPortalAnnouncementRead);

    router.get('/api/portal/od-letter/status', verifyTeamAuth, odController.getPortalOdStatus);
    router.post('/api/portal/od-letter/request', verifyTeamAuth, portalRequestLimiter, odController.submitPortalOdRequest);
    router.get('/api/portal/od-letter/download', verifyTeamAuth, odController.downloadPortalOdPdf);

    return router;
}

module.exports = {
    createRouter
};
