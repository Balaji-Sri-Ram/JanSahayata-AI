import React from "react";

export default function AdminActivityTab({ auditLogs = [] }) {
  return (
        <div className="space-y-5 animate-in fade-in duration-150">
          
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded bg-purple-700 text-white text-[10px] font-bold font-mono">
                  SECURITY LOG
                </span>
                <span className="text-xs text-slate-500 font-semibold">Government of India • DARPG</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                Official Audit Trail
              </h1>
              <p className="text-xs text-slate-500">
                Chronological security log of all system actions, status updates, and officer registrations
              </p>
            </div>

            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              {auditLogs.length} Log Records
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No audit log entries recorded.
              </div>
            ) : (
              auditLogs.map(log => (
                <div key={log._id} className="p-4 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] font-bold text-[#0b2545] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {log.action}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          By: {log.performedBy?.name || 'Super Administrator'}
                        </span>
                        {log.targetId && (
                          <span className="text-[11px] text-slate-500 font-mono">
                            Target: {log.targetId}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {log.details}
                      </p>
                    </div>

                    <div className="text-right text-[11px] text-slate-400 font-mono shrink-0">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
  );
}
