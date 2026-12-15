'use strict';

const { getKeyManagementStatus } = require('../encryption');
const { isProduction, isEmailConfigured, isSmsConfigured } = require('../../config/env');
const { isDbMongo, getSqliteDb } = require('../../config/database');

async function getSecurityPostureSummary() {
    const keyStatus = getKeyManagementStatus();
    const recentEvents = (global.__xploitxMemoryLogs || []).slice(0, 25).map((e) => ({
        timestamp: e.timestamp,
        action: e.action,
        actor: e.actor,
        actor_role: e.actor_role
    }));

    return {
        environment: isProduction() ? 'production' : (process.env.NODE_ENV || 'development'),
        databaseEngine: isDbMongo() ? 'mongodb' : (getSqliteDb() ? 'sqlite' : 'unavailable'),
        encryption: {
            algorithm: keyStatus.algorithm,
            kdf: keyStatus.kdf,
            activeKeyVersion: keyStatus.activeKeyVersion,
            rotatedKeysAvailable: keyStatus.rotatedKeysAvailable,
            externalKeyConfigured: keyStatus.externalKeyConfigured
        },
        controls: {
            helmetHeaders: true,
            hstsInProduction: isProduction(),
            cspEnforcedInProduction: isProduction(),
            csrfDoubleSubmitAndOriginCheck: true,
            nosqlSanitizer: true,
            uploadMagicByteVerification: true,
            ssrfGuard: true,
            rateLimiting: process.env.DISABLE_RATE_LIMITS_FOR_TEST !== 'true',
            emailOtpConfigured: isEmailConfigured(),
            smsOtpConfigured: isSmsConfigured()
        },
        recentAuditEventCount: (global.__xploitxMemoryLogs || []).length,
        recentEvents
    };
}

module.exports = {
    getSecurityPostureSummary
};
