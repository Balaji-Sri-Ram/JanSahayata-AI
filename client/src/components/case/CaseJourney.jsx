import React, { useEffect, useMemo, useRef, useState } from 'react';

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

function formatAgo(ts) {
  if (!ts) return '—';
  return `${formatDurationShort(Math.max(0, Date.now() - new Date(ts).getTime()))} ago`;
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
  if (status === 'Submitted') return 'Next: Accepted or Under Review';
  if (status === 'Under Review') return 'Next: Accepted or In Progress';
  if (status === 'Accepted') return 'Next: In Progress';
  if (['In Progress', 'Awaiting Citizen', 'Escalated', 'Disputed'].includes(status)) {
    return 'Next: Resolved (needs completion note; photo & GPS optional)';
  }
  if (status === 'Resolved') return 'Next: Citizen Verification → Closed';
  if (status === 'Closed') return 'Closed';
  return '—';
}

function StageMotif({ stageKey, animated = true }) {
  if (stageKey === 'Submitted') {
    return (
      <svg viewBox="0 0 24 24" className={`w-4 h-4 ${animated ? 'cj-doc-drop' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <rect x="7" y="13" width="6" height="3" rx="0.5" />
      </svg>
    );
  }
  if (stageKey === 'Under Review') {
    return (
      <svg viewBox="0 0 24 24" className={`w-4 h-4 ${animated ? 'cj-scan-sweep' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    );
  }
  if (stageKey === 'Accepted') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (stageKey === 'In Progress') {
    return (
      <svg viewBox="0 0 24 24" className={`w-4 h-4 ${animated ? 'cj-gear-spin' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  }
  if (stageKey === 'Resolved') {
    return (
      <span className="relative inline-flex items-center justify-center" aria-hidden="true">
        {animated && <span className="absolute inset-0 rounded-full border border-current cj-ring-expand" />}
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    );
  }
  if (stageKey === 'Verification') {
    return (
      <svg viewBox="0 0 24 24" className={`w-4 h-4 ${animated ? 'cj-pulse-gentle' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={`w-4 h-4 ${animated ? 'cj-seal-settle' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export default function CaseJourney({
  complaint,
  fastTransition = false,
  onVisibilityChange
}) {
  const containerRef = useRef(null);
  const popoverRef = useRef(null);
  const [openStageKey, setOpenStageKey] = useState(null);

  useEffect(() => {
    setOpenStageKey(null);
  }, [complaint?.complaintId]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined' || !onVisibilityChange) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => onVisibilityChange(!entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onVisibilityChange]);

  useEffect(() => {
    if (!openStageKey) return undefined;
    const onDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpenStageKey(null);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpenStageKey(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [openStageKey]);

  const journey = useMemo(() => {
    const updates = [...(complaint?.progressUpdates || [])].sort(
      (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
    );
    const activeIdx = getActiveStageIndex(complaint?.status);
    const nowMs = Date.now();

    const findEntry = (key) => {
      if (key === 'Submitted') {
        return updates.find((u) => u.status === 'Submitted') ||
          (complaint?.createdAt ? { timestamp: complaint.createdAt, officer: { name: complaint?.citizenDetails?.name || 'Citizen' } } : null);
      }
      if (key === 'Verification') return updates.find((u) => u.status === 'Resolved') || null;
      return updates.find((u) => u.status === key) || null;
    };

    const nodes = STAGES.map((st, idx) => {
      const entry = findEntry(st.key);
      const nextEntry = STAGES.slice(idx + 1).map((s) => findEntry(s.key)).find(Boolean);
      const state = idx < activeIdx ? 'completed' : idx === activeIdx ? 'current' : 'upcoming';

      let timeSpent = '—';
      if (entry?.timestamp) {
        if (state === 'current') {
          timeSpent = formatDurationShort(nowMs - new Date(entry.timestamp).getTime());
        } else if (nextEntry?.timestamp) {
          timeSpent = formatDurationShort(new Date(nextEntry.timestamp).getTime() - new Date(entry.timestamp).getTime());
        } else if (st.key === 'Closed') {
          timeSpent = 'Closed';
        }
      }

      const stageNotesCount = updates.filter((u) => u.status === st.key).length;

      return {
        ...st,
        index: idx + 1,
        state,
        entry,
        actor: entry?.officer?.name || '—',
        relativeTime: entry?.timestamp ? formatAgo(entry.timestamp) : '—',
        exactTime: entry?.timestamp
          ? new Date(entry.timestamp).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit'
            })
          : '—',
        timeSpent,
        notesCount: stageNotesCount
      };
    });

    const prevUpdate = updates.length >= 2 ? updates[updates.length - 2] : null;
    const currentNode = nodes[activeIdx];
    return { nodes, activeIdx, prevUpdate, currentNode };
  }, [complaint]);

  if (!complaint) return null;

  const staggerMs = fastTransition ? 20 : 60;
  const completedPct = Math.round((journey.activeIdx / (STAGES.length - 1)) * 100);
  const isEscalated = complaint.status === 'Escalated' || complaint.escalation?.isEscalated;
  const isDisputed = complaint.status === 'Disputed' || complaint.dispute?.isDisputed;
  const isAwaitingCitizen = complaint.status === 'Awaiting Citizen' || complaint.pendingInfoRequest?.isPending;
  const activePopoverNode = journey.nodes.find((n) => n.key === openStageKey) || null;

  return (
    <section ref={containerRef} aria-label="Case journey" className="py-2 space-y-2.5 relative">
      {/* Horizontal Track (scrolls on mobile) */}
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[660px] px-4 pt-1">
          <div className="absolute left-10 right-10 top-5 h-0.5 bg-slate-200" aria-hidden="true" />
          <div
            className="absolute left-10 top-5 h-0.5 bg-[#0b2545] transition-all duration-500"
            style={{ width: `calc(${completedPct}% - 5rem)` }}
            aria-hidden="true"
          />

          <ol aria-label="Case lifecycle stages" className="grid grid-cols-7 gap-2 relative z-10">
            {journey.nodes.map((node, idx) => {
              const isCompleted = node.state === 'completed';
              const isCurrent = node.state === 'current';

              return (
                <li
                  key={node.key}
                  aria-current={isCurrent ? 'step' : undefined}
                  style={{ animationDelay: `${idx * staggerMs}ms` }}
                  className="cj-node-enter flex flex-col items-center text-center"
                >
                  <button
                    type="button"
                    onClick={() => setOpenStageKey((k) => (k === node.key ? null : node.key))}
                    aria-expanded={openStageKey === node.key}
                    aria-label={`${node.label}, ${node.state}, ${node.relativeTime}`}
                    className={`rounded-full flex items-center justify-center transition-transform cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${
                      isCurrent
                        ? 'w-9 h-9 bg-blue-700 text-white ring-4 ring-blue-100 cj-pulse-gentle'
                        : isCompleted
                          ? 'w-8 h-8 bg-[#0b2545] text-white'
                          : 'w-8 h-8 bg-white border-2 border-slate-300 text-slate-500 text-xs font-mono font-semibold'
                    }`}
                  >
                    {isCurrent ? (
                      <StageMotif stageKey={node.key} animated />
                    ) : isCompleted ? (
                      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <span>{node.index}</span>
                    )}
                  </button>

                  <span
                    className={`mt-1.5 text-[13px] leading-tight ${
                      isCurrent
                        ? 'font-semibold text-slate-900'
                        : isCompleted
                          ? 'font-medium text-slate-800'
                          : 'text-slate-500'
                    }`}
                  >
                    {node.label}
                  </span>

                  {(isCompleted || isCurrent) && (
                    <span className="text-xs font-mono text-slate-500 mt-0.5">
                      {node.relativeTime}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Node Details Popover */}
      {activePopoverNode && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`${activePopoverNode.label} details`}
          className="bg-white border border-slate-200 rounded-lg p-3 shadow-md flex flex-wrap items-center justify-between gap-4 text-xs"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-800 inline-flex items-center justify-center shrink-0">
              <StageMotif stageKey={activePopoverNode.key} animated />
            </span>
            <div>
              <div className="text-sm font-semibold text-slate-900">{activePopoverNode.label}</div>
              <div className="text-slate-600">Officer: {activePopoverNode.actor}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            <span>
              Time: <strong className="font-mono text-slate-900">{activePopoverNode.exactTime}</strong>
            </span>
            <span>
              Duration: <strong className="font-mono text-slate-900">{activePopoverNode.timeSpent}</strong>
            </span>
            <span>
              Notes: <strong className="font-mono text-slate-900">{activePopoverNode.notesCount}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Single Summary Line */}
      <p className="text-xs text-slate-600 px-1">
        <span>
          Previous:{' '}
          <strong className="text-slate-800">
            {journey.prevUpdate
              ? `${journey.prevUpdate.status} by ${journey.prevUpdate.officer?.name || '—'} · ${formatAgo(journey.prevUpdate.timestamp)}`
              : '—'}
          </strong>
        </span>
        <span className="mx-1.5 text-slate-400">→</span>
        <span>
          Now: <strong className="text-slate-900">{complaint.status}</strong>
          {journey.currentNode?.timeSpent && journey.currentNode.timeSpent !== '—'
            ? ` · ${journey.currentNode.timeSpent}`
            : ''}
        </span>
        <span className="mx-1.5 text-slate-400">→</span>
        <span>{getNextStepText(complaint.status)}</span>
      </p>

      {/* Branch States (single coloured strip, not extra boxes) */}
      {isEscalated && (
        <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center gap-2">
          <span className="font-semibold">Escalated to {complaint.escalation?.escalatedTo || 'Senior Cell'}</span>
          {complaint.escalation?.escalationReason && <span>— {complaint.escalation.escalationReason}</span>}
          {complaint.escalation?.escalatedAt && (
            <span className="font-mono text-amber-800 ml-auto">{formatAgo(complaint.escalation.escalatedAt)}</span>
          )}
        </div>
      )}

      {isDisputed && (
        <div className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-950 flex flex-wrap items-center gap-2">
          <span className="font-semibold">Disputed (returned to In Progress):</span>
          <span>{complaint.dispute?.reason || 'Citizen disputed resolution'}</span>
          {complaint.dispute?.createdAt && (
            <span className="font-mono text-red-800 ml-auto">{formatAgo(complaint.dispute.createdAt)}</span>
          )}
        </div>
      )}

      {isAwaitingCitizen && (
        <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center gap-2">
          <span className="font-semibold">Info requested from citizen</span>
          <span>— waiting since {formatAgo(complaint.pendingInfoRequest?.requestedAt)}</span>
        </div>
      )}
    </section>
  );
}
