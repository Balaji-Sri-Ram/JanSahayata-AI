import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  CheckCircle2,
  MessageSquarePlus,
  Flame
} from 'lucide-react';
import StatusBadge from '../StatusBadge';
import UrgencyBadge from '../UrgencyBadge';
import SlaClock from './SlaClock';

const TOP_BORDER_BY_STATUS = {
  Submitted: 'border-t-amber-500',
  'Under Review': 'border-t-blue-500',
  Accepted: 'border-t-indigo-600',
  'In Progress': 'border-t-sky-600',
  'Awaiting Citizen': 'border-t-amber-600',
  Escalated: 'border-t-purple-700',
  Disputed: 'border-t-red-600',
  Resolved: 'border-t-emerald-600',
  Closed: 'border-t-slate-500',
};

export default function CaseHeader({
  complaint,
  onCopyId,
  copiedId,
  onStatusChange,
  updatingStatus,
  onOpenResolve,
  onOpenRequestInfo,
  onOpenEscalate,
  onSync,
  syncing = false,
  syncStatus = 'live',
  lastSyncedSecondsAgo = 0,
  prevId = null,
  nextId = null,
  queuePositionText = '',
  onNavigateComplaint,
  scrolledPastJourney = false,
  stageDaysLabel = ''
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  const status = complaint.status;
  const topBorderClass = TOP_BORDER_BY_STATUS[status] || 'border-t-blue-700';

  let primaryAction = null;
  if (status === 'Submitted') {
    primaryAction = {
      label: 'Accept',
      onClick: () => onStatusChange('Accepted'),
      className: 'gov-btn-primary text-xs px-3.5 min-h-[36px]',
      disabled: updatingStatus
    };
  } else if (['Under Review', 'Accepted', 'Escalated'].includes(status)) {
    primaryAction = {
      label: 'Start work',
      onClick: () => onStatusChange('In Progress'),
      className: 'gov-btn-primary bg-sky-700 hover:bg-sky-800 text-xs px-3.5 min-h-[36px]',
      disabled: updatingStatus
    };
  } else if (['In Progress', 'Awaiting Citizen', 'Disputed'].includes(status)) {
    primaryAction = {
      label: 'Mark Resolved',
      onClick: onOpenResolve,
      className: 'gov-btn-success text-xs px-3.5 min-h-[36px]',
      disabled: false
    };
  }

  const canUnderReview = ['Submitted', 'Escalated'].includes(status);
  const canResolve = !['Resolved', 'Closed'].includes(status);
  const canRequestInfo = !['Resolved', 'Closed', 'Awaiting Citizen'].includes(status);
  const canEscalate = !['Escalated', 'Closed'].includes(status);

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-t-2 ${topBorderClass} border-slate-200`}
    >
      <div className="max-w-[1200px] mx-auto px-4 min-h-[64px] py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Queue link, ID + Copy, Status, Urgency, SLA */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <Link
            to="/staff/complaints"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 min-h-[36px] px-1.5 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Queue</span>
          </Link>

          <span className="text-slate-300" aria-hidden="true">|</span>

          <div className="inline-flex items-center gap-1.5">
            <span className="text-sm sm:text-base font-mono font-bold text-slate-900">
              {complaint.complaintId}
            </span>
            <button
              type="button"
              onClick={onCopyId}
              aria-label="Copy complaint ID"
              title="Copy complaint ID"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <StatusBadge status={status} size="md" />
          <UrgencyBadge urgency={complaint.urgency} />
          <SlaClock slaDueAt={complaint.slaDueAt} status={status} />

          {scrolledPastJourney && stageDaysLabel && (
            <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-medium">
              {stageDaysLabel}
            </span>
          )}
        </div>

        {/* Right: Queue position + Prev/Next, Live dot, Sync icon, Primary action, More */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden min-h-[36px]">
            <button
              type="button"
              disabled={!prevId}
              onClick={() => prevId && onNavigateComplaint(prevId, 'prev')}
              aria-label="Previous complaint in queue"
              title={prevId ? `Previous: ${prevId} (Shortcut: J)` : 'First complaint in queue'}
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed border-r border-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {queuePositionText && (
              <span className="px-2.5 text-xs font-mono text-slate-600 bg-slate-50 h-9 inline-flex items-center border-r border-slate-200">
                {queuePositionText}
              </span>
            )}
            <button
              type="button"
              disabled={!nextId}
              onClick={() => nextId && onNavigateComplaint(nextId, 'next')}
              aria-label="Next complaint in queue"
              title={nextId ? `Next: ${nextId} (Shortcut: K)` : 'Last complaint in queue'}
              className="w-9 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span
            className="hidden sm:inline-flex items-center gap-1.5 px-2 text-xs text-slate-600 min-h-[36px]"
            title={syncStatus === 'error' ? 'Connection issue — click Sync to retry' : `Synced ${lastSyncedSecondsAgo}s ago`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                syncStatus === 'error' ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'
              }`}
            />
            <span>{syncStatus === 'error' ? 'Offline' : 'Live'}</span>
          </span>

          <button
            type="button"
            onClick={onSync}
            disabled={syncing}
            aria-label={syncStatus === 'error' ? 'Retry sync' : 'Sync complaint'}
            title={syncStatus === 'error' ? 'Retry sync' : `Synced ${lastSyncedSecondsAgo}s ago — click to sync`}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {syncStatus === 'synced' && !syncing ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            )}
          </button>

          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              disabled={primaryAction.disabled}
              className={`${primaryAction.className} rounded-lg cursor-pointer`}
            >
              {primaryAction.label}
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="More case actions"
              onClick={() => setMenuOpen((o) => !o)}
              className="gov-btn-secondary text-xs px-2.5 min-h-[36px] rounded-lg cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">More</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-52 bg-white rounded-lg border border-slate-200 shadow-lg py-1 z-50 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canUnderReview || updatingStatus}
                  title={canUnderReview ? 'Move grievance to Under Review' : `Not available in ${status} status`}
                  onClick={() => {
                    setMenuOpen(false);
                    onStatusChange('Under Review');
                  }}
                  className="w-full text-left px-3 py-2 min-h-[36px] hover:bg-slate-50 text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Mark Under Review
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={!canResolve}
                  title={canResolve ? 'Submit completion proof and mark Resolved' : `Already ${status}`}
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenResolve();
                  }}
                  className="w-full text-left px-3 py-2 min-h-[36px] hover:bg-slate-50 text-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Resolved</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={!canRequestInfo}
                  title={canRequestInfo ? 'Ask citizen for clarification (pauses SLA)' : `Not available in ${status} status`}
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenRequestInfo();
                  }}
                  className="w-full text-left px-3 py-2 min-h-[36px] hover:bg-slate-50 text-amber-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Request Info</span>
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  role="menuitem"
                  disabled={!canEscalate}
                  title={canEscalate ? 'Escalate to senior directorate' : `Cannot escalate in ${status} status`}
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenEscalate();
                  }}
                  className="w-full text-left px-3 py-2 min-h-[36px] hover:bg-purple-50 text-purple-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2"
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Escalate</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
