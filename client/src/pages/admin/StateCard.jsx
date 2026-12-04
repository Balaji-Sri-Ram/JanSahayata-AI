import React from 'react';
import { MapPin, AlertTriangle } from 'lucide-react';

export default function StateCard({
  state,
  count,
  totalMappedCount,
  coveredDistricts,
  totalDistricts,
  topCategory,
  criticalHighCount,
  onSelect,
}) {
  const sharePercent =
    totalMappedCount > 0 ? Math.round((count / totalMappedCount) * 100) : 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(state.id)}
      aria-label={`Explore ${state.name}: ${count} complaint${count === 1 ? '' : 's'}, ${coveredDistricts} of ${totalDistricts} districts covered, top category ${topCategory}`}
      className="w-full p-3 rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-md bg-white transition-all cursor-pointer text-left group focus:outline-none focus:ring-2 focus:ring-amber-400"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center shrink-0 border border-red-200 shadow-xs">
            <MapPin className="w-3.5 h-3.5 text-red-600 fill-red-600" aria-hidden="true" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-900 group-hover:text-[#0b2545] transition-colors truncate">
            {state.name}
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0b2545] text-amber-300 shrink-0">
          {count} Complaint{count === 1 ? '' : 's'}
        </span>
      </div>

      {/* Share of total bar */}
      <div className="mb-2">
        <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
          <span className="truncate">
            Top: <strong className="text-slate-700">{topCategory}</strong>
          </span>
          <span className="font-bold text-slate-700 shrink-0 ml-2">{sharePercent}% share</span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-400 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(sharePercent, count > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-100 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-slate-500 font-medium truncate">
            {coveredDistricts} of {totalDistricts} districts
          </span>
          {criticalHighCount > 0 && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-bold shrink-0">
              <AlertTriangle className="w-2.5 h-2.5" aria-hidden="true" />
              {criticalHighCount} Crit/High
            </span>
          )}
        </div>
        <span className="text-[11px] font-bold text-[#0b2545] group-hover:text-amber-600 group-hover:underline flex items-center gap-1 shrink-0">
          Explore &rarr;
        </span>
      </div>
    </button>
  );
}
