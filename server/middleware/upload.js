import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { fileTypeFromFile } from 'file-type';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', 'uploads');

// Ensure upload directories exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

['images', 'videos', 'audio'].forEach((sub) => {
  const subDir = path.join(uploadDir, sub);
  if (!fs.existsSync(subDir)) {
    fs.mkdirSync(subDir, { recursive: true });
  }
});

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-msvideo': '.avi',
  'audio/webm': '.webm',
  'audio/wav': '.wav',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/ogg': '.ogg',
  'audio/m4a': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/mp4': '.m4a'
};

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/m4a',
  'audio/x-m4a',
  'audio/mp4'
]);

const EXPECTED_MAGIC_MIMES = {
  'image/jpeg': ['image/jpeg'],
  'image/jpg': ['image/jpeg'],
  'image/png': ['image/png'],
  'image/webp': ['image/webp'],
  'video/mp4': ['video/mp4'],
  'video/webm': ['video/webm'],
  'video/quicktime': ['video/quicktime'],
  'video/x-msvideo': ['video/x-msvideo', 'video/vnd.avi'],
  'audio/webm': ['audio/webm', 'video/webm'],
  'audio/wav': ['audio/wav', 'audio/vnd.wave'],
  'audio/mpeg': ['audio/mpeg'],
  'audio/mp3': ['audio/mpeg'],
  'audio/ogg': ['audio/ogg', 'application/ogg', 'video/ogg'],
  'audio/m4a': ['audio/mp4', 'audio/x-m4a', 'video/mp4'],
  'audio/x-m4a': ['audio/mp4', 'audio/x-m4a', 'video/mp4'],
  'audio/mp4': ['audio/mp4', 'audio/x-m4a', 'video/mp4']
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;  // 5MB
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50MB

const getFolderForMime = (mimetype) => {
  if (ALLOWED_VIDEO_MIMES.has(mimetype)) return 'videos';
  if (ALLOWED_AUDIO_MIMES.has(mimetype)) return 'audio';
  return 'images';
};

const getMaxSizeForMime = (mimetype) => {
  if (ALLOWED_VIDEO_MIMES.has(mimetype)) return MAX_VIDEO_BYTES;
  if (ALLOWED_AUDIO_MIMES.has(mimetype)) return MAX_AUDIO_BYTES;
  return MAX_IMAGE_BYTES;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = getFolderForMime(file.mimetype);
    cb(null, path.join(uploadDir, folder));
  },
  filename: (req, file, cb) => {
    const ext = MIME_TO_EXT[file.mimetype];
    if (!ext) {
      return cb(new Error('Unsupported file MIME type.'));
    }
    const randomId = crypto.randomBytes(12).toString('hex');
    const safeField = (file.fieldname || 'file').replace(/[^a-zA-Z0-9_-]/g, '');
    cb(null, `${safeField}-${Date.now()}-${randomId}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (
    ALLOWED_IMAGE_MIMES.has(file.mimetype) ||
    ALLOWED_VIDEO_MIMES.has(file.mimetype) ||
    ALLOWED_AUDIO_MIMES.has(file.mimetype)
  ) {
    cb(null, true);
  } else {
    const err = new Error(`Unsupported file format: ${file.mimetype}`);
    err.statusCode = 400;
    cb(err);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 10
  }
});

export const complaintUpload = upload.fields([
  { name: 'images', maxCount: 5 },
  { name: 'video', maxCount: 1 },
  { name: 'audio', maxCount: 1 },
  { name: 'disputeMedia', maxCount: 3 },
  { name: 'resolutionMedia', maxCount: 3 }
]);

const cleanupFiles = (files) => {
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
};

/**
 * Post-upload validation: checks per-type size limits and magic bytes via file-type.
 */
export const validateUploadedFiles = async (req, res, next) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (req.files) {
    if (Array.isArray(req.files)) {
      files.push(...req.files);
    } else {
      for (const group of Object.values(req.files)) {
        if (Array.isArray(group)) files.push(...group);
      }
    }
  }

  if (files.length === 0) {
    return next();
  }

  try {
    for (const file of files) {
      const maxBytes = getMaxSizeForMime(file.mimetype);
      if (file.size > maxBytes) {
        cleanupFiles(files);
        return res.status(400).json({
          success: false,
          message: `Uploaded file exceeds the maximum allowed size (${Math.round(maxBytes / (1024 * 1024))}MB).`
        });
      }

      const detected = await fileTypeFromFile(file.path);
      const expectedMimes = EXPECTED_MAGIC_MIMES[file.mimetype] || [];
      if (!detected || !expectedMimes.includes(detected.mime)) {
        cleanupFiles(files);
        return res.status(400).json({
          success: false,
          message: 'Uploaded file content does not match its declared file type.'
        });
      }
    }

    return next();
  } catch (error) {
    cleanupFiles(files);
    console.error('[validateUploadedFiles Error]', error);
    return res.status(400).json({
      success: false,
      message: 'Invalid or corrupted uploaded file.'
    });
  }
};
