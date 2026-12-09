import { Complaint } from '../models/Complaint.js';
import { DepartmentTemplate } from '../models/DepartmentTemplate.js';
import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { EmailChangeRequest } from '../models/EmailChangeRequest.js';
import { getDepartmentById } from '../config/departments.js';
import { sendInfoRequestEmail, sendComplaintStatusUpdateEmail } from '../services/emailService.js';
import { aiService } from '../services/ai/aiService.js';
import { emitComplaintEvent } from '../services/realtimeService.js';

const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const isStaleVersion = (complaint, expectedUpdatedAt) => {
  if (!expectedUpdatedAt) return false;
  const expectedMs = new Date(expectedUpdatedAt).getTime();
  const actualMs = new Date(complaint.updatedAt).getTime();
  if (!Number.isFinite(expectedMs) || !Number.isFinite(actualMs)) return false;
  return Math.abs(actualMs - expectedMs) > 10;
};

const sendConflictResponse = (res, complaint) => {
  const latestUpdate = complaint.progressUpdates?.[complaint.progressUpdates.length - 1];
  const actor = latestUpdate?.officer?.name || 'another user';
  return res.status(409).json({
    success: false,
    code: 'STALE_COMPLAINT',
    message: `Status changed to ${complaint.status} by ${actor}. Review before submitting.`,
    data: complaint
  });
};

const getFileUrl = (req, file) => {
  if (!file) return null;
  let subfolder = 'images';
  if (file.mimetype.startsWith('video/')) subfolder = 'videos';
  else if (file.mimetype.startsWith('audio/') || file.filename.endsWith('.webm') || file.filename.endsWith('.wav')) subfolder = 'audio';
  return `/uploads/${subfolder}/${file.filename}`;
};

/**
 * GET /api/staff/dashboard/stats
 * Scoped to the authenticated employee's department (or all if Super Admin)
 */
