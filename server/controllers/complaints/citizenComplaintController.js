import { Complaint } from "../../models/Complaint.js";
import { User } from "../../models/User.js";
import { aiService } from "../../services/ai/aiService.js";
import { getDepartmentById, getAllDepartmentsList } from "../../config/departments.js";
import { AuditLog } from "../../models/AuditLog.js";
import { sendComplaintConfirmationEmail, sendInfoResponseNotificationEmail } from "../../services/emailService.js";
import { emitComplaintEvent } from "../../services/realtimeService.js";
import {
  getFileUrl,
  buildComplaintQuery,
  canAccessComplaint,
  findEditableComplaintForCitizen,
  sanitizeComplaintForCitizen
} from "./complaintHelpers.js";

/**
 * ==========================================
 * CITIZEN CONTROLLERS
 * ==========================================
 */

// POST /api/complaints
export const createComplaint = async (req, res) => {
  try {
    const {
      description,
      aiGeneratedDescription,
      generatedProblemStatement,
      category,
      departmentId = 'railway',
      urgency,
      locationAddress,
      latitude,
      longitude,
      citizenName,
      citizenEmail,
      citizenPhone
    } = req.body;

    // Process file attachments
    const images = req.files?.images?.map(f => getFileUrl(req, f)) || [];
    const videos = req.files?.video?.map(f => getFileUrl(req, f)) || [];
    const audio = req.files?.audio?.map(f => getFileUrl(req, f)) || [];
    const audioDiskPath = req.files?.audio?.[0]?.path || null;
    const audioMimeType = req.files?.audio?.[0]?.mimetype || null;

    let finalDescription = description?.trim() || '';

    // If description is empty but an audio recording was provided, transcribe via Whisper automatically
    if (!finalDescription && audioDiskPath) {
      try {
        const transcription = await aiService.transcribeAudio(audioDiskPath, audioMimeType);
        if (transcription?.text) {
          finalDescription = transcription.text;
        }
      } catch (err) {
        console.warn('[createComplaint] Automatic Whisper audio transcription failed:', err.message);
      }
    }

    if (!finalDescription && !category) {
      return res.status(400).json({
        success: false,
        message: 'Description (or voice note recording) and category are required'
      });
    }

    if (!finalDescription) {
      finalDescription = `Voice grievance report regarding ${category} filed by citizen.`;
    }

    if (finalDescription.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Description must not exceed 3000 characters.'
      });
    }

    const dept = getDepartmentById(departmentId);

    // Prevent exact duplicate open complaint by the same logged-in citizen
    if (req.user) {
      const ownOpenComplaints = await Complaint.find({
        $or: [
          { citizenId: String(req.user._id) },
          ...(req.user.email ? [{ 'citizenDetails.email': req.user.email.toLowerCase() }] : [])
        ],
        'department.id': dept.id,
        category,
        status: { $nin: ['Closed', 'Resolved'] }
      })
        .select('complaintId status description generatedProblemStatement location')
        .lean();

      const normInputDesc = normalizeMatchText(finalDescription);
      const normInputAddr = normalizeMatchText(locationAddress || '');
      const hasInputCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));

      const exactDup = ownOpenComplaints.find((existing) => {
        const normExistingDesc = normalizeMatchText(existing.description || '');
        if (!normInputDesc || normInputDesc !== normExistingDesc) return false;
        if (hasInputCoords && existing.location?.latitude != null && existing.location?.longitude != null) {
          const dist = haversineMeters(
            Number(latitude),
            Number(longitude),
            Number(existing.location.latitude),
            Number(existing.location.longitude)
          );
          if (dist <= 100) return true;
        }
        const normExistingAddr = normalizeMatchText(existing.location?.address || '');
        return Boolean(normInputAddr && normExistingAddr && normInputAddr === normExistingAddr);
      });

      if (exactDup) {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_COMPLAINT',
          message: `You have already raised this complaint (${exactDup.complaintId} — Status: ${exactDup.status}).`,
          existingComplaint: {
            complaintId: exactDup.complaintId,
            status: exactDup.status
          }
        });
      }
    }

    // Generate dynamic complaint ID in JNS-YYYY-XXXXXX format
    const complaintId = await Complaint.generateComplaintId('JNS');

    // Run AI pipeline
    const aiPipelineResult = await aiService.processGrievancePipeline({
      description: finalDescription,
      category,
      location: locationAddress,
      imageFilenames: images,
      audioFilename: audio[0] || null,
      audioFilePath: audioDiskPath
    });

    const finalProblemStatement = (generatedProblemStatement && generatedProblemStatement.trim() !== '')
      ? generatedProblemStatement.trim()
      : (aiGeneratedDescription && aiGeneratedDescription.trim() !== '')
      ? aiGeneratedDescription.trim()
      : aiPipelineResult.aiGeneratedDescription;

    const finalUrgency = urgency || aiPipelineResult.suggestedUrgency || 'Medium';

    const finalCitizenId = req.user ? String(req.user._id) : 'CITIZEN-GUEST';
    const finalCitizenDetails = req.user
      ? {
          name: req.user.name || 'Citizen',
          email: req.user.email || '',
          phone: req.user.phone || ''
        }
      : {
          name: (typeof citizenName === 'string' && citizenName.trim()) ? citizenName.trim().slice(0, 120) : 'Citizen (Emergency)',
          email: (typeof citizenEmail === 'string' && citizenEmail.trim()) ? citizenEmail.trim().toLowerCase().slice(0, 254) : '',
          phone: (typeof citizenPhone === 'string' && citizenPhone.trim()) ? citizenPhone.trim().slice(0, 20) : ''
        };

    const newComplaint = new Complaint({
      complaintId,
      citizenId: finalCitizenId,
      citizenDetails: finalCitizenDetails,
      description: finalDescription,
      generatedProblemStatement: finalProblemStatement,
      aiGeneratedDescription: finalProblemStatement,
      category,
      department: {
        id: dept.id,
        code: dept.code,
        name: dept.name
      },
      urgency: finalUrgency,
      location: {
        address: locationAddress || 'Civic Premises',
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null
      },
      attachments: {
        images,
        videos,
        audio
      },
      evidence: images.map(url => ({ url, type: 'image', caption: 'Citizen Evidence' })),
      aiAnalysis: aiPipelineResult.aiAnalysis,
      status: 'Submitted',
      progressUpdates: [
        {
          status: 'Submitted',
          message: `Complaint registered in JanSahayata platform and dispatched to ${dept.name}.`,
          officer: {
            name: 'JanSahayata Ingestion Service',
            department: dept.name,
            role: 'Automated Dispatch'
          },
          timestamp: new Date()
        }
      ]
    });

    const savedComplaint = await newComplaint.save();

    emitComplaintEvent({
      type: 'complaint_created',
      complaint: savedComplaint,
      title: `New Grievance ${savedComplaint.complaintId}`,
      message: `${savedComplaint.category} reported to ${dept.name}`,
      notifyCitizen: false
    });

    await AuditLog.logAction({
      action: 'COMPLAINT_SUBMITTED',
      performedBy: req.user || { name: finalCitizenDetails.name, email: finalCitizenDetails.email, role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: savedComplaint.complaintId,
      details: `Complaint submitted: ${savedComplaint.complaintId} in ${dept.name} (${category})`,
      ipAddress: req.ip
    });

    // If citizen email is provided, send official tracking confirmation email asynchronously
    if (finalCitizenDetails.email && finalCitizenDetails.email.includes('@')) {
      sendComplaintConfirmationEmail({
        complaintId: savedComplaint.complaintId,
        recipientEmail: finalCitizenDetails.email,
        recipientName: finalCitizenDetails.name || 'Citizen',
        departmentName: dept.name,
        category,
        description,
        address: locationAddress || 'Civic Premises',
        urgency: finalUrgency,
        portalUrl: process.env.CLIENT_URL || 'http://localhost:5173'
      }).catch(err => console.error('[sendComplaintConfirmationEmail async error]', err.message));
    }

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully',
      data: savedComplaint
    });
  } catch (error) {
    console.error('[createComplaint Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

// GET /api/complaints/citizen/:citizenId
export const getComplaintsByCitizen = async (req, res) => {
  try {
    const { citizenId } = req.params;
    const isSuperAdmin = req.user.role === 'SUPER_ADMIN';
    const targetCitizenId = (isSuperAdmin && citizenId && citizenId !== 'current')
      ? citizenId
      : String(req.user._id);

    const queryConditions = [{ citizenId: targetCitizenId }];
    if (!isSuperAdmin || targetCitizenId === String(req.user._id)) {
      if (req.user?.email) {
        queryConditions.push({ 'citizenDetails.email': req.user.email.toLowerCase() });
      }
    }

    const complaints = await Complaint.find({
      $or: queryConditions
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints.map(sanitizeComplaintForCitizen)
    });
  } catch (error) {
    console.error('[getComplaintsByCitizen Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};


// PUT /api/complaints/:id
export const updateComplaintByCitizen = async (req, res) => {
  try {
    const { id } = req.params;
    const { description, category, urgency, locationAddress } = req.body;

    const { complaint, status: errStatus, message: errMsg } = await findEditableComplaintForCitizen(id, req.user);
    if (!complaint) {
      return res.status(errStatus).json({ success: false, message: errMsg });
    }

    const cleanDescription = description?.trim();
    if (!cleanDescription) {
      return res.status(400).json({ success: false, message: 'Problem description is required' });
    }

    const validUrgencies = ['Low', 'Medium', 'High', 'Critical'];
    const cleanUrgency = validUrgencies.includes(urgency) ? urgency : complaint.urgency;
    const cleanCategory = category?.trim() || complaint.category;
    const cleanAddress = locationAddress?.trim() || complaint.location?.address || 'Civic Premises';

    complaint.description = cleanDescription;
    complaint.category = cleanCategory;
    complaint.urgency = cleanUrgency;
    complaint.location = {
      ...complaint.location,
      address: cleanAddress
    };

    try {
      const aiResult = await aiService.analyzeWithLLM({
        description: cleanDescription,
        category: cleanCategory,
        location: cleanAddress
      });
      if (aiResult?.structuredProblemStatement) {
        complaint.generatedProblemStatement = aiResult.structuredProblemStatement;
        complaint.aiGeneratedDescription = aiResult.structuredProblemStatement;
      }
    } catch (aiErr) {
      console.warn('[updateComplaintByCitizen] AI refresh fallback:', aiErr.message);
      complaint.generatedProblemStatement = cleanDescription;
      complaint.aiGeneratedDescription = cleanDescription;
    }

    complaint.progressUpdates.push({
      status: complaint.status,
      message: 'Citizen updated complaint details prior to department acceptance.',
      officer: {
        name: req.user?.name || complaint.citizenDetails?.name || 'Citizen',
        department: complaint.department?.name || 'Citizen Self-Service',
        role: 'Citizen Update'
      },
      timestamp: new Date()
    });

    const saved = await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_UPDATED',
      performedBy: req.user || { name: complaint.citizenDetails?.name || 'Citizen', role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: saved.complaintId,
      details: `Citizen edited complaint ${saved.complaintId} while in "${saved.status}" stage.`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint updated successfully',
      data: sanitizeComplaintForCitizen(saved)
    });
  } catch (error) {
    console.error('[updateComplaintByCitizen Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// DELETE /api/complaints/:id
export const deleteComplaintByCitizen = async (req, res) => {
  try {
    const { id } = req.params;
    const { complaint, status: errStatus, message: errMsg } = await findEditableComplaintForCitizen(id, req.user);
    if (!complaint) {
      return res.status(errStatus).json({ success: false, message: errMsg });
    }

    const deletedComplaintId = complaint.complaintId;
    await Complaint.deleteOne({ _id: complaint._id });

    await AuditLog.logAction({
      action: 'COMPLAINT_DELETED',
      performedBy: req.user || { name: complaint.citizenDetails?.name || 'Citizen', role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: deletedComplaintId,
      details: `Citizen deleted complaint ${deletedComplaintId} while in "${complaint.status}" stage.`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: `Complaint ${deletedComplaintId} deleted successfully`
    });
  } catch (error) {
    console.error('[deleteComplaintByCitizen Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};


// GET /api/complaints/:id
export const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to access this complaint.'
      });
    }

    return res.status(200).json({
      success: true,
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[getComplaintById Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

// POST /api/complaints/:id/verify-resolution
export const verifyResolution = async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback = 'Resolved satisfactorily', rating } = req.body;

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to verify this complaint.'
      });
    }

    const parsedRating = Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
    complaint.status = 'Closed';
    complaint.verification = {
      isVerified: true,
      verifiedAt: new Date(),
      feedback: feedback.trim(),
      rating: parsedRating
    };

    complaint.progressUpdates.push({
      status: 'Closed',
      message: `Citizen verified and accepted resolution. Feedback: "${feedback.trim()}"`,
      officer: {
        name: req.user?.name || complaint.citizenDetails?.name || 'Citizen',
        department: complaint.department.name,
        role: 'Citizen Verification'
      },
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'RESOLUTION_CONFIRMED',
      performedBy: req.user || { name: 'Citizen', role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Citizen confirmed resolution for ${complaint.complaintId}: ${feedback}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Resolution confirmed and complaint marked as Closed.',
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[verifyResolution Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/complaints/:id/dispute
export const disputeResolution = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Dispute reason is required' });
    }

    const disputeMedia = req.files?.disputeMedia?.map(f => getFileUrl(req, f)) || [];

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to dispute this complaint.'
      });
    }

    complaint.status = 'Disputed';
    complaint.dispute = {
      isDisputed: true,
      reason: reason.trim(),
      media: disputeMedia,
      createdAt: new Date()
    };

    complaint.progressUpdates.push({
      status: 'Disputed',
      message: `Citizen rejected resolution: "${reason.trim()}". Reopened for ${complaint.department.name} investigation.`,
      officer: {
        name: req.user?.name || complaint.citizenDetails?.name || 'Citizen',
        department: complaint.department.name,
        role: 'Citizen Dispute Registration'
      },
      media: disputeMedia,
      timestamp: new Date()
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'RESOLUTION_DISPUTED',
      performedBy: req.user || { name: 'Citizen', role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Citizen disputed resolution on ${complaint.complaintId}: ${reason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Dispute registered. Department has been notified for re-inspection.',
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[disputeResolution Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};


// POST /api/complaints/:id/send-tracking-email
export const sendComplaintTrackingEmail = async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;

    if (!email || !email.trim() || !email.includes('@')) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint identifier.'
      });
    }

    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Grievance record not found.'
      });
    }

    const normalizedTargetEmail = email.trim().toLowerCase();
    const complaintOwnerEmail = (complaint.citizenDetails?.email || '').trim().toLowerCase();

    if (req.user) {
      if (!canAccessComplaint(complaint, req.user)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You are not authorized to send tracking emails for this complaint.'
        });
      }
    } else if (
      complaint.citizenId !== 'CITIZEN-GUEST' ||
      !complaintOwnerEmail ||
      complaintOwnerEmail !== normalizedTargetEmail
    ) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required to send tracking email to a different address.'
      });
    }

    const emailResult = await sendComplaintConfirmationEmail({
      complaintId: complaint.complaintId,
      recipientEmail: email.trim().toLowerCase(),
      recipientName: complaint.citizenDetails?.name || 'Citizen',
      departmentName: complaint.department?.name || 'Public Department',
      category: complaint.category,
      description: complaint.description,
      address: complaint.location?.address || 'Civic Premises',
      urgency: complaint.urgency,
      portalUrl: process.env.CLIENT_URL || 'http://localhost:5173'
    });

    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Could not send tracking email. Please verify email settings.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `Tracking details sent to ${email.trim().toLowerCase()}`
    });
  } catch (error) {
    console.error('[sendComplaintTrackingEmail Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

/**
 * POST /api/complaints/:id/respond-info
 * Owning citizen replies to an officer's information request
 */
export const respondToInfoRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { response } = req.body;

    if (!response || typeof response !== 'string' || !response.trim()) {
      return res.status(400).json({
        success: false,
        message: 'A response message is required.'
      });
    }

    const trimmedResponse = response.trim();
    if (trimmedResponse.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Response message must not exceed 1000 characters.'
      });
    }

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const isOwningCitizen =
      req.user &&
      req.user.role === 'CITIZEN' &&
      (String(complaint.citizenId) === String(req.user._id) ||
        (req.user.email &&
          complaint.citizenDetails?.email &&
          req.user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase()));

    if (!isOwningCitizen) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only the owning citizen can respond to this information request.'
      });
    }

    if (complaint.status !== 'Awaiting Citizen') {
      return res.status(400).json({
        success: false,
        message: 'This complaint is not currently awaiting citizen information.'
      });
    }

    const attachmentUrls = [
      ...(req.files?.images?.map((f) => getFileUrl(req, f)) || []),
      ...(req.files?.resolutionMedia?.map((f) => getFileUrl(req, f)) || [])
    ].filter(Boolean);

    const now = new Date();

    // Resume and extend SLA deadline by the time spent awaiting citizen reply
    if (complaint.slaDueAt && complaint.infoRequest?.requestedAt) {
      const pausedMs = Math.max(0, now.getTime() - new Date(complaint.infoRequest.requestedAt).getTime());
      complaint.slaDueAt = new Date(new Date(complaint.slaDueAt).getTime() + pausedMs);
    }

    complaint.infoRequest = {
      ...(complaint.infoRequest?.toObject ? complaint.infoRequest.toObject() : complaint.infoRequest || {}),
      respondedAt: now,
      response: trimmedResponse,
      attachments: attachmentUrls
    };

    complaint.status = 'Under Review';

    complaint.progressUpdates.push({
      status: 'Under Review',
      message: `Citizen provided requested information: "${trimmedResponse}"`,
      officer: {
        name: req.user.name || 'Citizen',
        department: complaint.department?.name || 'Public Department',
        role: 'Citizen'
      },
      media: attachmentUrls,
      timestamp: now
    });

    await complaint.save();

    emitComplaintEvent({
      type: 'complaint_updated',
      complaint,
      title: `Info Reply on ${complaint.complaintId}`,
      message: 'Citizen replied with requested details/evidence.'
    });

    sendInfoResponseNotificationEmail({
      complaintId: complaint.complaintId,
      departmentEmail: process.env.GMAIL_USER || null,
      departmentName: complaint.department?.name || 'Public Department',
      responseMessage: trimmedResponse
    }).catch((err) => console.error('[respondToInfoRequest Email Error]', err));

    await AuditLog.logAction({
      action: 'INFO_RESPONDED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Citizen responded to info request on ${complaint.complaintId}; status returned to Under Review.`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Your response has been submitted and the department has been notified.',
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[respondToInfoRequest Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit your response. Please try again.'
    });
  }
};

