import React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

const SLA_HOURS_BY_URGENCY = {
  Critical: 24,
  High: 72,
  Medium: 168,
  Low: 360
};

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export default function SlaBadge({ slaDueAt, urgency = 'Medium', status, size = 'sm' }) {
  if (!slaDueAt || status === 'Resolved' || status === 'Closed') {
    return null;
  }

  const sizeClass = size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  if (status === 'Awaiting Citizen') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-medium whitespace-nowrap rounded-md border bg-amber-50 text-amber-800 border-amber-300 ${sizeClass}`}
        title="SLA timer is paused while awaiting citizen reply"
      >
        <Clock className="w-3 h-3 shrink-0" />
        <span>SLA Paused</span>
      </span>
    );
  }

  const dueMs = new Date(slaDueAt).getTime();
  if (Number.isNaN(dueMs)) return null;

  const remainingMs = dueMs - Date.now();

  if (remainingMs < 0) {
    const overdueDays = Math.max(1, Math.ceil(Math.abs(remainingMs) / DAY_MS));
    return (
      <span
        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap rounded-md border bg-red-50 text-red-700 border-red-200 ${sizeClass}`}
        title={`SLA deadline passed (${new Date(dueMs).toLocaleString('en-IN')})`}
      >
        <AlertTriangle className="w-3 h-3 shrink-0" />
        <span>Overdue {overdueDays}d</span>
      </span>
    );
  }

  const totalWindowMs = (SLA_HOURS_BY_URGENCY[urgency] || SLA_HOURS_BY_URGENCY.Medium) * HOUR_MS;
  const isNearDeadline = remainingMs <= totalWindowMs * 0.25;

  const label =
    remainingMs < DAY_MS
      ? `Due in ${Math.max(1, Math.ceil(remainingMs / HOUR_MS))}h`
      : `Due in ${Math.ceil(remainingMs / DAY_MS)}d`;

  const colorClass = isNearDeadline
    ? 'bg-amber-50 text-amber-800 border-amber-300'
    : 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium whitespace-nowrap rounded-md border ${colorClass} ${sizeClass}`}
      title={`SLA deadline: ${new Date(dueMs).toLocaleString('en-IN')}`}
    >
      <Clock className="w-3 h-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
