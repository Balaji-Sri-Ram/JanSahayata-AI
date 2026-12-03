import React from 'react';
import {
  TrainFront,
  Building2,
  Droplets,
  Zap,
  Construction,
  HeartPulse,
  GraduationCap,
  ShieldAlert,
  Landmark,
} from 'lucide-react';
import { HELPLINE_DEPARTMENTS } from '../../services/helplineStateMachine';

const ICON_MAP = {
  TrainFront,
  Building2,
  Droplets,
  Zap,
  Construction,
  HeartPulse,
  GraduationCap,
  ShieldAlert,
  Landmark,
};

export default function DepartmentGrid({
  langCode = 'en',
  activeKey = null,
  onSelectDepartment,
}) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      role="group"
      aria-label="Choose department"
    >
      {HELPLINE_DEPARTMENTS.map((dept) => {
        const Icon = ICON_MAP[dept.iconName] || Landmark;
        const label = dept.labels[langCode] || dept.labels.en;
        const isPressed = activeKey === dept.key;

        return (
          <button
            key={dept.key}
            type="button"
            onClick={() => onSelectDepartment(dept)}
            className={`min-h-[56px] px-3 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
              isPressed
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-900'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-md text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                isPressed
                  ? 'bg-white text-emerald-700'
                  : 'bg-slate-100 border border-slate-200 text-[#0b2545]'
              }`}
            >
              {dept.key}
            </span>
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isPressed ? 'text-white' : 'text-emerald-700'
              }`}
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm font-semibold leading-tight break-words">
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
