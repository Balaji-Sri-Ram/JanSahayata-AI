import React from 'react';
import { CALL_PHASES, CALL_PROGRESS_STEPS } from '../../services/helplineStateMachine';
import { useLanguage } from '../../context/LanguageContext';

const PHASE_TO_STEP_INDEX = {
  [CALL_PHASES.GREETING]: 0,
  [CALL_PHASES.DEPARTMENT]: 1,
  [CALL_PHASES.CONFIRM]: 2,
  [CALL_PHASES.LISTENING]: 3,
  [CALL_PHASES.REVIEW]: 4,
  [CALL_PHASES.DONE]: 5,
};

export default function StepProgress({ phase, langCode = 'en' }) {
  const { t } = useLanguage();
  const idx = PHASE_TO_STEP_INDEX[phase];
  if (idx === undefined) return null;

  const step = CALL_PROGRESS_STEPS[idx];
  const percent = Math.round(((idx + 1) / CALL_PROGRESS_STEPS.length) * 100);
  const label = t(step.titleKey, langCode) || step.fallbackLabel;

  return (
    <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <p className="text-xs sm:text-sm font-semibold text-slate-800">
          {t('vhStepOf', langCode)} {step.stepNumber} {t('vhOf', langCode)}{' '}
          {CALL_PROGRESS_STEPS.length}:{' '}
          <span className="text-[#0b2545] font-bold">{label}</span>
        </p>
        <span className="text-[11px] font-mono font-semibold text-emerald-700">
          {step.stepNumber}/{CALL_PROGRESS_STEPS.length}
        </span>
      </div>
      <div
        className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={step.stepNumber}
        aria-valuemin={1}
        aria-valuemax={CALL_PROGRESS_STEPS.length}
        aria-label={`${t('vhStepOf', langCode)} ${step.stepNumber} ${t('vhOf', langCode)} ${CALL_PROGRESS_STEPS.length}: ${label}`}
      >
        <div
          className="h-full bg-emerald-600 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
