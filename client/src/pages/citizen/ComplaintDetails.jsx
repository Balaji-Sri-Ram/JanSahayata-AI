import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  CheckCircle2, 
  AlertTriangle, 
  MapPin, 
  Shield, 
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCheck,
  User,
  Pencil,
  Trash2,
  X,
  Copy,
  Share2,
  Printer,
  Star,
  ArrowUpCircle,
  RotateCcw,
  MessageCircle
} from 'lucide-react';
import { citizenApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import SlaBadge from '../../components/SlaBadge';
import OfficialGrievanceReceipt from '../../components/OfficialGrievanceReceipt';
import Timeline from '../../components/Timeline';
import CitizenInfoRequestBanner from '../../components/CitizenInfoRequestBanner';
import ProofVerificationBadge from '../../components/ProofVerificationBadge';
import GrievanceQrPass from '../../components/GrievanceQrPass';
import { AuthenticatedAudio, AuthenticatedImage, AuthenticatedMediaLink } from '../../components/AuthenticatedMedia';

const FALLBACK_CATEGORIES = [
  'Pothole / Road Damage',
  'Garbage / Waste',
  'Water Leakage',
  'Broken Streetlight',
  'Drainage Problem',
  'Railway Infrastructure Damage',
  'Station Cleanliness',
  'Track / Railway Area Issue',
  'Passenger Facility Problem',
  'Coach Cleanliness & Bio-Toilet',
  'Other'
];

export default function ComplaintDetails() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isSuperAdmin } = useAuth();
  const toast = useToast();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Verification & Dispute States
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [rating, setRating] = useState(5);
  const [verifying, setVerifying] = useState(false);
  const [escalating, setEscalating] = useState(false);

  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeMedia, setDisputeMedia] = useState([]);
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);
  const [disputing, setDisputing] = useState(false);

  // Pre-Accepted Edit & Delete States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editUrgency, setEditUrgency] = useState('Medium');
  const [editAddress, setEditAddress] = useState('');
  const [categoryOptions, setCategoryOptions] = useState(FALLBACK_CATEGORIES);
  const [savingEdit, setSavingEdit] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useBodyScrollLock(showShareModal);

  useEffect(() => {
    if (!showShareModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowShareModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showShareModal]);

  useEffect(() => {
    if (!complaint?.complaintId) return;
    try {
      const prev = JSON.parse(localStorage.getItem('jansahayata_recent_tracks') || '[]');
      const updated = [complaint.complaintId, ...prev.filter((x) => x !== complaint.complaintId)].slice(0, 5);
      localStorage.setItem('jansahayata_recent_tracks', JSON.stringify(updated));
    } catch {}
  }, [complaint?.complaintId]);

  const handleCopyId = async () => {
    if (!complaint?.complaintId) return;
    try {
      await navigator.clipboard.writeText(complaint.complaintId);
    } catch {}
    setCopiedId(true);
    toast.success(`Copied ${complaint.complaintId}`, { title: 'Copied' });
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleShareLink = () => {
    if (!complaint?.complaintId) return;
    setShowShareModal(true);
  };

  const handleCopyShareUrl = async () => {
    if (!complaint?.complaintId) return;
    const shareUrl = `${window.location.origin}/complaint/${complaint.complaintId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Tracking link copied to clipboard!', { title: 'Link Copied' });
    } catch {}
  };

  const handleNativeShare = async () => {
    if (!complaint?.complaintId || !navigator.share) return;
    const shareUrl = `${window.location.origin}/complaint/${complaint.complaintId}`;
    try {
      await navigator.share({ title: `JanSahayata ${complaint.complaintId}`, url: shareUrl });
    } catch {}
  };

  useEffect(() => {
    fetchComplaintDetails();
  }, [id]);

  useEffect(() => {
    if (!loading && complaint && searchParams.get('print') === '1') {
      const timer = setTimeout(() => {
        window.print();
        searchParams.delete('print');
        setSearchParams(searchParams, { replace: true });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [loading, complaint, searchParams, setSearchParams]);

  // Lock background page scroll and support Escape key while any modal is open
  const isAnyModalOpen = showEditModal || showDeleteModal || showVerifyModal || showDisputeModal || showReopenModal;
  useEffect(() => {
    if (!isAnyModalOpen) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showEditModal && !savingEdit) setShowEditModal(false);
        if (showDeleteModal && !deleting) setShowDeleteModal(false);
        if (showVerifyModal && !verifying) setShowVerifyModal(false);
        if (showDisputeModal && !disputing) setShowDisputeModal(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAnyModalOpen, showEditModal, showDeleteModal, showVerifyModal, showDisputeModal, savingEdit, deleting, verifying, disputing]);

  const fetchComplaintDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const hasToken = Boolean(localStorage.getItem('jansahayata_token'));
      let res;
      if (hasToken) {
        try {
          res = await citizenApi.getComplaintDetails(id);
        } catch (authErr) {
          if (authErr.response?.status === 401) {
            res = await citizenApi.trackComplaint(id);
          } else {
            throw authErr;
          }
        }
      } else {
        res = await citizenApi.trackComplaint(id);
      }
      if (res.data?.success) {
        setComplaint(res.data.data);
      } else {
        setError(res.data?.message || 'Complaint not found.');
      }
    } catch (err) {
      console.error('Error fetching complaint details:', err);
      setError(err.response?.data?.message || 'Unable to retrieve complaint records.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResolution = async (e) => {
    e.preventDefault();
    try {
      setVerifying(true);
      const res = await citizenApi.verifyResolution(
        id,
        feedback || 'Resolved satisfactorily',
        rating
      );
      if (res.data?.success) {
        setComplaint(res.data.data);
        setShowVerifyModal(false);
        toast.success('Resolution verified and grievance closed.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to verify resolution.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCitizenEscalate = async () => {
    try {
      setEscalating(true);
      const res = await citizenApi.escalateComplaint(
        id,
        'SLA resolution deadline breached; escalated by citizen.'
      );
      if (res.data?.success) {
        setComplaint(res.data.data);
        toast.success('Complaint escalated to the Divisional Grievance Cell.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to escalate complaint.');
    } finally {
      setEscalating(false);
    }
  };

  const handleDisputeResolution = async (e) => {
    e.preventDefault();
    if (!disputeReason.trim()) {
      alert('Please specify why the resolution is disputed.');
      return;
    }

    try {
      setDisputing(true);
      const formData = new FormData();
      formData.append('reason', disputeReason.trim());
      disputeMedia.forEach((f) => formData.append('disputeMedia', f));

      const res = await citizenApi.disputeResolution(id, formData);
      if (res.data?.success) {
        setComplaint(res.data.data);
        setShowDisputeModal(false);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit dispute.');
    } finally {
      setDisputing(false);
    }
  };

  const handleReopenComplaint = async (e) => {
    e.preventDefault();
    if (reopenReason.trim().length < 5) {
      toast.warning('Please enter at least 5 characters explaining why you are reopening this case.');
      return;
    }
    try {
      setReopening(true);
      const formData = new FormData();
      formData.append('reason', reopenReason.trim());
      const res = await citizenApi.reopenComplaint(id, formData);
      if (res.data?.success) {
        setComplaint(res.data.data);
        setShowReopenModal(false);
        setReopenReason('');
        toast.success(res.data.message || 'Case reopened for department re-inspection.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reopen case.');
    } finally {
      setReopening(false);
    }
  };

  const openEditModal = async () => {
    if (!complaint) return;
    setEditDescription(complaint.description || '');
    setEditCategory(complaint.category || 'Other');
    setEditUrgency(complaint.urgency || 'Medium');
    setEditAddress(complaint.location?.address || '');
    setShowEditModal(true);

    try {
      const res = await citizenApi.getDepartments();
      const deptList = res.data?.data;
      if (Array.isArray(deptList)) {
        const matched = deptList.find((d) => d.id === complaint.department?.id);
        const cats = matched?.categories?.length ? [...matched.categories] : [...FALLBACK_CATEGORIES];
        if (complaint.category && !cats.includes(complaint.category)) {
          cats.unshift(complaint.category);
        }
        setCategoryOptions(cats);
      }
    } catch {
      // Keep fallback categories if department lookup fails
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editDescription.trim()) {
      toast.error('Please enter a problem description.');
      return;
    }

    try {
      setSavingEdit(true);
      const res = await citizenApi.updateComplaint(id, {
        description: editDescription.trim(),
        category: editCategory,
        urgency: editUrgency,
        locationAddress: editAddress.trim()
      });
      if (res.data?.success) {
        setComplaint(res.data.data);
        setShowEditModal(false);
        toast.success('Grievance details updated successfully.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update complaint.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteComplaint = async () => {
    try {
      setDeleting(true);
      const res = await citizenApi.deleteComplaint(id);
      if (res.data?.success) {
        toast.success(res.data.message || 'Complaint deleted successfully.');
        navigate('/my-complaints', { replace: true });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete complaint.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-blue-700 animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">Retrieving official grievance record...</p>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white rounded-xl border border-slate-200 text-center space-y-4">
        <div className="w-12 h-12 bg-red-50 text-red-700 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Grievance Not Found</h2>
        <p className="text-xs text-slate-600">
          {error || `No complaint record exists with identifier "${id}".`}
        </p>
        <div className="pt-2">
          <Link to="/track" className="gov-btn-primary text-xs">
            Search Another ID
          </Link>
        </div>
      </div>
    );
  }

  const stages = [
    { label: 'Submitted', key: 'Submitted' },
    { label: 'Under Review', key: 'Under Review' },
    { label: 'Accepted', key: 'Accepted' },
    { label: 'In Progress', key: 'In Progress' },
    { label: 'Resolved', key: 'Resolved' },
    { label: 'Verification', key: 'Verification' },
    { label: complaint.status === 'Disputed' ? 'Disputed' : 'Closed', key: complaint.status === 'Disputed' ? 'Disputed' : 'Closed' }
  ];

  const getStageIndex = (status) => {
    switch (status) {
      case 'Submitted': return 0;
      case 'Under Review': return 1;
      case 'Accepted': return 2;
      case 'In Progress': return 3;
      case 'Resolved': return 4;
      case 'Closed': return 6;
      case 'Disputed': return 6;
      case 'Escalated': return 3;
      default: return 0;
    }
  };

  const currentStageIdx = getStageIndex(complaint.status);
  const isPreAcceptedStage = ['Submitted', 'Under Review'].includes(complaint.status);
  const isOwnerCitizen = Boolean(
    user &&
    user.role === 'CITIZEN' &&
    (
      String(complaint.citizenId) === String(user._id || user.id) ||
      (user.email && complaint.citizenDetails?.email && user.email.toLowerCase() === complaint.citizenDetails.email.toLowerCase())
    )
  );
  const canModifyBeforeAccepted = isOwnerCitizen && isPreAcceptedStage;
  const formattedCreatedDate = new Date(complaint.createdAt).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 print:max-w-none print:space-y-0 print:pb-0">
      <div className="print:hidden space-y-6">
      
      {/* Top Bar: Back Link Left + Clean Text-Type Edit/Delete with Icons Right (Before Accepted Stage Only) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isSuperAdmin ? '/admin/dashboard?tab=complaints' : '/my-complaints'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isSuperAdmin ? 'Back to All Grievances' : 'Back to Complaints'}</span>
        </Link>

        {canModifyBeforeAccepted && (
          <div className="inline-flex items-center gap-3.5 text-xs font-semibold">
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1.5 text-blue-700 hover:text-blue-900 hover:underline underline-offset-4 transition-colors cursor-pointer bg-transparent border-0 p-0"
              title="Edit complaint details before department acceptance"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>

            <span className="h-3.5 w-px bg-slate-300" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-800 hover:underline underline-offset-4 transition-colors cursor-pointer bg-transparent border-0 p-0"
              title="Delete complaint before department acceptance"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Grievance Header Card */}
      <div className="gov-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="text-xs font-mono font-bold text-slate-500 uppercase">
                Complaint ID:
              </span>
              <span className="text-lg font-mono font-extrabold text-blue-950 mr-1">
                {complaint.complaintId}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap"
                title="Copy Complaint ID"
              >
                {copiedId ? <CheckCheck className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedId ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap print:hidden"
                title="Copy Tracking Link"
              >
                <Share2 className="w-3 h-3" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap print:hidden"
                title="Print or Save Official Complaint PDF"
              >
                <Printer className="w-3 h-3" />
                <span>Print</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-500">
                Assigned Department: <strong className="text-slate-900 font-semibold">{complaint.department?.name}</strong>
              </p>
              {complaint.slaDueAt && !['Resolved', 'Closed'].includes(complaint.status) && (
                <SlaBadge slaDueAt={complaint.slaDueAt} status={complaint.status} />
              )}
              {complaint.verification?.rating && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  <span>{complaint.verification.rating}/5 Rated</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {complaint.urgency && <UrgencyBadge urgency={complaint.urgency} />}
            <StatusBadge status={complaint.status} size="lg" />
          </div>
        </div>

        {/* Horizontal Workflow Progression Bar */}
        <div className="py-2">
          <div className="flex items-center justify-between relative">
            {/* Connecting Bar */}
            <div className="absolute left-4 right-4 top-3.5 h-0.5 bg-slate-200 -z-0"></div>
            <div 
              className="absolute left-4 top-3.5 h-0.5 bg-blue-600 transition-all -z-0"
              style={{ width: `${(Math.min(currentStageIdx, 5) / 5) * 100}%` }}
            ></div>

            {stages.map((st, idx) => {
              const isPast = idx < currentStageIdx;
              const isCurrent = idx === currentStageIdx;
              return (
                <div key={st.label} className="relative z-10 flex flex-col items-center text-center">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                    isPast
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : isCurrent
                      ? complaint.status === 'Disputed'
                        ? 'bg-red-600 border-red-600 text-white ring-4 ring-red-100'
                        : 'bg-blue-700 border-blue-700 text-white ring-4 ring-blue-100'
                      : 'bg-white border-slate-300 text-slate-400'
                  }`}>
                    {isPast ? <CheckCheck className="w-3.5 h-3.5" /> : idx + 1}
                  </div>
                  <span className={`text-[11px] mt-1 font-medium hidden sm:block ${
                    isCurrent ? 'text-blue-900 font-bold' : isPast ? 'text-slate-700' : 'text-slate-400'
                  }`}>
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Citizen Information Request Banner (owner view) */}
        {Boolean(localStorage.getItem('jansahayata_token')) && (
          <CitizenInfoRequestBanner
            complaint={complaint}
            onSuccess={(updated) => setComplaint(updated)}
          />
        )}

        {/* Action Banner if RESOLVED (owner / authorized view only) */}
        {complaint.status === 'Resolved' && Boolean(localStorage.getItem('jansahayata_token')) && (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-emerald-900">
                  Resolution Reported by Department
                </h3>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  The assigned department has completed remedial work. Please inspect the resolution notes and evidence below to confirm satisfaction or dispute the outcome.
                </p>
                {complaint.resolution?.notes && (
                  <p className="text-xs bg-white p-2.5 rounded-lg border border-emerald-200 text-slate-800 mt-2 font-medium">
                    "{complaint.resolution.notes}"
                  </p>
                )}
                {complaint.proofVerification?.checkedAt && (
                  <div className="pt-1.5">
                    <ProofVerificationBadge proofVerification={complaint.proofVerification} size="sm" />
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-200 justify-end">
              <button
                onClick={() => setShowDisputeModal(true)}
                className="gov-btn-secondary text-red-700 border-red-300 hover:bg-red-50 text-xs py-2 px-3.5"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Dispute Resolution</span>
              </button>
              <button
                onClick={() => setShowVerifyModal(true)}
                className="gov-btn-success text-xs py-2 px-4"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Confirm Resolution</span>
              </button>
            </div>
          </div>
        )}

        {/* Dispute Notice if Disputed */}
        {complaint.status === 'Disputed' && (
          <div className="p-4 bg-red-50 border border-red-300 rounded-xl flex items-start gap-3 text-red-900 text-xs">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Grievance Reopened Under Citizen Dispute</strong>
              <p className="mt-0.5 leading-relaxed">
                Dispute Reason: "{complaint.dispute?.reason || 'Work rejected by citizen'}". Department officer has been alerted for re-inspection.
              </p>
            </div>
          </div>
        )}

        {/* Citizen 7-Day Reopen / Appeal Window when Closed */}
        {isOwnerCitizen &&
          complaint.status === 'Closed' &&
          Date.now() - new Date(complaint.resolution?.resolvedAt || complaint.updatedAt || complaint.createdAt).getTime() <=
            7 * 24 * 60 * 60 * 1000 && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <strong className="text-slate-900 block font-bold">Issue Returned? (7-Day Appeal Window)</strong>
                <span className="text-slate-600">
                  If the problem persists after closure, you can reopen this grievance with a reason.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowReopenModal(true)}
                className="gov-btn-secondary text-xs py-2 px-3.5 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen / Appeal Case</span>
              </button>
            </div>
          )}

        {/* Escalation Notice if Escalated */}
        {complaint.status === 'Escalated' && (
          <div className="p-4 bg-purple-50 border border-purple-300 rounded-xl flex items-start gap-3 text-purple-900 text-xs">
            <Shield className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Escalated to Higher Authority: {complaint.escalation?.escalatedTo}</strong>
              <p className="mt-0.5 leading-relaxed">
                Directive: "{complaint.escalation?.escalationReason || 'High priority administrative escalation'}".
              </p>
            </div>
          </div>
        )}

        {/* Citizen SLA Breach One-Click Escalation */}
        {isOwnerCitizen &&
          complaint.slaDueAt &&
          new Date(complaint.slaDueAt) <= new Date() &&
          !['Resolved', 'Closed', 'Escalated'].includes(complaint.status) && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs print:hidden">
              <div className="flex items-start gap-2.5 text-red-900">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">SLA Resolution Deadline Breached</strong>
                  <p className="text-red-700 mt-0.5">
                    This grievance has exceeded its scheduled resolution timeframe. You may escalate it directly to the Divisional Grievance Cell.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={escalating}
                onClick={handleCitizenEscalate}
                className="gov-btn-primary bg-red-700 hover:bg-red-800 text-white text-xs py-2 px-3.5 shrink-0"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                <span>{escalating ? 'Escalating...' : 'Escalate Now'}</span>
              </button>
            </div>
          )}
      </div>

      {/* Grievance Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Statement & Evidence */}
        <div className="md:col-span-2 space-y-6">

          {/* Structured Grievance Statement */}
          <div className="gov-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Problem Description & Statement
            </h3>
            
            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <p className="text-xs text-slate-800 leading-relaxed">
                {complaint.generatedProblemStatement || complaint.aiGeneratedDescription || complaint.description}
              </p>
            </div>

            {complaint.description && (complaint.generatedProblemStatement !== complaint.description) && (
              <div>
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Citizen Raw Input:
                </span>
                <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded-md border border-slate-100">
                  "{complaint.description}"
                </p>
              </div>
            )}
          </div>

          {/* Citizen Attachments / Evidence */}
          <div className="gov-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
              <span>Attached Evidence</span>
              <span className="text-slate-400 font-normal text-[11px]">
                {complaint.attachments?.images?.length || 0} image(s)
              </span>
            </h3>

            {complaint.attachments?.images && complaint.attachments.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {complaint.attachments.images.map((img, idx) => (
                  <AuthenticatedMediaLink
                    key={idx}
                    src={img}
                    className="group relative h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 block"
                  >
                    <AuthenticatedImage
                      src={img}
                      fallbackSrc="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=400&q=80"
                      alt="Citizen evidence"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </AuthenticatedMediaLink>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 bg-slate-50 p-4 rounded-lg text-center">
                No photo attachments provided.
              </p>
            )}

            {/* Audio Attachment */}
            {complaint.attachments?.audio && complaint.attachments.audio.length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] font-semibold text-slate-600 block mb-1">Voice Recording:</span>
                <AuthenticatedAudio
                  controls
                  className="w-full h-8"
                  src={complaint.attachments.audio[0]}
                />
              </div>
            )}
          </div>

          {/* Department Resolution Evidence (if present) */}
          {complaint.resolution?.media && complaint.resolution.media.length > 0 && (
            <div className="gov-card p-5 space-y-3 border-emerald-200">
              <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Department Work Completion Proof</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {complaint.resolution.media.map((img, idx) => (
                  <AuthenticatedMediaLink
                    key={idx}
                    src={img}
                    className="group relative h-28 rounded-lg overflow-hidden border border-emerald-200 bg-emerald-50 block"
                  >
                    <AuthenticatedImage
                      src={img}
                      alt="Work completed proof"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </AuthenticatedMediaLink>
                ))}
              </div>
            </div>
          )}

          {/* Timeline of Status History */}
          <div className="gov-card p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Department Investigation & Action Trail
            </h3>
            <Timeline updates={complaint.progressUpdates} />
          </div>

        </div>

        {/* Right Col: Metadata Summary Card */}
        <div className="space-y-6">
          <div className="gov-card p-5 space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100">
              Grievance Meta
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">Department Authority</span>
                <p className="font-semibold text-slate-900">{complaint.department?.name}</p>
                <span className="text-[10px] text-slate-500 font-mono">Code: {complaint.department?.code}</span>
              </div>

              {complaint.category && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Category</span>
                  <p className="font-semibold text-slate-900">{complaint.category}</p>
                </div>
              )}

              {complaint.location?.address && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Incident Location</span>
                  <p className="font-semibold text-slate-900 flex items-start gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                    <span>{complaint.location.address}</span>
                  </p>
                </div>
              )}

              <div>
                <span className="text-slate-400 block text-[11px]">Submitted Date & Time</span>
                <p className="font-medium text-slate-700 font-mono">{formattedCreatedDate}</p>
              </div>

              {complaint.urgency && (
                <div>
                  <span className="text-slate-400 block text-[11px]">Priority Rating</span>
                  <div className="mt-1">
                    <UrgencyBadge urgency={complaint.urgency} size="sm" />
                  </div>
                </div>
              )}

              {complaint.citizenDetails?.name && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-slate-400 block text-[11px]">Submitted By</span>
                  <p className="font-medium text-slate-800 flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-400" />
                    <span>{complaint.citizenDetails.name}</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
      </div>

      {/* Dedicated Clean Print / PDF Official Government Receipt */}
      <OfficialGrievanceReceipt complaint={complaint} />

      {showShareModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-qr-title"
          onClick={() => setShowShareModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#0b2545]" />
                <h2 id="share-qr-title" className="text-sm font-bold text-[#0b2545]">
                  Share Grievance &amp; QR Pass
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share dialog"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 inline-flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <GrievanceQrPass complaintId={complaint.complaintId} />

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                Direct Tracking Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/complaint/${complaint.complaintId}`}
                  className="gov-input text-xs font-mono flex-1 bg-slate-50"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  onClick={handleCopyShareUrl}
                  className="px-3 h-9 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `JanSahayata Grievance Receipt\nComplaint ID: ${complaint.complaintId}\nCategory: ${complaint.category}\nDepartment: ${complaint.department?.name || 'Public Department'}\nStatus: ${complaint.status}\nTrack Status: ${window.location.origin}/complaint/${complaint.complaintId}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-9 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                <span>Share via WhatsApp</span>
              </a>

              {typeof navigator !== 'undefined' && navigator.share && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex-1 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0b2545] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share via Device</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showVerifyModal && (
        <div
          className="fixed inset-0 !mt-0 z-[100] overscroll-contain bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !verifying && setShowVerifyModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">
              Confirm Satisfactory Resolution
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Confirming this will mark grievance <strong>{complaint.complaintId}</strong> as <strong>Closed</strong> in official records.
            </p>

            <form onSubmit={handleConfirmResolution} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Satisfaction Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      className="p-1 rounded hover:bg-amber-50 transition-colors cursor-pointer"
                      aria-label={`Rate ${starVal} out of 5`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          starVal <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-600">{rating} / 5</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Feedback Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="E.g., Repaired promptly and thoroughly. Cleaned properly."
                  className="gov-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="gov-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying}
                  className="gov-btn-success text-xs"
                >
                  {verifying ? 'Submitting...' : 'Confirm & Close Grievance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reopen / Appeal Modal */}
      {showReopenModal && (
        <div
          className="fixed inset-0 !mt-0 z-[100] overscroll-contain bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !reopening && setShowReopenModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-slate-900">
              <RotateCcw className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-bold">Reopen Closed Grievance</h3>
            </div>
            <p className="text-xs text-slate-600">
              Explain why this issue needs further attention. The department will receive a 48-hour SLA to re-inspect.
            </p>
            <form onSubmit={handleReopenComplaint} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reopen Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="E.g., The pipe started leaking again at the same joint after 2 days."
                  className="gov-input text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReopenModal(false)}
                  className="gov-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reopening || reopenReason.trim().length < 5}
                  className="gov-btn-primary text-xs disabled:opacity-50"
                >
                  {reopening ? 'Reopening...' : 'Submit Appeal & Reopen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dispute Modal */}
      {showDisputeModal && (
        <div
          className="fixed inset-0 !mt-0 z-[100] overscroll-contain bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !disputing && setShowDisputeModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-base font-bold text-slate-900">
                Dispute Department Resolution
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Please describe why the work completed does not resolve the issue. Your grievance will be reopened for higher supervisor reinspection.
            </p>

            <form onSubmit={handleDisputeResolution} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dispute Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="E.g., Repair was incomplete; leak is still occurring; debris was left behind..."
                  className="gov-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(false)}
                  className="gov-btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={disputing}
                  className="gov-btn-danger text-xs"
                >
                  {disputing ? 'Filing Dispute...' : 'File Official Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Grievance Modal (Pre-Accepted Only) */}
      {showEditModal && (
        <div
          className="fixed inset-0 !mt-0 z-[100] overscroll-contain bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !savingEdit && setShowEditModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-blue-700" />
                  <span>Edit Grievance Details</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Available prior to department acceptance for <strong>{complaint.complaintId}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !savingEdit && setShowEditModal(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg cursor-pointer transition-colors"
                aria-label="Close edit modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Problem Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="gov-select text-xs py-2"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority / Urgency
                  </label>
                  <select
                    value={editUrgency}
                    onChange={(e) => setEditUrgency(e.target.value)}
                    className="gov-select text-xs py-2"
                  >
                    {['Low', 'Medium', 'High', 'Critical'].map((level) => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Incident Location
                </label>
                <input
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Enter exact address or landmark"
                  className="gov-input text-xs py-2"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Problem Description <span className="text-red-500">*</span>
                  </label>
                  <span className={`text-[11px] font-mono ${editDescription.length >= 2900 ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                    {editDescription.length} / 3000
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={3000}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Describe the issue clearly..."
                  className="gov-input text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setShowEditModal(false)}
                  className="gov-btn-secondary text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="gov-btn-primary text-xs cursor-pointer"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Pre-Accepted Only) */}
      {showDeleteModal && (
        <div
          className="fixed inset-0 !mt-0 z-[100] overscroll-contain bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleting && setShowDeleteModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-700">
                <div className="w-9 h-9 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4 text-red-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Delete Grievance?
                </h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg cursor-pointer transition-colors"
                aria-label="Close delete confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete grievance <strong className="font-mono text-slate-900">{complaint.complaintId}</strong>? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="gov-btn-secondary text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteComplaint}
                className="gov-btn-danger text-xs cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Complaint</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
