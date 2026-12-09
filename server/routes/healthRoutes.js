import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');

const router = express.Router();

async function checkMongo() {
  const readyState = mongoose.connection.readyState;
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  if (readyState !== 1 || !mongoose.connection.db) {
    return {
      status: 'down',
      state: stateMap[readyState] || 'unknown'
    };
  }

  const start = Date.now();
  try {
    await mongoose.connection.db.admin().ping();
    return {
      status: 'up',
      state: 'connected',
      latencyMs: Date.now() - start
    };
  } catch (err) {
    return {
      status: 'down',
      state: stateMap[readyState] || 'error',
      error: err.message
    };
  }
}

function checkAiAndWhisper() {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const whisperScriptPath = path.join(serverRoot, 'services', 'ai', 'whisper_transcribe.py');
  const venvPythonPath = path.join(serverRoot, 'venv', 'bin', 'python');

  const whisperScriptExists = fs.existsSync(whisperScriptPath);
  const whisperVenvExists = fs.existsSync(venvPythonPath);

  const aiReady = hasGemini || hasOpenRouter;
  const whisperReady = whisperScriptExists;

  return {
    status: aiReady && whisperReady ? 'up' : 'degraded',
    llmConfigured: aiReady,
    providers: {
      gemini: hasGemini,
      openrouter: hasOpenRouter
    },
    whisper: {
      status: whisperReady ? 'up' : 'down',
      scriptPresent: whisperScriptExists,
      venvPythonPresent: whisperVenvExists
    }
  };
}

async function checkSmtp(shouldVerifyLive = false) {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  const isGmail = Boolean(gmailUser && gmailPass);
  const isCustomSmtp = Boolean(smtpHost && smtpUser && smtpPass);

  if (!isGmail && !isCustomSmtp) {
    return {
      status: 'degraded',
      configured: false,
      mode: 'dev_fallback'
    };
  }

  const base = {
    status: 'up',
    configured: true,
    mode: isGmail ? 'gmail' : 'smtp'
  };

  if (!shouldVerifyLive) {
    return base;
  }

  try {
    const transporter = isGmail
      ? nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailPass }
        })
      : nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(process.env.SMTP_PORT || '587', 10),
          auth: { user: smtpUser, pass: smtpPass }
        });

    await Promise.race([
      transporter.verify(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP verify timeout')), 2500))
    ]);

    return { ...base, verified: true };
  } catch (err) {
    return {
      ...base,
      status: 'degraded',
      verified: false,
      error: err.message
    };
  }
}

router.get('/', async (req, res) => {
  const verifySmtpLive = req.query.verifySmtp === 'true';
  const [mongodb, smtp] = await Promise.all([
    checkMongo(),
    checkSmtp(verifySmtpLive)
  ]);
  const aiService = checkAiAndWhisper();

  const isDbUp = mongodb.status === 'up';
  const allUp = isDbUp && aiService.status === 'up' && smtp.status === 'up';
  const overallStatus = !isDbUp ? 'unhealthy' : allUp ? 'healthy' : 'degraded';

  const mem = process.memoryUsage();
  const payload = {
    status: overallStatus,
    service: 'JanSahayata Grievance Intelligence Platform Backend',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    memoryUsageMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024)
    },
    observability: {
      structuredLogging: true,
      errorTracking: Boolean(process.env.SENTRY_DSN?.trim()) ? 'sentry' : 'local_structured'
    },
    checks: {
      mongodb,
      aiService,
      smtp
    }
  };

  return res.status(isDbUp ? 200 : 503).json(payload);
});

export default router;
