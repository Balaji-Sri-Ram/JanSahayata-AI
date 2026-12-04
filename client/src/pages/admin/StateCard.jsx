import React from 'react';
import { MapPin } from 'lucide-react';

export default function StateCard({
  state,
  count,
  totalMapped,
  districtsCovered,
  totalDistricts,
  topCategory,
  criticalHighCount,
  onSelect
}) {
  const sharePercent = totalMapped > 0 ? Math.round((count / totalMapped) * 100) : 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(state.id)}
      aria-label={`${state.name}: ${count} complaints, ${districtsCovered} of ${totalDistricts} districts, ${criticalHighCount} critical or high urgency. Explore state hotspots.`}
      className="w-full p-3 rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-md bg-white transition-all cursor-pointer text-left group focus:outline-none focus:ring-2 focus:ring-amber-400"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-5 h-5 rounded-full bg-[#0b2545] flex items-center justify-center shrink-0 border border-slate-300 shadow-xs">
            <MapPin className="w-3 h-3 text-amber-400" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-900 group-hover:text-[#0b2545] transition-colors truncate">
            {state.name}
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-50 text-[#0b2545] border border-amber-300 shrink-0">
          {count} Complaint{count !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-600 mb-2">
        <div className="truncate">
          <span className="text-slate-400">Top: </span>
          <span className="font-semibold text-slate-800">{topCategory || 'General'}</span>
        </div>
        <div className="text-right">
          <span
            className={`font-bold ${
              criticalHighCount > 0 ? 'text-red-600' : 'text-slate-500'
            }`}
          >
            {criticalHighCount} Critical/High
          </span>
        </div>
      </div>

      {/* Share of total progress bar */}
      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2" aria-hidden="true">
        <div
          className="h-full bg-[#0b2545] group-hover:bg-amber-500 transition-colors rounded-full"
          style={{ width: `${Math.max(4, sharePercent)}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span className="text-[10px] text-slate-500 font-medium">
          {districtsCovered} of {totalDistricts} districts
        </span>
        <span className="text-[11px] font-bold text-[#0b2545] group-hover:text-amber-600 group-hover:underline flex items-center gap-1">
          Explore State Hotspots &rarr;
        </span>
      </div>
    </button>
  );
}
