import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Flame,
  ChevronDown,
  ChevronUp,
  Languages,
  X,
  ArrowRight
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import StatusBadge from '../../components/StatusBadge';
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

  useBodyScrollLock(showEscalateModal || showRequestInfoModal || Boolean(lightboxSrc));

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
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxSrc(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [lightboxSrc]);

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
      <div className="bg-slate-50 min-h-screen">
        <div className="bg-white border-b border-slate-200 h-16 animate-pulse" />
        <div className="max-w-[1200px] mx-auto px-4 py-6 space-y-6 animate-pulse" aria-label="Loading case workbench">
          <div className="h-24 bg-slate-200/70 rounded-lg" />
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
            <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
              <div className="h-20 bg-slate-100 rounded" />
              <div className="h-28 bg-slate-100 rounded" />
            </div>
            <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="h-10 bg-slate-100 rounded" />
              <div className="h-28 bg-slate-100 rounded" />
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

  const updates = complaint.progressUpdates || [];
  const lastStageEntry = [...updates].reverse().find((u) => u.status === complaint.status) || updates[updates.length - 1];
  const daysInStage = lastStageEntry?.timestamp
    ? Math.max(1, Math.ceil((Date.now() - new Date(lastStageEntry.timestamp).getTime()) / 86400000))
    : 1;
  const stageDaysLabel = `${complaint.status} · day ${daysInStage}`;

  const rawStatement =
    complaint.generatedProblemStatement || complaint.aiGeneratedDescription || complaint.description || '';
  const needsTranslation = !isMostlyLatin(complaint.description);
  const sourceLabel = String(complaint.location?.address || '').toLowerCase().includes('voice')
    ? 'Voice helpline'
    : 'Web form';

  const images = complaint.attachments?.images || [];
  const videos = complaint.attachments?.videos || [];
  const audios = complaint.attachments?.audio || [];
  const totalEvidence = images.length + videos.length + audios.length;

  const transitionAnimClass =
    navDirection === 'next' ? 'case-slide-next' : navDirection === 'prev' ? 'case-slide-prev' : '';

  return (
    <div className="bg-slate-50 min-h-screen pb-24 lg:pb-10">
      {isTransitioning && (
        <div className="fixed top-0 inset-x-0 h-0.5 bg-blue-600 z-50 animate-pulse" aria-hidden="true" />
      )}

      {/* Sticky Case Bar (~64px) */}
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
        scrolledPastJourney={scrolledPastJourney}
        stageDaysLabel={stageDaysLabel}
      />

      <main
        key={complaint.complaintId}
        className={`max-w-[1200px] mx-auto px-4 pt-4 space-y-4 transition-opacity duration-200 ${transitionAnimClass} ${
          isTransitioning ? 'opacity-75' : 'opacity-100'
        } ${remoteFlash ? 'case-flash' : ''}`}
      >
        {/* Stale / Remote Change Banner */}
        {staleConflictBanner && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-300 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950"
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
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-blue-950">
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

        {/* Journey (no boxes, ~96px) */}
        <CaseJourney
          complaint={complaint}
          fastTransition={navDirection !== null}
          onVisibilityChange={setScrolledPastJourney}
        />

        {/* Two-Column Workbench (Left flexible, Right 380px sticky) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
          {/* LEFT COLUMN (order-2 on mobile so ActionPanel comes first on mobile) */}
          <div className="order-2 lg:order-1 space-y-4 min-w-0">
            {/* Prominent Disputed Banner if Disputed */}
            {(complaint.status === 'Disputed' || complaint.dispute?.isDisputed) && (
              <div className="bg-red-50 rounded-lg border border-red-200 p-4 space-y-2">
                <div className="flex items-center gap-2 text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                  <h2 className="text-sm font-semibold">Citizen disputed resolution</h2>
                </div>
                {complaint.dispute?.reason && (
                  <p className="text-sm text-red-950 max-w-prose">"{complaint.dispute.reason}"</p>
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

            {/* 1. Grievance Card */}
            <section className="bg-white rounded-lg border border-slate-200 p-4 space-y-4">
              {/* AI Statement (clamped to 3 lines) */}
              <div className="space-y-1.5">
                <h2 className="text-sm font-semibold text-slate-900">Grievance statement</h2>
                <p
                  className={`text-sm text-slate-800 leading-relaxed max-w-[70ch] ${
                    showFullStatement ? '' : 'line-clamp-3'
                  }`}
                >
                  {rawStatement}
                </p>
                {rawStatement.length > 180 && (
                  <button
                    type="button"
                    onClick={() => setShowFullStatement((s) => !s)}
                    className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    {showFullStatement ? 'Show less' : 'Show full statement'}
                  </button>
                )}
              </div>

              {/* Citizen's words & English translation (2 cols when non-English, else full width) */}
              {complaint.description && (
                <div
                  className={`pt-3 border-t border-slate-200 grid gap-4 ${
                    needsTranslation ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-slate-600 block">Citizen&apos;s words</span>
                    <p className="text-sm text-slate-800 leading-relaxed max-w-[70ch]">
                      "{complaint.description}"
                    </p>
                  </div>

                  {needsTranslation && (
                    <div className="space-y-1.5 md:border-l md:border-slate-200 md:pl-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600">English translation</span>
                        {!complaint.translatedText && (
                          <button
                            type="button"
                            onClick={handleTranslate}
                            disabled={translating}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer disabled:opacity-50"
                          >
                            <Languages className="w-3.5 h-3.5" />
                            <span>{translating ? 'Translating...' : 'Translate to English'}</span>
                          </button>
                        )}
                      </div>
                      {translateError && <p className="text-xs text-red-700">{translateError}</p>}
                      {complaint.translatedText ? (
                        <p className="text-sm text-slate-900 leading-relaxed max-w-[70ch]">
                          {complaint.translatedText}
                        </p>
                      ) : (
                        !translating &&
                        !translateError && (
                          <p className="text-xs text-slate-500">Click Translate to English to view.</p>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Compact 2x3 Facts Grid (no repeated dept/category) */}
              <dl className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-600">Submitted</dt>
                  <dd className="font-mono text-slate-900 mt-0.5">{formattedDate}</dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-600">Source</dt>
                  <dd className="text-slate-900 mt-0.5">{sourceLabel}</dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-600">Evidence</dt>
                  <dd className="text-slate-900 mt-0.5">
                    {totalEvidence === 0
                      ? 'None'
                      : `${images.length} photo, ${videos.length} video, ${audios.length} audio`}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-600 flex items-center justify-between gap-2">
                    <span>AI triage</span>
                    <button
                      type="button"
                      onClick={() => setShowAiDetails((s) => !s)}
                      className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Details</span>
                      {showAiDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </dt>
                  <dd className="text-slate-900 mt-0.5">
                    {complaint.aiAnalysis?.predictedCategory || complaint.category} ·{' '}
                    {complaint.aiAnalysis?.predictedUrgency || complaint.urgency} ·{' '}
                    <span className="font-mono">
                      {Math.round((complaint.aiAnalysis?.confidence || 0.92) * 100)}%
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-600">Location</dt>
                  <dd className="text-slate-900 mt-0.5">{complaint.location?.address || 'Not specified'}</dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-600">Reference</dt>
                  <dd className="font-mono text-slate-900 mt-0.5">
                    {complaint.department?.code || '—'}
                  </dd>
                </div>
              </dl>

              {showAiDetails && (
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                  {complaint.aiAnalysis?.detectedObjects?.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {complaint.aiAnalysis.detectedObjects.map((obj, oIdx) => (
                        <span
                          key={oIdx}
                          className="px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 font-mono"
                        >
                          {obj.label} ({Math.round(obj.confidence * 100)}%)
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span>No detected vision objects recorded.</span>
                  )}
                </div>
              )}
            </section>

            {/* 2. Evidence Gallery (only rendered when there is evidence) */}
            {totalEvidence > 0 && (
              <section className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <h2 className="text-sm font-semibold text-slate-900">Citizen evidence</h2>
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxSrc(img)}
                        aria-label={`Open evidence photo ${idx + 1}`}
                        className="w-20 h-20 rounded-lg border border-slate-200 overflow-hidden bg-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <AuthenticatedImage
                          src={img}
                          alt={`Citizen evidence ${idx + 1}`}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                )}
                {videos.map((vid, idx) => (
                  <AuthenticatedVideo key={idx} controls className="w-full max-h-56 rounded-lg border border-slate-200" src={vid} />
                ))}
                {audios.map((aud, idx) => (
                  <AuthenticatedAudio key={idx} controls className="w-full h-9" src={aud} />
                ))}
              </section>
            )}

            {/* 3. Activity */}
            <ActivityLog updates={complaint.progressUpdates} newEntryKeys={newEntryKeys} />
          </div>

          {/* RIGHT COLUMN: Single sticky stack (order-1 on mobile for ActionPanel visibility) */}
          <aside className="order-1 lg:order-2 space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-96px)] lg:overflow-y-auto">
            <ActionPanel
              complaint={complaint}
              activeTab={actionTab}
              onTabChange={setActionTab}
              progressNote={progressNote}
              onProgressNoteChange={setProgressNote}
              progressMediaFiles={progressMediaFiles}
              onProgressMediaChange={setProgressMediaFiles}
              onSubmitProgress={handleAddProgress}
              addingProgress={addingProgress}
              hasUnsavedDraft={Boolean(progressNote.trim())}
              onClearDraft={() => {
                setProgressNote('');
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
            />

            <ComplainantCard citizenDetails={complaint.citizenDetails} />

            <LocationCard location={complaint.location} complaintId={complaint.complaintId} />

            {/* Repeat Issues (one-line row when empty; expands when populated) */}
            <div className="bg-white rounded-lg border border-slate-200 p-4">
              {relatedComplaints.length === 0 ? (
                <p className="text-xs text-slate-600">No repeat complaints nearby, 90 days</p>
              ) : (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Repeat issues nearby ({relatedComplaints.length})
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {relatedComplaints.map((rel) => (
                      <Link
                        key={rel.complaintId}
                        to={`/staff/complaints/${rel.complaintId}`}
                        className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 rounded px-1 -mx-1"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-mono font-bold text-blue-700 block">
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
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Bottom Action Bar */}
      {!['Resolved', 'Closed'].includes(complaint.status) && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-4 py-2 flex items-center gap-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setActionTab('update');
              document.getElementById('action-panel-note')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="gov-btn-secondary text-xs min-h-[38px] flex-1 rounded-lg cursor-pointer"
          >
            Add note
          </button>
          <button
            type="button"
            onClick={() => {
              setActionTab('resolve');
              document.getElementById('resolution-details')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            className="gov-btn-success text-xs min-h-[38px] flex-1 rounded-lg cursor-pointer"
          >
            Mark Resolved
          </button>
        </div>
      )}

      {/* Evidence Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Evidence preview"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl max-h-[85vh] overflow-hidden rounded-lg" onClick={(e) => e.stopPropagation()}>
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
  );
}
