import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import EmblemLogo from '../../components/EmblemLogo';
import StateLandmarkIcon from '../../components/StateLandmarkIcon';
import { FEATURED_HOME_STATES } from '../../data/indianStatesShowcase';
import {
  PlusCircle,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Train,
  Droplets,
  Building2,
  Milestone,
  Zap,
  HeartPulse,
  ArrowRight,
  FileCheck,
  Camera,
  FileText,
  Phone,
  AlertTriangle,
  AlertCircle,
  Layers,
  CheckCheck,
  Shield,
  HelpCircle,
  Clock4,
  CheckCircle
} from 'lucide-react';

const HOME_SCROLL_STORAGE_KEY = 'jansahayata_home_scroll_y';

export default function CitizenHome() {
  const navigate = useNavigate();
  const { t, currentLang } = useLanguage();
  const [trackIdInput, setTrackIdInput] = useState('');
  const [trackError, setTrackError] = useState('');
  const lastScrollYRef = useRef(0);
  const isAnimatingReturnRef = useRef(false);
  const navigatedFromHomeContentRef = useRef(false);
  const homeNavTimerRef = useRef(null);

  const markHomeContentNavigation = () => {
    navigatedFromHomeContentRef.current = true;
    if (homeNavTimerRef.current) {
      window.clearTimeout(homeNavTimerRef.current);
    }
    homeNavTimerRef.current = window.setTimeout(() => {
      navigatedFromHomeContentRef.current = false;
    }, 300);
  };

  const handleHomeClickCapture = (e) => {
    if (e.target.closest('a[href], button')) {
      markHomeContentNavigation();
    }
  };

  // Restore Home scroll position with smooth animation only when returning from a Home-content navigation
  useEffect(() => {
    const savedRaw = sessionStorage.getItem(HOME_SCROLL_STORAGE_KEY);
    const savedY = savedRaw ? parseInt(savedRaw, 10) : 0;
    let restoreTimerId = null;
    let settleTimerId = null;

    if (savedY > 0) {
      sessionStorage.removeItem(HOME_SCROLL_STORAGE_KEY);
      isAnimatingReturnRef.current = true;
      lastScrollYRef.current = savedY;

      window.scrollTo(0, 0);
      restoreTimerId = window.setTimeout(() => {
        window.scrollTo({ top: savedY, behavior: 'smooth' });
        settleTimerId = window.setTimeout(() => {
          isAnimatingReturnRef.current = false;
        }, 800);
      }, 80);
    } else {
      lastScrollYRef.current = window.scrollY || 0;
    }

    const handleScroll = () => {
      if (!isAnimatingReturnRef.current) {
        lastScrollYRef.current = window.scrollY || document.documentElement.scrollTop || 0;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (restoreTimerId) window.clearTimeout(restoreTimerId);
      if (settleTimerId) window.clearTimeout(settleTimerId);
      if (homeNavTimerRef.current) window.clearTimeout(homeNavTimerRef.current);
      if (navigatedFromHomeContentRef.current && lastScrollYRef.current > 0) {
        sessionStorage.setItem(HOME_SCROLL_STORAGE_KEY, String(lastScrollYRef.current));
      } else {
        sessionStorage.removeItem(HOME_SCROLL_STORAGE_KEY);
      }
    };
  }, []);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleanId = trackIdInput.trim();
    if (!cleanId) {
      setTrackError('Please enter your Complaint Tracking ID (e.g., JNS-2026-000001) to check grievance status.');
      return;
    }
    setTrackError('');
    markHomeContentNavigation();
    navigate(`/complaint/${cleanId}`);
  };

  const departments = [
    {
      id: 'railway',
      code: 'Railways',
      name: t('deptRailway'),
      desc: t('deptRailwayDesc'),
      icon: Train,
      sla: '24–48 Hours',
      tollfree: '139'
    },
    {
      id: 'municipality',
      code: 'Municipal',
      name: t('deptMuni'),
      desc: t('deptMuniDesc'),
      icon: Building2,
      sla: '24–72 Hours',
      tollfree: '1533'
    },
    {
      id: 'water_supply',
      code: 'Water & Sewer',
      name: t('deptWater'),
      desc: t('deptWaterDesc'),
      icon: Droplets,
      sla: '12–36 Hours',
      tollfree: '1916'
    },
    {
      id: 'roads_infra',
      code: 'Roads / PWD',
      name: t('deptRoads'),
      desc: t('deptRoadsDesc'),
      icon: Milestone,
      sla: '24–48 Hours',
      tollfree: '1800-11-0055'
    },
    {
      id: 'electricity',
      code: 'Electricity',
      name: t('deptPower'),
      desc: t('deptPowerDesc'),
      icon: Zap,
      sla: '4–24 Hours',
      tollfree: '1912'
    },
    {
      id: 'health_sanitation',
      code: 'Public Health',
      name: t('deptHealth'),
      desc: t('deptHealthDesc'),
      icon: HeartPulse,
      sla: '12–48 Hours',
      tollfree: '104'
    }
  ];

  const workflowSteps = [
    {
      step: '01',
      title: t('step1Title'),
      desc: t('step1Desc'),
      icon: Camera
    },
    {
      step: '02',
      title: t('step2Title'),
      desc: t('step2Desc'),
      icon: Layers
    },
    {
      step: '03',
      title: t('step3Title'),
      desc: t('step3Desc'),
      icon: Building2
    },
    {
      step: '04',
      title: t('step4Title'),
      desc: t('step4Desc'),
      icon: CheckCheck
    }
  ];

  const emergencyHelplines = [
    { name: t('railHelpline'), number: '139', note: 'Trains, coaches, stations', icon: Train },
    { name: t('cyberHelpline'), number: '1930', note: 'Online fraud & cyber safety', icon: Shield },
    { name: t('consumerHelpline'), number: '1800-11-4000', note: 'Products, bills & consumer rights', icon: Phone },
    { name: t('emergencyHelpline'), number: '112', note: 'Police, fire, ambulance emergency', icon: AlertTriangle },
  ];

  return (
    <div
      onClickCapture={handleHomeClickCapture}
      className="space-y-6 sm:space-y-8 pb-16 max-w-full overflow-hidden"
    >

      {/* Top Banner & Main Portal Box Container with Tight Spacing */}
      <div className="space-y-3 max-w-full overflow-hidden">
        {/* 1. Important Live Notice Ribbon (Simple English) */}
        <div className="bg-amber-50 border border-amber-200 rounded text-slate-800 text-xs overflow-hidden flex items-center shadow-sm max-w-full">
          <div className="bg-[#e86100] text-white px-2.5 sm:px-3 py-1.5 sm:py-2 font-bold shrink-0 flex items-center gap-1.5 uppercase tracking-wider text-[10px] sm:text-[11px]">
            <FileText className="w-3.5 h-3.5" />
            <span>Notice</span>
          </div>
          <div className="overflow-hidden whitespace-nowrap min-w-0 flex-1 py-1.5 px-3">
            <div className="animate-ticker text-xs font-medium text-slate-700">
              <span>{t('tickerNotice')}</span>
              <span className="mx-6 text-amber-500">•</span>
              <span>All registered complaints are tracked under official service guidelines.</span>
              <span className="mx-6 text-amber-500">•</span>
              <span>You can reopen any complaint if the work is not done to your satisfaction.</span>
            </div>
          </div>
        </div>

        {/* 2. Official Portal Hero Section (Simple English, No generic AI buzzwords, No Hindi in buttons) */}
        <section className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden relative max-w-full">

          {/* Top Header Banner Ribbon */}
          <div className="bg-[#0b2545] text-white px-3 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 border-b border-[#163b6b] max-w-full overflow-hidden">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 truncate">
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-900 font-bold text-[9px] sm:text-[10px] uppercase tracking-wider shrink-0">
                Official Portal
              </span>
              <span className="text-[11px] sm:text-xs text-slate-200 font-medium truncate">
                Government of India • Citizen Redressal Service
              </span>
            </div>
            <div className="text-[10px] sm:text-[11px] text-amber-300 font-medium shrink-0">
              24x7 Public Assistance
            </div>
          </div>

          {/* Hero Content */}
          <div className="p-4 sm:p-10 lg:p-12 relative overflow-hidden">
            {/* Subtle Authentic JanSahayata State Emblem Watermark */}
            <div className="absolute right-6 sm:right-10 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden lg:block select-none mix-blend-multiply">
              <img
                src="/emblem.jpg"
                alt="State Emblem of India • JanSahayata"
                className="w-48 h-56 object-contain mix-blend-multiply select-none"
              />
            </div>

            <div className="max-w-3xl relative z-10">

              {/* Simple Clean Title */}
              <div className="space-y-2 mb-4">
                <span className="text-xs font-bold text-[#e86100] uppercase tracking-wider block">
                  {t('heroTag')}
                </span>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0b2545] tracking-tight leading-tight">
                  {t('portalTitle')}
                </h1>
              </div>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-6 font-normal">
                {t('heroDescription')}
              </p>

              {/* Clean Action Buttons (Simple English, No Hindi Brackets) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
                <Link
                  to="/report"
                  id="hero-file-complaint-btn"
                  className="gov-btn-saffron px-6 py-3 text-sm shadow-md flex items-center justify-center gap-2 font-semibold"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{t('fileComplaintBtn')}</span>
                </Link>

                <Link
                  to="/track"
                  className="gov-btn-primary px-5 py-3 text-sm flex items-center justify-center gap-2 font-semibold"
                >
                  <Search className="w-4 h-4" />
                  <span>{t('trackStatusBtn')}</span>
                </Link>

                <Link
                  to="/voice-helpline"
                  className="gov-btn-secondary px-4 py-3 text-sm flex items-center justify-center gap-2 font-semibold border-[#0b2545]/30 text-[#0b2545]"
                >
                  <Phone className="w-4 h-4 text-[#e86100]" />
                  <span>{t('voiceHelpline')}</span>
                </Link>

                <Link
                  to="/help"
                  className="gov-btn-secondary px-4 py-3 text-sm flex items-center justify-center gap-2 font-medium"
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('citizenCharter')}</span>
                </Link>
              </div>

              {/* Quick Status Lookup Box */}
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-300 max-w-2xl">
                <form onSubmit={handleTrackSubmit} noValidate>
                  <label
                    htmlFor="quickTrack"
                    className="block text-xs font-bold text-[#0b2545] uppercase tracking-wider mb-2 flex items-center justify-between"
                  >
                    <span>{t('quickTrackLabel')}</span>
                    <span className="text-slate-500 font-normal normal-case text-[11px]">{t('formatHint')}</span>
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        key={`quickTrack-${currentLang}`}
                        id="quickTrack"
                        type="text"
                        placeholder={t('quickTrackPlaceholder')}
                        value={trackIdInput}
                        onChange={(e) => {
                          setTrackIdInput(e.target.value);
                          if (trackError) setTrackError('');
                        }}
                        className={`gov-input pl-10 text-xs py-2.5 font-mono ${trackError ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400 focus:border-red-600' : ''
                          }`}
                      />
                    </div>
                    <button
                      id="hero-track-status-btn"
                      type="submit"
                      className="gov-btn-primary text-xs py-2.5 px-6 whitespace-nowrap active:scale-[0.98] transition-transform"
                    >
                      {t('checkStatusBtn')}
                    </button>
                  </div>
                  {trackError && (
                    <div className="mt-2 text-xs text-red-600 font-medium flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                      <span>{trackError}</span>
                    </div>
                  )}
                </form>
              </div>

            </div>

            {/* Core Service Commitments (NO FAKE STATS - Real helpful guarantees) */}
            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-slate-800">
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-[#0b2545]">
                  <ShieldCheck className="w-5 h-5 text-[#0b2545]" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">{t('commit1Title')}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {t('commit1Desc')}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-[#0b2545]">
                  <Clock4 className="w-5 h-5 text-[#e86100]" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">{t('commit2Title')}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {t('commit2Desc')}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-[#0b2545]">
                  <Camera className="w-5 h-5 text-[#138808]" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">{t('commit3Title')}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {t('commit3Desc')}
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-[#0b2545]">
                  <CheckCircle className="w-5 h-5 text-blue-700" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">{t('commit4Title')}</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pt-1">
                  {t('commit4Desc')}
                </p>
              </div>
            </div>

          </div>

        </section>
      </div>

      {/* 3. Emergency & Grievance Helplines Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#e86100]" />
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {t('helplinesTitle')}
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">Toll-free across India</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {emergencyHelplines.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.name} className="gov-card p-3.5 flex items-center justify-between gap-3 border-l-4 border-l-[#0b2545]">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">{h.name}</p>
                  <p className="text-[11px] text-slate-500 leading-tight">{h.note}</p>
                  <p className="text-sm font-black text-[#0b2545] font-mono pt-1">
                    {h.number}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                  <Icon className="w-4 h-4 text-[#0b2545]" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Simple 4-Step Process (No Hindi in English mode, clean UI) */}
      <section className="space-y-4">
        <div className="gov-section-header flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-[#0b2545] text-xs font-bold uppercase tracking-wider mb-1">
              <CheckCircle2 className="w-4 h-4 text-[#138808]" />
              <span>Easy Process</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {t('howItWorksTitle')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 sm:text-right max-w-sm">
            {t('howItWorksDesc')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {workflowSteps.map((step) => {
            const Icon = step.icon;
            return (
              <div key={step.step} className="gov-card p-5 relative border-t-2 border-t-[#0b2545]">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded bg-[#0b2545] text-amber-400 flex items-center justify-center font-bold text-sm shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-400 font-mono">Step {step.step}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Directory of Departments (Clean English, No Hindi subtitles in English mode) */}
      <section className="space-y-4">
        <div className="gov-section-header flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#0b2545] text-xs font-bold uppercase tracking-wider mb-1">
              <Building2 className="w-4 h-4 text-[#0b2545]" />
              <span>Government Services</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              {t('departmentsTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {t('departmentsDesc')}
            </p>
          </div>

          <Link
            to="/report"
            className="gov-btn-saffron text-xs py-2 px-3.5 shrink-0 self-start sm:self-auto font-medium"
          >
            <span>{t('fileComplaintBtn')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((dept) => {
            const Icon = dept.icon;
            return (
              <div key={dept.id} className="gov-card p-5 hover:border-slate-400 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded bg-slate-100 text-slate-800 flex items-center justify-center border border-slate-200">
                      <Icon className="w-5 h-5 text-[#0b2545]" />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#0b2545] border border-blue-200 font-mono">
                      {dept.code}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1.5 leading-snug">
                    {dept.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {dept.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-500 block">{t('slaLabel')}:</span>
                    <span className="font-semibold text-slate-800 text-[11px]">{dept.sla}</span>
                  </div>
                  <Link
                    to={`/report?dept=${dept.id}`}
                    className="gov-btn-secondary text-xs py-1.5 px-3 text-[#0b2545] font-semibold"
                  >
                    <span>{t('fileHere')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5.5 Problems Solved by States Showcase (Staggered 2x2 Grid + Explore 30+ States) */}
      <section className="rounded-2xl bg-slate-100/80 border border-slate-200/80 p-6 sm:p-10 lg:p-14 xl:p-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Staggered 2x2 State Cards with Overlapping Slate Backdrop */}
          <div className="lg:col-span-7">
            <div className="relative max-w-[620px] w-full mx-auto sm:pl-7 sm:pt-7">
              <div
                className="hidden sm:block absolute top-0 left-0 w-[63%] h-[63%] bg-[#d5dfe7] rounded-3xl pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                {[0, 1].map((colIdx) => (
                  <div
                    key={colIdx}
                    className={colIdx === 1 ? 'space-y-6 sm:mt-11' : 'space-y-6'}
                  >
                    {FEATURED_HOME_STATES.filter((_, idx) => idx % 2 === colIdx).map((state) => (
                      <div
                        key={state.id}
                        className="group h-[232px] w-full flex flex-col items-center justify-center rounded-2xl bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.06)] px-6 py-5 text-center cursor-default select-none transition-all duration-200 hover:bg-[#0b2545] hover:border-[#0b2545] hover:shadow-md hover:-translate-y-0.5"
                      >
                        <div className="relative w-[88px] h-[88px] mx-auto flex items-center justify-center mb-5 shrink-0">
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 translate-y-[6px] rounded-full bg-[#eef2f6] transition-colors group-hover:bg-white/15"
                          />
                          <StateLandmarkIcon
                            type={state.landmarkType}
                            strokeWidth="0.92"
                            className="relative z-10 w-[88px] h-[88px] translate-y-[18px] text-[#004c91] transition-colors group-hover:text-white shrink-0"
                          />
                        </div>
                        <h3 className="text-lg sm:text-xl font-semibold text-slate-900 group-hover:text-white leading-tight transition-colors">
                          {state.name}
                        </h3>
                        <span className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-50 text-[#0b2545] border border-blue-200 text-xs sm:text-[13px] font-semibold transition-colors group-hover:bg-white/15 group-hover:text-amber-200 group-hover:border-white/25">
                          <span>{state.solvedCount} Solved</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Heading, Description, and Explore 30+ States CTA */}
          <div className="lg:col-span-5 space-y-4 lg:pl-4 text-center lg:text-left">
            <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-snug">
              Problems Solved by States
            </h2>

            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-md mx-auto lg:mx-0">
              Explore grievances resolved across different States and Union Territories of India through JanSahayata!
            </p>

            <div className="pt-1">
              <Link
                to="/states"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-sm font-semibold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
              >
                <span>Explore 30+ States</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Citizen Guarantee (Simple English) */}
      <section className="bg-[#0b2545] text-white rounded-lg p-6 sm:p-8 border border-slate-700 shadow-md">
        <div className="max-w-3xl space-y-4">

          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-semibold">
            <FileCheck className="w-4 h-4 text-amber-400" />
            <span>{t('guaranteeTag')}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {t('guaranteeTitle')}
          </h2>

          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {t('guaranteeDesc')}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/report"
              className="gov-btn-saffron text-xs py-2.5 px-5 font-semibold"
            >
              {t('guaranteeBtn')}
            </Link>
            <Link
              to="/help"
              className="gov-btn-secondary bg-white/10 text-white border-white/30 hover:bg-white/20 text-xs py-2.5 px-4"
            >
              {t('guaranteeLearnMore')}
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
}
