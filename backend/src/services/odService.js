'use strict';

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { PNG } = require('pngjs');
const { getAppUrl } = require('../config/env');
const { isDbMongo, getSqliteDb } = require('../config/database');
const { Member, OdLetter } = require('../models/mongooseModels');
const { buildOdVerificationHash } = require('../security/crypto');
const { OD_STATUS } = require('../../../shared/constants');
const { logActivity, sendTeamNotification } = require('../utils/logger');

function resolveLogoAsset(filename) {
    const candidates = [
        path.resolve(__dirname, '../../../frontend/assets/brand', filename),
        path.resolve(__dirname, '../../../frontend', filename)
    ];
    return candidates.find((p) => fs.existsSync(p)) || null;
}

async function generateQrWithLogo(qrData) {
    const qrBuffer = await QRCode.toBuffer(String(qrData || 'XPLOITX 2027'), {
        errorCorrectionLevel: 'H',
        type: 'png',
        margin: 2,
        width: 420,
        color: { dark: '#000000', light: '#ffffff' }
    });

    const qrPng = PNG.sync.read(qrBuffer);
    const logoPath = resolveLogoAsset('xploitx_logo.png');

    if (logoPath) {
        try {
            const logoPng = PNG.sync.read(fs.readFileSync(logoPath));
            const targetW = 110;
            const targetH = Math.max(1, Math.round(targetW / (logoPng.width / logoPng.height)));
            const pad = 3;
            const startX = Math.round((qrPng.width - targetW) / 2);
            const startY = Math.round((qrPng.height - targetH) / 2);

            for (let y = -pad; y < targetH + pad; y++) {
                for (let x = -pad; x < targetW + pad; x++) {
                    const px = startX + x;
                    const py = startY + y;
                    if (px >= 0 && px < qrPng.width && py >= 0 && py < qrPng.height) {
                        const idx = (qrPng.width * py + px) << 2;
                        qrPng.data[idx] = 255;
                        qrPng.data[idx + 1] = 255;
                        qrPng.data[idx + 2] = 255;
                        qrPng.data[idx + 3] = 255;
                    }
                }
            }

            for (let y = 0; y < targetH; y++) {
                for (let x = 0; x < targetW; x++) {
                    const srcX = Math.floor((x / targetW) * logoPng.width);
                    const srcY = Math.floor((y / targetH) * logoPng.height);
                    const srcIdx = (logoPng.width * srcY + srcX) << 2;
                    const srcA = logoPng.data[srcIdx + 3] / 255;
                    if (srcA > 0.05) {
                        const destIdx = (qrPng.width * (startY + y) + (startX + x)) << 2;
                        qrPng.data[destIdx] = Math.round(logoPng.data[srcIdx] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 1] = Math.round(logoPng.data[srcIdx + 1] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 2] = Math.round(logoPng.data[srcIdx + 2] * srcA + 255 * (1 - srcA));
                        qrPng.data[destIdx + 3] = 255;
                    }
                }
            }
        } catch (err) {
            console.warn('[QR Logo Overlay Notice]:', err.message);
        }
    }

    return 'data:image/png;base64,' + PNG.sync.write(qrPng).toString('base64');
}

async function fetchMembersForTeam(teamObj) {
    if (Array.isArray(teamObj.members) && teamObj.members.length > 0) {
        return teamObj.members;
    }
    if (isDbMongo()) {
        return await Member.find({ team_id: teamObj.team_id }).lean();
    }
    const db = getSqliteDb();
    if (db) {
        return await db.all('SELECT * FROM members WHERE team_db_id = ?', [teamObj.id]);
    }
    return [];
}

