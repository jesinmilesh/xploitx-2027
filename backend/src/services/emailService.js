'use strict';

const fs = require('fs');
const nodemailer = require('nodemailer');
const { getAppUrl } = require('../config/env');

function getEmailHeaderHtml(subtitle = 'DEPARTMENT OF CYBER SECURITY', appUrl = null) {
    const baseUrl = (appUrl || getAppUrl()).replace(/\/+$/, '');
    const deptText = subtitle && !subtitle.includes('PRATHYUSHA') ? subtitle : 'DEPARTMENT OF CYBER SECURITY';
    return `
        <table role="presentation" class="email-header-table" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse; width: 100%; margin-bottom: 16px;">
            <tr>
                <td class="email-header-logo-left" align="left" valign="middle" style="width: 68px; padding-right: 10px;">
                    <img src="${baseUrl}/assets/brand/PEC%20Logo.png" alt="Prathyusha Engineering College Logo" width="64" style="width: 64px; max-width: 100%; height: auto; display: block; border: 0; outline: none;" />
                </td>
                <td class="email-header-title" align="center" valign="middle" style="padding: 4px 6px; text-align: center;">
                    <div style="color: #0f172a; font-size: 14px; font-weight: 800; letter-spacing: 0.6px; line-height: 1.3; text-transform: uppercase; margin: 0;">PRATHYUSHA ENGINEERING COLLEGE</div>
                    <div style="color: #64748b; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase; margin: 2px 0;">(AN AUTONOMOUS INSTITUTION)</div>
                    <div style="color: #334155; font-size: 11.5px; font-weight: 700; letter-spacing: 0.6px; text-transform: uppercase; margin: 0 0 4px 0;">${deptText}</div>
                    <div style="display: inline-block; background-color: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 15px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; padding: 3px 12px; border-radius: 999px; margin-top: 2px;">XPLOITX 2027</div>
                </td>
                <td class="email-header-logo-right" align="right" valign="middle" style="width: 120px; padding-left: 10px;">
                    <img src="${baseUrl}/assets/brand/xploitx_logo.png" alt="XPLOITX 2027 Logo" width="118" style="width: 118px; max-width: 100%; height: auto; display: block; border: 0; outline: none; margin-left: auto;" />
                </td>
            </tr>
        </table>
        <div style="height: 2px; background: linear-gradient(90deg, #e2e8f0, #00d979, #e2e8f0); margin-bottom: 20px;"></div>
    `;
}

function getEmailFooterHtml(includeWhatsApp = true) {
    const whatsappIcon = includeWhatsApp ? `
        <a href="https://chat.whatsapp.com/LDDhYBN90bJEJWyAxEBLFR" target="_blank" rel="noopener noreferrer" class="footer-icon" style="text-decoration: none; margin: 0 10px; display: inline-block;">
            <img src="https://img.icons8.com/color/96/whatsapp.png" alt="WhatsApp Group" width="30" height="30" style="vertical-align: middle; border: 0;">
        </a>` : '';

    return `
        <div style="margin-top: 22px; text-align: center; padding-top: 16px; border-top: 1px solid #e2e8f0;">
            <p style="font-weight: 700; font-size: 11px; margin: 0 0 12px 0; color: #475569; letter-spacing: 0.8px; text-transform: uppercase;">CONNECT WITH US &amp; VENUE LOCATION</p>
            <div style="text-align: center;">
                <a href="https://www.instagram.com/xploitxctf" target="_blank" rel="noopener noreferrer" style="text-decoration: none; margin: 0 10px; display: inline-block;">
                    <img src="https://img.icons8.com/color/96/instagram-new.png" alt="Instagram" width="30" height="30" style="vertical-align: middle; border: 0;">
                </a>${whatsappIcon}
                <a href="https://maps.app.goo.gl/fEMAzGYaPhuvDfi86" target="_blank" rel="noopener noreferrer" style="text-decoration: none; margin: 0 10px; display: inline-block;">
                    <img src="https://img.icons8.com/color/96/google-maps.png" alt="Location Map" width="30" height="30" style="vertical-align: middle; border: 0;">
                </a>
            </div>
            <p style="margin: 12px 0 0 0; font-size: 11px; color: #64748b;">&copy; 2027 XPLOITX International CTF • Prathyusha Engineering College</p>
        </div>
    `;
}