export const getStaffDashboardStats = async (req, res) => {
  try {
    const userDeptId = req.user.role === 'SUPER_ADMIN'
      ? (req.query.departmentId || 'railway')
      : (req.user.department?.id || 'railway');

    const filter = { 'department.id': userDeptId };

    const now = new Date();

    const [
      total,
      submitted,
      underReview,
      accepted,
      inProgress,
      resolved,
      disputed,
      escalated,
      closed,
      urgentCritical,
      overdue,
      needsAttention,
      recentComplaints
    ] = await Promise.all([
      Complaint.countDocuments(filter),
      Complaint.countDocuments({ ...filter, status: 'Submitted' }),
      Complaint.countDocuments({ ...filter, status: 'Under Review' }),
      Complaint.countDocuments({ ...filter, status: 'Accepted' }),
      Complaint.countDocuments({ ...filter, status: 'In Progress' }),
      Complaint.countDocuments({ ...filter, status: 'Resolved' }),
      Complaint.countDocuments({ ...filter, status: 'Disputed' }),
      Complaint.countDocuments({ ...filter, status: 'Escalated' }),
      Complaint.countDocuments({ ...filter, status: 'Closed' }),
      Complaint.countDocuments({ ...filter, urgency: { $in: ['High', 'Critical'] }, status: { $nin: ['Resolved', 'Closed'] } }),
      Complaint.countDocuments({
        ...filter,
        status: { $nin: ['Resolved', 'Closed'] },
        slaDueAt: { $ne: null, $lt: now }
      }),
      Complaint.aggregate([
        {
          $match: {
            ...filter,
            status: { $nin: ['Resolved', 'Closed'] },
            $or: [
              { urgency: { $in: ['Critical', 'High'] } },
              { slaDueAt: { $ne: null, $lt: now } },
              { status: 'Disputed' }
            ]
          }
        },
        {
          $addFields: {
            _missingSla: { $cond: [{ $ifNull: ['$slaDueAt', false] }, 0, 1] }
          }
        },
        { $sort: { _missingSla: 1, slaDueAt: 1, createdAt: 1 } },
        { $limit: 5 },
        {
          $project: {
            complaintId: 1,
            category: 1,
            urgency: 1,
            status: 1,
            slaDueAt: 1,
            createdAt: 1
          }
        }
      ]),
      Complaint.find(filter).sort({ createdAt: -1 }).limit(6)
    ]);

    const categoryStats = await Complaint.aggregate([
      { $match: filter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const deptInfo = getDepartmentById(userDeptId);

    return res.status(200).json({
      success: true,
      data: {
        department: {
          id: deptInfo.id,
          name: deptInfo.name,
          code: deptInfo.code,
          authority: deptInfo.authority
        },
        counts: {
          total,
          submitted,
          underReview,
          accepted,
          inProgress,
          resolved,
          disputed,
          escalated,
          closed,
          urgentCritical,
          overdue
        },
        categoryStats,
        needsAttention,
        recentComplaints
      }
    });
  } catch (error) {
    console.error('[getStaffDashboardStats Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch department statistics.' });
  }
};

/**
 * GET /api/staff/complaints
 * Fetch complaints belonging to employee's department
 */
export const getStaffComplaints = async (req, res) => {
  try {
    const userDeptId = req.user.role === 'SUPER_ADMIN'
      ? (req.query.departmentId || null)
      : (req.user.department?.id || 'railway');

    const {
      status,
      urgency,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page: rawPage = '1',
      limit: rawLimit = '20'
    } = req.query;

    const page = Math.max(1, parseInt(rawPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(rawLimit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (userDeptId) {
      filter['department.id'] = userDeptId;
    }

    if (status && status !== 'All') filter.status = status;
    if (urgency && urgency !== 'All') filter.urgency = urgency;
    if (category && category !== 'All') filter.category = category;

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { complaintId: searchRegex },
        { description: searchRegex },
        { generatedProblemStatement: searchRegex },
        { aiGeneratedDescription: searchRegex },
        { 'location.address': searchRegex },
        { category: searchRegex }
      ];
    }

    let total = 0;
    let complaints = [];

    if (sortBy === 'overdue') {
      const [aggTotal, aggComplaints] = await Promise.all([
        Complaint.countDocuments(filter),
        Complaint.aggregate([
          { $match: filter },
          {
            $addFields: {
              _isClosedOrResolved: {
                $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0]
              },
              _missingSla: {
                $cond: [{ $ifNull: ['$slaDueAt', false] }, 0, 1]
              }
            }
          },
          { $sort: { _isClosedOrResolved: 1, _missingSla: 1, slaDueAt: 1, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { _isClosedOrResolved: 0, _missingSla: 0 } }
        ])
      ]);
      total = aggTotal;
      complaints = aggComplaints;
    } else {
      const sort = {};
      sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

      const [countRes, listRes] = await Promise.all([
        Complaint.countDocuments(filter),
        Complaint.find(filter).sort(sort).skip(skip).limit(limit)
      ]);
      total = countRes;
      complaints = listRes;
    }

    const totalPages = Math.max(1, Math.ceil(total / limit));

    let enrichedComplaints = complaints.map((c) => (c.toObject ? c.toObject() : c));
    if (page === 1 && enrichedComplaints.length > 0) {
      const alerts = await Promise.all(enrichedComplaints.map((c) => findChronicAlert(c)));
      enrichedComplaints = enrichedComplaints.map((c, idx) => ({
        ...c,
        chronicAlert: alerts[idx]
      }));
    }

    let transferredMatch = null;
    if (
      enrichedComplaints.length === 0 &&
      req.user.role === 'EMPLOYEE' &&
      req.user.department?.id &&
      req.query.search &&
      String(req.query.search).trim()
    ) {
      const q = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(q, 'i');
      const moved = await Complaint.findOne({
        'pendingTransfer.status': 'APPROVED',
        'pendingTransfer.fromDepartment.id': req.user.department.id,
        $or: [{ complaintId: regex }, { category: regex }, { 'location.address': regex }]
      })
        .select('complaintId pendingTransfer')
        .lean();

      if (moved?.pendingTransfer) {
        transferredMatch = {
          complaintId: moved.complaintId,
          fromDepartment: moved.pendingTransfer.fromDepartment?.name || 'Your Department',
          toDepartment: moved.pendingTransfer.toDepartment?.name || 'Target Department',
          reviewedByName: moved.pendingTransfer.reviewedByName || 'Super Admin',
          reviewedAt: moved.pendingTransfer.reviewedAt || null
        };
      }
    }

    return res.status(200).json({
      success: true,
      count: enrichedComplaints.length,
      total,
      page,
      limit,
      totalPages,
      data: enrichedComplaints,
      transferredMatch
    });
  } catch (error) {
    console.error('[getStaffComplaints Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch department complaints.' });
  }
};

/**
 * GET /api/staff/complaints/:id
 */
export const getStaffComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    // Verify employee department matches complaint department (unless Super Admin)
    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      const pt = complaint.pendingTransfer;
      const wasTransferredFromMyDept =
        pt?.status === 'APPROVED' && pt?.fromDepartment?.id === req.user.department?.id;

      if (wasTransferredFromMyDept) {
        return res.status(403).json({
          success: false,
          transferApproved: true,
          transferInfo: {
            complaintId: complaint.complaintId,
            fromDepartment: pt.fromDepartment?.name || 'Previous Department',
            toDepartment: pt.toDepartment?.name || complaint.department?.name || 'New Department',
            reviewedByName: pt.reviewedByName || 'Super Admin',
            reviewedAt: pt.reviewedAt || complaint.updatedAt,
            reason: pt.reason || ''
          },
          message: `Transfer Approved by ${pt.reviewedByName || 'Super Admin'}: Moved from ${pt.fromDepartment?.name || 'your department'} to ${pt.toDepartment?.name || complaint.department?.name}.`
        });
      }

      return res.status(403).json({
        success: false,
        message: `Forbidden: Grievance belongs to ${complaint.department?.name || 'another department'}.`
      });
    }

    const chronicAlert = await findChronicAlert(complaint);
    const complaintData = complaint.toObject ? complaint.toObject() : complaint;
    complaintData.chronicAlert = chronicAlert;

    return res.status(200).json({
      success: true,
      data: complaintData
    });
  } catch (error) {
    console.error('[getStaffComplaintById Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch complaint.' });
  }
};

const ALLOWED_STAFF_TRANSITIONS = {
  Submitted: ['Under Review', 'Accepted', 'Awaiting Citizen', 'Escalated'],
  'Under Review': ['Accepted', 'In Progress', 'Awaiting Citizen', 'Escalated'],
  Accepted: ['In Progress', 'Awaiting Citizen', 'Escalated'],
  'In Progress': ['Awaiting Citizen', 'Resolved', 'Escalated'],
  'Awaiting Citizen': ['Under Review', 'In Progress', 'Escalated'],
  Escalated: ['Under Review', 'In Progress', 'Awaiting Citizen', 'Resolved']
};

/**
 * PATCH /api/staff/complaints/:id/status (Update Complaint Status)
 */
