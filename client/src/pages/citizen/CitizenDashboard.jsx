import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  PlusCircle, 
  Search, 
  ListFilter, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  ShieldCheck,
  FileCheck,
  UserCheck,
  Mail,
  PhoneCall,
  KeyRound,
  Bell
} from 'lucide-react';
import { citizenApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import SlaBadge from '../../components/SlaBadge';
import CitizenEmailChangeModal from '../../components/CitizenEmailChangeModal';
import ChangePasswordModal from '../../components/ChangePasswordModal';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    fetchCitizenData();
    const onRealtime = () => fetchCitizenData();
    window.addEventListener('jansahayata:realtime', onRealtime);
    return () => window.removeEventListener('jansahayata:realtime', onRealtime);
  }, [user]);

  const fetchCitizenData = async () => {
    try {
      setLoading(true);
      const citizenId = user?._id || 'current';
      const res = await citizenApi.getMyComplaints(citizenId);
      if (res.data?.success) {
        setComplaints(res.data.data || []);
      }
    } catch (err) {
      console.error('Error fetching citizen dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const activeComplaints = complaints.filter(c => ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Disputed', 'Escalated'].includes(c.status));
  const awaitingVerification = complaints.filter(c => c.status === 'Resolved');
  const closedComplaints = complaints.filter(c => c.status === 'Closed');
  const infoRequestedComplaints = complaints.filter(c => c.pendingInfoRequest?.isPending);
  const actionQueue = [
    ...infoRequestedComplaints.map(c => ({ ...c, _actionType: 'info' })),
    ...awaitingVerification.filter(c => !c.pendingInfoRequest?.isPending).map(c => ({ ...c, _actionType: 'verify' })),
  ];

  const recentOfficerUpdates = complaints
    .flatMap((c) =>
      (c.progressUpdates || []).map((u) => ({
        complaintId: c.complaintId,
        category: c.category,
        status: u.status,
        message: u.message,
        timestamp: u.timestamp,
        officerName: u.officer?.name || 'Department Officer',
      }))
    )
    .filter((u) => u.timestamp)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 3);

  const getTimeGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6 pb-24 sm:pb-16">
      
      {/* Welcome & Citizen Identity Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider block mb-1">
            {t('citizenDashboard')}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">
            {getTimeGreeting()}, {user?.name || 'Citizen'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor the status of your reported civic issues and confirm completed department work.
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
            <span>Email: <strong className="font-mono text-slate-800">{user?.email}</strong></span>
            <span>•</span>
            <button
              type="button"
              onClick={() => setShowEmailModal(true)}
              className="text-[#0b2545] hover:text-[#e86100] font-semibold underline inline-flex items-center gap-1"
            >
              <Mail className="w-3 h-3 text-[#0b2545]" />
              <span>Change Email Address (OTP)</span>
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="text-[#0b2545] hover:text-[#e86100] font-semibold underline inline-flex items-center gap-1"
            >
              <KeyRound className="w-3 h-3 text-[#0b2545]" />
              <span>Change Password</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/report"
            className="gov-btn-saffron text-xs py-2 px-3.5 min-h-[40px]"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{t('fileComplaint')}</span>
          </Link>
          <Link
            to="/track"
            className="gov-btn-secondary text-xs py-2 px-3 min-h-[40px]"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{t('trackStatus')}</span>
          </Link>
          <Link
            to="/voice-helpline"
            className="gov-btn-primary text-xs py-2 px-3 min-h-[40px]"
          >
            <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
            <span>{t('voiceHelpline')}</span>
          </Link>
        </div>
      </div>

      {/* Interactive Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/my-complaints" className="gov-card p-4 hover:border-slate-400 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 text-xs font-medium block">Total Reported</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 transition-colors" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">{loading ? '—' : complaints.length}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Lifetime grievances</span>
        </Link>

        <Link to="/my-complaints?status=Active" className="gov-card p-4 border-blue-200 bg-blue-50/40 hover:border-blue-400 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-blue-800 text-xs font-medium block">Active in Progress</span>
            <ArrowRight className="w-3.5 h-3.5 text-blue-300 group-hover:text-blue-700 transition-colors" />
          </div>
          <p className="text-2xl font-bold text-blue-900 mt-1 font-mono">{loading ? '—' : activeComplaints.length}</p>
          <span className="text-[11px] text-blue-600 mt-0.5 block">Under active investigation</span>
        </Link>

        <Link to="/my-complaints?status=Resolved" className="gov-card p-4 border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-amber-800 text-xs font-medium block">Awaiting Verification</span>
            <ArrowRight className="w-3.5 h-3.5 text-amber-300 group-hover:text-amber-700 transition-colors" />
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-1 font-mono">{loading ? '—' : awaitingVerification.length}</p>
          <span className="text-[11px] text-amber-600 mt-0.5 block">Requires citizen sign-off</span>
        </Link>

        <Link to="/my-complaints?status=Closed" className="gov-card p-4 border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-emerald-800 text-xs font-medium block">Resolved & Closed</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-300 group-hover:text-emerald-700 transition-colors" />
          </div>
          <p className="text-2xl font-bold text-emerald-900 mt-1 font-mono">{loading ? '—' : closedComplaints.length}</p>
          <span className="text-[11px] text-emerald-600 mt-0.5 block">Satisfactorily completed</span>
        </Link>
      </div>

      {/* Needs Your Action Queue (Verification Sign-offs + Officer Info Requests) */}
      {actionQueue.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
              <h2 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                Needs Your Action ({actionQueue.length})
              </h2>
            </div>
            <span className="text-[11px] text-amber-800 font-medium hidden sm:inline">
              Respond promptly to avoid delays
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {actionQueue.slice(0, 4).map((item) => (
              <div key={item._id} className="bg-white rounded-lg border border-amber-200 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0b2545]">{item.complaintId}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item._actionType === 'info'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}>
                      {item._actionType === 'info' ? 'Info Requested' : 'Verify Resolution'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate mt-1">
                    {item.category} • {item.department?.name || 'Department'}
                  </p>
                </div>
                <Link
                  to={`/complaint/${item.complaintId}`}
                  className="gov-btn-primary text-xs py-1.5 px-3 bg-amber-700 hover:bg-amber-800 shrink-0"
                >
                  {item._actionType === 'info' ? 'Reply' : 'Review'}
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Complaints Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Recent Complaints
          </h2>
          <Link
            to="/my-complaints"
            className="text-xs font-semibold text-blue-700 hover:underline flex items-center gap-1"
          >
            <span>View all ({complaints.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="gov-card p-4 space-y-3 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-5 w-20 bg-slate-200 rounded-full" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-3.5 w-40 bg-slate-200 rounded" />
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-2/3 bg-slate-100 rounded" />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                  <div className="h-3 w-12 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="gov-card p-8 text-center space-y-3">
            <p className="text-xs text-slate-500">You have not submitted any complaints yet.</p>
            <Link to="/report" className="gov-btn-primary text-xs">
              Report a Problem
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {complaints.slice(0, 4).map((c) => (
              <div key={c._id} className="gov-card p-4 space-y-3 hover:border-blue-300 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-blue-900">
                    {c.complaintId}
                  </span>
                  <StatusBadge status={c.status} size="sm" />
                </div>

                {c.slaDueAt && !['Resolved', 'Closed'].includes(c.status) && (
                  <div>
                    <SlaBadge slaDueAt={c.slaDueAt} status={c.status} />
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-bold text-slate-900 truncate">
                    {c.category}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                    {c.generatedProblemStatement || c.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <span>{c.department?.name}</span>
                  <Link
                    to={`/complaint/${c.complaintId}`}
                    className="font-semibold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <span>Details</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Department Updates Feed */}
      {recentOfficerUpdates.length > 0 && (
        <div className="gov-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-700" />
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Recent Activity & Department Updates
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {recentOfficerUpdates.map((item, idx) => (
              <Link
                key={`${item.complaintId}-${idx}`}
                to={`/complaint/${item.complaintId}`}
                className="py-2.5 flex items-start justify-between gap-3 hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-blue-900">{item.complaintId}</span>
                    <StatusBadge status={item.status} size="sm" />
                  </div>
                  <p className="text-xs text-slate-700 truncate mt-0.5">{item.message}</p>
                </div>
                <span className="text-[10px] text-slate-400 font-mono shrink-0">
                  {new Date(item.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Citizen Email Change Modal */}
      <CitizenEmailChangeModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
      />

      {/* Citizen Change Password Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

    </div>
  );
}
