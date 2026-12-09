import React, { useRef, useEffect } from 'react';

/**
 * Reusable 6-digit (or N-digit) individual box OTP input component.
 * Supports auto-focus next, backspace retreat, paste, arrow navigation, and mobile keypad.
 */
export default function OtpInput({
  value = '',
  onChange,
  length = 6,
  autoFocus = false,
  disabled = false,
  isError = false,
  errorMessage = '',
  shakeKey = 0,
  onComplete,
  className = ''
}) {
  const inputRefs = useRef([]);
  const containerRef = useRef(null);

  // Trigger horizontal shake animation on the OTP boxes when an OTP error occurs
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (!isError) {
      el.classList.remove('animate-otp-shake');
      return;
    }

    el.classList.remove('animate-otp-shake');
    void el.offsetWidth; // force reflow so repeated errors restart the shake cleanly
    el.classList.add('animate-otp-shake');
  }, [isError, shakeKey]);

  // Ensure refs array matches length
  useEffect(() => {
    inputRefs.current = inputRefs.current.slice(0, length);
  }, [length]);

  // Split string into array of digits
  const digits = Array.from({ length }, (_, i) => value[i] || '');

  // Autofocus the first empty digit or first input on mount
  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      const firstEmptyIndex = digits.findIndex((d) => !d);
      const targetIndex = firstEmptyIndex === -1 ? 0 : firstEmptyIndex;
      if (inputRefs.current[targetIndex]) {
        inputRefs.current[targetIndex].focus();
      }
    }
  }, [autoFocus]);

  const handleChange = (index, e) => {
    const rawVal = e.target.value.replace(/\D/g, '');
    if (!rawVal) {
      // Empty / cleared
      const newDigits = [...digits];
      newDigits[index] = '';
      onChange(newDigits.join(''));
      return;
    }

    if (rawVal.length > 1) {
      // Multiple digits pasted or autofilled into single input
      handleMultiInput(index, rawVal);
      return;
    }

    // Single digit entered
    const newDigits = [...digits];
    newDigits[index] = rawVal;
    const nextVal = newDigits.join('');
    onChange(nextVal);

    if (nextVal.length === length && onComplete) {
      onComplete(nextVal);
    }

    // Auto-advance to next input
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
    }
  };

  const handleMultiInput = (startIndex, multiString) => {
    const cleanDigits = multiString.replace(/\D/g, '').slice(0, length);
    const newDigits = [...digits];

    // If pasted string is full OTP length, fill from start (index 0)
    const pasteOffset = cleanDigits.length === length ? 0 : startIndex;

    for (let i = 0; i < cleanDigits.length; i++) {
      if (pasteOffset + i < length) {
        newDigits[pasteOffset + i] = cleanDigits[i];
      }
    }

    const nextVal = newDigits.join('');
    onChange(nextVal);

    if (nextVal.length === length && onComplete) {
      onComplete(nextVal);
    }

    // Focus last filled index
    const lastFilled = Math.min(pasteOffset + cleanDigits.length, length - 1);
    inputRefs.current[lastFilled]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Current box is empty, retreat to previous box and clear it
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
        inputRefs.current[index - 1]?.focus();
        e.preventDefault();
      } else if (digits[index]) {
        // Clear current box
        const newDigits = [...digits];
        newDigits[index] = '';
        onChange(newDigits.join(''));
        e.preventDefault();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      inputRefs.current[index - 1]?.select();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
      e.preventDefault();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text');
    if (!pastedData) return;
    handleMultiInput(0, pastedData);
  };

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        onAnimationEnd={() => containerRef.current?.classList.remove('animate-otp-shake')}
        className={`flex items-center justify-center gap-2 sm:gap-3 ${className}`}
      >
        {Array.from({ length }).map((_, index) => {
          const val = digits[index] || '';
          const isFilled = Boolean(val);

          return (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={val}
              disabled={disabled}
              onChange={(e) => handleChange(index, e)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              className={`w-10 h-12 sm:w-12 sm:h-13 text-center text-xl sm:text-2xl font-semibold rounded-lg border transition-colors outline-none select-all ${
                disabled
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : isError
                  ? 'bg-rose-50/60 border-red-500 text-red-700 focus:border-red-600 focus:ring-2 focus:ring-red-200'
                  : isFilled
                  ? 'bg-white border-[#0b2545] text-[#0b2545] shadow-xs'
                  : 'bg-white border-slate-300 text-slate-900 hover:border-slate-400 focus:border-[#0b2545] focus:ring-2 focus:ring-[#0b2545]/20'
              }`}
              aria-label={`Digit ${index + 1} of verification code`}
            />
          );
        })}
      </div>
      {isError && errorMessage && (
        <p className="mt-2 text-center text-xs font-semibold text-red-600" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

