import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email address is required'],
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  passwordHash: {
    type: String,
    required: [true, 'Password hash is required']
  },
  role: {
    type: String,
    enum: ['SUPER_ADMIN', 'EMPLOYEE', 'CITIZEN'],
    default: 'CITIZEN',
    index: true
  },
  department: {
    id: { type: String, default: '' },
    code: { type: String, default: '' },
    name: { type: String, default: '' }
  },
  employeeId: {
    type: String,
    trim: true,
    default: ''
  },
  designation: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['Active', 'Disabled', 'Pending'],
    default: 'Active',
    index: true
  },
  mustResetPassword: {
    type: Boolean,
    default: false
  },
  tokenVersion: {
    type: Number,
    default: 0
  },
  resetPasswordOtp: {
    type: String,
    default: null
  },
  resetPasswordOtpExpires: {
    type: Date,
    default: null
  },
  resetPasswordOtpAttempts: {
    type: Number,
    default: 0
  },
  // Citizen Registration Email Confirmation OTP
  emailVerificationOtp: {
    type: String,
    default: null
  },
  emailVerificationOtpExpires: {
    type: Date,
    default: null
  },
  emailVerificationOtpAttempts: {
    type: Number,
    default: 0
  },
  // Security: Failed Login Attempts & Account Lockout
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  // Citizen Email Change (Dual OTP flow)
  currentEmailOtp: {
    type: String,
    default: null
  },
  currentEmailOtpExpires: {
    type: Date,
    default: null
  },
  currentEmailOtpAttempts: {
    type: Number,
    default: 0
  },
  emailChangeCurrentVerified: {
    type: Boolean,
    default: false
  },
  pendingNewEmail: {
    type: String,
    default: null,
    lowercase: true,
    trim: true
  },
  newEmailOtp: {
    type: String,
    default: null
  },
  newEmailOtpExpires: {
    type: Date,
    default: null
  },
  newEmailOtpAttempts: {
    type: Number,
    default: 0
  },
  // Production In-App Notification Read & Clear State
  readNotificationIds: {
    type: [String],
    default: []
  },
  notificationsClearedAt: {
    type: Date,
    default: null
  },
  // Mandatory TOTP Two-Factor Authentication (Staff & Super Admin)
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    default: null
  },
  twoFactorPendingSecret: {
    type: String,
    default: null
  },
  twoFactorBackupCodes: {
    type: [String],
    default: []
  },
  twoFactorVerifiedAt: {
    type: Date,
    default: null
  },
  twoFactorResetAt: {
    type: Date,
    default: null
  },
  twoFactorFailedAttempts: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Instance method to compare password
UserSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

// Static helper to hash password
UserSchema.statics.hashPassword = async function (plainPassword) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainPassword, salt);
};

export const User = mongoose.model('User', UserSchema);
