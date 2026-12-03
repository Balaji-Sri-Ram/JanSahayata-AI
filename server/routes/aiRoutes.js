import express from 'express';
import { previewAiAnalysis, transcribeAudio } from '../controllers/complaintController.js';
import { DEPARTMENTS } from '../config/departments.js';
import { upload } from '../middleware/upload.js';
import { synthesizeTts, validateTtsInput } from '../services/ai/ttsService.js';

const router = express.Router();

// Simple sliding-window rate limiter for /api/ai/tts (per IP)
const TTS_RATE_WINDOW_MS = 60 * 1000;
const TTS_RATE_MAX_REQUESTS = 30;
const ttsRequestLog = new Map();

function ttsRateLimiter(req, res, next) {
  const clientIp = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  const now = Date.now();
  const windowStart = now - TTS_RATE_WINDOW_MS;

  const history = (ttsRequestLog.get(clientIp) || []).filter((ts) => ts > windowStart);
  if (history.length >= TTS_RATE_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((history[0] + TTS_RATE_WINDOW_MS - now) / 1000);
    res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
    return res.status(429).json({
      success: false,
      message: 'Too many voice requests. Please wait a moment before trying again.',
    });
  }

  history.push(now);
  ttsRequestLog.set(clientIp, history);
  res.setHeader('X-RateLimit-Limit', String(TTS_RATE_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(TTS_RATE_MAX_REQUESTS - history.length));
  return next();
}

router.post('/preview-analysis', previewAiAnalysis);
router.post('/transcribe', upload.single('audio'), transcribeAudio);

// POST /api/ai/tts -> { text, lang } -> MP3/WAV audio stream
router.post('/tts', ttsRateLimiter, async (req, res) => {
  try {
    const { text, lang } = req.body || {};
    const validation = validateTtsInput({ text, lang });
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const result = await synthesizeTts({
      text: validation.text,
      lang: validation.lang,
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
      message: error.message || 'Voice synthesis is temporarily unavailable.',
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
