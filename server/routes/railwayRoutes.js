import express from 'express';
import {
  getRailwayComplaints,
  getRailwayComplaintById,
  updateRailwayStatus,
  addRailwayProgressUpdate,
  resolveRailwayComplaint,
  escalateRailwayComplaint,
  getRailwayDashboardStats
} from '../controllers/complaintController.js';
import { authenticateUser, requireRole } from '../middleware/auth.js';
import { complaintUpload, validateUploadedFiles } from '../middleware/upload.js';

const router = express.Router();

// Enforce authentication and Employee or Super Admin role on all railway routes
router.use(authenticateUser, requireRole('EMPLOYEE', 'SUPER_ADMIN'));

// Railway Department routes
router.get('/dashboard/stats', getRailwayDashboardStats);
router.get('/complaints', getRailwayComplaints);
router.get('/complaints/:id', getRailwayComplaintById);
router.patch('/complaints/:id/status', updateRailwayStatus);
router.post('/complaints/:id/progress', complaintUpload, validateUploadedFiles, addRailwayProgressUpdate);
router.post('/complaints/:id/resolve', complaintUpload, validateUploadedFiles, resolveRailwayComplaint);
router.post('/complaints/:id/escalate', escalateRailwayComplaint);

export default router;
