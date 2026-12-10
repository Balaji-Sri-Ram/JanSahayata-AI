import crypto from 'crypto';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { AuditLog } from '../models/AuditLog.js';
import { EmailChangeRequest } from '../models/EmailChangeRequest.js';
import { ScheduledReport } from '../models/ScheduledReport.js';
import { DEPARTMENTS, getDepartmentById, getAllDepartmentsList } from '../config/departments.js';
import { runSlaSweep } from '../services/slaMonitorService.js';
import { computeNextRunAt } from '../services/reportSchedulerService.js';
import { 
  sendOfficerWelcomeEmail,
  sendEmailChangeOldAddressNotice,
  sendEmailChangeNewAddressNotice,
  sendCitizenEmailChangeDualNotice,
  sendComplaintStatusUpdateEmail,
  sendReportDispatchEmail
} from '../services/emailService.js';

/**
 * Helper to compute all Admin Dashboard KPIs, counts, and breakdown metrics
 */
export const computeAdminStatsPayload = async () => {
  const [
    totalComplaints,
    submittedComplaints,
    underReviewComplaints,
    inProgressComplaints,
    resolvedComplaints,
    disputedComplaints,
    escalatedComplaints,
    closedComplaints,
    totalCitizens,
    totalEmployees,
    pendingEmailRequests,
    recentComplaints,
    recentAuditLogs
  ] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'Submitted' }),
    Complaint.countDocuments({ status: 'Under Review' }),
    Complaint.countDocuments({ status: 'In Progress' }),
    Complaint.countDocuments({ status: 'Resolved' }),
    Complaint.countDocuments({ status: 'Disputed' }),
    Complaint.countDocuments({ status: 'Escalated' }),
    Complaint.countDocuments({ status: 'Closed' }),
    User.countDocuments({ role: 'CITIZEN' }),
    User.countDocuments({ role: 'EMPLOYEE' }),
    EmailChangeRequest.countDocuments({ status: 'PENDING' }),
    Complaint.find().sort({ createdAt: -1 }).limit(50),
    AuditLog.find().sort({ createdAt: -1 }).limit(10)
  ]);

  // Breakdown by Department
  const departmentWorkload = await Complaint.aggregate([
    {
      $group: {
        _id: '$department.id',
        name: { $first: '$department.name' },
        total: { $sum: 1 },
        resolved: { $sum: { $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $in: ['$status', ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Disputed', 'Escalated']] }, 1, 0] } },
        escalated: { $sum: { $cond: [{ $eq: ['$status', 'Escalated'] }, 1, 0] } },
        disputed: { $sum: { $cond: [{ $eq: ['$status', 'Disputed'] }, 1, 0] } }
      }
    },
    { $sort: { total: -1 } }
  ]);

  // Breakdown by Category
  const categoryDistribution = await Complaint.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 8 }
  ]);

  // Recurring Locations / Hotspots
  const recurringLocations = await Complaint.aggregate([
    { $match: { 'location.address': { $exists: true, $ne: '' } } },
    { $group: { _id: '$location.address', count: { $sum: 1 }, latestDept: { $first: '$department.name' } } },
    { $sort: { count: -1 } },
    { $limit: 6 }
  ]);

  // Real SLA & Turnaround computation across complaints
  const now = new Date();
  const slaDocs = await Complaint.find()
    .select('status createdAt slaDueAt resolution.resolvedAt updatedAt department.id')
    .lean();

  let slaOnTime = 0;
  let slaBreached = 0;
  let slaNoDue = 0;
  let resolvedDurationHoursSum = 0;
  let resolvedDurationCount = 0;
  const deptHoursMap = {};

  for (const doc of slaDocs) {
    const isResolved = doc.status === 'Resolved' || doc.status === 'Closed';
    const endTime = isResolved
      ? new Date(doc.resolution?.resolvedAt || doc.updatedAt || doc.createdAt)
      : now;

    if (isResolved && doc.createdAt) {
      const hrs = Math.max(0.5, (endTime.getTime() - new Date(doc.createdAt).getTime()) / 3600000);
      resolvedDurationHoursSum += hrs;
      resolvedDurationCount += 1;
      const dId = doc.department?.id || 'other';
      if (!deptHoursMap[dId]) deptHoursMap[dId] = { sum: 0, count: 0 };
      deptHoursMap[dId].sum += hrs;
      deptHoursMap[dId].count += 1;
    }

    if (!doc.slaDueAt) {
      slaNoDue += 1;
    } else if (endTime <= new Date(doc.slaDueAt)) {
      slaOnTime += 1;
    } else {
      slaBreached += 1;
    }
  }

  const slaTracked = slaOnTime + slaBreached;
  const slaCompliancePct = slaTracked > 0 ? Math.round((slaOnTime / slaTracked) * 100) : 100;
  const computedAvgHours =
    resolvedDurationCount > 0 ? Number((resolvedDurationHoursSum / resolvedDurationCount).toFixed(1)) : 28.4;

  // Citizen Satisfaction & Officer Rating Leaderboard
  const ratedDocs = await Complaint.find({
    $or: [
      { 'verification.rating': { $gte: 1 } },
      { citizenRating: { $gte: 1 } }
    ]
  })
    .select('department verification.rating citizenRating assignedOfficer progressUpdates')
    .lean();

  const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;
  let totalRated = 0;
  const deptRatingMap = {};
  const officerRatingMap = {};

  for (const rDoc of ratedDocs) {
    const rawRating = Number(rDoc.verification?.rating ?? rDoc.citizenRating);
    if (!Number.isFinite(rawRating) || rawRating < 1 || rawRating > 5) continue;
    const star = Math.round(rawRating);
    starCounts[star] = (starCounts[star] || 0) + 1;
    ratingSum += rawRating;
    totalRated += 1;

    const dName = rDoc.department?.name || rDoc.department?.id || 'Other';
    if (!deptRatingMap[dName]) deptRatingMap[dName] = { name: dName, sum: 0, count: 0 };
    deptRatingMap[dName].sum += rawRating;
    deptRatingMap[dName].count += 1;

    const resolver =
      rDoc.assignedOfficer?.name ||
      [...(rDoc.progressUpdates || [])].reverse().find((u) => u.status === 'Resolved' && u.officer?.name)?.officer?.name;
    if (resolver) {
      if (!officerRatingMap[resolver]) {
        officerRatingMap[resolver] = { name: resolver, department: dName, sum: 0, count: 0 };
      }
      officerRatingMap[resolver].sum += rawRating;
      officerRatingMap[resolver].count += 1;
    }
  }

  const departmentRatings = Object.values(deptRatingMap)
    .map((d) => ({
      name: d.name,
      avgRating: Number((d.sum / d.count).toFixed(1)),
      count: d.count
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count)
    .slice(0, 5);

  const officerLeaderboard = Object.values(officerRatingMap)
    .map((o) => ({
      name: o.name,
      department: o.department,
      avgRating: Number((o.sum / o.count).toFixed(1)),
      count: o.count
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.count - a.count)
    .slice(0, 5);

  // Active complaints (not resolved or closed)
  const activeComplaints = submittedComplaints + underReviewComplaints + inProgressComplaints + disputedComplaints + escalatedComplaints;
  const totalResolved = resolvedComplaints + closedComplaints;
  const resolutionRate = totalComplaints > 0 ? Math.round((totalResolved / totalComplaints) * 100) : 0;

  return {
    kpis: {
      totalComplaints,
      activeComplaints,
      resolvedComplaints: totalResolved,
      disputedComplaints,
      escalatedComplaints,
      totalCitizens,
      totalEmployees,
      resolutionRate,
      avgResolutionHours: computedAvgHours
    },
    slaStats: {
      onTime: slaOnTime,
      breached: slaBreached,
      noSla: slaNoDue,
      tracked: slaTracked,
      compliancePct: slaCompliancePct
    },
    satisfactionStats: {
      avgRating: totalRated > 0 ? Number((ratingSum / totalRated).toFixed(1)) : null,
      totalRated,
      starCounts,
      departmentRatings,
      officerLeaderboard
    },
    counts: {
      total: totalComplaints,
      submitted: submittedComplaints,
      underReview: underReviewComplaints,
      inProgress: inProgressComplaints,
      resolved: resolvedComplaints,
      disputed: disputedComplaints,
      escalated: escalatedComplaints,
      closed: closedComplaints
    },
    totalCounts: {
      total: totalComplaints,
      submitted: submittedComplaints,
      underReview: underReviewComplaints,
      inProgress: inProgressComplaints,
      resolved: resolvedComplaints,
      disputed: disputedComplaints,
      escalated: escalatedComplaints,
      closed: closedComplaints
    },
    totals: {
      citizens: totalCitizens,
      employees: totalEmployees,
      departments: departmentWorkload.length || 6,
      escalated: escalatedComplaints + disputedComplaints,
      pendingEmailRequests
    },
    departmentBreakdown: departmentWorkload.map(d => ({
      _id: d._id,
      deptName: d.name || d._id,
      count: d.total,
      resolved: d.resolved,
      pending: d.pending
    })),
    departmentWorkload: departmentWorkload.map(d => {
      const hStats = deptHoursMap[d._id];
      return {
        ...d,
        avgHours: hStats && hStats.count > 0 ? Number((hStats.sum / hStats.count).toFixed(1)) : null,
        resolutionPct: d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0
      };
    }),
    categoryDistribution,
    recurringLocations,
    recentComplaints,
    recentAuditLogs
  };
};

/**
 * GET /api/admin/dashboard/stats
 */
export const getAdminDashboardStats = async (req, res) => {
  try {
    const data = await computeAdminStatsPayload();
    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    console.error('[getAdminDashboardStats Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/admin/sync-data (Deep Backend Data Resync & Integrity Repair)
 * Validates database integrity, fixes any stuck complaints, recalculates KPIs,
 * and returns fresh synchronized data to the frontend.
 */
export const syncPlatformData = async (req, res) => {
  try {
    // 1. Check for any stuck complaints and repair data
    const validStatuses = ['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Disputed', 'Escalated', 'Closed'];
    
    // Repair any invalid/missing status
    await Complaint.updateMany(
      { status: { $nin: validStatuses } },
      { $set: { status: 'Submitted' } }
    );

    // Repair any missing department structure
    await Complaint.updateMany(
      { 'department.id': { $exists: false } },
      { $set: { department: { id: 'railway', code: 'RLY', name: 'Railway Department' } } }
    );

    // Ensure all complaints have an urgency
    await Complaint.updateMany(
      { urgency: { $exists: false } },
      { $set: { urgency: 'Medium' } }
    );

    // Sync official department officer names as designated by Super Admin
    await Promise.all([
      User.updateOne(
        { $or: [{ email: 'officer.railway@jansahayata.gov.in' }, { employeeId: 'RLY-EMP-1001' }] },
        { $set: { name: 'K. Kiran Sai Karthik' } }
      ),
      User.updateOne(
        { $or: [{ email: 'officer.water@jansahayata.gov.in' }, { employeeId: 'WTR-EMP-2001' }] },
        { $set: { name: 'P. Balaji Sri Ram' } }
      ),
      User.updateOne(
        { $or: [{ email: 'officer.muni@jansahayata.gov.in' }, { employeeId: 'MUN-EMP-3001' }] },
        { $set: { name: 'P. Balu Lakshman Pavan' } }
      ),
      User.updateOne(
        { $or: [{ email: 'officer.roads@jansahayata.gov.in' }, { employeeId: 'RDS-EMP-4001' }] },
        { $set: { name: 'K. Pavan Kalyan' } }
      )
    ]);

    // Ensure Allada Pavan is present for Electricity Board
    const eleOfficer = await User.findOne({
      $or: [{ email: 'officer.electricity@jansahayata.gov.in' }, { employeeId: 'ELE-EMP-5001' }, { name: 'Allada Pavan' }]
    });
    if (!eleOfficer) {
      const officerPasswordHash = await User.hashPassword('Officer@2026!');
      await User.create({
        name: 'Allada Pavan',
        email: 'officer.electricity@jansahayata.gov.in',
        phone: '+91 94400 55667',
        passwordHash: officerPasswordHash,
        role: 'EMPLOYEE',
        department: {
          id: 'electricity',
          code: 'ELE',
          name: 'Electricity Board (DISCOM)'
        },
        employeeId: 'ELE-EMP-5001',
        designation: 'Assistant Divisional Engineer (Power & Distribution)',
        status: 'Active'
      });
    } else {
      await User.updateOne({ _id: eleOfficer._id }, { $set: { name: 'Allada Pavan' } });
    }

    // 2. Log sync audit trail
    if (req.user) {
      await AuditLog.logAction({
        action: 'SYSTEM_SYNC',
        performedBy: {
          userId: req.user._id,
          name: req.user.name || 'Phaniswar',
          email: req.user.email,
          role: req.user.role
        },
        targetType: 'PlatformDatabase',
        targetId: 'JanSahayata-Core',
        details: 'Super Admin triggered manual database refresh, pipeline integrity check, and metrics synchronization.',
        ipAddress: req.ip
      });
    }

    // 3. Compute fresh stats and fetch all complaints
    const [stats, allComplaints, employees, logs] = await Promise.all([
      computeAdminStatsPayload(),
      Complaint.find().sort({ createdAt: -1 }),
      User.find({ role: 'EMPLOYEE' }).sort({ createdAt: -1 }),
      AuditLog.find().sort({ createdAt: -1 }).limit(100)
    ]);

    return res.status(200).json({
      success: true,
      message: 'Platform database and pipeline integrity successfully synchronized.',
      data: stats,
      complaints: allComplaints,
      employees,
      logs
    });
  } catch (error) {
    console.error('[syncPlatformData Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * GET /api/admin/employees
 */
export const getEmployees = async (req, res) => {
  try {
    const { department, status, search } = req.query;
    const filter = { role: 'EMPLOYEE' };

    if (department && department !== 'All') {
      filter['department.id'] = department;
    }
    if (status && status !== 'All') {
      filter.status = status;
    }
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { employeeId: regex },
        { designation: regex }
      ];
    }

    const employees = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: employees.length,
      employees,
      data: employees
    });
  } catch (error) {
    console.error('[getEmployees Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employees.' });
  }
};

/**
 * POST /api/admin/employees (Super Admin Create Employee)
 */
export const createEmployee = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      departmentId = 'railway',
      designation = 'Grievance Officer',
      employeeId
    } = req.body;

    // 1. Validate Officer Name
    if (!name || name.trim().length < 3) {
      return res.status(400).json({ success: false, message: 'Officer name must be at least 3 characters long.' });
    }
    if (!/^[a-zA-Z\s.]+$/.test(name.trim())) {
      return res.status(400).json({ success: false, message: 'Officer name can only contain alphabetic letters, dots, and spaces.' });
    }

    // 2. Validate Official Email
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email || !emailRegex.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid official email address.' });
    }

    // 3. Validate Phone Number (if provided)
    let sanitizedPhone = '';
    if (phone && phone.trim() !== '') {
      const cleanPhone = phone.trim().replace(/^(\+91|\+0|0)/, '').replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return res.status(400).json({ success: false, message: 'Phone number must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. 98480 22334).' });
      }
      sanitizedPhone = `+91 ${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const dept = getDepartmentById(departmentId);
    const count = await User.countDocuments({ role: 'EMPLOYEE' });
    const generatedEmployeeId = employeeId && employeeId.trim() !== ''
      ? employeeId.trim().toUpperCase()
      : `${dept.code}-EMP-${String(count + 1).padStart(4, '0')}`;

    // Cryptographically auto-generated temporary password
    // Even the Admin does not know this password; it is transmitted exclusively to the officer's email!
    const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
    const randomDigits = Math.floor(100 + Math.random() * 900);
    const autoGeneratedPassword = `Gov#${randomHex}@${randomDigits}`;

    const passwordHash = await User.hashPassword(autoGeneratedPassword);

    const newEmployee = new User({
      name: name.trim(),
      email: normalizedEmail,
      phone: sanitizedPhone,
      passwordHash,
      role: 'EMPLOYEE',
      department: {
        id: dept.id,
        code: dept.code,
        name: dept.name
      },
      employeeId: generatedEmployeeId,
      designation: designation ? designation.trim() : 'Grievance Redressal Officer',
      status: 'Active',
      mustResetPassword: true
    });

    const saved = await newEmployee.save();

    // Dispatch Official Indian Government Welcome Email via Gmail SMTP
    const clientBaseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const emailResult = await sendOfficerWelcomeEmail({
      name: saved.name,
      email: saved.email,
      employeeId: saved.employeeId,
      departmentName: dept.name,
      designation: saved.designation,
      temporaryPassword: autoGeneratedPassword,
      loginUrl: `${clientBaseUrl}/staff/login`
    });

    // Audit Log
    await AuditLog.logAction({
      action: 'EMPLOYEE_CREATED',
      performedBy: req.user,
      targetType: 'User',
      targetId: saved._id,
      details: `Super Admin created officer ${saved.name} (${saved.employeeId}) in department ${dept.name}. Automated confidential temporary password dispatched to officer's email (${saved.email}).`,
      ipAddress: req.ip
    });

    const userObj = saved.toObject();
    delete userObj.passwordHash;
    delete userObj.resetPasswordOtp;
    delete userObj.resetPasswordOtpExpires;

    return res.status(201).json({
      success: true,
      message: `Employee account created for ${saved.name} (${saved.employeeId}). A confidential, automated temporary password has been dispatched directly to ${saved.email}.`,
      data: userObj,
      emailSentTo: saved.email,
      emailStatus: emailResult
    });
  } catch (error) {
    console.error('[createEmployee Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * PATCH /api/admin/employees/:id (Update Employee Details / Status)
 */
export const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, departmentId, designation, status, employeeId, resetPassword } = req.body;

    const employee = await User.findOne({ _id: id, role: 'EMPLOYEE' });
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee account not found.' });
    }

    if (name) employee.name = name.trim();
    if (phone !== undefined) employee.phone = phone.trim();
    if (designation) employee.designation = designation.trim();
    if (employeeId) employee.employeeId = employeeId.trim().toUpperCase();
    if (status && ['Active', 'Disabled'].includes(status)) employee.status = status;

    if (departmentId) {
      const dept = getDepartmentById(departmentId);
      employee.department = {
        id: dept.id,
        code: dept.code,
        name: dept.name
      };
    }

    let passwordMessage = '';
    if (resetPassword) {
      const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
      const randomDigits = Math.floor(100 + Math.random() * 900);
      const generatedPassword = `Gov#${randomHex}@${randomDigits}`;
      employee.passwordHash = await User.hashPassword(generatedPassword);
      employee.mustResetPassword = true;

      try {
        await sendOfficerWelcomeEmail({
          name: employee.name,
          email: employee.email,
          employeeId: employee.employeeId,
          departmentName: employee.department.name,
          temporaryPassword: generatedPassword
        });
        passwordMessage = ` New confidential temporary password dispatched to ${employee.email}.`;
      } catch (mailErr) {
        console.warn('[updateEmployee Mail Error]', mailErr.message);
      }
    }

    await employee.save();

    await AuditLog.logAction({
      action: 'EMPLOYEE_UPDATED',
      performedBy: req.user,
      targetType: 'User',
      targetId: employee._id,
      details: `Super Admin updated officer ${employee.name} (${employee.employeeId}) - Status: ${employee.status}, Dept: ${employee.department.name}.${passwordMessage}`,
      ipAddress: req.ip
    });

    const userObj = employee.toObject();
    delete userObj.passwordHash;

    return res.status(200).json({
      success: true,
      message: `Officer profile updated successfully.${passwordMessage}`,
      data: userObj,
      employee: userObj
    });
  } catch (error) {
    console.error('[updateEmployee Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * GET /api/admin/citizens (Super Admin Citizen Accounts Registry)
 */
export const getCitizens = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = { role: 'CITIZEN' };

    if (status && status !== 'All') {
      filter.status = status;
    }
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex }
      ];
    }

    const citizens = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: citizens.length,
      data: citizens
    });
  } catch (error) {
    console.error('[getCitizens Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch citizens.' });
  }
};