async function generateODPdfInternal(teamObj, options = {}) {
    let members = [];
    if (options && options.rosterSnapshot) {
        try {
            const parsed = typeof options.rosterSnapshot === 'string'
                ? JSON.parse(options.rosterSnapshot)
                : options.rosterSnapshot;
            if (Array.isArray(parsed) && parsed.length > 0) members = parsed;
        } catch {
            // Fall back to DB roster lookup
        }
    }
    if (!members.length) {
        members = await fetchMembersForTeam(teamObj);
    }

    return await new Promise(async (resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 35 });
            const chunks = [];
            doc.on('data', (c) => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));

            const pecLogoPath = resolveLogoAsset('PEC Logo.png');
            const xploitxLogoPath = resolveLogoAsset('xploitx_logo.png');
            const headerY = 24;
            if (pecLogoPath) {
                try {
                    doc.image(pecLogoPath, 44, headerY + 2, { width: 58, height: 58 });
                } catch {
                    // Optional decorative logo
                }
            }

            doc.font('Times-Bold').fontSize(15).fillColor('#000000')
                .text('PRATHYUSHA ENGINEERING COLLEGE', 105, headerY + 2, { width: 455, align: 'center' });
            doc.font('Times-Bold').fontSize(9.5)
                .text('AN AUTONOMOUS INSTITUTION', 105, headerY + 21, { width: 455, align: 'center' });
            doc.font('Times-Roman').fontSize(8.5)
                .text('Approved by AICTE | Affiliated to Anna University', 105, headerY + 35, { width: 455, align: 'center' });
            doc.text("Accredited by NAAC with 'A' Grade", 105, headerY + 46, { width: 455, align: 'center' });
            doc.text('Tiruvallur – 602 025, Tamil Nadu, India.', 105, headerY + 57, { width: 455, align: 'center' });
            doc.moveTo(38, 97).lineTo(557, 97).lineWidth(0.8).strokeColor('#000000').stroke();

            const issueDateRaw = (options && options.issueDate) ? options.issueDate : new Date();
            const pad = (n) => String(n).padStart(2, '0');
            const parsedDate = new Date(issueDateRaw);
            const d = !isNaN(parsedDate.getTime()) ? parsedDate : new Date();
            const formattedDate = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
            const refId = (options && options.referenceId)
                ? options.referenceId
                : `XCTF-27-OD-${String(teamObj.team_id || '0001').replace(/^XCTF-(?:26|27)-/i, '')}`;

            if (xploitxLogoPath) {
                try {
                    doc.image(xploitxLogoPath, 228, 102, { fit: [140, 48], align: 'center' });
                } catch {
                    // Optional decorative logo
                }
            }
            doc.font('Times-Bold').fontSize(9.5).text(`Date: ${formattedDate}`, 390, 108, { width: 165, align: 'right' });

            let currentY = 156;
            doc.font('Times-Bold').fontSize(12).text('ON-DUTY (OD) LETTER', 35, currentY, { align: 'center' });
            currentY += 18;
            doc.font('Times-Bold').fontSize(10).text('TO WHOMSOEVER IT MAY CONCERN', 35, currentY, { align: 'center' });

            currentY += 24;
            doc.font('Times-Roman').fontSize(9.5).fillColor('#000000');
            doc.text('This is to certify that the following students are permitted to participate in ', 42, currentY, { width: 511, continued: true, lineGap: 2 });
            doc.font('Times-Bold').text('“XPLOITX 3rd Edition CTF”', { continued: true });
            doc.font('Times-Roman').text(', organized by the ', { continued: true });
            doc.font('Times-Bold').text('Department of Cybersecurity', { continued: true });
            doc.font('Times-Roman').text(', Prathyusha Engineering College, Tiruvallur.');
            currentY = doc.y + 10;

            doc.font('Times-Roman').text('The event is scheduled to be conducted from ', 42, currentY, { width: 511, continued: true, lineGap: 2 });
            doc.font('Times-Bold').text('10th February 2027, 8:00 AM to 11th February 2027, 4:00 PM', { continued: true });
            doc.font('Times-Roman').text(' at Prathyusha Engineering College, Tiruvallur.');
            currentY = doc.y + 10;

            const numWords = ['one', 'two', 'three', 'four'];
            const countWord = numWords[members.length - 1] || `${members.length}`;
            doc.font('Times-Roman').text(
                `The following ${countWord}-member team, including the Team Leader, may be granted `,
                42, currentY, { width: 511, continued: true, lineGap: 2 }
            );
            doc.font('Times-Bold').text('On-Duty (OD) permission', { continued: true });
            doc.font('Times-Roman').text(' for the duration of the event to enable them to attend and participate in the competition.');
            currentY = doc.y + 18;

            doc.font('Times-Bold').fontSize(10).text('TEAM DETAILS', 35, currentY, { align: 'center' });
            currentY += 16;
            doc.font('Times-Bold').fontSize(9.5).text(`Team ID: ${teamObj.team_id || teamObj.id} (${teamObj.name || ''})`, 42, currentY);
            currentY += 16;

            const colWidths = [30, 62, 110, 65, 130, 62, 52];
            const headers = ['S. No.', 'Role', 'Name of the Participant', 'Register / ID No.', 'College / Institution', 'Department', 'Year / Course'];
            const startX = 42;
            const tableWidth = colWidths.reduce((a, b) => a + b, 0);
            const headerHeight = 26;
            const rowHeight = 28;

            doc.lineWidth(0.8).strokeColor('#000000');
            doc.rect(startX, currentY, tableWidth, headerHeight).stroke();
            let curX = startX;
            doc.font('Times-Bold').fontSize(8);

            headers.forEach((h, idx) => {
                const w = colWidths[idx];
                doc.text(h, curX + 2, currentY + 6, { width: w - 4, align: 'center' });
                curX += w;
                if (idx < headers.length - 1) {
                    doc.moveTo(curX, currentY).lineTo(curX, currentY + headerHeight).stroke();
                }
            });

            currentY += headerHeight;
            doc.font('Times-Roman').fontSize(8);

            members.forEach((m, idx) => {
                doc.rect(startX, currentY, tableWidth, rowHeight).stroke();
                let xPos = startX;
                const roleLabel = (m.role && String(m.role).toUpperCase() === 'LEADER') || idx === 0 ? 'Team Leader' : 'Team Member';
                const rowData = [
                    String(idx + 1),
                    roleLabel,
                    m.name || '',
                    m.register_no || m.id_no || '',
                    m.college || teamObj.college || (members[0] && members[0].college) || '',
                    m.department || '',
                    m.year || ''
                ];

                rowData.forEach((val, cIdx) => {
                    const w = colWidths[cIdx];
                    const align = (cIdx === 2 || cIdx === 4) ? 'left' : 'center';
                    const padLeft = (cIdx === 2 || cIdx === 4) ? 5 : 2;
                    doc.text(String(val), xPos + padLeft, currentY + 6, { width: w - padLeft * 2, align, lineGap: 1 });
                    xPos += w;
                    if (cIdx < rowData.length - 1) {
                        doc.moveTo(xPos, currentY).lineTo(xPos, currentY + rowHeight).stroke();
                    }
                });
                currentY += rowHeight;
            });

            currentY += 18;
            doc.font('Times-Bold').fontSize(10).text('EVENT DETAILS', 35, currentY, { align: 'center' });
            currentY += 16;

            const evtDetails = [
                { label: 'Event Name', val: 'XPLOITX 3rd Edition CTF' },
                { label: 'Organized By', val: 'Department of Cybersecurity, Prathyusha Engineering College', boldPrefix: 'Department of Cybersecurity' },
                { label: 'Date & Time', val: '10th February 2027, 8:00 AM to 11th February 2027, 4:00 PM' },
                { label: 'Venue', val: 'Prathyusha Engineering College, Tiruvallur' },
                { label: 'Purpose', val: 'Participation in XPLOITX 3rd Edition CTF' }
            ];

            for (const item of evtDetails) {
                doc.font('Times-Bold').fontSize(9).text(item.label, 42, currentY, { width: 90 });
                doc.text(':', 136, currentY);
                if (item.boldPrefix && item.val.startsWith(item.boldPrefix)) {
                    doc.font('Times-Bold').text(item.boldPrefix, 146, currentY, { width: 390, continued: true });
                    doc.font('Times-Roman').text(item.val.slice(item.boldPrefix.length));
                } else {
                    doc.font('Times-Roman').text(item.val, 146, currentY, { width: 390 });
                }
                currentY += 15;
            }

            currentY += 12;
            doc.font('Times-Roman').fontSize(9.5).text(
                'This letter is issued for the purpose of granting ',
                42, currentY, { width: 511, continued: true, lineGap: 2 }
            );
            doc.font('Times-Bold').text('On-Duty (OD) permission', { continued: true });
            doc.font('Times-Roman').text(' to the above-mentioned participants for attending and participating in the ', { continued: true });
            doc.font('Times-Bold').text('XPLOITX 3rd Edition CTF.');

            const sigY = 742;
            doc.moveTo(55, sigY).lineTo(165, sigY).lineWidth(0.8).strokeColor('#000000').stroke();
            doc.moveTo(230, sigY).lineTo(340, sigY).stroke();
            doc.moveTo(405, sigY).lineTo(515, sigY).stroke();

            doc.font('Times-Bold').fontSize(8.5).fillColor('#000000');
            doc.text('Signature of Student /\nTeam Leader', 55, sigY + 6, { width: 110, align: 'center' });
            doc.text('Signature of Mentor', 230, sigY + 6, { width: 110, align: 'center' });
            doc.text('Signature of HOD', 405, sigY + 6, { width: 110, align: 'center' });

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}

