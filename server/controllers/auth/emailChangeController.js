import { User } from "../../models/User.js";
import { AuditLog } from "../../models/AuditLog.js";
import { Complaint } from "../../models/Complaint.js";
import { EmailChangeRequest } from "../../models/EmailChangeRequest.js";
import {
  sendCitizenOldEmailChangeOtp,
  sendCitizenNewEmailVerificationOtp,
  sendCitizenEmailChangeDualNotice
} from "../../services/emailService.js";
import {
  MAX_OTP_ATTEMPTS,
  OTP_EXPIRY_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  sanitizeUserObj
} from "../../services/authService.js";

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

