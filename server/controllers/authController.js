import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { Complaint } from '../models/Complaint.js';
import { EmailChangeRequest } from '../models/EmailChangeRequest.js';
import { JWT_SECRET, JWT_EXPIRES_IN } from '../config/security.js';
import { 
  sendOtpVerificationEmail, 
  sendPasswordChangedConfirmation, 
  sendCitizenWelcomeEmail,
  sendAccountConfirmationOtpEmail,
  sendCitizenOldEmailChangeOtp,
  sendCitizenNewEmailVerificationOtp,
  sendCitizenEmailChangeDualNotice
} from '../services/emailService.js';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const OTP_EXPIRY_MS = 10 * 60 * 1000;

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (userId, otp) => {
  return crypto
    .createHash('sha256')
    .update(`${String(userId)}:${String(otp).trim()}`)
    .digest('hex');
};

const verifyOtpHash = (userId, otp, storedHash) => {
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

const sanitizeUserObj = (userDoc) => {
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
  return userObj;
};

const generateToken = (user) => {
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

/**
 * POST /api/auth/first-time-reset-password (Mandatory First Login Password Change)
 */
export const firstTimeResetPassword = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation are required.'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.mustResetPassword = false;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await AuditLog.logAction({
      action: 'PASSWORD_RESET_FIRST_LOGIN',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `${user.role} ${user.name} successfully updated initial temporary password on first login`,
      ipAddress: req.ip
    });

    const token = generateToken(user);
    const userObj = sanitizeUserObj(user);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully! Welcome to the JanSahayata portal.',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[firstTimeResetPassword Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/send-password-otp (Send 6-digit real-time OTP via Official Email)
 */
