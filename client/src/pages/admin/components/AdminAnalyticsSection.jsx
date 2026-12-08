import React from 'react';
import { BarChart3, Clock, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';

export default function AdminAnalyticsSection({ statsData }) {
  if (!statsData) return null;

  const kpis = statsData.kpis || {};
  const sla = statsData.slaStats || { onTime: 0, breached: 0, noSla: 0, tracked: 0, compliancePct: 100 };
  const departments = statsData.departmentWorkload || [];
  const categories = statsData.categoryDistribution || [];

  const totalCategoryCount = categories.reduce((acc, c) => acc + (c.count || 0), 0);

  // Donut SVG math (circumference for r=36 is ~226.2)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const complianceDash = (Math.min(100, Math.max(0, sla.compliancePct)) / 100) * circumference;

  return (
    <section aria-label="Department SLA and performance analytics" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* 1. SLA Compliance & Turnaround Donut */}
      <div className="gov-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0b2545]" />
              <span>SLA Compliance &amp; Turnaround</span>
            </h2>
            <p className="text-[11px] text-slate-500">Deadline adherence across tracked cases</p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-[#0b2545]">
            {kpis.avgResolutionHours ?? '—'}h avg
          </span>
        </div>

        <div className="flex items-center gap-5 pt-1">
          <div className="relative w-24 h-24 shrink-0">
            <svg viewBox="0 0 96 96" className="w-24 h-24 -rotate-90">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={sla.compliancePct >= 80 ? '#046a38' : sla.compliancePct >= 50 ? '#d97706' : '#dc2626'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${complianceDash} ${circumference}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold text-[#0b2545] tabular-nums">
                {sla.compliancePct}%
              </span>
              <span className="text-[10px] text-slate-500 font-medium">On-Time</span>
            </div>
          </div>

          <div className="flex-1 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Within SLA</span>
              </span>
              <span className="font-mono font-bold text-slate-900">{sla.onTime}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>SLA Breached</span>
              </span>
              <span className="font-mono font-bold text-red-700">{sla.breached}</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-slate-500">
              <span>Overall Resolution Rate</span>
              <span className="font-mono font-bold text-[#0b2545]">{kpis.resolutionRate ?? 0}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Department Resolution Rate & Turnaround */}
      <div className="gov-card p-5 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#0b2545]" />
              <span>Department Resolution Rate</span>
            </h2>
            <p className="text-[11px] text-slate-500">Resolved share &amp; turnaround per department</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {departments.slice(0, 5).map((dept) => {
            const pct = dept.resolutionPct ?? (dept.total > 0 ? Math.round((dept.resolved / dept.total) * 100) : 0);
            return (
              <div key={dept._id || dept.name} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800 truncate">{dept.name || dept._id}</span>
                  <span className="font-mono text-[11px] text-slate-600 shrink-0">
                    {dept.resolved}/{dept.total} ({pct}%)
                    {dept.avgHours ? ` · ${dept.avgHours}h` : ''}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0b2545] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          {departments.length === 0 && (
            <p className="text-xs text-slate-500 py-4 text-center">No departmental data yet.</p>
          )}
        </div>
      </div>

      {/* 3. Top Grievance Categories */}
      <div className="gov-card p-5 space-y-3.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#0b2545]" />
              <span>Top Grievance Categories</span>
            </h2>
            <p className="text-[11px] text-slate-500">Share of total reported issues</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {categories.slice(0, 5).map((cat) => {
            const share = totalCategoryCount > 0 ? Math.round((cat.count / totalCategoryCount) * 100) : 0;
            return (
              <div key={cat._id || 'Other'} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 truncate">{cat._id || 'Other'}</span>
                  <span className="font-mono text-[11px] text-slate-600 shrink-0">
                    {cat.count} ({share}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
            );
          })}
          {categories.length === 0 && (
            <p className="text-xs text-slate-500 py-4 text-center">No category data yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}
