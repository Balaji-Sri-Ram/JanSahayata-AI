import React, { useEffect, useRef, useState } from 'react';
import { Camera, MapPin, CheckCircle2, Lock, Eye, ChevronDown } from 'lucide-react';
import ProofVerificationBadge from '../ProofVerificationBadge';
import { AuthenticatedImage, AuthenticatedMediaLink } from '../AuthenticatedMedia';

const QUICK_TEMPLATES = [
  'Field inspection team dispatched to site.',
  'Site verification completed; remedial work scheduled.',
  'Required materials / spare parts requisitioned.',
  'Work underway on site; monitoring completion.',
];

const TABS = [
  { id: 'update', label: 'Update' },
  { id: 'resolve', label: 'Resolve' },
  { id: 'internal', label: 'Internal note' },
];

export default function ActionPanel({
  complaint,
  activeTab,
  onTabChange,
  progressNote,
  onProgressNoteChange,
  progressMediaFiles,
  onProgressMediaChange,
  onSubmitProgress,
  addingProgress,
  hasUnsavedDraft,
  onClearDraft,
  resolutionText,
  onResolutionTextChange,
  resolutionFiles,
  onResolutionFilesChange,
  onSubmitResolve,
  resolving,
  geoStatus,
  geoMessage,
  onRetryGeo,
  proofLocation
}) {
  const [confirmResolveStep, setConfirmResolveStep] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const templateRef = useRef(null);

  useEffect(() => {
    if (!templateMenuOpen) return undefined;
    const onDown = (e) => {
      if (templateRef.current && !templateRef.current.contains(e.target)) setTemplateMenuOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setTemplateMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [templateMenuOpen]);

  const isReadOnly = ['Resolved', 'Closed'].includes(complaint.status);

  if (isReadOnly) {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Resolution Report ({complaint.status})
          </h2>
          {complaint.proofVerification?.checkedAt && (
            <ProofVerificationBadge proofVerification={complaint.proofVerification} size="sm" />
          )}
        </div>

        <p className="text-sm text-slate-800 leading-relaxed max-w-prose">
          {complaint.resolution?.notes || 'No resolution notes recorded.'}
        </p>

        {complaint.resolution?.media && complaint.resolution.media.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <span className="text-xs text-slate-600 block">Completion proof</span>
            <div className="grid grid-cols-3 gap-2">
              {complaint.resolution.media.map((img, idx) => (
                <AuthenticatedMediaLink
                  key={idx}
                  src={img}
                  className="h-16 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 block"
                >
                  <AuthenticatedImage
                    src={img}
                    alt="Completion proof"
                    className="w-full h-full object-cover"
                  />
                </AuthenticatedMediaLink>
              ))}
            </div>
          </div>
        )}

        {(complaint.verification?.isVerified || complaint.verification?.rating || complaint.citizenFeedback) && (
          <div className="pt-2 border-t border-slate-200 space-y-1">
            <span className="text-xs text-slate-600 block">Citizen verification</span>
            {complaint.verification?.rating && (
              <p className="text-xs font-mono font-semibold text-slate-900">
                Rating: {complaint.verification.rating}/5
              </p>
            )}
            {(complaint.verification?.feedback || complaint.citizenFeedback) && (
              <p className="text-sm text-slate-700">
                "{complaint.verification?.feedback || complaint.citizenFeedback}"
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onTabChange(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onTabChange(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    }
  };

  const handleNoteKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (progressNote.trim() && !addingProgress) {
        onSubmitProgress(e, activeTab === 'internal' ? 'internal' : 'public');
      }
    }
  };

  const isInternal = activeTab === 'internal';
  const noteDisabled = addingProgress || !progressNote.trim();
  const resolveDisabled = resolving || !resolutionText.trim();

  const readiness = [
    { label: 'Work completion details written (required)', ok: resolutionText.trim().length > 0 },
    { label: 'Completion photo attached (optional)', ok: resolutionFiles.length > 0 },
    { label: 'GPS location captured (optional)', ok: geoStatus === 'captured' && Boolean(proofLocation) }
  ];

  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
      <div
        role="tablist"
        aria-label="Officer case actions"
        className="grid grid-cols-3 border-b border-slate-200 bg-slate-50"
      >
        {TABS.map((t, idx) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              onClick={() => {
                setConfirmResolveStep(false);
                onTabChange(t.id);
              }}
              className={`min-h-[40px] px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 ${
                active
                  ? 'border-blue-700 text-blue-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="p-4">
        {activeTab === 'resolve' ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!confirmResolveStep) {
                if (!resolutionText.trim()) return;
                setConfirmResolveStep(true);
                return;
              }
              onSubmitResolve(e);
            }}
            className="space-y-3"
          >
            <div className="space-y-1.5 pb-2 border-b border-slate-200">
              <span className="text-xs font-medium text-slate-600 block">Readiness checklist</span>
              {readiness.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      item.ok ? 'text-emerald-600' : 'text-slate-300'
                    }`}
                  />
                  <span className={item.ok ? 'text-slate-900 font-medium' : 'text-slate-600'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="resolution-details" className="block text-xs font-medium text-slate-600 mb-1">
                Work completion details <span className="text-red-600">*</span>
              </label>
              <textarea
                id="resolution-details"
                rows={4}
                required
                value={resolutionText}
                onChange={(e) => {
                  setConfirmResolveStep(false);
                  onResolutionTextChange(e.target.value);
                }}
                placeholder="Describe completed remedial work..."
                className="gov-input text-sm leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="resolution-files" className="block text-xs font-medium text-slate-600 mb-1">
                Completion evidence photo(s)
              </label>
              <input
                id="resolution-files"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => onResolutionFilesChange(Array.from(e.target.files))}
                className="gov-input text-xs min-h-[36px]"
              />
            </div>

            <div className="flex items-start justify-between gap-2 pt-1 text-xs text-slate-600">
              <div className="flex items-start gap-1.5">
                <MapPin className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${geoStatus === 'captured' ? 'text-emerald-600' : 'text-slate-500'}`} />
                <span>{geoMessage || 'Checking GPS location...'}</span>
              </div>
              {(geoStatus === 'denied' || geoStatus === 'unavailable') && (
                <button
                  type="button"
                  onClick={onRetryGeo}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium shrink-0 cursor-pointer"
                >
                  Retry GPS
                </button>
              )}
            </div>

            {confirmResolveStep ? (
              <div className="pt-2 border-t border-slate-200 space-y-2">
                <p className="text-xs font-medium text-slate-800">
                  Confirm marking this grievance as Resolved? The citizen will be notified to verify.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmResolveStep(false)}
                    className="gov-btn-secondary text-xs min-h-[36px] px-3 rounded-lg cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={resolving}
                    className="gov-btn-success text-xs min-h-[36px] px-3 rounded-lg cursor-pointer"
                  >
                    {resolving ? 'Recording...' : 'Yes, Submit Resolution'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <button
                  type="submit"
                  disabled={resolveDisabled}
                  className="w-full gov-btn-success text-xs min-h-[38px] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  Mark Grievance as Resolved
                </button>
                {!resolutionText.trim() && (
                  <p className="text-xs text-slate-500">
                    Enter work completion details above to enable submission.
                  </p>
                )}
              </div>
            )}
          </form>
        ) : (
          <form
            onSubmit={(e) => onSubmitProgress(e, isInternal ? 'internal' : 'public')}
            className="space-y-3"
          >
            {/* Visibility Segmented Control */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600">Visibility</span>
              <div
                role="group"
                aria-label="Note visibility"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium"
              >
                <button
                  type="button"
                  aria-pressed={!isInternal}
                  onClick={() => onTabChange('update')}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-md transition-colors cursor-pointer ${
                    !isInternal ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Public update</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isInternal}
                  onClick={() => onTabChange('internal')}
                  className={`inline-flex items-center gap-1 px-2.5 min-h-[30px] rounded-md transition-colors cursor-pointer ${
                    isInternal ? 'bg-amber-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Internal only</span>
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="action-panel-note" className="text-xs font-medium text-slate-600">
                  {isInternal ? 'Internal officer note' : 'Field progress note'}
                </label>

                <div className="flex items-center gap-2">
                  {hasUnsavedDraft && (
                    <button
                      type="button"
                      onClick={onClearDraft}
                      className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      Clear draft
                    </button>
                  )}

                  <div className="relative" ref={templateRef}>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={templateMenuOpen}
                      onClick={() => setTemplateMenuOpen((o) => !o)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                    >
                      <span>Insert template</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>

                    {templateMenuOpen && (
                      <div
                        role="menu"
                        className="absolute right-0 mt-1 w-64 bg-white rounded-lg border border-slate-200 shadow-lg py-1 z-30 text-xs"
                      >
                        {QUICK_TEMPLATES.map((tpl) => (
                          <button
                            key={tpl}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              onProgressNoteChange(tpl);
                              setTemplateMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-slate-50 text-slate-800 cursor-pointer"
                          >
                            {tpl}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <textarea
                id="action-panel-note"
                rows={4}
                required
                value={progressNote}
                onChange={(e) => onProgressNoteChange(e.target.value)}
                onKeyDown={handleNoteKeyDown}
                placeholder={
                  isInternal
                    ? 'Internal remarks for department staff only (Ctrl/Cmd+Enter)...'
                    : 'Log field inspection or repair update (Ctrl/Cmd+Enter)...'
                }
                className="gov-input text-sm leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="gov-btn-secondary text-xs px-3 min-h-[36px] rounded-lg cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                <span>Attach photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => onProgressMediaChange(Array.from(e.target.files))}
                />
              </label>
              {progressMediaFiles.length > 0 && (
                <span className="text-xs font-mono text-slate-600">
                  {progressMediaFiles.length} file(s)
                </span>
              )}
            </div>

            <div className="space-y-1">
              <button
                type="submit"
                disabled={noteDisabled}
                className={`w-full text-xs min-h-[38px] rounded-lg cursor-pointer disabled:opacity-50 ${
                  isInternal ? 'gov-btn-primary bg-amber-700 hover:bg-amber-800' : 'gov-btn-primary'
                }`}
              >
                {addingProgress
                  ? 'Saving...'
                  : isInternal
                    ? 'Save internal note'
                    : 'Submit progress update'}
              </button>
              {!progressNote.trim() && (
                <p className="text-xs text-slate-500">
                  Write a note above to enable submission.
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
