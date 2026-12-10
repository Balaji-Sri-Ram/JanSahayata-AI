import mongoose from 'mongoose';

const scheduledReportSchema = new mongoose.Schema(
  {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    senderName: { type: String, default: 'Official' },
    senderRole: { type: String, default: 'EMPLOYEE' },
    departmentId: { type: String, default: '' },
    recipientEmail: { type: String, required: true, trim: true },
    subject: { type: String, default: '' },
    reportTitle: { type: String, default: 'JanSahayata Report' },
    periodLabel: { type: String, default: 'All Time' },
    recordCount: { type: Number, default: 0 },
    note: { type: String, default: '' },
    summaryRows: { type: Array, default: [] },
    attachments: [
      {
        filename: { type: String, required: true },
        content: { type: String, required: true },
        contentType: { type: String, default: 'text/csv; charset=utf-8' }
      }
    ],
    recurrence: {
      type: String,
      enum: ['once', 'daily', 'weekly', 'monthly'],
      default: 'once'
    },
    sendTime: { type: String, default: '09:00' }, // HH:MM (24h)
    dayOfWeek: { type: Number, min: 0, max: 6, default: 1 }, // 0=Sun..6=Sat
    dayOfMonth: { type: Number, min: 1, max: 28, default: 1 }, // 1..28
    nextRunAt: { type: Date, required: true, index: true },
    lastRunAt: { type: Date, default: null },
    active: { type: Boolean, default: true, index: true }
  },
  { timestamps: true }
);

export const ScheduledReport = mongoose.model('ScheduledReport', scheduledReportSchema);