export const sendPasswordOtp = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Generate cryptographically random 6-digit numeric OTP and store SHA-256 hash
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    user.resetPasswordOtp = hashOtp(user._id, otp);
    user.resetPasswordOtpExpires = expiresAt;
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    // Mask user email for privacy: e.g. j***a@example.com
    const emailParts = user.email.split('@');
    const namePart = emailParts[0];
    const domainPart = emailParts[1];
    const maskedName = namePart.length <= 2
      ? namePart[0] + '***'
      : namePart[0] + '***' + namePart.slice(-1);
    const maskedEmail = `${maskedName}@${domainPart}`;
    const destinationLabel = `official email (${maskedEmail})`;

    const dispatchResult = await sendOtpVerificationEmail({
      name: user.name,
      email: user.email,
      otp,
      reason: 'Account Password Change & Verification'
    });

    return res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been dispatched to your ${destinationLabel}.`,
      channel: 'email',
      destinationLabel,
      expiresInMinutes: 10,
      mode: dispatchResult?.mode
    });
  } catch (error) {
    console.error('[sendPasswordOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/change-password-with-otp (Verify OTP & Update Password)
 */
export const changePasswordWithOtp = async (req, res) => {
  try {
    const { otp, newPassword, confirmPassword } = req.body;

    if (!otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'OTP code and new password are required.'
      });
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'No active OTP verification code found. Please request a new code.'
      });
    }

    if (new Date() > new Date(user.resetPasswordOtpExpires)) {
      user.resetPasswordOtp = null;
      user.resetPasswordOtpExpires = null;
      user.resetPasswordOtpAttempts = 0;
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired (10 min validity). Please request a new code.'
      });
    }

    if (!verifyOtpHash(user._id, otp, user.resetPasswordOtp)) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      if (user.resetPasswordOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.resetPasswordOtp = null;
        user.resetPasswordOtpExpires = null;
        user.resetPasswordOtpAttempts = 0;
        await user.save();
        return res.status(400).json({
          success: false,
          message: 'Too many invalid OTP attempts. Verification code has been invalidated; please request a new code.'
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP code. Please check the code sent to your registered email and try again.'
      });
    }

    // Hash and update password
    user.passwordHash = await User.hashPassword(newPassword);
    user.resetPasswordOtp = null;
    user.resetPasswordOtpExpires = null;
    user.resetPasswordOtpAttempts = 0;
    user.mustResetPassword = false;
    user.failedLoginAttempts = 0; // Clear failed login attempts & unlock
    user.lockUntil = null;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await AuditLog.logAction({
      action: 'PASSWORD_CHANGED_WITH_OTP',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `${user.role} ${user.name} changed account password using verified real-time OTP`,
      ipAddress: req.ip
    });

    // Dispatch Security Alert Email via Gmail SMTP
    sendPasswordChangedConfirmation({
      name: user.name,
      email: user.email,
      role: user.role
    }).catch(err => console.error('[sendPasswordChangedConfirmation Error]', err));

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Password successfully updated! Your account security has been verified.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        employeeId: user.employeeId
      }
    });
  } catch (error) {
    console.error('[changePasswordWithOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/forgot-password/send-otp (Public: Send 6-Digit Password Reset OTP)
 */
export const forgotPasswordSendOtp = async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || !identifier.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your registered email, mobile number, or Employee ID.'
      });
    }

    const cleanId = identifier.trim();
    const normalizedEmail = cleanId.toLowerCase();
    const upperId = cleanId.toUpperCase();

    const superAdminEnvEmail = process.env.SUPER_ADMIN_EMAIL ? process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase() : null;

    const queryConditions = [
      { email: normalizedEmail },
      { phone: cleanId },
      { employeeId: upperId }
    ];

    if (superAdminEnvEmail && (normalizedEmail === superAdminEnvEmail || normalizedEmail === 'admin@jansahayata.gov.in')) {
      queryConditions.push({ role: 'SUPER_ADMIN' });
    }

    const user = await User.findOne({ $or: queryConditions });

    const genericResponse = {
      success: true,
      message: 'If an account matching that identifier exists, a 6-digit password reset verification code has been sent to its registered email address.',
      expiresInMinutes: 10
    };

    if (!user || user.status === 'Disabled') {
      return res.status(200).json(genericResponse);
    }

    // Generate cryptographically random 6-digit OTP and store SHA-256 hash
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

    user.resetPasswordOtp = hashOtp(user._id, otp);
    user.resetPasswordOtpExpires = expiresAt;
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    await sendOtpVerificationEmail({
      name: user.name,
      email: user.email,
      otp,
      reason: 'Password Reset & Account Recovery'
    });

    return res.status(200).json(genericResponse);
  } catch (error) {
    console.error('[forgotPasswordSendOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/forgot-password/verify-otp (Public: Verify 6-Digit Password Reset OTP - Stage 2)
 */
export const forgotPasswordVerifyOtp = async (req, res) => {
  try {
    const { identifier, otp } = req.body;

    if (!identifier || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Identifier and 6-digit verification code are required.'
      });
    }

    const cleanId = identifier.trim();
    const normalizedEmail = cleanId.toLowerCase();
    const upperId = cleanId.toUpperCase();

    const superAdminEnvEmail = process.env.SUPER_ADMIN_EMAIL ? process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase() : null;

    const queryConditions = [
      { email: normalizedEmail },
      { phone: cleanId },
      { employeeId: upperId }
    ];

    if (superAdminEnvEmail && (normalizedEmail === superAdminEnvEmail || normalizedEmail === 'admin@jansahayata.gov.in')) {
      queryConditions.push({ role: 'SUPER_ADMIN' });
    }

    const user = await User.findOne({ $or: queryConditions });

    if (!user || !user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new code.'
      });
    }

    if (new Date() > new Date(user.resetPasswordOtpExpires)) {
      user.resetPasswordOtp = null;
      user.resetPasswordOtpExpires = null;
      user.resetPasswordOtpAttempts = 0;
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired (10 min validity). Please request a new code.'
      });
    }

    if (!verifyOtpHash(user._id, otp, user.resetPasswordOtp)) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      if (user.resetPasswordOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.resetPasswordOtp = null;
        user.resetPasswordOtpExpires = null;
        user.resetPasswordOtpAttempts = 0;
        await user.save();
        return res.status(400).json({
          success: false,
          message: 'Too many invalid OTP attempts. The verification code has been invalidated; please request a new code.'
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP code. Please enter the correct 6-digit code sent to your email.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully. You may now set your new password.'
    });
  } catch (error) {
    console.error('[forgotPasswordVerifyOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/forgot-password/reset (Public: Verify OTP & Reset Password)
 */
export const forgotPasswordReset = async (req, res) => {
  try {
    const { identifier, otp, newPassword, confirmPassword } = req.body;

    if (!identifier || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Identifier, verification code, and new password are required.'
      });
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match. Please retype carefully.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    if (!/\d/.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must contain at least one numeric digit (0-9).'
      });
    }

    const cleanId = identifier.trim();
    const normalizedEmail = cleanId.toLowerCase();
    const upperId = cleanId.toUpperCase();

    const superAdminEnvEmail = process.env.SUPER_ADMIN_EMAIL ? process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase() : null;

    const queryConditions = [
      { email: normalizedEmail },
      { phone: cleanId },
      { employeeId: upperId }
    ];

    if (superAdminEnvEmail && (normalizedEmail === superAdminEnvEmail || normalizedEmail === 'admin@jansahayata.gov.in')) {
      queryConditions.push({ role: 'SUPER_ADMIN' });
    }

    const user = await User.findOne({ $or: queryConditions });

    if (!user || !user.resetPasswordOtp || !user.resetPasswordOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please request a new code.'
      });
    }

    if (new Date() > new Date(user.resetPasswordOtpExpires)) {
      user.resetPasswordOtp = null;
      user.resetPasswordOtpExpires = null;
      user.resetPasswordOtpAttempts = 0;
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired (10 min validity). Please request a new code.'
      });
    }

    if (!verifyOtpHash(user._id, otp, user.resetPasswordOtp)) {
      user.resetPasswordOtpAttempts = (user.resetPasswordOtpAttempts || 0) + 1;
      if (user.resetPasswordOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.resetPasswordOtp = null;
        user.resetPasswordOtpExpires = null;
        user.resetPasswordOtpAttempts = 0;
        await user.save();
        return res.status(400).json({
          success: false,
          message: 'Too many invalid OTP attempts. The verification code has been invalidated; please request a new code.'
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP code. Please check the code sent to your registered email and try again.'
      });
    }

    // Hash and update password
    user.passwordHash = await User.hashPassword(newPassword);
    user.resetPasswordOtp = null;
    user.resetPasswordOtpExpires = null;
    user.resetPasswordOtpAttempts = 0;
    user.mustResetPassword = false;
    user.failedLoginAttempts = 0; // Clear failed login attempts & unlock
    user.lockUntil = null;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    await AuditLog.logAction({
      action: 'PASSWORD_RESET_FORGOT',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `${user.role} ${user.name} successfully reset forgotten password via verified OTP`,
      ipAddress: req.ip
    });

    sendPasswordChangedConfirmation({
      name: user.name,
      email: user.email,
      role: user.role
    }).catch(err => console.error('[sendPasswordChangedConfirmation Error]', err));

    return res.status(200).json({
      success: true,
      message: 'Password successfully reset! You can now sign in with your new password.'
    });
  } catch (error) {
    console.error('[forgotPasswordReset Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/register-send-otp (Step 1: Validate Registration Details & Send Email Confirmation OTP)
 */
export const registerSendOtp = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email address, and password are required.'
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

    if (password.length < 8 || !/\d/.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long with at least one numeric digit (0-9).'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    
    // Check if an ACTIVE user already exists with this email
    const existingActive = await User.findOne({ email: normalizedEmail, status: { $ne: 'Pending' } });
    if (existingActive) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please log in.'
      });
    }

    // Generate cryptographically random 6-digit confirmation code
    const otp = generateOtp();
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    const passwordHash = await User.hashPassword(password);

    // Find or create pending user record
    let user = await User.findOne({ email: normalizedEmail, status: 'Pending' });
    if (user) {
      user.name = name.trim();
      user.phone = sanitizedPhone;
      user.passwordHash = passwordHash;
      user.emailVerificationOtp = hashOtp(user._id, otp);
      user.emailVerificationOtpExpires = otpExpires;
      user.emailVerificationOtpAttempts = 0;
      await user.save();
    } else {
      user = new User({
        name: name.trim(),
        email: normalizedEmail,
        phone: sanitizedPhone,
        passwordHash,
        role: 'CITIZEN',
        status: 'Pending',
        emailVerificationOtpExpires: otpExpires,
        emailVerificationOtpAttempts: 0
      });
      user.emailVerificationOtp = hashOtp(user._id, otp);
      await user.save();
    }

    // Send confirmation email
    await sendAccountConfirmationOtpEmail({
      name: user.name,
      email: user.email,
      otp
    });

    return res.status(200).json({
      success: true,
      message: `Account confirmation code sent to ${user.email}. Please verify to complete registration.`
    });
  } catch (error) {
    console.error('[registerSendOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/register-verify-otp (Step 2: Verify Confirmation Code & Activate Citizen Account)
 */
export const registerVerifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email address and verification code are required.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Registration session not found. Please start registration again.'
      });
    }

    if (user.status === 'Active') {
      return res.status(400).json({
        success: false,
        message: 'This account has already been confirmed and activated. Please log in.'
      });
    }

    if (!user.emailVerificationOtp || !user.emailVerificationOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'No pending verification code found. Please request a new code.'
      });
    }

    if (new Date() > new Date(user.emailVerificationOtpExpires)) {
      user.emailVerificationOtp = null;
      user.emailVerificationOtpExpires = null;
      user.emailVerificationOtpAttempts = 0;
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new one.'
      });
    }

    if (!verifyOtpHash(user._id, otp, user.emailVerificationOtp)) {
      user.emailVerificationOtpAttempts = (user.emailVerificationOtpAttempts || 0) + 1;
      if (user.emailVerificationOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.emailVerificationOtp = null;
        user.emailVerificationOtpExpires = null;
        user.emailVerificationOtpAttempts = 0;
        await user.save();
        return res.status(400).json({
          success: false,
          message: 'Too many invalid verification attempts. Please request a new code.'
        });
      }
      await user.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please check the 6-digit code sent to your email.'
      });
    }

    // Activate citizen account
    user.status = 'Active';
    user.emailVerificationOtp = null;
    user.emailVerificationOtpExpires = null;
    user.emailVerificationOtpAttempts = 0;
    await user.save();

    const token = generateToken(user);

    // Audit Log
    await AuditLog.logAction({
      action: 'CITIZEN_REGISTERED_AND_CONFIRMED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: 'CITIZEN' },
      targetType: 'User',
      targetId: user._id,
      details: `Citizen account confirmed via email OTP and activated for ${user.name} (${user.email})`,
      ipAddress: req.ip
    });

    // Send Welcome Email
    sendCitizenWelcomeEmail({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      portalUrl: process.env.CLIENT_URL || 'http://localhost:5173'
    }).catch(err => console.error('[sendCitizenWelcomeEmail async error]', err.message));

    const userObj = sanitizeUserObj(user);

    return res.status(201).json({
      success: true,
      message: 'Account confirmed and activated successfully! Welcome to JanSahayata.',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[registerVerifyOtp Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/auth/citizen-email-change/send-current-otp
 * Step 1: Send OTP to citizen's CURRENT registered email
 */
export const sendCitizenCurrentEmailOtp = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const otp = generateOtp();
    user.currentEmailOtp = hashOtp(user._id, otp);
    user.currentEmailOtpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    user.currentEmailOtpAttempts = 0;
    user.emailChangeCurrentVerified = false;
    await user.save();

    await sendCitizenOldEmailChangeOtp({
      name: user.name,
      email: user.email,
      otp
    });

    return res.status(200).json({
      success: true,
      message: `Security authorization code sent to your current email (${user.email}).`
    });
  } catch (error) {
    console.error('[sendCitizenCurrentEmailOtp Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * POST /api/auth/citizen-email-change/verify-current-otp
 * Step 1 Verify: Verify OTP from current email
 */
export const verifyCitizenCurrentEmailOtp = async (req, res) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      return res.status(400).json({ success: false, message: 'Verification code is required.' });
    }

    const user = await User.findById(req.user._id);
    if (!user || !user.currentEmailOtp || !user.currentEmailOtpExpires) {
      return res.status(400).json({ success: false, message: 'No active email change request. Please request a new code.' });
    }

    if (new Date() > new Date(user.currentEmailOtpExpires)) {
      user.currentEmailOtp = null;
      user.currentEmailOtpExpires = null;
      user.currentEmailOtpAttempts = 0;
      await user.save();
      return res.status(400).json({ success: false, message: 'Verification code has expired. Please request a new one.' });
    }

    if (!verifyOtpHash(user._id, otp, user.currentEmailOtp)) {
      user.currentEmailOtpAttempts = (user.currentEmailOtpAttempts || 0) + 1;
      if (user.currentEmailOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.currentEmailOtp = null;
        user.currentEmailOtpExpires = null;
        user.currentEmailOtpAttempts = 0;
        await user.save();
        return res.status(400).json({ success: false, message: 'Too many invalid attempts. Please request a new verification code.' });
      }
      await user.save();
      return res.status(400).json({ success: false, message: 'Invalid verification code. Please check your current inbox.' });
    }

    user.emailChangeCurrentVerified = true;
    user.currentEmailOtp = null;
    user.currentEmailOtpExpires = null;
    user.currentEmailOtpAttempts = 0;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Current email successfully verified. Please enter your new email address.'
    });
  } catch (error) {
    console.error('[verifyCitizenCurrentEmailOtp Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * POST /api/auth/citizen-email-change/send-new-otp
 * Step 2: Send OTP to citizen's NEW email address
 */
export const sendCitizenNewEmailOtp = async (req, res) => {
  try {
    const { newEmail } = req.body;
    if (!newEmail) {
      return res.status(400).json({ success: false, message: 'New email address is required.' });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const cleanNewEmail = newEmail.trim().toLowerCase();
    if (!emailRegex.test(cleanNewEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (cleanNewEmail === user.email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'The new email cannot be the same as your currently registered email.'
      });
    }

    // Check if new email is in use by another user
    const existing = await User.findOne({ email: cleanNewEmail, _id: { $ne: user._id } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already registered to another account.'
      });
    }

    const otp = generateOtp();
    user.pendingNewEmail = cleanNewEmail;
    user.newEmailOtp = hashOtp(user._id, otp);
    user.newEmailOtpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    user.newEmailOtpAttempts = 0;
    await user.save();

    await sendCitizenNewEmailVerificationOtp({
      name: user.name,
      email: cleanNewEmail,
      otp
    });

    return res.status(200).json({
      success: true,
      message: `Verification code sent to your new email (${cleanNewEmail}).`
    });
  } catch (error) {
    console.error('[sendCitizenNewEmailOtp Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * POST /api/auth/citizen-email-change/confirm-new-email
 * Step 3: Verify OTP from new email & complete email change
 */
export const confirmCitizenNewEmail = async (req, res) => {
  try {
    const { newEmail, otp } = req.body;
    if (!newEmail || !otp) {
      return res.status(400).json({ success: false, message: 'New email and verification code are required.' });
    }

    const cleanNewEmail = newEmail.trim().toLowerCase();
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.emailChangeCurrentVerified) {
      return res.status(403).json({
        success: false,
        message: 'Security authorization required: You must first verify the code sent to your current email.'
      });
    }

    if (!user.pendingNewEmail || user.pendingNewEmail !== cleanNewEmail) {
      return res.status(400).json({
        success: false,
        message: 'New email does not match pending verification session. Please request a new code.'
      });
    }

    if (!user.newEmailOtp || !user.newEmailOtpExpires) {
      return res.status(400).json({ success: false, message: 'No active code found. Please request a new code.' });
    }

    if (new Date() > new Date(user.newEmailOtpExpires)) {
      user.newEmailOtp = null;
      user.newEmailOtpExpires = null;
      user.newEmailOtpAttempts = 0;
      await user.save();
      return res.status(400).json({ success: false, message: 'Verification code has expired. Please request a new one.' });
    }

    if (!verifyOtpHash(user._id, otp, user.newEmailOtp)) {
      user.newEmailOtpAttempts = (user.newEmailOtpAttempts || 0) + 1;
      if (user.newEmailOtpAttempts >= MAX_OTP_ATTEMPTS) {
        user.newEmailOtp = null;
        user.newEmailOtpExpires = null;
        user.newEmailOtpAttempts = 0;
        await user.save();
        return res.status(400).json({ success: false, message: 'Too many invalid attempts. Please request a new verification code.' });
      }
      await user.save();
      return res.status(400).json({ success: false, message: 'Invalid verification code for your new email address.' });
    }

    // Check again for conflict
    const conflict = await User.findOne({ email: cleanNewEmail, _id: { $ne: user._id } });
    if (conflict) {
      return res.status(409).json({ success: false, message: 'This email is already in use by another account.' });
    }

    const oldEmail = user.email;

    // Apply change
    user.email = cleanNewEmail;
    user.pendingNewEmail = null;
    user.newEmailOtp = null;
    user.newEmailOtpExpires = null;
    user.newEmailOtpAttempts = 0;
    user.emailChangeCurrentVerified = false;
    await user.save();

    // Update complaints associated with citizen's old email
    await Complaint.updateMany(
      { 'citizenDetails.email': oldEmail },
      { $set: { 'citizenDetails.email': cleanNewEmail } }
    );

    // Audit Log
    await AuditLog.logAction({
      action: 'CITIZEN_EMAIL_UPDATED_DUAL_OTP',
      performedBy: { userId: user._id, name: user.name, email: cleanNewEmail, role: 'CITIZEN' },
      targetType: 'User',
      targetId: user._id,
      details: `Citizen ${user.name} changed registered email via dual-OTP verification: ${oldEmail} -> ${cleanNewEmail}`,
      ipAddress: req.ip
    });

    // Send dual notification emails
    sendCitizenEmailChangeDualNotice({
      name: user.name,
      oldEmail,
      newEmail: cleanNewEmail,
      adminApproved: false
    }).catch(err => console.error('[sendCitizenEmailChangeDualNotice Error]', err));

    const token = generateToken(user);
    const userObj = sanitizeUserObj(user);

    return res.status(200).json({
      success: true,
      message: `Email address successfully updated to ${cleanNewEmail}!`,
      token,
      user: userObj
    });
  } catch (error) {
    console.error('[confirmCitizenNewEmail Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * POST /api/auth/citizen-email-change/request-admin
 * Fallback: If old email is lost / inaccessible, submit request to Super Admin
 */
export const requestCitizenAdminEmailChange = async (req, res) => {
  try {
    const { requestedEmail, contactPhone, reason, newEmailOtp } = req.body;

    if (!requestedEmail || !reason) {
      return res.status(400).json({
        success: false,
        message: 'New email address and official explanation reason are required.'
      });
    }

    const cleanRequested = requestedEmail.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(cleanRequested)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid new email address.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (cleanRequested === user.email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'The requested new email cannot be the same as your currently registered email.'
      });
    }

    // Check if new email is in use
    const conflict = await User.findOne({ email: cleanRequested, _id: { $ne: user._id } });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: 'This email is already in use by another account.'
      });
    }

    // Verify new email OTP if provided
    if (newEmailOtp) {
      if (
        !user.pendingNewEmail ||
        user.pendingNewEmail !== cleanRequested ||
        !user.newEmailOtp ||
        !user.newEmailOtpExpires ||
        new Date() > new Date(user.newEmailOtpExpires) ||
        !verifyOtpHash(user._id, newEmailOtp, user.newEmailOtp)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid verification code for your new email address.'
        });
      }
    }

    // Check for existing pending request
    const existingReq = await EmailChangeRequest.findOne({
      user: user._id,
      status: 'PENDING'
    });

    if (existingReq) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active email change request pending Super Admin review.'
      });
    }

    const newRequest = new EmailChangeRequest({
      role: 'CITIZEN',
      user: user._id,
      citizenName: user.name,
      currentEmail: user.email,
      requestedEmail: cleanRequested,
      contactPhone: contactPhone ? contactPhone.trim() : user.phone,
      reason: reason.trim(),
      status: 'PENDING'
    });

    await newRequest.save();

    await AuditLog.logAction({
      action: 'CITIZEN_EMAIL_CHANGE_REQUESTED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: 'CITIZEN' },
      targetType: 'EmailChangeRequest',
      targetId: newRequest._id,
      details: `Citizen ${user.name} submitted email change request (Current: ${user.email} -> Requested: ${cleanRequested}). Reason: ${reason}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Email change request successfully submitted to the Super Administrator for approval.',
      data: newRequest
    });
  } catch (error) {
    console.error('[requestCitizenAdminEmailChange Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * GET /api/auth/citizen-email-change/status
 * Check existing request status
 */
export const getCitizenEmailChangeStatus = async (req, res) => {
  try {
    const request = await EmailChangeRequest.findOne({
      user: req.user._id,
      status: 'PENDING'
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: request || null
    });
  } catch (error) {
    console.error('[getCitizenEmailChangeStatus Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve request status.' });
  }
};

/**
 * PATCH /api/auth/profile
 * Update authenticated citizen's name and/or phone number (when phone is present)
 */
export const updateCitizenProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const { name, phone } = req.body;
    const updatedFields = [];

    if (typeof name === 'string' && name.trim() && name.trim() !== user.name) {
      user.name = name.trim();
      updatedFields.push('name');
    }

    if (typeof phone === 'string' && phone.trim() && phone.trim() !== user.phone) {
      if (!user.phone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number cannot be updated because no phone number was registered with this account.'
        });
      }
      user.phone = phone.trim();
      updatedFields.push('phone');
    }

    if (updatedFields.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No changes detected.',
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt
        }
      });
    }

    await user.save();

    await AuditLog.logAction({
      action: 'CITIZEN_PROFILE_UPDATED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `Updated profile fields: ${updatedFields.join(', ')}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('[updateCitizenProfile Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

/**
 * DELETE /api/auth/account
 * Permanently delete authenticated citizen account after password verification
 */
export const deleteCitizenAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    if (user.role !== 'CITIZEN') {
      return res.status(403).json({
        success: false,
        message: 'Only citizen accounts can be self-deleted from the profile portal.'
      });
    }

    const { password } = req.body;
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Account deletion cancelled.'
      });
    }

    await AuditLog.logAction({
      action: 'CITIZEN_ACCOUNT_DELETED',
      performedBy: { userId: user._id, name: user.name, email: user.email, role: user.role },
      targetType: 'User',
      targetId: user._id,
      details: `Citizen permanently deleted their account (${user.email})`,
      ipAddress: req.ip
    });

    await EmailChangeRequest.deleteMany({ user: user._id });
    await User.deleteOne({ _id: user._id });

    return res.status(200).json({
      success: true,
      message: 'Your account has been permanently deleted.'
    });
  } catch (error) {
    console.error('[deleteCitizenAccount Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete account.' });
  }
};
