import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import EmblemLogo from '../../components/EmblemLogo';
import ForgotPasswordModal from '../../components/ForgotPasswordModal';
import OtpInput from '../../components/OtpInput';
import TurnstileWidget from '../../components/auth/TurnstileWidget';
import { generateQrMatrix } from '../../utils/qrCode';
import {
  Building2,
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  AlertTriangle,
  Clock,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Check,
  Smartphone,
  Copy,
  CheckCircle2
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    id: 'admin',
    title: 'Super Admin',
    subtitle: 'phaniswarjanyavula@gmail.com',
    email: 'phaniswarjanyavula@gmail.com',
    pass: 'Admin@JanSahayata2026!',
    cardClass: 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900',
    subClass: 'text-amber-700',
    ringClass: 'ring-2 ring-amber-400 border-amber-400'
  },
  {
    id: 'railway',
    title: 'Railway Officer',
    subtitle: 'Station Superintendent',
    email: 'officer.railway@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-900',
    subClass: 'text-blue-700',
    ringClass: 'ring-2 ring-blue-400 border-blue-400'
  },
  {
    id: 'water',
    title: 'Water Board',
    subtitle: 'Assistant Executive Engineer',
    email: 'officer.water@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-900',
    subClass: 'text-sky-700',
    ringClass: 'ring-2 ring-sky-400 border-sky-400'
  },
  {
    id: 'municipal',
    title: 'Municipal Officer',
    subtitle: 'Chief Sanitary Inspector',
    email: 'officer.muni@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-900',
    subClass: 'text-emerald-700',
    ringClass: 'ring-2 ring-emerald-400 border-emerald-400'
  },
  {
    id: 'roads',
    title: 'Roads & Infrastructure',
    subtitle: 'Assistant Engineer (Civil)',
    email: 'officer.roads@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-violet-50 hover:bg-violet-100 border-violet-200 text-violet-900',
    subClass: 'text-violet-700',
    ringClass: 'ring-2 ring-violet-400 border-violet-400'
  },
  {
    id: 'electricity',
    title: 'Electricity Board',
    subtitle: 'Assistant Divisional Engineer',
    email: 'officer.electricity@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-900',
    subClass: 'text-rose-700',
    ringClass: 'ring-2 ring-rose-400 border-rose-400'
  },
  {
    id: 'health',
    title: 'Public Health & Sanitation',
    subtitle: 'Chief Medical & Health Officer',
    email: 'officer.health@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-teal-50 hover:bg-teal-100 border-teal-200 text-teal-900',
    subClass: 'text-teal-700',
    ringClass: 'ring-2 ring-teal-400 border-teal-400'
  },
  {
    id: 'education',
    title: 'Department of Education',
    subtitle: 'District Education Officer',
    email: 'officer.education@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-900',
    subClass: 'text-indigo-700',
    ringClass: 'ring-2 ring-indigo-400 border-indigo-400'
  },
  {
    id: 'transport',
    title: 'State Public Transport',
    subtitle: 'Regional Transport Manager',
    email: 'officer.transport@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-orange-50 hover:bg-orange-100 border-orange-200 text-orange-900',
    subClass: 'text-orange-700',
    ringClass: 'ring-2 ring-orange-400 border-orange-400'
  }
];

