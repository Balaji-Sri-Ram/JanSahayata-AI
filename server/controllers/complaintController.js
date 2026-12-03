import { Complaint } from '../models/Complaint.js';
import { aiService } from '../services/ai/aiService.js';
import { getDepartmentById, DEPARTMENTS } from '../config/departments.js';
import { AuditLog } from '../models/AuditLog.js';
import { sendComplaintConfirmationEmail } from '../services/emailService.js';

// Helper to format relative upload URLs
const getFileUrl = (req, file) => {
  if (!file) return null;
  let subfolder = 'images';
  if (file.mimetype.startsWith('video/')) subfolder = 'videos';
  else if (file.mimetype.startsWith('audio/') || file.filename.endsWith('.webm') || file.filename.endsWith('.wav')) subfolder = 'audio';
  return `/uploads/${subfolder}/${file.filename}`;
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
      citizenId,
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

    const finalCitizenId = req.user ? String(req.user._id) : (citizenId || 'CITIZEN-GUEST');
    const finalCitizenDetails = {
      name: req.user?.name || citizenName || 'Citizen',
      email: req.user?.email || citizenEmail || '',
      phone: req.user?.phone || citizenPhone || ''
    };

    const newComplaint = new Complaint({
      complaintId,
      citizenId: finalCitizenId,
      citizenDetails: finalCitizenDetails,
      description: description.trim(),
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
      message: error.message || 'Failed to submit complaint'
    });
  }
};

// GET /api/complaints/citizen/:citizenId
export const getComplaintsByCitizen = async (req, res) => {
  try {
    const { citizenId } = req.params;
    const targetCitizenId = (citizenId && citizenId !== 'current')
      ? citizenId
      : (req.user ? String(req.user._id) : null);

    if (!targetCitizenId) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: []
      });
    }

    // Only return complaints actually submitted by this specific citizen account
    // or matching their verified email address. No demo/fake fallback complaints!
    const queryConditions = [{ citizenId: targetCitizenId }];
    if (req.user?.email) {
      queryConditions.push({ 'citizenDetails.email': req.user.email.toLowerCase() });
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
      message: error.message || 'Failed to fetch citizen complaints'
    });
  }
};

// Helper: locate complaint by complaintId or ObjectId and validate ownership + pre-Accepted status
const findEditableComplaintForCitizen = async (id, user) => {
  const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
    ? { complaintId: id }
    : { _id: id };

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
    return res.status(500).json({ success: false, message: error.message || 'Failed to update complaint' });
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to delete complaint' });
  }
};

// GET /api/complaints/:id
export const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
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
      message: error.message || 'Failed to fetch complaint details'
    });
  }
};

// POST /api/complaints/:id/verify-resolution
export const verifyResolution = async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback = 'Resolved satisfactorily' } = req.body;

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to verify resolution' });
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

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-')
      ? { complaintId: id }
      : { _id: id };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to dispute complaint' });
  }
};

// POST /api/ai/preview-analysis
export const previewAiAnalysis = async (req, res) => {
  try {
    const { description = '', category = 'Other', location = '' } = req.body;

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
    return res.status(500).json({ success: false, message: error.message || 'Failed to generate AI preview' });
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
      message: error.message || 'Failed to transcribe audio with Whisper'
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch railway complaints' });
  }
};

export const getRailwayComplaintById = async (req, res) => {
  return getComplaintById(req, res);
};

export const updateRailwayStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message, officerName = 'Railway Officer', officerRole = 'Station Superintendent' } = req.body;

    const validStatuses = ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Resolved', 'Disputed', 'Escalated', 'Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status provided' });
    }

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-') ? { complaintId: id } : { _id: id };
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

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
    return res.status(500).json({ success: false, message: error.message || 'Failed to update status' });
  }
};

export const addRailwayProgressUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, message, officerName = 'Railway Officer', officerRole = 'Field Engineer' } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Progress message is required' });
    }

    const progressMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-') ? { complaintId: id } : { _id: id };
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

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
    return res.status(500).json({ success: false, message: error.message || 'Failed to add progress update' });
  }
};

export const resolveRailwayComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionDescription, officerName = 'Railway Officer', officerRole = 'Divisional Engineer' } = req.body;

    if (!resolutionDescription || !resolutionDescription.trim()) {
      return res.status(400).json({ success: false, message: 'Resolution description is required' });
    }

    const resolutionMedia = req.files?.resolutionMedia?.map(f => getFileUrl(req, f)) || [];

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-') ? { complaintId: id } : { _id: id };
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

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
    return res.status(500).json({ success: false, message: error.message || 'Failed to resolve complaint' });
  }
};

export const escalateRailwayComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      escalationReason = 'Requires senior divisional engineering intervention',
      escalatedTo = 'Divisional Railway Manager (DRM) Grievance Cell',
      officerName = 'Railway Officer'
    } = req.body;

    const query = id.startsWith('JNS-') || id.startsWith('RLY-') || id.includes('-') ? { complaintId: id } : { _id: id };
    const complaint = await Complaint.findOne(query);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to escalate complaint' });
  }
};

export const getRailwayDashboardStats = async (req, res) => {
  try {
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
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch dashboard stats' });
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

    const complaint = await Complaint.findOne({
      $or: [
        { complaintId: id },
        { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }
      ]
    });

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Grievance record not found.'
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
      message: error.message || 'Failed to send tracking email'
    });
  }
};
