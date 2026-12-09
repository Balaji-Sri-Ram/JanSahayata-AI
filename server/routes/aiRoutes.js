import express from 'express';
import { previewAiAnalysis, transcribeAudio } from '../controllers/complaintController.js';
import { aiService } from '../services/ai/aiService.js';
import { DEPARTMENTS } from '../config/departments.js';
import { upload, validateUploadedFiles } from '../middleware/upload.js';
import { synthesizeTts, validateTtsInput } from '../services/ai/ttsService.js';
import { optionalAuth } from '../middleware/auth.js';
import { aiUserLimiter, ttsLimiter } from '../middleware/rateLimiters.js';

const router = express.Router();

// Attach authenticated user if present; allow public emergency AI helpline access with rate limiting
router.use(optionalAuth);

router.post('/preview-analysis', aiUserLimiter, previewAiAnalysis);
router.post('/transcribe', aiUserLimiter, upload.single('audio'), validateUploadedFiles, transcribeAudio);

// POST /api/ai/seva-assist -> { query } -> Gemini-powered structured answer for "Other" option
router.post('/seva-assist', aiUserLimiter, async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (query.length < 3 || query.length > 800) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a question or issue between 3 and 800 characters.',
      });
    }

    const result = await aiService.answerSevaQuery(query);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[POST /api/ai/seva-assist Error]', error.message);
    return res.status(502).json({
      success: false,
      message: 'Unable to process your query right now. Please try again.',
    });
  }
});

// POST /api/ai/tts -> { text, lang } -> MP3/WAV audio stream
router.post('/tts', ttsLimiter, async (req, res) => {
  try {
    const { text, lang } = req.body || {};
    if (typeof text === 'string' && text.length > 3000) {
      return res.status(400).json({
        success: false,
        message: 'Text for speech synthesis must not exceed 3000 characters.'
      });
    }

    const validation = validateTtsInput({ text, lang });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message
      });
    }

    const result = await synthesizeTts({
      text: validation.text,
      lang: validation.lang
    });

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Length', String(result.audioBuffer.length));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Cache', result.cached ? 'HIT' : 'MISS');
    return res.status(200).send(result.audioBuffer);
  } catch (error) {
    const status = error.statusCode || 502;
    console.error('[POST /api/ai/tts Error]', error.message);
    return res.status(status).json({
      success: false,
      message: 'Voice synthesis is temporarily unavailable.'
    });
  }
});

router.get('/departments', (req, res) => {
  res.json({
    success: true,
    data: Object.values(DEPARTMENTS)
  });
});

export default router;
