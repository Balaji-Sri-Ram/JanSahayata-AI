import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  Building2,
  ArrowRight
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import UrgencyBadge from '../../components/UrgencyBadge';
import StatusBadge from '../../components/StatusBadge';

export default function StaffTransferRequests() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const myDeptId = user?.department?.id;

  const fetchRequests = useCallback(async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [res] = await Promise.all([
        staffApi.getTransferRequests({ status: 'ALL' }),
        isManual ? new Promise((r) => setTimeout(r, 450)) : Promise.resolve()
      ]);

      if (res.data?.success) {
        setRequests(res.data.data || []);
        if (isManual) {
          toast.success('Transfer tracker updated.');
        }
      }
    } catch {
      toast.error('Failed to refresh department transfers.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRequests(false);
  }, [fetchRequests]);

  const { outgoing, incoming } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const outList = [];
    const inList = [];

    for (const item of requests) {
      const pt = item.pendingTransfer || {};
      if (statusFilter !== 'ALL' && pt.status !== statusFilter) continue;

      if (q) {
        const matches =
          item.complaintId?.toLowerCase().includes(q) ||
          pt.fromDepartment?.name?.toLowerCase().includes(q) ||
          pt.toDepartment?.name?.toLowerCase().includes(q) ||
          pt.reason?.toLowerCase().includes(q);
        if (!matches) continue;
      }

      if (myDeptId && pt.toDepartment?.id === myDeptId && pt.status === 'APPROVED') {
        inList.push(item);
      } else {
        outList.push(item);
      }
    }

    return { outgoing: outList, incoming: inList };
  }, [requests, statusFilter, search, myDeptId]);

  const renderTransferStepPill = (status) => {
    if (status === 'APPROVED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
          <CheckCircle2 className="w-3 h-3" /> Approved
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 text-red-800 border border-red-200 text-[10px] font-bold">
          <XCircle className="w-3 h-3" /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
        <Clock className="w-3 h-3" /> Awaiting Admin
      </span>
    );
  };

  return (
    <div className="space-y-5 pb-16">
      {/* Compact Officer Toolbar */}
      <div className="gov-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>{user?.department?.name || 'Department'} Queue</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-indigo-700" />
            <span>Department Transfer Board</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ID or reason..."
              className="gov-input text-xs py-1.5 pl-8"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter transfer status"
            className="gov-input text-xs py-1.5 w-auto"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Admin</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <button
            type="button"
            onClick={() => fetchRequests(true)}
            disabled={loading || refreshing}
            className="gov-btn-secondary text-xs py-1.5 px-3 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loading ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Officer Transfer Board: Outgoing vs Incoming */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Column 1: Outgoing Requests (Sent from this department) */}
        <section className="gov-card overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Outgoing Requests
                </h2>
                <p className="text-[11px] text-slate-500">Sent by your department for Admin approval</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-mono text-xs font-bold text-slate-800">
              {outgoing.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {loading && requests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading outgoing requests...</div>
            ) : outgoing.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No outgoing transfer requests found.
              </div>
            ) : (
              outgoing.map((item) => {
                const pt = item.pendingTransfer || {};
                const isApproved = pt.status === 'APPROVED';
                return (
                  <div key={item.complaintId} className="p-4 space-y-2.5 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {!isApproved ? (
                          <Link
                            to={`/staff/complaints/${item.complaintId}`}
                            className="font-mono text-xs font-bold text-blue-900 hover:underline"
                          >
                            {item.complaintId}
                          </Link>
                        ) : (
                          <span className="font-mono text-xs font-bold text-slate-700">
                            {item.complaintId}
                          </span>
                        )}
                        <UrgencyBadge urgency={item.urgency} size="sm" />
                      </div>
                      {renderTransferStepPill(pt.status)}
                    </div>

                    {/* 3-Step Visual Progress */}
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">Requested</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span
                        className={`px-2 py-0.5 rounded ${
                          pt.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-900 font-semibold'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        Admin Review
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span
                        className={`px-2 py-0.5 rounded ${
                          pt.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-900 font-semibold'
                            : pt.status === 'REJECTED'
                            ? 'bg-red-100 text-red-900 font-semibold'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {pt.status === 'REJECTED' ? 'Rejected' : `Moved → ${pt.toDepartment?.code || 'Target'}`}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-semibold text-indigo-800">To: {pt.toDepartment?.name}</span>
                      <p className="text-slate-600 mt-0.5">{pt.reason}</p>
                      {pt.adminNotes && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          <strong>Admin Note:</strong> {pt.adminNotes}
                        </p>
                      )}
                    </div>

                    <div className="text-[10px] text-slate-400 flex flex-wrap justify-between gap-2 pt-0.5">
                      <span>By {pt.requestedBy?.name || 'Officer'}</span>
                      <span>
                        {pt.reviewedAt
                          ? `${pt.status === 'APPROVED' ? 'Approved' : 'Reviewed'} by ${pt.reviewedByName || 'Super Admin'} • ${new Date(pt.reviewedAt).toLocaleDateString('en-IN')}`
                          : pt.requestedAt
                          ? `Sent ${new Date(pt.requestedAt).toLocaleDateString('en-IN')}`
                          : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Column 2: Incoming Transfers (Assigned into this department) */}
        <section className="gov-card overflow-hidden">
          <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center">
                <ArrowDownLeft className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                  Incoming to Your Dept
                </h2>
                <p className="text-[11px] text-indigo-700">Approved transfers now in your queue</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-white border border-indigo-200 font-mono text-xs font-bold text-indigo-900">
              {incoming.length}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {loading && requests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">Loading incoming transfers...</div>
            ) : incoming.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No incoming transfers assigned to your department yet.
              </div>
            ) : (
              incoming.map((item) => {
                const pt = item.pendingTransfer || {};
                return (
                  <div key={item.complaintId} className="p-4 space-y-2.5 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link
                          to={`/staff/complaints/${item.complaintId}`}
                          className="font-mono text-xs font-bold text-blue-900 hover:underline"
                        >
                          {item.complaintId}
                        </Link>
                        <StatusBadge status={item.status} size="sm" />
                        <UrgencyBadge urgency={item.urgency} size="sm" />
                      </div>

                      <Link
                        to={`/staff/complaints/${item.complaintId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold shrink-0"
                      >
                        <span>Open Case</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-semibold text-slate-800">
                        From: {pt.fromDepartment?.name || 'Previous Department'}
                      </span>
                      <p className="text-slate-600 mt-0.5">{pt.reason}</p>
                    </div>

                    <div className="text-[10px] text-slate-400 flex flex-wrap justify-between gap-2">
                      <span>Approved by {pt.reviewedByName || 'Super Admin'}</span>
                      {pt.reviewedAt && (
                        <span>{new Date(pt.reviewedAt).toLocaleString('en-IN')}</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
