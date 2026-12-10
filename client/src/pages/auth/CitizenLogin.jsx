import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import EmblemLogo from '../../components/EmblemLogo';
import ForgotPasswordModal from '../../components/ForgotPasswordModal';
import TurnstileWidget from '../../components/auth/TurnstileWidget';
import { 
  User, 
  Lock, 
  ArrowRight, 
  AlertCircle, 
  AlertTriangle,
  Clock,
  Loader2, 
  ShieldCheck, 
  KeyRound,
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';

export default function CitizenLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [successNotice, setSuccessNotice] = useState(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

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

  const from = location.state?.from?.pathname || '/citizen/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessNotice(null);

    if (!email.trim() || !password) {
      setError('Please enter your registered email or mobile number, and password.');
      return;
    }

    const cleanIdentifier = email.trim();
    const isEmail = cleanIdentifier.includes('@');
    if (isEmail) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(cleanIdentifier)) {
        setError('Please enter a valid email address format.');
        return;
      }
    } else {
      const digits = cleanIdentifier.replace(/^(\+91|\+0|0)/, '').replace(/\D/g, '');
      if (digits.length !== 10) {
        setError('Please enter a valid 10-digit mobile number or registered email address.');
        return;
      }
    }

    try {
      setLoading(true);
      setError(null);
      setRemainingAttempts(null);
      const res = await login(cleanIdentifier, password, turnstileToken);
      setLockSecondsLeft(0);
      toast.login(`Logged in successfully. Welcome back, ${res.user?.name || 'Citizen'}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      const data = err.response?.data;
      setError(data?.message || err.message || 'Authentication failed. Please verify credentials.');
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

  const handlePasswordResetSuccess = (resetIdentifier) => {
    setError(null);
    setPassword('');
    if (resetIdentifier) {
      setEmail(resetIdentifier);
    }
    setSuccessNotice('Password successfully reset! Please enter your new password to sign in.');
  };

  const fillQuickDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setSuccessNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-md mx-auto my-8 pb-16 space-y-6">
      
      {showForgotPassword ? (
        <ForgotPasswordModal
          inline={true}
          isOpen={true}
          onClose={() => setShowForgotPassword(false)}
          defaultIdentifier={email}
          portalType="citizen"
          onSuccess={handlePasswordResetSuccess}
        />
      ) : (
        <div className="gov-card p-6 sm:p-8 space-y-6 border-t-4 border-t-[#0b2545]">
          <div className="text-center space-y-2">
            <div className="w-12 h-14 mx-auto text-[#0b2545] flex items-center justify-center mb-1">
              <EmblemLogo size="md" />
            </div>
            <span className="text-[11px] font-bold text-[#e86100] uppercase tracking-wider block">
              Citizen Access
            </span>
            <h1 className="text-xl font-bold text-[#0b2545]">
              Citizen Account Login
            </h1>
            <p className="text-xs text-slate-500">
              Sign in to track your grievances, inspect officer completion proof, and verify resolutions.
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
                  <div className="font-bold text-red-900">Account Temporarily Locked</div>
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
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address or Mobile Number
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="email"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="citizen@gmail.com"
                  className="gov-input pl-9 text-xs py-2.5"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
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
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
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
              className="w-full gov-btn-primary py-2.5 text-xs font-semibold shadow-sm cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : !turnstileToken ? (
                <span>Verifying you are human...</span>
              ) : (
                <>
                  <span>Sign In to Citizen Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Fill Citizen Credentials Panel */}
          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              <KeyRound className="w-3.5 h-3.5 text-blue-700" />
              <span>Quick Fill Citizen Account (Click to Fill):</span>
            </div>

            <button
              type="button"
              onClick={() => fillQuickDemo('ramuparasa02@gmail.com', 'Ramu@123')}
              className="w-full p-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left text-blue-950 transition-colors flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <strong className="block text-xs font-bold text-[#0b2545]">
                  Ramu Parasa
                </strong>
                <span className="text-[11px] text-blue-800 font-mono">
                  ramuparasa02@gmail.com
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-blue-700">
                  Password
                </span>
                <span className="text-[11px] font-bold font-mono text-blue-950">
                  ••••••••
                </span>
              </div>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs text-slate-600">
              Don't have a citizen account?{' '}
              <Link to="/register" className="font-semibold text-blue-700 hover:underline">
                Register here
              </Link>
            </p>

            <div className="pt-2 text-[11px] text-slate-400">
              Are you a government official or administrator?{' '}
              <Link to="/staff/login" className="text-slate-600 font-medium hover:underline">
                Official Portal Login →
              </Link>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
