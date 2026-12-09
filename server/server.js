import dotenv from 'dotenv';
import { getJwtSecret } from './config/security.js';
import { connectDB } from './config/db.js';
import { startSlaMonitor } from './services/slaMonitorService.js';
import app from './app.js';

dotenv.config();

// Fail fast if JWT_SECRET is missing or < 32 chars
getJwtSecret();

// Connect to MongoDB
connectDB();

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`[JanSahayata Server] Platform running on http://localhost:${PORT}`);
  console.log(`[JanSahayata Server] Client Origin: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
  startSlaMonitor();
});
