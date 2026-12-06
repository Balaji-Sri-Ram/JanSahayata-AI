import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { 
  PlusCircle, 
  Search, 
  ListFilter, 
  RefreshCw, 
  ArrowRight, 
  AlertCircle,
  FileText,
  Clock,
  Building2,
  Calendar,
  Printer
} from 'lucide-react';
import { citizenApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import SlaBadge from '../../components/SlaBadge';
import OfficialGrievanceReceipt from '../../components/OfficialGrievanceReceipt';

const ACTIVE_STATUSES = ['Submitted', 'Under Review', 'Accepted', 'In Progress', 'Disputed', 'Escalated'];
const STATUS_TABS = ['All', 'Active', 'Submitted', 'Under Review', 'In Progress', 'Resolved', 'Closed', 'Disputed'];

export default function MyComplaints() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState(
    initialStatus && STATUS_TABS.includes(initialStatus) ? initialStatus : 'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [printingComplaint, setPrintingComplaint] = useState(null);

  useEffect(() => {
    if (!printingComplaint) return;
    const handleAfterPrint = () => setPrintingComplaint(null);
    window.addEventListener('afterprint', handleAfterPrint);
    const timer = setTimeout(() => {
      window.print();
    }, 60);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [printingComplaint]);

  useEffect(() => {
    const paramStatus = searchParams.get('status');
    if (paramStatus && STATUS_TABS.includes(paramStatus)) {
      setActiveTab(paramStatus);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchComplaints();
  }, [user]);

  // Real-time live polling every 8s so status updates appear live
  useEffect(() => {
    const timer = setInterval(() => {
      const citizenId = user?._id || 'current';
      citizenApi.getMyComplaints(citizenId).then(res => {
        if (res.data?.success) {
          setComplaints(res.data.data || []);
          setLastUpdated(new Date());
        }
      }).catch(() => {});
    }, 8000);

    return () => clearInterval(timer);
  }, [user]);

  const fetchComplaints = async (isManual = false) => {
    let countdownTimer = null;
    try {
      if (isManual) {
        setIsRefreshing(true);
        setRefreshCountdown(3);
        countdownTimer = setInterval(() => {
          setRefreshCountdown(prev => (prev > 1 ? prev - 1 : 1));
        }, 1000);
      } else {
        setLoading(true);
      }
      const citizenId = user?._id || 'current';
      const [res] = await Promise.all([
        citizenApi.getMyComplaints(citizenId),
        isManual ? new Promise(r => setTimeout(r, 3000)) : Promise.resolve()
      ]);
      if (res.data?.success) {
        setComplaints(res.data.data || []);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error('Error loading citizen complaints:', err);
    } finally {
      if (countdownTimer) clearInterval(countdownTimer);
      setLoading(false);
      setIsRefreshing(false);
      setRefreshCountdown(0);
    }
  };

  const getTabCount = (tab) => {
    if (tab === 'All') return complaints.length;
    if (tab === 'Active') return complaints.filter(c => ACTIVE_STATUSES.includes(c.status)).length;
    return complaints.filter(c => c.status === tab).length;
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'All') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', tab);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredComplaints = complaints.filter((c) => {
    const matchesTab =
      activeTab === 'All' ||
      (activeTab === 'Active' ? ACTIVE_STATUSES.includes(c.status) : c.status === activeTab);
    const matchesSearch = !searchQuery.trim() || 
      c.complaintId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.generatedProblemStatement?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department?.name?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6 pb-24 sm:pb-16 print:space-y-0 print:pb-0">
      <div className="print:hidden space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 gov-section-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t('myComplaints')}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <p className="text-xs text-slate-500">
              Track and monitor all grievances submitted by your citizen account.
            </p>
            {lastUpdated && (
              <span className="text-[11px] text-slate-400 font-mono">
                • Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchComplaints(true)}
            disabled={loading || isRefreshing}
            className="gov-btn-secondary text-xs py-2 px-3 min-h-[40px]"
            title="Refresh List"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || loading ? 'animate-spin text-blue-600' : ''}`} />
            <span>{isRefreshing ? `Refreshing (${refreshCountdown || 3}s)...` : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="gov-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const count = getTabCount(tab);
              return (
                <button
                  key={tab}
                  onClick={() => handleTabChange(tab)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                    activeTab === tab
                      ? 'bg-blue-700 text-white font-semibold shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    activeTab === tab
                      ? 'bg-blue-800 text-blue-100'
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID or issue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="gov-input pl-8 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Table / List View */}
      {loading ? (
        <div className="gov-card p-4 space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-48 bg-slate-200 rounded" />
                <div className="h-3 w-72 bg-slate-100 rounded" />
              </div>
              <div className="h-5 w-20 bg-slate-200 rounded-full" />
              <div className="h-4 w-16 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredComplaints.length === 0 ? (
        <div className="gov-card p-12 text-center space-y-4">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">
              No grievances found
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {searchQuery || activeTab !== 'All'
                ? 'No grievances match the specified filter or search criteria.'
                : 'Your submitted public grievances and service requests will appear here.'}
            </p>
          </div>
          <div className="pt-2">
            <Link to="/report" className="gov-btn-saffron text-xs">
              <PlusCircle className="w-4 h-4" />
              <span>Lodge Grievance</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="gov-card overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="gov-table min-w-[1040px] w-full [&_th]:px-4 [&_th]:py-3.5 [&_th]:align-middle [&_th]:whitespace-nowrap [&_td]:px-4 [&_td]:py-4 [&_td]:align-middle [&_th:last-child]:pr-6 [&_td:last-child]:pr-6">
              <colgroup>
                <col className="w-[140px]" />
                <col />
                <col className="w-[180px]" />
                <col className="w-[130px]" />
                <col className="w-[155px]" />
                <col className="w-[140px]" />
                <col className="w-[180px]" />
              </colgroup>
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Issue &amp; Category</th>
                  <th>Department</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComplaints.map((c) => {
                  const dateStr = new Date(c.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  });

                  return (
                    <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-mono font-bold text-blue-900 text-xs whitespace-nowrap">
                        <Link to={`/complaint/${c.complaintId}`} className="hover:underline">
                          {c.complaintId}
                        </Link>
                      </td>

                      <td className="max-w-[260px]">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {c.category}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {c.generatedProblemStatement || c.description}
                        </p>
                      </td>

                      <td className="text-xs text-slate-700 max-w-[180px]">
                        <span className="block truncate leading-snug" title={c.department?.name || 'Department'}>
                          {c.department?.name || 'Department'}
                        </span>
                      </td>

                      <td className="text-xs text-slate-500 font-mono whitespace-nowrap">
                        {dateStr}
                      </td>

                      <td className="whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge status={c.status} size="sm" />
                          {c.slaDueAt && !['Resolved', 'Closed'].includes(c.status) && (
                            <SlaBadge slaDueAt={c.slaDueAt} status={c.status} />
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <UrgencyBadge urgency={c.urgency} size="sm" />
                          {c.supportCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                              ▲ {c.supportCount}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => setPrintingComplaint(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-800 text-[11px] font-semibold transition-colors cursor-pointer"
                            title={`Print Official Receipt for ${c.complaintId}`}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                          </button>
                          <Link
                            to={`/complaint/${c.complaintId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-800 transition-colors"
                          >
                            <span>Details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (zero horizontal scroll) */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredComplaints.map((c) => {
              const dateStr = new Date(c.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
              });
              return (
                <div key={c._id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={`/complaint/${c.complaintId}`} className="font-mono font-bold text-xs text-blue-900 hover:underline">
                      {c.complaintId}
                    </Link>
                    <span className="text-[11px] text-slate-500 font-mono">{dateStr}</span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{c.category}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {c.generatedProblemStatement || c.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={c.status} size="sm" />
                      <UrgencyBadge urgency={c.urgency} size="sm" />
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPrintingComplaint(c)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 text-[11px] font-semibold cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>Print</span>
                      </button>
                      <Link
                        to={`/complaint/${c.complaintId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-50 text-blue-800 text-[11px] font-semibold"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>

      {/* In-place Official Print Receipt (stays on /my-complaints without navigating) */}
      <OfficialGrievanceReceipt complaint={printingComplaint} />
    </div>
  );
}
