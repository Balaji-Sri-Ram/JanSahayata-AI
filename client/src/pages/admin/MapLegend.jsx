import React from 'react';
import { URGENCY_COLORS } from './hotspotClustering';

const URGENCY_LEGEND = [
  { label: 'Low', color: URGENCY_COLORS.Low },
  { label: 'Medium', color: URGENCY_COLORS.Medium },
  { label: 'High', color: URGENCY_COLORS.High },
  { label: 'Critical', color: URGENCY_COLORS.Critical }
];

export default function MapLegend() {
  return (
    <div
      className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600 shrink-0"
      aria-label="Map marker legend"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-bold text-[#0b2545]">Urgency Color:</span>
        {URGENCY_LEGEND.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block border border-white shadow-xs"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <span className="font-bold text-[#0b2545]">Marker Size:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-400 inline-block" aria-hidden="true" />
          <span>Few</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4.5 h-4.5 rounded-full bg-slate-500 inline-block" aria-hidden="true" />
          <span>Many complaints</span>
        </span>
      </div>
    </div>
  );
}