/**
 * PATCH /api/admin/citizens/:id/status (Toggle Citizen Account Status)
 */
export const updateCitizenStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'Disabled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status (Active or Disabled) required.' });
    }

    const citizen = await User.findOne({ _id: id, role: 'CITIZEN' });
    if (!citizen) {
      return res.status(404).json({ success: false, message: 'Citizen account not found.' });
    }

    citizen.status = status;
    await citizen.save();

    await AuditLog.logAction({
      action: 'CITIZEN_STATUS_CHANGED',
      performedBy: req.user,
      targetType: 'User',
      targetId: citizen._id,
      details: `Super Admin set citizen status to ${status} for ${citizen.name} (${citizen.email})`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Citizen status updated to ${status}.`,
      data: { id: citizen._id, status: citizen.status }
    });
  } catch (error) {
    console.error('[updateCitizenStatus Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * GET /api/admin/complaints (Super Admin Complaint Oversight across all Departments)
 */
export const getAllComplaints = async (req, res) => {
  try {
    const {
      status,
      urgency,
      department,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const conditions = [];

    if (status && status !== 'All') {
      conditions.push({ status });
    }
    if (urgency && urgency !== 'All') {
      conditions.push({ urgency });
    }
    if (category && category !== 'All') {
      conditions.push({ category });
    }
    if (department && department !== 'All') {
      conditions.push({
        $or: [
          { 'department.id': department },
          { 'department.code': department },
          { 'department.name': new RegExp(department, 'i') }
        ]
      });
    }

    if (search && search.trim() !== '') {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(escaped, 'i');
      conditions.push({
        $or: [
          { complaintId: searchRegex },
          { description: searchRegex },
          { generatedProblemStatement: searchRegex },
          { aiGeneratedDescription: searchRegex },
          { 'location.address': searchRegex },
          { category: searchRegex },
          { 'citizenDetails.email': searchRegex },
          { 'citizenDetails.name': searchRegex },
          { 'citizenDetails.phone': searchRegex },
          { citizenId: searchRegex }
        ]
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const complaints = await Complaint.find(filter).sort(sort);

    return res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    console.error('[getAllComplaints Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
};

/**
 * PATCH /api/admin/complaints/:id/reassign (Super Admin Reassign Department)
 */
export const reassignComplaintDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { departmentId, reason = 'Administrative Department Reassignment' } = req.body;

    if (!departmentId) {
      return res.status(400).json({ success: false, message: 'Target departmentId is required.' });
    }

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const previousDeptName = complaint.department?.name || 'Previous Department';
    const newDept = getDepartmentById(departmentId);

    complaint.department = {
      id: newDept.id,
      code: newDept.code,
      name: newDept.name
    };

    complaint.progressUpdates.push({
      status: complaint.status,
      message: `Super Admin reassigned jurisdiction from ${previousDeptName} to ${newDept.name}. Note: "${reason.trim()}"`,
      officer: {
        name: req.user?.name || 'Super Admin',
        department: 'JanSahayata Governance Directorate',
        role: 'Super Administrator'
      },
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_REASSIGNED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Reassigned complaint ${complaint.complaintId} from ${previousDeptName} to ${newDept.name}. Reason: ${reason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Complaint reassigned to ${newDept.name}.`,
      data: complaint
    });
  } catch (error) {
    console.error('[reassignComplaintDepartment Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * POST /api/admin/complaints/:id/escalate (Super Admin Direct Escalation)
 */
export const adminEscalateComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      escalationReason = 'Administrative high-priority executive order',
      escalatedTo = 'Chief Secretary / Directorate Grievance Cell'
    } = req.body;

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const previousStatus = complaint.status;
    complaint.status = 'Escalated';
    complaint.escalation = {
      isEscalated: true,
      escalatedAt: new Date(),
      escalationReason,
      previousStatus,
      escalatedTo
    };

    complaint.progressUpdates.push({
      status: 'Escalated',
      message: `Super Admin escalated grievance to ${escalatedTo}. Directive: "${escalationReason}"`,
      officer: {
        name: req.user?.name || 'Super Admin',
        department: 'JanSahayata Governance Directorate',
        role: 'Super Administrator'
      },
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_ESCALATED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Super Admin escalated ${complaint.complaintId} to ${escalatedTo}: ${escalationReason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint escalated successfully by Super Admin.',
      data: complaint
    });
  } catch (error) {
    console.error('[adminEscalateComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

/**
 * GET /api/admin/audit-logs (Audit Trail Viewer)
 */
export const getAuditLogs = async (req, res) => {
  try {
    const { limit = 100, action, targetType, search, from, to } = req.query;
    const filter = {};
    if (action && action !== 'All') filter.action = action;
    if (targetType && targetType !== 'All') filter.targetType = targetType;

    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(q, 'i');
      filter.$or = [
        { targetId: regex },
        { details: regex },
        { action: regex },
        { 'performedBy.name': regex },
        { 'performedBy.email': regex }
      ];
    }

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(parseInt(limit, 10) || 100, 500));

    return res.status(200).json({
      success: true,
      count: logs.length,
      logs,
      data: logs
    });
  } catch (error) {
    console.error('[getAuditLogs Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch audit logs.' });
  }
};

