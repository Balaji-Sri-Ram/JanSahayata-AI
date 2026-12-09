import express from 'express';
import {
  createComplaint,
  getComplaintsByCitizen,
  trackComplaintPublic,
  getComplaintById,
  updateComplaintByCitizen,
  deleteComplaintByCitizen,
  verifyResolution,
  disputeResolution,
  sendComplaintTrackingEmail,
  respondToInfoRequest,
  escalateComplaintByCitizen,
  getNearbyComplaints,
  supportComplaint,
  getNotifications,
  markNotificationsRead,
  clearNotifications,
  getPublicTransparencyStats,
  reopenComplaint,
  getPublicNearbyPins
} from '../controllers/complaintController.js';
import { complaintUpload, validateUploadedFiles } from '../middleware/upload.js';
import { authenticateUser, optionalAuth } from '../middleware/auth.js';
import { complaintCreateLimiter } from '../middleware/rateLimiters.js';
import { verifyTurnstile } from '../middleware/verifyTurnstile.js';
import {
  validateBody,
  validateParams,
  complaintIdParamSchema,
  citizenIdParamSchema,
  createComplaintSchema,
  updateComplaintSchema,
  verifyResolutionSchema,
  disputeResolutionSchema,
  trackingEmailSchema,
  escalateByCitizenSchema
} from '../middleware/validate.js';

const router = express.Router();

// Public tracking route (returns ONLY complaintId, status, department, and timeline)
router.get('/public/transparency', getPublicTransparencyStats);
router.get('/public/nearby-pins', getPublicNearbyPins);
router.get('/track/:id', validateParams(complaintIdParamSchema), trackComplaintPublic);
router.get('/nearby', optionalAuth, getNearbyComplaints);
router.get('/notifications', authenticateUser, getNotifications);
router.post('/notifications/read', authenticateUser, markNotificationsRead);
router.post('/notifications/clear', authenticateUser, clearNotifications);

// Public emergency complaint filing (optionalAuth; ignores spoofed citizenId)
router.post('/', optionalAuth, verifyTurnstile({ skipIfAuthenticated: true }), complaintCreateLimiter, complaintUpload, validateUploadedFiles, validateBody(createComplaintSchema), createComplaint);
router.get('/citizen/:citizenId', authenticateUser, validateParams(citizenIdParamSchema), getComplaintsByCitizen);
router.get('/:id', authenticateUser, validateParams(complaintIdParamSchema), getComplaintById);
router.put('/:id', authenticateUser, validateParams(complaintIdParamSchema), validateBody(updateComplaintSchema), updateComplaintByCitizen);
router.delete('/:id', authenticateUser, validateParams(complaintIdParamSchema), deleteComplaintByCitizen);
router.post('/:id/verify-resolution', authenticateUser, validateParams(complaintIdParamSchema), validateBody(verifyResolutionSchema), verifyResolution);
router.post('/:id/dispute', authenticateUser, validateParams(complaintIdParamSchema), complaintUpload, validateUploadedFiles, validateBody(disputeResolutionSchema), disputeResolution);
router.post('/:id/reopen', authenticateUser, validateParams(complaintIdParamSchema), complaintUpload, validateUploadedFiles, reopenComplaint);
router.post('/:id/escalate', authenticateUser, validateParams(complaintIdParamSchema), validateBody(escalateByCitizenSchema), escalateComplaintByCitizen);
router.post('/:id/support', authenticateUser, validateParams(complaintIdParamSchema), supportComplaint);
router.post('/:id/send-tracking-email', optionalAuth, validateParams(complaintIdParamSchema), validateBody(trackingEmailSchema), sendComplaintTrackingEmail);
router.post('/:id/respond-info', authenticateUser, validateParams(complaintIdParamSchema), complaintUpload, validateUploadedFiles, respondToInfoRequest);

export default router;
