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
  Flame,
  Printer,
  Keyboard,
  ArrowRightLeft
} from 'lucide-react';
import StatusBadge from '../StatusBadge';
import UrgencyBadge from '../UrgencyBadge';
import SlaClock from './SlaClock';

const LEFT_ACCENT_BY_STATUS = {
  Submitted: 'border-l-amber-500',
  'Under Review': 'border-l-gov-600',
  Accepted: 'border-l-indigo-600',
  'In Progress': 'border-l-sky-600',
  'Awaiting Citizen': 'border-l-amber-600',
  Escalated: 'border-l-purple-700',
  Disputed: 'border-l-red-600',
  Resolved: 'border-l-tiranga-green',
  Closed: 'border-l-slate-500',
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
  onPrintDossier,
  onOpenShortcuts,
  onOpenTransfer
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
  const leftAccent = LEFT_ACCENT_BY_STATUS[status] || 'border-l-gov-700';

  let primaryAction = null;
  if (status === 'Submitted') {
    primaryAction = {
      label: 'Accept',
      onClick: () => onStatusChange('Accepted'),
      className: 'gov-btn-primary text-xs px-3 h-9 rounded-lg',
      disabled: updatingStatus
    };
  } else if (['Under Review', 'Accepted', 'Escalated'].includes(status)) {
    primaryAction = {
      label: 'Start work',
      onClick: () => onStatusChange('In Progress'),
      className: 'gov-btn-primary bg-gov-700 hover:bg-gov-800 text-xs px-3 h-9 rounded-lg',
      disabled: updatingStatus
    };
  } else if (['In Progress', 'Awaiting Citizen', 'Disputed'].includes(status)) {
    primaryAction = {
      label: 'Mark Resolved',
      onClick: onOpenResolve,
      className: 'gov-btn-success text-xs px-3 h-9 rounded-lg',
      disabled: false
    };
  }

  const canUnderReview = ['Submitted', 'Escalated'].includes(status);
  const canResolve = !['Resolved', 'Closed'].includes(status);
  const canRequestInfo = !['Resolved', 'Closed', 'Awaiting Citizen'].includes(status);
  const canEscalate = !['Escalated', 'Closed'].includes(status);

  const syncTooltip =
    syncStatus === 'error'
      ? 'Offline / Sync failed — click to retry'
      : `Live · Synced ${lastSyncedSecondsAgo}s ago — click to sync`;

  return (
    <div
      className="sticky top-0 z-40 rounded-xl bg-white/95 backdrop-blur border border-slate-200 shadow-gov-card"
    >
      <div className="px-3.5 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2">
        {/* Row 1 / Left: Back to Queue, ID + Copy, Status, Urgency, SLA */}
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap md:flex-nowrap">
          <Link
            to="/staff/complaints"
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-navy-900 min-h-[36px] md:min-h-[32px] px-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Queue</span>
          </Link>

          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">|</span>

          <div className="inline-flex items-center gap-1 shrink-0">
            <span className="text-xs sm:text-sm font-mono font-bold text-navy-900 whitespace-nowrap">
              {complaint.complaintId}
            </span>
            <button
              type="button"
              onClick={onCopyId}
              aria-label="Copy complaint ID"
              title="Copy complaint ID"
              className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-tiranga-green" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="shrink-0">
            <StatusBadge status={status} size="sm" />
          </div>
          <div className="shrink-0">
            <UrgencyBadge urgency={complaint.urgency} size="sm" />
          </div>
          <div className="shrink-0">
            <SlaClock slaDueAt={complaint.slaDueAt} status={status} />
          </div>
        </div>

        {/* Row 2 / Right: Prev/Next ("1 of 14"), Sync (with live dot), Primary Action, More */}
        <div className="flex items-center justify-between md:justify-end gap-1.5 w-full md:w-auto shrink-0">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden h-9 shrink-0">
            <button
              type="button"
              disabled={!prevId}
              onClick={() => prevId && onNavigateComplaint(prevId, 'prev')}
              aria-label="Previous complaint in queue"
              title={prevId ? `Previous: ${prevId} (J or ←)` : 'First complaint in queue'}
              className="w-8 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed border-r border-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-gov-600"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {queuePositionText && (
              <span className="px-2 text-[11px] font-mono text-slate-700 bg-slate-50 h-9 inline-flex items-center border-r border-slate-200 whitespace-nowrap">
                {queuePositionText}
              </span>
            )}
            <button
              type="button"
              disabled={!nextId}
              onClick={() => nextId && onNavigateComplaint(nextId, 'next')}
              aria-label="Next complaint in queue"
              title={nextId ? `Next: ${nextId} (K or →)` : 'Last complaint in queue'}
              className="w-8 h-9 inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-gov-600"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onSync}
              disabled={syncing}
              aria-label={syncTooltip}
              title={syncTooltip}
              className="relative w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
            >
              {syncStatus === 'error' && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-600"
                />
              )}
              {syncStatus === 'synced' && !syncing ? (
                <Check className="w-3.5 h-3.5 text-tiranga-green" />
              ) : (
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              )}
            </button>

            {onPrintDossier && (
              <button
                type="button"
                onClick={onPrintDossier}
                aria-label="Print or save Case Dossier as PDF"
                title="Print / Save Case Dossier as PDF (P)"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            )}

            {onOpenShortcuts && (
              <button
                type="button"
                onClick={onOpenShortcuts}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <Keyboard className="w-3.5 h-3.5" />
              </button>
            )}

            {canUnderReview && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => onStatusChange('Under Review')}
                title="Move grievance to Under Review"
                className="h-9 px-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 disabled:opacity-40 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <span>Under Review</span>
              </button>
            )}

            {canRequestInfo && (
              <button
                type="button"
                onClick={onOpenRequestInfo}
                title="Ask citizen for clarification (pauses SLA)"
                className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-xs font-semibold text-amber-900 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-amber-700" />
                <span className="hidden xl:inline">Request Info</span>
              </button>
            )}
            {!['Resolved', 'Closed'].includes(status) && onOpenTransfer && (
              <button
                type="button"
                onClick={onOpenTransfer}
                title="Transfer complaint to another department"
                className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-xs font-semibold text-indigo-900 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-700" />
                <span className="hidden xl:inline">Transfer</span>
              </button>
            )}

            {canEscalate && (
              <button
                type="button"
                onClick={onOpenEscalate}
                title="Escalate to senior directorate"
                className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/70 hover:bg-purple-100/80 text-xs font-semibold text-purple-900 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <Flame className="w-3.5 h-3.5 text-purple-700" />
                <span className="hidden xl:inline">Escalate</span>
              </button>
            )}

            {primaryAction && (
              <button
                type="button"
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled}
                className={`${primaryAction.className} hidden md:inline-flex items-center cursor-pointer whitespace-nowrap`}
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
