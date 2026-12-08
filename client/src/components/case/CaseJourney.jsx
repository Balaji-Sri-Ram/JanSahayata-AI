import React, { useMemo } from 'react';
import { Check, ArrowRight } from 'lucide-react';

const STAGES = [
  { key: 'Submitted', label: 'Submitted' },
  { key: 'Under Review', label: 'Under Review' },
  { key: 'Accepted', label: 'Accepted' },
  { key: 'In Progress', label: 'In Progress' },
  { key: 'Resolved', label: 'Resolved' },
  { key: 'Verification', label: 'Verification' },
  { key: 'Closed', label: 'Closed' },
];

function formatDurationShort(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (days > 0) {
    const remH = hrs % 24;
    return remH > 0 ? `${days}d ${remH}h` : `${days}d`;
  }
  return `${hrs}h`;
}

function getActiveStageIndex(status) {
  if (status === 'Submitted') return 0;
  if (status === 'Under Review') return 1;
  if (status === 'Accepted') return 2;
  if (['In Progress', 'Awaiting Citizen', 'Escalated', 'Disputed'].includes(status)) return 3;
  if (status === 'Resolved') return 5;
  if (status === 'Closed') return 6;
  return 0;
}

function getNextStepText(status) {
  if (status === 'Submitted') return 'Accept or review';
  if (status === 'Under Review') return 'Accept or start work';
  if (status === 'Accepted') return 'Start work';
  if (['In Progress', 'Awaiting Citizen', 'Escalated', 'Disputed'].includes(status)) {
    return 'Close the case (note required)';
  }
  if (status === 'Resolved') return 'Citizen verification';
  if (status === 'Closed') return 'Closed';
  return '—';
}

function formatStageStamp(ts) {
  if (!ts) return null;
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function CaseJourney({ complaint }) {
  const journey = useMemo(() => {
    const updates = [...(complaint?.progressUpdates || [])].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );
    const activeIdx = getActiveStageIndex(complaint?.status);
    const nowMs = Date.now();

    const currentEntry =
      [...updates].reverse().find((u) => u.status === complaint?.status) ||
      (complaint?.status === 'Submitted' && complaint?.createdAt ? { timestamp: complaint.createdAt } : null);

    const timeInStage = currentEntry?.timestamp
      ? formatDurationShort(nowMs - new Date(currentEntry.timestamp).getTime())
      : null;

    const stageDates = {};
    if (complaint?.createdAt) {
      stageDates.Submitted = formatStageStamp(complaint.createdAt);
    }
    updates.forEach((u) => {
      if (u.status && u.timestamp && !stageDates[u.status]) {
        stageDates[u.status] = formatStageStamp(u.timestamp);
      }
    });

    const completedPct = Math.round((activeIdx / (STAGES.length - 1)) * 100);
    return { activeIdx, timeInStage, completedPct, stageDates };
  }, [complaint]);

  if (!complaint) return null;

  const stepNum = journey.activeIdx + 1;
  const currentLabel = STAGES[journey.activeIdx]?.label || complaint.status;

  return (
    <section
      aria-label="Case journey"
      className="bg-white rounded-xl border border-slate-200 shadow-gov-card px-4 py-3.5 space-y-3"
    >
      {/* Top bar: step counter + active duration + next action */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-navy-50 text-navy-900 text-xs font-semibold border border-navy-100">
            Step {stepNum} of {STAGES.length}
          </span>
          <span className="text-xs font-semibold text-navy-900">
            {currentLabel}
          </span>
          {journey.timeInStage ? (
            <span className="text-xs text-slate-500 tabular-nums">
              · {journey.timeInStage} in stage
            </span>
          ) : null}
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gov-50 text-gov-900 border border-gov-100 text-xs font-medium">
          <span className="text-gov-700 font-semibold">Next:</span>
          <span>{getNextStepText(complaint.status)}</span>
        </span>
      </div>

      {/* 7-stage horizontal stepper with visible label for every step */}
      <div className="overflow-x-auto -mx-1 px-1 py-1.5">
        <div className="relative min-w-[520px]">
          <div
            className="absolute top-[10px] left-[calc(100%/14)] right-[calc(100%/14)] h-0.5 bg-slate-200"
            aria-hidden="true"
          />
          <div
            className="absolute top-[10px] left-[calc(100%/14)] h-0.5 bg-gov-900 transition-all duration-300"
            style={{ width: `calc((100% - 100% / 7) * ${journey.completedPct / 100})` }}
            aria-hidden="true"
          />
          <ol className="relative z-10 grid grid-cols-7 gap-1">
            {STAGES.map((st, idx) => {
              const isCompleted = idx < journey.activeIdx;
              const isCurrent = idx === journey.activeIdx;
              const stamp = (isCompleted || isCurrent) ? journey.stageDates[st.key] : null;
              return (
                <li
                  key={st.key}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex flex-col items-center text-center gap-1"
                >
                  <span className="h-5 flex items-center justify-center">
                    {isCompleted ? (
                      <span className="w-5 h-5 rounded-full bg-gov-900 text-white inline-flex items-center justify-center shadow-xs">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                    ) : isCurrent ? (
                      <span className="w-5 h-5 rounded-full bg-gov-700 ring-4 ring-gov-100 cj-pulse-gentle inline-flex items-center justify-center">
                        <span className="w-2 h-2 rounded-full bg-white" />
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-white border-2 border-slate-300 text-[10px] font-semibold text-slate-400 inline-flex items-center justify-center">
                        {idx + 1}
                      </span>
                    )}
                  </span>
                  <span
                    className={`text-xs leading-tight mt-0.5 ${
                      isCurrent
                        ? 'font-semibold text-gov-800'
                        : isCompleted
                          ? 'font-medium text-navy-900'
                          : 'text-slate-400'
                    }`}
                  >
                    {st.label}
                  </span>
                  {stamp && (
                    <span className="text-[11px] leading-none text-slate-400 tabular-nums">
                      {stamp}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