// POST /api/complaints/:id/escalate (Citizen escalates after SLA breach)
export const escalateComplaintByCitizen = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to escalate this complaint.'
      });
    }

    if (['Resolved', 'Closed', 'Escalated'].includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: `Complaint cannot be escalated while in "${complaint.status}" status.`
      });
    }

    const now = new Date();
    if (!complaint.slaDueAt || new Date(complaint.slaDueAt) > now) {
      return res.status(400).json({
        success: false,
        message: 'Citizen escalation is only available after the SLA resolution deadline has passed.'
      });
    }

    const previousStatus = complaint.status;
    const escalationReason = (typeof reason === 'string' && reason.trim())
      ? reason.trim()
      : 'SLA deadline breached without resolution; escalated by citizen.';

    complaint.status = 'Escalated';
    complaint.escalation = {
      isEscalated: true,
      escalatedAt: now,
      escalationReason,
      previousStatus,
      escalatedTo: 'Divisional Grievance Cell'
    };

    complaint.progressUpdates.push({
      status: 'Escalated',
      message: `Citizen escalated overdue grievance (SLA breached). Reason: "${escalationReason}"`,
      officer: {
        name: req.user?.name || complaint.citizenDetails?.name || 'Citizen',
        department: complaint.department?.name || 'Public Service Department',
        role: 'Citizen Escalation'
      },
      timestamp: now
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'CITIZEN_ESCALATED',
      performedBy: req.user,
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Citizen escalated ${complaint.complaintId} after SLA breach.`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Complaint escalated to the Divisional Grievance Cell.',
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[escalateComplaintByCitizen Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const normalizeMatchText = (text = '') =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isProblemSimilar = (a = '', b = '') => {
  const normA = normalizeMatchText(a);
  const normB = normalizeMatchText(b);
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  if (normA.length >= 12 && normB.length >= 12 && (normA.includes(normB) || normB.includes(normA))) {
    return true;
  }
  const tokensA = new Set(normA.split(' ').filter((w) => w.length > 2));
  const tokensB = new Set(normB.split(' ').filter((w) => w.length > 2));
  if (tokensA.size === 0 || tokensB.size === 0) return false;
  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap += 1;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return union > 0 && overlap / union >= 0.5;
};

const isOwnerOfComplaint = (complaint, user) => {
  if (!complaint || !user) return false;
  if (String(complaint.citizenId) === String(user._id)) return true;
  if (
    user.email &&
    complaint.citizenDetails?.email &&
    user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase()
  ) {
    return true;
  }
  return false;
};

// GET /api/complaints/nearby?lat=...&lng=...&address=...&category=...&departmentId=...&problemStatement=...
export const getNearbyComplaints = async (req, res) => {
  try {
    const hasLat = req.query.lat !== undefined && req.query.lat !== '';
    const hasLng = req.query.lng !== undefined && req.query.lng !== '';
    const lat = hasLat ? Number(req.query.lat) : NaN;
    const lng = hasLng ? Number(req.query.lng) : NaN;
    const hasValidCoords =
      Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

    const address = typeof req.query.address === 'string' ? req.query.address.trim() : '';
    const normQueryAddr = normalizeMatchText(address);
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const departmentId = typeof req.query.departmentId === 'string' ? req.query.departmentId.trim() : '';
    const problemStatement =
      typeof req.query.problemStatement === 'string'
        ? req.query.problemStatement.trim()
        : typeof req.query.description === 'string'
        ? req.query.description.trim()
        : '';

    if (!hasValidCoords && normQueryAddr.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude/longitude or location address is required.'
      });
    }

    const filter = {
      status: { $nin: ['Closed', 'Resolved'] }
    };
    if (category) {
      filter.category = category;
    }
    if (departmentId) {
      filter['department.id'] = departmentId;
    }

    const candidates = await Complaint.find(filter)
      .select('complaintId citizenId citizenDetails.email category department urgency status description generatedProblemStatement supportCount supporters location.address location.latitude location.longitude createdAt')
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    const userId = req.user?._id ? String(req.user._id) : null;
    let ownDuplicate = null;
    const otherMatches = [];

    for (const c of candidates) {
      // 1. Check location match (GPS <= 500m OR normalized address match)
      let distanceMeters = null;
      let locationMatches = false;

      if (hasValidCoords && c.location?.latitude != null && c.location?.longitude != null) {
        distanceMeters = Math.round(
          haversineMeters(lat, lng, Number(c.location.latitude), Number(c.location.longitude))
        );
        if (distanceMeters <= 500) {
          locationMatches = true;
        }
      }

      if (!locationMatches && normQueryAddr.length >= 4) {
        const normCompAddr = normalizeMatchText(c.location?.address || '');
        if (
          normCompAddr.length >= 4 &&
          (normCompAddr === normQueryAddr ||
            (normCompAddr.length >= 8 && normQueryAddr.length >= 8 &&
              (normCompAddr.includes(normQueryAddr) || normQueryAddr.includes(normCompAddr))))
        ) {
          locationMatches = true;
        }
      }

      if (!locationMatches) continue;

      // 2. Check problem statement match if provided
      if (problemStatement) {
        const matchesStatement =
          isProblemSimilar(problemStatement, c.generatedProblemStatement || '') ||
          isProblemSimilar(problemStatement, c.description || '');
        if (!matchesStatement) continue;
      }

      // 3. Separate own complaint from other citizens' complaints
      if (isOwnerOfComplaint(c, req.user)) {
        if (!ownDuplicate) {
          ownDuplicate = {
            complaintId: c.complaintId,
            status: c.status,
            category: c.category,
            department: c.department,
            createdAt: c.createdAt
          };
        }
        continue;
      }

      otherMatches.push({
        complaintId: c.complaintId,
        title: c.generatedProblemStatement || (c.description || '').slice(0, 100),
        address: c.location?.address || '',
        category: c.category,
        department: c.department,
        urgency: c.urgency,
        status: c.status,
        supportCount: c.supportCount || 0,
        hasSupported: Boolean(userId && Array.isArray(c.supporters) && c.supporters.includes(userId)),
        distanceMeters,
        createdAt: c.createdAt
      });
    }

    otherMatches.sort((a, b) => (a.distanceMeters ?? 999999) - (b.distanceMeters ?? 999999));

    return res.status(200).json({
      success: true,
      data: otherMatches.slice(0, 5),
      ownDuplicate
    });
  } catch (error) {
    console.error('[getNearbyComplaints Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/complaints/:id/support ("Me Too" upvote for nearby/existing issue)
export const supportComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const userId = String(req.user._id);
    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (String(complaint.citizenId) === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot upvote your own complaint.'
      });
    }

    const updated = await Complaint.findOneAndUpdate(
      { _id: complaint._id, supporters: { $ne: userId } },
      { $addToSet: { supporters: userId }, $inc: { supportCount: 1 } },
      { new: true }
    );

    if (!updated) {
      return res.status(200).json({
        success: true,
        alreadySupported: true,
        message: 'You have already supported this issue.',
        data: {
          complaintId: complaint.complaintId,
          supportCount: complaint.supportCount || 0,
          hasSupported: true
        }
      });
    }

    return res.status(200).json({
      success: true,
      alreadySupported: false,
      message: 'Your support has been added to this grievance.',
      data: {
        complaintId: updated.complaintId,
        supportCount: updated.supportCount || 0,
        hasSupported: true
      }
    });
  } catch (error) {
    console.error('[supportComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// GET /api/complaints/notifications
export const getNotifications = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const notifications = [];
    const now = new Date();

    if (user.role === 'CITIZEN') {
      const orConditions = [{ citizenId: String(user._id) }];
      if (user.email) {
        orConditions.push({ 'citizenDetails.email': user.email.toLowerCase() });
      }
      const myComplaints = await Complaint.find({ $or: orConditions })
        .sort({ updatedAt: -1 })
        .limit(15)
        .select('complaintId status category department progressUpdates updatedAt slaDueAt')
        .lean();

      for (const c of myComplaints) {
        const updates = [...(c.progressUpdates || [])].filter((u) => u.visibility !== 'internal');
        const latest = updates[updates.length - 1];
        const type =
          c.status === 'Awaiting Citizen'
            ? 'info_request'
            : c.status === 'Resolved'
              ? 'resolved'
              : c.status === 'Escalated'
                ? 'escalated'
                : 'update';
        const title =
          c.status === 'Awaiting Citizen'
            ? `Action Needed: ${c.complaintId}`
            : c.status === 'Resolved'
              ? `Ready to Verify: ${c.complaintId}`
              : `${c.complaintId} · ${c.status}`;

        notifications.push({
          id: `${c.complaintId}-${latest?.timestamp || c.updatedAt}`,
          complaintId: c.complaintId,
          type,
          title,
          message: latest?.message || `${c.category || 'Grievance'} status updated to ${c.status}.`,
          timestamp: latest?.timestamp || c.updatedAt,
          link: `/complaint/${c.complaintId}`
        });
      }
    } else {
      const filter = {};
      if (user.role === 'EMPLOYEE' && user.department?.id) {
        filter['department.id'] = user.department.id;
      }

      const relevant = await Complaint.find({
        ...filter,
        status: { $nin: ['Closed'] }
      })
        .sort({ updatedAt: -1 })
        .limit(20)
        .select('complaintId status urgency category department slaDueAt updatedAt createdAt')
        .lean();

      for (const c of relevant) {
        const isBreached = c.slaDueAt && new Date(c.slaDueAt) < now && c.status !== 'Resolved';
        const type = isBreached
          ? 'sla_breach'
          : c.status === 'Escalated'
            ? 'escalated'
            : c.status === 'Disputed'
              ? 'disputed'
              : 'update';
        const title = isBreached
          ? `SLA Breached: ${c.complaintId}`
          : c.status === 'Escalated'
            ? `Escalated Case: ${c.complaintId}`
            : c.status === 'Disputed'
              ? `Citizen Disputed: ${c.complaintId}`
              : `${c.complaintId} · ${c.status}`;

        notifications.push({
          id: `${c.complaintId}-${c.updatedAt}-${c.status}`,
          complaintId: c.complaintId,
          type,
          title,
          message: `${c.category || 'Grievance'} (${c.urgency || 'Medium'}) — ${c.department?.name || 'Department'}`,
          timestamp: c.updatedAt || c.createdAt,
          link: `/staff/complaints/${c.complaintId}`
        });
      }
    }

    const userRecord = await User.findById(user._id)
      .select('readNotificationIds notificationsClearedAt')
      .lean();
    const readSet = new Set(userRecord?.readNotificationIds || []);
    const clearedAtMs = userRecord?.notificationsClearedAt
      ? new Date(userRecord.notificationsClearedAt).getTime()
      : 0;

    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const finalNotifications = notifications
      .filter((n) => !clearedAtMs || new Date(n.timestamp).getTime() > clearedAtMs)
      .slice(0, 15)
      .map((n) => ({
        ...n,
        isRead: readSet.has(n.id)
      }));

    const unreadCount = finalNotifications.filter((n) => !n.isRead).length;

    return res.status(200).json({
      success: true,
      data: finalNotifications,
      unreadCount
    });
  } catch (error) {
    console.error('[getNotifications Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/complaints/notifications/read
export const markNotificationsRead = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const cleanIds = rawIds
      .filter((id) => typeof id === 'string' && id.trim().length > 0 && id.length <= 200)
      .map((id) => id.trim())
      .slice(0, 50);

    if (cleanIds.length === 0) {
      return res.status(200).json({ success: true });
    }

    const updated = await User.findByIdAndUpdate(
      user._id,
      { $addToSet: { readNotificationIds: { $each: cleanIds } } },
      { new: true, select: 'readNotificationIds' }
    );

    if (updated && updated.readNotificationIds.length > 300) {
      updated.readNotificationIds = updated.readNotificationIds.slice(-300);
      await updated.save();
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('[markNotificationsRead Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to mark notifications as read.' });
  }
};

// POST /api/complaints/notifications/clear
export const clearNotifications = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const clearedAt = new Date();
    await User.updateOne(
      { _id: user._id },
      { $set: { notificationsClearedAt: clearedAt } }
    );

    return res.status(200).json({ success: true, clearedAt });
  } catch (error) {
    console.error('[clearNotifications Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to clear notifications.' });
  }
};

/**
 * GET /api/complaints/public/transparency
 * Public civic accountability & department SLA scorecard (no PII returned)
 */
export const getPublicTransparencyStats = async (req, res) => {
  try {
    const docs = await Complaint.find({})
      .select('status category department.id createdAt slaDueAt resolution.resolvedAt updatedAt')
      .lean();

    const totalComplaints = docs.length;
    let resolvedComplaints = 0;
    let onTimeCount = 0;
    let slaEvaluatedCount = 0;
    let totalResolutionHours = 0;
    let resolvedWithDuration = 0;

    const deptMap = {};
    for (const d of getAllDepartmentsList()) {
      deptMap[d.id] = {
        id: d.id,
        name: d.name,
        total: 0,
        resolved: 0,
        totalHours: 0,
        resolvedWithDuration: 0
      };
    }

    const catMap = {};
    const now = new Date();

    for (const doc of docs) {
      const isResolved = doc.status === 'Resolved' || doc.status === 'Closed';
      const deptId = doc.department?.id || 'other_services';
      if (!deptMap[deptId]) {
        deptMap[deptId] = {
          id: deptId,
          name: deptId,
          total: 0,
          resolved: 0,
          totalHours: 0,
          resolvedWithDuration: 0
        };
      }
      deptMap[deptId].total += 1;

      if (doc.category) {
        catMap[doc.category] = (catMap[doc.category] || 0) + 1;
      }

      if (isResolved) {
        resolvedComplaints += 1;
        deptMap[deptId].resolved += 1;
        const end = doc.resolution?.resolvedAt || doc.updatedAt;
        if (end && doc.createdAt) {
          const hrs = Math.max(0, (new Date(end) - new Date(doc.createdAt)) / (1000 * 60 * 60));
          totalResolutionHours += hrs;
          resolvedWithDuration += 1;
          deptMap[deptId].totalHours += hrs;
          deptMap[deptId].resolvedWithDuration += 1;
        }
      }

      if (doc.slaDueAt) {
        slaEvaluatedCount += 1;
        const compareTime = isResolved ? new Date(doc.resolution?.resolvedAt || doc.updatedAt) : now;
        if (compareTime <= new Date(doc.slaDueAt)) {
          onTimeCount += 1;
        }
      }
    }

    const departments = Object.values(deptMap)
      .map((d) => ({
        id: d.id,
        name: d.name,
        total: d.total,
        resolved: d.resolved,
        resolutionPct: d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0,
        avgHours: d.resolvedWithDuration > 0 ? Number((d.totalHours / d.resolvedWithDuration).toFixed(1)) : 0
      }))
      .sort((a, b) => b.resolutionPct - a.resolutionPct || b.total - a.total);

    const topCategories = Object.entries(catMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      data: {
        totalComplaints,
        resolvedComplaints,
        activeComplaints: Math.max(0, totalComplaints - resolvedComplaints),
        overallResolutionPct: totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0,
        avgResolutionHours: resolvedWithDuration > 0 ? Number((totalResolutionHours / resolvedWithDuration).toFixed(1)) : 0,
        slaCompliancePct: slaEvaluatedCount > 0 ? Math.round((onTimeCount / slaEvaluatedCount) * 100) : 100,
        departments,
        topCategories,
        updatedAt: now.toISOString()
      }
    });
  } catch (error) {
    console.error('[getPublicTransparencyStats Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load transparency metrics.' });
  }
};

/**
 * POST /api/complaints/:id/reopen
 * Allow citizen to reopen/appeal a Closed (or Resolved) complaint within 7 days if the issue recurs
 */
export const reopenComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = String(req.body?.reason || '').trim();

    if (reason.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a reason (at least 5 characters) to reopen this case.'
      });
    }

    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to reopen this complaint.'
      });
    }

    if (!['Closed', 'Resolved'].includes(complaint.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only Resolved or Closed complaints can be reopened.'
      });
    }

    const closedAt = new Date(complaint.resolution?.resolvedAt || complaint.updatedAt || complaint.createdAt);
    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - closedAt.getTime() > SEVEN_DAYS_MS) {
      return res.status(400).json({
        success: false,
        message: 'The 7-day reopen window has expired. Please file a new grievance.'
      });
    }

    const reopenMedia = req.files?.disputeMedia?.map((f) => getFileUrl(req, f)) || [];
    const now = new Date();

    complaint.status = 'Disputed';
    complaint.dispute = {
      isDisputed: true,
      reason: `Citizen Appeal / Reopened: ${reason}`,
      media: reopenMedia,
      createdAt: now
    };
    complaint.slaDueAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    complaint.slaWarningSent = false;

    complaint.progressUpdates.push({
      status: 'Disputed',
      message: `Case reopened by citizen within 7-day appeal window: "${reason}". Assigned to ${complaint.department?.name || 'Department'} with 48h SLA.`,
      officer: {
        name: req.user?.name || complaint.citizenDetails?.name || 'Citizen',
        department: complaint.department?.name || 'Department',
        role: 'Citizen Reopen Appeal'
      },
      media: reopenMedia,
      timestamp: now
    });

    await complaint.save();

    await AuditLog.logAction({
      action: 'COMPLAINT_REOPENED',
      performedBy: req.user || { name: 'Citizen', role: 'CITIZEN' },
      targetType: 'Complaint',
      targetId: complaint.complaintId,
      details: `Citizen reopened ${complaint.complaintId}: ${reason}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Case reopened and returned to department queue.',
      data: sanitizeComplaintForCitizen(complaint)
    });
  } catch (error) {
    console.error('[reopenComplaint Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to reopen complaint.' });
  }
};

/**
 * GET /api/complaints/public/nearby-pins
 * Returns anonymized open complaint pins with coordinates for the interactive report map
 */
export const getPublicNearbyPins = async (req, res) => {
  try {
    const docs = await Complaint.find({
      status: { $nin: ['Closed', 'Resolved'] },
      'location.latitude': { $ne: null },
      'location.longitude': { $ne: null }
    })
      .select('complaintId category urgency status supportCount location.latitude location.longitude')
      .sort({ createdAt: -1 })
      .limit(80)
      .lean();

    const pins = docs
      .filter((d) => Number.isFinite(Number(d.location?.latitude)) && Number.isFinite(Number(d.location?.longitude)))
      .map((d) => ({
        complaintId: d.complaintId,
        category: d.category,
        urgency: d.urgency,
        status: d.status,
        supportCount: d.supportCount || 0,
        latitude: Number(d.location.latitude),
        longitude: Number(d.location.longitude)
      }));

    return res.status(200).json({
      success: true,
      count: pins.length,
      data: pins
    });
  } catch (error) {
    console.error('[getPublicNearbyPins Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to load nearby map pins.' });
  }
};

