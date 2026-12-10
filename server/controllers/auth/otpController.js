import { User } from "../../models/User.js";
import { AuditLog } from "../../models/AuditLog.js";
import {
  sendOtpVerificationEmail,
  sendPasswordChangedConfirmation,
  sendAccountConfirmationOtpEmail,
  sendCitizenWelcomeEmail
} from "../../services/emailService.js";
import {
  MAX_OTP_ATTEMPTS,
  OTP_EXPIRY_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  sanitizeUserObj,
  generateToken
} from "../../services/authService.js";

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
