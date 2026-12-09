import { jest, describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_at_least_32_characters_long_2026';
process.env.GEMINI_API_KEY = '';
process.env.OPENROUTER_API_KEY = '';
process.env.GMAIL_USER = '';
process.env.GMAIL_APP_PASSWORD = '';
process.env.TURNSTILE_ENABLED = 'true';
process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { getTurnstileConfig } = await import('../config/security.js');

let mongoServer;
const originalFetch = global.fetch;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  global.fetch = originalFetch;
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await User.deleteMany({});
  process.env.NODE_ENV = 'test';
  process.env.TURNSTILE_ENABLED = 'true';
  process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('Cloudflare Turnstile Middleware & Routes', () => {
  it('1. Missing turnstileToken returns 400 on protected auth and guest complaint routes', async () => {
    const fetchSpy = jest.fn();
    global.fetch = fetchSpy;

    const endpoints = [
      { path: '/api/auth/login', body: { email: 'citizen@example.com', password: 'Password123!' } },
      { path: '/api/auth/staff-login', body: { email: 'staff@example.com', password: 'Password123!' } },
      { path: '/api/auth/register-send-otp', body: { name: 'Test User', email: 'test@example.com', password: 'Password123!', confirmPassword: 'Password123!' } },
      { path: '/api/auth/forgot-password/send-otp', body: { identifier: 'citizen@example.com' } },
      { path: '/api/complaints', body: { description: 'Streetlight broken near main road', category: 'Broken Streetlight', departmentId: 'electricity', urgency: 'Medium', locationAddress: 'Sector 4' } }
    ];

    for (const ep of endpoints) {
      const res = await request(app).post(ep.path).send(ep.body);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/human verification/i);
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('2. Failed Turnstile verification returns 400 and does not leak provider details, token, or secret', async () => {
    const testToken = 'secret-test-token-value-123';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: false,
        'error-codes': ['invalid-input-response', 'timeout-or-duplicate']
      })
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'citizen@example.com',
        password: 'Password123!',
        turnstileToken: testToken
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('invalid-input-response');
    expect(serialized).not.toContain('timeout-or-duplicate');
    expect(serialized).not.toContain(process.env.TURNSTILE_SECRET_KEY);
    expect(serialized).not.toContain(testToken);
  });

  it('3. Passing Turnstile token continues to auth controller', async () => {
    const passwordHash = await User.hashPassword('Password123!');
    await User.create({
      name: 'Turnstile Citizen',
      email: 'pass@example.com',
      phone: '+91 98765 43210',
      passwordHash,
      role: 'CITIZEN',
      status: 'Active'
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true })
    });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'pass@example.com',
        password: 'Password123!',
        turnstileToken: 'valid-turnstile-token'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(options.method).toBe('POST');
    const sentBody = JSON.parse(options.body);
    expect(sentBody.secret).toBe(process.env.TURNSTILE_SECRET_KEY);
    expect(sentBody.response).toBe('valid-turnstile-token');
    expect(sentBody.remoteip).toBeTruthy();
  });

  it('4. Failed captcha does NOT increment failedLoginAttempts or trigger account lockout', async () => {
    const passwordHash = await User.hashPassword('Password123!');
    await User.create({
      name: 'Lockout Check User',
      email: 'lockcheck@example.com',
      phone: '+91 98765 43211',
      passwordHash,
      role: 'CITIZEN',
      status: 'Active'
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false })
    });

    for (let i = 0; i < 6; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'lockcheck@example.com',
          password: 'WrongPassword!',
          turnstileToken: 'bad-token'
        });
      expect(res.status).toBe(400);
    }

    const userAfter = await User.findOne({ email: 'lockcheck@example.com' }).lean();
    expect(userAfter.failedLoginAttempts).toBe(0);
    expect(userAfter.lockUntil).toBeNull();
  });

  it('5. OTP is NOT generated or sent when captcha fails on forgot-password', async () => {
    const passwordHash = await User.hashPassword('Password123!');
    await User.create({
      name: 'OTP Check User',
      email: 'otpcheck@example.com',
      phone: '+91 98765 43212',
      passwordHash,
      role: 'CITIZEN',
      status: 'Active'
    });

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: false })
    });

    const res = await request(app)
      .post('/api/auth/forgot-password/send-otp')
      .send({
        identifier: 'otpcheck@example.com',
        turnstileToken: 'bad-token'
      });

    expect(res.status).toBe(400);
    const userAfter = await User.findOne({ email: 'otpcheck@example.com' }).lean();
    expect(userAfter.resetPasswordOtp).toBeNull();
    expect(userAfter.resetPasswordOtpExpires).toBeNull();
  });

  it('6. Startup config fails fast when secret is missing or disabled in production', () => {
    process.env.TURNSTILE_ENABLED = 'true';
    process.env.TURNSTILE_SECRET_KEY = '';
    expect(() => getTurnstileConfig()).toThrow(/TURNSTILE_SECRET_KEY/);

    process.env.NODE_ENV = 'production';
    process.env.TURNSTILE_ENABLED = 'false';
    process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';
    expect(() => getTurnstileConfig()).toThrow(/NODE_ENV=production/);
  });
});
