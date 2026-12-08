import { Complaint } from "../../models/Complaint.js";
import { buildComplaintQuery } from "./complaintHelpers.js";

const GENERIC_ADDRESSES = new Set(['civic premises', 'public premises', 'n/a', 'unknown']);

const sanitizePublicProgressMessage = (message = '', complaintAddress = '') => {
  let sanitized = String(message || '');
  // Strip email addresses
  sanitized = sanitized.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[redacted email]');
  // Strip phone numbers (10+ digits, preserving complaint IDs like JNS-2026-000001)
  sanitized = sanitized.replace(/(\+?\d[\d\s().-]{8,}\d)/g, (match) => {
    const digits = match.replace(/\D/g, '');
    return digits.length >= 10 ? '[redacted phone]' : match;
  });
  // Strip literal complaint address if non-generic
  const trimmedAddr = typeof complaintAddress === 'string' ? complaintAddress.trim() : '';
  if (trimmedAddr.length >= 5 && !GENERIC_ADDRESSES.has(trimmedAddr.toLowerCase())) {
    const escaped = trimmedAddr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    sanitized = sanitized.replace(new RegExp(escaped, 'gi'), '[redacted address]');
  }
  // Strip common labeled or street-style addresses
  sanitized = sanitized.replace(/(?:address|addr|location)\s*:\s*[^.;\n]+/gi, '[redacted address]');
  sanitized = sanitized.replace(
    /\b\d{1,5}\s+[A-Za-z0-9\s]{2,30}\b(?:street|st|road|rd|lane|ln|avenue|ave|marg|nagar|colony|sector|block)\b[^.;\n]*/gi,
    '[redacted address]'
  );
  return sanitized;
};

// GET /api/complaints/track/:id (Public tracking - minimal non-PII fields only)
export const trackComplaintPublic = async (req, res) => {
  try {
    const { id } = req.params;
    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query)
      .select(
        'complaintId status department category subCategory urgency description generatedProblemStatement aiGeneratedDescription location attachments resolution proofVerification slaDueAt slaDeadline verification citizenFeedback progressUpdates createdAt updatedAt'
      )
      .lean();

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    const timeline = (complaint.progressUpdates || [])
      .filter((u) => u?.visibility !== 'internal')
      .map((u) => ({
        status: u.status,
        message: sanitizePublicProgressMessage(u.message, complaint.location?.address),
        timestamp: u.timestamp,
        officer: {
          department: u.officer?.department || complaint.department?.name || '',
          role: u.officer?.role || ''
        }
      }));

    return res.status(200).json({
      success: true,
      data: {
        complaintId: complaint.complaintId,
        status: complaint.status,
        department: complaint.department,
        category: complaint.category,
        subCategory: complaint.subCategory,
        urgency: complaint.urgency,
        description: complaint.description,
        generatedProblemStatement: complaint.generatedProblemStatement,
        aiGeneratedDescription: complaint.aiGeneratedDescription,
        location: complaint.location,
        attachments: complaint.attachments,
        resolution: complaint.resolution,
        proofVerification: complaint.proofVerification,
        slaDueAt: complaint.slaDueAt,
        slaDeadline: complaint.slaDeadline,
        verification: complaint.verification,
        citizenFeedback: complaint.citizenFeedback,
        progressUpdates: timeline,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt
      }
    });
  } catch (error) {
    console.error('[trackComplaintPublic Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

