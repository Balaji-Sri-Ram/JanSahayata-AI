import React, { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { RefreshCw, AlertCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptLoadPromise = null;

function loadTurnstileScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(TURNSTILE_SCRIPT_ID);
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;

    const timeoutId = window.setTimeout(() => {
      scriptLoadPromise = null;
      reject(new Error('Turnstile script load timed out'));
    }, 10000);

    script.onload = () => {
      window.clearTimeout(timeoutId);
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        scriptLoadPromise = null;
        reject(new Error('Turnstile API unavailable after script load'));
      }
    };

    script.onerror = () => {
      window.clearTimeout(timeoutId);
      scriptLoadPromise = null;
      reject(new Error('Failed to load Turnstile script'));
    };

    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

const TurnstileWidget = forwardRef(function TurnstileWidget(
  {
    onTokenChange,
    theme = 'light',
    resetKey = 0,
    className = ''
  },
  ref
) {
  const { currentLang } = useLanguage();
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenChangeRef = useRef(onTokenChange);
  onTokenChangeRef.current = onTokenChange;

  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'verified' | 'expired' | 'error' | 'script_error'
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const clearToken = useCallback(() => {
    if (typeof onTokenChangeRef.current === 'function') {
      onTokenChangeRef.current('');
    }
  }, []);

  const resetWidget = useCallback(() => {
    clearToken();
    setErrorMessage('');
    if (typeof window !== 'undefined' && window.turnstile && widgetIdRef.current !== null) {
      try {
        setStatus('ready');
        window.turnstile.reset(widgetIdRef.current);
        return;
      } catch {
        // Fallback to full re-render below
      }
    }
    setReloadNonce((n) => n + 1);
  }, [clearToken]);

  useImperativeHandle(
    ref,
    () => ({
      reset: resetWidget
    }),
    [resetWidget]
  );

  // Reset widget when parent increments resetKey (e.g. after failed login/OTP/submit)
  const initialResetKeyRef = useRef(resetKey);
  useEffect(() => {
    if (resetKey !== initialResetKeyRef.current) {
      initialResetKeyRef.current = resetKey;
      resetWidget();
    }
  }, [resetKey, resetWidget]);

  useEffect(() => {
    let cancelled = false;

    if (!siteKey) {
      setStatus('error');
      setErrorMessage('Human verification is not configured. Please contact support.');
      clearToken();
      return () => {
        cancelled = true;
      };
    }

    setStatus('loading');
    setErrorMessage('');
    clearToken();

    loadTurnstileScript()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;

        if (widgetIdRef.current !== null) {
          try {
            turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore cleanup errors
          }
          widgetIdRef.current = null;
        }

        containerRef.current.innerHTML = '';
        setStatus('ready');

        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          language: currentLang || 'auto',
          size: 'flexible',
          callback: (token) => {
            if (cancelled) return;
            setStatus('verified');
            setErrorMessage('');
            if (typeof onTokenChangeRef.current === 'function') {
              onTokenChangeRef.current(token || '');
            }
          },
          'expired-callback': () => {
            if (cancelled) return;
            clearToken();
            setStatus('expired');
            setErrorMessage('Verification expired. Refreshing security check...');
            if (widgetIdRef.current !== null && window.turnstile) {
              try {
                window.turnstile.reset(widgetIdRef.current);
              } catch {
                setReloadNonce((n) => n + 1);
              }
            }
          },
          'timeout-callback': () => {
            if (cancelled) return;
            clearToken();
            setStatus('expired');
            setErrorMessage('Verification timed out. Please complete the check again.');
          },
          'error-callback': () => {
            if (cancelled) return;
            clearToken();
            setStatus('error');
            setErrorMessage('Human verification could not be completed. Please retry.');
          }
        });
      })
      .catch(() => {
        if (cancelled) return;
        clearToken();
        setStatus('script_error');
        setErrorMessage('Unable to load human verification check. Please check your connection and retry.');
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && typeof window !== 'undefined' && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, theme, currentLang, reloadNonce, clearToken]);

  const handleRetry = () => {
    scriptLoadPromise = null;
    setReloadNonce((n) => n + 1);
  };

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <div className="w-full overflow-hidden rounded-lg">
        <div ref={containerRef} className="w-full min-h-[65px] flex items-center justify-center" />
      </div>

      {(status === 'loading' || status === 'ready') && (
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5" aria-live="polite">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Verifying you are human...</span>
        </p>
      )}

      {(status === 'error' || status === 'script_error' || status === 'expired') && errorMessage && (
        <div
          role="alert"
          className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center justify-between gap-2"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{errorMessage}</span>
          </div>
          {siteKey && (
            <button
              type="button"
              onClick={handleRetry}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-red-200 text-red-700 hover:bg-red-100 font-semibold text-[11px] cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
});

export default TurnstileWidget;
