import React, { useState } from 'react';
import { MessageSquarePlus, X, AlertCircle } from 'lucide-react';
import { staffApi } from '../services/api';

export default function RequestInfoModal({ isOpen, onClose, complaintId, onSuccess }) {
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError('Please enter what additional information is needed.');
      return;
    }
    if (trimmed.length > 500) {
      setError('Message must not exceed 500 characters.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const res = await staffApi.requestInfo(complaintId, { message: trimmed });
      if (res.data?.success) {
        setMessage('');
        onSuccess(res.data.data);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send information request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#0b2545] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold">Request Information from Citizen</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-slate-300 hover:text-white"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            This will move the grievance to <strong className="text-amber-800">Awaiting Citizen</strong>, pause the SLA timer, and notify the citizen by email.
          </p>

          {error && (
            <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="request-info-msg" className="text-xs font-semibold text-slate-700">
                Message to Citizen
              </label>
              <span className={`text-[11px] font-mono ${message.length > 500 ? 'text-red-600 font-bold' : 'text-slate-400'}`}>
                {message.length}/500
              </span>
            </div>
            <textarea
              id="request-info-msg"
              rows={4}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Please share a clearer photo of the landmark or confirm the exact platform/gate number."
              className="gov-input text-xs w-full"
              disabled={submitting}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="gov-btn-secondary text-xs py-1.5 px-3"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-xs py-1.5 px-4"
            >
              {submitting ? 'Sending...' : 'Send Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
