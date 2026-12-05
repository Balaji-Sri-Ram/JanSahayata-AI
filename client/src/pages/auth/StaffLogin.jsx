import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import EmblemLogo from '../../components/EmblemLogo';
import ForgotPasswordModal from '../../components/ForgotPasswordModal';
import { 
  Building2, 
  ShieldCheck, 
  Lock, 
  ArrowRight, 
  AlertCircle, 
  AlertTriangle,
  Clock,
  Loader2, 
  KeyRound,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Check
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    id: 'admin',
    badge: 'ADMIN',
    title: 'Super Admin',
    subtitle: 'phaniswarjanyavula@gmail.com',
    email: 'phaniswarjanyavula@gmail.com',
    pass: '1p2h3a4n5i',
    cardClass: 'bg-amber-50/80 hover:bg-amber-100/80 border-amber-200/90 text-amber-950',
    badgeClass: 'bg-amber-200/80 text-amber-900',
    subClass: 'text-amber-700',
    ringClass: 'ring-2 ring-amber-400 border-amber-400'
  },
  {
    id: 'railway',
    badge: 'RLY',
    title: 'Railway Officer',
    subtitle: 'Station Superintendent',
    email: 'officer.railway@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-blue-50/80 hover:bg-blue-100/80 border-blue-200/90 text-blue-950',
    badgeClass: 'bg-blue-200/80 text-blue-900',
    subClass: 'text-blue-700',
    ringClass: 'ring-2 ring-blue-400 border-blue-400'
  },
  {
    id: 'water',
    badge: 'WTR',
    title: 'Water Board',
    subtitle: 'Assistant Exec Engineer',
    email: 'officer.water@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-sky-50/80 hover:bg-sky-100/80 border-sky-200/90 text-sky-950',
    badgeClass: 'bg-sky-200/80 text-sky-900',
    subClass: 'text-sky-700',
    ringClass: 'ring-2 ring-sky-400 border-sky-400'
  },
  {
    id: 'municipal',
    badge: 'MUN',
    title: 'Municipal Officer',
    subtitle: 'Chief Sanitary Inspector',
    email: 'officer.muni@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-emerald-50/80 hover:bg-emerald-100/80 border-emerald-200/90 text-emerald-950',
    badgeClass: 'bg-emerald-200/80 text-emerald-900',
    subClass: 'text-emerald-700',
    ringClass: 'ring-2 ring-emerald-400 border-emerald-400'
  },
  {
    id: 'roads',
    badge: 'RDS',
    title: 'Roads & PWD',
    subtitle: 'Asst. Engineer (Civil)',
    email: 'officer.roads@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-violet-50/80 hover:bg-violet-100/80 border-violet-200/90 text-violet-950',
    badgeClass: 'bg-violet-200/80 text-violet-900',
    subClass: 'text-violet-700',
    ringClass: 'ring-2 ring-violet-400 border-violet-400'
  },
  {
    id: 'electricity',
    badge: 'ELE',
    title: 'Electricity (DISCOM)',
    subtitle: 'Asst. Divisional Engineer',
    email: 'officer.electricity@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-rose-50/80 hover:bg-rose-100/80 border-rose-200/90 text-rose-950',
    badgeClass: 'bg-rose-200/80 text-rose-900',
    subClass: 'text-rose-700',
    ringClass: 'ring-2 ring-rose-400 border-rose-400'
  },
  {
    id: 'health',
    badge: 'HLT',
    title: 'Public Health',
    subtitle: 'Chief Medical & Health Officer',
    email: 'officer.health@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-teal-50/80 hover:bg-teal-100/80 border-teal-200/90 text-teal-950',
    badgeClass: 'bg-teal-200/80 text-teal-900',
    subClass: 'text-teal-700',
    ringClass: 'ring-2 ring-teal-400 border-teal-400'
  },
  {
    id: 'education',
    badge: 'EDU',
    title: 'Education Dept.',
    subtitle: 'District Education Officer',
    email: 'officer.education@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-indigo-50/80 hover:bg-indigo-100/80 border-indigo-200/90 text-indigo-950',
    badgeClass: 'bg-indigo-200/80 text-indigo-900',
    subClass: 'text-indigo-700',
    ringClass: 'ring-2 ring-indigo-400 border-indigo-400'
  },
  {
    id: 'transport',
    badge: 'TRN',
    title: 'Public Transport',
    subtitle: 'Regional Transport Manager',
    email: 'officer.transport@jansahayata.gov.in',
    pass: 'Officer@2026!',
    cardClass: 'bg-orange-50/80 hover:bg-orange-100/80 border-orange-200/90 text-orange-950',
    badgeClass: 'bg-orange-200/80 text-orange-900',
    subClass: 'text-orange-700',
    ringClass: 'ring-2 ring-orange-400 border-orange-400'
  }
];

export default function StaffLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { staffLogin } = useAuth();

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
      const res = await staffLogin(cleanId, password);
      setLockSecondsLeft(0);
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

  const fillQuickDemo = (emailVal, passVal) => {
    setIdentifier(emailVal);
    setPassword(passVal);
    setError(null);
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
        ) : error && (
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
                      className={`w-2 h-2 rounded-full ${
                        idx <= 5 - remainingAttempts ? 'bg-red-500' : 'bg-amber-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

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

          <button
            type="submit"
            disabled={loading}
            className="w-full gov-btn-primary bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-semibold shadow-sm"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Validating Official Role...</span>
              </>
            ) : (
              <>
                <span>Sign In to Official Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Credentials Panel for Capstone Evaluators */}
        <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <KeyRound className="w-3.5 h-3.5 text-blue-700" />
              <span>Capstone Test Accounts (Click to Fill)</span>
            </div>
            <span className="text-[10px] font-medium text-slate-400">
              {showAllDemo ? `${DEMO_ACCOUNTS.length} of ${DEMO_ACCOUNTS.length}` : `4 of ${DEMO_ACCOUNTS.length}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            {(showAllDemo ? DEMO_ACCOUNTS : DEMO_ACCOUNTS.slice(0, 4)).map((acc, idx) => {
              const isSelected = identifier.trim().toLowerCase() === acc.email.toLowerCase();
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => fillQuickDemo(acc.email, acc.pass)}
                  className={`group relative p-2.5 rounded-xl border text-left transition-all duration-150 cursor-pointer shadow-2xs hover:shadow-xs ${
                    acc.cardClass
                  } ${isSelected ? acc.ringClass : ''}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wide ${acc.badgeClass}`}>
                      {idx + 1}. {acc.badge}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                  </div>
                  <strong className="block font-bold truncate">{acc.title}</strong>
                  <span className={`block text-[10px] truncate ${acc.subClass}`}>
                    {acc.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          {DEMO_ACCOUNTS.length > 4 && (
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
                  <span>Show {DEMO_ACCOUNTS.length - 4} more departments</span>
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

      </div>
      )}

    </div>
  );
}
