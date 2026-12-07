import React, { useState } from 'react';
import { Phone, Mail, Copy, Check } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function ComplainantCard({ citizenDetails }) {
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

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Complainant</h2>
        <span className="text-sm font-medium text-slate-800 truncate">{name}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-100 text-xs">
        {phone ? (
          <div className="inline-flex items-center gap-1">
            <a
              href={`tel:${phone}`}
              className="inline-flex items-center gap-1 font-mono text-blue-700 hover:underline min-h-[36px] focus:outline-none focus:ring-2 focus:ring-blue-600 rounded"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{phone}</span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy(phone, 'Phone')}
              aria-label="Copy phone number"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {copiedField === 'Phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : (
          <span className="text-slate-500">No phone</span>
        )}

        {email ? (
          <div className="inline-flex items-center gap-1 min-w-0">
            <a
              href={`mailto:${email}`}
              className="inline-flex items-center gap-1 font-mono text-blue-700 hover:underline truncate max-w-[200px] min-h-[36px] focus:outline-none focus:ring-2 focus:ring-blue-600 rounded"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{email}</span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy(email, 'Email')}
              aria-label="Copy email address"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {copiedField === 'Email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : (
          <span className="text-slate-500">No email</span>
        )}
      </div>
    </div>
  );
}
