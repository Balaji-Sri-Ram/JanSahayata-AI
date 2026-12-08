import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

function formatDuration(ms) {
  const abs = Math.abs(ms);
  const totalMinutes = Math.floor(abs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export default function SlaClock({ slaDueAt, status }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  if (status === 'Closed' || status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{status === 'Closed' ? 'SLA Closed' : 'Resolved'}</span>
      </span>
    );
  }

  if (!slaDueAt) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-100 text-slate-600 text-xs font-medium whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>No SLA set</span>
      </span>
    );
  }

  const dueMs = new Date(slaDueAt).getTime();
  if (!Number.isFinite(dueMs)) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-100 text-slate-600 text-xs font-medium whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>No SLA set</span>
      </span>
    );
  }

  const diffMs = dueMs - now;
  const isOverdue = diffMs < 0;
  const isUrgent = !isOverdue && diffMs <= 12 * 3600000;

  const dueLabel = new Date(dueMs).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });

  const toneClass = isOverdue
    ? 'border-red-300 bg-red-600 text-white'
    : isUrgent
      ? 'border-amber-300 bg-amber-100 text-amber-950'
      : 'border-gov-200 bg-gov-50 text-gov-900';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${toneClass}`}
      title={`SLA Target: ${dueLabel}`}
    >
      {isOverdue ? (
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Clock className="w-3.5 h-3.5 shrink-0" />
      )}
      <span className="font-mono">
        {isOverdue ? `Overdue ${formatDuration(diffMs)}` : `Due ${formatDuration(diffMs)}`}
      </span>
    </span>
  );
}