export default function StaffLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const {
    staffLogin,
    verifyStaffTwoFactorSetup,
    verifyStaffTwoFactor
  } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [successNotice, setSuccessNotice] = useState(null);
  const [showAllDemo, setShowAllDemo] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  // Mandatory TOTP 2FA State
  const [twoFactorStep, setTwoFactorStep] = useState(null); // null | 'setup' | 'verify'
  const [twoFactorToken, setTwoFactorToken] = useState('');
  const [twoFactorSetup, setTwoFactorSetup] = useState(null);
  const [totpCode, setTotpCode] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [otpShakeKey, setOtpShakeKey] = useState(0);

  useEffect(() => {
    if (lockSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setLockSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSecondsLeft]);

  const formatLockTimer = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setSuccessNotice(null);
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError('Please enter Official Email or Employee ID, and Password.');
      return;
    }

    if (cleanId.includes('@')) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(cleanId)) {
        setError('Please enter a valid official email address format.');
        return;
      }
    } else if (cleanId.length < 4) {
      setError('Employee ID must be at least 4 characters long (e.g. RLY-EMP-1001).');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setRemainingAttempts(null);
      const res = await staffLogin(cleanId, password, turnstileToken);
      setLockSecondsLeft(0);

      if (res.requiresTwoFactorSetup) {
        setTwoFactorToken(res.twoFactorToken);
        setTwoFactorSetup(res.setup);
        setTotpCode('');
        setTwoFactorStep('setup');
        return;
      }

      if (res.requiresTwoFactor) {
        setTwoFactorToken(res.twoFactorToken);
        setTwoFactorSetup(null);
        setTotpCode('');
        setTwoFactorStep('verify');
        return;
      }

      const roleLabel = res.user?.role === 'SUPER_ADMIN' ? 'Super Administrator' : 'Official';
      toast.login(`Logged in successfully as ${roleLabel}. Welcome, ${res.user?.name}!`);

      if (res.user?.role === 'SUPER_ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (res.user?.role === 'EMPLOYEE') {
        navigate('/staff/dashboard', { replace: true });
      } else {
        navigate('/citizen/dashboard', { replace: true });
      }
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      const data = err.response?.data;
      setError(data?.message || err.message || 'Staff authentication failed. Please verify credentials.');
      if (data?.lockedUntil) {
        const secs = Math.max(0, Math.ceil((new Date(data.lockedUntil).getTime() - Date.now()) / 1000));
        setLockSecondsLeft(secs);
        setRemainingAttempts(0);
      } else if (typeof data?.remainingAttempts === 'number') {
        setRemainingAttempts(data.remainingAttempts);
        setLockSecondsLeft(0);
      } else {
        setRemainingAttempts(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTwoFactor = async (e) => {
    if (e) e.preventDefault();
    const cleanCode = totpCode.trim();
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit authenticator code.');
      setOtpShakeKey((k) => k + 1);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setRemainingAttempts(null);

      const res = twoFactorStep === 'setup'
        ? await verifyStaffTwoFactorSetup(twoFactorToken, cleanCode)
        : await verifyStaffTwoFactor(twoFactorToken, cleanCode);

      const roleLabel = res.user?.role === 'SUPER_ADMIN' ? 'Super Administrator' : 'Official';
      toast.login(`Logged in successfully as ${roleLabel}. Welcome, ${res.user?.name}!`);
      if (res.user?.role === 'SUPER_ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (res.user?.role === 'EMPLOYEE') {
        navigate('/staff/dashboard', { replace: true });
      } else {
        navigate('/citizen/dashboard', { replace: true });
      }
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      const data = err.response?.data;
      setError(data?.message || err.message || 'Two-factor verification failed.');
      setOtpShakeKey((k) => k + 1);
      if (data?.lockedUntil) {
        const secs = Math.max(0, Math.ceil((new Date(data.lockedUntil).getTime() - Date.now()) / 1000));
        setLockSecondsLeft(secs);
        setRemainingAttempts(0);
      } else if (typeof data?.remainingAttempts === 'number') {
        setRemainingAttempts(data.remainingAttempts);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const buildTotpQrMatrix = () => {
    if (!twoFactorSetup?.secret) return null;
    try {
      const fullUrl = twoFactorSetup.otpauthUrl || '';
      if (fullUrl.length <= 96) {
        return generateQrMatrix(fullUrl, { centerCutout: false });
      }
      const shortAccount = encodeURIComponent(
        (twoFactorSetup.accountName || 'Official').split('@')[0].slice(0, 18)
      );
      const compactUrl = `otpauth://totp/JanSahayata:${shortAccount}?secret=${twoFactorSetup.secret}&issuer=JanSahayata`;
      if (compactUrl.length <= 96) {
        return generateQrMatrix(compactUrl, { centerCutout: false });
      }
      return generateQrMatrix(`otpauth://totp/JNS?secret=${twoFactorSetup.secret}`, { centerCutout: false });
    } catch {
      return null;
    }
  };

  const fillQuickDemo = (emailVal, passVal) => {
    setIdentifier(emailVal);
    setPassword(passVal);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePasswordResetSuccess = (resetIdentifier) => {
    setError(null);
    setPassword('');
    if (resetIdentifier) {
      setIdentifier(resetIdentifier);
    }
    setSuccessNotice('Official password successfully reset! Please sign in with your new credentials.');
  };

  return (
    <div className="max-w-md mx-auto my-8 pb-16 space-y-6">

      {showForgotPassword ? (
        <ForgotPasswordModal
          inline={true}
          isOpen={true}
          onClose={() => setShowForgotPassword(false)}
          defaultIdentifier={identifier}
          portalType="staff"
          onSuccess={handlePasswordResetSuccess}
        />
      ) : (
        <div className="gov-card p-6 sm:p-8 space-y-6 border-slate-300 border-t-4 border-t-[#0b2545]">

          {/* Official Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-14 mx-auto text-[#0b2545] flex items-center justify-center mb-1">
              <EmblemLogo size="md" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
              <span>Authorized Government Personnel Only</span>
            </div>
            <h1 className="text-xl font-bold text-[#0b2545]">
              Official Redressal Portal Login
            </h1>
            <p className="text-xs text-slate-500">
              Secure single-sign-on for Department Nodal Officers, Engineers, and Super Administrators.
            </p>
          </div>

          {/* Success Notice after Password Reset */}
          {successNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2 animate-in fade-in">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-snug">{successNotice}</span>
            </div>
          )}

          {/* Lockout Countdown / Attempt Warning / Error Alert */}
          {lockSecondsLeft > 0 ? (
            <div className="p-3.5 bg-red-50 border border-red-300 rounded-xl text-xs text-red-800 space-y-2 animate-in fade-in">
              <div className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5 flex-1">
                  <div className="font-bold text-red-900">Official Account Temporarily Locked</div>
                  <p className="leading-snug">{error}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-red-200 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-red-700">
                  <Clock className="w-3.5 h-3.5" />
                  Try again in <span className="font-mono font-bold">{formatLockTimer(lockSecondsLeft)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-blue-700 hover:underline cursor-pointer"
                >
                  Reset Password
                </button>
              </div>
            </div>
          ) : error && !(twoFactorStep === 'setup' || twoFactorStep === 'verify') && (
            <div className="space-y-2 animate-in fade-in">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-snug">{error}</span>
              </div>
              {remainingAttempts !== null && remainingAttempts > 0 && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-900 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      {remainingAttempts} {remainingAttempts === 1 ? 'attempt' : 'attempts'} left before 15-min lockout
                    </span>
                  </div>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-2 rounded-full ${idx <= 5 - remainingAttempts ? 'bg-red-500' : 'bg-amber-300'
                          }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {twoFactorStep === 'setup' || twoFactorStep === 'verify' ? (
            <form onSubmit={handleVerifyTwoFactor} className="space-y-4 animate-in fade-in">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-blue-700" />
                  <span>
                    {twoFactorStep === 'setup'
                      ? 'Mandatory 2FA Setup (Authenticator App)'
                      : 'Two-Factor Authentication Required'}
                  </span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  {twoFactorStep === 'setup'
                    ? 'Scan this QR code or enter the setup key in Google Authenticator, Authy, or Microsoft Authenticator, then enter the 6-digit code below.'
                    : 'Enter the 6-digit verification code from your authenticator app.'}
                </p>
              </div>

              {twoFactorStep === 'setup' && twoFactorSetup && (
                <div className="space-y-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  {(() => {
                    const matrix = buildTotpQrMatrix();
                    if (!matrix) return null;
                    const size = matrix.length;
                    return (
                      <div className="flex justify-center">
                        <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                          <svg
                            width={176}
                            height={176}
                            viewBox={`0 0 ${size} ${size}`}
                            shapeRendering="crispEdges"
                            aria-label="TOTP Authenticator QR Code"
                          >
                            <rect x={0} y={0} width={size} height={size} fill="#ffffff" />
                            {matrix.map((row, rIdx) =>
                              row.map((cell, cIdx) =>
                                cell ? (
                                  <rect
                                    key={`${rIdx}-${cIdx}`}
                                    x={cIdx}
                                    y={rIdx}
                                    width={1}
                                    height={1}
                                    fill="#0f172a"
                                  />
                                ) : null
                              )
                            )}
                          </svg>
                        </div>
                      </div>
                    );
                  })()}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Manual Setup Key (Base32)
                    </div>
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                      <code className="text-[11px] font-mono font-bold text-slate-800 break-all flex-1">
                        {twoFactorSetup.secret}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyText(twoFactorSetup.secret)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider text-center">
                  6-Digit Authenticator Code
                </label>
                <OtpInput
                  value={totpCode}
                  onChange={(val) => {
                    setTotpCode(val);
                    if (error) setError(null);
                  }}
                  length={6}
                  autoFocus
                  disabled={loading}
                  isError={Boolean(error)}
                  errorMessage={error || ''}
                  shakeKey={otpShakeKey}
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTwoFactorStep(null);
                    setTwoFactorToken('');
                    setTwoFactorSetup(null);
                    setTotpCode('');
                    setError(null);
                  }}
                  className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 gov-btn-primary bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-semibold shadow-sm"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      Verify & Sign In
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              </div>
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staffEmail" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Email or Employee ID
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="staffEmail"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. officer.railway@jansahayata.gov.in or RLY-EMP-1001"
                  className="gov-input pl-9 text-xs py-2.5"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="staffPassword" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
                <input
                  id="staffPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="gov-input pl-9 pr-10 text-xs py-2.5"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer p-0.5 rounded transition-colors"
                  title={showPassword ? 'Hide password' : 'Show password'}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <TurnstileWidget
              theme="light"
              resetKey={turnstileResetKey}
              onTokenChange={setTurnstileToken}
            />

            <button
              type="submit"
              disabled={loading || !turnstileToken}
              className="w-full gov-btn-primary bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-semibold shadow-sm disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validating Official Role...</span>
                </>
              ) : !turnstileToken ? (
                <span>Verifying you are human...</span>
              ) : (
                <>
                  <span>Sign In to Official Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
          )}

          {/* Quick Demo Credentials Panel for Capstone Evaluators (hidden during 2FA verification) */}
          {!twoFactorStep && (
            <>
              <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <KeyRound className="w-3.5 h-3.5 text-blue-700" />
                <span>Capstone Test Accounts (Click to Fill)</span>
              </div>
              <span className="text-[10px] font-medium text-slate-400">
                {showAllDemo ? `${DEMO_ACCOUNTS.length} of ${DEMO_ACCOUNTS.length}` : `5 of ${DEMO_ACCOUNTS.length}`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {(showAllDemo ? DEMO_ACCOUNTS : DEMO_ACCOUNTS.slice(0, 5)).map((acc, idx) => {
                const isSelected = identifier.trim().toLowerCase() === acc.email.toLowerCase();
                const isSuperAdmin = idx === 0;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => fillQuickDemo(acc.email, acc.pass)}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      isSuperAdmin ? 'col-span-2 p-2.5 shadow-xs' : ''
                    } ${acc.cardClass} ${isSelected ? acc.ringClass : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <strong className="flex items-center gap-1.5 font-bold truncate">
                        {isSuperAdmin ? (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                            <span>{acc.title}</span>
                          </>
                        ) : (
                          <span>{idx}. {acc.title}</span>
                        )}
                      </strong>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isSuperAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-200/70 text-amber-900 text-[9px] font-bold uppercase tracking-wider">
                            Admin
                          </span>
                        )}
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                      </div>
                    </div>
                    <span className={`block text-[10px] truncate ${isSuperAdmin ? 'mt-0.5 ' : ''}${acc.subClass}`}>
                      {acc.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {DEMO_ACCOUNTS.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllDemo((prev) => !prev)}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {showAllDemo ? (
                  <>
                    <span>Show less</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Show {DEMO_ACCOUNTS.length - 5} more departments</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

              <div className="pt-2 text-center text-xs text-slate-500">
                Citizen user?{' '}
                <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                  Switch to Public Citizen Login
                </Link>
              </div>
            </>
          )}

        </div>
      )}

    </div>
  );
}
