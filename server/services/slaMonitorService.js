import { Complaint } from '../models/Complaint.js';
import { AuditLog } from '../models/AuditLog.js';

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Scan active complaints for approaching SLA deadlines (< 4h) and breached SLAs.
 * - Sends an internal SLA warning note once when < 4 hours remain.
 * - Auto-escalates breached Critical/High complaints (or any complaint overdue > 24h).
 */
export async function runSlaSweep() {
  const now = new Date();
  const warningCutoff = new Date(now.getTime() + FOUR_HOURS_MS);

  const candidates = await Complaint.find({
    status: { $nin: ['Resolved', 'Closed', 'Escalated', 'Awaiting Citizen'] },
    slaDueAt: { $ne: null, $lte: warningCutoff }
  }).limit(200);

  let warned = 0;
  let escalated = 0;

  for (const complaint of candidates) {
    const dueMs = new Date(complaint.slaDueAt).getTime();
    const overdueMs = now.getTime() - dueMs;

    if (overdueMs > 0) {
      const shouldEscalate =
        complaint.urgency === 'Critical' ||
        complaint.urgency === 'High' ||
        overdueMs >= TWENTY_FOUR_HOURS_MS;

      if (shouldEscalate) {
        const previousStatus = complaint.status;
        complaint.status = 'Escalated';
        complaint.escalatedAt = now;
        complaint.escalatedTo = 'Directorate SLA Escalation Cell';
        complaint.escalationReason = 'Auto-escalated: Statutory SLA deadline breached';
        complaint.progressUpdates.push({
          status: 'Escalated',
          message: 'Case automatically escalated to Directorate SLA Escalation Cell due to SLA breach.',
          notes: 'Automated SLA Monitor escalation',
          visibility: 'public',
          updatedByName: 'JanSahayata SLA Engine',
          updatedByRole: 'SYSTEM',
          timestamp: now
        });
        await complaint.save();

        await AuditLog.logAction({
          action: 'COMPLAINT_AUTO_ESCALATED',
          performedBy: {
            name: 'JanSahayata SLA Engine',
            role: 'SYSTEM'
          },
          targetType: 'Complaint',
          targetId: complaint.complaintId,
          details: `Auto-escalated from ${previousStatus} (${complaint.urgency}) after SLA breach`,
          metadata: {
            previousStatus,
            departmentId: complaint.department?.id,
            slaDueAt: complaint.slaDueAt
          }
        }).catch(() => {});

        escalated += 1;
        continue;
      }
    }

    if (overdueMs <= 0 && !complaint.slaWarningSent) {
      complaint.slaWarningSent = true;
      complaint.progressUpdates.push({
        status: complaint.status,
        message: 'SLA Warning: Less than 4 hours remaining before statutory SLA deadline.',
        notes: 'Automated pre-breach SLA warning',
        visibility: 'internal',
        updatedByName: 'JanSahayata SLA Engine',
        updatedByRole: 'SYSTEM',
        timestamp: now
      });
      await complaint.save();
      warned += 1;
    }
  }

  return {
    checked: candidates.length,
    warned,
    escalated,
    sweptAt: now.toISOString()
  };
}

export function startSlaMonitor(intervalMs = 5 * 60 * 1000) {
  const timer = setInterval(() => {
    runSlaSweep().catch((err) => {
      console.error('[SLA Monitor Error]', err?.message || err);
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
}
