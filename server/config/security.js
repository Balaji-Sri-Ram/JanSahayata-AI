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

export const JWT_SECRET = getJwtSecret();
