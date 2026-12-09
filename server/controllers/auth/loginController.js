import jwt from "jsonwebtoken";
import { User } from "../../models/User.js";
import { AuditLog } from "../../models/AuditLog.js";
import { sendCitizenWelcomeEmail } from "../../services/emailService.js";
import { JWT_SECRET } from "../../config/security.js";
import {
  MAX_LOGIN_ATTEMPTS,
  LOCKOUT_DURATION_MS,
  sanitizeUserObj,
  generateToken,
  generateTwoFactorToken
} from "../../services/authService.js";
import {
  generateTotpSecret,
  buildOtpAuthUrl,
  encryptTotpSecret,
  decryptTotpSecret
} from "../../utils/totp.js";

/**
 * POST /api/auth/register (Public Citizen Registration)
 */
export const registerCitizen = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    if (name.trim().length < 3 || !/^[a-zA-Z\s.]+$/.test(name.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 3 characters and contain only letters, dots, and spaces.'
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.'
      });
    }

    let sanitizedPhone = '';
    if (phone && phone.trim()) {
      const cleanPhone = phone.trim().replace(/^(\+91|\+0|0)/, '').replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: 'Mobile number must be a valid 10-digit Indian number starting with 6, 7, 8, or 9.'
        });
      }
      sanitizedPhone = `+91 ${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`;
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    const passwordHash = await User.hashPassword(password);

    const newUser = new User({
      name: name.trim(),
      email: normalizedEmail,
      phone: sanitizedPhone,
      passwordHash,
      role: 'CITIZEN',
      status: 'Active'
    });

    const savedUser = await newUser.save();
    const token = generateToken(savedUser);

    // Audit Log
    await AuditLog.logAction({
      action: 'CITIZEN_REGISTERED',
      performedBy: { userId: savedUser._id, name: savedUser.name, email: savedUser.email, role: 'CITIZEN' },
      targetType: 'User',
      targetId: savedUser._id,
      details: `Citizen account registered for ${savedUser.name} (${savedUser.email})`,
      ipAddress: req.ip
    });

    const userObj = sanitizeUserObj(savedUser);

    // Send Official Citizen Welcome Email asynchronously with project highlights & guide
    sendCitizenWelcomeEmail({
      name: savedUser.name,
      email: savedUser.email,
      phone: savedUser.phone || '',
      portalUrl: process.env.CLIENT_URL || 'http://localhost:5173'
    }).catch(err => console.error('[sendCitizenWelcomeEmail async error]', err.message));

    return res.status(201).json({
      success: true,
      message: 'Citizen account registered successfully.',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[Register Citizen Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/login (Citizen Login)
 */
export const loginCitizen = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone: email.trim() }
      ]
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/phone or password.'
      });
    }

    if (user.status === 'Disabled') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact support.'
      });
    }

    if (user.lockUntil) {
      if (user.lockUntil > new Date()) {
        return res.status(423).json({
          success: false,
          message: 'Account temporarily locked due to multiple failed login attempts. Please try again in 15 minutes.',
          remainingAttempts: 0,
          maxAttempts: MAX_LOGIN_ATTEMPTS,
          lockedUntil: user.lockUntil
        });
      }
      // Previous lockout expired — reset attempt counter for a fresh window
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      }
      await user.save();

      const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts);
      return res.status(401).json({
        success: false,
        message: remainingAttempts === 0
          ? 'Invalid email/phone or password. Too many failed attempts — account locked for 15 minutes.'
          : 'Invalid email/phone or password.',
        remainingAttempts,
        maxAttempts: MAX_LOGIN_ATTEMPTS,
        lockedUntil: user.lockUntil || null
      });
    }

    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
    }

    const enforceStaffTwoFactor =
      user.role === 'SUPER_ADMIN' &&
      ((process.env.NODE_ENV !== 'test' && process.env.ENFORCE_STAFF_2FA !== 'false') ||
        process.env.ENFORCE_STAFF_2FA === 'true' ||
        Boolean(user.twoFactorEnabled));

    const hasValidTwoFactorTrust = (() => {
      if (!user.twoFactorEnabled) return false;
      const candidates = [];
      if (req.body?.twoFactorTrustToken) candidates.push(req.body.twoFactorTrustToken);
      if (Array.isArray(req.body?.twoFactorTrustTokens)) {
        candidates.push(...req.body.twoFactorTrustTokens);
      }
      if (req.headers['x-2fa-trust-token']) {
        candidates.push(String(req.headers['x-2fa-trust-token']));
      }
      const resetMs = user.twoFactorResetAt ? new Date(user.twoFactorResetAt).getTime() : 0;

      for (const candidate of candidates) {
        if (typeof candidate !== 'string' || !candidate.trim()) continue;
        try {
          const decoded = jwt.verify(candidate.trim(), JWT_SECRET);
          if (
            decoded?.purpose === '2fa_trusted_device' &&
            String(decoded.userId) === String(user._id) &&
            (decoded.iat || 0) * 1000 >= resetMs
          ) {
            return true;
          }
        } catch {
          // Ignore expired/invalid trust token
        }
      }
      return false;
    })();

    if (enforceStaffTwoFactor && !hasValidTwoFactorTrust) {
      const userObj = sanitizeUserObj(user);

      if (!user.twoFactorEnabled) {
        let plainSecret = decryptTotpSecret(user.twoFactorPendingSecret);
        if (!plainSecret) {
          plainSecret = generateTotpSecret();
          user.twoFactorPendingSecret = encryptTotpSecret(plainSecret);
          await user.save();
        }

        const twoFactorToken = generateTwoFactorToken(user, '2fa_setup');
        const accountLabel = user.email || user.employeeId || user.name;
        const otpauthUrl = buildOtpAuthUrl({
          secret: plainSecret,
          accountName: accountLabel,
          issuer: 'JanSahayata'
        });

        return res.status(200).json({
          success: true,
          message: 'Two-factor authentication setup is mandatory for official accounts.',
          requiresTwoFactorSetup: true,
          twoFactorToken,
          setup: {
            secret: plainSecret,
            otpauthUrl,
            issuer: 'JanSahayata',
            accountName: accountLabel
          },
          user: userObj
        });
      }

      const twoFactorToken = generateTwoFactorToken(user, '2fa_verify');
      return res.status(200).json({
        success: true,
        message: 'Please enter the 6-digit code from your authenticator app.',
        requiresTwoFactor: true,
        twoFactorToken,
        user: userObj
      });
    }

    const token = generateToken(user);

    // Audit Log
    await AuditLog.logAction({
      action: 'USER_LOGIN',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'Authentication',
      targetId: user._id,
      details: `${user.role} logged in: ${user.name}`,
      ipAddress: req.ip
    });

    const userObj = sanitizeUserObj(user);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[Login Citizen Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/staff-login (Government Employee & Super Admin Login)
 */
export const loginStaff = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email/Employee ID and password are required.'
      });
    }

    const identifier = email.trim().toLowerCase();
    const superAdminEnvEmail = process.env.SUPER_ADMIN_EMAIL ? process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase() : null;
    
    const queryConditions = [
      { email: identifier },
      { employeeId: email.trim().toUpperCase() }
    ];
    
    // Allow logging in as Super Admin via either .env SUPER_ADMIN_EMAIL or default admin email
    if (superAdminEnvEmail && (identifier === superAdminEnvEmail || identifier === 'admin@jansahayata.gov.in')) {
      queryConditions.push({ role: 'SUPER_ADMIN' });
    }

    const user = await User.findOne({ $or: queryConditions });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials or account does not exist.'
      });
    }

    if (user.role === 'CITIZEN') {
      return res.status(403).json({
        success: false,
        message: 'This login portal is reserved for Government Officials and Super Administrators. Please use Citizen Login.'
      });
    }

    if (user.status === 'Disabled') {
      return res.status(403).json({
        success: false,
        message: 'This official account has been deactivated. Please contact the Super Administrator.'
      });
    }

    if (user.lockUntil) {
      if (user.lockUntil > new Date()) {
        return res.status(423).json({
          success: false,
          message: 'Account temporarily locked due to multiple failed login attempts. Please try again in 15 minutes.',
          remainingAttempts: 0,
          maxAttempts: MAX_LOGIN_ATTEMPTS,
          lockedUntil: user.lockUntil
        });
      }
      // Previous lockout expired — reset attempt counter for a fresh window
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
      }
      await user.save();

      const remainingAttempts = Math.max(0, MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts);
      return res.status(401).json({
        success: false,
        message: remainingAttempts === 0
          ? 'Invalid official email/ID or password. Too many failed attempts — account locked for 15 minutes.'
          : 'Invalid official email/ID or password.',
        remainingAttempts,
        maxAttempts: MAX_LOGIN_ATTEMPTS,
        lockedUntil: user.lockUntil || null
      });
    }

    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
    }

    const enforceStaffTwoFactor =
      user.role === 'SUPER_ADMIN' &&
      ((process.env.NODE_ENV !== 'test' && process.env.ENFORCE_STAFF_2FA !== 'false') ||
        process.env.ENFORCE_STAFF_2FA === 'true' ||
        Boolean(user.twoFactorEnabled));

    const hasValidTwoFactorTrust = (() => {
      if (!user.twoFactorEnabled) return false;
      const candidates = [];
      if (req.body?.twoFactorTrustToken) candidates.push(req.body.twoFactorTrustToken);
      if (Array.isArray(req.body?.twoFactorTrustTokens)) {
        candidates.push(...req.body.twoFactorTrustTokens);
      }
      if (req.headers['x-2fa-trust-token']) {
        candidates.push(String(req.headers['x-2fa-trust-token']));
      }
      const resetMs = user.twoFactorResetAt ? new Date(user.twoFactorResetAt).getTime() : 0;

      for (const candidate of candidates) {
        if (typeof candidate !== 'string' || !candidate.trim()) continue;
        try {
          const decoded = jwt.verify(candidate.trim(), JWT_SECRET);
          if (
            decoded?.purpose === '2fa_trusted_device' &&
            String(decoded.userId) === String(user._id) &&
            (decoded.iat || 0) * 1000 >= resetMs
          ) {
            return true;
          }
        } catch {
          // Ignore expired/invalid trust token
        }
      }
      return false;
    })();

    if (enforceStaffTwoFactor && !hasValidTwoFactorTrust) {
      const userObj = sanitizeUserObj(user);

      if (!user.twoFactorEnabled) {
        let plainSecret = decryptTotpSecret(user.twoFactorPendingSecret);
        if (!plainSecret) {
          plainSecret = generateTotpSecret();
          user.twoFactorPendingSecret = encryptTotpSecret(plainSecret);
          await user.save();
        }

        const twoFactorToken = generateTwoFactorToken(user, '2fa_setup');
        const accountLabel = user.email || user.employeeId || user.name;
        const otpauthUrl = buildOtpAuthUrl({
          secret: plainSecret,
          accountName: accountLabel,
          issuer: 'JanSahayata'
        });

        return res.status(200).json({
          success: true,
          message: 'Two-factor authentication setup is mandatory for official accounts.',
          requiresTwoFactorSetup: true,
          twoFactorToken,
          setup: {
            secret: plainSecret,
            otpauthUrl,
            issuer: 'JanSahayata',
            accountName: accountLabel
          },
          user: userObj
        });
      }

      const twoFactorToken = generateTwoFactorToken(user, '2fa_verify');
      return res.status(200).json({
        success: true,
        message: 'Please enter the 6-digit code from your authenticator app.',
        requiresTwoFactor: true,
        twoFactorToken,
        user: userObj
      });
    }

    const token = generateToken(user);

    // Audit Log
    await AuditLog.logAction({
      action: 'OFFICIAL_LOGIN',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'Authentication',
      targetId: user._id,
      details: `Official (${user.role} - ${user.department?.name || 'All'}) logged in: ${user.name}`,
      ipAddress: req.ip
    });

    const userObj = sanitizeUserObj(user);

    return res.status(200).json({
      success: true,
      message: 'Official authentication successful.',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[Staff Login Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * GET /api/auth/me (Get Authenticated User Profile)
 */
export const getCurrentUser = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (error) {
    console.error('[getCurrentUser Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user profile.'
    });
  }
};

/**
 * POST /api/auth/logout
 */
export const logoutUser = async (req, res) => {
  try {
    if (req.user) {
      await User.updateOne(
        { _id: req.user._id },
        { $inc: { tokenVersion: 1 } }
      );
      await AuditLog.logAction({
        action: 'USER_LOGOUT',
        performedBy: { userId: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role },
        targetType: 'Authentication',
        targetId: req.user._id,
        details: `User logged out: ${req.user.name}`,
        ipAddress: req.ip
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.'
    });
  } catch (error) {
    return res.status(200).json({ success: true });
  }
};
