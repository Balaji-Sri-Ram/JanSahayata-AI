import { Complaint } from "../../models/Complaint.js";


// Helper to format relative upload URLs
export const getFileUrl = (req, file) => {
  if (!file) return null;
  let subfolder = 'images';
  if (file.mimetype.startsWith('video/')) subfolder = 'videos';
  else if (file.mimetype.startsWith('audio/')) subfolder = 'audio';
  return `/uploads/${subfolder}/${file.filename}`;
};

// Helper to build safe complaint lookup query by complaintId or ObjectId
export const buildComplaintQuery = (id) => {
  if (!id || typeof id !== 'string') return null;
  if (id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')) {
    return { complaintId: id };
  }
  if (/^[0-9a-fA-F]{24}$/.test(id)) {
    return { _id: id };
  }
  return null;
};

// Helper to verify complaint access (owner, department officer, or SUPER_ADMIN)
export const canAccessComplaint = (complaint, user) => {
  if (!complaint || !user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'EMPLOYEE') {
    return Boolean(user.department?.id && complaint.department?.id === user.department.id);
  }
  return Boolean(
    String(complaint.citizenId) === String(user._id) ||
    (user.email && complaint.citizenDetails?.email && user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase())
  );
};

// Helper to verify railway department access for staff/admin routes
export const canAccessRailwayDepartment = (user, complaint = null) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'EMPLOYEE') {
    if (user.department?.id !== 'railway') return false;
    if (complaint && complaint.department?.id !== 'railway') return false;
    return true;
  }
  return false;
};


// Helper: locate complaint by complaintId or ObjectId and validate ownership + pre-Accepted status
export const findEditableComplaintForCitizen = async (id, user) => {
  const query = buildComplaintQuery(id);
  if (!query) {
    return { status: 400, message: 'Invalid complaint identifier' };
  }

  const complaint = await Complaint.findOne(query);
  if (!complaint) {
    return { status: 404, message: 'Complaint not found' };
  }

  const isOwner = Boolean(
    user &&
    (
      String(complaint.citizenId) === String(user._id) ||
      (user.email && complaint.citizenDetails?.email && user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase())
    )
  );
  if (!isOwner) {
    return { status: 403, message: 'You are not authorized to modify this complaint' };
  }

  if (!['Submitted', 'Under Review'].includes(complaint.status)) {
    return {
      status: 400,
      message: 'This complaint can no longer be edited or deleted once it reaches Accepted or later stages.'
    };
  }

  return { complaint };
};

// Strip internal staff-only notes and investigation fields from citizen/public responses
export const sanitizeComplaintForCitizen = (complaintDoc) => {
  if (!complaintDoc) return complaintDoc;
  const obj = typeof complaintDoc.toObject === 'function' ? complaintDoc.toObject() : { ...complaintDoc };
  if (Array.isArray(obj.progressUpdates)) {
    obj.progressUpdates = obj.progressUpdates.filter((u) => u?.visibility !== 'internal');
  }
  delete obj.investigationNotes;
  return obj;
};
