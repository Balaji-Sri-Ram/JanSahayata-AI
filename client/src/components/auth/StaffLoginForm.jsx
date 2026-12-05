import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  ShieldCheck,
  Lock,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import EmblemLogo from '../EmblemLogo';
import { useLanguage } from '../../context/LanguageContext';

export default function StaffLoginForm({
  identifier,
  onIdentifierChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  capsLockOn,
  onPasswordKeyCheck,
  loading,
  error,
  remainingAttempts,
  lockSecondsLeft,
  formatLockTimer,
  successNotice,
  selectedAccount,
  signInBtnRef,
  onSubmit,
  onOpenForgotPassword,
}) {
  const { t } = useLanguage();

  const getDestinationLabel = (account) => {
    if (!account) return '';
    if (account.id === 'admin') return t('slDestSuperAdmin');
    if (account.id === 'railway') return t('slDestRailway');
    return t('slDestDepartment');
  };

  return (
    <div className="gov-card p-5 sm:p-6 space-y-4 border-slate-300 border-t-4 border-t-[#0b2545] animate-in fade-in duration-200 motion-reduce:animate-none">
      {/* Official Header */}
      <div className="text-center space-y-1.5">
        <div className="w-11 h-12 mx-auto text-[#0b2545] flex items-center justify-center">
          <EmblemLogo size="md" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>{t('slBadgeAuth')}</span>
        </div>
        <h1 className="text-lg sm:text-xl font-bold text-[#0b2545]">
          {t('slTitle')}
        </h1>
        <p className="text-xs text-slate-500">
          {t('slSubtitle')}
        </p>
      </div>

      {/* Success Notice after Password Reset */}
      {successNotice && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="leading-snug">{successNotice}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
        <div>
          <label
            htmlFor="staffEmail"
            className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            {t('slEmailLabel')}
          </label>
          <div className="relative">
            <Building2
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="staffEmail"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => onIdentifierChange(e.target.value)}
              placeholder={t('slEmailPlaceholder')}
              className="gov-input min-h-[48px] pl-9 text-xs sm:text-sm py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="staffPassword"
              className="block text-xs font-semibold text-slate-700 uppercase tracking-wider"
            >
              {t('slPasswordLabel')}
            </label>
            <button
              type="button"
              onClick={onOpenForgotPassword}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] px-1 py-0.5"
            >
              {t('slForgotPassword')}
            </button>
          </div>
          <div className="relative">
            <Lock
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="staffPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              onKeyDown={onPasswordKeyCheck}
              onKeyUp={onPasswordKeyCheck}
              placeholder="••••••••"
              className="gov-input min-h-[48px] pl-9 pr-12 text-xs sm:text-sm py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
            />
            <button
              type="button"
              onClick={onToggleShowPassword}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-700 cursor-pointer rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
              title={showPassword ? t('slHidePassword') : t('slShowPassword')}
              aria-label={showPassword ? t('slHidePassword') : t('slShowPassword')}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {capsLockOn && (
            <p
              role="status"
              aria-live="polite"
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t('slCapsLockWarning')}</span>
            </p>
          )}
        </div>

        {/* Lockout Countdown / Attempt Warning / Friendly Error Box above Sign In button */}
        <div aria-live="polite" className="space-y-2">
          {lockSecondsLeft > 0 ? (
            <div
              role="alert"
              className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-800 space-y-2"
            >
              <div className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-0.5 flex-1">
                  <div className="font-bold text-red-900">{t('slLockedTitle')}</div>
                  {error && <p className="leading-snug">{error}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-red-700">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('slTryAgainIn')}{' '}
                  <span className="font-mono font-bold">{formatLockTimer(lockSecondsLeft)}</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenForgotPassword}
                  className="text-blue-700 hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
                >
                  {t('slResetPassword')}
                </button>
              </div>
            </div>
          ) : (
            error && (
              <div className="space-y-2">
                <div
                  role="alert"
                  className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-snug font-medium">{error}</span>
                </div>
                {remainingAttempts !== null && remainingAttempts > 0 && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        {remainingAttempts}{' '}
                        {remainingAttempts === 1
                          ? t('slAttemptsLeftSingular')
                          : t('slAttemptsLeftPlural')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <span
                          key={idx}
                          className={`w-2 h-2 rounded-full ${
                            idx <= 5 - remainingAttempts ? 'bg-red-500' : 'bg-amber-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          )}
        </div>

        <button
          ref={signInBtnRef}
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] gov-btn-primary bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs sm:text-sm font-semibold shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] focus-visible:ring-offset-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>{t('slSigningIn')}</span>
            </>
          ) : (
            <>
              <span>{t('slSignInBtn')}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </button>

        {/* Live Selected Account Destination Hint */}
        <div aria-live="polite" className="min-h-[20px]">
          {selectedAccount && (
            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-snug">
                <strong>{t('slSelectedPrefix')} {selectedAccount.title}.</strong>{' '}
                {t('slSelectedWillOpen')} {getDestinationLabel(selectedAccount)}.
              </span>
            </p>
          )}
        </div>
      </form>

      <div className="pt-1 text-center text-xs text-slate-500 border-t border-slate-100">
        {t('slCitizenPrompt')}{' '}
        <Link
          to="/login"
          className="inline-block py-1 font-semibold text-blue-700 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
        >
          {t('slCitizenLink')}
        </Link>
      </div>
    </div>
  );
}
