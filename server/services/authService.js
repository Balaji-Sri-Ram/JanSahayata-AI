import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/security.js';

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;
export const OTP_EXPIRY_MS = 10 * 60 * 1000;

export const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

export const hashOtp = (userId, otp) => {
  return crypto
    .createHash('sha256')
    .update(`${String(userId)}:${String(otp).trim()}`)
    .digest('hex');
};

export const verifyOtpHash = (userId, otp, storedHash) => {
  if (!storedHash || (typeof otp !== 'string' && typeof otp !== 'number')) {
    return false;
  }
  const candidateHash = hashOtp(userId, String(otp));
  const a = Buffer.from(storedHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length !== b.length || a.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
};

export const sanitizeUserObj = (userDoc) => {
  const userObj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete userObj.passwordHash;
  delete userObj.resetPasswordOtp;
  delete userObj.resetPasswordOtpExpires;
  delete userObj.resetPasswordOtpAttempts;
  delete userObj.emailVerificationOtp;
  delete userObj.emailVerificationOtpExpires;
  delete userObj.emailVerificationOtpAttempts;
  delete userObj.currentEmailOtp;
  delete userObj.currentEmailOtpExpires;
  delete userObj.currentEmailOtpAttempts;
  delete userObj.newEmailOtp;
  delete userObj.newEmailOtpExpires;
  delete userObj.newEmailOtpAttempts;
  delete userObj.twoFactorSecret;
  delete userObj.twoFactorPendingSecret;
  delete userObj.twoFactorBackupCodes;
  delete userObj.twoFactorFailedAttempts;
  return userObj;
};

export const generateToken = (user) => {
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
      departmentId: user.department?.id || null,
      tokenVersion: user.tokenVersion ?? 0
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const generateTwoFactorToken = (user, purpose = '2fa_verify') => {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      purpose,
      tokenVersion: user.tokenVersion ?? 0
    },
    JWT_SECRET,
    { expiresIn: purpose === '2fa_setup' ? '10m' : '5m' }
  );
};

export const generateTwoFactorTrustToken = (user) => {
  return jwt.sign(
    {
      userId: String(user._id),
      role: user.role,
      purpose: '2fa_trusted_device'
    },
    JWT_SECRET,
    { expiresIn: '6h' }
  );
};
