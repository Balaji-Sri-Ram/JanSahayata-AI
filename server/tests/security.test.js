import { jest, describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Ensure test JWT_SECRET is set and external APIs are disabled before importing app
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_at_least_32_characters_long_2026';
process.env.GEMINI_API_KEY = '';
process.env.OPENROUTER_API_KEY = '';
process.env.GMAIL_USER = '';
process.env.GMAIL_APP_PASSWORD = '';

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Complaint } = await import('../models/Complaint.js');
const { Counter } = await import('../models/Counter.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Complaint.deleteMany({}),
    Counter.deleteMany({})
  ]);
});

const createUserAndLogin = async ({ name, email, password, role = 'CITIZEN', department }) => {
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    phone: '+91 98765 43210',
    passwordHash,
    role,
    department: department || { id: '', code: '', name: '' },
    status: 'Active'
  });

  const endpoint = role === 'CITIZEN' ? '/api/auth/login' : '/api/auth/staff-login';
  const res = await request(app)
    .post(endpoint)
    .send({ email, password });

  return { user, token: res.body.token };
};

describe('JanSahayata Security Test Suite', () => {
  it('1. Railway routes return 401 without a token and 403 for a citizen', async () => {
    const unauthRes = await request(app).get('/api/railway/complaints');
    expect(unauthRes.status).toBe(401);

    const unauthStats = await request(app).get('/api/railway/dashboard/stats');
    expect(unauthStats.status).toBe(401);

    const { token: citizenToken } = await createUserAndLogin({
      name: 'Citizen One',
      email: 'citizen1@example.com',
      password: 'Password123!'
    });

    const citizenRes = await request(app)
      .get('/api/railway/complaints')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citizenRes.status).toBe(403);

    // Non-railway officer should also be 403
    const { token: waterToken } = await createUserAndLogin({
      name: 'Water Officer',
      email: 'water.officer@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const waterRes = await request(app)
      .get('/api/railway/complaints')
      .set('Authorization', `Bearer ${waterToken}`);
    expect(waterRes.status).toBe(403);
  });

  it('2. Citizen A cannot read, verify, dispute or list citizen B complaints', async () => {
    const { user: citizenA, token: tokenA } = await createUserAndLogin({
      name: 'Citizen Alpha',
      email: 'alpha@example.com',
      password: 'Password123!'
    });

    const { user: citizenB, token: tokenB } = await createUserAndLogin({
      name: 'Citizen Beta',
      email: 'beta@example.com',
      password: 'Password123!'
    });

    const complaintB = await Complaint.create({
      complaintId: 'JNS-2026-900001',
      citizenId: String(citizenB._id),
      citizenDetails: {
        name: citizenB.name,
        email: citizenB.email,
        phone: citizenB.phone
      },
      description: 'Broken street light near sector 2',
      category: 'Broken Streetlight',
      department: { id: 'electricity', code: 'ELE', name: 'Electricity Board (DISCOM)' },
      urgency: 'High',
      location: { address: 'Secret Lane 42' },
      status: 'Resolved',
      progressUpdates: [{
        status: 'Submitted',
        message: 'Filed by user@example.com, contact +91 98765 43210 at Secret Lane 42',
        officer: { department: 'Electricity Board (DISCOM)', role: 'System' }
      }]
    });

    // Citizen A cannot read Citizen B's complaint
    const readRes = await request(app)
      .get(`/api/complaints/${complaintB.complaintId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(readRes.status).toBe(403);

    // Citizen A cannot verify Citizen B's complaint
    const verifyRes = await request(app)
      .post(`/api/complaints/${complaintB.complaintId}/verify-resolution`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ feedback: 'Looks good' });
    expect(verifyRes.status).toBe(403);

    // Citizen A cannot dispute Citizen B's complaint
    const disputeRes = await request(app)
      .post(`/api/complaints/${complaintB.complaintId}/dispute`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reason: 'Not fixed' });
    expect(disputeRes.status).toBe(403);

    // Citizen A listing /citizen/:citizenBId ignores URL param and returns only Citizen A's complaints
    const listRes = await request(app)
      .get(`/api/complaints/citizen/${citizenB._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(0);

    // Public track route returns only non-PII fields and strips PII from progress messages
    const trackRes = await request(app).get(`/api/complaints/track/${complaintB.complaintId}`);
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.complaintId).toBe(complaintB.complaintId);
    expect(trackRes.body.data.status).toBe('Resolved');
    expect(trackRes.body.data.department?.id).toBe('electricity');
    expect(trackRes.body.data.citizenDetails).toBeUndefined();
    expect(trackRes.body.data.location).toBeUndefined();
    expect(trackRes.body.data.attachments).toBeUndefined();
    const publicMsg = trackRes.body.data.progressUpdates[0].message;
    expect(publicMsg).not.toContain('user@example.com');
    expect(publicMsg).not.toContain('98765');
    expect(publicMsg).not.toContain('Secret Lane 42');
  });

  it('3. Complaint creation ignores citizenId sent in the body', async () => {
    const { user: citizenA, token: tokenA } = await createUserAndLogin({
      name: 'Citizen Real',
      email: 'real@example.com',
      password: 'Password123!'
    });

    const fakeCitizenId = new mongoose.Types.ObjectId().toString();
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        description: 'Water pipeline leak on main road',
        category: 'Water Leakage',
        departmentId: 'water_supply',
        urgency: 'High',
        locationAddress: 'Main Road 10',
        citizenId: fakeCitizenId,
        citizenName: 'Spoofed Name',
        citizenEmail: 'spoofed@example.com',
        citizenPhone: '+91 99999 00000'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.citizenId).toBe(String(citizenA._id));
    expect(res.body.data.citizenId).not.toBe(fakeCitizenId);
    expect(res.body.data.citizenDetails.email).toBe('real@example.com');
    expect(res.body.data.citizenDetails.name).toBe('Citizen Real');
  });

  it('4. Login locks after 5 wrong passwords', async () => {
    await createUserAndLogin({
      name: 'Lockout User',
      email: 'lockout@example.com',
      password: 'CorrectPassword1!'
    });

    for (let i = 0; i < 5; i += 1) {
      const failRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'lockout@example.com', password: 'WrongPassword!' });
      expect(failRes.status).toBe(401);
      expect(failRes.body.remainingAttempts).toBe(4 - i);
    }

    // 6th attempt even with correct password is locked (423)
    const lockedRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'lockout@example.com', password: 'CorrectPassword1!' });
    expect(lockedRes.status).toBe(423);

    // After lockout expires, 1 wrong password gives 4 remaining attempts (does not re-lock immediately)
    await User.updateOne(
      { email: 'lockout@example.com' },
      { $set: { lockUntil: new Date(Date.now() - 1000) } }
    );
    const afterExpiryRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'lockout@example.com', password: 'WrongPassword!' });
    expect(afterExpiryRes.status).toBe(401);
    expect(afterExpiryRes.body.remainingAttempts).toBe(4);
  });

  it('5. OTP is rejected after 5 wrong attempts and after expiry', async () => {
    const passwordHash = await User.hashPassword('Password123!');
    const otpPlain = '654321';
    const user = await User.create({
      name: 'OTP User',
      email: 'otpuser@example.com',
      passwordHash,
      role: 'CITIZEN',
      status: 'Active'
    });

    const otpHash = crypto
      .createHash('sha256')
      .update(`${String(user._id)}:${otpPlain}`)
      .digest('hex');

    user.resetPasswordOtp = otpHash;
    user.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    // 5 wrong OTP attempts
    for (let i = 0; i < 5; i += 1) {
      const wrongRes = await request(app)
        .post('/api/auth/forgot-password/verify-otp')
        .send({ identifier: 'otpuser@example.com', otp: '111111' });
      expect(wrongRes.status).toBe(400);
    }

    // Now even the real OTP must be rejected because OTP was deleted after 5 failures
    const afterLockRes = await request(app)
      .post('/api/auth/forgot-password/verify-otp')
      .send({ identifier: 'otpuser@example.com', otp: otpPlain });
    expect(afterLockRes.status).toBe(400);

    // Expired OTP must also be rejected
    user.resetPasswordOtp = otpHash;
    user.resetPasswordOtpExpires = new Date(Date.now() - 1000);
    user.resetPasswordOtpAttempts = 0;
    await user.save();

    const expiredRes = await request(app)
      .post('/api/auth/forgot-password/verify-otp')
      .send({ identifier: 'otpuser@example.com', otp: otpPlain });
    expect(expiredRes.status).toBe(400);
  });

  it('6. Upload of a file named x.html with MIME image/png is rejected', async () => {
    const { token } = await createUserAndLogin({
      name: 'Upload Tester',
      email: 'uploader@example.com',
      password: 'Password123!'
    });

    const htmlPayload = Buffer.from('<html><body><script>alert(1)</script></body></html>');
    const res = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${token}`)
      .field('description', 'Testing malicious file upload rejection')
      .field('category', 'Other')
      .field('departmentId', 'railway')
      .attach('images', htmlPayload, { filename: 'x.html', contentType: 'image/png' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('7. Server refuses to start without JWT_SECRET', () => {
    const envCopy = { ...process.env, JWT_SECRET: '' };
    const result = spawnSync('node', ['server.js'], {
      cwd: serverRoot,
      env: envCopy,
      encoding: 'utf8',
      timeout: 5000
    });

    expect(result.status).not.toBe(0);
    expect(result.stderr + result.stdout).toMatch(/JWT_SECRET/i);
  });

  it('8. Concurrent complaint creation generates unique sequential complaint IDs', async () => {
    const { token } = await createUserAndLogin({
      name: 'Concurrent Citizen',
      email: 'concurrent@example.com',
      password: 'Password123!'
    });

    const requests = Array.from({ length: 10 }, (_, idx) =>
      request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${token}`)
        .send({
          description: `Concurrent complaint number ${idx + 1} for water pipeline leak`,
          category: 'Water Leakage',
          departmentId: 'water_supply',
          urgency: 'High',
          locationAddress: `Main Road ${idx + 1}`
        })
    );

    const responses = await Promise.all(requests);
    responses.forEach((res) => {
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    const ids = responses.map((res) => res.body.data.complaintId);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(10);
    const year = new Date().getFullYear();
    ids.forEach((id) => {
      expect(id).toMatch(new RegExp(`^JNS-${year}-\\d{6}$`));
    });
  });

  it('9. Authenticated uploads route blocks unauthenticated (401) and other citizens (403), allows owner/officer/admin', async () => {
    const { user: owner, token: ownerToken } = await createUserAndLogin({
      name: 'Media Owner',
      email: 'mediaowner@example.com',
      password: 'Password123!'
    });
    const { token: otherCitizenToken } = await createUserAndLogin({
      name: 'Other Citizen',
      email: 'othercitizen@example.com',
      password: 'Password123!'
    });
    const { token: waterOfficerToken } = await createUserAndLogin({
      name: 'Water Officer',
      email: 'water.media@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });
    const { token: elecOfficerToken } = await createUserAndLogin({
      name: 'Elec Officer',
      email: 'elec.media@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'electricity', code: 'ELE', name: 'Electricity Board (DISCOM)' }
    });

    const uploadsImagesDir = path.join(serverRoot, 'uploads', 'images');
    fs.mkdirSync(uploadsImagesDir, { recursive: true });
    const testFilename = `test-media-${Date.now()}.png`;
    const testFilePath = path.join(uploadsImagesDir, testFilename);
    // Minimal 1x1 PNG
    const pngBytes = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );
    fs.writeFileSync(testFilePath, pngBytes);

    try {
      const storedUrl = `/uploads/images/${testFilename}`;
      await Complaint.create({
        complaintId: 'JNS-2026-990001',
        citizenId: String(owner._id),
        citizenDetails: { name: owner.name, email: owner.email, phone: owner.phone },
        description: 'Water pipe burst with attached photo',
        category: 'Water Leakage',
        department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
        attachments: { images: [storedUrl], videos: [], audio: [] },
        status: 'Submitted'
      });

      const unauthRes = await request(app).get(storedUrl);
      expect(unauthRes.status).toBe(401);

      const otherRes = await request(app)
        .get(storedUrl)
        .set('Authorization', `Bearer ${otherCitizenToken}`);
      expect(otherRes.status).toBe(403);

      const wrongDeptRes = await request(app)
        .get(storedUrl)
        .set('Authorization', `Bearer ${elecOfficerToken}`);
      expect(wrongDeptRes.status).toBe(403);

      const ownerRes = await request(app)
        .get(storedUrl)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(ownerRes.status).toBe(200);
      expect(ownerRes.headers['x-content-type-options']).toBe('nosniff');
      expect(ownerRes.headers['content-security-policy']).toBe("default-src 'none'");
      expect(ownerRes.headers['content-disposition']).toBe('inline');

      const officerRes = await request(app)
        .get(storedUrl)
        .set('Authorization', `Bearer ${waterOfficerToken}`);
      expect(officerRes.status).toBe(200);
    } finally {
      if (fs.existsSync(testFilePath)) {
        fs.unlinkSync(testFilePath);
      }
    }
  });
});
