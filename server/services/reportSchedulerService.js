import { ScheduledReport } from '../models/ScheduledReport.js';
import { sendReportDispatchEmail } from './emailService.js';

const SCHEDULER_INTERVAL_MS = 60 * 1000;
let schedulerHandle = null;

export function parseSendTime(sendTime = '09:00') {
  const match = String(sendTime || '09:00').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return { hours: 9, minutes: 0 };
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return { hours, minutes };
}

export function computeNextRunAt({
  recurrence = 'daily',
  sendTime = '09:00',
  dayOfWeek = 1,
  dayOfMonth = 1,
  fromDate = new Date()
}) {
  const { hours, minutes } = parseSendTime(sendTime);
  const base = new Date(fromDate.getTime());

  if (recurrence === 'daily') {
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0);
    if (candidate.getTime() <= base.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate;
  }

  if (recurrence === 'weekly') {
    const targetDay = Math.min(6, Math.max(0, Number(dayOfWeek) || 0));
    const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes, 0, 0);
    let diff = (targetDay - candidate.getDay() + 7) % 7;
    if (diff === 0 && candidate.getTime() <= base.getTime()) {
      diff = 7;
    }
    candidate.setDate(candidate.getDate() + diff);
    return candidate;
  }

  if (recurrence === 'monthly') {
    const targetDom = Math.min(28, Math.max(1, Number(dayOfMonth) || 1));
    let candidate = new Date(base.getFullYear(), base.getMonth(), targetDom, hours, minutes, 0, 0);
    if (candidate.getTime() <= base.getTime()) {
      candidate = new Date(base.getFullYear(), base.getMonth() + 1, targetDom, hours, minutes, 0, 0);
    }
    return candidate;
  }

  return base;
}

export async function processDueScheduledReports() {
  try {
    const now = new Date();
    const dueReports = await ScheduledReport.find({
      active: true,
      nextRunAt: { $lte: now }
    }).limit(20);

    for (const item of dueReports) {
      try {
        await sendReportDispatchEmail({
          recipientEmail: item.recipientEmail,
          senderName: item.senderName,
          senderRole: item.senderRole,
          subject: item.subject,
          reportTitle: item.reportTitle,
          periodLabel: item.periodLabel,
          recordCount: item.recordCount,
          note: item.note,
          summaryRows: item.summaryRows,
          attachments: item.attachments
        });

        item.lastRunAt = now;
        if (item.recurrence === 'once') {
          item.active = false;
        } else {
          item.nextRunAt = computeNextRunAt({
            recurrence: item.recurrence,
            sendTime: item.sendTime,
            dayOfWeek: item.dayOfWeek,
            dayOfMonth: item.dayOfMonth,
            fromDate: new Date(now.getTime() + 1000)
          });
        }
        await item.save();
      } catch (err) {
        console.error('[ReportScheduler] Failed dispatching scheduled report:', err?.message || err);
      }
    }
  } catch (err) {
    console.error('[ReportScheduler] Poll error:', err?.message || err);
  }
}

export function startReportScheduler() {
  if (process.env.NODE_ENV === 'test' || schedulerHandle) return;
  schedulerHandle = setInterval(() => {
    processDueScheduledReports();
  }, SCHEDULER_INTERVAL_MS);
  if (typeof schedulerHandle.unref === 'function') {
    schedulerHandle.unref();
  }
}
