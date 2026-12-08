import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Flame,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Languages,
  X,
  ArrowRight,
  Tag,
  Building2,
  MapPin,
  Calendar,
  FileText,
  Paperclip,
  Sparkles,
  Quote,
  RotateCcw
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import {
  AuthenticatedImage,
  AuthenticatedAudio,
  AuthenticatedVideo
} from '../../components/AuthenticatedMedia';
import RequestInfoModal from '../../components/RequestInfoModal';
import CaseHeader from '../../components/case/CaseHeader';
import CaseJourney from '../../components/case/CaseJourney';
import ActionPanel from '../../components/case/ActionPanel';
import ActivityLog from '../../components/case/ActivityLog';
import LocationCard from '../../components/case/LocationCard';
import ComplainantCard from '../../components/case/ComplainantCard';
import CaseDossierPrint from '../../components/case/CaseDossierPrint';

const QUEUE_STORAGE_KEY = 'jansahayata_staff_queue_ids';

function isMostlyLatin(text = '') {
  const letters = String(text || '').replace(/[\s\d.,!?'"():;\-/@#$%&*+_=[\]{}]/g, '');
  if (!letters) return true;
  const nonLatin = (letters.match(/[^\u0000-\u024F]/g) || []).length;
  return nonLatin / letters.length < 0.15;
}

function getEntryKey(u) {
  return u?._id || `${u?.timestamp}-${u?.status}-${u?.message}`;
}

export default function StaffComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [navDirection, setNavDirection] = useState(null);
  const [error, setError] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [scrolledPastJourney, setScrolledPastJourney] = useState(false);

  // Sync & real-time state
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('live');
  const [lastSyncedAt, setLastSyncedAt] = useState(() => Date.now());
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [staleConflictBanner, setStaleConflictBanner] = useState(null);
  const [newEntryKeys, setNewEntryKeys] = useState(() => new Set());
  const [remoteFlash, setRemoteFlash] = useState(false);

  // In-memory SWR caches + request guard
  const complaintCacheRef = useRef(new Map());
  const relatedCacheRef = useRef(new Map());
  const activeRequestIdRef = useRef(0);
  const pollErrorCountRef = useRef(0);
  const selfMutatedRef = useRef(false);

  // Queue navigation (loaded once, shared via sessionStorage)
  const [queueIds, setQueueIds] = useState(() => {
    try {
      const cached = sessionStorage.getItem(QUEUE_STORAGE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [nextPromptReady, setNextPromptReady] = useState(false);

  // Related complaints & Translation
  const [relatedComplaints, setRelatedComplaints] = useState([]);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState(null);

  // Statement & AI collapse
  const [showFullStatement, setShowFullStatement] = useState(false);
  const [showAiDetails, setShowAiDetails] = useState(false);

  // Lightbox for citizen evidence images
  const [lightboxSrc, setLightboxSrc] = useState(null);

  // Action Panel tabs & state
  const [actionTab, setActionTab] = useState('update');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [progressNote, setProgressNote] = useState('');
  const [progressMediaFiles, setProgressMediaFiles] = useState([]);
  const [addingProgress, setAddingProgress] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [caseHeaderHeight, setCaseHeaderHeight] = useState(56);
  const caseHeaderWrapRef = useRef(null);

  // Resolve form state
  const [resolutionText, setResolutionText] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState([]);
  const [resolving, setResolving] = useState(false);
  const [proofLocation, setProofLocation] = useState(null);
  const [geoStatus, setGeoStatus] = useState('idle');
  const [geoMessage, setGeoMessage] = useState('');

  // Escalate & Request Info Modals
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalationReason, setEscalationReason] = useState('');
  const [escalatedTo, setEscalatedTo] = useState('Divisional Grievance Cell / Directorate');
  const [confirmEscalateStep, setConfirmEscalateStep] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [showRequestInfoModal, setShowRequestInfoModal] = useState(false);

  useBodyScrollLock(showEscalateModal || showRequestInfoModal || Boolean(lightboxSrc) || mobileSheetOpen);

  useEffect(() => {
    const target = caseHeaderWrapRef.current?.firstElementChild;
    if (!target || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.target?.getBoundingClientRect?.().height;
      if (h && Number.isFinite(h)) {
        setCaseHeaderHeight(Math.ceil(h));
      }
    });
    ro.observe(target);
    return () => ro.disconnect();
  }, [complaint?.complaintId]);

  useEffect(() => {
    if (!mobileSheetOpen) return undefined;
    const onEsc = (e) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [mobileSheetOpen]);

  const draftStorageKey = complaint?.complaintId
    ? `jansahayata_staff_note_${complaint.complaintId}_${actionTab}`
    : null;

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsAgo(Math.max(0, Math.floor((Date.now() - lastSyncedAt) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [lastSyncedAt]);

  useEffect(() => {
    if (queueIds.length > 0) return;
    let cancelled = false;
    staffApi
      .getComplaints({ page: 1, limit: 50, sortBy: 'createdAt' })
      .then((res) => {
        if (!cancelled && res.data?.success) {
          const ids = (res.data.data || []).map((c) => c.complaintId).filter(Boolean);
          setQueueIds(ids);
          try {
            sessionStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(ids));
          } catch {}
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [queueIds.length]);

  const currentIdx = useMemo(() => {
    const target = complaint?.complaintId || id;
    if (!target || queueIds.length === 0) return -1;
    return queueIds.indexOf(target);
  }, [queueIds, complaint?.complaintId, id]);

  const prevId = currentIdx > 0 ? queueIds[currentIdx - 1] : null;
  const nextId = currentIdx >= 0 && currentIdx < queueIds.length - 1 ? queueIds[currentIdx + 1] : null;
  const queuePositionText =
    currentIdx >= 0 && queueIds.length > 0 ? `${currentIdx + 1} of ${queueIds.length}` : '';

  useEffect(() => {
    [prevId, nextId].filter(Boolean).forEach((targetId) => {
      if (!complaintCacheRef.current.has(targetId)) {
        staffApi
          .getComplaintDetails(targetId)
          .then((res) => {
            if (res.data?.success) complaintCacheRef.current.set(targetId, res.data.data);
          })
          .catch(() => {});
      }
      if (!relatedCacheRef.current.has(targetId)) {
        staffApi
          .getRelatedComplaints(targetId)
          .then((res) => {
            if (res.data?.success) relatedCacheRef.current.set(targetId, res.data.data || []);
          })
          .catch(() => {});
      }
    });
  }, [prevId, nextId]);

  const applyComplaintData = useCallback((fresh, { isRemoteUpdate = false, actorName = '' } = {}) => {
    setComplaint((prev) => {
      if (isRemoteUpdate && prev && prev.complaintId === fresh.complaintId) {
        const oldKeys = new Set((prev.progressUpdates || []).map(getEntryKey));
        const added = new Set();
        (fresh.progressUpdates || []).forEach((u) => {
          const k = getEntryKey(u);
          if (!oldKeys.has(k)) added.add(k);
        });
        if (added.size > 0) {
          setNewEntryKeys(added);
          setTimeout(() => setNewEntryKeys(new Set()), 6000);
        }
        setRemoteFlash(true);
        setTimeout(() => setRemoteFlash(false), 800);
        toast.info(actorName ? `Updated by ${actorName}` : 'Complaint updated remotely.');
      }
      return fresh;
    });
    complaintCacheRef.current.set(fresh.complaintId, fresh);
    complaintCacheRef.current.set(id, fresh);
    setLastSyncedAt(Date.now());
    setSecondsAgo(0);
    setSyncStatus('live');
  }, [id, toast]);

  const fetchComplaint = useCallback(async ({ isManualSync = false, isQuiet = false } = {}) => {
    const reqId = ++activeRequestIdRef.current;
    const startMs = Date.now();

    if (isManualSync) {
      setSyncing(true);
    } else if (!isQuiet) {
      const cached = complaintCacheRef.current.get(id);
      if (cached) {
        setComplaint(cached);
        setInitialLoading(false);
        setIsTransitioning(true);
      } else if (complaint) {
        setIsTransitioning(true);
      } else {
        setInitialLoading(true);
      }
    }

    try {
      setError(null);
      const res = await staffApi.getComplaintDetails(id);
      if (reqId !== activeRequestIdRef.current) return;

      if (isManualSync) {
        const elapsed = Date.now() - startMs;
        if (elapsed < 600) await new Promise((r) => setTimeout(r, 600 - elapsed));
      }

      if (res.data?.success) {
        applyComplaintData(res.data.data);
        if (isManualSync) {
          setSyncStatus('synced');
          setTimeout(() => setSyncStatus('live'), 1800);
        }
      } else {
        setError('Complaint not found.');
      }
    } catch (err) {
      if (reqId !== activeRequestIdRef.current) return;
      if (isManualSync) {
        setSyncStatus('error');
        toast.error('Sync failed. Click Retry.');
      } else if (!complaintCacheRef.current.get(id)) {
        setError(err.response?.data?.message || 'Unauthorized access or grievance record not found.');
      }
    } finally {
      if (reqId === activeRequestIdRef.current) {
        setInitialLoading(false);
        setIsTransitioning(false);
        setSyncing(false);
      }
    }
  }, [id, applyComplaintData, toast]);

  useEffect(() => {
    setNextPromptReady(false);
    setTranslateError(null);
    setShowFullStatement(false);
    setShowAiDetails(false);
    setActionTab('update');
    setProgressMediaFiles([]);
    setResolutionText('');
    setResolutionFiles([]);
    setProofLocation(null);
    setGeoStatus('idle');
    setGeoMessage('');
    setShowEscalateModal(false);
    setConfirmEscalateStep(false);
    setShowRequestInfoModal(false);
    setLightboxSrc(null);
    setNewEntryKeys(new Set());
    setStaleConflictBanner(null);

    fetchComplaint({ isQuiet: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    if (relatedCacheRef.current.has(id)) {
      setRelatedComplaints(relatedCacheRef.current.get(id));
    }
    staffApi
      .getRelatedComplaints(id)
      .then((res) => {
        if (!cancelled && res.data?.success) {
          const list = res.data.data || [];
          relatedCacheRef.current.set(id, list);
          setRelatedComplaints(list);
        }
      })
      .catch(() => {
        if (!cancelled && !relatedCacheRef.current.has(id)) setRelatedComplaints([]);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!draftStorageKey || actionTab === 'resolve') return;
    try {
      setProgressNote(localStorage.getItem(draftStorageKey) || '');
    } catch {
      setProgressNote('');
    }
  }, [draftStorageKey, actionTab]);

  useEffect(() => {
    if (!draftStorageKey || actionTab === 'resolve') return;
    try {
      if (progressNote.trim()) localStorage.setItem(draftStorageKey, progressNote);
      else localStorage.removeItem(draftStorageKey);
    } catch {}
  }, [draftStorageKey, actionTab, progressNote]);

  const hasUnsavedText = Boolean(progressNote.trim() || resolutionText.trim());
  useEffect(() => {
    if (!hasUnsavedText) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedText]);

  const checkVersion = useCallback(async () => {
    if (!complaint?.complaintId || document.hidden || !navigator.onLine) return;
    try {
      const res = await staffApi.getComplaintVersion(complaint.complaintId);
      pollErrorCountRef.current = 0;
      if (!res.data?.success) return;

      const remote = res.data.data;
      const localUpdatedMs = new Date(complaint.updatedAt).getTime();
      const remoteUpdatedMs = new Date(remote.updatedAt).getTime();
      const localCount = (complaint.progressUpdates || []).length;

      setLastSyncedAt(Date.now());
      setSecondsAgo(0);
      setSyncStatus('live');

      const changed =
        remoteUpdatedMs > localUpdatedMs + 10 ||
        remote.updateCount !== localCount ||
        remote.status !== complaint.status;

      if (changed) {
        if (selfMutatedRef.current) {
          selfMutatedRef.current = false;
          return;
        }
        const formInUse = Boolean(
          progressNote.trim() || actionTab === 'resolve' || resolutionText.trim()
        );
        const freshRes = await staffApi.getComplaintDetails(complaint.complaintId);
        if (!freshRes.data?.success) return;
        const fresh = freshRes.data.data;

        if (formInUse) {
          setStaleConflictBanner(
            `Status changed to ${fresh.status} by ${remote.lastActorName || 'another user'}. Review before submitting.`
          );
        } else {
          applyComplaintData(fresh, {
            isRemoteUpdate: true,
            actorName: remote.lastActorName || ''
          });
        }
      }
    } catch {
      pollErrorCountRef.current += 1;
      setSyncStatus('error');
    }
  }, [complaint, progressNote, actionTab, resolutionText, applyComplaintData]);

  useEffect(() => {
    if (!complaint?.complaintId) return undefined;
    let timerId;
    const schedule = () => {
      const backoff = Math.min(48000, 12000 * Math.pow(2, pollErrorCountRef.current));
      timerId = setTimeout(async () => {
        await checkVersion();
        schedule();
      }, backoff);
    };
    schedule();

    const onFocusOrOnline = () => {
      if (!document.hidden && navigator.onLine) {
        pollErrorCountRef.current = 0;
        checkVersion();
      }
    };
    window.addEventListener('focus', onFocusOrOnline);
    window.addEventListener('online', onFocusOrOnline);
    document.addEventListener('visibilitychange', onFocusOrOnline);

    return () => {
      clearTimeout(timerId);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      document.removeEventListener('visibilitychange', onFocusOrOnline);
    };
  }, [complaint?.complaintId, checkVersion]);

  const handleNavigateComplaint = useCallback((targetId, dir = null) => {
    if (!targetId) return;
    if (hasUnsavedText && !window.confirm('You have unsent notes in the composer. Leave this complaint?')) {
      return;
    }
    setNavDirection(dir);
    navigate(`/staff/complaints/${targetId}`);
  }, [hasUnsavedText, navigate]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === 'j' || e.key === 'J') && prevId) handleNavigateComplaint(prevId, 'prev');
      else if ((e.key === 'k' || e.key === 'K') && nextId) handleNavigateComplaint(nextId, 'next');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prevId, nextId, handleNavigateComplaint]);

  useEffect(() => {
    if (!lightboxSrc) return undefined;
    const allImgs = [
      ...(complaint?.attachments?.images || []),
      ...(complaint?.dispute?.media || [])
    ];
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightboxSrc(null);
      } else if (e.key === 'ArrowRight' && allImgs.length > 1) {
        const idx = allImgs.indexOf(lightboxSrc);
        if (idx !== -1) setLightboxSrc(allImgs[(idx + 1) % allImgs.length]);
      } else if (e.key === 'ArrowLeft' && allImgs.length > 1) {
        const idx = allImgs.indexOf(lightboxSrc);
        if (idx !== -1) setLightboxSrc(allImgs[(idx - 1 + allImgs.length) % allImgs.length]);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightboxSrc, complaint]);

  const captureProofLocation = () => {
    if (!navigator?.geolocation) {
      setGeoStatus('unavailable');
      setGeoMessage('Browser geolocation unavailable. Resolution will be marked "Location not verified".');
      setProofLocation(null);
      return;
    }
    setGeoStatus('locating');
    setGeoMessage('Requesting current GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        setProofLocation(coords);
        setGeoStatus('captured');
        setGeoMessage(`GPS captured (${coords.lat}, ${coords.lng}). Distance verified on submit.`);
      },
      (err) => {
        setProofLocation(null);
        setGeoStatus(err.code === 1 ? 'denied' : 'unavailable');
        setGeoMessage(
          err.code === 1
            ? 'Location permission denied. Marked "Location not verified" if submitted.'
            : 'Could not determine location. Marked "Location not verified" if submitted.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (actionTab === 'resolve') captureProofLocation();
  }, [actionTab]);

  const handleCopyId = async () => {
    if (!complaint?.complaintId) return;
    try {
      await navigator.clipboard.writeText(complaint.complaintId);
      setCopiedId(true);
      toast.success(`Copied ${complaint.complaintId}`, { title: 'Copied' });
      setTimeout(() => setCopiedId(false), 1800);
    } catch {}
  };

  const handleConflictError = (err) => {
    if (err.response?.status === 409 && err.response?.data?.data) {
      const latest = err.response.data.data;
      setStaleConflictBanner(err.response.data.message || 'Complaint was updated by another user. Review before submitting.');
      applyComplaintData(latest);
      toast.warning(err.response.data.message || 'Stale data — refreshed.');
      return true;
    }
    return false;
  };

  const handleStatusChange = async (newStatus) => {
    try {
      setUpdatingStatus(true);
      selfMutatedRef.current = true;
      const res = await staffApi.updateStatus(id, {
        status: newStatus,
        message: `Status moved to ${newStatus}.`,
        expectedUpdatedAt: complaint?.updatedAt
      });
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        toast.success(`Status updated to ${newStatus}.`);
      }
    } catch (err) {
      if (!handleConflictError(err)) {
        toast.error(err.response?.data?.message || 'Failed to update status.');
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddProgress = async (e, visibility = 'public') => {
    e.preventDefault();
    if (!progressNote.trim()) {
      toast.warning('Please enter a note before submitting.');
      return;
    }
    try {
      setAddingProgress(true);
      selfMutatedRef.current = true;
      const formData = new FormData();
      formData.append('message', progressNote.trim());
      formData.append('notes', progressNote.trim());
      formData.append('visibility', visibility);
      if (complaint?.updatedAt) formData.append('expectedUpdatedAt', complaint.updatedAt);
      if (visibility !== 'internal') {
        formData.append('status', complaint.status === 'Submitted' ? 'In Progress' : complaint.status);
      }
      progressMediaFiles.forEach((f) => formData.append('resolutionMedia', f));

      const res = await staffApi.addProgressUpdate(id, formData);
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        setProgressNote('');
        setProgressMediaFiles([]);
        if (draftStorageKey) {
          try {
            localStorage.removeItem(draftStorageKey);
          } catch {}
        }
        toast.success(visibility === 'internal' ? 'Internal note saved.' : 'Progress update logged.');
      }
    } catch (err) {
      if (!handleConflictError(err)) {
        toast.error(err.response?.data?.message || 'Failed to log progress.');
      }
    } finally {
      setAddingProgress(false);
    }
  };

  const handleResolveComplaint = async (e) => {
    e.preventDefault();
    if (!resolutionText.trim()) {
      toast.warning('Please provide detailed work completion notes.');
      return;
    }
    try {
      setResolving(true);
      selfMutatedRef.current = true;
      const formData = new FormData();
      formData.append('resolutionDescription', resolutionText.trim());
      if (complaint?.updatedAt) formData.append('expectedUpdatedAt', complaint.updatedAt);
      if (proofLocation) formData.append('proofLocation', JSON.stringify(proofLocation));
      resolutionFiles.forEach((f) => formData.append('resolutionMedia', f));

      const res = await staffApi.resolveComplaint(id, formData);
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        setResolutionText('');
        setResolutionFiles([]);
        setProofLocation(null);
        setGeoStatus('idle');
        setActionTab('update');
        setNextPromptReady(Boolean(nextId));
        toast.success('Grievance marked as Resolved.');
      }
    } catch (err) {
      if (!handleConflictError(err)) {
        toast.error(err.response?.data?.message || 'Failed to submit resolution.');
      }
    } finally {
      setResolving(false);
    }
  };

  const handleEscalateComplaint = async (e) => {
    e.preventDefault();
    if (!escalationReason.trim()) {
      toast.warning('Please provide an escalation directive.');
      return;
    }
    if (!confirmEscalateStep) {
      setConfirmEscalateStep(true);
      return;
    }
    try {
      setEscalating(true);
      selfMutatedRef.current = true;
      const res = await staffApi.escalateComplaint(id, {
        escalationReason: escalationReason.trim(),
        escalatedTo: escalatedTo.trim(),
        expectedUpdatedAt: complaint?.updatedAt
      });
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        setShowEscalateModal(false);
        setConfirmEscalateStep(false);
        setEscalationReason('');
        setNextPromptReady(Boolean(nextId));
        toast.success('Grievance escalated to senior cell.');
      }
    } catch (err) {
      if (!handleConflictError(err)) {
        toast.error(err.response?.data?.message || 'Failed to escalate complaint.');
      }
    } finally {
      setEscalating(false);
    }
  };

  const handleTranslate = async () => {
    try {
      setTranslating(true);
      setTranslateError(null);
      const res = await staffApi.translateComplaint(id);
      if (res.data?.success) {
        setComplaint((prev) =>
          prev
            ? {
                ...prev,
                translatedText: res.data.data.translatedText,
                translatedAt: res.data.data.translatedAt
              }
            : prev
        );
      } else {
        setTranslateError('Translation unavailable.');
      }
    } catch (err) {
      setTranslateError(err.response?.data?.message || 'Translation failed. Please try again.');
    } finally {
      setTranslating(false);
    }
  };

  if (initialLoading && !complaint) {
    return (
      <div className="bg-slate-100 min-h-screen">
        <div className="bg-white border-b border-slate-200 h-14 animate-pulse" />
        <div className="max-w-[1280px] mx-auto px-3 sm:px-4 py-4 space-y-4 animate-pulse" aria-label="Loading case workbench">
          <div className="bg-white rounded-xl border border-slate-200 h-[76px]" />
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="h-6 w-3/4 bg-slate-100 rounded" />
                <div className="h-20 bg-slate-100 rounded" />
                <div className="h-16 bg-slate-100 rounded" />
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5 h-48" />
            </div>
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5 h-72" />
              <div className="bg-white rounded-xl border border-slate-200 p-5 h-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-lg border border-slate-200 text-center space-y-4">
        <div className="w-12 h-12 bg-red-50 text-red-700 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Access Restricted / Not Found</h2>
        <p className="text-sm text-slate-600">{error}</p>
        <Link to="/staff/complaints" className="gov-btn-primary text-xs">
          Return to Department Inbox
        </Link>
      </div>
    );
  }

  const formattedDate = new Date(complaint.createdAt).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  const rawStatement =
    complaint.generatedProblemStatement || complaint.aiGeneratedDescription || '';
  const hasAiStatement =
    Boolean(rawStatement.trim()) &&
    rawStatement.trim() !== String(complaint.description || '').trim();
  const needsTranslation = !isMostlyLatin(complaint.description);
  const sourceLabel = String(complaint.location?.address || '').toLowerCase().includes('voice')
    ? 'Voice helpline'
    : 'Web form';

  const images = complaint.attachments?.images || [];
  const videos = complaint.attachments?.videos || [];
  const audios = complaint.attachments?.audio || [];
  const totalEvidence = images.length + videos.length + audios.length;

  const allLightboxImages = [...images, ...(complaint.dispute?.media || [])];
  const lightboxIdx = lightboxSrc ? allLightboxImages.indexOf(lightboxSrc) : -1;

  const confidenceRaw = complaint.aiAnalysis?.confidence;
  const hasConfidence = typeof confidenceRaw === 'number' && Number.isFinite(confidenceRaw);
  const confidencePct = hasConfidence ? Math.round(confidenceRaw * 100) : null;

  const transitionAnimClass =
    navDirection === 'next' ? 'case-slide-next' : navDirection === 'prev' ? 'case-slide-prev' : '';

  const deptDisplay = complaint.department?.name
    ? complaint.department?.code
      ? `${complaint.department.name} (${complaint.department.code})`
      : complaint.department.name
    : '—';

  const keyFacts = [
    { icon: Tag, label: 'Category', value: complaint.category || '—' },
    { icon: Building2, label: 'Department', value: deptDisplay },
    { icon: Calendar, label: 'Submitted', value: formattedDate, tabular: true },
    { icon: MapPin, label: 'Location', value: complaint.location?.address || 'Not specified' },
    { icon: FileText, label: 'Source', value: sourceLabel },
    { icon: Paperclip, label: 'Evidence', value: totalEvidence === 0 ? 'None' : `${totalEvidence} file(s)` },
  ];

  return (
    <>
      <CaseDossierPrint complaint={complaint} />
      <div
        className="bg-slate-100 min-h-screen pb-24 lg:pb-10 print:hidden"
        style={{ '--case-header-h': `${caseHeaderHeight}px` }}
      >
      {isTransitioning && (
        <div className="fixed top-0 inset-x-0 h-0.5 bg-gov-700 z-50 animate-pulse" aria-hidden="true" />
      )}

      {/* Sticky 1-Row Case Header (measured via ResizeObserver) */}
      <div ref={caseHeaderWrapRef} className="contents">
        <CaseHeader
        complaint={complaint}
        onCopyId={handleCopyId}
        copiedId={copiedId}
        onStatusChange={handleStatusChange}
        updatingStatus={updatingStatus}
        onOpenResolve={() => setActionTab('resolve')}
        onOpenRequestInfo={() => setShowRequestInfoModal(true)}
        onOpenEscalate={() => {
          setConfirmEscalateStep(false);
          setShowEscalateModal(true);
        }}
        onSync={() => fetchComplaint({ isManualSync: true })}
        syncing={syncing}
        syncStatus={syncStatus}
        lastSyncedSecondsAgo={secondsAgo}
        prevId={prevId}
        nextId={nextId}
        queuePositionText={queuePositionText}
        onNavigateComplaint={handleNavigateComplaint}
        onPrintDossier={() => window.print()}
        />
      </div>

      <main
        key={complaint.complaintId}
        className={`pt-4 space-y-4 transition-opacity duration-150 ${transitionAnimClass} ${
          isTransitioning ? 'opacity-75' : 'opacity-100'
        } ${remoteFlash ? 'case-flash' : ''}`}
      >
        {/* Stale / Remote Change Banner */}
        {staleConflictBanner && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950 shadow-gov-card"
          >
            <span className="font-semibold">{staleConflictBanner}</span>
            <button
              type="button"
              onClick={() => {
                setStaleConflictBanner(null);
                fetchComplaint({ isManualSync: true });
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-semibold hover:bg-amber-100 cursor-pointer"
            >
              Refresh case
            </button>
          </div>
        )}

        {/* Open Next Complaint Prompt */}
        {nextPromptReady && nextId && (
          <div className="bg-gov-50 border border-gov-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-gov-card">
            <span className="text-xs font-medium text-gov-950">
              Case updated. Ready to review the next complaint in queue?
            </span>
            <button
              type="button"
              onClick={() => handleNavigateComplaint(nextId, 'next')}
              className="gov-btn-primary text-xs py-1.5 px-3 rounded-lg cursor-pointer inline-flex items-center gap-1"
            >
              <span>Open next ({nextId})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Disputed State Banner */}
        {(complaint.status === 'Disputed' || complaint.dispute?.isDisputed) && (
          <div className="bg-red-50 rounded-xl border border-red-200 shadow-gov-card p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-red-900">
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                <h2 className="text-[15px] font-semibold">Citizen disputed resolution</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActionTab('update');
                  document.getElementById('action-panel-note')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen work</span>
              </button>
            </div>
            {complaint.dispute?.reason && (
              <p className="text-sm text-red-950 bg-white/80 p-3 rounded-lg border border-red-200">
                "{complaint.dispute.reason}"
              </p>
            )}
            {complaint.dispute?.media && complaint.dispute.media.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {complaint.dispute.media.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxSrc(src)}
                    className="w-16 h-16 rounded-lg border border-red-200 overflow-hidden bg-white cursor-pointer"
                  >
                    <AuthenticatedImage src={src} alt="Dispute proof" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Escalated State Banner */}
        {(complaint.status === 'Escalated' || complaint.escalation?.isEscalated) && (
          <div className="bg-purple-50 rounded-xl border border-purple-200 shadow-gov-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-purple-950">
            <div className="flex items-start gap-2">
              <Flame className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">
                  Escalated to {complaint.escalation?.escalatedTo || 'Senior Cell'}
                </span>
                {complaint.escalation?.escalationReason && (
                  <span className="block text-sm text-purple-900 mt-0.5">
                    {complaint.escalation.escalationReason}
                  </span>
                )}
              </div>
            </div>
            {complaint.escalation?.escalatedAt && (
              <span className="font-mono text-purple-800">
                {new Date(complaint.escalation.escalatedAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </span>
            )}
          </div>
        )}

        {/* Z-order: page content 0 < ActionPanel z-30 < CaseHeader z-40 < modals / bottom sheet / lightbox z-50 */}
        {/* Two-Column Workbench (24px gap, 380px right column) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
          {/* LEFT COLUMN */}
          <div className="order-2 lg:order-1 space-y-5 min-w-0">
            {/* Compact Single-Line Journey (56px) */}
            <CaseJourney complaint={complaint} fastTransition={navDirection !== null} />

            {/* 1. Grievance Card */}
            <section className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-4">
              {/* Structured Metadata Grid ABOVE statement */}
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-3 pb-4 border-b border-slate-200">
                {keyFacts.map((fact) => {
                  const Icon = fact.icon;
                  return (
                    <div key={fact.label} className="min-w-0">
                      <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        {Icon && <Icon className="w-3.5 h-3.5 text-gov-700 shrink-0" />}
                        <span>{fact.label}</span>
                      </dt>
                      <dd
                        className={`mt-0.5 text-xs font-semibold text-navy-900 truncate ${
                          fact.tabular ? 'tabular-nums' : ''
                        }`}
                        title={String(fact.value)}
                      >
                        {fact.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              {/* Lead with Citizen's Own Words (16px quote) + Side-by-Side English Translation */}
              <div
                className={`grid gap-3.5 ${
                  needsTranslation ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <div className="rounded-lg bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Quote className="w-3.5 h-3.5 text-gov-700" />
                    <span>Citizen&apos;s words</span>
                  </div>
                  <blockquote className="text-[15px] text-navy-900 leading-relaxed">
                    &ldquo;{complaint.description}&rdquo;
                  </blockquote>
                </div>

                {needsTranslation && (
                  <div className="rounded-lg bg-gov-50/40 border border-gov-100 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gov-800">
                        <Languages className="w-3.5 h-3.5 text-gov-700" />
                        <span>English translation</span>
                      </span>
                      {!complaint.translatedText && (
                        <button
                          type="button"
                          onClick={handleTranslate}
                          disabled={translating}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-gov-200 bg-white hover:bg-gov-50 text-xs font-semibold text-gov-800 cursor-pointer disabled:opacity-50"
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>{translating ? 'Translating...' : 'Translate'}</span>
                        </button>
                      )}
                    </div>
                    {translateError && <p className="text-xs text-red-700">{translateError}</p>}
                    {complaint.translatedText ? (
                      <p className="text-[15px] text-slate-800 leading-relaxed">
                        {complaint.translatedText}
                      </p>
                    ) : (
                      !translating &&
                      !translateError && (
                        <p className="text-sm text-slate-500">Click Translate to view in English.</p>
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Secondary Collapsible AI-Formalised Statement (collapsed by default) */}
              {hasAiStatement && (
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowFullStatement((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                  >
                    <span>AI-formalised statement</span>
                    {showFullStatement ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {showFullStatement && (
                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                      {rawStatement}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* 2. Evidence: Only shown when citizen attached files (otherwise shown as "None" in Grievance metadata) */}
            {totalEvidence > 0 && (
              <section className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[15px] font-semibold text-navy-900 inline-flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gov-700" />
                    <span>Citizen Evidence</span>
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-gov-50 text-gov-800 text-xs font-mono font-semibold">
                    {totalEvidence}
                  </span>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxSrc(img)}
                        aria-label={`Open evidence photo ${idx + 1}`}
                        className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-gov-600"
                      >
                        <AuthenticatedImage
                          src={img}
                          alt={`Citizen evidence ${idx + 1}`}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-150"
                        />
                      </button>
                    ))}
                  </div>
                )}
                {videos.map((vid, idx) => (
                  <AuthenticatedVideo key={idx} controls className="w-full max-h-56 rounded-lg border border-slate-200" src={vid} />
                ))}
                {audios.map((aud, idx) => (
                  <AuthenticatedAudio key={idx} controls className="w-full h-10" src={aud} />
                ))}
              </section>
            )}

            {/* 3. Who and where */}
            <section
              aria-label="Complainant and location"
              className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-5 md:divide-x md:divide-slate-200"
            >
              <div className="min-w-0">
                <ComplainantCard citizenDetails={complaint.citizenDetails} embedded />
              </div>
              <div className="min-w-0 md:pl-5">
                <LocationCard location={complaint.location} complaintId={complaint.complaintId} embedded />
              </div>
            </section>

            {/* 4. Repeat Issues: slim status row when empty; compact list when populated */}
            {relatedComplaints.length === 0 ? (
              <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>No repeat complaints within 500 m · 90 days</span>
              </div>
            ) : (
              <div className="px-1 space-y-1.5">
                <h2 className="text-xs font-semibold text-slate-600">
                  Repeat issues ({relatedComplaints.length})
                </h2>
                <div className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
                  {relatedComplaints.map((rel) => (
                    <Link
                      key={rel.complaintId}
                      to={`/staff/complaints/${rel.complaintId}`}
                      className="py-2 flex items-center justify-between gap-2 hover:bg-slate-100/70 rounded-lg px-1.5 -mx-1.5 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-mono font-bold text-gov-700 block">
                          {rel.complaintId}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">
                          {rel.distanceMeters}m • {new Date(rel.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <StatusBadge status={rel.status} size="sm" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* 5. Activity Vertical Timeline */}
            <ActivityLog updates={complaint.progressUpdates} newEntryKeys={newEntryKeys} />
          </div>

          {/* RIGHT COLUMN: Sticky ActionPanel only */}
          <aside className="order-1 lg:order-2 lg:sticky lg:top-[calc(var(--case-header-h,56px)+16px)] lg:self-start">
            <ActionPanel
                complaint={complaint}
                activeTab={actionTab}
                onTabChange={setActionTab}
                progressNote={progressNote}
                onProgressNoteChange={(val) => {
                  setProgressNote(val);
                  setDraftSavedAt(val.trim() ? Date.now() : null);
                }}
                progressMediaFiles={progressMediaFiles}
                onProgressMediaChange={setProgressMediaFiles}
                onSubmitProgress={handleAddProgress}
                addingProgress={addingProgress}
                hasUnsavedDraft={Boolean(progressNote.trim())}
                draftSavedAt={draftSavedAt}
                onClearDraft={() => {
                  setProgressNote('');
                  setDraftSavedAt(null);
                  if (draftStorageKey) {
                    try {
                      localStorage.removeItem(draftStorageKey);
                    } catch {}
                  }
                }}
                resolutionText={resolutionText}
                onResolutionTextChange={setResolutionText}
                resolutionFiles={resolutionFiles}
                onResolutionFilesChange={setResolutionFiles}
                onSubmitResolve={handleResolveComplaint}
                resolving={resolving}
                geoStatus={geoStatus}
                geoMessage={geoMessage}
                onRetryGeo={captureProofLocation}
                proofLocation={proofLocation}
                onReopenDisputed={() => setActionTab('update')}
              />
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Action Bar */}
      {!['Resolved', 'Closed'].includes(complaint.status) && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-3 py-2 flex items-center gap-2 shadow-lg pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              setActionTab('update');
              setMobileSheetOpen(true);
            }}
            className="gov-btn-secondary text-xs min-h-[44px] flex-1 rounded-lg cursor-pointer"
          >
            Reply
          </button>
          <button
            type="button"
            onClick={() => {
              setActionTab('resolve');
              setMobileSheetOpen(true);
            }}
            className="gov-btn-success text-xs min-h-[44px] flex-1 rounded-lg cursor-pointer"
          >
            Close the case
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet for ActionPanel (<lg) */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 flex items-end"
          onClick={() => setMobileSheetOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Officer action sheet"
        >
          <div
            className="w-full h-[90dvh] bg-white rounded-t-2xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="py-2 flex items-center justify-center relative border-b border-slate-100 shrink-0">
              <span className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close action panel"
                className="absolute right-3 top-1.5 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ActionPanel
                isSheet
                complaint={complaint}
                activeTab={actionTab}
                onTabChange={setActionTab}
                progressNote={progressNote}
                onProgressNoteChange={(val) => {
                  setProgressNote(val);
                  setDraftSavedAt(val.trim() ? Date.now() : null);
                }}
                progressMediaFiles={progressMediaFiles}
                onProgressMediaChange={setProgressMediaFiles}
                onSubmitProgress={async (e, vis) => {
                  await handleAddProgress(e, vis);
                  setMobileSheetOpen(false);
                }}
                addingProgress={addingProgress}
                hasUnsavedDraft={Boolean(progressNote.trim())}
                draftSavedAt={draftSavedAt}
                onClearDraft={() => {
                  setProgressNote('');
                  setDraftSavedAt(null);
                  if (draftStorageKey) {
                    try {
                      localStorage.removeItem(draftStorageKey);
                    } catch {}
                  }
                }}
                resolutionText={resolutionText}
                onResolutionTextChange={setResolutionText}
                resolutionFiles={resolutionFiles}
                onResolutionFilesChange={setResolutionFiles}
                onSubmitResolve={async (e) => {
                  await handleResolveComplaint(e);
                  setMobileSheetOpen(false);
                }}
                resolving={resolving}
                geoStatus={geoStatus}
                geoMessage={geoMessage}
                onRetryGeo={captureProofLocation}
                proofLocation={proofLocation}
              />
            </div>
          </div>
        </div>
      )}

      {/* Evidence Lightbox with Keyboard Arrows & Esc */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Evidence preview"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {allLightboxImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  const prev = allLightboxImages[(lightboxIdx - 1 + allLightboxImages.length) % allLightboxImages.length];
                  setLightboxSrc(prev);
                }}
                className="absolute left-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  const next = allLightboxImages[(lightboxIdx + 1) % allLightboxImages.length];
                  setLightboxSrc(next);
                }}
                className="absolute right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          <div className="max-w-4xl max-h-[85vh] overflow-hidden rounded-xl" onClick={(e) => e.stopPropagation()}>
            <AuthenticatedImage
              src={lightboxSrc}
              alt="Full evidence preview"
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* Escalation Modal with 2-step Confirmation */}
      {showEscalateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-lg max-w-md w-full p-5 space-y-4 border border-slate-200">
            <div className="flex items-center gap-2 text-purple-700">
              <Flame className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-slate-900">Escalate Grievance to Senior Cell</h3>
            </div>
            <p className="text-xs text-slate-600">
              Escalate to higher engineering or administrative directorate for emergency intervention.
            </p>

            <form onSubmit={handleEscalateComplaint} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Escalation target authority
                </label>
                <input
                  type="text"
                  value={escalatedTo}
                  onChange={(e) => {
                    setConfirmEscalateStep(false);
                    setEscalatedTo(e.target.value);
                  }}
                  className="gov-input text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Directive &amp; reason <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={escalationReason}
                  onChange={(e) => {
                    setConfirmEscalateStep(false);
                    setEscalationReason(e.target.value);
                  }}
                  placeholder="E.g., Requires capital budget approval or specialized heavy machinery..."
                  className="gov-input text-sm"
                />
              </div>

              {confirmEscalateStep ? (
                <div className="p-3 rounded-lg border border-purple-300 bg-purple-50 space-y-2">
                  <p className="text-xs font-medium text-purple-950">
                    Confirm escalating {complaint.complaintId} to {escalatedTo}?
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmEscalateStep(false)}
                      className="gov-btn-secondary text-xs min-h-[36px] px-3 rounded-lg cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={escalating}
                      className="gov-btn-primary bg-purple-700 hover:bg-purple-800 text-xs min-h-[36px] px-3 rounded-lg cursor-pointer"
                    >
                      {escalating ? 'Escalating...' : 'Yes, Escalate'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowEscalateModal(false)}
                    className="gov-btn-secondary text-xs min-h-[36px] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={escalating || !escalationReason.trim()}
                    className="gov-btn-primary bg-purple-700 hover:bg-purple-800 text-xs min-h-[36px] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    Confirm Escalation
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      <RequestInfoModal
        isOpen={showRequestInfoModal}
        onClose={() => setShowRequestInfoModal(false)}
        complaintId={id}
        onSuccess={(updated) => {
          setStaleConflictBanner(null);
          applyComplaintData(updated);
        }}
      />
      </div>
    </>
  );
}
