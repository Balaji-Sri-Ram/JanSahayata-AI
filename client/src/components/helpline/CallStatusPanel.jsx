import React from 'react';
import {
  Landmark,
  Clock,
  Globe,
  Building2,
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import { CALL_STATES, STEP_INSTRUCTIONS } from '../../services/helplineStateMachine';

const ACTIVITY_LABELS = {
  idle: {
    text: 'READY TO CONNECT',
    dot: 'bg-slate-400',
    textColor: 'text-slate-600',
  },
  connecting: {
    text: 'CONNECTING TO AI HELPLINE',
    dot: 'bg-amber-500 animate-ping',
    textColor: 'text-amber-700',
  },
  speaking: {
    text: 'AI ASSISTANT IS SPEAKING',
    dot: 'bg-emerald-500 animate-pulse',
    textColor: 'text-emerald-700',
  },
  listening: {
    text: 'LISTENING FOR YOUR VOICE',
    dot: 'bg-emerald-600 animate-ping',
    textColor: 'text-emerald-700',
  },
  processing: {
    text: 'PROCESSING GRIEVANCE',
    dot: 'bg-blue-600 animate-pulse',
    textColor: 'text-blue-700',
  },
  completed: {
    text: 'GRIEVANCE REGISTERED',
    dot: 'bg-emerald-600',
    textColor: 'text-emerald-700',
  },
  error: {
    text: 'ATTENTION REQUIRED',
    dot: 'bg-red-500',
    textColor: 'text-red-600',
  },
};

export function formatCallDuration(totalSeconds = 0) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CallTopBar({
  callState,
  durationSeconds,
  selectedLanguage,
  selectedDepartment,
  capabilities,
}) {
  const deptLabel = selectedDepartment
    ? selectedDepartment.labels?.[selectedLanguage?.code || 'en'] || selectedDepartment.labels?.en
    : 'None';

  return (
    <div className="px-5 sm:px-8 py-4 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
      {/* Brand Identity */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
          <Landmark className="w-4 h-4" />
        </div>
        <div>
          <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
            JanSahayata
          </span>
          <span className="hidden sm:inline text-xs text-slate-400 ml-2">
            • 24×7 Citizen Grievance Support
          </span>
        </div>
      </div>

      {/* Session Context Pills + AI HELPLINE Badge */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedLanguage && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700">
            <Globe className="w-3 h-3 text-emerald-600" />
            <span>{selectedLanguage.name}</span>
          </span>
        )}

        {selectedDepartment && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700">
            <Building2 className="w-3 h-3 text-[#0b2545]" />
            <span>{deptLabel}</span>
          </span>
        )}

        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-mono font-semibold text-slate-700"
          title="Call Duration"
        >
          <Clock className="w-3 h-3 text-slate-500" />
          <span>{formatCallDuration(durationSeconds)}</span>
        </span>

        <span
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[10px] font-medium text-slate-600"
          title="Browser Web Speech capability"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${capabilities.ttsSupported ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          <span>{capabilities.ttsSupported ? 'Voice Ready' : 'Text Mode'}</span>
        </span>

        <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
          {callState === CALL_STATES.IDLE ? 'AI HELPLINE' : 'LIVE • AI HELPLINE'}
        </span>
      </div>
    </div>
  );
}

export function AssistantHero({ callState, activityStatus }) {
  const isAnimatingWaves = activityStatus === 'speaking' || activityStatus === 'listening';
  const meta =
    callState === CALL_STATES.IDLE
      ? ACTIVITY_LABELS.idle
      : ACTIVITY_LABELS[activityStatus] || ACTIVITY_LABELS.idle;

  return (
    <div className="px-5 sm:px-8 pt-7 pb-5 text-center space-y-3 border-b border-slate-100 bg-white">
      {/* Centered Circular Waveform Avatar (Matching Reference Image on Light Surface) */}
      <div className="flex justify-center">
        <div
          className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center transition-all border ${
            activityStatus === 'speaking' || activityStatus === 'listening'
              ? 'bg-emerald-50 border-emerald-300 shadow-sm ring-4 ring-emerald-500/10'
              : activityStatus === 'error'
              ? 'bg-red-50 border-red-200'
              : 'bg-slate-100 border-slate-200'
          }`}
          aria-hidden="true"
        >
          <div className="flex items-center justify-center gap-1 h-7">
            <span
              className={`w-1 rounded-full transition-all ${
                activityStatus === 'error' ? 'bg-red-500 h-3' : 'bg-emerald-700'
              } ${isAnimatingWaves ? 'animate-wave-1' : 'h-2.5'}`}
            />
            <span
              className={`w-1 rounded-full transition-all ${
                activityStatus === 'error' ? 'bg-red-500 h-5' : 'bg-emerald-700'
              } ${isAnimatingWaves ? 'animate-wave-2' : 'h-5'}`}
            />
            <span
              className={`w-1 rounded-full transition-all ${
                activityStatus === 'error' ? 'bg-red-500 h-4' : 'bg-emerald-700'
              } ${isAnimatingWaves ? 'animate-wave-3' : 'h-3.5'}`}
            />
            <span
              className={`w-1 rounded-full transition-all ${
                activityStatus === 'error' ? 'bg-red-500 h-5' : 'bg-emerald-700'
              } ${isAnimatingWaves ? 'animate-wave-4' : 'h-6'}`}
            />
            <span
              className={`w-1 rounded-full transition-all ${
                activityStatus === 'error' ? 'bg-red-500 h-2.5' : 'bg-emerald-700'
              } ${isAnimatingWaves ? 'animate-wave-5' : 'h-3'}`}
            />
          </div>
        </div>
      </div>

      {/* Assistant Identity & Live Status */}
      <div className="space-y-1">
        <p className="text-sm sm:text-base font-bold text-slate-900">
          JanSahayata Voice Assistant
        </p>
        <div className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase ${meta.textColor}`}>
          <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
          <span>{meta.text}</span>
        </div>
      </div>

      {/* Greeting Headline & Stage Instruction */}
      <div className="space-y-1 max-w-xl mx-auto pt-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Namaste! Welcome to JanSahayata.
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {callState === CALL_STATES.IDLE
            ? 'I can help you register your grievance with the appropriate government department.'
            : STEP_INSTRUCTIONS[callState]}
        </p>
      </div>
    </div>
  );
}

