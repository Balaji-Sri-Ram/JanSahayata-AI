import { Complaint } from '../models/Complaint.js';
import { aiService } from '../services/ai/aiService.js';
import { getDepartmentById, DEPARTMENTS } from '../config/departments.js';
import { AuditLog } from '../models/AuditLog.js';
import { sendComplaintConfirmationEmail, sendInfoResponseNotificationEmail } from '../services/emailService.js';

// Helper to format relative upload URLs
const getFileUrl = (req, file) => {
  if (!file) return null;
  let subfolder = 'images';
  if (file.mimetype.startsWith('video/')) subfolder = 'videos';
  else if (file.mimetype.startsWith('audio/')) subfolder = 'audio';
  return `/uploads/${subfolder}/${file.filename}`;
};

// Helper to build safe complaint lookup query by complaintId or ObjectId
const buildComplaintQuery = (id) => {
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
const canAccessComplaint = (complaint, user) => {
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
const canAccessRailwayDepartment = (user, complaint = null) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'EMPLOYEE') {
    if (user.department?.id !== 'railway') return false;
    if (complaint && complaint.department?.id !== 'railway') return false;
    return true;
  }
  return false;
};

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
      data: complaints
    });
  } catch (error) {
    console.error('[getComplaintsByCitizen Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

// Helper: locate complaint by complaintId or ObjectId and validate ownership + pre-Accepted status
const findEditableComplaintForCitizen = async (id, user) => {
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
      data: saved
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

// GET /api/complaints/track/:id (Public tracking - minimal non-PII fields only)
export const trackComplaintPublic = async (req, res) => {
  try {
    const { id } = req.params;
    const query = buildComplaintQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid complaint identifier' });
    }

    const complaint = await Complaint.findOne(query)
      .select('complaintId status department progressUpdates createdAt updatedAt')
      .lean();

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    const timeline = (complaint.progressUpdates || []).map((u) => ({
      status: u.status,
      message: u.message,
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
        progressUpdates: timeline,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        isPublicTrackView: true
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
      data: complaint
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
    const { feedback = 'Resolved satisfactorily' } = req.body;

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

    complaint.status = 'Closed';
    complaint.verification = {
      isVerified: true,
      verifiedAt: new Date(),
      feedback: feedback.trim()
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
      data: complaint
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
      data: complaint
    });
  } catch (error) {
    console.error('[disputeResolution Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/ai/preview-analysis
export const previewAiAnalysis = async (req, res) => {
  try {
    const { description = '', category = 'Other', location = '' } = req.body;
    if (typeof description !== 'string' || description.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Description must be a string of at most 3000 characters.'
      });
    }

    const [llmResult, cvResult] = await Promise.all([
      aiService.analyzeWithLLM({ description, category, location }),
      aiService.detectObjects([], category)
    ]);

    return res.status(200).json({
      success: true,
      data: {
        aiGeneratedDescription: llmResult.structuredProblemStatement,
        generatedProblemStatement: llmResult.structuredProblemStatement,
        summary: llmResult.summary,
        extractedDetails: llmResult.extractedDetails,
        detectedObjects: cvResult.detectedObjects,
        confidence: cvResult.confidence,
        predictedCategory: llmResult.suggestedCategory || category,
        predictedUrgency: llmResult.suggestedUrgency || 'Medium',
        department: llmResult.suggestedDepartment || { id: 'railway', code: 'RLY', name: 'Railway Department' },
        correctionsApplied: llmResult.correctionsApplied,
        provider: llmResult.provider
      }
    });
  } catch (error) {
    console.error('[previewAiAnalysis Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/ai/transcribe
export const transcribeAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No audio recording provided. Please speak into the microphone.'
      });
    }

    const audioPath = req.file.path;
    const mimeType = req.file.mimetype;

    // 1. Accurately transcribe and translate audio using OpenAI Whisper
    const result = await aiService.transcribeAudio(audioPath, mimeType);
    const spokenText = (result.text || '').trim();

    let structuredStatement = spokenText;
    let summary = spokenText;
    let category = 'Other';
    let urgency = 'Medium';
    let department = null;
    let extractedDetails = null;

    // 2. Convert raw transcribed speech into an accurate, structured problem statement
    if (spokenText) {
      try {
        const textForAnalysis = result.translatedText || spokenText;
        const analysis = await aiService.analyzeWithLLM({
          description: textForAnalysis,
          category: req.body?.category || 'Other',
          location: req.body?.location || ''
        });

        if (analysis) {
          structuredStatement = analysis.structuredProblemStatement || spokenText;
          summary = analysis.summary || spokenText;
          category = analysis.suggestedCategory || 'Other';
          urgency = analysis.suggestedUrgency || 'Medium';
          department = analysis.suggestedDepartment || null;
          extractedDetails = analysis.extractedDetails || null;
        }
      } catch (err) {
        console.warn('[transcribeAudio] AI problem statement structuring warning:', err.message);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        text: spokenText,
        rawText: spokenText,
        translatedText: result.translatedText || spokenText,
        structuredProblemStatement: structuredStatement,
        summary,
        suggestedCategory: category,
        suggestedUrgency: urgency,
        suggestedDepartment: department,
        extractedDetails,
        language: result.language || 'auto',
        model: result.model || 'OpenAI Whisper',
        provider: result.provider || 'OpenAI Whisper'
      }
    });
  } catch (error) {
    console.error('[transcribeAudio Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again.'
    });
  }
};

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

    if (!canAccessComplaint(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to send tracking emails for this complaint.'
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
      data: complaint
    });
  } catch (error) {
    console.error('[respondToInfoRequest Error]', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit your response. Please try again.'
    });
  }
};