export const updateStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message } = req.body;

    const allStatuses = ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Awaiting Citizen', 'Resolved', 'Disputed', 'Escalated', 'Closed'];
    if (!allStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status provided.' });
    }

    if (status === 'Disputed' || status === 'Closed') {
      return res.status(400).json({
        success: false,
        message: `Officers cannot set status to "${status}". Disputed and Closed statuses belong to the citizen verification flow.`
      });
    }

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    // Department boundary check
    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot modify complaints outside your department.'
      });
    }

    if (isStaleVersion(complaint, req.body?.expectedUpdatedAt)) {
      return sendConflictResponse(res, complaint);
    }

    const prevStatus = complaint.status;
    const allowedNext = ALLOWED_STAFF_TRANSITIONS[prevStatus] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${prevStatus}" to "${status}".${
          allowedNext.length > 0 ? ` Allowed transitions: ${allowedNext.join(', ')}.` : ' No further officer transitions allowed.'
        }`
      });
    }

    complaint.status = status;

    const officerName = req.user?.name || 'Government Officer';
    const officerDept = req.user?.department?.name || complaint.department?.name || 'Department';
    const officerRole = req.user?.designation || 'Grievance Officer';

    complaint.progressUpdates.push({
      status,
      message: message || `Status updated from "${prevStatus}" to "${status}" by ${officerName}.`,
      officer: {
        name: officerName,
        department: officerDept,
        role: officerRole
      },
      timestamp: new Date()
    });

    await complaint.save();

    emitComplaintEvent({
      type: 'complaint_updated',
      complaint,
      title: `Status Updated: ${complaint.complaintId}`,
      message: `Status changed to ${status} by ${officerName}.`
    });

    if (complaint.citizenDetails?.email) {
      sendComplaintStatusUpdateEmail({
        recipientEmail: complaint.citizenDetails.email,
        recipientName: complaint.citizenDetails?.name || 'Citizen',
        complaintId: complaint.complaintId,
        category: complaint.category,
        departmentName: officerDept,
        status,
        summaryMessage: message || `Status updated from "${prevStatus}" to "${status}" by ${officerName}.`
      }).catch(() => {});
    }

    await AuditLog.logAction({
      action: 'STATUS_UPDATED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Officer updated ${complaint.complaintId} status to ${status}. Note: ${message || 'Standard status transition'}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Status updated to ${status}.`,
      data: complaint
    });
  } catch (error) {
    console.error('[updateStaffStatus Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
};

/**
 * POST /api/staff/complaints/:id/progress (Add Investigation / Progress Update with optional photo)
 */
export const addStaffProgressUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message, notes, visibility: rawVisibility } = req.body;
    const visibility = rawVisibility === 'internal' ? 'internal' : 'public';

    const textContent = message || notes;
    if (!textContent || !textContent.trim()) {
      return res.status(400).json({ success: false, message: 'Progress note / investigation description is required.' });
    }

    const progressMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    if (isStaleVersion(complaint, req.body?.expectedUpdatedAt)) {
      return sendConflictResponse(res, complaint);
    }

    const targetStatus = visibility === 'internal' ? complaint.status : (status || complaint.status);
    complaint.status = targetStatus;

    if (notes) {
      complaint.investigationNotes = complaint.investigationNotes
        ? `${complaint.investigationNotes}\n[${new Date().toLocaleDateString()}] ${notes}`
        : `[${new Date().toLocaleDateString()}] ${notes}`;
    }

    const officerName = req.user?.name || 'Department Officer';
    const officerDept = req.user?.department?.name || complaint.department?.name || 'Department';
    const officerRole = req.user?.designation || 'Field Engineer';

    complaint.progressUpdates.push({
      status: targetStatus,
      message: textContent.trim(),
      visibility,
      officer: {
        name: officerName,
        department: officerDept,
        role: officerRole
      },
      media: progressMedia,
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: visibility === 'internal' ? 'INTERNAL_NOTE_ADDED' : 'PROGRESS_UPDATE_ADDED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: visibility === 'internal'
        ? `Officer added internal note on ${complaint.complaintId}: ${textContent.trim().substring(0, 80)}`
        : `Officer logged progress on ${complaint.complaintId}: ${textContent.trim().substring(0, 80)}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: visibility === 'internal' ? 'Internal note saved.' : 'Progress update logged successfully.',
      data: complaint
    });
  } catch (error) {
    console.error('[addStaffProgressUpdate Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to add progress update.' });
  }
};

export const PROOF_VERIFICATION_RANGE_METERS = 150;
export const CHRONIC_RADIUS_METERS = 200;
export const CHRONIC_WINDOW_DAYS = 30;
export const CHRONIC_MIN_OTHER_COUNT = 2;

const findChronicAlert = async (complaint) => {
  const lat = Number(complaint?.location?.latitude);
  const lng = Number(complaint?.location?.longitude);
  if (
    complaint?.location?.latitude == null ||
    complaint?.location?.longitude == null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !complaint?.category ||
    !complaint?.department?.id
  ) {
    return null;
  }

  const cutoff = new Date(Date.now() - CHRONIC_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  try {
    const related = await Complaint.aggregate([
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distanceMeters',
          maxDistance: CHRONIC_RADIUS_METERS,
          spherical: true,
          query: {
            'department.id': complaint.department.id,
            category: complaint.category,
            createdAt: { $gte: cutoff },
            _id: { $ne: complaint._id }
          }
        }
      },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          complaintId: 1,
          status: 1,
          createdAt: 1,
          distanceMeters: { $round: ['$distanceMeters', 0] }
        }
      }
    ]);

    if (related.length >= CHRONIC_MIN_OTHER_COUNT) {
      return {
        count: related.length + 1,
        windowDays: CHRONIC_WINDOW_DAYS,
        radiusMeters: CHRONIC_RADIUS_METERS,
        relatedComplaints: related
      };
    }
    return null;
  } catch (err) {
    console.error('[findChronicAlert Error]', err.message);
    return null;
  }
};

const computeDistanceMeters = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000; // Earth radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const parseProofLocation = (rawLocation) => {
  if (!rawLocation) return null;
  let parsed = rawLocation;
  if (typeof rawLocation === 'string') {
    try {
      parsed = JSON.parse(rawLocation);
    } catch {
      return null;
    }
  }
  const lat = Number(parsed?.lat);
  const lng = Number(parsed?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
};

/**
 * POST /api/staff/complaints/:id/resolve (Resolve Complaint with Resolution Evidence)
 */
export const resolveStaffComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionDescription, proofLocation: rawProofLocation } = req.body;

    if (!resolutionDescription || !resolutionDescription.trim()) {
      return res.status(400).json({ success: false, message: 'Resolution summary and work details are required.' });
    }

    const resolutionMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    if (isStaleVersion(complaint, req.body?.expectedUpdatedAt)) {
      return sendConflictResponse(res, complaint);
    }

    const officerName = req.user?.name || 'Department Officer';
    const officerDept = req.user?.department?.name || complaint.department?.name || 'Department';
    const officerRole = req.user?.designation || 'Grievance Officer';
    const now = new Date();

    const parsedProofLoc = parseProofLocation(rawProofLocation);
    const compLat = Number(complaint.location?.latitude);
    const compLng = Number(complaint.location?.longitude);
    const hasComplaintCoords =
      complaint.location?.latitude != null &&
      complaint.location?.longitude != null &&
      Number.isFinite(compLat) &&
      Number.isFinite(compLng);

    let distanceMeters = null;
    let withinRange = false;
    if (parsedProofLoc && hasComplaintCoords) {
      distanceMeters = Math.round(
        computeDistanceMeters(parsedProofLoc.lat, parsedProofLoc.lng, compLat, compLng)
      );
      withinRange = distanceMeters <= PROOF_VERIFICATION_RANGE_METERS;
    }

    complaint.status = 'Resolved';
    complaint.resolution = {
      notes: resolutionDescription.trim(),
      resolvedAt: now,
      officer: `${officerName} (${officerRole}, ${officerDept})`,
      media: resolutionMedia
    };
    complaint.proofVerification = {
      distanceMeters,
      withinRange,
      checkedAt: now
    };

    const geoAuditNote = withinRange
      ? `[Geo-verified: ${distanceMeters}m from reported spot]`
      : `[Location not verified${distanceMeters !== null ? `: ${distanceMeters}m away` : ': coordinates unavailable'}]`;

    complaint.progressUpdates.push({
      status: 'Resolved',
      message: `Resolution reported: "${resolutionDescription.trim()}". Work completed by departmental unit. Awaiting citizen confirmation.`,
      officer: {
        name: officerName,
        department: officerDept,
        role: officerRole
      },
      media: resolutionMedia,
      timestamp: now
    });

    await complaint.save();

    emitComplaintEvent({
      type: 'complaint_updated',
      complaint,
      title: `Case Resolved: ${complaint.complaintId}`,
      message: `${officerDept} marked this grievance as Resolved. Please verify.`
    });

    // Auto-resolve any linked duplicate child complaints
    if (Array.isArray(complaint.linkedChildIds) && complaint.linkedChildIds.length > 0) {
      const childComplaints = await Complaint.find({
        complaintId: { $in: complaint.linkedChildIds },
        status: { $nin: ['Resolved', 'Closed'] }
      });
      for (const child of childComplaints) {
        child.status = 'Resolved';
        child.resolution = {
          description: `${resolutionDescription.trim()} (Resolved via linked primary case ${complaint.complaintId})`,
          resolvedBy: {
            id: req.user._id,
            name: officerName,
            department: officerDept,
            role: officerRole
          },
          resolvedAt: now,
          media: resolutionMedia,
          verification: complaint.resolution?.verification
        };
        child.progressUpdates.push({
          status: 'Resolved',
          message: `Resolved automatically along with primary linked case ${complaint.complaintId}: "${resolutionDescription.trim()}"`,
          officer: {
            name: officerName,
            department: officerDept,
            role: officerRole
          },
          media: resolutionMedia,
          timestamp: now
        });
        await child.save();
      }
    }

    await AuditLog.logAction({
      action: 'COMPLAINT_RESOLVED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Officer marked ${complaint.complaintId} as Resolved ${geoAuditNote}: "${resolutionDescription.trim().substring(0, 100)}"`,
      ipAddress: req.ip
    });

    if (complaint.citizenDetails?.email) {
      sendComplaintStatusUpdateEmail({
        recipientEmail: complaint.citizenDetails.email,
        recipientName: complaint.citizenDetails?.name || 'Citizen',
        complaintId: complaint.complaintId,
        category: complaint.category,
        departmentName: officerDept,
        status: 'Resolved',
        summaryMessage: resolutionDescription.trim()
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Complaint marked as Resolved and forwarded for citizen verification.',
      data: complaint
    });
  } catch (error) {
    console.error('[resolveStaffComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to record resolution.' });
  }
};

