import React from 'react';
import { Delete, PhoneForwarded, RotateCcw } from 'lucide-react';
import {
  CALL_STATES,
  HELPLINE_DEPARTMENTS,
  getValidKeysForState,
} from '../../services/helplineStateMachine';

const KEYPAD_ROWS = [
  [
    { digit: '1', sub: 'ABC' },
    { digit: '2', sub: 'DEF' },
    { digit: '3', sub: 'GHI' },
  ],
  [
    { digit: '4', sub: 'JKL' },
    { digit: '5', sub: 'MNO' },
    { digit: '6', sub: 'PQR' },
  ],
  [
    { digit: '7', sub: 'STU' },
    { digit: '8', sub: 'VWX' },
    { digit: '9', sub: 'YZ' },
  ],
  [
    { digit: '*', sub: 'Back' },
    { digit: '0', sub: 'Repeat' },
    { digit: '#', sub: 'Agent' },
  ],
];

export default function TelephoneKeypad({
  callState,
  activeKey,
  selectedLanguageCode = 'en',
  onKeyPress,
  controlsFooter = null,
}) {
  const validKeys = getValidKeysForState(callState);
  const isIdleOrBusy =
    callState === CALL_STATES.IDLE ||
    callState === CALL_STATES.CONNECTING ||
    callState === CALL_STATES.SUBMITTING;

  const getContextSublabel = (digit, defaultSub) => {
    if (callState === CALL_STATES.LANGUAGE_SELECTION) {
      if (digit === '1') return 'English';
      if (digit === '2') return 'Hindi';
      if (digit === '3') return 'Telugu';
    }
    if (callState === CALL_STATES.DEPARTMENT_SELECTION) {
      const dept = HELPLINE_DEPARTMENTS.find((d) => d.key === digit);
      if (dept) return dept.labels[selectedLanguageCode] || dept.labels.en;
    }
    if (callState === CALL_STATES.DEPARTMENT_CONFIRMATION) {
      if (digit === '1') return 'Continue';
      if (digit === '2') return 'Change';
    }
    if (callState === CALL_STATES.GRIEVANCE_CONFIRMATION) {
      if (digit === '1') return 'Submit';
      if (digit === '2') return 'Re-record';
      if (digit === '3') return 'Dept';
    }
    if (callState === CALL_STATES.ERROR && digit === '1') {
      return 'Retry';
    }
    return defaultSub;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Telephone Keypad</h2>
          <p className="text-[11px] text-slate-500">
            Click digits or press <span className="font-mono font-semibold">0–9, *, #</span>
          </p>
        </div>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          NUMBER PAD
        </span>
      </div>

      {/* Crisp White 3x4 Telephone Number Pad */}
      <div
        className="bg-slate-50 rounded-2xl p-3 sm:p-3.5 border border-slate-200"
        role="group"
        aria-label="Interactive telephone keypad"
      >
        <div className="grid grid-cols-3 gap-2.5">
          {KEYPAD_ROWS.flat().map(({ digit, sub }) => {
            const isValid = validKeys.includes(digit);
            const isPressed = activeKey === digit;
            const contextSub = getContextSublabel(digit, sub);

            return (
              <button
                key={digit}
                type="button"
                disabled={isIdleOrBusy || !isValid}
                onClick={() => onKeyPress(digit)}
                title={contextSub}
                aria-label={`Keypad ${digit}${contextSub ? `, ${contextSub}` : ''}`}
                className={`rounded-xl py-2.5 px-1.5 min-h-[58px] flex flex-col items-center justify-center transition-all select-none border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isIdleOrBusy || !isValid
                    ? 'bg-slate-100/70 border-slate-200/70 text-slate-300 cursor-not-allowed'
                    : isPressed
                    ? 'bg-emerald-600 border-emerald-700 text-white scale-95 shadow-sm'
                    : 'bg-white hover:bg-emerald-50/50 border-slate-200 hover:border-emerald-400 text-slate-900 active:scale-95 cursor-pointer shadow-2xs'
                }`}
              >
                <span
                  className={`text-lg font-extrabold font-mono leading-none ${
                    isIdleOrBusy || !isValid
                      ? 'text-slate-300'
                      : isPressed
                      ? 'text-white'
                      : 'text-emerald-700'
                  }`}
                >
                  {digit}
                </span>
                <span
                  className={`text-[9px] sm:text-[10px] mt-1 font-semibold leading-tight text-center line-clamp-2 w-full px-0.5 ${
                    isIdleOrBusy || !isValid
                      ? 'text-slate-300'
                      : isPressed
                      ? 'text-emerald-50'
                      : 'text-slate-700'
                  }`}
                >
                  {contextSub}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Special Navigation Keys */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <button
          type="button"
          disabled={!validKeys.includes('0') || isIdleOrBusy}
          onClick={() => onKeyPress('0')}
          className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
          title="Press 0 to repeat current instructions"
        >
          <RotateCcw className="w-3 h-3 text-emerald-700" />
          <span>0 Repeat</span>
        </button>

        <button
          type="button"
          disabled={!validKeys.includes('*') || isIdleOrBusy}
          onClick={() => onKeyPress('*')}
          className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
          title="Press * to go back"
        >
          <Delete className="w-3 h-3 text-amber-600" />
          <span>* Back</span>
        </button>

        <button
          type="button"
          disabled={!validKeys.includes('#') || isIdleOrBusy}
          onClick={() => onKeyPress('#')}
          className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
          title="Press # for toll-free human helpline info"
        >
          <PhoneForwarded className="w-3 h-3 text-blue-700" />
          <span># Help</span>
        </button>
      </div>

      {/* Call Controls Footer (Right side below dial pad) */}
      {controlsFooter}
    </div>
  );
}