export function BottomCallControls({
  callState,
  isMuted,
  speakerOn,
  hasLastMessage,
  onStartCall,
  onEndCall,
  onToggleMute,
  onToggleSpeaker,
  onReplayLast,
}) {
  const isCallActive = ![CALL_STATES.IDLE, CALL_STATES.COMPLETED].includes(callState);

  return (
    <div className="pt-3 mt-1 border-t border-slate-100 grid grid-cols-4 items-center gap-1.5 sm:gap-2">
      {/* Mute / Unmute */}
      <button
        type="button"
        onClick={onToggleMute}
        disabled={!isCallActive}
        aria-pressed={isMuted}
        className="flex flex-col items-center gap-1 group cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none"
        title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
      >
        <span
          className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
            isMuted
              ? 'bg-red-50 border-red-300 text-red-600'
              : 'bg-white border-slate-200 text-slate-700 group-hover:border-slate-300 group-hover:bg-slate-100'
          }`}
        >
          {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </span>
        <span className={`text-[10px] sm:text-[11px] font-semibold ${isMuted ? 'text-red-600' : 'text-slate-600'}`}>
          {isMuted ? 'Unmute' : 'Mute'}
        </span>
      </button>

      {/* Primary Center Circular Button: Start Call (when Idle/Completed) or Speaker Toggle (during Live Call) */}
      {!isCallActive ? (
        <button
          type="button"
          onClick={onStartCall}
          className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
          title="Start AI Voice Helpline Call"
        >
          <span className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md ring-4 ring-emerald-500/20 flex items-center justify-center transition-all group-active:scale-95">
            <PhoneCall className="w-5 h-5" />
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 whitespace-nowrap">
            {callState === CALL_STATES.COMPLETED ? 'New Call' : 'Start Call'}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onToggleSpeaker}
          aria-pressed={speakerOn}
          className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
          title={speakerOn ? 'Turn Speaker Off' : 'Turn Speaker On'}
        >
          <span
            className={`w-12 h-12 rounded-full shadow-md flex items-center justify-center transition-all group-active:scale-95 ${
              speakerOn
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-4 ring-emerald-500/20'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
            }`}
          >
            {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </span>
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 whitespace-nowrap">
            {speakerOn ? 'Speaker' : 'Muted Spk'}
          </span>
        </button>
      )}

      {/* Replay Last Message */}
      <button
        type="button"
        onClick={onReplayLast}
        disabled={!hasLastMessage || !isCallActive}
        className="flex flex-col items-center gap-1 group cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none"
        title="Replay Last Message (or press 0)"
      >
        <span className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-700 group-hover:border-slate-300 group-hover:bg-slate-100 flex items-center justify-center transition-colors">
          <RotateCcw className="w-4 h-4" />
        </span>
        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600">Replay</span>
      </button>

      {/* End Call */}
      <button
        type="button"
        onClick={onEndCall}
        disabled={!isCallActive}
        className="flex flex-col items-center gap-1 group cursor-pointer disabled:opacity-40 disabled:pointer-events-none focus:outline-none"
        title="End Call"
      >
        <span className="w-10 h-10 rounded-full bg-red-50 border border-red-200 text-red-600 group-hover:bg-red-100 flex items-center justify-center transition-colors">
          <PhoneOff className="w-4 h-4" />
        </span>
        <span className="text-[10px] sm:text-[11px] font-semibold text-red-600 whitespace-nowrap">End call</span>
      </button>
    </div>
  );
}

export default CallTopBar;
