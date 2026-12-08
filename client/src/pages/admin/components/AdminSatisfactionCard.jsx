import React from 'react';
import { Star, Award, Building2 } from 'lucide-react';

export default function AdminSatisfactionCard({ satisfactionStats }) {
  if (!satisfactionStats) return null;

  const {
    avgRating,
    totalRated = 0,
    starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    departmentRatings = [],
    officerLeaderboard = []
  } = satisfactionStats;

  return (
    <section aria-label="Citizen satisfaction and officer rating leaderboard" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* 1. Overall Citizen Star Rating */}
      <div className="gov-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
              <span>Citizen Satisfaction</span>
            </h2>
            <p className="text-[11px] text-slate-500">Verified citizen resolution ratings</p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
            {avgRating != null ? `${avgRating} / 5` : 'No ratings'}
          </span>
        </div>

        <div className="space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = starCounts[star] || 0;
            const pct = totalRated > 0 ? Math.round((count / totalRated) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-mono font-semibold text-slate-700 shrink-0">{star}★</span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[11px] text-slate-600">{count}</span>
              </div>
            );
          })}
          <p className="text-[11px] text-slate-500 pt-1">
            Based on {totalRated} citizen feedback {totalRated === 1 ? 'submission' : 'submissions'}.
          </p>
        </div>
      </div>

      {/* 2. Department Rating Breakdown */}
      <div className="gov-card p-5 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#0b2545]" />
            <span>Top-Rated Departments</span>
          </h2>
          <p className="text-[11px] text-slate-500">Average citizen score by department</p>
        </div>

        {departmentRatings.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No rated department resolutions yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {departmentRatings.map((d) => (
              <div key={d.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 truncate">{d.name}</span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span>{d.avgRating}</span>
                  <span className="text-[10px] font-normal text-slate-500">({d.count})</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Officer Rating Leaderboard */}
      <div className="gov-card p-5 space-y-3">
        <div className="border-b border-slate-100 pb-2.5">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#0b2545]" />
            <span>Officer Rating Leaderboard</span>
          </h2>
          <p className="text-[11px] text-slate-500">Highest-rated resolving officers</p>
        </div>

        {officerLeaderboard.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No officer ratings recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {officerLeaderboard.map((o, idx) => (
              <div key={o.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-full bg-[#0b2545] text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{o.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{o.department}</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 shrink-0">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span>{o.avgRating}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