/**
 * POST /api/staff/complaints/:id/escalate (Escalate to Senior Officer / Divisional Directorate)
 */
export const escalateStaffComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      escalationReason = 'Requires senior engineering or administrative intervention',
      escalatedTo = 'Divisional Grievance Cell / Directorate',
      expectedUpdatedAt
    } = req.body;

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    if (isStaleVersion(complaint, expectedUpdatedAt)) {
      return sendConflictResponse(res, complaint);
    }

    const previousStatus = complaint.status;
    complaint.status = 'Escalated';
    complaint.escalation = {
      isEscalated: true,
      escalatedAt: new Date(),
      escalationReason: escalationReason.trim(),
      previousStatus,
      escalatedTo: escalatedTo.trim()
    };

    const officerName = req.user?.name || 'Department Officer';
    const officerDept = req.user?.department?.name || complaint.department?.name || 'Department';

    complaint.progressUpdates.push({
      status: 'Escalated',
      message: `Grievance escalated to ${escalatedTo.trim()}. Reason: "${escalationReason.trim()}"`,
      officer: {
        name: officerName,
        department: officerDept,
        role: req.user?.designation || 'Escalation Officer'
      },
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_ESCALATED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Officer escalated ${complaint.complaintId} to ${escalatedTo}: ${escalationReason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Grievance escalated successfully.',
      data: complaint
    });
  } catch (error) {
    console.error('[escalateStaffComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to escalate complaint.' });
  }
};

