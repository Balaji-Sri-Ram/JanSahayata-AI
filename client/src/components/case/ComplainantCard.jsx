import React, { useEffect, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function splitPhoneGroups(phone = '') {
  const raw = String(phone).trim();
  if (!raw) return [];
  if (/\s+/.test(raw)) return raw.split(/\s+/);
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+91') && digits.length === 13) {
    return ['+91', digits.slice(3, 8), digits.slice(8)];
  }
  if (digits.length === 10) {
    return [digits.slice(0, 5), digits.slice(5)];
  }
  return [raw];
}

export default function ComplainantCard({ citizenDetails, embedded = false }) {
  const toast = useToast();
  const [copyState, setCopyState] = useState({ field: null, status: null }); // status: 'copied' | 'error'
  const [liveMessage, setLiveMessage] = useState('');
  const resetTimerRef = useRef(null);

  const name = citizenDetails?.name?.trim() || 'Citizen';
  const phone = citizenDetails?.phone?.trim() || '';
  const email = citizenDetails?.email?.trim() || '';

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleCopy = async (value, fieldKey, label) => {
    if (!value) return;
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(value);
      setCopyState({ field: fieldKey, status: 'copied' });
      setLiveMessage(`${label} copied`);
      toast.success(`${label} copied`, { title: 'Copied' });
      resetTimerRef.current = setTimeout(() => {
        setCopyState({ field: null, status: null });
      }, 1500);
    } catch {
      setCopyState({ field: fieldKey, status: 'error' });
      setLiveMessage(`Couldn't copy ${label.toLowerCase()}`);
      resetTimerRef.current = setTimeout(() => {
        setCopyState({ field: null, status: null });
      }, 1800);
    }
  };

  const wrapperClass = embedded
    ? 'cc-card-root space-y-3'
    : 'cc-card-root bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-3';

  const phoneGroups = splitPhoneGroups(phone);

  const renderCopyButton = (fieldKey, value, label, ariaLabel) => {
    const isCopied = copyState.field === fieldKey && copyState.status === 'copied';
    const isError = copyState.field === fieldKey && copyState.status === 'error';

    return (
      <div className="relative inline-flex items-center">
        <button
          type="button"
          onClick={() => handleCopy(value, fieldKey, label)}
          aria-label={ariaLabel}
          title={isCopied ? 'Copied' : isError ? "Couldn't copy" : ariaLabel}
          className={`cc-action-btn h-9 min-h-[36px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 ${
            isCopied
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
              : isError
                ? 'cc-shake border-red-300 bg-red-50 text-red-800'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          {isCopied ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="w-3.5 h-3.5 text-emerald-700 shrink-0"
            >
              <path
                d="M3.2 8.4L6.4 11.6L12.8 4.8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="cc-check-draw"
              />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="w-3.5 h-3.5 shrink-0"
            >
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M10.5 5.5V3.8C10.5 3.08 9.92 2.5 9.2 2.5H3.8C3.08 2.5 2.5 3.08 2.5 3.8V9.2C2.5 9.92 3.08 10.5 3.8 10.5H5.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          )}
          {(isCopied || isError) && (
            <span className="cc-feedback-fade whitespace-nowrap">
              {isCopied ? 'Copied' : "Couldn't copy"}
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div className={wrapperClass}>
      <style>{`
        @keyframes ccRingDraw {
          from { stroke-dashoffset: 126; opacity: 0.4; }
          to { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes ccIdlePulse {
          0%, 100% { transform: scale(1); opacity: 0.45; }
          50% { transform: scale(1.07); opacity: 0.85; }
        }
        @keyframes ccEnterUp {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ccPhoneWiggle {
          0% { transform: rotate(0deg); }
          20% { transform: rotate(-14deg); }
          45% { transform: rotate(12deg); }
          70% { transform: rotate(-8deg); }
          100% { transform: rotate(0deg); }
        }
        @keyframes ccCheckDraw {
          from { stroke-dashoffset: 20; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes ccFadeUp {
          from { opacity: 0; transform: translateY(2px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes ccShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-3px); }
          55% { transform: translateX(3px); }
          80% { transform: translateX(-2px); }
        }

        .cc-ring-svg {
          stroke-dasharray: 126;
          stroke-dashoffset: 0;
          animation: ccRingDraw 600ms ease-out both;
        }
        .cc-ring-pulse {
          animation: ccIdlePulse 1.6s ease-out 0.6s 2;
        }
        .cc-stagger-0 { animation: ccEnterUp 240ms ease-out 0ms both; }
        .cc-stagger-1 { animation: ccEnterUp 240ms ease-out 60ms both; }
        .cc-stagger-2 { animation: ccEnterUp 240ms ease-out 120ms both; }

        .cc-action-btn {
          transition: transform 160ms ease-out, opacity 160ms ease-out;
        }
        .cc-action-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 6px -1px rgba(15, 23, 42, 0.08);
        }
        .cc-action-btn:active {
          transform: scale(0.97);
        }

        .cc-call-btn:hover .cc-phone-icon {
          animation: ccPhoneWiggle 360ms ease-out;
        }
        .cc-mail-flap {
          transform-origin: 8px 4.5px;
          transition: transform 220ms ease-out;
        }
        .cc-mail-btn:hover .cc-mail-flap {
          transform: scaleY(-0.65) translateY(-1px);
        }

        .cc-check-draw {
          stroke-dasharray: 20;
          stroke-dashoffset: 0;
          animation: ccCheckDraw 240ms ease-out both;
        }
        .cc-feedback-fade {
          animation: ccFadeUp 180ms ease-out both;
        }
        .cc-shake {
          animation: ccShake 260ms ease-out both;
        }

        .cc-phone-group {
          transition: opacity 160ms ease-out;
        }
        .cc-phone-trigger:hover .cc-phone-group,
        .cc-phone-trigger:focus-visible .cc-phone-group {
          background-color: rgba(15, 76, 129, 0.08);
          border-radius: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .cc-ring-svg,
          .cc-ring-pulse,
          .cc-stagger-0,
          .cc-stagger-1,
          .cc-stagger-2,
          .cc-check-draw,
          .cc-feedback-fade,
          .cc-shake,
          .cc-call-btn:hover .cc-phone-icon {
            animation: none !important;
            stroke-dashoffset: 0 !important;
          }
          .cc-action-btn,
          .cc-mail-flap,
          .cc-phone-group {
            transition: none !important;
          }
          .cc-action-btn:hover,
          .cc-action-btn:active,
          .cc-mail-btn:hover .cc-mail-flap {
            transform: none !important;
          }
        }
      `}</style>

      <span className="sr-only" aria-live="polite">
        {liveMessage}
      </span>

      {/* Top: Avatar + Name + Complainant label */}
      <div className="cc-stagger-0 flex items-center gap-3">
        <div className="relative w-11 h-11 shrink-0 inline-flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 44 44"
            className="absolute inset-0 w-11 h-11 -rotate-90 pointer-events-none cc-ring-pulse"
          >
            <circle
              cx="22"
              cy="22"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-gov-300 cc-ring-svg"
            />
          </svg>
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-full bg-gov-50 text-gov-900 font-semibold text-xs inline-flex items-center justify-center"
          >
            {getInitials(name)}
          </span>
        </div>

        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-navy-900 truncate">{name}</div>
          <div className="text-[12.5px] text-slate-600">Complainant</div>
        </div>
      </div>

      {/* Contact rows separated by hairline divider */}
      <div className="divide-y divide-slate-200/80 border-t border-slate-200/80">
        {/* Phone Row */}
        <div className="cc-stagger-1 min-h-[52px] py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="w-4 h-4 text-slate-500 shrink-0 mt-0.5"
            >
              <path
                d="M3.2 2.5H5.4L6.4 5.2L4.9 6.2C5.6 7.7 6.8 8.9 8.3 9.6L9.3 8.1L12 9.1V11.3C12 12 11.4 12.6 10.7 12.6C6.4 12.3 3.2 9.1 2.9 4.8C2.9 4.1 3.5 2.5 3.2 2.5Z"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="min-w-0">
              <div className="text-[12px] text-slate-500 leading-tight">Phone</div>
              {phone ? (
                <a
                  href={`tel:${phone}`}
                  className="cc-phone-trigger inline-flex items-center gap-1 font-mono text-[13px] font-medium text-navy-900 hover:text-gov-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 rounded mt-0.5"
                >
                  {phoneGroups.map((grp, idx) => (
                    <span key={idx} className="cc-phone-group px-0.5 -mx-0.5">
                      {grp}
                    </span>
                  ))}
                </a>
              ) : (
                <span className="text-[13px] text-slate-500 mt-0.5 block">Not provided</span>
              )}
            </div>
          </div>

          {phone && (
            <div className="inline-flex items-center gap-1.5 shrink-0">
              <a
                href={`tel:${phone}`}
                aria-label={`Call ${name}`}
                className="cc-action-btn cc-call-btn h-9 min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-gov-200 bg-gov-50/70 hover:bg-gov-100/80 text-xs font-semibold text-gov-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="w-3.5 h-3.5 cc-phone-icon shrink-0"
                >
                  <path
                    d="M3.2 2.5H5.4L6.4 5.2L4.9 6.2C5.6 7.7 6.8 8.9 8.3 9.6L9.3 8.1L12 9.1V11.3C12 12 11.4 12.6 10.7 12.6C6.4 12.3 3.2 9.1 2.9 4.8C2.9 4.1 3.5 2.5 3.2 2.5Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Call</span>
              </a>
              {renderCopyButton('phone', phone, 'Phone', 'Copy phone number')}
            </div>
          )}
        </div>

        {/* Email Row */}
        <div className="cc-stagger-2 min-h-[52px] py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="w-4 h-4 text-slate-500 shrink-0 mt-0.5"
            >
              <rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.35" />
              <path d="M2.5 4.5L8 8.5L13.5 4.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="min-w-0">
              <div className="text-[12px] text-slate-500 leading-tight">Email</div>
              {email ? (
                <a
                  href={`mailto:${email}`}
                  className="font-mono text-[13px] font-medium text-navy-900 hover:text-gov-800 hover:underline truncate block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 rounded mt-0.5"
                >
                  {email}
                </a>
              ) : (
                <span className="text-[13px] text-slate-500 mt-0.5 block">Not provided</span>
              )}
            </div>
          </div>

          {email && (
            <div className="inline-flex items-center gap-1.5 shrink-0">
              <a
                href={`mailto:${email}`}
                aria-label={`Email ${name}`}
                className="cc-action-btn cc-mail-btn h-9 min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="w-3.5 h-3.5 text-gov-700 shrink-0"
                >
                  <rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                  <path
                    d="M2.5 4.5L8 8.5L13.5 4.5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="cc-mail-flap"
                  />
                </svg>
                <span>Mail</span>
              </a>
              {renderCopyButton('email', email, 'Email', 'Copy email address')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
