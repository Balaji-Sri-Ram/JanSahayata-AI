import React, { useMemo, useState } from 'react';
import { Lock, History, Shield } from 'lucide-react';
import { STATUS_CONFIG } from '../StatusBadge';
import { AuthenticatedImage, AuthenticatedMediaLink } from '../AuthenticatedMedia';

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

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
    (!msg.startsWith('status moved') &&
      !msg.startsWith('status updated') &&
      !msg.startsWith('grievance registered') &&
      !msg.startsWith('complaint registered'))
  ) {
    return 'notes';
  }
  return 'status';
}

const DOT_COLOR_BY_TYPE = {
  status: 'bg-gov-700',
  notes: 'bg-sky-600',
  citizen: 'bg-tiranga-saffron',
  internal: 'bg-amber-600'
};

export default function ActivityLog({ updates = [], newEntryKeys = new Set() }) {
  const [filter, setFilter] = useState('all');

  const ordered = useMemo(() => [...(updates || [])].reverse(), [updates]);

  const counts = useMemo(() => {
    const c = { all: ordered.length, status: 0, notes: 0, citizen: 0 };
    ordered.forEach((u) => {
      const t = classifyUpdate(u);
      c[t] += 1;
    });
    return c;
  }, [ordered]);

  const filtered = useMemo(() => {
    if (filter === 'all') return ordered;
    return ordered.filter((u) => classifyUpdate(u) === filter);
  }, [ordered, filter]);

  const filters = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'status', label: `Status (${counts.status})` },
    { id: 'notes', label: `Notes (${counts.notes})` },
    { id: 'citizen', label: `Citizen (${counts.citizen})` },
  ];

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <h2 className="text-[15px] font-semibold text-navy-900 inline-flex items-center gap-2">
          <History className="w-4 h-4 text-gov-700" />
          <span>Activity Timeline</span>
        </h2>

        <div
          role="group"
          aria-label="Filter activity log"
          className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
        >
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(f.id)}
                className={`px-2.5 min-h-[30px] rounded-md transition-colors duration-150 cursor-pointer ${
                  active ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-6 text-center text-sm text-slate-500">
          No activity entries match this filter yet.
        </div>
      ) : (
        <ol className="relative pl-8 space-y-2.5 before:absolute before:left-3.5 before:top-5 before:bottom-6 before:w-0.5 before:bg-slate-200">
          {filtered.map((entry, index) => {
            const cfg = STATUS_CONFIG[entry.status] || STATUS_CONFIG.Submitted;
            const exactTime = new Date(entry.timestamp).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit'
            });
            const shortTime = new Date(entry.timestamp).toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: 'numeric',
              minute: '2-digit'
            });
            const isInternal = entry.visibility === 'internal';
            const type = isInternal ? 'internal' : classifyUpdate(entry);
            const entryKey = entry._id || `${entry.timestamp}-${entry.status}-${entry.message}`;
            const isNew = newEntryKeys && newEntryKeys.has(entryKey);
            const initials = getInitials(entry.officer?.name);

            return (
              <li
                key={entry._id || index}
                className={`relative rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                  isNew
                    ? 'bg-gov-50/70 border-gov-200 case-flash'
                    : isInternal
                      ? 'bg-amber-50/50 border-amber-200/70'
                      : 'border-transparent hover:bg-slate-50/80 hover:border-slate-200/70'
                }`}
              >
                {/* Avatar / System Dot on Timeline */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-8 top-3 w-7 h-7 rounded-full border-2 border-white shadow-xs inline-flex items-center justify-center text-xs font-semibold text-white ${
                    DOT_COLOR_BY_TYPE[type] || 'bg-slate-600'
                  }`}
                >
                  {initials || <Shield className="w-3.5 h-3.5" />}
                </span>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className={`px-2 py-0.5 rounded font-semibold ${cfg.bg}`}>
                      {entry.status}
                    </span>
                    {isInternal && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                        <Lock className="w-3 h-3" />
                        <span>Personal note</span>
                      </span>
                    )}
                    {isNew && (
                      <span className="px-2 py-0.5 rounded bg-gov-700 text-white font-semibold">
                        New
                      </span>
                    )}
                    {entry.officer?.name && (
                      <span className="font-semibold text-slate-800 truncate">{entry.officer.name}</span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0" title={exactTime}>
                    <span className="font-medium text-slate-700">{formatRelative(entry.timestamp)}</span>
                    <span className="hidden sm:inline text-slate-400"> · {shortTime}</span>
                  </span>
                </div>

                {entry.message && (
                  <p className="text-sm text-slate-800 leading-relaxed mt-1">
                    {entry.message}
                  </p>
                )}

                {entry.media && entry.media.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {entry.media.map((item, mIdx) => (
                      <AuthenticatedMediaLink
                        key={mIdx}
                        src={item}
                        className="w-12 h-12 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 block"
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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