/**
 * GET /api/admin/departments
 */
export const getDepartmentsDirectory = async (req, res) => {
  try {
    const departments = getAllDepartmentsList();
    return res.status(200).json({
      success: true,
      data: departments
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch departments.' });
  }
};

/**
 * GET /api/admin/email-change-requests
 * Fetch all officer email update requests with filtering & search
 */
export const getEmailChangeRequests = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status.toUpperCase();
    }

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { officerName: { $regex: q, $options: 'i' } },
        { citizenName: { $regex: q, $options: 'i' } },
        { employeeId: { $regex: q, $options: 'i' } },
        { currentEmail: { $regex: q, $options: 'i' } },
        { requestedEmail: { $regex: q, $options: 'i' } }
      ];
    }

    const requests = await EmailChangeRequest.find(filter)
      .sort({ createdAt: -1 })
      .populate('officer', 'name email employeeId designation department phone')
      .populate('user', 'name email phone role');

    const counts = {
      all: await EmailChangeRequest.countDocuments(),
      pending: await EmailChangeRequest.countDocuments({ status: 'PENDING' }),
      approved: await EmailChangeRequest.countDocuments({ status: 'APPROVED' }),
      rejected: await EmailChangeRequest.countDocuments({ status: 'REJECTED' })
    };

    return res.status(200).json({
      success: true,
      counts,
      data: requests
    });
  } catch (error) {
    console.error('[getEmailChangeRequests Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch email requests.' });
  }
};

