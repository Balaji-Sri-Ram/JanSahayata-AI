import express from 'express';
import {
  registerCitizen,
  registerSendOtp,
  registerVerifyOtp,
  loginCitizen,
  loginStaff,
  getCurrentUser,
  logoutUser,
  firstTimeResetPassword,
  sendPasswordOtp,
  changePasswordWithOtp,
  forgotPasswordSendOtp,
  forgotPasswordVerifyOtp,
  forgotPasswordReset,
  sendCitizenCurrentEmailOtp,
  verifyCitizenCurrentEmailOtp,
  sendCitizenNewEmailOtp,
  confirmCitizenNewEmail,
  requestCitizenAdminEmailChange,
  getCitizenEmailChangeStatus,
  updateCitizenProfile,
  deleteCitizenAccount,
  verifyStaffTwoFactorSetup,
  verifyStaffTwoFactor
} from '../controllers/authController.js';
import { authenticateUser } from '../middleware/auth.js';
import { authIpLimiter, authAccountLimiter } from '../middleware/rateLimiters.js';
import { verifyTurnstile } from '../middleware/verifyTurnstile.js';
import {
  validateBody,
  registerSchema,
  registerSendOtpSchema,
  registerVerifyOtpSchema,
  loginSchema,
  firstTimeResetSchema,
  changePasswordWithOtpSchema,
  forgotSendOtpSchema,
  forgotVerifyOtpSchema,
  forgotResetSchema,
  verifyOtpOnlySchema,
  sendNewEmailOtpSchema,
  confirmNewEmailSchema,
  requestAdminEmailChangeSchema,
  updateProfileSchema,
  deleteAccountSchema,
  twoFactorVerifySchema
} from '../middleware/validate.js';

const router = express.Router();

router.post('/register', verifyTurnstile(), authIpLimiter, authAccountLimiter, validateBody(registerSchema), registerCitizen);
router.post('/register-send-otp', verifyTurnstile(), authIpLimiter, authAccountLimiter, validateBody(registerSendOtpSchema), registerSendOtp);
router.post('/register-verify-otp', authIpLimiter, authAccountLimiter, validateBody(registerVerifyOtpSchema), registerVerifyOtp);
router.post('/login', verifyTurnstile(), authIpLimiter, authAccountLimiter, validateBody(loginSchema), loginCitizen);
router.post('/staff-login', verifyTurnstile(), authIpLimiter, authAccountLimiter, validateBody(loginSchema), loginStaff);
router.post('/staff-2fa/setup-verify', authIpLimiter, authAccountLimiter, validateBody(twoFactorVerifySchema), verifyStaffTwoFactorSetup);
router.post('/staff-2fa/verify', authIpLimiter, authAccountLimiter, validateBody(twoFactorVerifySchema), verifyStaffTwoFactor);
router.get('/me', authenticateUser, getCurrentUser);
router.post('/logout', authenticateUser, logoutUser);

// Password Management (First-time reset & OTP verification)
router.post('/first-time-reset-password', authenticateUser, validateBody(firstTimeResetSchema), firstTimeResetPassword);
router.post('/send-password-otp', authenticateUser, authIpLimiter, authAccountLimiter, sendPasswordOtp);
router.post('/change-password-with-otp', authenticateUser, authIpLimiter, authAccountLimiter, validateBody(changePasswordWithOtpSchema), changePasswordWithOtp);
router.post('/forgot-password/send-otp', verifyTurnstile(), authIpLimiter, authAccountLimiter, validateBody(forgotSendOtpSchema), forgotPasswordSendOtp);
router.post('/forgot-password/verify-otp', authIpLimiter, authAccountLimiter, validateBody(forgotVerifyOtpSchema), forgotPasswordVerifyOtp);
router.post('/forgot-password/reset', authIpLimiter, authAccountLimiter, validateBody(forgotResetSchema), forgotPasswordReset);

// Citizen Email Change Management (Dual OTP & Admin Approval Fallback)
router.post('/citizen-email-change/send-current-otp', authenticateUser, authIpLimiter, authAccountLimiter, sendCitizenCurrentEmailOtp);
router.post('/citizen-email-change/verify-current-otp', authenticateUser, authIpLimiter, authAccountLimiter, validateBody(verifyOtpOnlySchema), verifyCitizenCurrentEmailOtp);
router.post('/citizen-email-change/send-new-otp', authenticateUser, authIpLimiter, authAccountLimiter, validateBody(sendNewEmailOtpSchema), sendCitizenNewEmailOtp);
router.post('/citizen-email-change/confirm-new-email', authenticateUser, authIpLimiter, authAccountLimiter, validateBody(confirmNewEmailSchema), confirmCitizenNewEmail);
router.post('/citizen-email-change/request-admin', authenticateUser, authIpLimiter, authAccountLimiter, validateBody(requestAdminEmailChangeSchema), requestCitizenAdminEmailChange);
router.get('/citizen-email-change/status', authenticateUser, getCitizenEmailChangeStatus);

// Citizen Profile Management & Account Deletion
router.patch('/profile', authenticateUser, validateBody(updateProfileSchema), updateCitizenProfile);
router.delete('/account', authenticateUser, validateBody(deleteAccountSchema), deleteCitizenAccount);

export default router;