/**
 * POST /api/staff/complaints/:id/request-info
 * Request additional information from the citizen (moves status to Awaiting Citizen)
 */
export const requestMoreInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A clear information request message is required.'
      });
    }

    const trimmedMsg = message.trim();
    if (trimmedMsg.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Information request message must not exceed 500 characters.'
      });
    }

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot request information for complaints outside your department.'
      });
    }

    if (['Resolved', 'Closed'].includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot request information on a ${complaint.status} complaint.`
      });
    }

    const officerName = req.user?.name || 'Department Officer';
    const officerDept = req.user?.department?.name || complaint.department?.name || 'Department';
    const officerRole = req.user?.designation || 'Grievance Officer';
    const now = new Date();

    complaint.status = 'Awaiting Citizen';
    complaint.infoRequest = {
      message: trimmedMsg,
      requestedAt: now,
      requestedBy: officerName,
      respondedAt: null,
      response: '',
      attachments: []
    };

    complaint.progressUpdates.push({
      status: 'Awaiting Citizen',
      message: `Information requested from citizen by ${officerName}: "${trimmedMsg}"`,
      officer: {
        name: officerName,
        department: officerDept,
        role: officerRole
      },
      timestamp: now
    });

    await complaint.save();

    emitComplaintEvent({
      type: 'complaint_updated',
      complaint,
      title: `Information Requested: ${complaint.complaintId}`,
      message: `${officerDept} requested additional details: ${trimmedMsg.slice(0, 90)}`
    });

    if (complaint.citizenDetails?.email) {
      sendInfoRequestEmail({
        complaintId: complaint.complaintId,
        recipientEmail: complaint.citizenDetails.email,
        recipientName: complaint.citizenDetails?.name || 'Citizen',
        departmentName: officerDept,
        officerName,
        message: trimmedMsg
      }).catch((err) => console.error('[requestMoreInfo Email Error]', err));
    }

    await AuditLog.logAction({
      action: 'INFO_REQUESTED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Officer ${officerName} requested additional info on ${complaint.complaintId}: "${trimmedMsg.substring(0, 120)}"`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Information request sent to citizen.',
      data: complaint
    });
  } catch (error) {
    console.error('[requestMoreInfo Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to send information request.' });
  }
};

/**
 * POST /api/staff/email-change-request
 * Submit an official email address update request for Super Admin approval
 */