/**
 * PATCH /api/admin/email-change-requests/:id/approve
 * Approve officer email change request:
 * 1. Updates User.email in database
 * 2. Marks request as APPROVED
 * 3. Sends confirmation email to BOTH old and new email addresses via Gmail SMTP
 * 4. Logs to official Audit Trail
 */
export const approveEmailChangeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNotes = 'Approved by Super Administrator' } = req.body;

    const request = await EmailChangeRequest.findById(id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Email change request not found.' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `This request has already been ${request.status.toLowerCase()}.`
      });
    }

    // Verify user exists (officer or citizen)
    const targetUserId = request.user || request.officer;
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Associated user record not found.' });
    }

    // Verify requested email is not already claimed
    const emailConflict = await User.findOne({
      email: request.requestedEmail,
      _id: { $ne: targetUser._id }
    });

    if (emailConflict) {
      return res.status(409).json({
        success: false,
        message: 'The requested email is already in use by another active account.'
      });
    }

    const oldEmail = targetUser.email;
    const newEmail = request.requestedEmail;

    // Update user email
    targetUser.email = newEmail;
    await targetUser.save();

    // Update request record
    request.status = 'APPROVED';
    request.adminNotes = adminNotes.trim();
    request.reviewedBy = req.user._id;
    request.reviewedByName = req.user.name || 'Super Administrator';
    request.reviewedAt = new Date();
    await request.save();

    const isCitizen = request.role === 'CITIZEN' || targetUser.role === 'CITIZEN';

    if (isCitizen) {
      // Update citizen's complaints in DB
      await Complaint.updateMany(
        { 'citizenDetails.email': oldEmail },
        { $set: { 'citizenDetails.email': newEmail } }
      );

      // Log to Audit Log
      await AuditLog.logAction({
        action: 'CITIZEN_EMAIL_UPDATED_BY_ADMIN',
        performedBy: req.user,
        targetType: 'User',
        targetId: targetUser._id,
        details: `Super Admin approved citizen email update for ${targetUser.name}. Old email: ${oldEmail} -> New email: ${newEmail}. Notes: ${adminNotes}`,
        ipAddress: req.ip
      });

      // Send dual notice to citizen
      sendCitizenEmailChangeDualNotice({
        name: targetUser.name,
        oldEmail,
        newEmail,
        adminApproved: true
      }).catch(err => console.error('[Citizen Dual Email Notice Error]', err));

      return res.status(200).json({
        success: true,
        message: `Citizen email changed to ${newEmail}. Dual confirmation emails dispatched to ${oldEmail} and ${newEmail}.`,
        data: request
      });
    }

    // Officer email change:
    await AuditLog.logAction({
      action: 'OFFICER_EMAIL_UPDATED_BY_ADMIN',
      performedBy: req.user,
      targetType: 'User',
      targetId: targetUser._id,
      details: `Super Admin approved email update for ${targetUser.name} (${targetUser.employeeId || request.employeeId}). Old email: ${oldEmail} -> New email: ${newEmail}. Notes: ${adminNotes}`,
      ipAddress: req.ip
    });

    const clientBaseUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    
    // Dispatch in background
    Promise.all([
      sendEmailChangeOldAddressNotice({
        officerName: targetUser.name,
        employeeId: targetUser.employeeId || request.employeeId,
        departmentName: targetUser.department?.name || request.department?.name || 'Department',
        oldEmail,
        newEmail,
        adminNotes
      }),
      sendEmailChangeNewAddressNotice({
        officerName: targetUser.name,
        employeeId: targetUser.employeeId || request.employeeId,
        departmentName: targetUser.department?.name || request.department?.name || 'Department',
        oldEmail,
        newEmail,
        adminNotes,
        loginUrl: `${clientBaseUrl}/staff/login`
      })
    ]).catch(err => {
      console.error('[Dual Email Dispatch Error]', err);
    });

    return res.status(200).json({
      success: true,
      message: `Official email changed to ${newEmail}. Dual confirmation emails dispatched to ${oldEmail} and ${newEmail}.`,
      data: request
    });
  } catch (error) {
    console.error('[approveEmailChangeRequest Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * PATCH /api/admin/email-change-requests/:id/reject
 * Reject officer email change request
 */
export const rejectEmailChangeRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Rejected per administrative policy' } = req.body;

    const request = await EmailChangeRequest.findById(id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Email change request not found.' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        message: `This request has already been ${request.status.toLowerCase()}.`
      });
    }

    request.status = 'REJECTED';
    request.adminNotes = reason.trim();
    request.reviewedBy = req.user._id;
    request.reviewedByName = req.user.name || 'Super Administrator';
    request.reviewedAt = new Date();
    await request.save();

    await AuditLog.logAction({
      action: 'OFFICER_EMAIL_CHANGE_REJECTED',
      performedBy: req.user,
      targetType: 'User',
      targetId: request.officer,
      details: `Super Admin rejected email change request for ${request.officerName} (${request.employeeId}). Reason: ${reason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Email change request rejected.',
      data: request
    });
  } catch (error) {
    console.error('[rejectEmailChangeRequest Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/admin/sla-sweep
 * Manually trigger an SLA warning & auto-escalation sweep
 */
export const triggerSlaSweep = async (req, res) => {
  try {
    const result = await runSlaSweep();
    return res.status(200).json({
      success: true,
      message: `SLA sweep completed: ${result.warned} warned, ${result.escalated} auto-escalated.`,
      data: result
    });
  } catch (error) {
    console.error('[triggerSlaSweep Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to run SLA sweep.'
    });
  }
};

/**
 * GET /api/admin/transfer-requests
 * List department transfer requests awaiting Super Admin approval
 */
export const getTransferRequests = async (req, res) => {
  try {
    const status = String(req.query.status || 'PENDING').toUpperCase();
    const filter =
      status === 'ALL'
        ? { 'pendingTransfer.status': { $in: ['PENDING', 'APPROVED', 'REJECTED'] } }
        : { 'pendingTransfer.status': status };

    const complaints = await Complaint.find(filter)
      .select('complaintId category urgency status department pendingTransfer createdAt')
      .sort({ 'pendingTransfer.requestedAt': -1, updatedAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    console.error('[getTransferRequests Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch transfer requests.' });
  }
};

/**
 * PATCH /api/admin/transfer-requests/:id/approve
 * Approve an officer's department transfer request
 */
export const approveTransferRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const complaint = await Complaint.findOne({ complaintId: id.toUpperCase() });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (complaint.pendingTransfer?.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'No pending transfer request on this complaint.' });
    }

    const toDept = complaint.pendingTransfer.toDepartment;
    const fromName = complaint.pendingTransfer.fromDepartment?.name || complaint.department?.name || 'Previous Department';
    const now = new Date();

    complaint.department = {
      id: toDept.id,
      code: toDept.code,
      name: toDept.name
    };
    complaint.assignedOfficer = undefined;
    complaint.pendingTransfer.status = 'APPROVED';
    complaint.pendingTransfer.reviewedBy = req.user._id;
    complaint.pendingTransfer.reviewedByName = req.user.name || 'Super Administrator';
    complaint.pendingTransfer.reviewedAt = now;
    if (req.body?.adminNotes) {
      complaint.pendingTransfer.adminNotes = String(req.body.adminNotes).trim();
    }

    complaint.progressUpdates.push({
      status: complaint.status,
      message: `Department transfer approved by Super Admin: moved from ${fromName} to ${toDept.name}.`,
      visibility: 'public',
      officer: {
        id: req.user._id,
        name: req.user.name || 'Super Administrator',
        department: toDept.name,
        role: 'Super Admin'
      },
      timestamp: now
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_TRANSFER_APPROVED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Super Admin approved transfer of ${complaint.complaintId} from ${fromName} to ${toDept.name}`,
      ipAddress: req.ip
    });

    if (complaint.citizenDetails?.email) {
      sendComplaintStatusUpdateEmail({
        recipientEmail: complaint.citizenDetails.email,
        recipientName: complaint.citizenDetails?.name || 'Citizen',
        complaintId: complaint.complaintId,
        category: complaint.category,
        departmentName: toDept.name,
        status: complaint.status,
        summaryMessage: `Your grievance was transferred from ${fromName} to ${toDept.name} for specialized resolution.`
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Transfer approved: ${complaint.complaintId} moved to ${toDept.name}.`,
      data: complaint
    });
  } catch (error) {
    console.error('[approveTransferRequest Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to approve transfer request.' });
  }
};

/**
 * PATCH /api/admin/transfer-requests/:id/reject
 * Reject an officer's department transfer request
 */
export const rejectTransferRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || req.body?.adminNotes || '').trim();
    const complaint = await Complaint.findOne({ complaintId: id.toUpperCase() });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (complaint.pendingTransfer?.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'No pending transfer request on this complaint.' });
    }

    const toName = complaint.pendingTransfer.toDepartment?.name || 'target department';
    const now = new Date();
    complaint.pendingTransfer.status = 'REJECTED';
    complaint.pendingTransfer.reviewedBy = req.user._id;
    complaint.pendingTransfer.reviewedByName = req.user.name || 'Super Administrator';
    complaint.pendingTransfer.reviewedAt = now;
    complaint.pendingTransfer.adminNotes = reason || 'Rejected by Super Admin';

    complaint.progressUpdates.push({
      status: complaint.status,
      message: `Department transfer request to ${toName} was rejected by Super Admin.${reason ? ` Note: ${reason}` : ''}`,
      visibility: 'internal',
      officer: {
        id: req.user._id,
        name: req.user.name || 'Super Administrator',
        department: complaint.department?.name || 'Department',
        role: 'Super Admin'
      },
      timestamp: now
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_TRANSFER_REJECTED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Super Admin rejected transfer of ${complaint.complaintId} to ${toName}${reason ? ` (${reason})` : ''}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Transfer request for ${complaint.complaintId} rejected.`,
      data: complaint
    });
  } catch (error) {
    console.error('[rejectTransferRequest Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to reject transfer request.' });
  }
};