function wrapEmailHtml(innerContent, subjectTitle = 'XPLOITX 2027 CTF') {
    const cleanTitle = String(subjectTitle || 'XPLOITX 2027 CTF').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${cleanTitle}</title>
    <style>
        @media only screen and (max-width: 600px) {
            .email-outer-wrap { padding: 10px !important; }
            .email-container-card { padding: 16px !important; border-radius: 10px !important; }
            .email-header-table, .email-header-table tr, .email-header-table td { display: block !important; width: 100% !important; text-align: center !important; padding: 4px 0 !important; }
            .email-header-logo-left img, .email-header-logo-right img { margin: 0 auto !important; }
            .email-inner-card { padding: 16px !important; }
            .email-otp-code { font-size: 24px !important; letter-spacing: 5px !important; padding: 12px !important; }
        }
    </style>
</head>
<body style="margin:0; padding:0; background-color:#f8fafc; font-family: Arial, Helvetica, sans-serif; color:#0f172a; -webkit-text-size-adjust:100%;">
    <div class="email-outer-wrap" style="padding: 18px 12px; background-color:#f8fafc;">
        <div class="email-container-card" style="max-width:620px; width:100%; box-sizing:border-box; margin:0 auto; padding:24px; background-color:#ffffff; border:1px solid #e2e8f0; border-top:4px solid #00d979; border-radius:14px;">
            ${innerContent}
        </div>
    </div>
</body>
</html>`;
}

async function sendEmail({ to, subject, text, html = null, attachments = [] }) {
    const recipientList = Array.isArray(to) ? to : [to];
    const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
    const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
    const sendgridApiKey = (process.env.SENDGRID_API_KEY || '').trim();
    const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_FROM_EMAIL || process.env.EMAIL_FROM || process.env.SMTP_USER || '').trim();
    const senderName = (process.env.BREVO_SENDER_NAME || 'XPLOITX 2027').trim();

    if (brevoApiKey && senderEmail) {
        try {
            const formattedAttachments = attachments
                .map((att) => {
                    let contentBase64 = '';
                    if (typeof att.content === 'string') contentBase64 = att.content;
                    else if (Buffer.isBuffer(att.content)) contentBase64 = att.content.toString('base64');
                    else if (att.path && fs.existsSync(att.path)) contentBase64 = fs.readFileSync(att.path).toString('base64');
                    return { name: att.filename || 'attachment.pdf', content: contentBase64 };
                })
                .filter((a) => a.content);

            const payload = {
                sender: { name: senderName, email: senderEmail },
                to: recipientList.map((e) => ({ email: e })),
                subject,
                htmlContent: html || `<p>${text}</p>`,
                textContent: text
            };
            if (formattedAttachments.length > 0) payload.attachment = formattedAttachments;

            const response = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                signal: AbortSignal.timeout(20000),
                headers: {
                    'api-key': brevoApiKey,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                return { success: true, delivered: true, provider: 'Brevo', messageId: data.messageId || data.id };
            }
            console.error('[EmailService] Brevo HTTP error:', response.status);
        } catch (err) {
            console.error('[EmailService] Brevo exception:', err.message);
        }
    }

    if (resendApiKey && senderEmail) {
        try {
            const formattedAttachments = attachments.map((att) => ({
                filename: att.filename,
                content: Buffer.isBuffer(att.content) ? att.content.toString('base64') : att.content
            }));
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                signal: AbortSignal.timeout(20000),
                headers: {
                    'Authorization': `Bearer ${resendApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from: `${senderName} <${senderEmail}>`,
                    to: recipientList,
                    subject,
                    html: html || `<p>${text}</p>`,
                    text,
                    ...(formattedAttachments.length ? { attachments: formattedAttachments } : {})
                })
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                return { success: true, delivered: true, provider: 'Resend', messageId: data.id };
            }
        } catch (err) {
            console.error('[EmailService] Resend exception:', err.message);
        }
    }

    if (sendgridApiKey && senderEmail) {
        try {
            const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
                method: 'POST',
                signal: AbortSignal.timeout(20000),
                headers: {
                    'Authorization': `Bearer ${sendgridApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    personalizations: [{ to: recipientList.map((e) => ({ email: e })) }],
                    from: { email: senderEmail, name: senderName },
                    subject,
                    content: [
                        { type: 'text/plain', value: text || '' },
                        ...(html ? [{ type: 'text/html', value: html }] : [])
                    ]
                })
            });
            if (response.status >= 200 && response.status < 300) {
                return { success: true, delivered: true, provider: 'SendGrid' };
            }
        } catch (err) {
            console.error('[EmailService] SendGrid exception:', err.message);
        }
    }

    const smtpHost = (process.env.SMTP_HOST || '').trim();
    const smtpUser = (process.env.SMTP_USER || process.env.EMAIL_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').replace(/\s+/g, '');

    if (!smtpHost && (!smtpUser || !smtpPass)) {
        return {
            success: false,
            delivered: false,
            configured: false,
            error: 'No email transport provider (Brevo, Resend, SendGrid, or SMTP) is configured on the server.'
        };
    }

    const allowSelfSigned = process.env.SMTP_ALLOW_SELF_SIGNED === 'true';
    const smtpConfig = smtpHost
        ? {
            host: smtpHost,
            port: parseInt(process.env.SMTP_PORT || '587', 10),
            secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
            ...(smtpUser ? { auth: { user: smtpUser, pass: smtpPass } } : {}),
            tls: { rejectUnauthorized: !allowSelfSigned },
            connectionTimeout: 8000,
            greetingTimeout: 5000,
            socketTimeout: 8000
        }
        : {
            service: 'gmail',
            auth: { user: smtpUser, pass: smtpPass },
            tls: { rejectUnauthorized: true },
            connectionTimeout: 8000,
            greetingTimeout: 5000,
            socketTimeout: 8000
        };

    const effectiveFrom = senderEmail ? `"${senderName}" <${senderEmail}>` : `"${senderName}" <no-reply@xploitx.local>`;

    try {
        const transporter = nodemailer.createTransport(smtpConfig);
        const info = await transporter.sendMail({
            from: effectiveFrom,
            to: recipientList.join(','),
            subject,
            text,
            html: html || `<p>${text}</p>`,
            ...(attachments.length ? { attachments } : {})
        });
        return { success: true, delivered: true, provider: 'SMTP', messageId: info.messageId };
    } catch (err) {
        console.error('[EmailService] SMTP error:', err.message);
        return {
            success: false,
            delivered: false,
            configured: true,
            provider: 'SMTP',
            error: 'Failed to deliver email via configured SMTP server.'
        };
    }
}

module.exports = {
    getEmailHeaderHtml,
    getEmailFooterHtml,
    wrapEmailHtml,
    sendEmail
};
