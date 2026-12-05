import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function StepHint() {
  const { t } = useLanguage();

  const steps = [t('slStep1'), t('slStep2'), t('slStep3')];

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-2 shadow-2xs animate-in fade-in duration-200 motion-reduce:animate-none"
      aria-label="Demo login steps"
    >
      {steps.map((label, idx) => (
        <React.Fragment key={label}>
          <span className="inline-flex items-center gap-1.5 text-[#0b2545]">
            <span>{label}</span>
          </span>
          {idx < steps.length - 1 && (
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
