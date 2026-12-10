import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Download,
  FileSpreadsheet,
  FileJson,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Star,
  BarChart3,
  Users,
  Building2,
  ShieldCheck,
  ArrowRightLeft,
  Database,
  ClipboardList,
  RefreshCw,
  RotateCcw,
  Mail,
  Send,
  Loader2,
  Check,
  QrCode
} from 'lucide-react';
import { adminApi, staffApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LocationQrPosterModal from './LocationQrPosterModal';
import {
  filterComplaintsByPeriod,
  getPeriodLabel,
  computeReportAnalytics,
  exportComplaintsCsv,
  exportDepartmentSummaryCsv,
  exportComplaintsJson,
  openMonthlyPdfReport,
  exportCitizensCsv,
  openCitizensPdfReport,
  exportEmployeesCsv,
  openEmployeesPdfReport,
  exportAuditLogsCsv,
  openAuditLogsPdfReport,
  exportTransferRequestsCsv,
  openTransferRequestsPdfReport,
  exportFullPlatformBackupJson,
  buildDatasetCsvPayload
} from '../utils/reportExport';

const PERIOD_MODES = [
  { id: 'month', label: 'Specific Month' },
  { id: '3months', label: 'Last 3 Months' },
  { id: '6months', label: 'Last 6 Months' },
  { id: 'year', label: 'Last 12 Months (Year)' },
  { id: 'custom', label: 'Custom Range' },
  { id: 'all', label: 'All Time' }
];

export default function ReportsExportCenter({
  complaints = [],
  citizens = [],
  employees = [],
  auditLogs = [],
  transferRequests = [],
  isAdminHub = false,
  onRefresh = null,
  isRefreshing = false,
  refreshCountdown = 0,
  reportTitle = 'JanSahayata Grievance Redressal Report',
  reportSubtitle = 'Government of India • JanSahayata (CPGRAMS)',
  filenamePrefix = 'jansahayata-report',
  showDepartmentFilter = false
}) {
  const defaultMonth = new Date().toISOString().slice(0, 7);
  const { user } = useAuth();
  const toast = useToast();
  const [dataset, setDataset] = useState('complaints'); // 'complaints' | 'citizens' | 'employees' | 'auditLogs' | 'transfers' | 'backup' | 'emailDispatch'
  const formatNowStamp = () =>
    new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  const [selectedFiles, setSelectedFiles] = useState(['complaints_csv']);
  const [emailTo, setEmailTo] = useState(() => user?.email || '');
  const [emailSubject, setEmailSubject] = useState(
    () => `[JanSahayata Report] Official Report Dispatch — ${formatNowStamp()}`
  );
  const [emailNote, setEmailNote] = useState(
    () => `Please find attached the official JanSahayata report(s) generated on ${formatNowStamp()}.`
  );
  const [dispatchMode, setDispatchMode] = useState('now'); // 'now' | 'schedule'
  const [scheduledFor, setScheduledFor] = useState('');
  const [recurrence, setRecurrence] = useState('daily'); // 'once' | 'daily' | 'weekly' | 'monthly'
  const [sendTime, setSendTime] = useState('09:00');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [dayOfMonth, setDayOfMonth] = useState(1);
  const [scheduledReports, setScheduledReports] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showQrPosterModal, setShowQrPosterModal] = useState(false);

  const loadScheduledReports = useCallback(async () => {
    try {
      setLoadingSchedules(true);
      const fetchFn = isAdminHub ? adminApi.getReportSchedules : staffApi.getReportSchedules;
      const res = await fetchFn();
      if (res.data?.success) {
        setScheduledReports(res.data.schedules || []);
      }
    } catch {
      // Ignore load errors
    } finally {
      setLoadingSchedules(false);
    }
  }, [isAdminHub]);

  useEffect(() => {
    if (dataset === 'emailDispatch') {
      loadScheduledReports();
    }
  }, [dataset, loadScheduledReports]);

  const handleCancelSchedule = async (scheduleId) => {
    try {
      const cancelFn = isAdminHub ? adminApi.cancelReportSchedule : staffApi.cancelReportSchedule;
      const res = await cancelFn(scheduleId);
      if (res.data?.success) {
        setScheduledReports((prev) => prev.filter((s) => s._id !== scheduleId));
        if (toast?.login) toast.login('Scheduled report cancelled.');
      }
    } catch (err) {
      setEmailError(err.response?.data?.message || 'Failed to cancel scheduled report.');
    }
  };
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [mode, setMode] = useState('all');
  const [monthValue, setMonthValue] = useState(defaultMonth);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [urgencyFilter, setUrgencyFilter] = useState('All');
  const [directoryStatusFilter, setDirectoryStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const departmentsList = useMemo(() => {
    const names = new Set();
    for (const c of complaints) {
      if (c.department?.name) names.add(c.department.name);
    }
    for (const e of employees) {
      if (e.department?.name) names.add(e.department.name);
    }
    return Array.from(names).sort();
  }, [complaints, employees]);

  const filteredComplaints = useMemo(() => {
    const byPeriod = filterComplaintsByPeriod(complaints, {
      mode,
      monthValue,
      startDate,
      endDate
    });
    return byPeriod.filter((c) => {
      if (showDepartmentFilter && deptFilter !== 'All' && (c.department?.name || '') !== deptFilter) {
        return false;
      }
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (urgencyFilter !== 'All' && (c.urgency || 'Medium') !== urgencyFilter) return false;
      return true;
    });
  }, [complaints, mode, monthValue, startDate, endDate, showDepartmentFilter, deptFilter, statusFilter, urgencyFilter]);

  const filteredCitizens = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return citizens.filter((c) => {
      if (directoryStatusFilter !== 'All' && (c.status || 'Active') !== directoryStatusFilter) return false;
      if (q && !(c.name || '').toLowerCase().includes(q) && !(c.email || '').toLowerCase().includes(q) && !(c.phone || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [citizens, directoryStatusFilter, searchTerm]);

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== 'All' && (e.department?.name || '') !== deptFilter) return false;
      if (directoryStatusFilter !== 'All' && (e.status || 'Active') !== directoryStatusFilter) return false;
      if (
        q &&
        !(e.name || '').toLowerCase().includes(q) &&
        !(e.email || '').toLowerCase().includes(q) &&
        !(e.employeeId || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [employees, deptFilter, directoryStatusFilter, searchTerm]);

  const filteredAuditLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (
        q &&
        !(l.action || '').toLowerCase().includes(q) &&
        !(l.details || '').toLowerCase().includes(q) &&
        !(l.performedBy?.name || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, searchTerm]);

  const filteredTransfers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transferRequests.filter((t) => {
      const st = t.pendingTransfer?.status || '';
      if (directoryStatusFilter !== 'All' && st !== directoryStatusFilter) return false;
      if (
        q &&
        !(t.complaintId || '').toLowerCase().includes(q) &&
        !(t.pendingTransfer?.toDepartment?.name || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [transferRequests, directoryStatusFilter, searchTerm]);

  const analytics = useMemo(() => computeReportAnalytics(filteredComplaints), [filteredComplaints]);
  const periodLabel = getPeriodLabel({ mode, monthValue, startDate, endDate });

  const datasetTabs = isAdminHub
    ? [
        { id: 'complaints', label: 'Complaints & Analytics', count: complaints.length, Icon: ClipboardList },
        { id: 'citizens', label: 'Citizens List', count: citizens.length, Icon: Users },
        { id: 'employees', label: 'Officers & Departments', count: employees.length, Icon: Building2 },
        { id: 'auditLogs', label: 'Audit Trail', count: auditLogs.length, Icon: ShieldCheck },
        { id: 'transfers', label: 'Transfer Requests', count: transferRequests.length, Icon: ArrowRightLeft },
        { id: 'backup', label: 'All-in-One Backup', count: null, Icon: Database }
      ]
    : [
        { id: 'complaints', label: 'Complaints & Analytics', count: complaints.length, Icon: ClipboardList }
      ];

  const activeCount =
    dataset === 'complaints'
      ? filteredComplaints.length
      : dataset === 'citizens'
      ? filteredCitizens.length
      : dataset === 'employees'
      ? filteredEmployees.length
      : dataset === 'auditLogs'
      ? filteredAuditLogs.length
      : dataset === 'transfers'
      ? filteredTransfers.length
      : complaints.length + citizens.length + employees.length + auditLogs.length + transferRequests.length;

  const activeReportMeta = (() => {
    if (dataset === 'citizens') {
      return {
        title: 'Registered Citizens Directory Report',
        period: 'Live Platform Directory',
        summaryRows: [
          { label: 'Total Matching Citizens', value: filteredCitizens.length },
          { label: 'Active Accounts', value: filteredCitizens.filter((c) => (c.status || 'Active') === 'Active').length }
        ]
      };
    }
    if (dataset === 'employees') {
      return {
        title: deptFilter !== 'All' ? `${deptFilter} — Officers Directory Report` : 'Department Officers & Staff Directory',
        period: 'Live Platform Directory',
        summaryRows: [
          { label: 'Total Matching Officers', value: filteredEmployees.length },
          { label: '2FA Enrolled', value: filteredEmployees.filter((e) => e.twoFactorEnabled).length }
        ]
      };
    }
    if (dataset === 'auditLogs') {
      return {
        title: 'System Security & Activity Audit Trail',
        period: 'Recent Audit Events',
        summaryRows: [{ label: 'Audit Events Included', value: filteredAuditLogs.length }]
      };
    }
    if (dataset === 'transfers') {
      return {
        title: 'Department Transfer Requests Report',
        period: 'Live Transfer Queue',
        summaryRows: [
          { label: 'Total Requests', value: filteredTransfers.length },
          { label: 'Pending', value: filteredTransfers.filter((t) => t.pendingTransfer?.status === 'PENDING').length }
        ]
      };
    }
    return {
      title: deptFilter !== 'All' ? `${deptFilter} — Grievance Report` : reportTitle,
      period: periodLabel,
      summaryRows: [
        { label: 'Total Grievances', value: analytics.total },
        { label: 'Active / Pending', value: analytics.active },
        { label: 'Resolved / Closed', value: `${analytics.resolved} (${analytics.resolutionRate}%)` },
        { label: 'SLA On-Time Compliance', value: `${analytics.slaComplianceRate}%` },
        { label: 'Escalated / Disputed', value: analytics.escalated }
      ]
    };
  })();

  const availableFileCards = [
    {
      id: 'complaints_csv',
      title: 'Grievance Register (Excel CSV)',
      desc: `${filteredComplaints.length} filtered complaint records`,
      Icon: FileSpreadsheet,
      color: 'bg-emerald-600 text-white'
    },
    {
      id: 'dept_summary_csv',
      title: 'Department Summary (Excel CSV)',
      desc: `${analytics.departmentBreakdown.length} departments & SLA rates`,
      Icon: BarChart3,
      color: 'bg-blue-700 text-white'
    },
    {
      id: 'complaints_json',
      title: 'Structured Analytics & Data (JSON)',
      desc: 'Full JSON snapshot with analytics',
      Icon: FileJson,
      color: 'bg-amber-500 text-slate-900'
    },
    ...(isAdminHub
      ? [
          {
            id: 'citizens_csv',
            title: 'Citizens Directory (Excel CSV)',
            desc: `${filteredCitizens.length} registered citizens`,
            Icon: Users,
            color: 'bg-sky-700 text-white'
          },
          {
            id: 'employees_csv',
            title: 'Officers & Staff (Excel CSV)',
            desc: `${filteredEmployees.length} department officials`,
            Icon: Building2,
            color: 'bg-indigo-700 text-white'
          },
          {
            id: 'audit_csv',
            title: 'Security Audit Trail (Excel CSV)',
            desc: `${filteredAuditLogs.length} audit log events`,
            Icon: ShieldCheck,
            color: 'bg-slate-800 text-white'
          },
          {
            id: 'transfers_csv',
            title: 'Transfer Requests (Excel CSV)',
            desc: `${filteredTransfers.length} department transfers`,
            Icon: ArrowRightLeft,
            color: 'bg-violet-700 text-white'
          }
        ]
      : [])
  ];

  const toggleFileSelection = (fileId) => {
    setSelectedFiles((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId]
    );
  };

  const buildSelectedAttachments = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    const out = [];

    if (selectedFiles.includes('complaints_csv')) {
      const p = buildDatasetCsvPayload('complaints', { complaints: filteredComplaints });
      out.push({ filename: p.filename, content: p.content, contentType: 'text/csv; charset=utf-8' });
    }
    if (selectedFiles.includes('dept_summary_csv')) {
      const headers = ['Department', 'Total', 'Active', 'Resolved', 'Escalated', 'Resolution %', 'Avg Hours'];
      const esc = (v) => {
        const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
        return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const rows = analytics.departmentBreakdown.map((d) => [
        d.department, d.total, d.active, d.resolved, d.escalated, `${d.resolutionRate}%`, d.avgHours ?? 'N/A'
      ]);
      out.push({
        filename: `jansahayata-department-summary-${dateTag}.csv`,
        content: '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n'),
        contentType: 'text/csv; charset=utf-8'
      });
    }
    if (selectedFiles.includes('complaints_json')) {
      out.push({
        filename: `jansahayata-analytics-${dateTag}.json`,
        content: JSON.stringify({ generatedAt: new Date().toISOString(), period: periodLabel, analytics, complaints: filteredComplaints }, null, 2),
        contentType: 'application/json; charset=utf-8'
      });
    }
    if (selectedFiles.includes('citizens_csv')) {
      const p = buildDatasetCsvPayload('citizens', { citizens: filteredCitizens });
      out.push({ filename: p.filename, content: p.content, contentType: 'text/csv; charset=utf-8' });
    }
    if (selectedFiles.includes('employees_csv')) {
      const p = buildDatasetCsvPayload('employees', { employees: filteredEmployees });
      out.push({ filename: p.filename, content: p.content, contentType: 'text/csv; charset=utf-8' });
    }
    if (selectedFiles.includes('audit_csv')) {
      const p = buildDatasetCsvPayload('auditLogs', { auditLogs: filteredAuditLogs });
      out.push({ filename: p.filename, content: p.content, contentType: 'text/csv; charset=utf-8' });
    }
    if (selectedFiles.includes('transfers_csv')) {
      const p = buildDatasetCsvPayload('transfers', { transferRequests: filteredTransfers });
      out.push({ filename: p.filename, content: p.content, contentType: 'text/csv; charset=utf-8' });
    }

    return out;
  };

  const handleSendReportEmail = async (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');

    const recipientList = emailTo
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (recipientList.length === 0 || recipientList.some((addr) => !emailRegex.test(addr))) {
      setEmailError('Please enter one or more valid comma-separated email addresses.');
      return;
    }

    if (selectedFiles.length === 0) {
      setEmailError('Please select at least one report file card to attach.');
      return;
    }

    if (dispatchMode === 'schedule' && recurrence === 'once' && !scheduledFor) {
      setEmailError('Please pick a future date and time for automatic dispatch.');
      return;
    }

    try {
      setSendingEmail(true);
      const attachments = buildSelectedAttachments();
      const senderFn = isAdminHub ? adminApi.sendReportEmail : staffApi.sendReportEmail;

      const schedulePayload =
        dispatchMode === 'schedule'
          ? recurrence === 'once'
            ? { recurrence: 'once', scheduledFor: new Date(scheduledFor).toISOString() }
            : { recurrence, sendTime, dayOfWeek, dayOfMonth }
          : {};

      const res = await senderFn({
        recipientEmail: recipientList.join(', '),
        subject: emailSubject.trim(),
        reportTitle: `${reportTitle} (${attachments.length} File${attachments.length > 1 ? 's' : ''})`,
        periodLabel,
        recordCount: filteredComplaints.length,
        note: emailNote.trim(),
        summaryRows: activeReportMeta.summaryRows,
        attachments,
        ...schedulePayload
      });

      if (res.data?.success) {
        const msg = res.data.message || `Report dispatched to ${recipientList.join(', ')}`;
        setEmailSuccess(msg);
        if (toast?.login) toast.login(msg);
        if (dispatchMode === 'schedule') {
          loadScheduledReports();
        }
      } else {
        setEmailError(res.data?.message || 'Failed to send report email.');
      }
    } catch (err) {
      setEmailError(err.response?.data?.message || 'Failed to dispatch report email.');
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Masthead */}
      <div className="bg-[#0b2545] text-white rounded-xl p-6 border border-[#163b6b] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[11px] font-bold">
              MASTER REPORTS &amp; EXPORTS HUB
            </span>
            <span className="text-xs text-slate-300">
              {dataset === 'complaints' ? periodLabel : 'Live Platform Directory'}
            </span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">
            {reportTitle}
          </h2>
          <p className="text-xs text-slate-300">
            Centralized reports, directory exports, and scheduled email dispatch across all departments.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap shrink-0">
          <div className="px-3.5 py-2 rounded-lg bg-white/10 border border-white/15 flex items-center gap-2.5">
            <span className="text-xl font-black text-amber-300 leading-none">{activeCount}</span>
            <span className="text-[10px] text-slate-200 font-bold uppercase tracking-wider leading-tight">
              Matching<br />Records
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDataset('emailDispatch')}
            className={`gov-btn-secondary text-xs py-2.5 px-3.5 flex items-center gap-1.5 font-bold transition-all cursor-pointer ${
              dataset === 'emailDispatch'
                ? 'bg-amber-400 border-amber-400 text-slate-900 hover:bg-amber-300'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            }`}
            title="Open Email Dispatch Center to send single or multiple report files"
          >
            <Mail className={`w-3.5 h-3.5 ${dataset === 'emailDispatch' ? 'text-slate-900' : 'text-amber-300'}`} />
            <span>Email Dispatch</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
              dataset === 'emailDispatch' ? 'bg-slate-900/15 text-slate-900' : 'bg-white/15 text-amber-200'
            }`}>
              {selectedFiles.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowQrPosterModal(true)}
            className="gov-btn-secondary bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs py-2.5 px-3.5 flex items-center gap-1.5 font-bold transition-all cursor-pointer"
            title="Generate printable Scan-to-Report Location QR Posters"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-300" />
            <span>QR Poster</span>
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="gov-btn-secondary bg-white/10 border-white/20 text-white hover:bg-white/20 text-xs py-2.5 px-3.5 flex items-center gap-1.5 font-bold transition-all disabled:opacity-70 cursor-pointer"
              title="Refresh all live portal records"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-300 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? `Refreshing (${refreshCountdown || 3}s)...` : 'Refresh Data'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Dataset Switcher (Single Line) */}
      <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1">
        {datasetTabs.map(({ id, label, count, Icon }) => {
          const active = dataset === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setDataset(id);
                setDirectoryStatusFilter('All');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#0b2545]/40 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-300' : 'text-[#0b2545]'}`} />
              <span>{label}</span>
              {count !== null && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── DATASET 1: COMPLAINTS & ANALYTICS ─────────────────────────────── */}
      {dataset === 'complaints' && (
        <>
          <div className="gov-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0b2545] uppercase tracking-wider">
                <Calendar className="w-4 h-4 text-blue-700" />
                <span>Select Timeframe &amp; Filters</span>
              </div>
              {(mode !== 'all' || deptFilter !== 'All' || statusFilter !== 'All' || urgencyFilter !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('all');
                    setDeptFilter('All');
                    setStatusFilter('All');
                    setUrgencyFilter('All');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {PERIOD_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    mode === m.id
                      ? 'bg-[#0b2545] text-white border-[#0b2545] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {mode === 'month' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Pick Month</label>
                  <input type="month" value={monthValue} onChange={(e) => setMonthValue(e.target.value)} className="gov-input text-xs py-2" />
                </div>
              )}

              {mode === 'custom' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">From Date</label>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="gov-input text-xs py-2" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">To Date</label>
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="gov-input text-xs py-2" />
                  </div>
                </>
              )}

              {showDepartmentFilter && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Specific Department</label>
                  <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="gov-input text-xs py-2">
                    <option value="All">All Departments</option>
                    {departmentsList.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Status</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Statuses</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Accepted">Accepted</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Awaiting Citizen">Awaiting Citizen</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Disputed">Disputed</option>
                  <option value="Escalated">Escalated</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Urgency</label>
                <select value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Urgencies</option>
                  <option value="Critical">Critical (24h SLA)</option>
                  <option value="High">High (72h SLA)</option>
                  <option value="Medium">Medium (7d SLA)</option>
                  <option value="Low">Low (15d SLA)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => openMonthlyPdfReport({
                title: deptFilter !== 'All' ? `${deptFilter} — Grievance Report` : reportTitle,
                subtitle: reportSubtitle,
                periodLabel,
                complaints: filteredComplaints,
                isAdminHub,
                governanceStats: isAdminHub
                  ? {
                      citizensCount: citizens.length,
                      employeesCount: employees.length,
                      transfersCount: transferRequests.length,
                      auditLogsCount: auditLogs.length
                    }
                  : null
              })}
              className="gov-card p-4 text-left hover:border-[#0b2545] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="w-9 h-9 rounded-lg bg-[#0b2545] text-white flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </span>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-[#0b2545]" />
              </div>
              <div className="text-sm font-bold text-[#0b2545]">Comprehensive PDF</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Executive KPIs, SLA, status bars, department matrix &amp; detailed register.
              </p>
            </button>

            <button
              type="button"
              onClick={() => exportComplaintsCsv(filteredComplaints, `${filenamePrefix}-register`)}
              className="gov-card p-4 text-left hover:border-emerald-600 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <FileSpreadsheet className="w-4 h-4" />
                </span>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-700" />
              </div>
              <div className="text-sm font-bold text-[#0b2545]">Full Register (Excel CSV)</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                All {filteredComplaints.length} records with citizen details, descriptions &amp; resolution notes.
              </p>
            </button>

            <button
              type="button"
              onClick={() => exportDepartmentSummaryCsv(analytics, `${filenamePrefix}-departments`)}
              className="gov-card p-4 text-left hover:border-blue-600 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </span>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-700" />
              </div>
              <div className="text-sm font-bold text-[#0b2545]">Department Summary CSV</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Department-wise counts, resolution rates &amp; average turnaround hours.
              </p>
            </button>

            <button
              type="button"
              onClick={() => exportComplaintsJson(filteredComplaints, analytics, `${filenamePrefix}-data`)}
              className="gov-card p-4 text-left hover:border-amber-600 hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="w-9 h-9 rounded-lg bg-amber-500 text-slate-900 flex items-center justify-center">
                  <FileJson className="w-4 h-4" />
                </span>
                <Download className="w-4 h-4 text-slate-400 group-hover:text-amber-700" />
              </div>
              <div className="text-sm font-bold text-[#0b2545]">Structured Data (JSON)</div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Complete analytics summary and raw complaint records.
              </p>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Total Filed</div>
              <div className="text-xl font-black text-[#0b2545] mt-1">{analytics.total}</div>
            </div>
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Active</div>
              <div className="text-xl font-black text-blue-700 mt-1">{analytics.active}</div>
            </div>
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Resolved
              </div>
              <div className="text-xl font-black text-emerald-700 mt-1">{analytics.resolved} ({analytics.resolutionRate}%)</div>
            </div>
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-600" /> SLA On-Time
              </div>
              <div className="text-xl font-black text-sky-700 mt-1">{analytics.slaComplianceRate}%</div>
            </div>
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-red-600" /> Escalated
              </div>
              <div className="text-xl font-black text-red-600 mt-1">{analytics.escalated}</div>
            </div>
            <div className="gov-card p-3.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-500" /> Avg Rating
              </div>
              <div className="text-xl font-black text-amber-600 mt-1">
                {analytics.avgRating !== null ? `${analytics.avgRating} ★` : 'N/A'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="gov-card p-4 space-y-3">
              <h3 className="text-xs font-bold text-[#0b2545] uppercase tracking-wider flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-blue-700" />
                <span>Status Distribution ({periodLabel})</span>
              </h3>
              {analytics.statusBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No records match the selected filters.</p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.statusBreakdown.map((s) => (
                    <div key={s.status} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{s.status}</span>
                        <span className="font-bold text-slate-900">{s.count} ({s.pct}%)</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${s.pct}%`, backgroundColor: s.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="gov-card p-4 space-y-3 overflow-x-auto">
              <h3 className="text-xs font-bold text-[#0b2545] uppercase tracking-wider">
                Urgency &amp; SLA Compliance
              </h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[11px] text-slate-500 uppercase">
                    <th className="py-1.5">Urgency</th>
                    <th className="py-1.5">Total</th>
                    <th className="py-1.5">On-Time</th>
                    <th className="py-1.5">Breached</th>
                    <th className="py-1.5">SLA %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.urgencyBreakdown.map((u) => (
                    <tr key={u.urgency}>
                      <td className="py-2 font-semibold text-slate-800">{u.urgency}</td>
                      <td className="py-2">{u.total}</td>
                      <td className="py-2 text-emerald-700 font-semibold">{u.withinSla}</td>
                      <td className={`py-2 font-semibold ${u.breached > 0 ? 'text-red-600' : 'text-slate-400'}`}>{u.breached}</td>
                      <td className="py-2 font-bold text-[#0b2545]">{u.compliancePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="gov-card overflow-x-auto">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0b2545] uppercase tracking-wider">
                Matching Grievances Preview (Showing {Math.min(filteredComplaints.length, 10)} of {filteredComplaints.length})
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">{periodLabel}</span>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2 text-left">Complaint ID</th>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Department &amp; Category</th>
                  <th className="px-4 py-2 text-left">Urgency</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      No grievances match the selected timeframe or filters.
                    </td>
                  </tr>
                ) : (
                  filteredComplaints.slice(0, 10).map((c) => (
                    <tr key={c._id || c.complaintId} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#0b2545]">{c.complaintId}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-800">{c.department?.name || 'Department'}</div>
                        <div className="text-[11px] text-slate-500">{c.category}</div>
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-700">{c.urgency || 'Medium'}</td>
                      <td className="px-4 py-2.5 font-bold text-[#0b2545]">{c.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ─── DATASET 2: CITIZENS DIRECTORY ─────────────────────────────────── */}
      {dataset === 'citizens' && (
        <div className="space-y-4">
          <div className="gov-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Search Citizen</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Name, email, or phone..."
                  className="gov-input text-xs py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Account Status</label>
                <select value={directoryStatusFilter} onChange={(e) => setDirectoryStatusFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Citizens</option>
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openCitizensPdfReport({ citizens: filteredCitizens, subtitle: reportSubtitle })}
                className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Citizens PDF</span>
              </button>
              <button
                type="button"
                onClick={() => exportCitizensCsv(filteredCitizens)}
                className="gov-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel CSV</span>
              </button>
            </div>
          </div>

          <div className="gov-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5 text-left">Name</th>
                  <th className="px-4 py-2.5 text-left">Email</th>
                  <th className="px-4 py-2.5 text-left">Phone</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                  <th className="px-4 py-2.5 text-left">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCitizens.slice(0, 50).map((c) => (
                  <tr key={c._id || c.email} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{c.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{c.email}</td>
                    <td className="px-4 py-2.5 text-slate-600">{c.phone || '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (c.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>{c.status || 'Active'}</span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── DATASET 3: OFFICERS & DEPARTMENTS ─────────────────────────────── */}
      {dataset === 'employees' && (
        <div className="space-y-4">
          <div className="gov-card p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-end justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Search Officer</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Name, email, or Employee ID..."
                  className="gov-input text-xs py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Specific Department</label>
                <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Departments</option>
                  {departmentsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Status</label>
                <select value={directoryStatusFilter} onChange={(e) => setDirectoryStatusFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Officers</option>
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openEmployeesPdfReport({
                  employees: filteredEmployees,
                  subtitle: reportSubtitle,
                  badgeLabel: deptFilter === 'All' ? 'All Departments' : deptFilter
                })}
                className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Officers PDF</span>
              </button>
              <button
                type="button"
                onClick={() => exportEmployeesCsv(filteredEmployees)}
                className="gov-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel CSV</span>
              </button>
            </div>
          </div>

          <div className="gov-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5 text-left">Employee ID</th>
                  <th className="px-4 py-2.5 text-left">Officer</th>
                  <th className="px-4 py-2.5 text-left">Department</th>
                  <th className="px-4 py-2.5 text-left">Designation</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.slice(0, 50).map((e) => (
                  <tr key={e._id || e.email} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#0b2545]">{e.employeeId || '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-slate-900">{e.name}</div>
                      <div className="text-[11px] text-slate-500">{e.email}</div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{e.department?.name || 'All'}</td>
                    <td className="px-4 py-2.5 text-slate-600">{e.designation || 'Officer'}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (e.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}>{e.status || 'Active'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── DATASET 4: AUDIT TRAIL ────────────────────────────────────────── */}
      {dataset === 'auditLogs' && (
        <div className="space-y-4">
          <div className="gov-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Filter Audit Events</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Action, actor name, or details..."
                className="gov-input text-xs py-2"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openAuditLogsPdfReport({ auditLogs: filteredAuditLogs, subtitle: reportSubtitle })}
                className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Audit PDF</span>
              </button>
              <button
                type="button"
                onClick={() => exportAuditLogsCsv(filteredAuditLogs)}
                className="gov-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel CSV</span>
              </button>
            </div>
          </div>

          <div className="gov-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5 text-left">Time</th>
                  <th className="px-4 py-2.5 text-left">Action</th>
                  <th className="px-4 py-2.5 text-left">Performed By</th>
                  <th className="px-4 py-2.5 text-left">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAuditLogs.slice(0, 40).map((l, idx) => (
                  <tr key={l._id || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {l.createdAt || l.timestamp ? new Date(l.createdAt || l.timestamp).toLocaleString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#0b2545]">{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-700">{l.performedBy?.name || 'System'}</td>
                    <td className="px-4 py-2.5 text-slate-600">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── DATASET 5: TRANSFER REQUESTS ──────────────────────────────────── */}
      {dataset === 'transfers' && (
        <div className="space-y-4">
          <div className="gov-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Search Transfer</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Complaint ID or target department..."
                  className="gov-input text-xs py-2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Transfer Status</label>
                <select value={directoryStatusFilter} onChange={(e) => setDirectoryStatusFilter(e.target.value)} className="gov-input text-xs py-2">
                  <option value="All">All Requests</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openTransferRequestsPdfReport({ transfers: filteredTransfers, subtitle: reportSubtitle })}
                className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2 px-3.5 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Transfers PDF</span>
              </button>
              <button
                type="button"
                onClick={() => exportTransferRequestsCsv(filteredTransfers)}
                className="gov-btn-secondary text-xs py-2 px-3.5 flex items-center gap-1.5 font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                <span>Excel CSV</span>
              </button>
            </div>
          </div>

          <div className="gov-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5 text-left">Complaint ID</th>
                  <th className="px-4 py-2.5 text-left">From → To</th>
                  <th className="px-4 py-2.5 text-left">Status</th>
                  <th className="px-4 py-2.5 text-left">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      No transfer requests match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredTransfers.slice(0, 40).map((t) => (
                    <tr key={t._id || t.complaintId} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#0b2545]">{t.complaintId}</td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {(t.pendingTransfer?.fromDepartment?.name || t.department?.name || 'Dept')} →{' '}
                        <strong>{t.pendingTransfer?.toDepartment?.name || 'Target'}</strong>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.pendingTransfer?.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : t.pendingTransfer?.status === 'REJECTED'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}>
                          {t.pendingTransfer?.status || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{t.pendingTransfer?.reason || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── DATASET 6: ALL-IN-ONE PLATFORM BACKUP ─────────────────────────── */}
      {dataset === 'backup' && (
        <div className="gov-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#0b2545]">Full Platform Export &amp; Backup</h3>
              <p className="text-xs text-slate-600 mt-1">
                Download every dataset across JanSahayata in one click — Complaints, Citizens, Officers, Audit Logs, and Department Transfers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportFullPlatformBackupJson({
                complaints,
                citizens,
                employees,
                auditLogs,
                transferRequests
              })}
              className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2.5 px-4 flex items-center gap-2 shrink-0"
            >
              <Database className="w-4 h-4 text-amber-300" />
              <span>Download Complete Backup (JSON)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <button type="button" onClick={() => exportComplaintsCsv(complaints)} className="p-3.5 rounded-xl border border-slate-200 hover:border-[#0b2545] text-left cursor-pointer">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Complaints CSV</div>
              <div className="text-lg font-black text-[#0b2545] mt-1">{complaints.length} rows</div>
            </button>
            <button type="button" onClick={() => exportCitizensCsv(citizens)} className="p-3.5 rounded-xl border border-slate-200 hover:border-[#0b2545] text-left cursor-pointer">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Citizens CSV</div>
              <div className="text-lg font-black text-[#0b2545] mt-1">{citizens.length} rows</div>
            </button>
            <button type="button" onClick={() => exportEmployeesCsv(employees)} className="p-3.5 rounded-xl border border-slate-200 hover:border-[#0b2545] text-left cursor-pointer">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Officers CSV</div>
              <div className="text-lg font-black text-[#0b2545] mt-1">{employees.length} rows</div>
            </button>
            <button type="button" onClick={() => exportAuditLogsCsv(auditLogs)} className="p-3.5 rounded-xl border border-slate-200 hover:border-[#0b2545] text-left cursor-pointer">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Audit Logs CSV</div>
              <div className="text-lg font-black text-[#0b2545] mt-1">{auditLogs.length} rows</div>
            </button>
            <button type="button" onClick={() => exportTransferRequestsCsv(transferRequests)} className="p-3.5 rounded-xl border border-slate-200 hover:border-[#0b2545] text-left cursor-pointer">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Transfers CSV</div>
              <div className="text-lg font-black text-[#0b2545] mt-1">{transferRequests.length} rows</div>
            </button>
          </div>
        </div>
      )}

      {/* ─── DATASET 7: EMAIL DISPATCH CENTER (SINGLE OR MULTIPLE FILES) ────── */}
      {dataset === 'emailDispatch' && (
        <form onSubmit={handleSendReportEmail} className="space-y-5">
          {/* Step 1: Card-based File Selector */}
          <div className="gov-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0b2545]">
                  1. Select Report File(s) to Attach (Single or Multiple)
                </h3>
                <p className="text-xs text-slate-500">
                  Click cards to include one or multiple CSV/JSON files in the same email.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0b2545] text-[11px] font-bold">
                  {selectedFiles.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFiles(availableFileCards.map((c) => c.id))}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedFiles([])}
                  className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {availableFileCards.map((card) => {
                const isSelected = selectedFiles.includes(card.id);
                const CardIcon = card.Icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => toggleFileSelection(card.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? 'border-[#0b2545] bg-blue-50/50 ring-1 ring-[#0b2545] shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.color}`}>
                      <CardIcon className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[#0b2545] truncate">{card.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{card.desc}</div>
                    </div>
                    <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                      isSelected ? 'bg-[#0b2545] border-[#0b2545] text-white' : 'border-slate-300 bg-white'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Recipient, Subject (auto date/time), Message & Schedule */}
          <div className="gov-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0b2545]">
                2. Email Details, Subject (Auto Date &amp; Time) &amp; Delivery Schedule
              </h3>
              <button
                type="button"
                onClick={() => {
                  const stamp = formatNowStamp();
                  setEmailSubject(`[JanSahayata Report] Official Report Dispatch — ${stamp}`);
                  setEmailNote(`Please find attached the official JanSahayata report(s) generated on ${stamp}.`);
                }}
                className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Stamp Current Date &amp; Time
              </button>
            </div>

            {emailError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {emailError}
              </div>
            )}
            {emailSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{emailSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Recipient Email(s) *
                </label>
                <input
                  type="text"
                  required
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="collector@gov.in, nodal@jansahayata.gov.in"
                  className="gov-input text-xs py-2.5"
                />
                <p className="text-[10px] text-slate-400 mt-1">Separate multiple emails with commas.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Email Subject (Includes Date &amp; Time) *
                </label>
                <input
                  type="text"
                  required
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="gov-input text-xs py-2.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Message / Cover Note
              </label>
              <textarea
                rows={3}
                value={emailNote}
                onChange={(e) => setEmailNote(e.target.value)}
                className="gov-input text-xs py-2"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setDispatchMode('now')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      dispatchMode === 'now'
                        ? 'bg-[#0b2545] text-white border-[#0b2545]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Send Immediately
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchMode('schedule')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      dispatchMode === 'schedule'
                        ? 'bg-[#0b2545] text-white border-[#0b2545]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Schedule / Recurring Email
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={sendingEmail || selectedFiles.length === 0}
                  className="gov-btn-primary bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs py-2.5 px-5 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {sendingEmail ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{dispatchMode === 'schedule' ? 'Scheduling...' : 'Sending...'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-amber-300" />
                      <span>
                        {dispatchMode === 'schedule'
                          ? `Schedule (${selectedFiles.length} File${selectedFiles.length === 1 ? '' : 's'})`
                          : `Send Email (${selectedFiles.length} File${selectedFiles.length === 1 ? '' : 's'})`}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {dispatchMode === 'schedule' && (
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  {/* Quick Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase mr-1">Quick Presets:</span>
                    <button
                      type="button"
                      onClick={() => { setRecurrence('daily'); setSendTime('09:00'); }}
                      className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#0b2545] text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Every Morning (9:00 AM)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRecurrence('weekly'); setDayOfWeek(1); setSendTime('09:00'); }}
                      className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#0b2545] text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Every Monday (9:00 AM)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRecurrence('monthly'); setDayOfMonth(1); setSendTime('09:00'); }}
                      className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:border-[#0b2545] text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      1st of Every Month (9:00 AM)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Frequency</label>
                      <select
                        value={recurrence}
                        onChange={(e) => setRecurrence(e.target.value)}
                        className="gov-select text-xs py-1.5 w-full"
                      >
                        <option value="daily">Daily (Every Day)</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="once">One-Time (Specific Date)</option>
                      </select>
                    </div>

                    {recurrence === 'once' ? (
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Send Date &amp; Time</label>
                        <input
                          type="datetime-local"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                          className="gov-input text-xs py-1.5 w-full"
                        />
                      </div>
                    ) : (
                      <>
                        {recurrence === 'weekly' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Day of Week</label>
                            <select
                              value={dayOfWeek}
                              onChange={(e) => setDayOfWeek(Number(e.target.value))}
                              className="gov-select text-xs py-1.5 w-full"
                            >
                              <option value={1}>Monday</option>
                              <option value={2}>Tuesday</option>
                              <option value={3}>Wednesday</option>
                              <option value={4}>Thursday</option>
                              <option value={5}>Friday</option>
                              <option value={6}>Saturday</option>
                              <option value={0}>Sunday</option>
                            </select>
                          </div>
                        )}
                        {recurrence === 'monthly' && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Day of Month (1–28)</label>
                            <input
                              type="number"
                              min={1}
                              max={28}
                              value={dayOfMonth}
                              onChange={(e) => setDayOfMonth(Math.min(28, Math.max(1, Number(e.target.value) || 1)))}
                              className="gov-input text-xs py-1.5 w-full"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Time (24h)</label>
                          <input
                            type="time"
                            value={sendTime}
                            onChange={(e) => setSendTime(e.target.value)}
                            className="gov-input text-xs py-1.5 w-full"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Active Scheduled Dispatches */}
            {(loadingSchedules || scheduledReports.length > 0) && (
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0b2545] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    Active Scheduled Email Dispatches ({scheduledReports.length})
                  </span>
                  <button
                    type="button"
                    onClick={loadScheduledReports}
                    className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Refresh
                  </button>
                </div>
                {loadingSchedules ? (
                  <p className="text-[11px] text-slate-500">Loading schedules...</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {scheduledReports.map((sched) => (
                      <div key={sched._id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-slate-800">
                            {sched.reportTitle} <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 ml-1">{sched.recurrence}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            To: {sched.recipientEmail} • Next run: {new Date(sched.nextRunAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCancelSchedule(sched._id)}
                          className="self-start sm:self-center px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      )}
      {showQrPosterModal && (
        <LocationQrPosterModal
          defaultDeptId={user?.department?.id || 'railway'}
          onClose={() => setShowQrPosterModal(false)}
        />
      )}
    </div>
  );
}
