import dotenv from 'dotenv';

dotenv.config();

export const JWT_EXPIRES_IN = '2h';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || secret.trim().length < 32) {
    throw new Error(
      '[Security Config Error] JWT_SECRET environment variable is required and must be at least 32 characters long.'
    );
  }
  return secret;
}

export function getTurnstileConfig() {
  const rawEnabled = process.env.TURNSTILE_ENABLED;
  const enabled = rawEnabled === undefined || rawEnabled === ''
    ? true
    : String(rawEnabled).trim().toLowerCase() !== 'false';

  if (!enabled && process.env.NODE_ENV === 'production') {
    throw new Error(
      '[Security Config Error] TURNSTILE_ENABLED=false is not allowed when NODE_ENV=production.'
    );
  }

  const secretKey = typeof process.env.TURNSTILE_SECRET_KEY === 'string'
    ? process.env.TURNSTILE_SECRET_KEY.trim()
    : '';

  if (enabled && !secretKey) {
    throw new Error(
      '[Security Config Error] TURNSTILE_SECRET_KEY environment variable is required when Turnstile is enabled.'
    );
  }

  return { enabled, secretKey };
}

export const JWT_SECRET = getJwtSecret();
getTurnstileConfig();
