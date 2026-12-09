import express from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/security.js';
import { User } from '../models/User.js';
import { registerRealtimeClient } from '../services/realtimeService.js';

const router = express.Router();

router.get('/stream', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const rawToken =
      (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) ||
      (typeof req.query.token === 'string' ? req.query.token.trim() : null);

    if (!rawToken) {
      return res.status(401).json({ success: false, message: 'Authentication token required.' });
    }

    const decoded = jwt.verify(rawToken, JWT_SECRET);
    if (decoded.purpose) {
      return res.status(401).json({ success: false, message: 'Invalid session token.' });
    }

    const user = await User.findById(decoded.userId).select('_id email role department status tokenVersion');
    if (!user || user.status === 'Disabled' || (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({ success: false, message: 'Session expired or invalid.' });
    }

    return registerRealtimeClient(user, req, res);
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired stream token.' });
  }
});

export default router;
