import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  Download,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import UrgencyBadge from '../../components/UrgencyBadge';
import StatusBadge from '../../components/StatusBadge';

const STATUS_TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'All History' }
];

export default function AdminTransferRequests() {
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [transferLogs, setTransferLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshCountdown, setRefreshCountdown] = useState(0);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [reqRes, logsRes] = await Promise.allSettled([
        adminApi.getTransferRequests({ status: 'ALL' }),
        adminApi.getAuditLogs({ limit: 150 })
      ]);

      if (reqRes.status === 'fulfilled' && reqRes.value.data?.success) {
        setRequests(reqRes.value.data.data || []);
      }
      if (logsRes.status === 'fulfilled' && logsRes.value.data?.success) {
        const allLogs = logsRes.value.data.logs || logsRes.value.data.data || [];
        setTransferLogs(
          allLogs.filter((l) =>
            ['COMPLAINT_TRANSFER_REQUESTED', 'COMPLAINT_TRANSFER_APPROVED', 'COMPLAINT_TRANSFER_REJECTED', 'COMPLAINT_TRANSFERRED'].includes(l.action)
          )
        );
      }
    } catch {
      toast.error('Failed to load transfer requests.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshCountdown(3);
    const timer = setInterval(() => {
      setRefreshCountdown((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    try {
      await Promise.all([
        fetchData(),
        new Promise((resolve) => setTimeout(resolve, 3000))
      ]);
      toast.login('Transfer queue refreshed.');
    } finally {
      clearInterval(timer);
      setRefreshCountdown(0);
      setIsRefreshing(false);
    }
  };

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of requests) {
      const s = r.pendingTransfer?.status;
      if (s === 'PENDING') pending += 1;
      else if (s === 'APPROVED') approved += 1;
      else if (s === 'REJECTED') rejected += 1;
    }
    return { pending, approved, rejected, total: requests.length };
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((item) => {
      const pt = item.pendingTransfer || {};
      if (statusFilter !== 'ALL' && pt.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.complaintId?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        pt.fromDepartment?.name?.toLowerCase().includes(q) ||
        pt.toDepartment?.name?.toLowerCase().includes(q) ||
        pt.reason?.toLowerCase().includes(q) ||
        pt.requestedBy?.name?.toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, search]);

  const handleApprove = async (complaintId) => {
    try {
      setActingId(complaintId);
      const res = await adminApi.approveTransferRequest(complaintId);
      if (res.data?.success) {
        toast.success(res.data.message || `Transfer approved for ${complaintId}.`);
        await fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve transfer.');
    } finally {
      setActingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectingId) return;
    try {
      setActingId(rejectingId);
      const res = await adminApi.rejectTransferRequest(rejectingId, {
        reason: rejectReason.trim() || 'Rejected by Super Admin'
      });
      if (res.data?.success) {
        toast.success(res.data.message || `Transfer rejected for ${rejectingId}.`);
        setRejectingId(null);
        setRejectReason('');
        await fetchData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject transfer.');
    } finally {
      setActingId(null);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.warning('No transfer records to export.');
      return;
    }
    const headers = [
      'Complaint ID',
      'Transfer Status',
      'From Department',
      'To Department',
      'Reason',
      'Requested By',
      'Requested At',
      'Reviewed By',
      'Reviewed At',
      'Admin Notes'
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((item) => {
      const pt = item.pendingTransfer || {};
      return [
        item.complaintId,
        pt.status,
        pt.fromDepartment?.name || '',
        pt.toDepartment?.name || '',
        pt.reason || '',
        pt.requestedBy?.name || '',
        pt.requestedAt ? new Date(pt.requestedAt).toISOString() : '',
        pt.reviewedByName || '',
        pt.reviewedAt ? new Date(pt.reviewedAt).toISOString() : '',
        pt.adminNotes || ''
      ].map(esc).join(',');
    });
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jansahayata-transfer-approvals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} transfer record(s).`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Clean Header */}
      <div className="gov-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-700" />
            <span>Super Admin Governance • Department Reassignment Queue</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-indigo-700" />
            <span>Department Transfer Approvals &amp; Tracker</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review officer transfer requests, approve or reject department changes, and audit all historical transfers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing || loading}
            className="gov-btn-secondary text-xs py-2 px-3"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || loading ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? `Refreshing (${refreshCountdown || 3}s)...` : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="gov-btn-primary text-xs py-2 px-3.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gov-card p-4 border-amber-200 bg-amber-50/40">
          <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Pending Approval
          </span>
          <p className="text-2xl font-bold text-amber-950 font-mono mt-1">{counts.pending}</p>
          <span className="text-[11px] text-amber-700">Awaiting Super Admin decision</span>
        </div>

        <div className="gov-card p-4 border-emerald-200 bg-emerald-50/40">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
          <p className="text-2xl font-bold text-emerald-950 font-mono mt-1">{counts.approved}</p>
          <span className="text-[11px] text-emerald-700">Moved to new department</span>
        </div>

        <div className="gov-card p-4 border-red-200 bg-red-50/40">
          <span className="text-[11px] font-bold text-red-800 uppercase tracking-wider flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" /> Rejected
          </span>
          <p className="text-2xl font-bold text-red-950 font-mono mt-1">{counts.rejected}</p>
          <span className="text-[11px] text-red-700">Retained in original department</span>
        </div>

        <div className="gov-card p-4">
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-700" /> Total Tracked
          </span>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-1">{counts.total}</p>
          <span className="text-[11px] text-slate-500">All transfer requests</span>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="gov-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((t) => {
            const active = statusFilter === t.key;
            const badgeCount =
              t.key === 'PENDING'
                ? counts.pending
                : t.key === 'APPROVED'
                ? counts.approved
                : t.key === 'REJECTED'
                ? counts.rejected
                : counts.total;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#0b2545] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {badgeCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, department, officer..."
            className="gov-input text-xs py-2 pl-8"
          />
        </div>
      </div>

      {/* Transfer Requests List */}
      <div className="space-y-3">
        {loading && requests.length === 0 ? (
          <div className="gov-card p-10 text-center text-xs text-slate-500">
            Loading department transfer requests...
          </div>
        ) : filtered.length === 0 ? (
          <div className="gov-card p-10 text-center text-xs text-slate-500">
            No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} transfer requests found.
          </div>
        ) : (
          filtered.map((item) => {
            const pt = item.pendingTransfer || {};
            const isPending = pt.status === 'PENDING';
            const isApproved = pt.status === 'APPROVED';
            const busy = actingId === item.complaintId;

            return (
              <div
                key={item.complaintId}
                className="gov-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/staff/complaints/${item.complaintId}`}
                      className="font-mono text-sm font-bold text-blue-900 hover:underline"
                    >
                      {item.complaintId}
                    </Link>
                    <StatusBadge status={item.status} size="sm" />
                    <UrgencyBadge urgency={item.urgency} size="sm" />
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        isPending
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : isApproved
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {pt.status}
                    </span>
                  </div>

                  {/* What changed */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                    <span className="text-slate-600">Department Change:</span>
                    <span>{pt.fromDepartment?.name || item.department?.name || 'Previous'}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="text-indigo-700">{pt.toDepartment?.name || 'Target Department'}</span>
                  </div>

                  <p className="text-xs text-slate-700">
                    <strong className="text-slate-900">Officer Reason:</strong> {pt.reason || '—'}
                  </p>

                  {pt.adminNotes && (
                    <p className="text-xs text-slate-700">
                      <strong className="text-slate-900">Admin Note:</strong> {pt.adminNotes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span>
                      Requested by <strong className="text-slate-700">{pt.requestedBy?.name || 'Super Admin'}</strong>
                      {pt.requestedBy?.designation ? ` (${pt.requestedBy.designation})` : ''}
                      {pt.requestedAt ? ` on ${new Date(pt.requestedAt).toLocaleString('en-IN')}` : ''}
                    </span>
                    {pt.reviewedAt && (
                      <span>
                        Reviewed by <strong className="text-slate-700">{pt.reviewedByName || 'Super Admin'}</strong> on{' '}
                        {new Date(pt.reviewedAt).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>

                {isPending && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRejectingId(item.complaintId);
                        setRejectReason('');
                      }}
                      className="gov-btn-secondary text-xs py-2 px-3.5 border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleApprove(item.complaintId)}
                      className="gov-btn-primary bg-indigo-600 hover:bg-indigo-700 text-xs py-2 px-4 disabled:opacity-50"
                    >
                      {busy ? 'Approving...' : 'Approve Transfer'}
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Transfer Audit Trail */}
      {transferLogs.length > 0 && (
        <div className="gov-card p-5 space-y-3">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Transfer Change Audit Log ({transferLogs.length})
          </h2>
          <div className="divide-y divide-slate-100">
            {transferLogs.slice(0, 15).map((log) => (
              <div key={log._id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-800 mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-700">{log.details}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectingId && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setRejectingId(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-sm font-bold text-slate-900">
              Reject Transfer Request ({rejectingId})
            </h2>
            <form onSubmit={handleRejectSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason / Admin Note (optional)
                </label>
                <textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g., This falls under your department jurisdiction per SOP."
                  className="gov-input text-xs py-2 resize-y"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingId(null)}
                  className="gov-btn-secondary text-xs py-2 px-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actingId === rejectingId}
                  className="gov-btn-primary bg-red-600 hover:bg-red-700 text-xs py-2 px-3.5"
                >
                  {actingId === rejectingId ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
