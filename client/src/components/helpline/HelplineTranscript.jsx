import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  Square,
  Send,
  CheckCircle2,
  Copy,
  Check,
  Search,
  AlertTriangle,
  Sparkles,
  Loader2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Navigation,
  MapPin,
  Star,
} from 'lucide-react';
import {
  CALL_STATES,
} from '../../services/helplineStateMachine';

export default function HelplineTranscript({
  callState,
  messages,
  lastAssistantPrompt,
  activityStatus,
  interimTranscript,
  manualInput,
  onManualInputChange,
  onManualSubmit,
  onStartListening,
  onStopListeningAndReview,
  isMuted,
  voiceError,
  selectedLanguage,
  selectedDepartment,
  grievanceText,
  onGrievanceTextChange,
  selectedCategory,
  onCategoryChange,
  categoryOptions,
  selectedUrgency,
  onUrgencyChange,
  locationAddress,
  onLocationAddressChange,
  locatingGps,
  gpsSuccess,
  latitude,
  longitude,
  onFetchGpsLocation,
  guestName,
  onGuestNameChange,
  guestPhone,
  onGuestPhoneChange,
  isAuthenticated,
  aiPreviewLoading,
  submittedComplaint,
  copiedRefId,
  onCopyRefId,
  callRating,
  onCallRatingChange,
  callFeedbackText,
  onCallFeedbackTextChange,
  callFeedbackSubmitted,
  onSubmitCallFeedback,
  onStartCall,
  onRetrySubmit,
}) {
  const historyScrollRef = useRef(null);
  const [showFullTranscript, setShowFullTranscript] = useState(true);

  const replyMessages = messages.filter(
    (msg) => msg.sender === 'assistant' || msg.sender === 'user'
  );

  useEffect(() => {
    const el = historyScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [replyMessages.length, interimTranscript, showFullTranscript]);

  const highlightedPrompt =
    lastAssistantPrompt?.text ||
    (callState === CALL_STATES.IDLE
      ? 'Click Start Call below the dial pad on the right controller to begin your voice-assisted grievance registration.'
      : 'Connecting you to JanSahayata AI Voice Assistance...');

  return (
    <div className="px-5 sm:px-8 py-5 space-y-5 bg-white">
      {/* LIVE TRANSCRIPT Highlight Section (Matching Reference Image Style on White) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
            LIVE TRANSCRIPT
          </span>

          {replyMessages.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFullTranscript((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              <span>{showFullTranscript ? 'Hide Replies' : `Conversation Replies (${replyMessages.length})`}</span>
              {showFullTranscript ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* Featured Current Spoken Prompt Quote */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90">
          <p className="text-sm sm:text-base text-slate-900 font-medium leading-relaxed">
            &ldquo;{highlightedPrompt}&rdquo;
          </p>
        </div>

        {/* Two-Way Replies Log (My Response + Bot Reply Only) */}
        {showFullTranscript && replyMessages.length > 0 && (
          <div
            ref={historyScrollRef}
            className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 space-y-2.5"
            aria-live="polite"
          >
            {replyMessages.map((msg) => {
              const isAssistant = msg.sender === 'assistant';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[85%] text-xs px-3.5 py-2 rounded-xl border ${
                      isAssistant
                        ? 'bg-slate-50 border-slate-200 text-slate-800 rounded-tl-xs'
                        : 'bg-emerald-50 border-emerald-200 text-slate-900 rounded-tr-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-0.5">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isAssistant ? 'text-[#0b2545]' : 'text-emerald-700'
                        }`}
                      >
                        {isAssistant ? 'AI Assistant' : 'My Response'}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{msg.time}</span>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                </div>
              );
            })}

            {callState === CALL_STATES.GRIEVANCE_INPUT && interimTranscript && (
              <div className="flex justify-end">
                <div className="max-w-[85%] text-xs px-3.5 py-2 rounded-xl rounded-tr-xs border border-emerald-300 bg-emerald-50 text-emerald-900 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping shrink-0" />
                  <span>{interimTranscript}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stage 0 (IDLE): Guided Info Box (No Start Call Now button — started from dial pad controller) */}
      {callState === CALL_STATES.IDLE && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
          <p className="text-xs font-bold text-slate-900">
            Guided Multilingual Grievance Filing
          </p>
          <p className="text-[11px] text-slate-600">
            Supports English, Hindi &amp; Telugu • Interactive 0–9 Keypad • Live Voice Recognition &amp; Text Fallback
          </p>
        </div>
      )}

      {/* Stage 5: Grievance Voice Capture + Manual Text Fallback */}
      {callState === CALL_STATES.GRIEVANCE_INPUT && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
          {voiceError && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{voiceError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            {activityStatus === 'listening' ? (
              <button
                type="button"
                onClick={onStopListeningAndReview}
                className="gov-btn-primary text-xs py-2 px-4 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Done Speaking &amp; Review</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartListening}
                disabled={isMuted}
                className="gov-btn-success text-xs py-2 px-4 cursor-pointer disabled:opacity-50"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{isMuted ? 'Unmute to Speak' : 'Start Voice Recording'}</span>
              </button>
            )}
          </div>

          <form onSubmit={onManualSubmit} className="space-y-2">
            <label htmlFor="helpline-manual-text" className="block text-[11px] font-semibold text-slate-700">
              Voice Transcript / Manual Text Input Fallback ({selectedLanguage?.name || 'English'})
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                id="helpline-manual-text"
                rows={2}
                value={manualInput}
                onChange={(e) => onManualInputChange(e.target.value)}
                placeholder="Speak into your microphone or type your grievance description here..."
                className="gov-input text-xs py-2 flex-1 bg-white"
              />
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="gov-btn-primary text-xs py-2 px-4 self-stretch sm:self-end cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Continue</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stage 6: Grievance Confirmation & Review */}
      {callState === CALL_STATES.GRIEVANCE_CONFIRMATION && (
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              <span>Review Collected Grievance Details</span>
            </h3>
            {aiPreviewLoading && (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-blue-700 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Analyzing...
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="gov-select text-xs py-2"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Urgency / Priority</label>
              <select
                value={selectedUrgency}
                onChange={(e) => onUrgencyChange(e.target.value)}
                className="gov-select text-xs py-2"
              >
                {['Low', 'Medium', 'High', 'Critical'].map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="helpline-location" className="block text-[11px] font-semibold text-slate-600">
                  Incident Location / Landmark
                </label>
                <button
                  type="button"
                  onClick={onFetchGpsLocation}
                  disabled={locatingGps}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {locatingGps ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Navigation className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {locatingGps
                      ? 'Detecting GPS...'
                      : gpsSuccess
                      ? 'GPS Coordinates Attached'
                      : 'Auto-Detect GPS Location'}
                  </span>
                </button>
              </div>
              <input
                id="helpline-location"
                type="text"
                value={locationAddress}
                onChange={(e) => onLocationAddressChange(e.target.value)}
                placeholder="Click Auto-Detect GPS Location or enter street / station / landmark..."
                className="gov-input text-xs py-2 bg-white"
              />
              {gpsSuccess && latitude != null && longitude != null && (
                <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    GPS Verified ({Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)})
                  </span>
                </div>
              )}
            </div>

            {!isAuthenticated && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => onGuestNameChange(e.target.value)}
                    placeholder="Citizen Name"
                    className="gov-input text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Mobile Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => onGuestPhoneChange(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="gov-input text-xs py-2"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Captured Grievance Statement ({selectedDepartment?.labels?.en})
              </label>
              <textarea
                rows={3}
                value={grievanceText}
                onChange={(e) => onGrievanceTextChange(e.target.value)}
                className="gov-input text-xs py-2"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-600 pt-1">
            Use the dial pad on the right (<strong className="font-mono text-slate-900">1</strong> Confirm &amp; Submit, <strong className="font-mono text-slate-900">2</strong> Record Again, <strong className="font-mono text-slate-900">3</strong> Change Department) to proceed.
          </p>
        </div>
      )}

      {/* Stage 8 (COMPLETED): Prominent Reference ID Banner */}
      {callState === CALL_STATES.COMPLETED && submittedComplaint && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-emerald-950">
                Grievance Successfully Registered
              </h3>
              <p className="text-xs text-emerald-800 mt-0.5">
                Dispatched to <strong>{submittedComplaint.department?.name || selectedDepartment?.labels?.en}</strong>
              </p>

              <div className="mt-3 p-3 rounded-lg bg-white border border-emerald-300 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Grievance Reference Number
                  </span>
                  <span className="text-lg sm:text-xl font-mono font-black text-[#0b2545]">
                    {submittedComplaint.complaintId}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onCopyRefId}
                    className="gov-btn-secondary text-xs py-1.5 px-3 cursor-pointer"
                  >
                    {copiedRefId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedRefId ? 'Copied' : 'Copy ID'}</span>
                  </button>
                  <Link
                    to={`/complaint/${submittedComplaint.complaintId}`}
                    className="gov-btn-primary text-xs py-1.5 px-3.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Track Complaint</span>
                  </Link>
                </div>
              </div>

              {/* Post-Call Experience Review */}
              <div className="mt-3 p-3.5 rounded-lg bg-white border border-emerald-200 space-y-2.5">
                {callFeedbackSubmitted ? (
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Thank you for your {callRating}/5 review! Your feedback helps improve JanSahayata Voice Assistance.
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        How was your AI Voice Helpline experience?
                      </span>
                      <div className="flex items-center gap-1" role="group" aria-label="Rate helpline call">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => onCallRatingChange(starVal)}
                            className="p-1 rounded hover:bg-amber-50 transition-colors cursor-pointer"
                            title={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                            aria-label={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= callRating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={callFeedbackText}
                        onChange={(e) => onCallFeedbackTextChange(e.target.value)}
                        placeholder="Share a quick review about the voice helpline (optional)..."
                        className="gov-input text-xs py-1.5 flex-1"
                      />
                      <button
                        type="button"
                        disabled={!callRating}
                        onClick={onSubmitCallFeedback}
                        className="gov-btn-success text-xs py-1.5 px-3.5 cursor-pointer disabled:opacity-50"
                      >
                        <span>Submit Review</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 9 (ERROR): Error Recovery */}
      {callState === CALL_STATES.ERROR && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-red-800 font-medium">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{voiceError || 'Could not complete request. You can retry submission or restart the call.'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRetrySubmit}
              className="gov-btn-primary text-xs py-1.5 px-3.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={onStartCall}
              className="gov-btn-secondary text-xs py-1.5 px-3.5 cursor-pointer"
            >
              <span>Restart Call</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
