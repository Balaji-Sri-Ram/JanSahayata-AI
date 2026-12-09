import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import './config/security.js';
import { generalApiLimiter } from './middleware/rateLimiters.js';
import { authenticateUser } from './middleware/auth.js';
import { Complaint } from './models/Complaint.js';
import complaintRoutes from './routes/complaintRoutes.js';
import railwayRoutes from './routes/railwayRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import realtimeRoutes from './routes/realtimeRoutes.js';
import { requestLoggerMiddleware } from './utils/logger.js';
import { captureException } from './utils/errorTracker.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy configuration for accurate client IP rate limiting behind reverse proxies
const parseTrustProxy = (value) => {
  if (!value) return false;
  const trimmed = String(value).trim().toLowerCase();
  if (trimmed === 'false' || trimmed === '0' || trimmed === '') return false;
  if (trimmed === 'true') return true;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return String(value).trim();
};
app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Strict CORS allow-list from CLIENT_URL (plus local dev ports in non-production)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin) =>
  process.env.NODE_ENV !== 'production' &&
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
      return callback(null, true);
    }
    const corsErr = new Error('Not allowed by CORS');
    corsErr.statusCode = 403;
    return callback(corsErr);
  },
  credentials: true
}));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use(requestLoggerMiddleware);

// Body parsers with strict 1MB limit
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Prevent NoSQL operator injection ($gt, $ne, etc.)
app.use(mongoSanitize());

// Health readiness endpoints (before /api rate-limiters for /health probes)
app.use('/health', healthRoutes);
app.use('/api/realtime', realtimeRoutes);

// General rate limit on /api
app.use('/api', generalApiLimiter);

// Authenticated uploads serving (owner, matching department officer, or SUPER_ADMIN only)
const MEDIA_INLINE_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.webp',
  '.mp4', '.webm', '.mov', '.avi',
  '.wav', '.mp3', '.ogg', '.m4a'
]);

const uploadsRoot = path.resolve(__dirname, 'uploads');

const canUserAccessComplaintMedia = (complaint, user) => {
  if (!complaint || !user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'EMPLOYEE') {
    return Boolean(user.department?.id && complaint.department?.id === user.department.id);
  }
  return Boolean(
    String(complaint.citizenId) === String(user._id) ||
    (user.email && complaint.citizenDetails?.email && user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase())
  );
};

app.use('/uploads', authenticateUser, async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.status(405).json({ success: false, message: 'Method not allowed' });
    }

    const relativePath = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    if (!relativePath) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const resolvedPath = path.resolve(uploadsRoot, relativePath);
    if (!resolvedPath.startsWith(uploadsRoot + path.sep)) {
      return res.status(400).json({ success: false, message: 'Invalid file path.' });
    }

    const storedPath = `/uploads/${relativePath.replace(/\\/g, '/')}`;
    const complaint = await Complaint.findOne({
      $or: [
        { 'attachments.images': storedPath },
        { 'attachments.videos': storedPath },
        { 'attachments.audio': storedPath },
        { 'evidence.url': storedPath },
        { 'progressUpdates.media': storedPath },
        { 'dispute.media': storedPath },
        { 'resolution.media': storedPath },
        { 'infoRequest.attachments': storedPath }
      ]
    })
      .select('citizenId citizenDetails.email department.id')
      .lean();

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    if (!canUserAccessComplaintMedia(complaint, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not authorized to access this file.'
      });
    }

    if (!fs.existsSync(resolvedPath) || !fs.statSync(resolvedPath).isFile()) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    const ext = path.extname(resolvedPath).toLowerCase();
    res.setHeader('Content-Disposition', MEDIA_INLINE_EXTENSIONS.has(ext) ? 'inline' : 'attachment');

    return res.sendFile(resolvedPath);
  } catch (error) {
    console.error('[Authenticated Uploads Error]', error);
    return res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/railway', railwayRoutes);
app.use('/api/ai', aiRoutes);

// Health check (readiness)
app.use('/api/health', healthRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Central error handling middleware
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the maximum allowed size.'
        : 'Invalid file upload request.'
    });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.'
    });
  }

  const statusCode = err.statusCode && err.statusCode >= 400 && err.statusCode < 500
    ? err.statusCode
    : 500;

  if (statusCode >= 500) {
    captureException(err, { req });
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode < 500
      ? (err.publicMessage || 'Invalid request.')
      : 'Something went wrong. Please try again.'
  });
});

export default app;
