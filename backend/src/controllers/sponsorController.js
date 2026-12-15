'use strict';

const crypto = require('crypto');
const { isDbMongo, getSqliteDb } = require('../config/database');
const { SponsorInquiry } = require('../models/mongooseModels');
const { sponsorInquirySchema } = require('../validators/schemas');
const { verifyCaptchaChallenge } = require('../security/captcha');
const { encryptFieldIfPresent } = require('../security/encryption');
const { validateOutboundUrl } = require('../security/ssrf/ssrfGuard');
const { extractClientIp } = require('../middleware/rateLimiters');
const { logActivity } = require('../utils/logger');

async function submitSponsorInquiry(req, res, next) {
    try {
        if (!isDbMongo() && !getSqliteDb()) {
            return res.status(503).json({ error: 'Database unavailable. Please try again shortly.' });
        }

        const parsed = sponsorInquirySchema.safeParse(req.body || {});
        if (!parsed.success) {
            const firstErr = parsed.error.issues && parsed.error.issues[0];
            return res.status(400).json({
                error: firstErr ? firstErr.message : 'Invalid sponsor inquiry details.',
                fields: (parsed.error.issues || []).map((i) => ({
                    field: i.path.join('.'),
                    message: i.message
                }))
            });
        }

        const data = parsed.data;
        if (data.website) {
            const urlCheck = await validateOutboundUrl(data.website, { resolveDns: false });
            if (!urlCheck.valid) {
                return res.status(400).json({ error: urlCheck.error || 'Invalid or restricted company website URL.' });
            }
        }
        const captchaOk = await verifyCaptchaChallenge(data.captchaToken, data.captchaAnswer);
        if (!captchaOk) {
            return res.status(400).json({
                error: 'Invalid or expired security verification answer. Please refresh the CAPTCHA and try again.'
            });
        }

        const inquiryId = `SPN-INQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
        const companyLower = data.companyName.trim().toLowerCase();
        const emailLower = data.email.trim().toLowerCase();

        if (isDbMongo()) {
            const existing = await SponsorInquiry.findOne({ email_lower: emailLower }).lean();
            if (existing) {
                return res.status(409).json({
                    error: `A sponsorship inquiry with ${data.email} has already been submitted (${existing.inquiry_id}).`
                });
            }

            await SponsorInquiry.create({
                inquiry_id: inquiryId,
                company_name: data.companyName,
                company_name_lower: companyLower,
                website: data.website || '',
                contact_person: data.contactPerson,
                designation: data.designation,
                email: data.email,
                email_lower: emailLower,
                phone: data.phone,
                industry_category: data.industryCategory,
                sponsorship_tier: data.sponsorshipTier,
                estimated_amount: Number(data.estimatedAmount || 0),
                location: data.location,
                notes: data.notes ? encryptFieldIfPresent(data.notes) : '',
                status: 'NEW'
            });
        } else {
            const db = getSqliteDb();
            const existing = await db.get(
                'SELECT inquiry_id FROM sponsor_inquiries WHERE email_lower = ?',
                [emailLower]
            );
            if (existing) {
                return res.status(409).json({
                    error: `A sponsorship inquiry with ${data.email} has already been submitted (${existing.inquiry_id}).`
                });
            }

            await db.run(
                `INSERT INTO sponsor_inquiries (
                    inquiry_id, company_name, company_name_lower, website, contact_person, designation,
                    email, email_lower, phone, industry_category, sponsorship_tier, estimated_amount,
                    location, notes, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW')`,
                [
                    inquiryId,
                    data.companyName,
                    companyLower,
                    data.website || '',
                    data.contactPerson,
                    data.designation,
                    data.email,
                    emailLower,
                    data.phone,
                    data.industryCategory,
                    data.sponsorshipTier,
                    Number(data.estimatedAmount || 0),
                    data.location,
                    data.notes ? encryptFieldIfPresent(data.notes) : ''
                ]
            );
        }

        await logActivity('SPONSOR INQUIRY', `${data.companyName} (${data.sponsorshipTier}) submitted inquiry ${inquiryId}`, {
            actor: data.contactPerson,
            role: 'sponsor_prospect',
            ip: extractClientIp(req)
        });

        return res.status(201).json({
            success: true,
            inquiryId,
            message: 'Thank you! Your sponsorship inquiry has been recorded. Our Sponsorship & Partnerships team will reach out shortly.'
        });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    submitSponsorInquiry
};
