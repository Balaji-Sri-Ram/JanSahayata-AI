import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Paperclip,
  MessageSquarePlus,
  CheckCircle2,
  Lock,
  X,
  ChevronDown,
  Check,
  RotateCcw,
  Clock,
  Copy,
  Trash2,
  Sparkles,
  BookmarkPlus
} from 'lucide-react';
import { staffApi } from '../../services/api';
import ProofVerificationBadge from '../ProofVerificationBadge';
import { AuthenticatedImage, AuthenticatedMediaLink } from '../AuthenticatedMedia';

const SNIPPETS = [
  'Field inspection team dispatched to site.',
  'Site verification completed; remedial work scheduled.',
  'Required materials / spare parts requisitioned.',
  'Work underway on site; monitoring completion.',
];

const QUICK_CHIPS_PUBLIC = [
  { label: 'Team sent', text: 'Field inspection team sent to site.' },
  { label: 'Inspected', text: 'Site verification completed; remedial work scheduled.' },
  { label: 'In progress', text: 'Work is currently underway on site.' },
];

const QUICK_CHIPS_PERSONAL = [
  { label: 'Follow-up', text: 'Follow-up needed: ' },
  { label: 'Verified', text: 'Verified on site during field visit. ' },
  { label: 'Parts pending', text: 'Pending spare parts / contractor availability. ' },
];

const TABS = [
  { id: 'update', label: 'Reply to citizen', Icon: MessageSquarePlus },
  { id: 'resolve', label: 'Close the case', Icon: CheckCircle2 },
  { id: 'internal', label: 'Personal note', Icon: Lock },
];

function computeHaversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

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
  proofLocation,
  onRetryGeo,
  draftSavedAt = null,
  isSheet = false,
  onReopenDisputed,
  onGenerateAiDraft,
  generatingDraft = false
}) {
  const [confirmResolveStep, setConfirmResolveStep] = useState(false);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const [snippetIdx, setSnippetIdx] = useState(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [savingTemplate, setSavingTemplate] = useState(false);

  useEffect(() => {
    staffApi.getTemplates()
      .then((res) => {
        if (res.data?.success) setSavedTemplates(res.data.data || []);
      })
      .catch(() => {});
  }, [complaint?.department?.id]);

  const handleSaveAsTemplate = async () => {
    const body = progressNote.trim();
    if (body.length < 10) return;
    const title = body.slice(0, 42) + (body.length > 42 ? '...' : '');
    try {
      setSavingTemplate(true);
      const res = await staffApi.createTemplate({
        title,
        body,
        tabType: activeTab
      });
      if (res.data?.success && res.data?.data) {
        setSavedTemplates((prev) => [res.data.data, ...prev]);
      }
    } catch {
      // silent
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (templateId, e) => {
    e.stopPropagation();
    try {
      await staffApi.deleteTemplate(templateId);
      setSavedTemplates((prev) => prev.filter((t) => t._id !== templateId));
    } catch {
      // silent
    }
  };

  const noteRef = useRef(null);
  const snippetsMenuRef = useRef(null);

  const isReadOnly = ['Resolved', 'Closed'].includes(complaint.status);
  const isInternal = activeTab === 'internal';

  const internalNotesCount = useMemo(
    () => (complaint?.progressUpdates || []).filter((u) => u.visibility === 'internal').length,
    [complaint?.progressUpdates]
  );

  // Auto-grow textarea cleanly without pushing the submit button below the fold
  useEffect(() => {
    const el = noteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxPx = Math.max(120, Math.round(window.innerHeight * 0.22));
    el.style.height = `${Math.min(maxPx, Math.max(96, el.scrollHeight))}px`;
  }, [progressNote, activeTab]);

  useEffect(() => {
    if (!snippetsOpen) return undefined;
    const onDown = (e) => {
      if (snippetsMenuRef.current && !snippetsMenuRef.current.contains(e.target)) {
        setSnippetsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [snippetsOpen]);

  const progressPreviews = useMemo(
    () => (progressMediaFiles || []).map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [progressMediaFiles]
  );
  const resolutionPreviews = useMemo(
    () => (resolutionFiles || []).map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [resolutionFiles]
  );

  useEffect(() => () => progressPreviews.forEach((p) => URL.revokeObjectURL(p.url)), [progressPreviews]);
  useEffect(() => () => resolutionPreviews.forEach((p) => URL.revokeObjectURL(p.url)), [resolutionPreviews]);

  const insertSnippetAtCursor = (snippetText) => {
    const el = noteRef.current;
    const current = progressNote === '/' ? '' : progressNote;
    if (!el) {
      onProgressNoteChange(current ? `${current} ${snippetText}` : snippetText);
      setSnippetsOpen(false);
      return;
    }
    const start = progressNote === '/' ? 0 : (el.selectionStart ?? current.length);
    const end = progressNote === '/' ? 0 : (el.selectionEnd ?? current.length);
    const before = current.slice(0, start);
    const after = current.slice(end);
    const spacer = before && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
    const nextValue = `${before}${spacer}${snippetText}${after}`;
    onProgressNoteChange(nextValue);
    setSnippetsOpen(false);
    requestAnimationFrame(() => {
      el.focus();
      const pos = before.length + spacer.length + snippetText.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleCopyNote = async () => {
    if (!progressNote.trim()) return;
    try {
      await navigator.clipboard.writeText(progressNote);
      setCopiedNote(true);
      setTimeout(() => setCopiedNote(false), 1600);
    } catch {}
  };

  const handleInsertTimestamp = () => {
    const stamp = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit'
    });
    insertSnippetAtCursor(`[${stamp}]`);
  };

  const handleSmartDraft = async () => {
    if (onGenerateAiDraft) {
      const draftType = activeTab === 'resolve' ? 'resolve' : isInternal ? 'internal' : 'reply';
      const aiDraft = await onGenerateAiDraft(draftType);
      if (aiDraft) {
        if (activeTab === 'resolve') {
          setConfirmResolveStep(false);
          onResolutionTextChange(aiDraft);
        } else {
          onProgressNoteChange(aiDraft);
          noteRef.current?.focus();
        }
        return;
      }
    }

    const refId = complaint.complaintId || 'this grievance';
    const cat = complaint.category || 'the reported issue';
    const loc = complaint.location?.address ? ` near ${complaint.location.address}` : '';
    const dept = complaint.department?.name || 'our department';

    if (activeTab === 'resolve') {
      const draft = `Field inspection and remedial work for ${cat}${loc} (Ref: ${refId}) have been completed by ${dept}. Site condition has been verified and restored to normal service.`;
      setConfirmResolveStep(false);
      onResolutionTextChange(draft);
      return;
    }

    if (isInternal) {
      const draft = `Internal review (${refId}): Coordinating with ${dept} field team regarding ${cat}${loc}. Follow-up scheduled.`;
      onProgressNoteChange(draft);
      noteRef.current?.focus();
      return;
    }

    const stageHint =
      complaint.status === 'Submitted' || complaint.status === 'Under Review'
        ? `Your grievance (${refId}) regarding ${cat}${loc} has been reviewed by ${dept} and assigned to the field team for inspection.`
        : complaint.status === 'Accepted'
        ? `Our field team from ${dept} has been dispatched to inspect ${cat}${loc} (Ref: ${refId}). Further action will follow shortly.`
        : `Update on ${refId}: Remedial work for ${cat}${loc} is actively underway with ${dept}. We will share completion details once verified on site.`;
    onProgressNoteChange(stageHint);
    noteRef.current?.focus();
  };

  const handleClearComposer = () => {
    onProgressNoteChange('');
    if (progressMediaFiles.length > 0) onProgressMediaChange([]);
    onClearDraft?.();
  };

  const handleTabKeyDown = (e, idx) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      onTabChange(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onTabChange(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    }
  };

  const handleNoteChange = (val) => {
    onProgressNoteChange(val);
    if (val === '/') {
      setSnippetIdx(0);
      setSnippetsOpen(true);
    } else if (snippetsOpen && !val.startsWith('/')) {
      setSnippetsOpen(false);
    }
  };

  const handleNoteKeyDown = (e) => {
    if (snippetsOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSnippetIdx((i) => (i + 1) % SNIPPETS.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSnippetIdx((i) => (i - 1 + SNIPPETS.length) % SNIPPETS.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        insertSnippetAtCursor(SNIPPETS[snippetIdx]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSnippetsOpen(false);
        return;
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (progressNote.trim() && !addingProgress) {
        onSubmitProgress(e, isInternal ? 'internal' : 'public');
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isReadOnly) setIsDraggingOver(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setIsDraggingOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (isReadOnly) return;
    const dropped = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
    if (dropped.length === 0) return;
    if (activeTab === 'resolve') onResolutionFilesChange([...resolutionFiles, ...dropped]);
    else onProgressMediaChange([...progressMediaFiles, ...dropped]);
  };

  const panelSizeClass = isSheet
    ? 'flex flex-col h-full'
    : 'flex flex-col lg:max-h-[calc(100dvh-var(--case-header-h,56px)-32px)]';

  // READ-ONLY STATE (Resolved / Closed)
  if (isReadOnly) {
    return (
      <div className={`relative z-30 bg-white ${panelSizeClass} rounded-xl border border-slate-200 shadow-gov-card overflow-hidden`}>
        <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-navy-900 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-tiranga-green" />
            <span>Resolution report ({complaint.status})</span>
          </span>
          {complaint.proofVerification?.checkedAt && (
            <ProofVerificationBadge proofVerification={complaint.proofVerification} size="sm" />
          )}
        </div>

        <div className="grow-0 shrink basis-auto min-h-0 overflow-y-auto overscroll-contain action-panel-scroll p-4 space-y-4">
          <div className="space-y-1">
            <span className="text-[13px] font-medium text-slate-700 block">Resolution note</span>
            <p className="text-[15px] text-slate-900 leading-relaxed">
              {complaint.resolution?.notes || 'No resolution notes recorded.'}
            </p>
          </div>

          {complaint.resolution?.media && complaint.resolution.media.length > 0 && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <span className="text-[13px] font-medium text-slate-700 block">Proof photos</span>
              <div className="grid grid-cols-2 gap-2">
                {complaint.resolution.media.map((img, idx) => (
                  <AuthenticatedMediaLink
                    key={idx}
                    src={img}
                    className="aspect-video rounded-lg border border-slate-200 overflow-hidden bg-slate-100 block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                  >
                    <AuthenticatedImage
                      src={img}
                      alt={`Completion proof ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </AuthenticatedMediaLink>
                ))}
              </div>
            </div>
          )}

          {(complaint.verification?.isVerified || complaint.verification?.rating || complaint.citizenFeedback) && (
            <div className="pt-3 border-t border-slate-200 space-y-1">
              <span className="text-[13px] font-medium text-slate-700 block">Citizen verification</span>
              {complaint.verification?.rating && (
                <p className="text-xs font-mono font-semibold text-navy-900">
                  Rating: {complaint.verification.rating}/5
                </p>
              )}
              {(complaint.verification?.feedback || complaint.citizenFeedback) && (
                <p className="text-sm text-slate-700 italic">
                  "{complaint.verification?.feedback || complaint.citizenFeedback}"
                </p>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-slate-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {(complaint.status === 'Disputed' || complaint.dispute?.isDisputed) && onReopenDisputed ? (
            <button
              type="button"
              onClick={onReopenDisputed}
              className="w-full h-11 rounded-lg bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reopen</span>
            </button>
          ) : (
            <p className="text-xs text-slate-700">
              {complaint.status === 'Closed' ? 'Case verified and closed.' : 'Awaiting citizen verification.'}
            </p>
          )}
        </div>
      </div>
    );
  }

  const noteReady = progressNote.trim().length > 0;
  const resolveReady = resolutionText.trim().length > 0;
  const savedTimeText = draftSavedAt
    ? new Date(draftSavedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    : null;

  const compLat = Number(complaint.location?.latitude);
  const compLng = Number(complaint.location?.longitude);
  const hasCompCoords =
    complaint.location?.latitude != null &&
    complaint.location?.longitude != null &&
    Number.isFinite(compLat) &&
    Number.isFinite(compLng);
  const distFromSite =
    geoStatus === 'captured' && proofLocation && hasCompCoords
      ? computeHaversineMeters(proofLocation.lat, proofLocation.lng, compLat, compLng)
      : null;
  const rawCoordsTitle = proofLocation ? `${proofLocation.lat}, ${proofLocation.lng}` : undefined;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative z-30 bg-white ${panelSizeClass} rounded-xl border transition-colors duration-150 shadow-gov-card overflow-hidden ${
        isDraggingOver ? 'border-gov-700 ring-2 ring-gov-600 bg-gov-50/30' : 'border-slate-200'
      }`}
    >
      {/* ZONE 1: Top (fixed, never scrolls) — segmented pill tabs */}
      <div className="shrink-0 bg-slate-50/80 border-b border-slate-200 p-1.5">
        <div role="tablist" aria-label="Officer case actions" className="grid grid-cols-3 gap-1">
          {TABS.map((t, idx) => {
            const active = activeTab === t.id;
            const Icon = t.Icon;
            const activeColors =
              t.id === 'resolve'
                ? 'bg-white text-tiranga-greenDark shadow-xs ring-1 ring-emerald-200/80'
                : t.id === 'internal'
                  ? 'bg-white text-amber-900 shadow-xs ring-1 ring-amber-200/80'
                  : 'bg-white text-navy-900 shadow-xs ring-1 ring-slate-200/80';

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
                  setSnippetsOpen(false);
                  onTabChange(t.id);
                }}
                className={`relative min-h-[36px] px-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap inline-flex items-center justify-center gap-1 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 ${
                  active ? activeColors : 'text-slate-600 hover:text-navy-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
                {t.id === 'internal' && internalNotesCount > 0 && (
                  <span className="px-1.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-mono">
                    {internalNotesCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ZONE 2: Middle (content-sized up to cap, then scrolls inside) */}
      <div
        role="tabpanel"
        className="grow-0 shrink basis-auto min-h-0 overflow-y-auto overscroll-contain action-panel-scroll"
      >
        {activeTab === 'resolve' ? (
          <div className="p-4 space-y-3.5">
            <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 flex items-center gap-2 text-xs text-emerald-950">
              <CheckCircle2 className="w-3.5 h-3.5 text-tiranga-green shrink-0" />
              <span>The citizen will be asked to confirm the completed work.</span>
            </div>

            {/* 1. What was done */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="resolution-details" className="block text-[13px] font-medium text-slate-800">
                  What was done <span className="text-red-600">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleSmartDraft}
                  title="Generate a draft resolution summary"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-[11px] font-medium text-emerald-900 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-emerald-700" />
                  <span>Draft summary</span>
                </button>
              </div>
              <textarea
                id="resolution-details"
                rows={4}
                value={resolutionText}
                onChange={(e) => {
                  setConfirmResolveStep(false);
                  onResolutionTextChange(e.target.value);
                }}
                placeholder="Describe completed remedial work..."
                className="w-full bg-slate-50/80 rounded-lg border border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 p-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none transition-colors duration-150"
              />
            </div>

            {/* 2. Photo of finished work */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-slate-800">
                  Photo of finished work <span className="text-xs font-normal text-slate-500">(optional)</span>
                </span>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600">
                  <Paperclip className="w-3.5 h-3.5 text-gov-700" />
                  <span>Attach photo</span>
                  <input
                    id="resolution-files"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) =>
                      onResolutionFilesChange([...resolutionFiles, ...Array.from(e.target.files || [])])
                    }
                  />
                </label>
              </div>

              {resolutionPreviews.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {resolutionPreviews.map((p, idx) => (
                    <div key={`${p.name}-${idx}`} className="group relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => onResolutionFilesChange(resolutionFiles.filter((_, i) => i !== idx))}
                        aria-label={`Remove ${p.name}`}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 inline-flex items-center justify-center cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Site location status card (never shows raw coords) */}
            <div
              className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                geoStatus === 'captured'
                  ? 'bg-emerald-50/50 border-emerald-200/70 text-emerald-950'
                  : 'bg-amber-50/60 border-amber-200/80 text-amber-950'
              }`}
            >
              <div className="inline-flex items-center gap-2" title={rawCoordsTitle}>
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    geoStatus === 'captured' ? 'bg-tiranga-green' : 'bg-amber-600'
                  }`}
                />
                <span>
                  {geoStatus === 'captured'
                    ? distFromSite !== null
                      ? `Location captured · ${distFromSite} m from complaint site`
                      : 'Location captured'
                    : geoStatus === 'locating'
                      ? 'Checking site location...'
                      : 'Location not captured'}
                </span>
              </div>
              {(geoStatus === 'denied' || geoStatus === 'unavailable') && (
                <button
                  type="button"
                  onClick={onRetryGeo}
                  className="text-xs font-semibold text-gov-900 hover:underline shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 rounded"
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3.5 space-y-2.5">
            {isInternal ? (
              <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 px-2.5 py-1.5 flex items-center gap-2 text-xs text-amber-950">
                <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Private personal note — never shown to the citizen.</span>
              </div>
            ) : (
              <div className="rounded-lg bg-gov-50/50 border border-gov-100 px-2.5 py-1.5 flex items-center gap-2 text-xs text-gov-900">
                <MessageSquarePlus className="w-3.5 h-3.5 text-gov-700 shrink-0" />
                <span>Visible to the citizen on their tracking page.</span>
              </div>
            )}

            {/* 1-click quick-fill chips (single compact row) */}
            <div className="flex flex-wrap items-center gap-1">
              {(isInternal ? QUICK_CHIPS_PERSONAL : QUICK_CHIPS_PUBLIC).map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => insertSnippetAtCursor(chip.text)}
                  className="px-2 py-0.5 rounded-full border border-slate-200 bg-white hover:bg-gov-50 hover:border-gov-200 text-[11.5px] font-medium text-slate-700 hover:text-gov-900 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  + {chip.label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleSmartDraft}
                title="Suggest a context-aware draft reply"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-gov-200 bg-gov-50/70 hover:bg-gov-100/80 text-[11.5px] font-medium text-gov-900 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                <Sparkles className="w-3 h-3 text-gov-700" />
                <span>Suggest</span>
              </button>
            </div>

            {/* Editor */}
            <textarea
              ref={noteRef}
              id="action-panel-note"
              aria-label={isInternal ? 'Personal note' : 'Reply to citizen'}
              rows={4}
              maxLength={2000}
              value={progressNote}
              onChange={(e) => handleNoteChange(e.target.value)}
              onKeyDown={handleNoteKeyDown}
              placeholder={
                isInternal
                  ? 'Jot down private observations, follow-ups, or reminders...'
                  : 'What happened on site? Who is doing what, and by when?'
              }
              className="w-full bg-slate-50/80 rounded-lg border border-slate-200/80 hover:border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 p-2.5 text-[14.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 resize-none overflow-y-auto focus:outline-none transition-colors duration-150"
            />

            {/* Single-row Composer Toolbar: Snippets + Photo + Time | Save + Copy + Clear */}
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <div className="flex items-center gap-1 relative min-w-0" ref={snippetsMenuRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={snippetsOpen}
                  onClick={() => {
                    setSnippetIdx(0);
                    setSnippetsOpen((o) => !o);
                  }}
                  title="Insert a quick snippet (or type /)"
                  className="inline-flex items-center gap-0.5 px-1.5 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-medium text-navy-900 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  <span>Snippets</span>
                  <ChevronDown className="w-3 h-3 text-slate-500" />
                </button>

                <label
                  title="Attach photo"
                  className="inline-flex items-center gap-1 px-1.5 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  <Paperclip className="w-3 h-3 text-gov-700" />
                  <span>Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) =>
                      onProgressMediaChange([...progressMediaFiles, ...Array.from(e.target.files || [])])
                    }
                  />
                </label>

                <button
                  type="button"
                  onClick={handleInsertTimestamp}
                  title="Insert current date & time"
                  className="inline-flex items-center gap-1 px-1.5 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>Time</span>
                </button>

                {snippetsOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 bottom-8 w-80 max-h-64 overflow-y-auto bg-white rounded-lg border border-slate-200 shadow-lg py-1 z-30"
                  >
                    {savedTemplates.length > 0 && (
                      <>
                        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50/70">
                          Department Saved Templates
                        </div>
                        {savedTemplates.map((tpl) => (
                          <div
                            key={tpl._id}
                            className="flex items-center justify-between gap-1 hover:bg-slate-50 pr-2"
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => insertSnippetAtCursor(tpl.body)}
                              className="flex-1 text-left px-3 py-2 text-xs text-slate-800 cursor-pointer truncate"
                              title={tpl.body}
                            >
                              {tpl.title}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteTemplate(tpl._id, e)}
                              aria-label="Delete saved template"
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <div className="border-t border-slate-100 my-1" />
                      </>
                    )}
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Standard Snippets
                    </div>
                    {SNIPPETS.map((snip, idx) => (
                      <button
                        key={snip}
                        type="button"
                        role="menuitem"
                        onClick={() => insertSnippetAtCursor(snip)}
                        className={`w-full text-left px-3 py-2 text-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gov-600 ${
                          idx === snippetIdx ? 'bg-gov-50 text-gov-900 font-medium' : 'text-slate-800 hover:bg-slate-50'
                        }`}
                      >
                        {snip}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 text-[11px] text-slate-500">
                {progressNote.trim().length >= 10 && (
                  <button
                    type="button"
                    disabled={savingTemplate}
                    onClick={handleSaveAsTemplate}
                    title="Save current note as a reusable department template"
                    aria-label="Save as template"
                    className="inline-flex items-center gap-1 px-1.5 h-7 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-800 text-[11px] font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                    <span>{savingTemplate ? '...' : 'Save'}</span>
                  </button>
                )}
                {progressNote.trim() && (
                  <button
                    type="button"
                    onClick={handleCopyNote}
                    title="Copy draft text"
                    aria-label="Copy draft text"
                    className="inline-flex items-center justify-center w-6 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                  >
                    {copiedNote ? <Check className="w-3 h-3 text-tiranga-green" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
                {(progressNote.length > 0 || progressMediaFiles.length > 0) && (
                  <button
                    type="button"
                    onClick={handleClearComposer}
                    title="Clear note and attachments"
                    aria-label="Clear note and attachments"
                    className="inline-flex items-center justify-center w-6 h-7 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
                {progressNote.length === 0 && progressMediaFiles.length === 0 && (
                  <span>
                    <kbd className="px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-700">/</kbd>
                  </span>
                )}
              </div>
            </div>

            {progressPreviews.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {progressPreviews.map((p, idx) => (
                  <div key={`${p.name}-${idx}`} className="group relative w-12 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                    <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => onProgressMediaChange(progressMediaFiles.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${p.name}`}
                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 inline-flex items-center justify-center cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ZONE 3: Bottom (pinned, never scrolls) */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 space-y-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {activeTab === 'resolve' ? (
          confirmResolveStep ? (
            <div className="space-y-2" aria-live="polite">
              <p className="text-xs font-medium text-slate-900">
                The citizen will be asked to confirm. Close it?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmResolveStep(false)}
                  className="h-11 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={resolving}
                  onClick={(e) => onSubmitResolve(e)}
                  className="h-11 rounded-lg bg-tiranga-green hover:bg-tiranga-greenDark text-white text-sm font-semibold cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tiranga-green"
                >
                  {resolving ? 'Closing...' : 'Yes, close'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  {resolveReady ? (
                    <Check className="w-3.5 h-3.5 text-tiranga-green" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-slate-300 inline-block" aria-hidden="true" />
                  )}
                  <span>Note</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  {resolutionFiles.length > 0 ? (
                    <Check className="w-3.5 h-3.5 text-tiranga-green" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-slate-300 inline-block" aria-hidden="true" />
                  )}
                  <span>Photo (optional)</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  {geoStatus === 'captured' && proofLocation ? (
                    <Check className="w-3.5 h-3.5 text-tiranga-green" />
                  ) : (
                    <span className="w-3 h-3 rounded-full border border-slate-300 inline-block" aria-hidden="true" />
                  )}
                  <span>GPS (optional)</span>
                </span>
              </div>

              <button
                type="button"
                disabled={resolving || !resolveReady}
                onClick={() => setConfirmResolveStep(true)}
                className={`w-full h-11 rounded-lg text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tiranga-green ${
                  resolving || !resolveReady
                    ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                    : 'bg-tiranga-green hover:bg-tiranga-greenDark text-white cursor-pointer'
                }`}
              >
                Close the case
              </button>
            </>
          )
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="h-0.5 w-full rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full transition-all duration-150 ${
                    progressNote.length > 1800
                      ? 'bg-red-500'
                      : progressNote.length > 0
                        ? isInternal
                          ? 'bg-amber-500'
                          : 'bg-gov-700'
                        : 'bg-transparent'
                  }`}
                  style={{ width: `${Math.min(100, (progressNote.length / 2000) * 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span className={`font-mono tabular-nums ${progressNote.length > 1800 ? 'text-red-600 font-semibold' : ''}`}>
                  {progressNote.length} / 2000
                </span>
                <span className="text-slate-500">Ctrl/Cmd + Enter to send</span>
              </div>
            </div>

            <button
              type="button"
              disabled={addingProgress || !noteReady}
              onClick={(e) => onSubmitProgress(e, isInternal ? 'internal' : 'public')}
              className={`w-full h-11 rounded-lg text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600 ${
                addingProgress || !noteReady
                  ? 'bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed'
                  : isInternal
                    ? 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                    : 'bg-gov-900 hover:bg-gov-800 text-white cursor-pointer'
              }`}
            >
              {addingProgress
                ? 'Saving...'
                : isInternal
                  ? 'Save personal note'
                  : 'Send update'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
