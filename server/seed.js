import mongoose from 'mongoose';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { User } from './models/User.js';
import { Complaint } from './models/Complaint.js';
import { AuditLog } from './models/AuditLog.js';
import { connectDB } from './config/db.js';

dotenv.config();

const resolveSeedPassword = (envVarName) => {
  const val = process.env[envVarName];
  if (val && val.trim().length > 0) {
    return { password: val.trim(), generated: false };
  }
  return { password: crypto.randomBytes(12).toString('base64url'), generated: true };
};

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to MongoDB database.');

    // Clear existing collections
    await Promise.all([
      User.deleteMany({}),
      Complaint.deleteMany({}),
      AuditLog.deleteMany({})
    ]);
    console.log('[Seed] Cleared existing User, Complaint, and AuditLog data.');

    // 1. Seed Super Admin
    const { password: adminPassword, generated: adminPwGenerated } = resolveSeedPassword('SUPER_ADMIN_PASSWORD');
    const adminPasswordHash = await User.hashPassword(adminPassword);
    const superAdmin = await User.create({
      name: 'Demo Super Admin',
      email: process.env.SUPER_ADMIN_EMAIL || 'admin@jansahayata.gov.in',
      phone: '+91 90000 00001',
      passwordHash: adminPasswordHash,
      role: 'SUPER_ADMIN',
      department: {
        id: 'governance',
        code: 'GOV',
        name: 'Ministry of Public Grievance & Administrative Reforms'
      },
      employeeId: 'DIR-ADM-0001',
      designation: 'Principal Secretary / Chief Administrative Director',
      status: 'Active'
    });
    console.log(`[Seed] Created Super Admin: ${superAdmin.email}`);

    // 2. Seed Government Employees
    const { password: officerPassword, generated: officerPwGenerated } = resolveSeedPassword('SEED_OFFICER_PASSWORD');
    const officerPasswordHash = await User.hashPassword(officerPassword);
    const employees = await User.create([
      {
        name: 'Demo Railway Officer',
        email: 'officer.railway@jansahayata.gov.in',
        phone: '+91 90000 00002',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'railway',
          code: 'RLY',
          name: 'Railway Department'
        },
        employeeId: 'RLY-EMP-1001',
        designation: 'Station Superintendent / Zonal Grievance Officer',
        status: 'Active'
      },
      {
        name: 'Demo Water Officer',
        email: 'officer.water@jansahayata.gov.in',
        phone: '+91 90000 00003',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'water_supply',
          code: 'WTR',
          name: 'Water Supply & Sewerage Board'
        },
        employeeId: 'WTR-EMP-2001',
        designation: 'Assistant Executive Engineer (Water Works)',
        status: 'Active'
      },
      {
        name: 'Demo Municipal Officer',
        email: 'officer.muni@jansahayata.gov.in',
        phone: '+91 90000 00004',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'municipality',
          code: 'MUN',
          name: 'Municipal Corporation'
        },
        employeeId: 'MUN-EMP-3001',
        designation: 'Chief Sanitary Inspector (Zone 4)',
        status: 'Active'
      },
      {
        name: 'Demo Roads Officer',
        email: 'officer.roads@jansahayata.gov.in',
        phone: '+91 90000 00005',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'roads_infra',
          code: 'RDS',
          name: 'Roads & Infrastructure (PWD)'
        },
        employeeId: 'RDS-EMP-4001',
        designation: 'Assistant Engineer (Civil Infrastructure)',
        status: 'Active'
      },
      {
        name: 'Demo Electricity Officer',
        email: 'officer.electricity@jansahayata.gov.in',
        phone: '+91 90000 00006',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'electricity',
          code: 'ELE',
          name: 'Electricity Board (DISCOM)'
        },
        employeeId: 'ELE-EMP-5001',
        designation: 'Assistant Divisional Engineer (Power & Distribution)',
        status: 'Active'
      },
      {
        name: 'Demo Health Officer',
        email: 'officer.health@jansahayata.gov.in',
        phone: '+91 90000 00007',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'health_sanitation',
          code: 'HLT',
          name: 'Public Health & Sanitation'
        },
        employeeId: 'HLT-EMP-6001',
        designation: 'Chief Medical & Health Officer',
        status: 'Active'
      },
      {
        name: 'Demo Education Officer',
        email: 'officer.education@jansahayata.gov.in',
        phone: '+91 90000 00008',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'education',
          code: 'EDU',
          name: 'Department of Education'
        },
        employeeId: 'EDU-EMP-7001',
        designation: 'District Education Officer',
        status: 'Active'
      },
      {
        name: 'Demo Transport Officer',
        email: 'officer.transport@jansahayata.gov.in',
        phone: '+91 90000 00009',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        mustResetPassword: true,
        department: {
          id: 'public_transport',
          code: 'TRN',
          name: 'State Public Transport (RTC / Metro)'
        },
        employeeId: 'TRN-EMP-8001',
        designation: 'Regional Transport Manager',
        status: 'Active'
      }
    ]);
    console.log(`[Seed] Created ${employees.length} Department Officers.`);

    // 3. Seed Audit Logs
    await AuditLog.create([
      {
        action: 'SYSTEM_INITIALIZED',
        performedBy: { userId: superAdmin._id, name: superAdmin.name, email: superAdmin.email, role: 'SUPER_ADMIN' },
        targetType: 'System',
        targetId: 'JanSahayata-Core',
        details: 'JanSahayata Enterprise Grievance Redressal Platform Initialized with Multi-Department routing.',
        ipAddress: '127.0.0.1',
        createdAt: new Date(Date.now() - 72 * 3600 * 1000)
      },
      {
        action: 'EMPLOYEE_CREATED',
        performedBy: { userId: superAdmin._id, name: superAdmin.name, email: superAdmin.email, role: 'SUPER_ADMIN' },
        targetType: 'User',
        targetId: String(employees[0]._id),
        details: `Super Admin created officer ${employees[0].name} (RLY-EMP-1001) in Railway Department.`,
        ipAddress: '127.0.0.1',
        createdAt: new Date(Date.now() - 60 * 3600 * 1000)
      }
    ]);
    console.log('[Seed] Created Initial Audit Logs.');

    console.log('\n========================================');
    console.log('✅ JanSahayata Seed Completed Successfully');
    console.log('========================================');
    console.log('Credentials Summary:');
    console.log('1. SUPER ADMIN:');
    console.log(`   Email: ${superAdmin.email}`);
    console.log(`   Password: ${adminPwGenerated ? adminPassword : '(from SUPER_ADMIN_PASSWORD env)'}`);
    console.log('2. GOVERNMENT EMPLOYEES (mustResetPassword=true):');
    console.log(`   Password: ${officerPwGenerated ? officerPassword : '(from SEED_OFFICER_PASSWORD env)'}`);
    console.log('   Railway Officer: officer.railway@jansahayata.gov.in');
    console.log('   Water Board Officer: officer.water@jansahayata.gov.in');
    console.log('   Municipal Officer: officer.muni@jansahayata.gov.in');
    console.log('   Roads (PWD) Officer: officer.roads@jansahayata.gov.in');
    console.log('   Electricity Officer: officer.electricity@jansahayata.gov.in');
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error);
    process.exit(1);
  }
};

seedDatabase();
