import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import ForgotPasswordModal from '../../components/ForgotPasswordModal';
import StepHint from '../../components/auth/StepHint';
import StaffLoginForm from '../../components/auth/StaffLoginForm';
import DemoAccountsPanel from '../../components/auth/DemoAccountsPanel';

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
  const toast = useToast();
  const { t } = useLanguage();
  const { staffLogin } = useAuth();
  const signInBtnRef = useRef(null);
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [remainingAttempts, setRemainingAttempts] = useState(null);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [successNotice, setSuccessNotice] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState(null);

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

  const toFriendlyError = (err) => {
    const status = err?.response?.status;
    const rawMsg = (err?.response?.data?.message || err?.message || '').toLowerCase();
    if (
      rawMsg.includes('disabled') ||
      rawMsg.includes('inactive') ||
      rawMsg.includes('suspended') ||
      rawMsg.includes('deactivated') ||
      status === 403
    ) {
      return t('slErrDisabled');
    }
    if (
      status === 401 ||
      rawMsg.includes('invalid credentials') ||
      rawMsg.includes('does not exist') ||
      rawMsg.includes('wrong') ||
      rawMsg.includes('incorrect')
    ) {
      return t('slErrWrongCreds');
    }
    return t('slErrGeneric');
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setSuccessNotice(null);
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError(t('slErrMissingFields'));
      return;
    }

    if (cleanId.includes('@')) {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(cleanId)) {
        setError(t('slErrInvalidEmail'));
        return;
      }
    } else if (cleanId.length < 4) {
      setError(t('slErrShortEmpId'));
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
      setError(toFriendlyError(err));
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

  const fillQuickDemo = (emailVal, passVal, accountId = null) => {
    setIdentifier(emailVal);
    setPassword(passVal);
    setSelectedAccountId(accountId);
    setError(null);
    setSuccessNotice(null);
  };

  const handleSelectDemoAccount = (account) => {
    fillQuickDemo(account.email, account.pass, account.id);
    if (showForgotPassword) {
      setShowForgotPassword(false);
    }
    setTimeout(() => {
      signInBtnRef.current?.focus();
    }, 0);
  };

  const handlePasswordKeyCheck = (e) => {
    if (typeof e?.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handlePasswordResetSuccess = (resetIdentifier) => {
    setError(null);
    setPassword('');
    if (resetIdentifier) {
      setIdentifier(resetIdentifier);
    }
    setSuccessNotice(t('slResetSuccess'));
  };

  const selectedAccount = isDemoMode
    ? DEMO_ACCOUNTS.find(
        (acc) =>
          acc.id === selectedAccountId ||
          (identifier.trim() && identifier.trim().toLowerCase() === acc.email.toLowerCase())
      ) || null
    : null;

  const loginPanel = showForgotPassword ? (
    <ForgotPasswordModal
      inline={true}
      isOpen={true}
      onClose={() => setShowForgotPassword(false)}
      defaultIdentifier={identifier}
      portalType="staff"
      onSuccess={handlePasswordResetSuccess}
    />
  ) : (
    <StaffLoginForm
      identifier={identifier}
      onIdentifierChange={(val) => {
        setIdentifier(val);
        setSelectedAccountId(null);
      }}
      password={password}
      onPasswordChange={setPassword}
      showPassword={showPassword}
      onToggleShowPassword={() => setShowPassword((prev) => !prev)}
      capsLockOn={capsLockOn}
      onPasswordKeyCheck={handlePasswordKeyCheck}
      loading={loading}
      error={error}
      remainingAttempts={remainingAttempts}
      lockSecondsLeft={lockSecondsLeft}
      formatLockTimer={formatLockTimer}
      successNotice={successNotice}
      selectedAccount={selectedAccount}
      signInBtnRef={signInBtnRef}
      onSubmit={handleSubmit}
      onOpenForgotPassword={() => setShowForgotPassword(true)}
    />
  );

  if (!isDemoMode) {
    return (
      <div className="max-w-md mx-auto my-8 pb-12 px-4">
        {loginPanel}
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-4 py-4 lg:py-5 pb-10 space-y-3.5">
      <StepHint />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          {loginPanel}
        </div>
        <div className="lg:col-span-7">
          <DemoAccountsPanel
            accounts={DEMO_ACCOUNTS}
            selectedAccountId={selectedAccountId}
            identifier={identifier}
            onSelectAccount={handleSelectDemoAccount}
          />
        </div>
      </div>
    </div>
  );
}
