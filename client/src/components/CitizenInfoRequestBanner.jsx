import React, { useState } from 'react';
import { MessageSquareWarning, Send, AlertCircle, Paperclip } from 'lucide-react';
import { citizenApi } from '../services/api';

export default function CitizenInfoRequestBanner({ complaint, onSuccess }) {
  const [responseText, setResponseText] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (complaint?.status !== 'Awaiting Citizen' || !complaint?.infoRequest?.message) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = responseText.trim();
    if (!trimmed) {
      setError('Please enter your reply before submitting.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const formData = new FormData();
      formData.append('response', trimmed);
      files.forEach((file) => formData.append('images', file));

      const res = await citizenApi.respondInfo(complaint.complaintId, formData);
      if (res.data?.success) {
        setResponseText('');
        setFiles([]);
        onSuccess(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit your reply. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 bg-amber-50 border border-amber-300 rounded-xl space-y-4 shadow-xs">
      <div className="flex items-start gap-3">
        <MessageSquareWarning className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-sm font-bold text-amber-950">
            Officer Requested Additional Information
          </h3>
          <p className="text-xs text-amber-900">
            Requested by <strong>{complaint.infoRequest.requestedBy || 'Department Officer'}</strong>
            {complaint.infoRequest.requestedAt && (
              <> on {new Date(complaint.infoRequest.requestedAt).toLocaleString('en-IN')}</>
            )}
          </p>
          <p className="text-xs bg-white p-3 rounded-lg border border-amber-200 text-slate-800 mt-2 font-medium">
            "{complaint.infoRequest.message}"
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-amber-200">
        {error && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="citizen-info-reply" className="block text-xs font-semibold text-amber-950 mb-1">
            Your Response
          </label>
          <textarea
            id="citizen-info-reply"
            rows={3}
            maxLength={1000}
            value={responseText}
            onChange={(e) => setResponseText(e.target.value)}
            placeholder="Provide the requested clarification or details..."
            className="gov-input text-xs w-full bg-white"
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-1.5 text-xs text-amber-900 cursor-pointer hover:underline">
            <Paperclip className="w-3.5 h-3.5" />
            <span>{files.length > 0 ? `${files.length} photo(s) attached` : 'Attach supporting photos (optional)'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
              disabled={submitting}
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-xs py-2 px-4 self-end sm:self-auto"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Submitting...' : 'Submit Reply'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
