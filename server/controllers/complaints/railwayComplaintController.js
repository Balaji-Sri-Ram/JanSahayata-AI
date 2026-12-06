import { Complaint } from "../../models/Complaint.js";
import { AuditLog } from "../../models/AuditLog.js";
import { getFileUrl, buildComplaintQuery, canAccessRailwayDepartment } from "./complaintHelpers.js";

/**
 * ==========================================
 * RAILWAY / BACKWARD COMPATIBILITY CONTROLLERS
 * ==========================================
 */
export const getRailwayComplaints = async (req, res) => {
  try {
    if (!canAccessRailwayDepartment(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Railway Department officers or Super Admin can access these grievances.'
      });
    }
    const { status, urgency, category, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const filter = { 'department.id': 'railway' };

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

    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const complaints = await Complaint.find(filter).sort(sort);

    return res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints
    });
  } catch (error) {
    console.error('[getRailwayComplaints Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

export const getRailwayComplaintById = async (req, res) => {
  if (!canAccessRailwayDepartment(req.user)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Only Railway Department officers or Super Admin can access these grievances.'
    });
  }
  return getComplaintById(req, res);
};

export const updateRailwayStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message } = req.body;

    const validStatuses = ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Resolved', 'Disputed', 'Escalated', 'Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status provided' });
    }

    const query = buildComplaintQuery(id);
    if (!query) return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessRailwayDepartment(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only act on complaints of your own department.'
      });
    }

    const officerName = req.user?.name || 'Railway Officer';
    const officerRole = req.user?.designation || 'Station Superintendent';

    complaint.status = status;
    complaint.progressUpdates.push({
      status,
      message: message || `Status updated to ${status} by Railway Officer.`,
      officer: {
        name: officerName,
        department: 'Railway Department',
        role: officerRole
      },
      timestamp: new Date()
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: `Status updated to ${status}`,
      data: complaint
    });
  } catch (error) {
    console.error('[updateRailwayStatus Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

export const addRailwayProgressUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Progress message is required' });
    }

    const progressMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = buildComplaintQuery(id);
    if (!query) return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessRailwayDepartment(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only act on complaints of your own department.'
      });
    }

    const officerName = req.user?.name || 'Railway Officer';
    const officerRole = req.user?.designation || 'Field Engineer';

    const newStatus = status || complaint.status;
    complaint.status = newStatus;

    complaint.progressUpdates.push({
      status: newStatus,
      message: message.trim(),
      officer: {
        name: officerName,
        department: 'Railway Department',
        role: officerRole
      },
      media: progressMedia,
      timestamp: new Date()
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Progress update logged successfully',
      data: complaint
    });
  } catch (error) {
    console.error('[addRailwayProgressUpdate Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

export const resolveRailwayComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionDescription } = req.body;

    if (!resolutionDescription || !resolutionDescription.trim()) {
      return res.status(400).json({ success: false, message: 'Resolution description is required' });
    }

    const resolutionMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = buildComplaintQuery(id);
    if (!query) return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessRailwayDepartment(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only act on complaints of your own department.'
      });
    }

    const officerName = req.user?.name || 'Railway Officer';
    const officerRole = req.user?.designation || 'Divisional Engineer';

    complaint.status = 'Resolved';
    complaint.resolution = {
      notes: resolutionDescription.trim(),
      resolvedAt: new Date(),
      officer: `${officerName} (${officerRole})`,
      media: resolutionMedia
    };

    complaint.progressUpdates.push({
      status: 'Resolved',
      message: `Work completed: "${resolutionDescription.trim()}". Awaiting citizen resolution verification.`,
      officer: {
        name: officerName,
        department: 'Railway Department',
        role: officerRole
      },
      media: resolutionMedia,
      timestamp: new Date()
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Complaint marked as Resolved and sent for citizen verification',
      data: complaint
    });
  } catch (error) {
    console.error('[resolveRailwayComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

export const escalateRailwayComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      escalationReason = 'Requires senior divisional engineering intervention',
      escalatedTo = 'Divisional Railway Manager (DRM) Grievance Cell'
    } = req.body;

    const query = buildComplaintQuery(id);
    if (!query) return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessRailwayDepartment(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only act on complaints of your own department.'
      });
    }

    const officerName = req.user?.name || 'Railway Officer';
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
      message: `Complaint escalated to ${escalatedTo}. Reason: "${escalationReason}"`,
      officer: {
        name: officerName,
        department: 'Railway Department',
        role: 'Escalations Officer'
      },
      timestamp: new Date()
    });

    await complaint.save();

    return res.status(200).json({
      success: true,
      message: 'Complaint escalated successfully',
      data: complaint
    });
  } catch (error) {
    console.error('[escalateRailwayComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

export const getRailwayDashboardStats = async (req, res) => {
  try {
    if (!canAccessRailwayDepartment(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Railway Department officers or Super Admin can access these statistics.'
      });
    }
    const filter = { 'department.id': 'railway' };

    const [
      total,
      submitted,
      underReview,
      inProgress,
      resolved,
      disputed,
      escalated,
      closed,
      urgentCritical,
      recentComplaints
    ] = await Promise.all([
      Complaint.countDocuments(filter),
      Complaint.countDocuments({ ...filter, status: 'Submitted' }),
      Complaint.countDocuments({ ...filter, status: 'Under Review' }),
      Complaint.countDocuments({ ...filter, status: 'In Progress' }),
      Complaint.countDocuments({ ...filter, status: 'Resolved' }),
      Complaint.countDocuments({ ...filter, status: 'Disputed' }),
      Complaint.countDocuments({ ...filter, status: 'Escalated' }),
      Complaint.countDocuments({ ...filter, status: 'Closed' }),
      Complaint.countDocuments({ ...filter, urgency: { $in: ['High', 'Critical'] }, status: { $nin: ['Resolved', 'Closed'] } }),
      Complaint.find(filter).sort({ createdAt: -1 }).limit(6)
    ]);

    const categoryStats = await Complaint.aggregate([
      { $match: filter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    return res.status(200).json({
      success: true,
      data: {
        counts: {
          total,
          submitted,
          underReview,
          inProgress,
          resolved,
          disputed,
          escalated,
          closed,
          urgentCritical
        },
        categoryStats,
        recentComplaints
      }
    });
  } catch (error) {
    console.error('[getRailwayDashboardStats Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};
