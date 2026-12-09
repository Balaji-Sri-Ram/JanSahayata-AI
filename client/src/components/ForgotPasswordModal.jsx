import React, { useState, useEffect } from 'react';
import { authApi } from '../services/api';
import EmblemLogo from './EmblemLogo';
import OtpInput from './OtpInput';
import TurnstileWidget from './auth/TurnstileWidget';
import { 
  Lock, 
  KeyRound, 
  ShieldCheck, 
  Mail, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  RefreshCw, 
  Eye, 
  EyeOff,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldAlert
} from 'lucide-react';

export default function ForgotPasswordModal({ 
  isOpen = true, 
  onClose, 
  defaultIdentifier = '',
  portalType = 'citizen',
  inline = true,
  onSuccess
}) {
  // Steps: 'IDENTIFIER' (1) -> 'VERIFY_OTP' (2) -> 'SET_PASSWORD' (3) -> 'SUCCESS' (4)
  const [step, setStep] = useState('IDENTIFIER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [identifier, setIdentifier] = useState('');
  const [destinationLabel, setDestinationLabel] = useState('');
  const [otp, setOtp] = useState('');
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(600); // 10 minutes
  const [timerActive, setTimerActive] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  // Initialize or reset when opened
  useEffect(() => {
    if (isOpen) {
      setStep('IDENTIFIER');
      setError('');
      setIdentifier(defaultIdentifier ? defaultIdentifier.trim() : '');
      setDestinationLabel('');
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setTimerSeconds(600);
      setTimerActive(false);
      setResendLoading(false);
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
    }
  }, [isOpen, defaultIdentifier]);

  // Countdown timer for 10-minute OTP
  useEffect(() => {
    let interval = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0) {
      setTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  if (!isOpen) return null;

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Step 1: Send OTP to User's Registered Email
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId) {
      setError('Please enter your registered email address or mobile number.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const res = await authApi.forgotPasswordSendOtp({
        identifier: cleanId,
        turnstileToken
      });

      if (res.data?.success) {
        setDestinationLabel(res.data.destinationLabel || 'registered email');
        setStep('VERIFY_OTP');
        setOtp('');
        setTimerSeconds(600);
        setTimerActive(true);
      } else {
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
        setError(res.data?.message || 'Failed to dispatch password recovery code.');
      }
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      setError(err.response?.data?.message || 'Unable to connect to authentication server. Please verify identifier.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Resend OTP
  const handleResendOtp = async () => {
    if (timerActive && timerSeconds > 540) return; // Cooldown for 60s
    try {
      setResendLoading(true);
      setError('');
      const res = await authApi.forgotPasswordSendOtp({
        identifier: identifier.trim()
      });
      if (res.data?.success) {
        setDestinationLabel(res.data.destinationLabel || 'registered email');
        setTimerSeconds(600);
        setTimerActive(true);
        setOtp('');
      } else {
        setError(res.data?.message || 'Failed to resend verification code.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  // Step 2 -> Step 3: Verify OTP Code
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!otp || otp.trim().length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.forgotPasswordVerifyOtp({
        identifier: identifier.trim(),
        otp: otp.trim()
      });

      if (res.data?.success) {
        setStep('SET_PASSWORD');
      } else {
        setError(res.data?.message || 'Verification failed. Please check the OTP code.');
        setOtpShakeKey((k) => k + 1);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP code. Please try again.');
      setOtpShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  };

  // Step 3 -> Step 4: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (!newPassword || newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    if (!/\d/.test(newPassword)) {
      setError('New password must contain at least one numeric digit (0-9).');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match. Please retype carefully.');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.forgotPasswordReset({
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
        confirmPassword
      });

      if (res.data?.success) {
        setStep('SUCCESS');
      } else {
        setError(res.data?.message || 'Password update failed. Code may have expired.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed. Please request a new OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = () => {
    if (onSuccess) {
      onSuccess(identifier.trim());
    }
    if (onClose) {
      onClose();
    }
  };

  // Password Strength Calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/\d/.test(pwd)) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) score += 1;

    if (score <= 2) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
    if (score <= 3) return { score: 2, label: 'Moderate', color: 'bg-amber-500' };
    if (score <= 4) return { score: 3, label: 'Good', color: 'bg-blue-600' };
    return { score: 4, label: 'Strong', color: 'bg-emerald-600' };
  };

  const strength = getPasswordStrength(newPassword);
  const passwordsMatch = Boolean(newPassword && confirmPassword && newPassword === confirmPassword);
  const passwordsMismatch = Boolean(confirmPassword && newPassword !== confirmPassword);

  // Stepper Stage Number
  const stageNumber = {
    'IDENTIFIER': 1,
    'VERIFY_OTP': 2,
    'SET_PASSWORD': 3,
    'SUCCESS': 4
  }[step] || 1;

  // Header Title & Description
  const titles = {
    IDENTIFIER: {
      heading: 'Forgot Your Password?',
      sub: portalType === 'staff' 
        ? 'Enter your registered Official Email or Employee ID to receive a secure 6-digit verification code.'
        : 'Enter your registered email address or mobile number to receive a secure 6-digit verification code.'
    },
    VERIFY_OTP: {
      heading: 'Enter Verification Code',
      sub: `A secure 6-digit numeric verification code was dispatched to ${destinationLabel || 'your registered email'}.`
    },
    SET_PASSWORD: {
      heading: 'Create New Password',
      sub: 'Set and confirm a new, strong password to secure your portal account.'
    },
    SUCCESS: {
      heading: 'Password Reset Successfully!',
      sub: 'Your account credentials have been updated and any temporary lockout has been lifted.'
    }
  }[step];

  // The Card Body Content (Native in-page presentation)
  const cardContent = (
    <div className="gov-card p-6 sm:p-8 space-y-6 border-t-4 border-t-[#0b2545] animate-in fade-in duration-200">
      
      {/* Official Top Branding Header matching Citizen Login */}
      <div className="text-center space-y-2">
        <div className="w-12 h-14 mx-auto text-[#0b2545] flex items-center justify-center mb-1">
          <EmblemLogo size="md" />
        </div>
        <span className="text-[11px] font-bold text-[#e86100] uppercase tracking-wider block">
          {portalType === 'staff' ? 'Official Password Recovery' : 'Citizen Password Recovery'}
        </span>
        <h1 className="text-xl font-bold text-[#0b2545]">
          {titles.heading}
        </h1>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          {titles.sub}
        </p>
      </div>

      {/* Step-by-Step Stage Progress Indicator */}
      {step !== 'SUCCESS' && (
        <div className="py-1 px-2 border-y border-slate-100">
          <div className="flex items-center justify-between relative max-w-xs mx-auto py-2">
            {/* Background Connecting Line */}
            <div className="absolute left-6 right-6 top-5.5 h-0.5 bg-slate-200 -z-0" />
            {/* Active Colored Progress Line */}
            <div 
              className="absolute left-6 top-5.5 h-0.5 bg-[#0b2545] transition-all duration-300 -z-0"
              style={{
                width: stageNumber === 1 ? '0%' : stageNumber === 2 ? '50%' : '100%'
              }}
            />

            {/* Stage 1 Node */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                  stageNumber > 1 
                    ? 'bg-emerald-600 text-white' 
                    : stageNumber === 1 
                    ? 'bg-[#0b2545] text-white ring-4 ring-blue-100' 
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                {stageNumber > 1 ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
              </div>
              <span className={`text-[10px] mt-1 font-semibold ${stageNumber === 1 ? 'text-[#0b2545]' : 'text-slate-500'}`}>
                Identify
              </span>
            </div>

            {/* Stage 2 Node */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                  stageNumber > 2 
                    ? 'bg-emerald-600 text-white' 
                    : stageNumber === 2 
                    ? 'bg-[#0b2545] text-white ring-4 ring-blue-100' 
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                {stageNumber > 2 ? <Check className="w-4 h-4 stroke-[3]" /> : '2'}
              </div>
              <span className={`text-[10px] mt-1 font-semibold ${stageNumber === 2 ? 'text-[#0b2545]' : 'text-slate-500'}`}>
                Verify OTP
              </span>
            </div>

            {/* Stage 3 Node */}
            <div className="flex flex-col items-center relative z-10">
              <div 
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-xs ${
                  stageNumber === 3 
                    ? 'bg-[#0b2545] text-white ring-4 ring-blue-100' 
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                3
              </div>
              <span className={`text-[10px] mt-1 font-semibold ${stageNumber === 3 ? 'text-[#0b2545]' : 'text-slate-500'}`}>
                New Password
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Error Alert (hidden when OTP box displays inline error) */}
      {error && !(step === 'VERIFY_OTP' && (error.toLowerCase().includes('otp') || error.toLowerCase().includes('code') || error.toLowerCase().includes('invalid'))) && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span className="leading-snug">{error}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* STAGE 1: IDENTIFY USER (Email / Mobile / Employee ID) */}
      {/* ========================================================= */}
      {step === 'IDENTIFIER' && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              {portalType === 'staff' ? 'Official Email or Employee ID' : 'Email Address or Mobile Number'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                required
                autoFocus
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={portalType === 'staff' ? 'officer.railway@jansahayata.gov.in or RLY-EMP-1001' : 'citizen@gmail.com or 9876543210'}
                className="gov-input pl-9 text-xs py-2.5 w-full font-medium"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <p className="font-semibold text-slate-700 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" /> Real-time OTP Security Protocol
            </p>
            <p>
              A real-time 6-digit numeric verification code will be dispatched to the registered email address on file. The code remains active for 10 minutes.
            </p>
          </div>

          <TurnstileWidget
            theme="light"
            resetKey={turnstileResetKey}
            onTokenChange={setTurnstileToken}
          />

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="gov-btn-secondary text-xs py-2.5 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !identifier.trim() || !turnstileToken}
              className="gov-btn-primary text-xs py-2.5 px-5 flex items-center gap-2 shadow-sm font-semibold flex-1 justify-center disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Sending Code...</span>
                </>
              ) : !turnstileToken ? (
                <span>Verifying you are human...</span>
              ) : (
                <>
                  <span>Send Verification Code</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* STAGE 2: VERIFY OTP (Clean Plain Digit Boxes - No Dots) */}
      {/* ========================================================= */}
      {step === 'VERIFY_OTP' && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2 truncate">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">OTP sent to <strong>{destinationLabel}</strong></span>
            </div>
            <div className="font-mono text-xs font-bold text-emerald-900 flex items-center gap-1 shrink-0 ml-2">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span>{formatTimer(timerSeconds)}</span>
            </div>
          </div>

          {/* 6-Digit Plain Input Boxes (No dots, plain clean inputs) */}
          <div className="space-y-2 py-1">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide text-center">
              Enter 6-Digit Verification Code <span className="text-red-500">*</span>
            </label>
            <p className="text-[11px] text-slate-500 text-center">
              Type or paste your 6-digit code below
            </p>
            <OtpInput
              value={otp}
              onChange={(val) => {
                setOtp(val);
                if (error) setError('');
              }}
              length={6}
              autoFocus
              isError={Boolean(error && (error.toLowerCase().includes('otp') || error.toLowerCase().includes('code') || error.toLowerCase().includes('invalid')))}
              errorMessage={error && (error.toLowerCase().includes('otp') || error.toLowerCase().includes('code') || error.toLowerCase().includes('invalid')) ? error : ''}
              shakeKey={otpShakeKey}
              className="my-3"
            />
          </div>

          {/* Resend Link and Back to Edit */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <button
              type="button"
              onClick={() => setStep('IDENTIFIER')}
              className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to edit identifier
            </button>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendLoading || (timerActive && timerSeconds > 540)}
              className="text-blue-700 hover:underline font-semibold flex items-center gap-1 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resendLoading ? 'animate-spin' : ''}`} />
              <span>Resend Code</span>
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="gov-btn-secondary text-xs py-2.5 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || otp.trim().length !== 6}
              className="gov-btn-primary text-xs py-2.5 px-5 flex items-center justify-center gap-2 shadow-sm font-semibold flex-1 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <span>Verify Code & Proceed</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* STAGE 3: SET NEW PASSWORD & RE-ENTER NEW PASSWORD */}
      {/* ========================================================= */}
      {step === 'SET_PASSWORD' && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-[#0b2545] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="truncate">Identity Verified for <strong>{destinationLabel || identifier}</strong></span>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-1">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 8 chars with at least 1 number"
                className="gov-input pl-9 pr-9 text-xs py-2.5 w-full"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Password Strength Meter */}
            {newPassword && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Password Strength:</span>
                  <span className={`font-bold ${
                    strength.score === 1 ? 'text-rose-600' :
                    strength.score === 2 ? 'text-amber-600' :
                    strength.score === 3 ? 'text-blue-600' : 'text-emerald-600'
                  }`}>
                    {strength.label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${strength.score >= 1 ? strength.color : 'bg-transparent'}`} />
                  <div className={`h-full rounded-full transition-all ${strength.score >= 2 ? strength.color : 'bg-transparent'}`} />
                  <div className={`h-full rounded-full transition-all ${strength.score >= 3 ? strength.color : 'bg-transparent'}`} />
                  <div className={`h-full rounded-full transition-all ${strength.score >= 4 ? strength.color : 'bg-transparent'}`} />
                </div>
              </div>
            )}
          </div>

          {/* Confirm / Re-enter New Password */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide">
                Re-enter New Password <span className="text-red-500">*</span>
              </label>
              {confirmPassword && (
                <span className={`text-[11px] font-semibold flex items-center gap-1 ${
                  passwordsMatch ? 'text-emerald-600' : 'text-amber-600'
                }`}>
                  {passwordsMatch ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Passwords match
                    </>
                  ) : (
                    'Passwords do not match yet'
                  )}
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Retype your new password"
                className={`gov-input pl-9 pr-9 text-xs py-2.5 w-full ${
                  passwordsMismatch ? 'border-amber-400 focus:border-amber-500' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Security Policy Checks */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <span className="font-semibold text-slate-700 block mb-1">Security Requirements:</span>
            <div className="grid grid-cols-2 gap-1.5">
              <span className={`flex items-center gap-1 ${newPassword.length >= 8 ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                <Check className={`w-3.5 h-3.5 ${newPassword.length >= 8 ? 'text-emerald-600' : 'text-slate-300'}`} /> At least 8 characters
              </span>
              <span className={`flex items-center gap-1 ${/\d/.test(newPassword) ? 'text-emerald-600 font-semibold' : 'text-slate-500'}`}>
                <Check className={`w-3.5 h-3.5 ${/\d/.test(newPassword) ? 'text-emerald-600' : 'text-slate-300'}`} /> 1+ numeric digit (0-9)
              </span>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep('VERIFY_OTP')}
              className="gov-btn-secondary text-xs py-2.5 px-4 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              type="submit"
              disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword || newPassword.length < 8}
              className="gov-btn-primary text-xs py-2.5 px-5 flex items-center justify-center gap-2 shadow-sm font-semibold flex-1 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Reset & Save Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ========================================================= */}
      {/* STAGE 4: SUCCESS CONFIRMATION */}
      {/* ========================================================= */}
      {step === 'SUCCESS' && (
        <div className="text-center space-y-4 py-4 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1.5">
            <h4 className="text-base font-bold text-slate-900">
              Password Reset Successfully!
            </h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              Your account password has been updated and verified through the JanSahayata secure verification protocol. Any temporary lockout has been lifted. You can now log in with your new password.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleFinish}
              className="gov-btn-primary w-full py-2.5 text-xs font-semibold shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bottom Footer Return to Login */}
      <div className="pt-4 border-t border-slate-100 text-center">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-blue-700 hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to {portalType === 'staff' ? 'Official Portal Login' : 'Citizen Account Login'}</span>
        </button>
      </div>

    </div>
  );

  // If inline, return the card directly in the normal page flow
  if (inline) {
    return cardContent;
  }

  // Otherwise, fallback to modal backdrop (if ever explicitly requested)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="max-w-md w-full">
        {cardContent}
      </div>
    </div>
  );
}