async function revokeApprovedOdLetters(teamId, reason, actor = 'SYSTEM') {
    const revReason = reason || 'Team roster modified after OD approval; document automatically revoked for re-issuance.';
    let revokedCount = 0;

    if (isDbMongo()) {
        const res = await OdLetter.updateMany(
            { team_id: teamId, status: OD_STATUS.APPROVED },
            {
                $set: {
                    status: OD_STATUS.REVOKED,
                    revocation_reason: revReason,
                    revoked_at: new Date(),
                    reviewed_by: actor
                }
            }
        );
        revokedCount += res.modifiedCount || 0;
    }

    const db = getSqliteDb();
    if (db) {
        const res = await db.run(
            `UPDATE od_letters
             SET status = ?, revocation_reason = ?, revoked_at = datetime('now'), reviewed_by = ?
             WHERE team_id = ? AND status = ?`,
            [OD_STATUS.REVOKED, revReason, actor, teamId, OD_STATUS.APPROVED]
        );
        revokedCount += res.changes || 0;
    }

    if (revokedCount > 0) {
        await sendTeamNotification(
            teamId,
            'On-Duty (OD) Letter Revoked',
            'Your previously approved OD letter was automatically revoked because your team roster changed. Request a fresh OD letter if needed.',
            'WARNING'
        );
        await logActivity('OD LETTER AUTO-REVOKED', `Auto-revoked approved OD letter(s) for [${teamId}]: ${revReason}`, { actor });
    }
    return revokedCount;
}

function buildSnapshotFromMembers(members) {
    return JSON.stringify(
        (members || []).map((m) => ({
            name: m.name || '',
            role: m.role || 'MEMBER',
            register_no: m.register_no || '',
            college: m.college || '',
            department: m.department || '',
            year: m.year || ''
        }))
    );
}

function verifyOdRecordIntegrity(letterRecord) {
    if (!letterRecord || !letterRecord.reference_id || !letterRecord.team_id || !letterRecord.verification_hash) {
        return false;
    }
    const expected = buildOdVerificationHash({
        referenceId: letterRecord.reference_id,
        teamId: letterRecord.team_id,
        rosterSnapshot: letterRecord.roster_snapshot || '[]'
    });
    return expected === letterRecord.verification_hash;
}

module.exports = {
    generateQrWithLogo,
    generateODPdfInternal,
    revokeApprovedOdLetters,
    buildSnapshotFromMembers,
    verifyOdRecordIntegrity
};
