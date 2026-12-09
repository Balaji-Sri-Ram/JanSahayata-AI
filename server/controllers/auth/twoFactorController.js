import jwt from 'jsonwebtoken';
import { User } from '../../models/User.js';
import { AuditLog } from '../../models/AuditLog.js';
import { JWT_SECRET } from '../../config/security.js';
import {
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  sanitizeUserObj,
  generateToken,
  generateTwoFactorTrustToken
} from '../../services/authService.js';
import {
  decryptTotpSecret,
  verifyTotpCode
} from '../../utils/totp.js';

async function resolveTwoFactorUser(twoFactorToken, expectedPurpose) {
  let decoded;
  try {
    decoded = jwt.verify(twoFactorToken, JWT_SECRET);
  } catch {
    const err = new Error('Two-factor authentication session expired. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }

  if (!decoded?.userId || decoded.purpose !== expectedPurpose) {
    const err = new Error('Invalid two-factor authentication token.');
    err.statusCode = 401;
    throw err;
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    const err = new Error('Official account not found.');
    err.statusCode = 401;
    throw err;
  }

  if (user.role !== 'SUPER_ADMIN') {
    const err = new Error('Two-factor authentication is reserved for Super Administrators.');
    err.statusCode = 403;
    throw err;
  }

  if (user.status === 'Disabled') {
    const err = new Error('This official account has been deactivated.');
    err.statusCode = 403;
    throw err;
  }

  if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
    const err = new Error('Session invalidated. Please sign in again.');
    err.statusCode = 401;
    throw err;
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    const err = new Error('Account temporarily locked due to multiple failed verification attempts. Please try again in 15 minutes.');
    err.statusCode = 423;
    err.lockedUntil = user.lockUntil;
    throw err;
  }

  return user;
}

async function recordFailedTwoFactorAttempt(user) {
  user.twoFactorFailedAttempts = (user.twoFactorFailedAttempts || 0) + 1;
  if (user.twoFactorFailedAttempts >= MAX_LOGIN_ATTEMPTS) {
    user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
  }
  await user.save();

  const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - user.twoFactorFailedAttempts);
  return {
    remainingAttempts,
    lockedUntil: user.lockUntil || null
  };
}

/**
 * POST /api/auth/staff-2fa/setup-verify
 * Complete mandatory first-time TOTP enrollment for EMPLOYEE / SUPER_ADMIN
 */
export const verifyStaffTwoFactorSetup = async (req, res) => {
  try {
    const { twoFactorToken, code } = req.body;
    const user = await resolveTwoFactorUser(twoFactorToken, '2fa_setup');

    if (user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication is already enabled for this account.'
      });
    }

    const pendingSecret = decryptTotpSecret(user.twoFactorPendingSecret);
    if (!pendingSecret) {
      return res.status(400).json({
        success: false,
        message: 'No pending authenticator setup found. Please sign in again.'
      });
    }

    const valid = verifyTotpCode(pendingSecret, code, { window: 1 });
    if (!valid) {
      const attemptInfo = await recordFailedTwoFactorAttempt(user);
      return res.status(attemptInfo.remainingAttempts === 0 ? 423 : 401).json({
        success: false,
        message: attemptInfo.remainingAttempts === 0
          ? 'Invalid authenticator code. Too many failed attempts — account locked for 15 minutes.'
          : 'Invalid 6-digit authenticator code. Please check your device time and try again.',
        remainingAttempts: attemptInfo.remainingAttempts,
        maxAttempts: MAX_LOGIN_ATTEMPTS,
        lockedUntil: attemptInfo.lockedUntil
      });
    }

    user.twoFactorSecret = user.twoFactorPendingSecret;
    user.twoFactorPendingSecret = null;
    user.twoFactorEnabled = true;
    user.twoFactorBackupCodes = [];
    user.twoFactorVerifiedAt = new Date();
    user.twoFactorFailedAttempts = 0;
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user);
    const twoFactorTrustToken = generateTwoFactorTrustToken(user);

    await AuditLog.logAction({
      action: 'OFFICIAL_2FA_ENABLED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'Authentication',
      targetId: user._id,
      details: `Mandatory TOTP 2FA enrolled for ${user.role}: ${user.name}`,
      ipAddress: req.ip
    });

    await AuditLog.logAction({
      action: 'OFFICIAL_LOGIN',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'Authentication',
      targetId: user._id,
      details: `Official (${user.role} - ${user.department?.name || 'All'}) logged in with 2FA: ${user.name}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Two-factor authentication enabled and verified.',
      token,
      twoFactorTrustToken,
      user: sanitizeUserObj(user)
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        ...(error.lockedUntil ? { lockedUntil: error.lockedUntil } : {})
      });
    }
    console.error('[Staff 2FA Setup Verify Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify two-factor setup.'
    });
  }
};

/**
 * POST /api/auth/staff-2fa/verify
 * Verify 6-digit TOTP code for an enrolled EMPLOYEE / SUPER_ADMIN
 */
export const verifyStaffTwoFactor = async (req, res) => {
  try {
    const { twoFactorToken, code } = req.body;
    const user = await resolveTwoFactorUser(twoFactorToken, '2fa_verify');

    const secret = decryptTotpSecret(user.twoFactorSecret);
    if (!user.twoFactorEnabled || !secret) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication is not configured for this account.'
      });
    }

    const valid = verifyTotpCode(secret, code, { window: 1 });

    if (!valid) {
      const attemptInfo = await recordFailedTwoFactorAttempt(user);
      return res.status(attemptInfo.remainingAttempts === 0 ? 423 : 401).json({
        success: false,
        message: attemptInfo.remainingAttempts === 0
          ? 'Invalid authenticator code. Too many failed attempts — account locked for 15 minutes.'
          : 'Invalid 6-digit authenticator code.',
        remainingAttempts: attemptInfo.remainingAttempts,
        maxAttempts: MAX_LOGIN_ATTEMPTS,
        lockedUntil: attemptInfo.lockedUntil
      });
    }

    user.twoFactorFailedAttempts = 0;
    user.twoFactorVerifiedAt = new Date();
    user.lockUntil = null;
    await user.save();

    const token = generateToken(user);
    const twoFactorTrustToken = generateTwoFactorTrustToken(user);

    await AuditLog.logAction({
      action: 'OFFICIAL_LOGIN',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'Authentication',
      targetId: user._id,
      details: `Official (${user.role} - ${user.department?.name || 'All'}) logged in with TOTP 2FA: ${user.name}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Official two-factor authentication successful.',
      token,
      twoFactorTrustToken,
      user: sanitizeUserObj(user)
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        ...(error.lockedUntil ? { lockedUntil: error.lockedUntil } : {})
      });
    }
    console.error('[Staff 2FA Verify Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to verify two-factor authentication.'
    });
  }
};
