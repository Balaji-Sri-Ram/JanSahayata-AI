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
process.env.TURNSTILE_ENABLED = 'false';

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { AuditLog } = await import('../models/AuditLog.js');
const { generateToken } = await import('../services/authService.js');
const { Complaint } = await import('../models/Complaint.js');
const { Counter } = await import('../models/Counter.js');
const { generateHotp } = await import('../utils/totp.js');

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

    // Public track route returns complaint details without citizen PII and strips PII from progress messages
    const trackRes = await request(app).get(`/api/complaints/track/${complaintB.complaintId}`);
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.complaintId).toBe(complaintB.complaintId);
    expect(trackRes.body.data.status).toBe('Resolved');
    expect(trackRes.body.data.department?.id).toBe('electricity');
    expect(trackRes.body.data.citizenDetails).toBeUndefined();
    expect(trackRes.body.data.description).toBeDefined();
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

  it('9. Internal notes are never returned to citizens or public track, and write an audit log', async () => {
    const createWithToken = async ({ name, email, role = 'CITIZEN', department }) => {
      const passwordHash = await User.hashPassword('Password123!');
      const user = await User.create({
        name,
        email,
        phone: '+91 98765 43210',
        passwordHash,
        role,
        department: department || { id: '', code: '', name: '' },
        status: 'Active'
      });
      return { user, token: generateToken(user) };
    };

    const { user: citizen, token: citizenToken } = await createWithToken({
      name: 'Citizen Internal Test',
      email: 'citizen-internal@example.com'
    });
    const { token: officerToken } = await createWithToken({
      name: 'Water Officer',
      email: 'water-internal@example.com',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const complaint = await Complaint.create({
      complaintId: 'JNS-2026-880001',
      citizenId: citizen._id.toString(),
      citizenDetails: { name: citizen.name, email: citizen.email, phone: citizen.phone },
      description: 'Main valve leaking near block B',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      status: 'In Progress',
      progressUpdates: [
        { status: 'Submitted', message: 'Public submission note', visibility: 'public' }
      ]
    });

    const internalRes = await request(app)
      .post(`/api/staff/complaints/${complaint.complaintId}/progress`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ message: 'SECRET INTERNAL SUPERVISOR REMARK', visibility: 'internal' });

    expect(internalRes.status).toBe(200);
    expect(internalRes.body.data.status).toBe('In Progress');

    const audit = await AuditLog.findOne({
      action: 'INTERNAL_NOTE_ADDED',
      targetId: complaint.complaintId
    });
    expect(audit).toBeTruthy();

    const staffGet = await request(app)
      .get(`/api/staff/complaints/${complaint.complaintId}`)
      .set('Authorization', `Bearer ${officerToken}`);
    expect(staffGet.status).toBe(200);
    expect(staffGet.body.data.progressUpdates.some((u) => u.message.includes('SECRET INTERNAL'))).toBe(true);

    const citizenGet = await request(app)
      .get(`/api/complaints/${complaint.complaintId}`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citizenGet.status).toBe(200);
    expect(citizenGet.body.data.progressUpdates.some((u) => u.message.includes('SECRET INTERNAL'))).toBe(false);

    const citizenList = await request(app)
      .get(`/api/complaints/citizen/${citizen._id}`)
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citizenList.status).toBe(200);
    expect(citizenList.body.data[0].progressUpdates.some((u) => u.message.includes('SECRET INTERNAL'))).toBe(false);

    const publicTrack = await request(app).get(`/api/complaints/track/${complaint.complaintId}`);
    expect(publicTrack.status).toBe(200);
    expect(publicTrack.body.data.progressUpdates.some((u) => u.message.includes('SECRET INTERNAL'))).toBe(false);
  });

  it('10. Related complaints enforces department isolation and returns nearby same-category cases', async () => {
    const createWithToken = async ({ name, email, role = 'EMPLOYEE', department }) => {
      const passwordHash = await User.hashPassword('Password123!');
      const user = await User.create({
        name,
        email,
        phone: '+91 98765 43210',
        passwordHash,
        role,
        department,
        status: 'Active'
      });
      return { user, token: generateToken(user) };
    };

    const { token: waterOfficerToken } = await createWithToken({
      name: 'Water Officer',
      email: 'water-rel@example.com',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });
    const { token: elecOfficerToken } = await createWithToken({
      name: 'Elec Officer',
      email: 'elec-rel@example.com',
      department: { id: 'electricity', code: 'ELC', name: 'Electricity Board' }
    });

    const base = await Complaint.create({
      complaintId: 'JNS-2026-880010',
      description: 'Pipe burst near gate 1',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      location: { address: 'Gate 1', latitude: 28.6139, longitude: 77.2090 }
    });

    await Complaint.create({
      complaintId: 'JNS-2026-880011',
      description: 'Another pipe leak 100m away',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      location: { address: 'Gate 2', latitude: 28.6145, longitude: 77.2095 }
    });

    await Complaint.create({
      complaintId: 'JNS-2026-880012',
      description: 'Far away pipe leak (>500m)',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      location: { address: 'Far Sector', latitude: 28.6500, longitude: 77.2500 }
    });

    const forbiddenRes = await request(app)
      .get(`/api/staff/complaints/${base.complaintId}/related`)
      .set('Authorization', `Bearer ${elecOfficerToken}`);
    expect([403, 404]).toContain(forbiddenRes.status);

    const okRes = await request(app)
      .get(`/api/staff/complaints/${base.complaintId}/related`)
      .set('Authorization', `Bearer ${waterOfficerToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data).toHaveLength(1);
    expect(okRes.body.data[0].complaintId).toBe('JNS-2026-880011');
    expect(typeof okRes.body.data[0].distanceMeters).toBe('number');
  });

  it('11. Translate endpoint caches translated text and enforces department isolation', async () => {
    const createWithToken = async ({ name, email, role = 'EMPLOYEE', department }) => {
      const passwordHash = await User.hashPassword('Password123!');
      const user = await User.create({
        name,
        email,
        phone: '+91 98765 43210',
        passwordHash,
        role,
        department,
        status: 'Active'
      });
      return { user, token: generateToken(user) };
    };

    const { token: waterOfficerToken } = await createWithToken({
      name: 'Water Officer',
      email: 'water-tr@example.com',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });
    const { token: elecOfficerToken } = await createWithToken({
      name: 'Elec Officer',
      email: 'elec-tr@example.com',
      department: { id: 'electricity', code: 'ELC', name: 'Electricity Board' }
    });

    const c = await Complaint.create({
      complaintId: 'JNS-2026-880020',
      description: 'पानी की पाइप लाइन टूट गई है',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const forbidden = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/translate`)
      .set('Authorization', `Bearer ${elecOfficerToken}`);
    expect(forbidden.status).toBe(403);

    const first = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/translate`)
      .set('Authorization', `Bearer ${waterOfficerToken}`);
    expect(first.status).toBe(200);
    expect(first.body.data.translatedText).toBeTruthy();

    const second = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/translate`)
      .set('Authorization', `Bearer ${waterOfficerToken}`);
    expect(second.status).toBe(200);
    expect(second.body.data.cached).toBe(true);
  });

  it('12. Version endpoint returns metadata and enforces department isolation', async () => {
    const createWithToken = async ({ name, email, department }) => {
      const passwordHash = await User.hashPassword('Password123!');
      const user = await User.create({
        name,
        email,
        phone: '+91 98765 43210',
        passwordHash,
        role: 'EMPLOYEE',
        department,
        status: 'Active'
      });
      return { user, token: generateToken(user) };
    };

    const { token: waterOfficerToken } = await createWithToken({
      name: 'Water Officer',
      email: 'water-ver@example.com',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });
    const { token: elecOfficerToken } = await createWithToken({
      name: 'Elec Officer',
      email: 'elec-ver@example.com',
      department: { id: 'electricity', code: 'ELC', name: 'Electricity Board' }
    });

    const c = await Complaint.create({
      complaintId: 'JNS-2026-880030',
      description: 'Water pressure low in sector 5',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      status: 'Accepted'
    });

    const forbidden = await request(app)
      .get(`/api/staff/complaints/${c.complaintId}/version`)
      .set('Authorization', `Bearer ${elecOfficerToken}`);
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .get(`/api/staff/complaints/${c.complaintId}/version`)
      .set('Authorization', `Bearer ${waterOfficerToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.complaintId).toBe('JNS-2026-880030');
    expect(ok.body.data.status).toBe('Accepted');
    expect(ok.body.data.updatedAt).toBeTruthy();
    expect(typeof ok.body.data.updateCount).toBe('number');
  });

  it('13. Stale expectedUpdatedAt returns 409 Conflict with current complaint', async () => {
    const createWithToken = async ({ name, email, department }) => {
      const passwordHash = await User.hashPassword('Password123!');
      const user = await User.create({
        name,
        email,
        phone: '+91 98765 43210',
        passwordHash,
        role: 'EMPLOYEE',
        department,
        status: 'Active'
      });
      return { user, token: generateToken(user) };
    };

    const { token: officerToken } = await createWithToken({
      name: 'Water Officer',
      email: 'water-409@example.com',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const c = await Complaint.create({
      complaintId: 'JNS-2026-880040',
      description: 'Valve broken near park',
      category: 'Water Leakage',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
      status: 'Submitted'
    });

    const staleTime = new Date(Date.now() - 60000).toISOString();

    const status409 = await request(app)
      .patch(`/api/staff/complaints/${c.complaintId}/status`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ status: 'Accepted', expectedUpdatedAt: staleTime });
    expect(status409.status).toBe(409);
    expect(status409.body.data.complaintId).toBe('JNS-2026-880040');

    const progress409 = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/progress`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ message: 'Should reject stale update', expectedUpdatedAt: staleTime });
    expect(progress409.status).toBe(409);

    const resolve409 = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/resolve`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ resolutionDescription: 'Fixed', expectedUpdatedAt: staleTime });
    expect(resolve409.status).toBe(409);

    const escalate409 = await request(app)
      .post(`/api/staff/complaints/${c.complaintId}/escalate`)
      .set('Authorization', `Bearer ${officerToken}`)
      .send({ escalationReason: 'Urgent', expectedUpdatedAt: staleTime });
    expect(escalate409.status).toBe(409);
  });

  it('14. Mandatory TOTP 2FA protects SUPER_ADMIN logins (not officers) and supports 6h trusted session', async () => {
    const prevEnforce = process.env.ENFORCE_STAFF_2FA;
    process.env.ENFORCE_STAFF_2FA = 'true';

    try {
      const officerHash = await User.hashPassword('OfficerPass@2026!');
      const officer = await User.create({
        name: 'No-2FA Officer',
        email: 'no2fa.officer@jansahayata.gov.in',
        passwordHash: officerHash,
        role: 'EMPLOYEE',
        employeeId: 'WTR-NO2FA-01',
        department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' },
        status: 'Active'
      });

      // Officers log in directly without 2FA
      const officerLogin = await request(app)
        .post('/api/auth/staff-login')
        .send({ email: officer.email, password: 'OfficerPass@2026!' });
      expect(officerLogin.status).toBe(200);
      expect(officerLogin.body.token).toBeTruthy();
      expect(officerLogin.body.requiresTwoFactorSetup).toBeUndefined();

      const adminHash = await User.hashPassword('AdminPass@2026!');
      const admin = await User.create({
        name: '2FA Super Admin',
        email: 'twofa.admin@jansahayata.gov.in',
        passwordHash: adminHash,
        role: 'SUPER_ADMIN',
        status: 'Active'
      });

      // Step 1: Super Admin login prompts for mandatory 2FA setup (no full token issued)
      const loginRes = await request(app)
        .post('/api/auth/staff-login')
        .send({ email: admin.email, password: 'AdminPass@2026!' });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.requiresTwoFactorSetup).toBe(true);
      expect(loginRes.body.token).toBeUndefined();
      expect(loginRes.body.twoFactorToken).toBeTruthy();
      expect(loginRes.body.setup?.secret).toBeTruthy();
      expect(loginRes.body.setup?.otpauthUrl).toContain('otpauth://totp/');

      // Scoped 2FA token must NOT work on protected API routes
      const bypassRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.twoFactorToken}`);
      expect(bypassRes.status).toBe(401);

      // Step 2: Invalid TOTP code is rejected
      const badSetupRes = await request(app)
        .post('/api/auth/staff-2fa/setup-verify')
        .send({ twoFactorToken: loginRes.body.twoFactorToken, code: '000000' });
      expect(badSetupRes.status).toBe(401);

      // Step 3: Valid TOTP code completes enrollment and returns session token + 6h trust token
      const stepCounter = Math.floor(Date.now() / 1000 / 30);
      const validTotp = generateHotp(loginRes.body.setup.secret, stepCounter, 6);

      const setupOkRes = await request(app)
        .post('/api/auth/staff-2fa/setup-verify')
        .send({ twoFactorToken: loginRes.body.twoFactorToken, code: validTotp });

      expect(setupOkRes.status).toBe(200);
      expect(setupOkRes.body.token).toBeTruthy();
      expect(setupOkRes.body.twoFactorTrustToken).toBeTruthy();
      expect(setupOkRes.body.user.twoFactorEnabled).toBe(true);
      expect(setupOkRes.body.user.twoFactorSecret).toBeUndefined();

      // Step 4: Logout, then re-login WITH 6-hour trust token -> skips 2FA prompt
      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${setupOkRes.body.token}`);

      const trustedReloginRes = await request(app)
        .post('/api/auth/staff-login')
        .send({
          email: admin.email,
          password: 'AdminPass@2026!',
          twoFactorTrustTokens: [setupOkRes.body.twoFactorTrustToken]
        });
      expect(trustedReloginRes.status).toBe(200);
      expect(trustedReloginRes.body.token).toBeTruthy();
      expect(trustedReloginRes.body.requiresTwoFactor).toBeUndefined();

      // Step 5: Login WITHOUT trust token requires 2FA verify
      const secondLoginRes = await request(app)
        .post('/api/auth/staff-login')
        .send({ email: admin.email, password: 'AdminPass@2026!' });

      expect(secondLoginRes.status).toBe(200);
      expect(secondLoginRes.body.requiresTwoFactor).toBe(true);
      expect(secondLoginRes.body.twoFactorToken).toBeTruthy();

      // Step 6: Verify using valid 6-digit TOTP code
      const verifyTotp = generateHotp(loginRes.body.setup.secret, Math.floor(Date.now() / 1000 / 30), 6);
      const totpVerifyRes = await request(app)
        .post('/api/auth/staff-2fa/verify')
        .send({ twoFactorToken: secondLoginRes.body.twoFactorToken, code: verifyTotp });

      expect(totpVerifyRes.status).toBe(200);
      expect(totpVerifyRes.body.token).toBeTruthy();
      expect(totpVerifyRes.body.twoFactorTrustToken).toBeTruthy();

      // Step 7: Super Admin can reset 2FA
      const resetRes = await request(app)
        .post(`/api/admin/employees/${admin._id}/reset-2fa`)
        .set('Authorization', `Bearer ${totpVerifyRes.body.token}`);
      expect(resetRes.status).toBe(200);

      const postResetLogin = await request(app)
        .post('/api/auth/staff-login')
        .send({ email: admin.email, password: 'AdminPass@2026!' });
      expect(postResetLogin.status).toBe(200);
      expect(postResetLogin.body.requiresTwoFactorSetup).toBe(true);
    } finally {
      process.env.ENFORCE_STAFF_2FA = prevEnforce;
    }
  });

  it('15. /health and /api/health report MongoDB, AI/Whisper, SMTP, and request-id observability', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['x-request-id']).toBeTruthy();
    expect(['healthy', 'degraded']).toContain(healthRes.body.status);
    expect(healthRes.body.checks?.mongodb?.status).toBe('up');
    expect(healthRes.body.checks?.aiService).toBeDefined();
    expect(healthRes.body.checks?.aiService?.whisper).toBeDefined();
    expect(healthRes.body.checks?.smtp).toBeDefined();
    expect(healthRes.body.observability?.structuredLogging).toBe(true);

    const apiHealthRes = await request(app).get('/api/health');
    expect(apiHealthRes.status).toBe(200);
    expect(apiHealthRes.body.checks?.mongodb?.status).toBe('up');
  });
});
