import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { Complaint, computeSlaDueAt } from '../models/Complaint.js';

dotenv.config();

/**
 * One-off migration script to backfill `slaDueAt` on existing complaints
 * that do not have it set yet.
 * Usage: node server/scripts/backfillSlaDueAt.js
 */
const backfillSlaDueAt = async () => {
  try {
    await connectDB();
    console.log('[Migration] Connected to MongoDB.');

    const cursor = Complaint.find({
      $or: [{ slaDueAt: { $exists: false } }, { slaDueAt: null }]
    }).cursor();

    let updated = 0;
    for await (const complaint of cursor) {
      const baseDate = complaint.createdAt || new Date();
      complaint.slaDueAt = computeSlaDueAt(complaint.urgency, baseDate);
      await complaint.save();
      updated += 1;
    }

    console.log(`[Migration] Backfilled slaDueAt on ${updated} complaint(s).`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Migration] Failed to backfill slaDueAt:', error);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

backfillSlaDueAt();
