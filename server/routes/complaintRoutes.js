import express from 'express';
import {
  createComplaint,
  getComplaintsByCitizen,
  getComplaintById,
  updateComplaintByCitizen,
  deleteComplaintByCitizen,
  verifyResolution,
  disputeResolution,
  sendComplaintTrackingEmail
} from '../controllers/complaintController.js';
import { complaintUpload } from '../middleware/upload.js';
import { authenticateUser, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// Citizen routes
router.post('/', optionalAuth, complaintUpload, createComplaint);
router.get('/citizen/:citizenId', optionalAuth, getComplaintsByCitizen);
router.get('/:id', optionalAuth, getComplaintById);
router.put('/:id', authenticateUser, updateComplaintByCitizen);
router.delete('/:id', authenticateUser, deleteComplaintByCitizen);
router.post('/:id/verify-resolution', optionalAuth, verifyResolution);
router.post('/:id/dispute', optionalAuth, complaintUpload, disputeResolution);
router.post('/:id/send-tracking-email', optionalAuth, sendComplaintTrackingEmail);

export default router;
