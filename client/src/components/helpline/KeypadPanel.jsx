import React, { useEffect, useState } from 'react';
import { Phone, Hash } from 'lucide-react';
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

const CLASSIC_PHONE_LETTERS = {
  '1': '',
  '2': 'ABC',
  '3': 'DEF',
  '4': 'GHI',
  '5': 'JKL',
  '6': 'MNO',
  '7': 'PQRS',
  '8': 'TUV',
  '9': 'WXYZ',
  '*': '',
  '0': '+',
  '#': '',
};

function formatDialTimer(totalSeconds = 0) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function KeypadPanel({
  phase,
  activeKey,
  langCode = 'en',
  onKeyPress,
  durationSeconds = 0,
}) {
  const { t } = useLanguage();
  const validKeys = getValidKeysForPhase(phase);
  const [lastDialed, setLastDialed] = useState(null);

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

  useEffect(() => {
    if (activeKey) {
      setLastDialed({
        digit: activeKey,
        label: getSublabel(activeKey) || CLASSIC_PHONE_LETTERS[activeKey] || '',
      });
    }
  }, [activeKey]);

  useEffect(() => {
    setLastDialed(null);
  }, [phase]);

  const handleDialClick = (digit) => {
    setLastDialed({
      digit,
      label: getSublabel(digit) || CLASSIC_PHONE_LETTERS[digit] || '',
    });
    onKeyPress(digit);
  };

  return (
    <aside
      aria-label={t('vhKeypadTitle', langCode)}
      className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 sm:p-4 space-y-3 shadow-sm"
    >
      {/* Phone Pad Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
            <Phone className="w-3.5 h-3.5 text-[#0b2545]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-[#0b2545] block leading-tight">
              {t('vhKeypadTitle', langCode)}
            </span>
            <span className="text-[10px] text-slate-500 block leading-tight">
              DTMF • 0–9, *, #
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-semibold text-emerald-800 shrink-0">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              phase === CALL_PHASES.DONE ? 'bg-slate-400' : 'bg-emerald-600 animate-pulse'
            }`}
            aria-hidden="true"
          />
          <span>{formatDialTimer(durationSeconds)}</span>
        </span>
      </div>

      {/* Interactive Dial Readout */}
      <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 min-h-[44px] flex items-center justify-between gap-2">
        {lastDialed ? (
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-md bg-emerald-600 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
              {lastDialed.digit}
            </span>
            <span className="text-xs font-semibold text-slate-800 truncate">
              {lastDialed.label || `Key ${lastDialed.digit}`}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-slate-400 min-w-0">
            <Hash className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium truncate">
              {t('vhKeypadHint', langCode)}
            </span>
          </div>
        )}
      </div>

      {/* 3x4 Interactive Telephone Dial Pad */}
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Telephone keypad"
      >
        {KEYPAD_ROWS.flat().map((digit) => {
          const isValid = validKeys.includes(digit);
          const isPressed = activeKey === digit;
          const actionLabel = getSublabel(digit);
          const phoneLetters = CLASSIC_PHONE_LETTERS[digit];
          const sub = actionLabel || phoneLetters;

          return (
            <button
              key={digit}
              type="button"
              disabled={!isValid}
              onClick={() => handleDialClick(digit)}
              aria-label={`Key ${digit}${actionLabel ? `, ${actionLabel}` : ''}`}
              className={`min-h-[56px] px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
                !isValid
                  ? 'bg-slate-100/80 border-slate-200/80 text-slate-300 cursor-not-allowed'
                  : isPressed
                  ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm scale-[0.96]'
                  : 'bg-white border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-emerald-50 hover:border-emerald-400 hover:shadow-sm active:scale-[0.96] text-slate-900 cursor-pointer'
              }`}
            >
              <span
                className={`text-lg font-mono font-bold leading-none ${
                  !isValid
                    ? 'text-slate-300'
                    : isPressed
                    ? 'text-white'
                    : 'text-[#0b2545]'
                }`}
              >
                {digit}
              </span>
              {sub ? (
                <span
                  className={`text-[10px] mt-1 font-medium truncate max-w-full leading-none ${
                    !isValid
                      ? 'text-slate-300'
                      : isPressed
                      ? 'text-emerald-50'
                      : actionLabel
                      ? 'text-slate-600'
                      : 'text-slate-400 tracking-wider'
                  }`}
                >
                  {sub}
                </span>
              ) : (
                <span className="text-[10px] mt-1 leading-none opacity-0 select-none" aria-hidden="true">
                  .
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Quick Control Legend */}
      <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-[#0b2545]">*</kbd>
          <span>{t('vhBackLabel', langCode)}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-[#0b2545]">0</kbd>
          <span>{t('vhReplay', langCode)}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-[#0b2545]">#</kbd>
          <span>{t('vhHelpLabel', langCode)}</span>
        </span>
      </div>
    </aside>
  );
}
