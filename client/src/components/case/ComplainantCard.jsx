import React, { useState } from 'react';
import { Phone, Mail, Copy, Check } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ComplainantCard({ citizenDetails, embedded = false }) {
  const toast = useToast();
  const [copiedField, setCopiedField] = useState(null);

  const name = citizenDetails?.name || 'Citizen';
  const phone = citizenDetails?.phone || '';
  const email = citizenDetails?.email || '';

  const handleCopy = async (value, label) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} copied`, { title: 'Copied' });
      setTimeout(() => setCopiedField(null), 1800);
    } catch {}
  };

  const wrapperClass = embedded
    ? 'space-y-3.5'
    : 'bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-3.5';

  return (
    <div className={wrapperClass}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="w-10 h-10 rounded-full bg-gov-100 text-gov-900 font-semibold text-sm inline-flex items-center justify-center shrink-0 border border-gov-200/70"
        >
          {getInitials(name)}
        </span>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-navy-900 truncate">{name}</div>
          <span className="inline-flex items-center text-xs text-slate-500">
            Complainant
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 flex items-center justify-between gap-2">
          {phone ? (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Phone</div>
                <a
                  href={`tel:${phone}`}
                  className="font-mono text-sm font-medium text-navy-900 hover:text-gov-700 hover:underline truncate block"
                >
                  {phone}
                </a>
              </div>
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <a
                  href={`tel:${phone}`}
                  aria-label="Call complainant"
                  title="Call"
                  className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-gov-200 bg-white hover:bg-gov-50 text-xs font-semibold text-gov-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(phone, 'Phone')}
                  aria-label="Copy phone number"
                  title="Copy phone"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  {copiedField === 'Phone' ? <Check className="w-3.5 h-3.5 text-tiranga-green" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-500 py-1">No phone provided</span>
          )}
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 flex items-center justify-between gap-2">
          {email ? (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Email</div>
                <a
                  href={`mailto:${email}`}
                  className="font-mono text-sm font-medium text-navy-900 hover:text-gov-700 hover:underline truncate block"
                >
                  {email}
                </a>
              </div>
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <a
                  href={`mailto:${email}`}
                  aria-label="Email complainant"
                  title="Email"
                  className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-gov-50 text-xs font-semibold text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  <Mail className="w-3.5 h-3.5 text-gov-700" />
                  <span>Mail</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(email, 'Email')}
                  aria-label="Copy email address"
                  title="Copy email"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  {copiedField === 'Email' ? <Check className="w-3.5 h-3.5 text-tiranga-green" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-500 py-1">No email provided</span>
          )}
        </div>
      </div>
    </div>
  );
}
