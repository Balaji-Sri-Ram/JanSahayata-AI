import express from 'express';
import {
  getStaffDashboardStats,
  getStaffComplaints,
  getStaffComplaintById,
  updateStaffStatus,
  addStaffProgressUpdate,
  resolveStaffComplaint,
  escalateStaffComplaint,
  requestMoreInfo,
  submitEmailChangeRequest,
  getEmailChangeRequestStatus,
  getStaffComplaintVersion,
  getRelatedComplaints,
  translateComplaintText,
  generateAiDraft,
  transferComplaint,
  linkDuplicateComplaint,
  unlinkDuplicateComplaint,
  getStaffTransferRequests,
  getDepartmentTemplates,
  createDepartmentTemplate,
  deleteDepartmentTemplate
} from '../controllers/staffController.js';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import { complaintUpload, validateUploadedFiles } from '../middleware/upload.js';
import { aiUserLimiter } from '../middleware/rateLimiters.js';
import { sendReportEmail, getScheduledReports, cancelScheduledReport } from '../controllers/adminController.js';

const router = express.Router();

// Enforce authentication & Employee or Super Admin role
router.use(authenticateUser, requireRole('EMPLOYEE', 'SUPER_ADMIN'));

router.get('/dashboard/stats', getStaffDashboardStats);
router.get('/transfer-requests', getStaffTransferRequests);
router.get('/templates', getDepartmentTemplates);
router.post('/templates', createDepartmentTemplate);
router.delete('/templates/:templateId', deleteDepartmentTemplate);
router.get('/complaints', getStaffComplaints);
router.get('/complaints/:id', getStaffComplaintById);
router.get('/complaints/:id/version', getStaffComplaintVersion);
router.get('/complaints/:id/related', getRelatedComplaints);
router.post('/complaints/:id/translate', aiUserLimiter, translateComplaintText);
router.post('/complaints/:id/ai-draft', aiUserLimiter, generateAiDraft);
router.post('/complaints/:id/transfer', transferComplaint);
router.post('/complaints/:id/link-duplicate', linkDuplicateComplaint);
router.post('/complaints/:id/unlink-duplicate', unlinkDuplicateComplaint);
router.patch('/complaints/:id/status', updateStaffStatus);
router.post('/complaints/:id/progress', complaintUpload, validateUploadedFiles, addStaffProgressUpdate);
router.post('/complaints/:id/resolve', complaintUpload, validateUploadedFiles, resolveStaffComplaint);
router.post('/complaints/:id/escalate', escalateStaffComplaint);
router.post('/complaints/:id/request-info', requestMoreInfo);

// Officer Email Change Requests
router.post('/email-change-request', submitEmailChangeRequest);
router.get('/email-change-request/status', getEmailChangeRequestStatus);
router.post('/send-report-email', sendReportEmail);
router.get('/reports/schedules', getScheduledReports);
router.delete('/reports/schedules/:id', cancelScheduledReport);

export default router;
