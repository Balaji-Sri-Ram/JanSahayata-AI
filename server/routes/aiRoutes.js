import express from 'express';
import { previewAiAnalysis, transcribeAudio } from '../controllers/complaintController.js';
import { DEPARTMENTS } from '../config/departments.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

router.post('/preview-analysis', previewAiAnalysis);
router.post('/transcribe', upload.single('audio'), transcribeAudio);
router.get('/departments', (req, res) => {
  res.json({
    success: true,
    data: Object.values(DEPARTMENTS)
  });
});

export default router;
