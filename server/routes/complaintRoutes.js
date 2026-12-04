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
  sendComplaintTrackingEmail
} from '../controllers/complaintController.js';
import { complaintUpload, validateUploadedFiles } from '../middleware/upload.js';
import { authenticateUser } from '../middleware/auth.js';
import {
  validateBody,
  validateParams,
  complaintIdParamSchema,
  citizenIdParamSchema,
  createComplaintSchema,
  updateComplaintSchema,
  verifyResolutionSchema,
  disputeResolutionSchema,
  trackingEmailSchema
} from '../middleware/validate.js';

const router = express.Router();

// Public tracking route (returns ONLY complaintId, status, department, and timeline)
router.get('/track/:id', validateParams(complaintIdParamSchema), trackComplaintPublic);

// Authenticated Citizen / Authorized routes
router.post('/', authenticateUser, complaintUpload, validateUploadedFiles, validateBody(createComplaintSchema), createComplaint);
router.get('/citizen/:citizenId', authenticateUser, validateParams(citizenIdParamSchema), getComplaintsByCitizen);
router.get('/:id', authenticateUser, validateParams(complaintIdParamSchema), getComplaintById);
router.put('/:id', authenticateUser, validateParams(complaintIdParamSchema), validateBody(updateComplaintSchema), updateComplaintByCitizen);
router.delete('/:id', authenticateUser, validateParams(complaintIdParamSchema), deleteComplaintByCitizen);
router.post('/:id/verify-resolution', authenticateUser, validateParams(complaintIdParamSchema), validateBody(verifyResolutionSchema), verifyResolution);
router.post('/:id/dispute', authenticateUser, validateParams(complaintIdParamSchema), complaintUpload, validateUploadedFiles, validateBody(disputeResolutionSchema), disputeResolution);
router.post('/:id/send-tracking-email', authenticateUser, validateParams(complaintIdParamSchema), validateBody(trackingEmailSchema), sendComplaintTrackingEmail);

export default router;