export const submitEmailChangeRequest = async (req, res) => {
  try {
    const { requestedEmail, reason, contactPhone } = req.body;

    if (!requestedEmail || !requestedEmail.trim()) {
      return res.status(400).json({ success: false, message: 'New official email address is required.' });
    }

    if (!reason || !reason.trim() || reason.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: 'A detailed official justification reason (at least 10 characters) is required.'
      });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const normalizedNewEmail = requestedEmail.trim().toLowerCase();

    if (!emailRegex.test(normalizedNewEmail)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid official email address.' });
    }

    if (normalizedNewEmail === req.user.email.toLowerCase()) {
      return res.status(400).json({
        success: false,
        message: 'The requested new email cannot be the same as your current registered email.'
      });
    }

    // Check if new email is already taken by another registered user
    const existingUser = await User.findOne({ email: normalizedNewEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'The requested email address is already registered to another active account.'
      });
    }

    // Check if officer already has a pending request
    const existingPending = await EmailChangeRequest.findOne({
      officer: req.user._id,
      status: 'PENDING'
    });

    if (existingPending) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active email update request pending Super Admin review.',
        pendingRequest: existingPending
      });
    }

    const changeRequest = new EmailChangeRequest({
      officer: req.user._id,
      officerName: req.user.name,
      employeeId: req.user.employeeId || 'OFFICER',
      department: req.user.department || { id: '', code: '', name: 'General Directorate' },
      designation: req.user.designation || 'Grievance Redressal Officer',
      currentEmail: req.user.email,
      requestedEmail: normalizedNewEmail,
      reason: reason.trim(),
      contactPhone: contactPhone ? contactPhone.trim() : (req.user.phone || ''),
      status: 'PENDING'
    });

    const savedRequest = await changeRequest.save();

    await AuditLog.logAction({
      action: 'OFFICER_EMAIL_CHANGE_REQUESTED',
      performedBy: req.user,
      targetType: 'User',
      targetId: req.user._id,
      details: `Officer ${req.user.name} (${req.user.employeeId}) requested email update from ${req.user.email} to ${normalizedNewEmail}. Reason: ${reason.trim()}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: 'Official email change request submitted successfully. Awaiting Super Admin authorization.',
      data: savedRequest
    });
  } catch (error) {
    console.error('[submitEmailChangeRequest Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * GET /api/staff/email-change-request/status
 * Get the latest / pending email change request status for the logged-in officer
 */
export const getEmailChangeRequestStatus = async (req, res) => {
  try {
    const latestRequest = await EmailChangeRequest.findOne({ officer: req.user._id })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: latestRequest || null
    });
  } catch (error) {
    console.error('[getEmailChangeRequestStatus Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve email request status.'
    });
  }
};

/**
 * GET /api/staff/complaints/:id/version
 * Lightweight version check for real-time polling.
 */
export const getStaffComplaintVersion = async (req, res) => {
  try {
    const { id } = req.params;
    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query)
      .select('complaintId status updatedAt department.id progressUpdates')
      .lean();

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    const updates = complaint.progressUpdates || [];
    const lastUpdate = updates[updates.length - 1];

    return res.status(200).json({
      success: true,
      data: {
        complaintId: complaint.complaintId,
        status: complaint.status,
        updatedAt: complaint.updatedAt,
        updateCount: updates.length,
        lastActorName: lastUpdate?.officer?.name || ''
      }
    });
  } catch (error) {
    console.error('[getStaffComplaintVersion Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to check complaint version.' });
  }
};

/**
 * GET /api/staff/complaints/:id/related
 * Returns up to 5 complaints from the same department & category within ~500m in the last 90 days.
 */
export const getRelatedComplaints = async (req, res) => {
  try {
    const { id } = req.params;
    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query).lean();
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    const lat = Number(complaint.location?.latitude);
    const lng = Number(complaint.location?.longitude);
    if (
      complaint.location?.latitude == null ||
      complaint.location?.longitude == null ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      return res.status(200).json({ success: true, data: [] });
    }

    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const latDelta = 0.0046; // ~510m
    const lngDelta = 0.0065; // ~500m+ across India latitudes

    const candidates = await Complaint.find({
      _id: { $ne: complaint._id },
      'department.id': complaint.department?.id,
      category: complaint.category,
      createdAt: { $gte: cutoff },
      'location.latitude': { $gte: lat - latDelta, $lte: lat + latDelta },
      'location.longitude': { $gte: lng - lngDelta, $lte: lng + lngDelta }
    })
      .select('complaintId status createdAt location.latitude location.longitude')
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    const related = candidates
      .map((item) => {
        const dist = haversineMeters(
          lat,
          lng,
          Number(item.location?.latitude),
          Number(item.location?.longitude)
        );
        return {
          complaintId: item.complaintId,
          status: item.status,
          createdAt: item.createdAt,
          distanceMeters: Math.round(dist)
        };
      })
      .filter((item) => Number.isFinite(item.distanceMeters) && item.distanceMeters <= 500)
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 5);

    return res.status(200).json({ success: true, data: related });
  } catch (error) {
    console.error('[getRelatedComplaints Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve related complaints.' });
  }
};

/**
 * POST /api/staff/complaints/:id/translate
 * Translates original citizen description to English and caches it on the complaint.
 */
export const translateComplaintText = async (req, res) => {
  try {
    const { id } = req.params;
    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    if (complaint.translatedText) {
      return res.status(200).json({
        success: true,
        data: {
          translatedText: complaint.translatedText,
          translatedAt: complaint.translatedAt,
          cached: true
        }
      });
    }

    const result = await aiService.translateToEnglish(complaint.description);
    const now = new Date();
    complaint.translatedText = result.translatedText || complaint.description;
    complaint.translatedAt = now;
    await complaint.save();

    return res.status(200).json({
      success: true,
      data: {
        translatedText: complaint.translatedText,
        translatedAt: complaint.translatedAt,
        cached: false,
        fallback: Boolean(result.fallback)
      }
    });
  } catch (error) {
    console.error('[translateComplaintText Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to translate complaint text.' });
  }
};

/**
 * POST /api/staff/complaints/:id/ai-draft
 * Generate a smart officer reply, resolution summary, or personal follow-up note
 */
export const generateAiDraft = async (req, res) => {
  try {
    const { id } = req.params;
    const { draftType = 'reply' } = req.body || {};

    const complaint = await Complaint.findOne({ complaintId: id.toUpperCase() });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    const loc = complaint.location?.address || 'the reported site';
    const cat = complaint.category || 'grievance';
    const dept = complaint.department?.name || 'our department';
    const citizen = complaint.citizenDetails?.name || 'Citizen';

    let fallbackDraft = '';
    if (draftType === 'resolve') {
      fallbackDraft = `Field inspection and remedial work for the ${cat} issue at ${loc} have been completed by ${dept}. The site has been verified safe and restored to normal operating condition.`;
    } else if (draftType === 'internal') {
      fallbackDraft = `Internal review (${complaint.complaintId}): Follow up with field team regarding ${cat} at ${loc}. Verify photographic evidence and site clearance before closing.`;
    } else {
      fallbackDraft = `Dear ${citizen}, our ${dept} field team has reviewed your ${cat} report at ${loc} and initiated on-site inspection. We will update you with completion proof shortly.`;
    }

    let draft = fallbackDraft;
    let usedFallback = true;

    try {
      const prompt =
        draftType === 'resolve'
          ? `Write a concise 2-sentence official government resolution report (no placeholders) for a resolved ${cat} complaint at "${loc}" handled by ${dept}. Issue: "${complaint.translatedText || complaint.description}".`
          : draftType === 'internal'
            ? `Write a concise 2-sentence internal officer follow-up note for ${complaint.complaintId} (${cat} at "${loc}").`
            : `Write a polite, concise 2-sentence public update from ${dept} to citizen ${citizen} regarding their ${cat} complaint at "${loc}". Issue: "${complaint.translatedText || complaint.description}".`;

      if (typeof aiService?.generateText === 'function') {
        const aiText = await aiService.generateText(prompt);
        if (aiText && aiText.trim().length > 15) {
          draft = aiText.trim();
          usedFallback = false;
        }
      }
    } catch {
      // Use deterministic fallback
    }

    return res.status(200).json({
      success: true,
      data: { draft, draftType, fallback: usedFallback }
    });
  } catch (error) {
    console.error('[generateAiDraft Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to generate AI draft.' });
  }
};

/**
 * POST /api/staff/complaints/:id/transfer
 * Transfer a complaint to another department (and optional officer) with audit trail
 */
export const transferComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { departmentId, reason } = req.body || {};

    if (!departmentId || !reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Target department and transfer reason are required.'
      });
    }

    const complaint = await Complaint.findOne({ complaintId: id.toUpperCase() });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (req.user.role === 'EMPLOYEE' && complaint.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Department mismatch.' });
    }

    const targetDept = getDepartmentById(departmentId);
    if (!targetDept || targetDept.id === complaint.department?.id) {
      return res.status(400).json({
        success: false,
        message: 'Please choose a different target department.'
      });
    }

    const prevDeptName = complaint.department?.name || 'Previous Department';

    // Staff officers submit a transfer request for Super Admin approval; Super Admin executes immediately.
    if (req.user.role !== 'SUPER_ADMIN') {
      if (complaint.pendingTransfer?.status === 'PENDING') {
        return res.status(400).json({
          success: false,
          message: `A transfer request to ${complaint.pendingTransfer.toDepartment?.name || 'another department'} is already pending Super Admin approval.`
        });
      }

      const now = new Date();
      complaint.pendingTransfer = {
        status: 'PENDING',
        fromDepartment: {
          id: complaint.department?.id || '',
          code: complaint.department?.code || '',
          name: prevDeptName
        },
        toDepartment: {
          id: targetDept.id,
          code: targetDept.code,
          name: targetDept.name
        },
        reason: String(reason).trim(),
        requestedBy: {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          designation: req.user.designation || 'Officer'
        },
        requestedAt: now
      };

      complaint.progressUpdates.push({
        status: complaint.status,
        message: `Department transfer to ${targetDept.name} requested (pending Super Admin approval). Reason: ${String(reason).trim()}`,
        visibility: 'internal',
        officer: {
          id: req.user._id,
          name: req.user.name,
          department: prevDeptName,
          role: req.user.designation || 'Officer'
        },
        timestamp: now
      });

      const saved = await complaint.save();

      await AuditLog.logAction({
        action: 'COMPLAINT_TRANSFER_REQUESTED',
        performedBy: req.user,
        targetType: 'Complaint',
        targetId: saved.complaintId,
        details: `Officer requested transfer of ${saved.complaintId} from ${prevDeptName} to ${targetDept.name}. Reason: ${String(reason).trim()}`,
        ipAddress: req.ip
      });

      return res.status(200).json({
        success: true,
        pendingApproval: true,
        message: `Transfer request to ${targetDept.name} sent for Super Admin approval.`,
        data: saved
      });
    }

    complaint.department = {
      id: targetDept.id,
      code: targetDept.code,
      name: targetDept.name
    };
    complaint.assignedOfficer = undefined;
    complaint.pendingTransfer = {
      status: 'APPROVED',
      fromDepartment: {
        id: complaint.department?.id || '',
        code: complaint.department?.code || '',
        name: prevDeptName
      },
      toDepartment: {
        id: targetDept.id,
        code: targetDept.code,
        name: targetDept.name
      },
      reason: String(reason).trim(),
      reviewedBy: req.user._id,
      reviewedByName: req.user.name || 'Super Administrator',
      reviewedAt: new Date()
    };
    complaint.progressUpdates.push({
      status: complaint.status,
      message: `Transferred from ${prevDeptName} to ${targetDept.name}. Reason: ${String(reason).trim()}`,
      officer: {
        id: req.user._id,
        name: req.user.name,
        department: prevDeptName,
        role: req.user.designation || 'Officer'
      },
      timestamp: new Date()
    });

    const saved = await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_TRANSFERRED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: saved.complaintId,
      details: `Transferred ${saved.complaintId} from ${prevDeptName} to ${targetDept.name}. Reason: ${String(reason).trim()}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Complaint transferred to ${targetDept.name}.`,
      data: saved
    });
  } catch (error) {
    console.error('[transferComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to transfer complaint.' });
  }
};

/**
 * POST /api/staff/complaints/:id/link-duplicate
 * Link a duplicate child complaint to this parent complaint
 */
export const linkDuplicateComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { childComplaintId } = req.body;
    const cleanChildId = String(childComplaintId || '').trim().toUpperCase();

    if (!cleanChildId) {
      return res.status(400).json({ success: false, message: 'Duplicate complaint ID is required.' });
    }

    const parent = await Complaint.findOne({ complaintId: id });
    if (!parent) {
      return res.status(404).json({ success: false, message: 'Primary complaint not found.' });
    }
    if (req.user.role !== 'SUPER_ADMIN' && parent.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: outside your department.' });
    }
    if (parent.complaintId === cleanChildId) {
      return res.status(400).json({ success: false, message: 'Cannot link a complaint to itself.' });
    }

    const child = await Complaint.findOne({ complaintId: cleanChildId });
    if (!child) {
      return res.status(404).json({ success: false, message: `Complaint ${cleanChildId} not found.` });
    }
    if (req.user.role !== 'SUPER_ADMIN' && child.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: `Complaint ${cleanChildId} belongs to another department.` });
    }
    if (['Resolved', 'Closed'].includes(child.status)) {
      return res.status(400).json({ success: false, message: `Complaint ${cleanChildId} is already ${child.status}.` });
    }
    if (child.parentComplaintId && child.parentComplaintId !== parent.complaintId) {
      return res.status(400).json({ success: false, message: `${cleanChildId} is already linked to ${child.parentComplaintId}.` });
    }

    const now = new Date();
    const officerInfo = {
      id: req.user._id,
      name: req.user.name,
      department: req.user.department?.name || 'Department',
      role: req.user.designation || 'Officer'
    };

    if (!Array.isArray(parent.linkedChildIds)) parent.linkedChildIds = [];
    if (!parent.linkedChildIds.includes(child.complaintId)) {
      parent.linkedChildIds.push(child.complaintId);
      parent.progressUpdates.push({
        status: parent.status,
        message: `Linked duplicate case ${child.complaintId} under this primary grievance.`,
        officer: officerInfo,
        timestamp: now
      });
    }

    child.parentComplaintId = parent.complaintId;
    child.progressUpdates.push({
      status: child.status,
      message: `Linked as a duplicate of primary grievance ${parent.complaintId}. Updates and resolution will sync automatically.`,
      officer: officerInfo,
      timestamp: now
    });

    await Promise.all([parent.save(), child.save()]);

    await AuditLog.logAction({
      action: 'COMPLAINT_LINKED_DUPLICATE',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: parent.complaintId,
      details: `Linked duplicate ${child.complaintId} to primary case ${parent.complaintId}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Linked ${child.complaintId} as a duplicate of ${parent.complaintId}.`,
      data: parent
    });
  } catch (error) {
    console.error('[linkDuplicateComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to link duplicate complaint.' });
  }
};

/**
 * POST /api/staff/complaints/:id/unlink-duplicate
 * Unlink a previously linked duplicate child complaint from this parent complaint
 */
export const unlinkDuplicateComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { childComplaintId } = req.body;
    const cleanChildId = String(childComplaintId || '').trim().toUpperCase();

    if (!cleanChildId) {
      return res.status(400).json({ success: false, message: 'Duplicate complaint ID is required.' });
    }

    const parent = await Complaint.findOne({ complaintId: id.toUpperCase() });
    if (!parent) {
      return res.status(404).json({ success: false, message: 'Primary complaint not found.' });
    }
    if (req.user.role !== 'SUPER_ADMIN' && parent.department?.id !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: outside your department.' });
    }

    parent.linkedChildIds = (parent.linkedChildIds || []).filter((cid) => cid !== cleanChildId);

    const now = new Date();
    const officerInfo = {
      id: req.user._id,
      name: req.user.name,
      department: req.user.department?.name || 'Department',
      role: req.user.designation || 'Officer'
    };

    parent.progressUpdates.push({
      status: parent.status,
      message: `Unlinked duplicate case ${cleanChildId} from this primary grievance.`,
      visibility: 'internal',
      officer: officerInfo,
      timestamp: now
    });

    const child = await Complaint.findOne({ complaintId: cleanChildId });
    if (child && child.parentComplaintId === parent.complaintId) {
      child.parentComplaintId = null;
      child.progressUpdates.push({
        status: child.status,
        message: `Unlinked from primary grievance ${parent.complaintId}.`,
        visibility: 'internal',
        officer: officerInfo,
        timestamp: now
      });
      await child.save();
    }

    await parent.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_UNLINKED_DUPLICATE',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: parent.complaintId,
      details: `Unlinked duplicate ${cleanChildId} from primary case ${parent.complaintId}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Unlinked ${cleanChildId} from ${parent.complaintId}.`,
      data: parent
    });
  } catch (error) {
    console.error('[unlinkDuplicateComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to unlink duplicate complaint.' });
  }
};

/**
 * GET /api/staff/transfer-requests
 * List department transfer requests (outgoing or incoming) for the officer's department
 */
export const getStaffTransferRequests = async (req, res) => {
  try {
    const status = String(req.query.status || 'ALL').toUpperCase();
    const filter = {
      'pendingTransfer.status':
        status === 'ALL' ? { $in: ['PENDING', 'APPROVED', 'REJECTED'] } : status
    };

    if (req.user.role === 'EMPLOYEE' && req.user.department?.id) {
      filter.$or = [
        { 'pendingTransfer.fromDepartment.id': req.user.department.id },
        { 'pendingTransfer.toDepartment.id': req.user.department.id }
      ];
    }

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
    console.error('[getStaffTransferRequests Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch transfer requests.' });
  }
};

/**
 * GET /api/staff/templates
 * Get saved response templates for the officer's department
 */
export const getDepartmentTemplates = async (req, res) => {
  try {
    const deptId = req.query.departmentId || req.user.department?.id || 'general';
    const templates = await DepartmentTemplate.find({ departmentId: deptId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.status(200).json({ success: true, data: templates });
  } catch (error) {
    console.error('[getDepartmentTemplates Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load templates.' });
  }
};

/**
 * POST /api/staff/templates
 * Save a new reusable response template for the officer's department
 */
export const createDepartmentTemplate = async (req, res) => {
  try {
    const deptId = req.user.department?.id || req.body?.departmentId || 'general';
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    const tabType = ['update', 'resolve', 'internal'].includes(req.body?.tabType)
      ? req.body.tabType
      : 'update';

    if (!title || !body) {
      return res.status(400).json({ success: false, message: 'Template title and body are required.' });
    }

    const created = await DepartmentTemplate.create({
      departmentId: deptId,
      title,
      body,
      tabType,
      createdBy: req.user._id,
      createdByName: req.user.name || 'Officer'
    });

    return res.status(201).json({ success: true, message: 'Template saved.', data: created });
  } catch (error) {
    console.error('[createDepartmentTemplate Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to save template.' });
  }
};

/**
 * DELETE /api/staff/templates/:templateId
 */
export const deleteDepartmentTemplate = async (req, res) => {
  try {
    const { templateId } = req.params;
    const tpl = await DepartmentTemplate.findById(templateId);
    if (!tpl) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }
    if (req.user.role !== 'SUPER_ADMIN' && tpl.departmentId !== req.user.department?.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: outside your department.' });
    }
    await tpl.deleteOne();
    return res.status(200).json({ success: true, message: 'Template deleted.' });
  } catch (error) {
    console.error('[deleteDepartmentTemplate Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to delete template.' });
  }
};

