import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import UrgencyBadge from './UrgencyBadge';
import SlaBadge from './SlaBadge';

export default function NeedsAttentionCard({ items = [], loading = false, error = null, onRetry }) {
  return (
    <div className="gov-card p-5 space-y-3 border-amber-200">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Needs Attention Today
            </h2>
            <p className="text-[11px] text-slate-500">
              Top open Critical/High, overdue, or disputed grievances ordered by deadline
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-6 text-center text-xs text-slate-400">
          Loading priority attention queue...
        </div>
      ) : error ? (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-2.5 py-1 rounded bg-white border border-red-200 text-red-700 font-semibold hover:bg-red-100"
            >
              Retry
            </button>
          )}
        </div>
      ) : items.length === 0 ? (
        <div className="py-5 px-4 rounded-lg bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>No Critical/High, overdue, or disputed grievances require immediate attention.</span>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((c) => (
            <div
              key={c._id || c.complaintId}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors rounded-lg px-2"
            >
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-xs text-blue-900 shrink-0">
                  {c.complaintId}
                </span>
                <span className="text-xs font-medium text-slate-800 truncate max-w-[220px]">
                  {c.category}
                </span>
                <UrgencyBadge urgency={c.urgency} size="sm" />
                <SlaBadge slaDueAt={c.slaDueAt} urgency={c.urgency} status={c.status} size="sm" />
              </div>

              <Link
                to={`/staff/complaints/${c.complaintId}`}
                className="gov-btn-primary text-xs py-1 px-3 self-start sm:self-auto shrink-0"
              >
                <span>Open</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
