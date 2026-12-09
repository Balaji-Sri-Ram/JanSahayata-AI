import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_super_secret_jwt_key_at_least_32_characters_long_2026';
process.env.GEMINI_API_KEY = '';
process.env.OPENROUTER_API_KEY = '';
process.env.GMAIL_USER = '';
process.env.GMAIL_APP_PASSWORD = '';
process.env.TURNSTILE_ENABLED = 'false';

const { default: app } = await import('../app.js');
const { User } = await import('../models/User.js');
const { Complaint } = await import('../models/Complaint.js');
const { Counter } = await import('../models/Counter.js');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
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

describe('Complaint Lifecycle & RBAC Integration Suite', () => {
  it('completes full lifecycle: create -> officer status update -> resolve -> citizen verify', async () => {
    const { token: citizenToken } = await createUserAndLogin({
      name: 'Lifecycle Citizen',
      email: 'lifecycle.citizen@example.com',
      password: 'Password123!'
    });

    const { token: waterOfficerToken } = await createUserAndLogin({
      name: 'Water Field Officer',
      email: 'water.lifecycle@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    // 1. Citizen creates complaint
    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        description: 'Major water main burst flooding the street',
        category: 'Water Leakage',
        departmentId: 'water_supply',
        urgency: 'High',
        locationAddress: 'Sector 4 Main Road'
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.status).toBe('Submitted');

    const complaintId = createRes.body.data.complaintId;

    // 2. Officer accepts and updates status to In Progress
    const acceptRes = await request(app)
      .patch(`/api/staff/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${waterOfficerToken}`)
      .send({
        status: 'Accepted',
        message: 'Complaint accepted by Water Supply department'
      });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('Accepted');

    const statusRes = await request(app)
      .patch(`/api/staff/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${waterOfficerToken}`)
      .send({
        status: 'In Progress',
        message: 'Engineering crew dispatched to site'
      });

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('In Progress');

    // 3. Officer resolves complaint
    const resolveRes = await request(app)
      .post(`/api/staff/complaints/${complaintId}/resolve`)
      .set('Authorization', `Bearer ${waterOfficerToken}`)
      .send({
        resolutionDescription: 'Replaced damaged valve and restored water pressure'
      });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.status).toBe('Resolved');

    // 4. Citizen verifies resolution with 4-star rating
    const verifyRes = await request(app)
      .post(`/api/complaints/${complaintId}/verify-resolution`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        feedback: 'Leakage stopped completely',
        rating: 4
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('Closed');
    expect(verifyRes.body.data.verification.isVerified).toBe(true);
    expect(verifyRes.body.data.verification.rating).toBe(4);
  });

  it('allows citizen to dispute a resolved complaint', async () => {
    const { token: citizenToken } = await createUserAndLogin({
      name: 'Dispute Citizen',
      email: 'dispute.citizen@example.com',
      password: 'Password123!'
    });

    const { token: waterOfficerToken } = await createUserAndLogin({
      name: 'Water Officer Two',
      email: 'water.dispute@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        description: 'Contaminated drinking water supply in block B',
        category: 'Water Leakage',
        departmentId: 'water_supply',
        urgency: 'Critical',
        locationAddress: 'Block B'
      });

    expect(createRes.status).toBe(201);
    const complaintId = createRes.body.data.complaintId;

    const resolveRes = await request(app)
      .post(`/api/staff/complaints/${complaintId}/resolve`)
      .set('Authorization', `Bearer ${waterOfficerToken}`)
      .send({ resolutionDescription: 'Flushed pipeline' });
    expect(resolveRes.status).toBe(200);

    const disputeRes = await request(app)
      .post(`/api/complaints/${complaintId}/dispute`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ reason: 'Water is still murky and smells foul' });

    expect(disputeRes.status).toBe(200);
    expect(disputeRes.body.data.status).toBe('Disputed');
    expect(disputeRes.body.data.dispute.isDisputed).toBe(true);
  });

  it('enforces role and department isolation across staff and admin routes', async () => {
    const { token: citizenToken } = await createUserAndLogin({
      name: 'RBAC Citizen',
      email: 'rbac.citizen@example.com',
      password: 'Password123!'
    });

    const { token: waterOfficerToken } = await createUserAndLogin({
      name: 'Water Officer RBAC',
      email: 'water.rbac@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'water_supply', code: 'WTR', name: 'Water Supply & Sewerage Board' }
    });

    const { token: elecOfficerToken } = await createUserAndLogin({
      name: 'Electricity Officer RBAC',
      email: 'elec.rbac@example.com',
      password: 'Password123!',
      role: 'EMPLOYEE',
      department: { id: 'electricity', code: 'ELE', name: 'Electricity Board (DISCOM)' }
    });

    const { token: superAdminToken } = await createUserAndLogin({
      name: 'Super Admin RBAC',
      email: 'superadmin.rbac@example.com',
      password: 'Password123!',
      role: 'SUPER_ADMIN',
      department: { id: 'admin', code: 'ADM', name: 'Central Administration' }
    });

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        description: 'Water supply valve broken near junction',
        category: 'Water Leakage',
        departmentId: 'water_supply',
        urgency: 'Medium',
        locationAddress: 'Junction 9'
      });

    const complaintId = createRes.body.data.complaintId;

    // Unauthenticated blocked
    const unauthStaff = await request(app).get('/api/staff/complaints');
    expect(unauthStaff.status).toBe(401);

    // Citizen blocked from staff & admin routes
    const citizenStaff = await request(app)
      .get('/api/staff/complaints')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citizenStaff.status).toBe(403);

    const citizenAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citizenAdmin.status).toBe(403);

    // Cross-department officer blocked (403)
    const crossDeptGet = await request(app)
      .get(`/api/staff/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${elecOfficerToken}`);
    expect(crossDeptGet.status).toBe(403);

    const crossDeptPatch = await request(app)
      .patch(`/api/staff/complaints/${complaintId}/status`)
      .set('Authorization', `Bearer ${elecOfficerToken}`)
      .send({ status: 'Accepted', message: 'Trying cross-dept access' });
    expect(crossDeptPatch.status).toBe(403);

    // Matching department officer allowed
    const sameDeptGet = await request(app)
      .get(`/api/staff/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${waterOfficerToken}`);
    expect(sameDeptGet.status).toBe(200);

    // SUPER_ADMIN allowed across departments
    const adminGet = await request(app)
      .get(`/api/staff/complaints/${complaintId}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(adminGet.status).toBe(200);
  });

  it('supports nearby duplicate detection, citizen upvotes, and SLA-breach escalation', async () => {
    const { token: citizenOneToken } = await createUserAndLogin({
      name: 'Nearby Citizen One',
      email: 'nearby1@example.com',
      password: 'Password123!'
    });
    const { token: citizenTwoToken } = await createUserAndLogin({
      name: 'Nearby Citizen Two',
      email: 'nearby2@example.com',
      password: 'Password123!'
    });

    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send({
        description: 'Open pothole near Sector 12 main gate',
        category: 'Pothole / Road Damage',
        departmentId: 'roads_infra',
        urgency: 'High',
        locationAddress: 'Sector 12 Gate',
        latitude: 17.385,
        longitude: 78.4867
      });

    expect(createRes.status).toBe(201);
    const complaintId = createRes.body.data.complaintId;

    // Citizen One cannot see their own complaint in upvote list; sees it in ownDuplicate
    const ownNearbyRes = await request(app)
      .get('/api/complaints/nearby?lat=17.3855&lng=78.4869&category=Pothole%20%2F%20Road%20Damage&departmentId=roads_infra&problemStatement=Open%20pothole%20near%20Sector%2012%20main%20gate')
      .set('Authorization', `Bearer ${citizenOneToken}`);
    expect(ownNearbyRes.status).toBe(200);
    expect(ownNearbyRes.body.data).toHaveLength(0);
    expect(ownNearbyRes.body.ownDuplicate?.complaintId).toBe(complaintId);
    expect(ownNearbyRes.body.ownDuplicate?.status).toBe('Submitted');

    // Citizen One submitting the exact same complaint again is blocked with 409
    const dupSubmitRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send({
        description: 'Open pothole near Sector 12 main gate',
        category: 'Pothole / Road Damage',
        departmentId: 'roads_infra',
        urgency: 'High',
        locationAddress: 'Sector 12 Gate',
        latitude: 17.385,
        longitude: 78.4867
      });
    expect(dupSubmitRes.status).toBe(409);
    expect(dupSubmitRes.body.existingComplaint?.complaintId).toBe(complaintId);

    // Citizen Two sees Citizen One's matching complaint in upvote list (same problem + dept + category + location)
    const nearbyRes = await request(app)
      .get('/api/complaints/nearby?lat=17.3855&lng=78.4869&category=Pothole%20%2F%20Road%20Damage&departmentId=roads_infra&problemStatement=Open%20pothole%20near%20Sector%2012%20main%20gate')
      .set('Authorization', `Bearer ${citizenTwoToken}`);
    expect(nearbyRes.status).toBe(200);
    expect(nearbyRes.body.ownDuplicate).toBeNull();
    expect(nearbyRes.body.data.some((c) => c.complaintId === complaintId)).toBe(true);

    // Citizen Two can upvote once; duplicate upvote stays at 1
    const supportRes1 = await request(app)
      .post(`/api/complaints/${complaintId}/support`)
      .set('Authorization', `Bearer ${citizenTwoToken}`);
    expect(supportRes1.status).toBe(200);
    expect(supportRes1.body.data.supportCount).toBe(1);

    const supportRes2 = await request(app)
      .post(`/api/complaints/${complaintId}/support`)
      .set('Authorization', `Bearer ${citizenTwoToken}`);
    expect(supportRes2.status).toBe(200);
    expect(supportRes2.body.alreadySupported).toBe(true);
    expect(supportRes2.body.data.supportCount).toBe(1);

    // Escalation blocked before SLA breach
    const earlyEscalate = await request(app)
      .post(`/api/complaints/${complaintId}/escalate`)
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send({ reason: 'Need faster action' });
    expect(earlyEscalate.status).toBe(400);

    // Force SLA breach in DB and verify citizen escalation succeeds
    await Complaint.updateOne(
      { complaintId },
      { $set: { slaDueAt: new Date(Date.now() - 60 * 60 * 1000) } }
    );
    const lateEscalate = await request(app)
      .post(`/api/complaints/${complaintId}/escalate`)
      .set('Authorization', `Bearer ${citizenOneToken}`)
      .send({ reason: 'SLA deadline passed' });
    expect(lateEscalate.status).toBe(200);
    expect(lateEscalate.body.data.status).toBe('Escalated');
  });
});