/**
 * POST /api/admin/employees/:id/reset-2fa
 * Reset an official's TOTP 2FA configuration so they must re-enroll on next login
 */
export const resetEmployeeTwoFactor = async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee || employee.role === 'CITIZEN') {
      return res.status(404).json({
        success: false,
        message: 'Official account not found.'
      });
    }

    employee.twoFactorEnabled = false;
    employee.twoFactorSecret = null;
    employee.twoFactorPendingSecret = null;
    employee.twoFactorBackupCodes = [];
    employee.twoFactorVerifiedAt = null;
    employee.twoFactorResetAt = new Date();
    employee.twoFactorFailedAttempts = 0;
    employee.tokenVersion = (employee.tokenVersion || 0) + 1;
    await employee.save();

    await AuditLog.logAction({
      action: 'ADMIN_RESET_2FA',
      performedBy: req.user,
      targetType: 'User',
      targetId: employee._id,
      details: `Super Admin reset TOTP 2FA for ${employee.name} (${employee.email})`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Two-factor authentication reset for ${employee.name}. They will be prompted to re-enroll on next login.`
    });
  } catch (error) {
    console.error('[resetEmployeeTwoFactor Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to reset two-factor authentication.' });
  }
};

/**
 * POST /api/admin/send-report-email (and /api/staff/send-report-email)
 * Dispatch any generated report summary & CSV attachment via email
 */
export const sendReportEmail = async (req, res) => {
  try {
    const {
      recipientEmail,
      subject,
      reportTitle,
      periodLabel,
      recordCount,
      note,
      summaryRows,
      csvContent,
      csvFilename,
      attachments,
      scheduledFor,
      recurrence = 'once',
      sendTime = '09:00',
      dayOfWeek = 1,
      dayOfMonth = 1
    } = req.body || {};

    const recipientList = String(recipientEmail || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (recipientList.length === 0 || recipientList.some((e) => !emailRegex.test(e))) {
      return res.status(400).json({
        success: false,
        message: 'Please enter one or more valid comma-separated email addresses.'
      });
    }

    const sanitizedAttachments = Array.isArray(attachments)
      ? attachments
          .slice(0, 10)
          .filter((a) => a && a.filename && typeof a.content === 'string')
          .map((a) => ({
            filename: String(a.filename).replace(/[^a-zA-Z0-9._-]/g, '_'),
            content: a.content.slice(0, 2 * 1024 * 1024),
            contentType: a.contentType || 'text/csv; charset=utf-8'
          }))
      : [];

    const dispatchPayload = {
      recipientEmail: recipientList.join(', '),
      senderName: req.user?.name || 'Official',
      senderRole: req.user?.role || 'EMPLOYEE',
      subject: String(subject || '').slice(0, 200),
      reportTitle: String(reportTitle || 'JanSahayata Report').slice(0, 160),
      periodLabel: String(periodLabel || 'All Time').slice(0, 80),
      recordCount: Number(recordCount) || 0,
      note: String(note || '').slice(0, 2000),
      summaryRows: Array.isArray(summaryRows) ? summaryRows.slice(0, 12) : [],
      csvContent: typeof csvContent === 'string' ? csvContent.slice(0, 2 * 1024 * 1024) : '',
      csvFilename: String(csvFilename || 'jansahayata-report.csv').replace(/[^a-zA-Z0-9._-]/g, '_'),
      attachments: sanitizedAttachments
    };

    const validRecurrences = ['once', 'daily', 'weekly', 'monthly'];
    const normalizedRecurrence = validRecurrences.includes(recurrence) ? recurrence : 'once';

    if (normalizedRecurrence !== 'once' || scheduledFor) {
      let nextRunAt;
      if (normalizedRecurrence === 'once') {
        const targetMs = new Date(scheduledFor).getTime();
        const delayMs = targetMs - Date.now();
        if (!Number.isFinite(targetMs) || delayMs <= 5000) {
          return res.status(400).json({
            success: false,
            message: 'Scheduled date and time must be in the future.'
          });
        }
        nextRunAt = new Date(targetMs);
      } else {
        nextRunAt = computeNextRunAt({
          recurrence: normalizedRecurrence,
          sendTime,
          dayOfWeek,
          dayOfMonth
        });
      }

      const scheduleDoc = await ScheduledReport.create({
        createdBy: req.user._id,
        senderName: dispatchPayload.senderName,
        senderRole: dispatchPayload.senderRole,
        departmentId: req.user?.department?.id || '',
        recipientEmail: dispatchPayload.recipientEmail,
        subject: dispatchPayload.subject,
        reportTitle: dispatchPayload.reportTitle,
        periodLabel: dispatchPayload.periodLabel,
        recordCount: dispatchPayload.recordCount,
        note: dispatchPayload.note,
        summaryRows: dispatchPayload.summaryRows,
        attachments: dispatchPayload.attachments,
        recurrence: normalizedRecurrence,
        sendTime: String(sendTime || '09:00'),
        dayOfWeek: Math.min(6, Math.max(0, Number(dayOfWeek) || 0)),
        dayOfMonth: Math.min(28, Math.max(1, Number(dayOfMonth) || 1)),
        nextRunAt,
        active: true
      });

      await AuditLog.logAction({
        action: 'REPORT_EMAIL_SCHEDULED',
        performedBy: req.user,
        targetType: 'Report',
        targetId: dispatchPayload.recipientEmail,
        details: `Scheduled (${normalizedRecurrence}) "${dispatchPayload.reportTitle}" (${sanitizedAttachments.length || 1} file(s)) — next run ${nextRunAt.toLocaleString('en-IN')}`,
        ipAddress: req.ip
      });

      return res.status(200).json({
        success: true,
        scheduled: true,
        schedule: {
          _id: scheduleDoc._id,
          recurrence: scheduleDoc.recurrence,
          sendTime: scheduleDoc.sendTime,
          dayOfWeek: scheduleDoc.dayOfWeek,
          dayOfMonth: scheduleDoc.dayOfMonth,
          nextRunAt: scheduleDoc.nextRunAt,
          recipientEmail: scheduleDoc.recipientEmail,
          reportTitle: scheduleDoc.reportTitle
        },
        scheduledFor: nextRunAt.toISOString(),
        message:
          normalizedRecurrence === 'once'
            ? `Report scheduled for automatic dispatch on ${nextRunAt.toLocaleString('en-IN')}.`
            : `Recurring (${normalizedRecurrence}) report scheduled! Next dispatch: ${nextRunAt.toLocaleString('en-IN')}.`
      });
    }

    const result = await sendReportDispatchEmail(dispatchPayload);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: result.error || 'Failed to dispatch report email.'
      });
    }

    await AuditLog.logAction({
      action: 'REPORT_EMAILED',
      performedBy: req.user,
      targetType: 'Report',
      targetId: dispatchPayload.recipientEmail,
      details: `Dispatched "${dispatchPayload.reportTitle}" (${sanitizedAttachments.length || 1} file(s)) to ${dispatchPayload.recipientEmail}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      mode: result.mode,
      message: result.mode === 'preview_mode'
        ? `Report (${sanitizedAttachments.length || 1} file(s)) prepared for ${dispatchPayload.recipientEmail} (SMTP preview mode logged on server).`
        : `Report (${sanitizedAttachments.length || 1} file(s)) emailed successfully to ${dispatchPayload.recipientEmail}.`
    });
  } catch (error) {
    console.error('[sendReportEmail Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send report email.'
    });
  }
};

