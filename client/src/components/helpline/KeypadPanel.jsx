import React from 'react';
import {
  CALL_PHASES,
  HELPLINE_DEPARTMENTS,
  getValidKeysForPhase,
} from '../../services/helplineStateMachine';
import { useLanguage } from '../../context/LanguageContext';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['*', '0', '#'],
];

export default function KeypadPanel({
  phase,
  activeKey,
  langCode = 'en',
  onKeyPress,
}) {
  const { t } = useLanguage();
  const validKeys = getValidKeysForPhase(phase);

  const getSublabel = (digit) => {
    if (phase === CALL_PHASES.GREETING) {
      if (digit === '1') return 'English';
      if (digit === '2') return 'हिन्दी';
      if (digit === '3') return 'తెలుగు';
    }
    if (phase === CALL_PHASES.DEPARTMENT) {
      const dept = HELPLINE_DEPARTMENTS.find((d) => d.key === digit);
      if (dept) return dept.labels[langCode] || dept.labels.en;
    }
    if (phase === CALL_PHASES.CONFIRM) {
      if (digit === '1') return t('vhConfirmBtn', langCode);
      if (digit === '2') return t('vhChangeBtn', langCode);
    }
    if (phase === CALL_PHASES.REVIEW) {
      if (digit === '1') return t('vhConfirmBtn', langCode);
      if (digit === '2') return t('vhEditBtn', langCode);
      if (digit === '3') return t('vhChangeBtn', langCode);
    }
    if (digit === '*') return t('vhBackLabel', langCode);
    if (digit === '0') return t('vhReplay', langCode);
    if (digit === '#') return t('vhHelpLabel', langCode);
    return '';
  };

  return (
    <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-800">
          {t('vhKeypadTitle', langCode)}
        </span>
        <span className="text-[11px] text-slate-600">
          {t('vhKeypadHint', langCode)}
        </span>
      </div>

      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Telephone keypad"
      >
        {KEYPAD_ROWS.flat().map((digit) => {
          const isValid = validKeys.includes(digit);
          const isPressed = activeKey === digit;
          const sub = getSublabel(digit);

          return (
            <button
              key={digit}
              type="button"
              disabled={!isValid}
              onClick={() => onKeyPress(digit)}
              aria-label={`Key ${digit}${sub ? `, ${sub}` : ''}`}
              className={`min-h-[48px] px-2 py-1.5 rounded-lg border flex flex-col items-center justify-center transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
                !isValid
                  ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed'
                  : isPressed
                  ? 'bg-emerald-600 border-emerald-700 text-white'
                  : 'bg-white hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-900 cursor-pointer'
              }`}
            >
              <span
                className={`text-base font-mono font-bold leading-none ${
                  !isValid
                    ? 'text-slate-300'
                    : isPressed
                    ? 'text-white'
                    : 'text-[#0b2545]'
                }`}
              >
                {digit}
              </span>
              {sub && (
                <span
                  className={`text-[10px] mt-0.5 font-medium truncate max-w-full ${
                    !isValid
                      ? 'text-slate-300'
                      : isPressed
                      ? 'text-emerald-50'
                      : 'text-slate-600'
                  }`}
                >
                  {sub}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
