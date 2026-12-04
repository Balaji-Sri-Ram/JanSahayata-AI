import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Square,
  Send,
  Copy,
  Check,
  Search,
  Navigation,
  MapPin,
  Loader2,
  Keyboard,
  Pencil,
} from 'lucide-react';
import {
  CALL_PHASES,
  HELPLINE_LANGUAGES,
} from '../../services/helplineStateMachine';
import { useLanguage } from '../../context/LanguageContext';
import StepProgress from './StepProgress';
import VoiceOrb from './VoiceOrb';
import TranscriptBubbles from './TranscriptBubbles';
import DepartmentGrid from './DepartmentGrid';
import KeypadPanel from './KeypadPanel';

function formatCallDuration(totalSeconds = 0) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function CallScreen({ call }) {
  const { t } = useLanguage();
  const [showKeypad, setShowKeypad] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  const langCode = call.selectedLanguage?.code || 'en';
  const isIdle = call.phase === CALL_PHASES.IDLE;
  const isDone = call.phase === CALL_PHASES.DONE;
  const isActiveCall = !isIdle && !isDone;
  const deptLabel = call.selectedDepartment
    ? call.selectedDepartment.labels?.[langCode] || call.selectedDepartment.labels?.en
    : '';

  return (
    <div className="max-w-[960px] mx-auto space-y-3 pb-6">
      {!isIdle && <StepProgress phase={call.phase} langCode={langCode} />}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Card Header Bar */}
        <div className="bg-[#0b2545] text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
              <Landmark className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                {t('vhTitle', langCode)}
              </h1>
              <p className="text-[11px] text-slate-200 leading-tight">
                {t('vhSubtitle', langCode)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {call.selectedLanguage && !isIdle && (
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/20 text-xs font-medium text-white">
                {call.selectedLanguage.native}
              </span>
            )}
            {deptLabel && !isIdle && (
              <span className="px-2.5 py-1 rounded-md bg-white/10 border border-white/20 text-xs font-medium text-white">
                {deptLabel}
              </span>
            )}
            {!isIdle && (
              <button
                type="button"
                onClick={call.toggleSpeaker}
                aria-pressed={call.speakerOn}
                className="min-h-[48px] px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {call.speakerOn ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {call.speakerOn
                    ? t('vhSpeakerOn', langCode)
                    : t('vhSpeakerOff', langCode)}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* IDLE SCREEN */}
        {isIdle && (
          <div className="p-5 sm:p-8 space-y-5 text-center">
            <div className="space-y-1.5 max-w-lg mx-auto">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {t('vhWelcomeTitle', langCode)}
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                {t('vhIdlePrompt', langCode)}
              </p>
            </div>

            {/* Language Picker */}
            <div className="max-w-md mx-auto space-y-2">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                {t('vhChooseLanguageLabel', langCode)}
              </p>
              <div
                className="grid grid-cols-3 gap-2.5"
                role="group"
                aria-label={t('vhChooseLanguageLabel', langCode)}
              >
                {Object.entries(HELPLINE_LANGUAGES).map(([key, lang]) => {
                  const isSelected = call.selectedLanguage?.code === lang.code;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => call.chooseLanguage(key)}
                      aria-pressed={isSelected}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-800'
                      }`}
                    >
                      {lang.native}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Short Microphone Check */}
            <div className="max-w-md mx-auto rounded-xl bg-white border border-slate-200 shadow-xs px-4 py-3 text-left space-y-2.5 transition-all">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {call.micStatus === 'ready' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  ) : call.micStatus === 'blocked' || call.micStatus === 'unsupported' ? (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  ) : call.micStatus === 'checking' ? (
                    <Mic className="w-4 h-4 text-emerald-600 animate-pulse shrink-0" aria-hidden="true" />
                  ) : (
                    <Mic className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-xs sm:text-sm text-slate-700 font-medium">
                    {call.micStatus === 'checking'
                      ? `${t('vhMicChecking', langCode)} (${call.micCheckSecondsLeft || 3}s)`
                      : call.micStatus === 'ready'
                      ? t('vhMicReady', langCode)
                      : call.micStatus === 'blocked'
                      ? t('vhMicBlocked', langCode)
                      : call.micStatus === 'unsupported'
                      ? t('vhMicUnsupported', langCode)
                      : t('vhMicIdle', langCode)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={call.runMicCheck}
                  disabled={call.micStatus === 'checking'}
                  className="gov-btn-secondary min-h-[40px] px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {call.micStatus === 'checking'
                    ? `${call.micCheckSecondsLeft || 3}s`
                    : t('vhCheckMicBtn', langCode)}
                </button>
              </div>

              {/* Real-time 5-second Mic Level Confirmation Bar (White Theme) */}
              {call.micStatus === 'checking' && (() => {
                const levelPct = Math.min(100, Math.round((call.micCheckLevel || 0) * 100));
                const isVoiceActive = levelPct >= 8;
                return (
                  <div className="pt-1 pb-0.5 space-y-1.5">
                    <div className="flex items-center gap-3">
                      <Mic
                        className={`w-5 h-5 shrink-0 transition-colors ${
                          isVoiceActive ? 'text-emerald-600' : 'text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      <div
                        role="progressbar"
                        aria-label="Live microphone input level"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={levelPct}
                        className="flex-1 h-3.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden"
                      >
                        <div
                          className={`h-full rounded-full ${
                            isVoiceActive ? 'bg-emerald-500' : 'bg-emerald-400/80'
                          }`}
                          style={{
                            width: `${levelPct}%`,
                            minWidth: '14px',
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between pl-8 text-[11px]">
                      <span
                        className={
                          isVoiceActive
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-500'
                        }
                      >
                        {isVoiceActive
                          ? 'Voice detected'
                          : 'Listening for your voice...'}
                      </span>
                      <span className="text-slate-400 font-medium">
                        {call.micCheckSecondsLeft || 3}s
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Big Start Call Button */}
            <div className="pt-1 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => call.startCall(call.selectedLanguage)}
                className="gov-btn-saffron min-h-[52px] px-8 py-3 text-base font-bold rounded-xl shadow-sm cursor-pointer w-full sm:w-auto sm:min-w-[240px]"
              >
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
                <span>{t('vhStartCall', langCode)}</span>
              </button>

              <Link
                to="/report"
                className="text-xs sm:text-sm font-medium text-[#0b2545] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] rounded px-2 py-1"
              >
                {t('vhPreferTypeLink', langCode)}
              </Link>
            </div>
          </div>
        )}

        {/* ACTIVE / DONE CALL BODY */}
        {!isIdle && (
          <div className="p-4 sm:p-5 space-y-4">
            {/* Voice Orb + Optional Keypad Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <VoiceOrb
                orbState={call.orbState}
                audioLevel={call.audioLevel}
                langCode={langCode}
              />

              {(call.phase === CALL_PHASES.DEPARTMENT ||
                call.phase === CALL_PHASES.CONFIRM ||
                call.phase === CALL_PHASES.REVIEW) && (
                <button
                  type="button"
                  onClick={() => setShowKeypad((prev) => !prev)}
                  aria-expanded={showKeypad}
                  className="gov-btn-secondary min-h-[48px] px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Keyboard className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {showKeypad
                      ? t('vhHideKeypad', langCode)
                      : t('vhShowKeypad', langCode)}
                  </span>
                </button>
              )}
            </div>

            {/* Chat Bubble Transcript */}
            <TranscriptBubbles
              messages={call.messages}
              interimTranscript={call.interimTranscript}
              langCode={langCode}
            />

            {/* Step 1: Greeting / Language Choice */}
            {call.phase === CALL_PHASES.GREETING && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {Object.entries(HELPLINE_LANGUAGES).map(([key, lang]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => call.chooseLanguage(key)}
                    className="min-h-[52px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-500 text-slate-900 font-semibold text-sm flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545]"
                  >
                    <span className="w-6 h-6 rounded bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-[#0b2545] flex items-center justify-center">
                      {key}
                    </span>
                    <span>{lang.native}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Step 2: Department 3x3 Grid */}
            {call.phase === CALL_PHASES.DEPARTMENT && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-slate-800">
                    {t('vhDepartmentQuestion', langCode)}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {t('vhKeypadHint', langCode)}
                  </span>
                </div>
                <DepartmentGrid
                  langCode={langCode}
                  activeKey={call.activeKey}
                  onSelectDepartment={call.chooseDepartment}
                />
              </div>
            )}

            {/* Step 3: Confirm Department */}
            {call.phase === CALL_PHASES.CONFIRM && call.selectedDepartment && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm sm:text-base font-semibold text-slate-900">
                  {t('vhUnderstoodDepartment', langCode)}: {deptLabel}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => call.handleKeyPress('1')}
                    className="gov-btn-saffron min-h-[48px] px-5 py-2 text-sm font-bold cursor-pointer"
                  >
                    <span className="font-mono text-xs bg-white/20 px-1.5 py-0.5 rounded">1</span>
                    <span>{t('vhConfirmBtn', langCode)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => call.handleKeyPress('2')}
                    className="gov-btn-secondary min-h-[48px] px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">2</span>
                    <span>{t('vhChangeBtn', langCode)}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Speak or Type Problem */}
            {call.phase === CALL_PHASES.LISTENING && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                {call.voiceError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('vhMicFriendlyError', langCode)}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {call.orbState === 'listening' ? (
                    <button
                      type="button"
                      onClick={call.stopListeningAndReview}
                      className="gov-btn-saffron min-h-[48px] px-5 py-2 text-sm font-bold cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>{t('vhDoneSpeakingBtn', langCode)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => call.beginProblemListening()}
                      disabled={call.isMuted || !call.capabilities.sttSupported}
                      className="gov-btn-success min-h-[48px] px-5 py-2 text-sm font-semibold cursor-pointer"
                    >
                      <Mic className="w-4 h-4" aria-hidden="true" />
                      <span>{t('vhTryAgainBtn', langCode)}</span>
                    </button>
                  )}
                </div>

                {/* Always offer a typing option */}
                <form onSubmit={call.submitTypedProblem} className="space-y-2">
                  <label
                    htmlFor="helpline-problem-input"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t('vhTypeInsteadLabel', langCode)}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      id="helpline-problem-input"
                      rows={2}
                      value={call.manualInput}
                      onChange={(e) => call.setManualInput(e.target.value)}
                      placeholder={t('vhTypeInsteadPlaceholder', langCode)}
                      className="gov-input text-sm py-2 flex-1 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={call.manualInput.trim().length < 5}
                      className="gov-btn-primary min-h-[48px] px-5 py-2 text-sm font-semibold cursor-pointer self-stretch sm:self-end"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{t('vhContinueBtn', langCode)}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Step 5: Review & Confirm */}
            {call.phase === CALL_PHASES.REVIEW && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                {call.submitError && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>{call.submitError}</span>
                    <button
                      type="button"
                      onClick={call.submitComplaint}
                      className="gov-btn-primary min-h-[48px] px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      {t('vhRetrySubmit', langCode)}
                    </button>
                  </div>
                )}

                {/* Plain-words summary */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <p className="text-sm sm:text-base text-slate-900 leading-relaxed break-words">
                    <strong className="text-[#0b2545]">
                      {t('vhUnderstoodDepartment', langCode)}:
                    </strong>{' '}
                    {deptLabel}.{' '}
                    <strong className="text-[#0b2545]">
                      {t('vhUnderstoodProblem', langCode)}:
                    </strong>{' '}
                    {call.grievanceText}
                  </p>

                  {showMoreDetails && (
                    <div className="pt-3 mt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="review-problem-edit"
                          className="block font-semibold text-slate-700 mb-1"
                        >
                          {t('vhUnderstoodProblem', langCode)}
                        </label>
                        <textarea
                          id="review-problem-edit"
                          rows={2}
                          value={call.grievanceText}
                          onChange={(e) => call.setGrievanceText(e.target.value)}
                          className="gov-input text-xs py-2 bg-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="review-category"
                          className="block font-semibold text-slate-700 mb-1"
                        >
                          {t('vhCategoryLabel', langCode)}
                        </label>
                        <select
                          id="review-category"
                          value={call.selectedCategory}
                          onChange={(e) => call.setSelectedCategory(e.target.value)}
                          className="gov-select text-xs py-2"
                        >
                          {call.categoryOptions.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="review-urgency"
                          className="block font-semibold text-slate-700 mb-1"
                        >
                          {t('vhUrgencyLabel', langCode)}
                        </label>
                        <select
                          id="review-urgency"
                          value={call.selectedUrgency}
                          onChange={(e) => call.setSelectedUrgency(e.target.value)}
                          className="gov-select text-xs py-2"
                        >
                          {['Low', 'Medium', 'High', 'Critical'].map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="review-location"
                            className="font-semibold text-slate-700"
                          >
                            {t('vhLocationLabel', langCode)}
                          </label>
                          <button
                            type="button"
                            onClick={call.fetchGpsLocation}
                            disabled={call.locatingGps}
                            className="gov-btn-secondary min-h-[48px] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            {call.locatingGps ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {call.gpsSuccess
                                ? t('vhGpsAdded', langCode)
                                : t('vhDetectGps', langCode)}
                            </span>
                          </button>
                        </div>
                        <input
                          id="review-location"
                          type="text"
                          value={call.locationAddress}
                          onChange={(e) => call.setLocationAddress(e.target.value)}
                          placeholder={t('vhLocationPlaceholder', langCode)}
                          className="gov-input text-xs py-2 bg-white"
                        />
                        {call.gpsSuccess && call.latitude != null && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {Number(call.latitude).toFixed(4)},{' '}
                              {Number(call.longitude).toFixed(4)}
                            </span>
                          </p>
                        )}
                      </div>

                      {!call.isAuthenticated && (
                        <>
                          <div>
                            <label
                              htmlFor="review-guest-name"
                              className="block font-semibold text-slate-700 mb-1"
                            >
                              {t('vhYourNameLabel', langCode)}
                            </label>
                            <input
                              id="review-guest-name"
                              type="text"
                              value={call.guestName}
                              onChange={(e) => call.setGuestName(e.target.value)}
                              className="gov-input text-xs py-2"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="review-guest-phone"
                              className="block font-semibold text-slate-700 mb-1"
                            >
                              {t('vhMobileLabel', langCode)}
                            </label>
                            <input
                              id="review-guest-phone"
                              type="tel"
                              value={call.guestPhone}
                              onChange={(e) => call.setGuestPhone(e.target.value)}
                              className="gov-input text-xs py-2"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Review Actions: Edit and Confirm */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => call.enterListening()}
                      disabled={call.isSubmitting}
                      className="gov-btn-secondary min-h-[48px] px-4 py-2 text-sm font-semibold cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>{t('vhEditBtn', langCode)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMoreDetails((prev) => !prev)}
                      className="gov-btn-secondary min-h-[48px] px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      {showMoreDetails
                        ? t('vhHideDetailsBtn', langCode)
                        : t('vhEditDetailsBtn', langCode)}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={call.submitComplaint}
                    disabled={call.isSubmitting}
                    className="gov-btn-saffron min-h-[48px] px-6 py-2 text-sm font-bold cursor-pointer"
                  >
                    {call.isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{t('vhConfirmBtn', langCode)}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Step 6: Done / Complaint ID */}
            {isDone && call.submittedComplaint && (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-base sm:text-lg font-bold text-emerald-950">
                      {t('vhRegisteredHeading', langCode)}
                    </h2>
                    <p className="text-xs sm:text-sm text-emerald-900">
                      {call.submittedComplaint.department?.name || deptLabel}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
                      {t('vhComplaintIdLabel', langCode)}
                    </span>
                    <span className="text-2xl sm:text-3xl font-mono font-extrabold text-[#0b2545] tracking-tight break-all">
                      {call.submittedComplaint.complaintId}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={call.copyComplaintId}
                      className="gov-btn-secondary min-h-[48px] px-4 py-2 text-sm font-semibold cursor-pointer"
                    >
                      {call.copiedRefId ? (
                        <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {call.copiedRefId
                          ? t('vhCopiedId', langCode)
                          : t('vhCopyId', langCode)}
                      </span>
                    </button>

                    <Link
                      to={`/complaint/${call.submittedComplaint.complaintId}`}
                      className="gov-btn-primary min-h-[48px] px-5 py-2 text-sm font-semibold"
                    >
                      <Search className="w-4 h-4" aria-hidden="true" />
                      <span>{t('vhTrackComplaint', langCode)}</span>
                    </Link>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => call.startCall(call.selectedLanguage)}
                    className="gov-btn-saffron min-h-[48px] px-5 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <PhoneCall className="w-4 h-4" aria-hidden="true" />
                    <span>{t('vhNewCall', langCode)}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Optional Keypad Panel (shown only when needed / toggled) */}
            {showKeypad && isActiveCall && (
              <KeypadPanel
                phase={call.phase}
                activeKey={call.activeKey}
                langCode={langCode}
                onKeyPress={call.handleKeyPress}
              />
            )}

            {/* Bottom Call Bar: Mute, Replay, Timer + End Call */}
            {isActiveCall && (
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={call.toggleMute}
                    aria-pressed={call.isMuted}
                    className={`min-h-[48px] px-4 py-2 rounded-lg border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2545] ${
                      call.isMuted
                        ? 'bg-red-50 border-red-300 text-red-700'
                        : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    {call.isMuted ? (
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {call.isMuted
                        ? t('vhUnmute', langCode)
                        : t('vhMute', langCode)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={call.replayLast}
                    disabled={!call.lastPrompt?.text}
                    className="gov-btn-secondary min-h-[48px] px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>{t('vhReplay', langCode)}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 ml-auto">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-sm font-mono font-bold text-slate-800"
                    aria-label="Call timer"
                  >
                    <Clock className="w-4 h-4 text-slate-600" aria-hidden="true" />
                    <span>{formatCallDuration(call.durationSeconds)}</span>
                  </span>

                  <button
                    type="button"
                    onClick={call.endCall}
                    className="gov-btn-danger min-h-[48px] px-5 py-2 text-sm font-bold cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" aria-hidden="true" />
                    <span>{t('vhEndCall', langCode)}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Privacy Notice */}
      <p className="text-center text-xs text-slate-500">
        {t('vhPrivacyNotice', langCode)}
      </p>
    </div>
  );
}
