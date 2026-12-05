import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Repeat, X, ArrowRight } from 'lucide-react';

export default function ChronicAlertBadge({ chronicAlert, size = 'sm' }) {
  const [open, setOpen] = useState(false);

  if (!chronicAlert || !chronicAlert.count || chronicAlert.count < 3) {
    return null;
  }

  const related = chronicAlert.relatedComplaints || [];
  const sizeClass = size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap rounded-md border bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 cursor-pointer transition-colors ${sizeClass}`}
        title="Click to view related recurring complaints within 200 m in the last 30 days"
      >
        <Repeat className="w-3 h-3 shrink-0 text-amber-700" />
        <span>Recurring issue: {chronicAlert.count} reports in 30 days</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#0b2545] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Recurring Issue Cluster ({chronicAlert.count} Reports)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-300 hover:text-white"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <p className="text-xs text-slate-600">
                Other complaints in the same category and department within 200 m over the last 30 days:
              </p>

              {related.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No related complaint IDs available.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                  {related.map((rel) => (
                    <Link
                      key={rel.complaintId}
                      to={`/staff/complaints/${rel.complaintId}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between px-3 py-2 hover:bg-slate-50 transition-colors text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-blue-900">{rel.complaintId}</span>
                        <span className="ml-2 text-[11px] text-slate-500">
                          {rel.status} • {rel.distanceMeters ?? 0} m away
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