/**
 * GET /api/admin/reports/schedules & /api/staff/reports/schedules
 */
export const getScheduledReports = async (req, res) => {
  try {
    const query = { active: true };
    if (req.user?.role !== 'SUPER_ADMIN') {
      query.createdBy = req.user._id;
    }

    const schedules = await ScheduledReport.find(query)
      .select('recipientEmail reportTitle recurrence sendTime dayOfWeek dayOfMonth nextRunAt lastRunAt createdAt senderName')
      .sort({ nextRunAt: 1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      schedules
    });
  } catch (error) {
    console.error('[getScheduledReports Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load scheduled reports.'
    });
  }
};

/**
 * DELETE /api/admin/reports/schedules/:id & /api/staff/reports/schedules/:id
 */
export const cancelScheduledReport = async (req, res) => {
  try {
    const schedule = await ScheduledReport.findById(req.params.id);
    if (!schedule || !schedule.active) {
      return res.status(404).json({
        success: false,
        message: 'Scheduled report not found.'
      });
    }

    if (req.user?.role !== 'SUPER_ADMIN' && String(schedule.createdBy) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this schedule.'
      });
    }

    schedule.active = false;
    await schedule.save();

    return res.status(200).json({
      success: true,
      message: 'Scheduled report cancelled.'
    });
  } catch (error) {
    console.error('[cancelScheduledReport Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel scheduled report.'
    });
  }
};

