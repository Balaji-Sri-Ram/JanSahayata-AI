export {
  registerCitizen,
  loginCitizen,
  loginStaff,
  getCurrentUser,
  logoutUser
} from './auth/loginController.js';

export {
  firstTimeResetPassword,
  sendPasswordOtp,
  changePasswordWithOtp,
  forgotPasswordSendOtp,
  forgotPasswordVerifyOtp,
  forgotPasswordReset,
  registerSendOtp,
  registerVerifyOtp
} from './auth/otpController.js';

export {
  sendCitizenCurrentEmailOtp,
  verifyCitizenCurrentEmailOtp,
  sendCitizenNewEmailOtp,
  confirmCitizenNewEmail,
  requestCitizenAdminEmailChange,
  getCitizenEmailChangeStatus
} from './auth/emailChangeController.js';

export {
  updateCitizenProfile,
  deleteCitizenAccount
} from './auth/profileController.js';

export {
  verifyStaffTwoFactorSetup,
  verifyStaffTwoFactor
} from './auth/twoFactorController.js';
