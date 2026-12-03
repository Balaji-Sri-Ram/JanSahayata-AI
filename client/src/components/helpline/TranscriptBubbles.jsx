import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export default function TranscriptBubbles({
  messages = [],
  interimTranscript = '',
  langCode = 'en',
}) {
  const { t } = useLanguage();
  const scrollContainerRef = useRef(null);

  const chatMessages = messages.filter(
    (msg) => msg.sender === 'assistant' || msg.sender === 'user'
  );

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [chatMessages.length, interimTranscript]);

  if (chatMessages.length === 0 && !interimTranscript) {
    return null;
  }

  return (
    <div
      ref={scrollContainerRef}
      aria-live="polite"
      aria-label={t('vhTranscriptTitle', langCode)}
      className="max-h-48 sm:max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
    >
      {chatMessages.map((msg, idx) => {
        const isAssistant = msg.sender === 'assistant';
        const isLatest = idx === chatMessages.length - 1 && !interimTranscript;

        return (
          <div
            key={msg.id}
            className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[88%] rounded-xl border px-3.5 py-2.5 break-words ${
                isAssistant
                  ? 'bg-white border-slate-200 text-slate-900'
                  : 'bg-emerald-50 border-emerald-200 text-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-3 mb-0.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    isAssistant ? 'text-[#0b2545]' : 'text-emerald-700'
                  }`}
                >
                  {isAssistant
                    ? t('vhAssistantName', langCode)
                    : t('vhCitizenName', langCode)}
                </span>
                <span className="text-[10px] text-slate-400 shrink-0">
                  {msg.time}
                </span>
              </div>
              <p
                className={`leading-relaxed break-words ${
                  isLatest
                    ? 'text-sm sm:text-base font-medium text-slate-900'
                    : 'text-xs text-slate-700'
                }`}
              >
                {msg.text}
              </p>
            </div>
          </div>
        );
      })}

      {interimTranscript && (
        <div className="flex justify-end">
          <div className="max-w-[88%] rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 break-words">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                {t('vhCitizenName', langCode)}
              </span>
            </div>
            <p className="text-sm sm:text-base font-medium text-emerald-950 leading-relaxed break-words">
              {interimTranscript}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
