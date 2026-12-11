'use strict';

const crypto = require('crypto');
const { isDbMongo, getSqliteDb } = require('../config/database');
const { Team, Counter, OdLetter } = require('../models/mongooseModels');

const { escapeRegex } = require('../security/sanitize');

function extractTeamSequence(teamId, expectedPrefix = null) {
    if (!teamId || typeof teamId !== 'string') return 0;
    const rx = expectedPrefix
        ? new RegExp(`^${escapeRegex(expectedPrefix)}-(\\d+)$`, 'i')
        : /^XCTF-(?:26|27)-(\d+)$/i;
    const match = teamId.match(rx);
    return match ? parseInt(match[1], 10) : 0;
}

/**
 * Generates the lowest unused continuous Team ID (XCTF-27-XXXX) across MongoDB and SQLite.
 * If a team (e.g. XCTF-27-0013) is deleted, the next registered team reclaims XCTF-27-0013
 * so Team IDs remain continuous without gaps.
 */
async function getNextTeamId() {
    const prefix = (process.env.TEAM_ID_PREFIX || 'XCTF-27').trim();
    const counterKey = `team_id_seq_${prefix.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;

    if (isDbMongo()) {
        const teams = await Team.find({}, { team_id: 1 }).lean();
        const usedSeqs = new Set();
        let maxSeq = 0;
        for (const t of teams) {
            const n = extractTeamSequence(t.team_id, prefix);
            if (n > 0) {
                usedSeqs.add(n);
                if (n > maxSeq) maxSeq = n;
            }
        }

        let candidateSeq = 1;
        while (usedSeqs.has(candidateSeq)) {
            candidateSeq += 1;
        }
        while (await Team.exists({ team_id: `${prefix}-${String(candidateSeq).padStart(4, '0')}` })) {
            candidateSeq += 1;
        }

        await Counter.findOneAndUpdate(
            { _id: counterKey },
            { $set: { seq: Math.max(candidateSeq, maxSeq) } },
            { upsert: true }
        ).catch(() => {});

        return `${prefix}-${String(candidateSeq).padStart(4, '0')}`;
    }

    const db = getSqliteDb();
    if (db) {
        const rows = await db.all('SELECT team_id FROM teams');
        const usedSeqs = new Set();
        let maxSeq = 0;
        for (const r of rows) {
            const n = extractTeamSequence(r.team_id, prefix);
            if (n > 0) {
                usedSeqs.add(n);
                if (n > maxSeq) maxSeq = n;
            }
        }

        let candidateSeq = 1;
        while (usedSeqs.has(candidateSeq)) {
            candidateSeq += 1;
        }
        while (await db.get('SELECT 1 FROM teams WHERE team_id = ?', [`${prefix}-${String(candidateSeq).padStart(4, '0')}`])) {
            candidateSeq += 1;
        }

        await db.run(
            `INSERT INTO counters (name, seq) VALUES (?, ?)
             ON CONFLICT(name) DO UPDATE SET seq = excluded.seq`,
            [counterKey, Math.max(candidateSeq, maxSeq)]
        ).catch(() => {});

        return `${prefix}-${String(candidateSeq).padStart(4, '0')}`;
    }

    return `${prefix}-${String(crypto.randomInt(1000, 9999))}`;
}

async function generateUniqueOdReferenceId(teamId) {
    const cleanNumeric = String(teamId || '0000').replace(/^XCTF-(?:26|27)-/i, '').replace(/[^A-Za-z0-9]/g, '');
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const candidate = `XCTF-27-OD-${cleanNumeric}-${suffix}`;

    if (isDbMongo()) {
        const exists = await OdLetter.exists({ reference_id: candidate });
        if (!exists) return candidate;
        return `XCTF-27-OD-${cleanNumeric}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    }
    const db = getSqliteDb();
    if (db) {
        const exists = await db.get('SELECT 1 FROM od_letters WHERE reference_id = ?', [candidate]);
        if (!exists) return candidate;
        return `XCTF-27-OD-${cleanNumeric}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    }
    return candidate;
}

module.exports = {
    extractTeamSequence,
    getNextTeamId,
    generateUniqueOdReferenceId
};
