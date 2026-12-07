import React, { useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { STATUS_CONFIG } from '../StatusBadge';
import { AuthenticatedImage, AuthenticatedMediaLink } from '../AuthenticatedMedia';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'status', label: 'Status' },
  { id: 'notes', label: 'Notes' },
  { id: 'citizen', label: 'Citizen' },
];

function formatRelative(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function classifyUpdate(entry) {
  const msg = (entry.message || '').toLowerCase();
  if (
    entry.status === 'Awaiting Citizen' ||
    entry.status === 'Disputed' ||
    entry.officer?.role === 'Citizen' ||
    msg.includes('citizen') ||
    msg.includes('requested additional information')
  ) {
    return 'citizen';
  }
  if (
    entry.visibility === 'internal' ||
    (entry.media && entry.media.length > 0) ||
    (!msg.startsWith('status moved') && !msg.startsWith('status updated') && !msg.startsWith('grievance registered'))
  ) {
    return 'notes';
  }
  return 'status';
}

export default function ActivityLog({ updates = [], newEntryKeys = new Set() }) {
  const [filter, setFilter] = useState('all');

  const ordered = useMemo(() => [...(updates || [])].reverse(), [updates]);
  const filtered = useMemo(() => {
    if (filter === 'all') return ordered;
    return ordered.filter((u) => classifyUpdate(u) === filter);
  }, [ordered, filter]);

  return (
    <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-200">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Activity <span className="font-mono text-xs font-normal text-slate-500">({filtered.length})</span>
        </h2>

        <div
          role="group"
          aria-label="Filter activity log"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`px-2.5 min-h-[28px] rounded-md transition-colors cursor-pointer ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-4 py-4 text-xs text-slate-500">
          No matching activity entries.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((entry, index) => {
            const cfg = STATUS_CONFIG[entry.status] || STATUS_CONFIG.Submitted;
            const exactTime = new Date(entry.timestamp).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit'
            });
            const isInternal = entry.visibility === 'internal';
            const entryKey = entry._id || `${entry.timestamp}-${entry.status}-${entry.message}`;
            const isNew = newEntryKeys && newEntryKeys.has(entryKey);

            return (
              <div
                key={entry._id || index}
                className={`px-4 py-2.5 space-y-1 ${
                  isNew ? 'bg-blue-50/70 case-flash' : isInternal ? 'bg-amber-50/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className={`px-2 py-0.5 rounded font-semibold ${cfg.bg}`}>
                      {entry.status}
                    </span>
                    {isInternal && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-medium">
                        <Lock className="w-3 h-3" />
                        <span>Internal</span>
                      </span>
                    )}
                    {isNew && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-semibold">
                        New
                      </span>
                    )}
                    {entry.officer?.name && (
                      <span className="font-medium text-slate-800 truncate">{entry.officer.name}</span>
                    )}
                  </div>
                  <span className="font-mono text-slate-500 shrink-0" title={exactTime}>
                    {formatRelative(entry.timestamp)}
                  </span>
                </div>

                {entry.message && (
                  <p className="text-sm text-slate-800 leading-snug line-clamp-2 max-w-prose">
                    {entry.message}
                  </p>
                )}

                {entry.media && entry.media.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.media.map((item, mIdx) => (
                      <AuthenticatedMediaLink
                        key={mIdx}
                        src={item}
                        className="w-11 h-11 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 block"
                      >
                        <AuthenticatedImage
                          src={item}
                          alt="Activity attachment"
                          className="w-full h-full object-cover"
                        />
                      </AuthenticatedMediaLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
