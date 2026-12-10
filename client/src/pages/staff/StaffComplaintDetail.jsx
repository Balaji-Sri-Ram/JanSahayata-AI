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
  RotateCcw,
  Copy,
  Check,
  Keyboard,
  CheckCircle2,
  Circle,
  ArrowRightLeft,
  Link2
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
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
import SlaClock from '../../components/case/SlaClock';
import CaseJourney from '../../components/case/CaseJourney';
import ActionPanel from '../../components/case/ActionPanel';
import ActivityLog from '../../components/case/ActivityLog';
import LocationCard from '../../components/case/LocationCard';
import ComplainantCard from '../../components/case/ComplainantCard';
import CaseDossierPrint from '../../components/case/CaseDossierPrint';

const QUEUE_STORAGE_KEY = 'jansahayata_staff_queue_ids';

const DEPARTMENTS_LIST = [
  { id: 'railway', name: 'Railway Department' },
  { id: 'municipality', name: 'Municipal Corporation' },
  { id: 'water_supply', name: 'Water Supply & Sewerage' },
  { id: 'roads_infra', name: 'Roads & Infrastructure (PWD)' },
  { id: 'electricity', name: 'Electricity Board (DISCOM)' },
  { id: 'health_sanitation', name: 'Public Health & Sanitation' },
  { id: 'education', name: 'Department of Education' },
  { id: 'public_transport', name: 'State Public Transport (RTC / Metro)' },
  { id: 'police', name: 'Police Department' },
  { id: 'other_services', name: 'Other Government Services' },
];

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
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [navDirection, setNavDirection] = useState(null);
  const [error, setError] = useState(null);
  const [transferNotice, setTransferNotice] = useState(null);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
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
  const [pendingNav, setPendingNav] = useState(null);

  // AI Draft & Department Transfer
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferDeptId, setTransferDeptId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [linkDuplicateId, setLinkDuplicateId] = useState('');
  const [linkingDuplicate, setLinkingDuplicate] = useState(false);

  useBodyScrollLock(showEscalateModal || showRequestInfoModal || showTransferModal || Boolean(pendingNav) || Boolean(lightboxSrc) || mobileSheetOpen);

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
      setTransferNotice(null);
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
      if (err.response?.status === 403 && err.response?.data?.transferApproved) {
        complaintCacheRef.current.delete(id);
        setComplaint(null);
        // Remove transferred complaint from local queue so it never appears in Prev/Next navigation
        let nextValidId = null;
        try {
          const raw = sessionStorage.getItem(QUEUE_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const curIdx = parsed.indexOf(id);
              const cleaned = parsed.filter((qid) => qid !== id);
              sessionStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(cleaned));
              setQueueIds(cleaned);
              if (curIdx !== -1 && cleaned.length > 0) {
                nextValidId = cleaned[Math.min(curIdx, cleaned.length - 1)];
              }
            }
          }
        } catch {
          // ignore storage errors
        }
        const info = err.response.data.transferInfo || {};
        toast.info(
          err.response?.data?.message ||
            `${id} was transferred to ${info.toDepartment || 'another department'}.`
        );
        navigate(nextValidId ? `/staff/complaints/${nextValidId}` : '/staff/complaints', { replace: true });
        return;
      } else if (isManualSync) {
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
    if (hasUnsavedText) {
      setPendingNav({ targetId, dir });
      return;
    }
    setNavDirection(dir);
    navigate(`/staff/complaints/${targetId}`);
  }, [hasUnsavedText, navigate]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && pendingNav) {
        setPendingNav(null);
        return;
      }
      if (e.key === 'Escape' && showShortcutsModal) {
        setShowShortcutsModal(false);
        return;
      }
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === 'j' || e.key === 'J' || (e.key === 'ArrowLeft' && !lightboxSrc && !showShortcutsModal && !showEscalateModal && !showRequestInfoModal)) && prevId) {
        if (e.key === 'ArrowLeft') e.preventDefault();
        handleNavigateComplaint(prevId, 'prev');
      } else if ((e.key === 'k' || e.key === 'K' || (e.key === 'ArrowRight' && !lightboxSrc && !showShortcutsModal && !showEscalateModal && !showRequestInfoModal)) && nextId) {
        if (e.key === 'ArrowRight') e.preventDefault();
        handleNavigateComplaint(nextId, 'next');
      }
      else if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((s) => !s);
      } else if ((e.key === 'p' || e.key === 'P') && complaint) {
        e.preventDefault();
        window.print();
      } else if ((e.key === 'r' || e.key === 'R') && complaint && !['Resolved', 'Closed'].includes(complaint.status)) {
        e.preventDefault();
        setActionTab('resolve');
      } else if ((e.key === 'i' || e.key === 'I') && complaint && !['Resolved', 'Closed', 'Awaiting Citizen'].includes(complaint.status)) {
        e.preventDefault();
        setShowRequestInfoModal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prevId, nextId, handleNavigateComplaint, showShortcutsModal, showEscalateModal, showRequestInfoModal, lightboxSrc, complaint]);

  // Block background page scroll while any modal/lightbox is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(
      showShortcutsModal || showEscalateModal || showRequestInfoModal || lightboxSrc || pendingNav
    );
    if (!isAnyModalOpen) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [showShortcutsModal, showEscalateModal, showRequestInfoModal, lightboxSrc, pendingNav]);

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

  const handleCopyQuote = async (text, which) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuote(which);
      toast.success('Text copied to clipboard', { title: 'Copied' });
      setTimeout(() => setCopiedQuote(null), 1600);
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

  const handleGenerateAiDraft = async (draftType = 'reply') => {
    try {
      setGeneratingDraft(true);
      const res = await staffApi.generateAiDraft(id, draftType);
      const draft = res.data?.data?.draft;
      if (draft) {
        toast.success(
          res.data?.data?.fallback
            ? 'Smart draft generated (template).'
            : 'AI draft generated.'
        );
        return draft;
      }
      return '';
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate AI draft.');
      return '';
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferDeptId) {
      toast.warning('Please select a target department.');
      return;
    }
    if (!transferReason.trim()) {
      toast.warning('Please provide a reason for transferring this complaint.');
      return;
    }
    try {
      setTransferring(true);
      selfMutatedRef.current = true;
      const res = await staffApi.transferComplaint(id, {
        departmentId: transferDeptId,
        reason: transferReason.trim(),
      });
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        setShowTransferModal(false);
        setTransferDeptId('');
        setTransferReason('');
        toast.success(res.data?.message || 'Complaint transferred to new department.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to transfer complaint.');
    } finally {
      setTransferring(false);
    }
  };

  const linkDuplicateById = async (rawId) => {
    const targetId = String(rawId || '').trim().toUpperCase();
    if (!targetId) {
      toast.warning('Enter a duplicate complaint ID (e.g., JNS-2026-000012).');
      return;
    }
    try {
      setLinkingDuplicate(true);
      selfMutatedRef.current = true;
      const res = await staffApi.linkDuplicateComplaint(id, targetId);
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        setLinkDuplicateId('');
        toast.success(res.data.message || `Linked ${targetId} to this case.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to link duplicate complaint.');
    } finally {
      setLinkingDuplicate(false);
    }
  };

  const handleLinkDuplicate = async (e) => {
    e.preventDefault();
    await linkDuplicateById(linkDuplicateId);
  };

  const handleUnlinkDuplicate = async (childId) => {
    try {
      setLinkingDuplicate(true);
      selfMutatedRef.current = true;
      const res = await staffApi.unlinkDuplicateComplaint(id, childId);
      if (res.data?.success) {
        setStaleConflictBanner(null);
        applyComplaintData(res.data.data);
        toast.success(res.data.message || `Unlinked ${childId}.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unlink duplicate complaint.');
    } finally {
      setLinkingDuplicate(false);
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
    if (transferNotice) {
      return (
        <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-xl border border-emerald-200 shadow-gov-card text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Transfer Confirmed
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Department Transfer Approved by Super Admin
            </h2>
          </div>
          <p className="text-sm text-slate-700">
            Grievance <strong className="font-mono text-slate-900">{transferNotice.complaintId || id}</strong> has been moved from{' '}
            <strong>{transferNotice.fromDepartment}</strong> to{' '}
            <strong className="text-indigo-700">{transferNotice.toDepartment}</strong>.
          </p>
          <p className="text-xs text-slate-500">
            Approved by <strong>{transferNotice.reviewedByName || 'Super Admin'}</strong>
            {transferNotice.reviewedAt
              ? ` on ${new Date(transferNotice.reviewedAt).toLocaleString('en-IN')}`
              : ''}
            . It is now in the {transferNotice.toDepartment} queue.
          </p>
          <div className="pt-2">
            <Link to="/staff/complaints" className="gov-btn-primary text-xs inline-flex">
              Return to Department Inbox
            </Link>
          </div>
        </div>
      );
    }

    const isDeptForbidden = String(error || '').toLowerCase().includes('forbidden');
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-xl border border-slate-200 shadow-gov-card text-center space-y-4">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
            isDeptForbidden ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {isDeptForbidden ? <Building2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {isDeptForbidden ? 'Grievance Outside Your Department' : 'Access Restricted / Not Found'}
        </h2>
        <p className="text-sm text-slate-600">
          {String(error || '').replace(/^Forbidden:\s*/i, '')}
        </p>
        {isDeptForbidden && (
          <p className="text-xs text-slate-500">
            This case is managed by the assigned department&apos;s officers or a Super Admin (for example, after an approved department transfer).
          </p>
        )}
        <div className="pt-1">
          <Link to="/staff/complaints" className="gov-btn-primary text-xs inline-flex">
            Return to Department Inbox
          </Link>
        </div>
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
        onOpenTransfer={() => {
          if (complaint.pendingTransfer?.status === 'PENDING') {
            toast.info(`Transfer to ${complaint.pendingTransfer.toDepartment?.name || 'another department'} is already awaiting Super Admin approval.`);
            return;
          }
          setTransferDeptId('');
          setTransferReason('');
          setShowTransferModal(true);
        }}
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
        onOpenShortcuts={() => setShowShortcutsModal(true)}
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

        {/* Pending Transfer Approval Banner */}
        {complaint.pendingTransfer?.status === 'PENDING' && (
          <div className="bg-amber-50 rounded-xl border border-amber-200 shadow-gov-card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div className="flex items-start gap-2">
              <ArrowRightLeft className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">
                  Transfer to {complaint.pendingTransfer.toDepartment?.name} awaiting Super Admin approval
                </span>
                {complaint.pendingTransfer.reason && (
                  <span className="block text-amber-900 mt-0.5">
                    Reason: {complaint.pendingTransfer.reason}
                  </span>
                )}
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-bold uppercase tracking-wider text-amber-900">
              Pending Approval
            </span>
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

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] font-medium text-slate-500">SLA Deadline</span>
                <SlaClock slaDueAt={complaint.slaDueAt} status={complaint.status} />
              </div>

              {/* Lead with Citizen's Own Words (16px quote) + Side-by-Side English Translation */}
              <div
                className={`grid gap-3.5 ${
                  needsTranslation ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <div className="rounded-lg bg-slate-50/80 border border-slate-200/80 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <Quote className="w-3.5 h-3.5 text-gov-700" />
                      <span>Citizen&apos;s words</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyQuote(complaint.description, 'original')}
                      title="Copy original text"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-slate-500 hover:text-navy-900 hover:bg-slate-200/60 cursor-pointer"
                    >
                      {copiedQuote === 'original' ? (
                        <Check className="w-3 h-3 text-tiranga-green" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedQuote === 'original' ? 'Copied' : 'Copy'}</span>
                    </button>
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
                      {complaint.translatedText ? (
                        <button
                          type="button"
                          onClick={() => handleCopyQuote(complaint.translatedText, 'translated')}
                          title="Copy English translation"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-gov-700 hover:text-gov-900 hover:bg-gov-100/70 cursor-pointer"
                        >
                          {copiedQuote === 'translated' ? (
                            <Check className="w-3 h-3 text-tiranga-green" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedQuote === 'translated' ? 'Copied' : 'Copy'}</span>
                        </button>
                      ) : (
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

              {/* Secondary Collapsible AI-Formalised Statement & AI Triage Insights */}
              {(hasAiStatement || hasConfidence || complaint.aiAnalysis?.summary) && (
                <div className="pt-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {hasAiStatement && (
                      <button
                        type="button"
                        onClick={() => setShowFullStatement((s) => !s)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                      >
                        <span>AI-formalised statement</span>
                        {showFullStatement ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}

                    {(hasConfidence || complaint.aiAnalysis?.summary || complaint.aiAnalysis?.predictedCategory) && (
                      <button
                        type="button"
                        onClick={() => setShowAiDetails((s) => !s)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gov-200 bg-gov-50/70 hover:bg-gov-100/70 text-xs font-medium text-gov-900 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-gov-700" />
                        <span>
                          AI Triage{hasConfidence ? ` · ${confidencePct}%` : ''}
                        </span>
                        {showAiDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {showFullStatement && hasAiStatement && (
                    <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                      {rawStatement}
                    </p>
                  )}

                  {showAiDetails && (
                    <div className="rounded-lg border border-gov-200 bg-gov-50/40 p-3.5 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-navy-900 inline-flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-gov-700" />
                          <span>Automated Triage Breakdown</span>
                        </span>
                        {complaint.aiAnalysis?.modelVersion && (
                          <span className="font-mono text-[11px] text-slate-500">
                            {complaint.aiAnalysis.modelVersion}
                          </span>
                        )}
                      </div>

                      {hasConfidence && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-600 font-medium">Classification confidence</span>
                            <span className="font-mono font-bold text-navy-900">{confidencePct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                confidencePct >= 80
                                  ? 'bg-emerald-600'
                                  : confidencePct >= 50
                                  ? 'bg-amber-500'
                                  : 'bg-slate-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(0, confidencePct))}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                        {complaint.aiAnalysis?.predictedCategory && (
                          <div className="bg-white rounded-md border border-slate-200 px-2.5 py-1.5">
                            <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                              Predicted category
                            </span>
                            <span className="font-semibold text-navy-900">
                              {complaint.aiAnalysis.predictedCategory}
                            </span>
                          </div>
                        )}
                        {complaint.aiAnalysis?.predictedUrgency && (
                          <div className="bg-white rounded-md border border-slate-200 px-2.5 py-1.5">
                            <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-medium">
                              Predicted urgency
                            </span>
                            <span className="font-semibold text-navy-900">
                              {complaint.aiAnalysis.predictedUrgency}
                            </span>
                          </div>
                        )}
                      </div>

                      {complaint.aiAnalysis?.summary && (
                        <p className="text-slate-700 leading-relaxed bg-white rounded-md border border-slate-200 px-2.5 py-2">
                          {complaint.aiAnalysis.summary}
                        </p>
                      )}

                      {complaint.aiAnalysis?.detectedObjects?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {complaint.aiAnalysis.detectedObjects.map((obj, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                            >
                              {obj.label || obj.name || String(obj)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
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

            {/* 4. Repeat Issues: slim status row when empty; clean card with 1-click Link when populated */}
            {relatedComplaints.length === 0 ? (
              <div className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-2.5 flex items-center gap-2 text-xs text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>No repeat complaints within 500 m · 90 days</span>
              </div>
            ) : (
              <section className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                    <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Repeat Issues Nearby
                    </h2>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                    {relatedComplaints.length} within 500m
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {relatedComplaints.map((rel) => {
                    const isAlreadyLinked = Array.isArray(complaint.linkedChildIds) && complaint.linkedChildIds.includes(rel.complaintId);
                    const canQuickLink =
                      !complaint.parentComplaintId &&
                      !['Resolved', 'Closed'].includes(complaint.status) &&
                      !['Resolved', 'Closed'].includes(rel.status) &&
                      !isAlreadyLinked;

                    return (
                      <div
                        key={rel.complaintId}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/70 rounded-lg px-2 -mx-2 transition-colors"
                      >
                        <Link
                          to={`/staff/complaints/${rel.complaintId}`}
                          className="min-w-0 flex-1 group"
                        >
                          <span className="text-xs font-mono font-bold text-gov-700 group-hover:underline block">
                            {rel.complaintId}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {rel.distanceMeters}m away • {new Date(rel.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </Link>
                        <div className="flex items-center gap-2 shrink-0">
                          <StatusBadge status={rel.status} size="sm" />
                          {isAlreadyLinked ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                                <Check className="w-3 h-3" /> Linked
                              </span>
                              {!['Resolved', 'Closed'].includes(complaint.status) && (
                                <button
                                  type="button"
                                  disabled={linkingDuplicate}
                                  onClick={() => handleUnlinkDuplicate(rel.complaintId)}
                                  title={`Unlink ${rel.complaintId} from this case`}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50"
                                >
                                  <X className="w-3 h-3" />
                                  <span>Unlink</span>
                                </button>
                              )}
                            </div>
                          ) : canQuickLink && (
                            <button
                              type="button"
                              disabled={linkingDuplicate}
                              onClick={() => linkDuplicateById(rel.complaintId)}
                              title={`Link ${rel.complaintId} as a duplicate of this case`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50"
                            >
                              <Link2 className="w-3 h-3" />
                              <span>Link</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 4b. Linked Duplicate Cases (Parent-Child Merge) */}
            <section className="bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <Link2 className="w-4 h-4 text-indigo-700 mt-0.5 shrink-0" />
                  <div>
                    <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Linked Duplicate Cases
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Linked duplicates auto-resolve with this primary case when closed.
                    </p>
                  </div>
                </div>
                {Array.isArray(complaint.linkedChildIds) && complaint.linkedChildIds.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold shrink-0">
                    {complaint.linkedChildIds.length} linked
                  </span>
                )}
              </div>

              {complaint.parentComplaintId && (
                <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-center justify-between gap-2">
                  <span>
                    Linked as duplicate of primary case{' '}
                    <strong className="font-mono">{complaint.parentComplaintId}</strong>
                  </span>
                  <Link
                    to={`/staff/complaints/${complaint.parentComplaintId}`}
                    className="font-semibold text-indigo-700 hover:underline shrink-0"
                  >
                    Open Primary →
                  </Link>
                </div>
              )}

              {Array.isArray(complaint.linkedChildIds) && complaint.linkedChildIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {complaint.linkedChildIds.map((childId) => (
                    <div
                      key={childId}
                      className="inline-flex items-center rounded-md bg-indigo-50/70 border border-indigo-200 overflow-hidden"
                    >
                      <Link
                        to={`/staff/complaints/${childId}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 hover:bg-indigo-100 font-mono text-[11px] font-semibold text-indigo-900 transition-colors"
                      >
                        <Link2 className="w-3 h-3 text-indigo-600" />
                        <span>{childId}</span>
                      </Link>
                      {!['Resolved', 'Closed'].includes(complaint.status) && (
                        <button
                          type="button"
                          disabled={linkingDuplicate}
                          onClick={() => handleUnlinkDuplicate(childId)}
                          title={`Unlink ${childId}`}
                          aria-label={`Unlink ${childId}`}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50/60 hover:bg-red-100 border-l border-indigo-200 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <X className="w-3 h-3" />
                          <span>Unlink</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!complaint.parentComplaintId && !['Resolved', 'Closed'].includes(complaint.status) && (
                <form onSubmit={handleLinkDuplicate} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={linkDuplicateId}
                    onChange={(e) => setLinkDuplicateId(e.target.value)}
                    placeholder="Or enter another ID (e.g. JNS-2026-000012)"
                    className="gov-input text-xs py-2 flex-1 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={linkingDuplicate || !linkDuplicateId.trim()}
                    className="gov-btn-primary bg-indigo-600 hover:bg-indigo-700 text-xs py-2 px-3.5 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {linkingDuplicate ? 'Linking...' : 'Link Duplicate'}
                  </button>
                </form>
              )}
            </section>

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
                onGenerateAiDraft={handleGenerateAiDraft}
                generatingDraft={generatingDraft}
              />

            {/* Pre-Closure Case Readiness Checklist */}
            {!['Resolved', 'Closed'].includes(complaint.status) && (() => {
              const isAcceptedOrActive = complaint.status !== 'Submitted';
              const hasOfficerUpdate = (complaint.progressUpdates || []).some(
                (u) => u.officer?.role && u.officer.role !== 'Citizen'
              );
              const hasLocation = Boolean(complaint.location?.address);
              const hasSla = Boolean(complaint.slaDueAt);
              const slaOverdue = hasSla && new Date(complaint.slaDueAt).getTime() < Date.now();
              const checks = [
                { label: 'Case accepted / under review', done: isAcceptedOrActive },
                {
                  label: 'Officer update logged',
                  done: hasOfficerUpdate,
                  action: !hasOfficerUpdate
                    ? () => {
                        setActionTab('update');
                        document.getElementById('action-panel-note')?.focus();
                      }
                    : null
                },
                { label: 'Incident location verified', done: hasLocation },
                {
                  label: !hasSla ? 'SLA not set' : slaOverdue ? 'SLA overdue' : 'Within SLA target',
                  done: hasSla && !slaOverdue
                }
              ];
              const doneCount = checks.filter((c) => c.done).length;
              return (
                <div className="mt-3 bg-white rounded-xl border border-slate-200 shadow-gov-card p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy-900">Case Readiness</span>
                    <span className="font-mono text-[11px] font-semibold text-slate-600">
                      {doneCount}/{checks.length}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {checks.map((c) => (
                      <li key={c.label} className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 ${c.done ? 'text-slate-700' : 'text-slate-500'}`}>
                          {c.done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-tiranga-green shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          )}
                          <span>{c.label}</span>
                        </span>
                        {c.action && (
                          <button
                            type="button"
                            onClick={c.action}
                            className="text-[11px] font-semibold text-gov-700 hover:underline cursor-pointer"
                          >
                            Log update
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })()}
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
                onGenerateAiDraft={handleGenerateAiDraft}
                generatingDraft={generatingDraft}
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

      {/* Department Transfer Modal */}
      {showTransferModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-modal-title"
          onClick={() => setShowTransferModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-navy-900">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="transfer-modal-title" className="text-sm font-bold text-navy-900">
                    Transfer Department
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Reassign this case to the responsible department
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                aria-label="Close transfer modal"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Department
                </label>
                <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 font-medium">
                  {complaint.department?.name || complaint.department?.id || 'Unassigned'}
                </div>
              </div>

              <div>
                <label htmlFor="transfer-dept-select" className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Department *
                </label>
                <select
                  id="transfer-dept-select"
                  value={transferDeptId}
                  onChange={(e) => setTransferDeptId(e.target.value)}
                  className="gov-input text-xs py-2"
                  required
                >
                  <option value="">Select department...</option>
                  {DEPARTMENTS_LIST.filter((d) => d.id !== complaint.department?.id).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="transfer-reason-input" className="block text-xs font-semibold text-slate-700 mb-1">
                  Transfer Reason *
                </label>
                <textarea
                  id="transfer-reason-input"
                  rows={3}
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g., Issue pertains to underground water mains rather than PWD road surface."
                  className="gov-input text-xs py-2 resize-y"
                  required
                />
              </div>

              {!isSuperAdmin && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                  Transfer requests require <strong>Super Admin approval</strong> before the case is reassigned to the target department.
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="gov-btn-secondary text-xs min-h-[36px] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferring || !transferDeptId || !transferReason.trim()}
                  className="gov-btn-primary bg-indigo-600 hover:bg-indigo-700 text-xs min-h-[36px] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {transferring
                    ? 'Submitting...'
                    : isSuperAdmin
                    ? 'Confirm Transfer'
                    : 'Request Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingNav && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsent-nav-title"
          onClick={() => setPendingNav(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 id="unsent-nav-title" className="text-base font-semibold text-navy-900">
                  Unsent notes in composer
                </h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  You have unsent notes for this complaint. Leave this complaint anyway?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingNav(null)}
                className="px-4 h-10 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                Stay on case
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingNav;
                  setPendingNav(null);
                  setNavDirection(target.dir);
                  navigate(`/staff/complaints/${target.targetId}`);
                }}
                className="px-4 h-10 rounded-lg bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
              >
                Leave complaint
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal (?) */}
      {showShortcutsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard shortcuts"
          onClick={() => setShowShortcutsModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2 text-navy-900">
                <Keyboard className="w-4 h-4 text-gov-700" />
                <h3 className="text-sm font-semibold">Workbench Shortcuts</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcutsModal(false)}
                aria-label="Close shortcuts"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs">
              {[
                { key: 'J / K or ← / →', desc: 'Previous / next complaint in queue' },
                { key: '/', desc: 'Focus reply composer' },
                { key: 'Ctrl/⌘ + Enter', desc: 'Send update / note' },
                { key: 'R', desc: 'Open Close the case tab' },
                { key: 'I', desc: 'Request info from citizen' },
                { key: 'P', desc: 'Print / save Case Dossier PDF' },
                { key: '?', desc: 'Toggle this shortcuts panel' },
              ].map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-3">
                  <span className="text-slate-600">{item.desc}</span>
                  <kbd className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 font-mono text-[11px] font-semibold text-navy-900 shrink-0">
                    {item.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
