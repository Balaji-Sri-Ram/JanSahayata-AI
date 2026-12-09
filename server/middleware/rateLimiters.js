import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 300 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.'
  }
});

export const authIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.'
  }
});

export const authAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const bodyKey = req.body?.email || req.body?.identifier || req.body?.newEmail;
    if (typeof bodyKey === 'string' && bodyKey.trim()) {
      return `acct:${bodyKey.trim().toLowerCase()}`;
    }
    if (req.user?._id) {
      return `user:${String(req.user._id)}`;
    }
    if (typeof req.body?.twoFactorToken === 'string' && req.body.twoFactorToken.trim()) {
      const decoded = jwt.decode(req.body.twoFactorToken.trim());
      if (decoded?.userId) {
        return `2fa:${String(decoded.userId)}`;
      }
    }
    return `ip:${req.ip || 'unknown'}`;
  },
  validate: { keyGeneratorIpFallback: false },
  message: {
    success: false,
    message: 'Too many attempts for this account. Please try again in 15 minutes.'
  }
});

export const aiUserLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.user?._id) {
      return `ai:${String(req.user._id)}`;
    }
    return `ai-ip:${req.ip || 'unknown'}`;
  },
  validate: { keyGeneratorIpFallback: false },
  message: {
    success: false,
    message: 'AI request limit reached (20 requests per hour). Please try again later.'
  }
});

export const ttsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.user?._id) {
      return `tts:${String(req.user._id)}`;
    }
    return `tts-ip:${req.ip || 'unknown'}`;
  },
  validate: { keyGeneratorIpFallback: false },
  message: {
    success: false,
    message: 'TTS request limit reached. Please try again later.'
  }
});

export const complaintCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    if (req.user?._id) {
      return `cmp:${String(req.user._id)}`;
    }
    return `cmp-ip:${req.ip || 'unknown'}`;
  },
  validate: { keyGeneratorIpFallback: false },
  message: {
    success: false,
    message: 'Too many complaint submissions. Please wait a few minutes before trying again.'
  }
});
