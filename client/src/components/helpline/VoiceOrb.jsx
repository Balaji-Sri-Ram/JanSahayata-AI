import React, { useEffect, useState } from 'react';
import { Loader2, Mic, Volume2, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const BAR_FACTORS = [0.45, 0.85, 1.0, 0.78, 0.5];

export default function VoiceOrb({ orbState = 'waiting', audioLevel = 0, langCode = 'en' }) {
  const { t } = useLanguage();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const clampedLevel = Math.min(1, Math.max(0, audioLevel));
  const isLiveAudio = orbState === 'listening' || orbState === 'speaking';

  const statusMeta = {
    waiting: {
      label: t('vhOrbWaiting', langCode),
      ring: 'bg-slate-100 border-slate-300 text-slate-700',
      dot: 'bg-slate-400',
      textColor: 'text-slate-600',
      barColor: 'bg-slate-500',
    },
    listening: {
      label: t('vhOrbListening', langCode),
      ring: 'bg-emerald-50 border-emerald-400 text-emerald-800',
      dot: 'bg-emerald-600',
      textColor: 'text-emerald-700',
      barColor: 'bg-emerald-600',
    },
    thinking: {
      label: t('vhOrbThinking', langCode),
      ring: 'bg-amber-50 border-amber-300 text-amber-800',
      dot: 'bg-amber-500',
      textColor: 'text-amber-700',
      barColor: 'bg-amber-600',
    },
    speaking: {
      label: t('vhOrbSpeaking', langCode),
      ring: 'bg-emerald-50 border-emerald-400 text-emerald-800',
      dot: 'bg-emerald-600',
      textColor: 'text-emerald-700',
      barColor: 'bg-emerald-700',
    },
  }[orbState] || {
    label: t('vhOrbWaiting', langCode),
    ring: 'bg-slate-100 border-slate-300 text-slate-700',
    dot: 'bg-slate-400',
    textColor: 'text-slate-600',
    barColor: 'bg-slate-500',
  };

  const orbScale =
    isLiveAudio && !prefersReducedMotion
      ? 1 + clampedLevel * 0.08
      : 1;

  return (
    <div className="flex items-center gap-3.5">
      <div
        className={`w-14 h-14 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform duration-100 ${statusMeta.ring}`}
        style={{ transform: `scale(${orbScale.toFixed(3)})` }}
        aria-hidden="true"
      >
        {orbState === 'thinking' ? (
          <Loader2
            className={`w-5 h-5 text-amber-700 ${
              prefersReducedMotion ? '' : 'animate-spin'
            }`}
          />
        ) : isLiveAudio ? (
          <div className="flex items-center justify-center gap-1 h-6">
            {BAR_FACTORS.map((factor, idx) => {
              const barHeightPx = prefersReducedMotion
                ? Math.round(8 + factor * 8)
                : Math.round(6 + clampedLevel * factor * 18);
              return (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-75 ${statusMeta.barColor}`}
                  style={{ height: `${barHeightPx}px` }}
                />
              );
            })}
          </div>
        ) : orbState === 'waiting' ? (
          <Phone className="w-5 h-5 text-slate-600" />
        ) : (
          <Mic className="w-5 h-5 text-emerald-700" />
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`}
            aria-hidden="true"
          />
          <span
            className={`text-xs font-bold uppercase tracking-wider ${statusMeta.textColor}`}
          >
            {statusMeta.label}
          </span>
          {orbState === 'speaking' && (
            <Volume2 className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          )}
          {orbState === 'listening' && (
            <Mic className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          )}
        </div>
        <p className="text-xs text-slate-500 mt-0.5">{t('vhTitle', langCode)}</p>
      </div>
    </div>
  );
}
