import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Search,
  RefreshCw,
  ArrowRight,
  Building2
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/StatusBadge';
import UrgencyBadge from '../../components/UrgencyBadge';
import SlaBadge from '../../components/SlaBadge';

const TABS = [
  { key: 'ACTIVE', label: 'Active Reopened' },
  { key: 'RESOLVED', label: 'Resolved After Reopen' },
  { key: 'ALL', label: 'All Reopened' }
];

export default function StaffReopenedCases() {
  const { user } = useAuth();
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState('ACTIVE');
  const [search, setSearch] = useState('');

  const fetchReopened = useCallback(async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [res] = await Promise.all([
        staffApi.getComplaints({ limit: 200 }),
        isManual ? new Promise((r) => setTimeout(r, 450)) : Promise.resolve()
      ]);

      if (res.data?.success) {
        setComplaints(res.data.data || []);
        if (isManual) toast.success('Reopened cases refreshed.');
      }
    } catch {
      toast.error('Failed to load reopened cases.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchReopened(false);
  }, [fetchReopened]);

  const reopenedList = useMemo(() => {
    return complaints
      .filter((c) => {
        const hadDisputeUpdate = (c.progressUpdates || []).some((u) => u.status === 'Disputed');
        return c.status === 'Disputed' || Boolean(c.dispute?.isDisputed) || hadDisputeUpdate;
      })
      .map((c) => {
        const reopenCount = Math.max(
          c.dispute?.isDisputed || c.status === 'Disputed' ? 1 : 0,
          (c.progressUpdates || []).filter((u) => u.status === 'Disputed').length
        );
        const isResolved = ['Resolved', 'Closed'].includes(c.status);
        return { ...c, reopenCount, isResolved };
      });
  }, [complaints]);

  const stats = useMemo(() => {
    const total = reopenedList.length;
    const resolvedAfterReopen = reopenedList.filter((c) => c.isResolved).length;
    const active = total - resolvedAfterReopen;
    const recoveryPct = total > 0 ? Math.round((resolvedAfterReopen / total) * 100) : 0;
    return { total, active, resolvedAfterReopen, recoveryPct };
  }, [reopenedList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reopenedList.filter((c) => {
      if (tab === 'ACTIVE' && c.isResolved) return false;
      if (tab === 'RESOLVED' && !c.isResolved) return false;
      if (!q) return true;
      return (
        c.complaintId?.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q) ||
        c.dispute?.reason?.toLowerCase().includes(q) ||
        c.location?.address?.toLowerCase().includes(q)
      );
    });
  }, [reopenedList, tab, search]);

  return (
    <div className="space-y-5 pb-16">
      {/* Header */}
      <div className="gov-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-700 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>{user?.department?.name || 'Department'} • Citizen Appeals</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-red-600" />
            <span>Reopened Cases &amp; Appeal Tracker</span>
          </h1>
          <p className="text-xs text-slate-500">
            Track citizen-disputed or reopened grievances, view appeal reasons, and monitor post-reopen resolution progress.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchReopened(true)}
          disabled={loading || refreshing}
          className="gov-btn-secondary text-xs py-2 px-3 self-start lg:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing || loading ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gov-card p-4 border-red-200 bg-red-50/40">
          <span className="text-[11px] font-bold text-red-800 uppercase tracking-wider flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Active Reopened
          </span>
          <p className="text-2xl font-bold text-red-950 font-mono mt-1">{stats.active}</p>
          <span className="text-[11px] text-red-700">Needs re-inspection / work</span>
        </div>

        <div className="gov-card p-4 border-emerald-200 bg-emerald-50/40">
          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> Resolved After Reopen
          </span>
          <p className="text-2xl font-bold text-emerald-950 font-mono mt-1">{stats.resolvedAfterReopen}</p>
          <span className="text-[11px] text-emerald-700">Successfully closed after appeal</span>
        </div>

        <div className="gov-card p-4">
          <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-slate-700" /> Total Reopened
          </span>
          <p className="text-2xl font-bold text-slate-900 font-mono mt-1">{stats.total}</p>
          <span className="text-[11px] text-slate-500">All reopened cases in dept</span>
        </div>

        <div className="gov-card p-4 border-blue-200 bg-blue-50/40">
          <span className="text-[11px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Reopen Recovery Rate
          </span>
          <p className="text-2xl font-bold text-blue-950 font-mono mt-1">{stats.recoveryPct}%</p>
          <span className="text-[11px] text-blue-700">Reopened cases resolved</span>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="gov-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.key;
            const count =
              t.key === 'ACTIVE' ? stats.active : t.key === 'RESOLVED' ? stats.resolvedAfterReopen : stats.total;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active ? 'bg-[#0b2545] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{t.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, category, reason..."
            className="gov-input text-xs py-1.5 pl-9"
          />
        </div>
      </div>

      {/* Cases List */}
      <div className="space-y-3">
        {loading && complaints.length === 0 ? (
          <div className="gov-card p-10 text-center text-xs text-slate-500">Loading reopened cases...</div>
        ) : filtered.length === 0 ? (
          <div className="gov-card p-10 text-center text-xs text-slate-500">
            No reopened cases match this view.
          </div>
        ) : (
          filtered.map((c) => (
            <div
              key={c.complaintId}
              className="gov-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/staff/complaints/${c.complaintId}`}
                    className="font-mono text-sm font-bold text-blue-900 hover:underline"
                  >
                    {c.complaintId}
                  </Link>
                  <StatusBadge status={c.status} size="sm" />
                  <UrgencyBadge urgency={c.urgency} size="sm" />
                  <SlaBadge slaDueAt={c.slaDueAt} urgency={c.urgency} status={c.status} size="sm" />
                  <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-800 border border-red-200 text-[10px] font-bold">
                    Reopened {c.reopenCount}×
                  </span>
                </div>

                <p className="text-xs font-semibold text-slate-900">
                  {c.category} <span className="font-normal text-slate-500">• {c.location?.address}</span>
                </p>

                {c.dispute?.reason && (
                  <div className="p-2.5 rounded-lg bg-red-50/60 border border-red-200 text-xs text-red-950">
                    <strong>Appeal / Dispute Reason:</strong> &ldquo;{c.dispute.reason}&rdquo;
                  </div>
                )}
              </div>

              <Link
                to={`/staff/complaints/${c.complaintId}`}
                className="gov-btn-primary text-xs py-2 px-4 shrink-0 self-start lg:self-auto"
              >
                <span>{c.isResolved ? 'View Record' : 'Resume Work'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
