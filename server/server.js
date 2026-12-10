import dotenv from 'dotenv';
import { getJwtSecret, getTurnstileConfig } from './config/security.js';
import { connectDB } from './config/db.js';
import { startSlaMonitor } from './services/slaMonitorService.js';
import { startReportScheduler } from './services/reportSchedulerService.js';
import { initProcessErrorTracking } from './utils/errorTracker.js';
import { logger } from './utils/logger.js';
import app from './app.js';

dotenv.config();
initProcessErrorTracking();

// Fail fast if JWT_SECRET or Turnstile config is invalid
getJwtSecret();
getTurnstileConfig();

// Connect to MongoDB
connectDB();

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  logger.info('server_started', {
    port: PORT,
    clientOrigin: process.env.CLIENT_URL || 'http://localhost:5173'
  });
  startSlaMonitor();
  startReportScheduler();
});
