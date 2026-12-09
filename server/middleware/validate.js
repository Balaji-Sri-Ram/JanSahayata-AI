import fs from 'fs';
import { z } from 'zod';

const OBJECT_ID_OR_COMPLAINT_ID_REGEX = /^([0-9a-fA-F]{24}|(JNS|RLY)-[0-9]{4}-[0-9A-Za-z-]+)$/;
const PHONE_REGEX = /^[+]?[0-9\s-]{10,16}$/;
const OTP_REGEX = /^\d{6}$/;

const VALID_DEPARTMENTS = [
  'railway',
  'municipality',
  'water_supply',
  'roads_infra',
  'electricity',
  'health_sanitation',
  'education',
  'public_transport',
  'police',
  'other_services'
];

const VALID_URGENCIES = ['Low', 'Medium', 'High', 'Critical'];

const cleanupUploadedFiles = (req) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files) {
    if (Array.isArray(req.files)) files.push(...req.files);
    else {
      for (const group of Object.values(req.files)) {
        if (Array.isArray(group)) files.push(...group);
      }
    }
  }
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
};

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    cleanupUploadedFiles(req);
    const firstIssue = result.error.issues?.[0];
    return res.status(400).json({
      success: false,
      message: firstIssue?.message || 'Invalid request input.'
    });
  }
  req.body = result.data;
  return next();
};

export const validateParams = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.params);
  if (!result.success) {
    const firstIssue = result.error.issues?.[0];
    return res.status(400).json({
      success: false,
      message: firstIssue?.message || 'Invalid route parameter.'
    });
  }
  req.params = result.data;
  return next();
};

// ==========================================
// Auth Schemas
// ==========================================
export const registerSchema = z.object({
  name: z.string().trim().min(3, 'Full name must be at least 3 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z.union([z.string().trim().regex(PHONE_REGEX, 'Invalid phone number format.'), z.literal('')]).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters long.').max(200),
  confirmPassword: z.string().max(200).optional()
}).passthrough();

export const registerSendOtpSchema = z.object({
  name: z.string().trim().min(3, 'Full name must be at least 3 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  phone: z.union([z.string().trim().regex(PHONE_REGEX, 'Invalid phone number format.'), z.literal('')]).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(200),
  confirmPassword: z.string().max(200).optional()
}).passthrough();

export const registerVerifyOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)])
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email or phone is required.').max(254),
  password: z.string().min(1, 'Password is required.').max(200),
  twoFactorTrustToken: z.string().max(2048).optional(),
  twoFactorTrustTokens: z.array(z.string().max(2048)).max(10).optional()
});

export const twoFactorVerifySchema = z.object({
  twoFactorToken: z.string().trim().min(10, 'Two-factor session token is required.').max(2048),
  code: z.string().trim().regex(OTP_REGEX, 'Authenticator code must be a 6-digit number.')
});

export const firstTimeResetSchema = z.object({
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.').max(200),
  confirmPassword: z.string().min(1, 'Password confirmation is required.').max(200)
});

export const changePasswordWithOtpSchema = z.object({
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)]),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.').max(200),
  confirmPassword: z.string().max(200).optional()
});

export const forgotSendOtpSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifier is required.').max(254)
});

export const forgotVerifyOtpSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifier is required.').max(254),
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)])
});

export const forgotResetSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifier is required.').max(254),
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)]),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.').max(200),
  confirmPassword: z.string().max(200).optional()
});

export const verifyOtpOnlySchema = z.object({
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)])
});

export const sendNewEmailOtpSchema = z.object({
  newEmail: z.string().trim().email('Please enter a valid email address.').max(254)
});

export const confirmNewEmailSchema = z.object({
  newEmail: z.string().trim().email('Please enter a valid email address.').max(254),
  otp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.number().int().min(100000).max(999999)])
});

export const requestAdminEmailChangeSchema = z.object({
  requestedEmail: z.string().trim().email('Please enter a valid email address.').max(254),
  reason: z.string().trim().min(1, 'Reason is required.').max(1000),
  contactPhone: z.union([z.string().trim().regex(PHONE_REGEX, 'Invalid phone number format.'), z.literal('')]).optional(),
  newEmailOtp: z.union([z.string().trim().regex(OTP_REGEX, 'OTP must be a 6-digit code.'), z.literal('')]).optional()
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80, 'Full name must not exceed 80 characters.').optional(),
  phone: z.string().trim().regex(PHONE_REGEX, 'Please enter a valid phone number (e.g., 9876543210 or +91 9876543210).').optional()
}).refine(
  (data) => data.name !== undefined || data.phone !== undefined,
  { message: 'Provide a name or phone number to update.' }
);

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Please enter your current password to confirm account deletion.').max(200)
});

// ==========================================
// Complaint Schemas
// ==========================================
export const complaintIdParamSchema = z.object({
  id: z.string().trim().regex(OBJECT_ID_OR_COMPLAINT_ID_REGEX, 'Invalid complaint identifier.')
});

export const citizenIdParamSchema = z.object({
  citizenId: z.string().trim().refine(
    (val) => val === 'current' || /^[0-9a-fA-F]{24}$/.test(val),
    'Invalid citizen identifier.'
  )
});

export const createComplaintSchema = z.object({
  description: z.string().max(3000, 'Description must not exceed 3000 characters.').optional(),
  aiGeneratedDescription: z.string().max(5000).optional(),
  generatedProblemStatement: z.string().max(5000).optional(),
  category: z.string().trim().max(120).optional(),
  departmentId: z.enum(VALID_DEPARTMENTS).optional(),
  urgency: z.enum(VALID_URGENCIES).optional(),
  locationAddress: z.string().trim().max(500).optional(),
  latitude: z.union([z.string(), z.number()]).optional(),
  longitude: z.union([z.string(), z.number()]).optional()
}).passthrough();

export const updateComplaintSchema = z.object({
  description: z.string().trim().min(1, 'Problem description is required.').max(3000, 'Description must not exceed 3000 characters.'),
  category: z.string().trim().max(120).optional(),
  urgency: z.enum(VALID_URGENCIES).optional(),
  locationAddress: z.string().trim().max(500).optional()
});

export const verifyResolutionSchema = z.object({
  feedback: z.string().trim().max(1000).optional(),
  rating: z.number().int().min(1).max(5).optional()
});

export const escalateByCitizenSchema = z.object({
  reason: z.string().trim().max(1000).optional()
});

export const disputeResolutionSchema = z.object({
  reason: z.string().trim().min(1, 'Dispute reason is required.').max(2000)
});

export const trackingEmailSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(254)
});
