import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Inbox, 
  Search, 
  RefreshCw, 
  ArrowRight, 
  Building2, 
  AlertCircle,
  Filter
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import SlaBadge from '../../components/SlaBadge';
import ChronicAlertBadge from '../../components/ChronicAlertBadge';

const STATUS_TABS = ['All', 'Submitted', 'Under Review', 'Accepted', 'In Progress', 'Awaiting Citizen', 'Resolved', 'Disputed', 'Escalated', 'Closed'];

export default function StaffComplaints() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(0);
  const [error, setError] = useState(null);

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdAt');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  useEffect(() => {
    setPage(1);
  }, [statusFilter, urgencyFilter, sortBy, searchQuery]);

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter, urgencyFilter, sortBy, searchQuery, page]);

  // Real-time live polling (every 8s)
  useEffect(() => {
    const timer = setInterval(() => {
      const params = { page, limit, sortBy };
      if (statusFilter !== 'All') params.status = statusFilter;
      if (urgencyFilter !== 'All') params.urgency = urgencyFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      staffApi.getComplaints(params).then(res => {
        if (res.data?.success) {
          setComplaints(res.data.data || []);
          setTotal(res.data.total ?? (res.data.data || []).length);
          setTotalPages(res.data.totalPages || 1);
        }
      }).catch(() => {});
    }, 8000);

    return () => clearInterval(timer);
  }, [statusFilter, urgencyFilter, sortBy, searchQuery, page]);

  const fetchComplaints = async (isManual = false) => {
    try {
      if (isManual) {
        setIsRefreshing(true);
        setRefreshCountdown(3);
        const timer = setInterval(() => {
          setRefreshCountdown(prev => (prev > 1 ? prev - 1 : 1));
        }, 1000);
        setTimeout(() => clearInterval(timer), 3200);
      } else {
        setLoading(true);
      }
      setError(null);
      const params = { page, limit, sortBy };
      if (statusFilter !== 'All') params.status = statusFilter;
      if (urgencyFilter !== 'All') params.urgency = urgencyFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const [res] = await Promise.all([
        staffApi.getComplaints(params),
        isManual ? new Promise(r => setTimeout(r, 3000)) : Promise.resolve()
      ]);
      if (res.data?.success) {
        setComplaints(res.data.data || []);
        setTotal(res.data.total ?? (res.data.data || []).length);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching staff complaints:', err);
      setError('Failed to retrieve department complaints.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setRefreshCountdown(0);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 gov-section-header">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[11px]">
              {user?.department?.name || 'Department Inbox'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Department Grievance Queue
          </h1>
          <p className="text-xs text-slate-500">
            Inspect incoming grievances, update field statuses, and record verified resolutions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchComplaints(true)}
            disabled={loading || isRefreshing}
            className="gov-btn-secondary text-xs py-2 px-3"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : loading ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? `Refreshing (${refreshCountdown || 3}s)...` : 'Refresh'}</span>
          </button>

          <Link
            to="/staff/dashboard"
            className="gov-btn-secondary text-xs py-2 px-3"
          >
            Overview
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="gov-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search ID, category, or area..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="gov-input pl-8 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Urgency Filter & Sort Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[11px] font-medium text-slate-500">Urgency:</span>
            {['All', 'Critical', 'High', 'Medium', 'Low'].map((urg) => (
              <button
                key={urg}
                onClick={() => setUrgencyFilter(urg)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  urgencyFilter === urg
                    ? 'bg-slate-900 text-white font-bold'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {urg}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="staff-sort-select" className="text-[11px] font-medium text-slate-500">
              Sort:
            </label>
            <select
              id="staff-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="createdAt">Newest first</option>
              <option value="overdue">Overdue first</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table of Department Complaints */}
      {loading ? (
        <div className="gov-card p-12 text-center text-xs text-slate-400">Loading department queue...</div>
      ) : complaints.length === 0 ? (
        <div className="gov-card p-12 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">No grievances in this queue</p>
          <p className="text-xs text-slate-500">New grievances routed to your department will appear here.</p>
        </div>
      ) : (
        <div className="gov-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="gov-table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Category & Problem Statement</th>
                  <th>Location</th>
                  <th>Submitted Date</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => {
                  const dateStr = new Date(c.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  });

                  return (
                    <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="font-mono font-bold text-blue-900 text-xs">
                        <Link to={`/staff/complaints/${c.complaintId}`} className="hover:underline">
                          {c.complaintId}
                        </Link>
                      </td>

                      <td className="max-w-xs">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {c.category}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {c.generatedProblemStatement || c.description}
                        </p>
                      </td>

                      <td className="text-xs text-slate-600 max-w-[180px] truncate">
                        {c.location?.address}
                      </td>

                      <td className="text-xs text-slate-500 font-mono">
                        {dateStr}
                      </td>

                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <UrgencyBadge urgency={c.urgency} size="sm" />
                          <SlaBadge slaDueAt={c.slaDueAt} urgency={c.urgency} status={c.status} size="sm" />
                          <ChronicAlertBadge chronicAlert={c.chronicAlert} size="sm" />
                          {c.supportCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                              ▲ {c.supportCount} {c.supportCount === 1 ? 'Upvote' : 'Upvotes'}
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <StatusBadge status={c.status} size="sm" />
                      </td>

                      <td className="text-right">
                        <Link
                          to={`/staff/complaints/${c.complaintId}`}
                          className="gov-btn-primary text-xs py-1.5 px-3"
                        >
                          <span>Process</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/60 text-xs text-slate-600">
            <span>
              Showing page <strong className="text-slate-900">{page}</strong> of{' '}
              <strong className="text-slate-900">{totalPages}</strong> ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="gov-btn-secondary text-xs py-1 px-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="gov-btn-secondary text-xs py-1 px-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
