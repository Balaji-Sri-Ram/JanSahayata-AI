import { getTurnstileConfig } from '../config/security.js';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 5000;
const GENERIC_TURNSTILE_ERROR = 'Human verification failed. Please complete the verification and try again.';

/**
 * Middleware to verify Cloudflare Turnstile bot protection tokens.
 * Must be placed BEFORE rate limiters and OTP/auth controllers so failed
 * challenges do not increment rate-limit or account-lockout counters.
 */
export function verifyTurnstile({ skipIfAuthenticated = false } = {}) {
  return async (req, res, next) => {
    try {
      if (skipIfAuthenticated && req.user) {
        return next();
      }

      const { enabled, secretKey } = getTurnstileConfig();
      if (!enabled) {
        return next();
      }

      const bodyToken = typeof req.body?.turnstileToken === 'string' ? req.body.turnstileToken : '';
      const headerToken = typeof req.get('x-turnstile-token') === 'string' ? req.get('x-turnstile-token') : '';
      const token = (bodyToken || headerToken).trim();

      if (!token || token.length > 2048) {
        return res.status(400).json({
          success: false,
          message: GENERIC_TURNSTILE_ERROR
        });
      }

      const payload = {
        secret: secretKey,
        response: token
      };

      if (req.ip) {
        payload.remoteip = req.ip;
      }

      const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS)
      });

      if (!response.ok) {
        return res.status(400).json({
          success: false,
          message: GENERIC_TURNSTILE_ERROR
        });
      }

      const result = await response.json();
      if (!result || result.success !== true) {
        return res.status(400).json({
          success: false,
          message: GENERIC_TURNSTILE_ERROR
        });
      }

      return next();
    } catch {
      return res.status(400).json({
        success: false,
        message: GENERIC_TURNSTILE_ERROR
      });
    }
  };
}
