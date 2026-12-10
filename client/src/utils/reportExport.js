function escapeCsvCell(val) {
  const str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getPeriodLabel({ mode = 'all', monthValue = '', startDate = '', endDate = '' } = {}) {
  if (mode === 'month' && monthValue) {
    const [y, m] = monthValue.split('-').map(Number);
    if (y && m) {
      return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    }
    return monthValue;
  }
  if (mode === '3months') return 'Last 3 Months (Quarterly)';
  if (mode === '6months') return 'Last 6 Months (Half-Yearly)';
  if (mode === 'year') return 'Last 12 Months (Annual)';
  if (mode === 'custom' && (startDate || endDate)) {
    return `${startDate || 'Start'} to ${endDate || 'Present'}`;
  }
  return 'All Time';
}

export function filterComplaintsByPeriod(complaints = [], { mode = 'all', monthValue = '', startDate = '', endDate = '' } = {}) {
  if (!Array.isArray(complaints)) return [];
  const now = new Date();

  return complaints.filter((c) => {
    const created = c.createdAt ? new Date(c.createdAt) : null;
    if (!created || Number.isNaN(created.getTime())) return mode === 'all';

    if (mode === 'month' && monthValue) {
      const [y, m] = monthValue.split('-').map(Number);
      return created.getFullYear() === y && created.getMonth() + 1 === m;
    }
    if (mode === '3months') {
      const cutoff = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      return created >= cutoff;
    }
    if (mode === '6months') {
      const cutoff = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
      return created >= cutoff;
    }
    if (mode === 'year') {
      const cutoff = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      return created >= cutoff;
    }
    if (mode === 'custom') {
      if (startDate) {
        const s = new Date(`${startDate}T00:00:00`);
        if (created < s) return false;
      }
      if (endDate) {
        const e = new Date(`${endDate}T23:59:59`);
        if (created > e) return false;
      }
      return true;
    }
    return true;
  });
}

export function computeReportAnalytics(complaints = []) {
  const total = complaints.length;
  const resolvedList = complaints.filter((c) => c.status === 'Resolved' || c.status === 'Closed');
  const resolved = resolvedList.length;
  const escalated = complaints.filter((c) => c.status === 'Escalated' || c.status === 'Disputed').length;
  const active = Math.max(0, total - resolved);
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  let slaTrackedCount = 0;
  let slaWithinCount = 0;
  let slaBreachedCount = 0;
  const nowMs = Date.now();

  let totalResHours = 0;
  let resHoursCount = 0;
  let ratingSum = 0;
  let ratingCount = 0;

  const statusCounts = new Map();
  const urgencyMap = new Map([
    ['Critical', { total: 0, within: 0, breached: 0 }],
    ['High', { total: 0, within: 0, breached: 0 }],
    ['Medium', { total: 0, within: 0, breached: 0 }],
    ['Low', { total: 0, within: 0, breached: 0 }]
  ]);
  const deptMap = new Map();
  const catMap = new Map();
  const monthMap = new Map();

  for (const c of complaints) {
    const status = c.status || 'Submitted';
    statusCounts.set(status, (statusCounts.get(status) || 0) + 1);

    const urgency = urgencyMap.has(c.urgency) ? c.urgency : 'Medium';
    const urgEntry = urgencyMap.get(urgency);
    urgEntry.total += 1;

    const isDone = status === 'Resolved' || status === 'Closed';
    if (c.slaDueAt) {
      slaTrackedCount += 1;
      const dueMs = new Date(c.slaDueAt).getTime();
      const endMs = isDone && c.resolution?.resolvedAt
        ? new Date(c.resolution.resolvedAt).getTime()
        : nowMs;
      if (endMs <= dueMs) {
        slaWithinCount += 1;
        urgEntry.within += 1;
      } else {
        slaBreachedCount += 1;
        urgEntry.breached += 1;
      }
    }

    let resHours = null;
    if (isDone && c.createdAt && (c.resolution?.resolvedAt || c.updatedAt)) {
      const startMs = new Date(c.createdAt).getTime();
      const endMs = new Date(c.resolution?.resolvedAt || c.updatedAt).getTime();
      if (endMs >= startMs) {
        resHours = (endMs - startMs) / (1000 * 60 * 60);
        totalResHours += resHours;
        resHoursCount += 1;
      }
    }

    if (typeof c.verification?.rating === 'number' && c.verification.rating > 0) {
      ratingSum += c.verification.rating;
      ratingCount += 1;
    }

    const deptName = c.department?.name || 'Other Services';
    const deptEntry = deptMap.get(deptName) || {
      department: deptName,
      total: 0,
      active: 0,
      resolved: 0,
      escalated: 0,
      hoursSum: 0,
      hoursCount: 0
    };
    deptEntry.total += 1;
    if (isDone) deptEntry.resolved += 1;
    else deptEntry.active += 1;
    if (status === 'Escalated' || status === 'Disputed') deptEntry.escalated += 1;
    if (resHours !== null) {
      deptEntry.hoursSum += resHours;
      deptEntry.hoursCount += 1;
    }
    deptMap.set(deptName, deptEntry);

    const catName = c.category || 'Other';
    const catEntry = catMap.get(catName) || { category: catName, count: 0, resolved: 0 };
    catEntry.count += 1;
    if (isDone) catEntry.resolved += 1;
    catMap.set(catName, catEntry);

    if (c.createdAt) {
      const d = new Date(c.createdAt);
      if (!Number.isNaN(d.getTime())) {
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
        const mEntry = monthMap.get(monthKey) || { monthKey, label, total: 0, resolved: 0, escalated: 0 };
        mEntry.total += 1;
        if (isDone) mEntry.resolved += 1;
        if (status === 'Escalated' || status === 'Disputed') mEntry.escalated += 1;
        monthMap.set(monthKey, mEntry);
      }
    }
  }

  const slaComplianceRate = slaTrackedCount > 0 ? Math.round((slaWithinCount / slaTrackedCount) * 100) : 100;
  const avgResolutionHours = resHoursCount > 0 ? Math.round((totalResHours / resHoursCount) * 10) / 10 : 0;
  const avgRating = ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 10) / 10 : null;

  const statusColors = {
    Submitted: '#2563eb',
    'Under Review': '#d97706',
    Accepted: '#0284c7',
    'In Progress': '#0ea5e9',
    'Awaiting Citizen': '#f59e0b',
    Resolved: '#059669',
    Closed: '#475569',
    Disputed: '#dc2626',
    Escalated: '#7c3aed'
  };

  const statusBreakdown = Array.from(statusCounts.entries())
    .map(([status, count]) => ({
      status,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
      color: statusColors[status] || '#0b2545'
    }))
    .sort((a, b) => b.count - a.count);

  const urgencyBreakdown = Array.from(urgencyMap.entries()).map(([urgency, d]) => ({
    urgency,
    total: d.total,
    withinSla: d.within,
    breached: d.breached,
    compliancePct: d.total > 0 ? Math.round((d.within / d.total) * 100) : 100
  }));

  const departmentBreakdown = Array.from(deptMap.values())
    .map((d) => ({
      department: d.department,
      total: d.total,
      active: d.active,
      resolved: d.resolved,
      escalated: d.escalated,
      resolutionRate: d.total > 0 ? Math.round((d.resolved / d.total) * 100) : 0,
      avgHours: d.hoursCount > 0 ? Math.round((d.hoursSum / d.hoursCount) * 10) / 10 : null
    }))
    .sort((a, b) => b.total - a.total);

  const categoryBreakdown = Array.from(catMap.values())
    .map((c) => ({
      ...c,
      pct: total > 0 ? Math.round((c.count / total) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count);

  const monthlyTrend = Array.from(monthMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  return {
    total,
    active,
    resolved,
    escalated,
    resolutionRate,
    slaTrackedCount,
    slaWithinCount,
    slaBreachedCount,
    slaComplianceRate,
    avgResolutionHours,
    avgRating,
    ratingCount,
    statusBreakdown,
    urgencyBreakdown,
    departmentBreakdown,
    categoryBreakdown,
    monthlyTrend
  };
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportComplaintsCsv(complaints = [], filenamePrefix = 'jansahayata-grievances') {
  const headers = [
    'Complaint ID',
    'Filed Date',
    'Department',
    'Category',
    'Urgency',
    'Status',
    'Citizen Name',
    'Citizen Email',
    'Citizen Phone',
    'Location',
    'Problem Description',
    'Resolution Notes',
    'SLA Due Date',
    'Resolved Date',
    'Citizen Rating'
  ];

  const rows = complaints.map((c) => [
    c.complaintId || '',
    c.createdAt ? new Date(c.createdAt).toLocaleString('en-IN') : '',
    c.department?.name || 'Public Department',
    c.category || '',
    c.urgency || 'Medium',
    c.status || '',
    c.citizenDetails?.name || 'Citizen',
    c.citizenDetails?.email || '',
    c.citizenDetails?.phone || '',
    c.location?.address || 'Public Premises',
    c.generatedProblemStatement || c.description || '',
    c.resolution?.notes || '',
    c.slaDueAt ? new Date(c.slaDueAt).toLocaleString('en-IN') : '',
    c.resolution?.resolvedAt ? new Date(c.resolution.resolvedAt).toLocaleString('en-IN') : '',
    c.verification?.rating ? `${c.verification.rating}/5` : ''
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `${filenamePrefix}-${dateTag}.csv`
  );
}

export function exportDepartmentSummaryCsv(analytics, filenamePrefix = 'jansahayata-department-summary') {
  const headers = [
    'Department',
    'Total Grievances',
    'Active / Pending',
    'Resolved / Closed',
    'Escalated / Disputed',
    'Resolution Rate (%)',
    'Avg Resolution Time (Hours)'
  ];

  const rows = (analytics?.departmentBreakdown || []).map((d) => [
    d.department,
    d.total,
    d.active,
    d.resolved,
    d.escalated,
    `${d.resolutionRate}%`,
    d.avgHours !== null ? d.avgHours : 'N/A'
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
    `${filenamePrefix}-${dateTag}.csv`
  );
}

export function exportComplaintsJson(complaints = [], analytics = null, filenamePrefix = 'jansahayata-export') {
  const payload = {
    generatedAt: new Date().toISOString(),
    platform: 'JanSahayata (CPGRAMS)',
    summary: analytics || computeReportAnalytics(complaints),
    complaints
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }),
    `${filenamePrefix}-${dateTag}.json`
  );
}

function printHtmlInPlace(html) {
  const existing = document.getElementById('jansahayata-pdf-print-frame');
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const iframe = document.createElement('iframe');
  iframe.id = 'jansahayata-pdf-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(html);
  doc.close();

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Ignore print errors
    }
  };

  iframe.onload = () => setTimeout(triggerPrint, 100);
  setTimeout(triggerPrint, 250);
}

export function openMonthlyPdfReport({
  title = 'Comprehensive Grievance Redressal Report',
  subtitle = 'Government of India • JanSahayata (CPGRAMS)',
  periodLabel = 'All Time',
  complaints = [],
  summaryCounts = null,
  isAdminHub = false,
  governanceStats = null
}) {
  const analytics = computeReportAnalytics(complaints);
  const total = summaryCounts?.total ?? analytics.total;
  const resolved = summaryCounts?.resolved ?? analytics.resolved;
  const escalated = summaryCounts?.escalated ?? analytics.escalated;
  const active = Math.max(0, total - resolved);
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const nowMs = Date.now();
  const slaBreachedActive = complaints.filter(
    (c) => !['Resolved', 'Closed'].includes(c.status) && c.slaDueAt && new Date(c.slaDueAt).getTime() < nowMs
  ).length;
  const highPriorityActive = complaints.filter(
    (c) => !['Resolved', 'Closed'].includes(c.status) && ['Critical', 'High'].includes(c.urgency)
  ).length;
  const reopenedOrDisputed = complaints.filter((c) => ['Reopened', 'Disputed'].includes(c.status)).length;

  const statusBarsHtml = analytics.statusBreakdown
    .map(
      (s) => `
      <div class="bar-row">
        <div class="bar-label"><span>${escapeHtml(s.status)}</span><span><strong>${s.count}</strong> (${s.pct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${s.pct}%;background:${s.color};"></div></div>
      </div>`
    )
    .join('');

  const urgencyRowsHtml = analytics.urgencyBreakdown
    .map(
      (u) => `
      <tr>
        <td><strong>${escapeHtml(u.urgency)}</strong></td>
        <td>${u.total}</td>
        <td style="color:#047857;font-weight:700;">${u.withinSla}</td>
        <td style="color:${u.breached > 0 ? '#dc2626' : '#64748b'};font-weight:700;">${u.breached}</td>
        <td><strong>${u.compliancePct}%</strong></td>
      </tr>`
    )
    .join('');

  const deptRowsHtml = analytics.departmentBreakdown
    .map(
      (d) => `
      <tr>
        <td><strong>${escapeHtml(d.department)}</strong></td>
        <td>${d.total}</td>
        <td>${d.active}</td>
        <td style="color:#047857;font-weight:700;">${d.resolved}</td>
        <td style="color:${d.escalated > 0 ? '#dc2626' : '#64748b'};font-weight:700;">${d.escalated}</td>
        <td><strong>${d.resolutionRate}%</strong></td>
        <td>${d.avgHours !== null ? `${d.avgHours}h` : '—'}</td>
      </tr>`
    )
    .join('');

  const categoryRowsHtml = analytics.categoryBreakdown
    .slice(0, 12)
    .map(
      (c) => `
      <tr>
        <td>${escapeHtml(c.category)}</td>
        <td><strong>${c.count}</strong></td>
        <td>${c.resolved}</td>
        <td>${c.pct}%</td>
      </tr>`
    )
    .join('');

  const monthlyRowsHtml = analytics.monthlyTrend
    .map(
      (m) => `
      <tr>
        <td><strong>${escapeHtml(m.label)}</strong></td>
        <td>${m.total}</td>
        <td style="color:#047857;font-weight:700;">${m.resolved}</td>
        <td style="color:${m.escalated > 0 ? '#dc2626' : '#64748b'};font-weight:700;">${m.escalated}</td>
        <td>${m.total > 0 ? Math.round((m.resolved / m.total) * 100) : 0}%</td>
      </tr>`
    )
    .join('');

  const registerRowsHtml = complaints
    .slice(0, 300)
    .map((c) => {
      const desc = (c.generatedProblemStatement || c.description || '').slice(0, 160);
      const resNotes = (c.resolution?.notes || '').slice(0, 110);
      return `
      <tr>
        <td style="font-family:monospace;font-weight:700;white-space:nowrap;">${escapeHtml(c.complaintId)}<br/><span style="color:#64748b;font-weight:400;font-size:9px;">${c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : ''}</span></td>
        <td><strong>${escapeHtml(c.department?.name || '')}</strong><br/><span style="color:#475569;">${escapeHtml(c.category || '')}</span></td>
        <td><strong>${escapeHtml(c.status || '')}</strong><br/><span style="color:#64748b;">${escapeHtml(c.urgency || 'Medium')}</span></td>
        <td>${escapeHtml(c.citizenDetails?.name || 'Citizen')}<br/><span style="color:#64748b;">${escapeHtml(c.location?.address || 'Public Premises')}</span></td>
        <td>${escapeHtml(desc)}${resNotes ? `<br/><span style="color:#047857;"><strong>Resolution:</strong> ${escapeHtml(resNotes)}</span>` : ''}</td>
      </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #ffffff; }
    .tricolor { height: 5px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); border-radius: 3px; margin-bottom: 10px; }
    .masthead { background: #0b2545; color: #ffffff; padding: 18px 22px; border-radius: 10px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .masthead h1 { margin: 0; font-size: 18px; font-weight: 800; color: #ffffff; }
    .masthead p { margin: 4px 0 0; font-size: 11px; color: #cbd5e1; }
    .period-pill { background: #f59e0b; color: #0f172a; font-size: 10px; font-weight: 800; padding: 5px 10px; border-radius: 6px; text-transform: uppercase; white-space: nowrap; }
    .kpis { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 16px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; background: #f8fafc; }
    .kpi .label { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.3px; }
    .kpi .val { font-size: 18px; font-weight: 800; color: #0b2545; margin-top: 3px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .panel { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; break-inside: avoid; }
    .panel h2 { margin: 0 0 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; color: #0b2545; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    .bar-row { margin-bottom: 7px; }
    .bar-label { display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 3px; color: #334155; }
    .bar-track { height: 7px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #0b2545; color: #ffffff; font-weight: 700; font-size: 9.5px; text-transform: uppercase; }
    tr { break-inside: avoid; }
    .section-title { font-size: 12px; font-weight: 800; text-transform: uppercase; color: #0b2545; margin: 16px 0 8px; border-left: 4px solid #0b2545; padding-left: 8px; }
    .footer-sign { margin-top: 18px; padding-top: 10px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
    @page { size: A4; margin: 12mm; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="tricolor"></div>
  <div class="masthead">
    <div>
      <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;color:#fbbf24;margin-bottom:4px;">
        ${isAdminHub ? 'National Directorate • Super Admin Executive Report' : 'Departmental Operational Report'}
      </div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)} • Generated ${new Date().toLocaleString('en-IN')}</p>
    </div>
    <div class="period-pill">Period: ${escapeHtml(periodLabel)}</div>
  </div>

  ${isAdminHub && governanceStats ? `
  <div class="section-title">Platform Governance Overview</div>
  <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px;">
    <div class="kpi"><div class="label">Registered Citizens</div><div class="val">${governanceStats.citizensCount ?? 0}</div></div>
    <div class="kpi"><div class="label">Department Officers</div><div class="val">${governanceStats.employeesCount ?? 0}</div></div>
    <div class="kpi"><div class="label">Transfer Requests</div><div class="val">${governanceStats.transfersCount ?? 0}</div></div>
    <div class="kpi"><div class="label">Audit Log Events</div><div class="val">${governanceStats.auditLogsCount ?? 0}</div></div>
  </div>
  ` : ''}

  ${!isAdminHub ? `
  <div class="section-title">Department Operational Action Queue</div>
  <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px;">
    <div class="kpi"><div class="label">SLA Overdue (Active)</div><div class="val" style="color:${slaBreachedActive > 0 ? '#dc2626' : '#047857'};">${slaBreachedActive}</div></div>
    <div class="kpi"><div class="label">Critical / High Active</div><div class="val" style="color:#d97706;">${highPriorityActive}</div></div>
    <div class="kpi"><div class="label">Reopened / Disputed</div><div class="val" style="color:#7c3aed;">${reopenedOrDisputed}</div></div>
    <div class="kpi"><div class="label">Escalated Cases</div><div class="val" style="color:#dc2626;">${escalated}</div></div>
  </div>
  ` : ''}

  <div class="kpis">
    <div class="kpi"><div class="label">Total Filed</div><div class="val">${total}</div></div>
    <div class="kpi"><div class="label">Active / Pending</div><div class="val">${active}</div></div>
    <div class="kpi"><div class="label">Resolved / Closed</div><div class="val" style="color:#047857;">${resolved}</div></div>
    <div class="kpi"><div class="label">Resolution Rate</div><div class="val">${resolutionRate}%</div></div>
    <div class="kpi"><div class="label">SLA On-Time</div><div class="val" style="color:#0284c7;">${analytics.slaComplianceRate}%</div></div>
    <div class="kpi"><div class="label">Citizen Rating</div><div class="val" style="color:#d97706;">${analytics.avgRating !== null ? `${analytics.avgRating} ★` : 'N/A'}</div></div>
  </div>

  <div class="grid-2">
    <div class="panel">
      <h2>Status Distribution</h2>
      ${statusBarsHtml || '<p style="font-size:10px;color:#64748b;">No grievances in selected period.</p>'}
    </div>
    <div class="panel">
      <h2>Urgency &amp; SLA Compliance</h2>
      <table>
        <thead><tr><th>Urgency</th><th>Total</th><th>On-Time</th><th>Breached</th><th>SLA %</th></tr></thead>
        <tbody>${urgencyRowsHtml}</tbody>
      </table>
    </div>
  </div>

  <div class="grid-2">
    <div class="panel">
      <h2>Top Grievance Categories</h2>
      <table>
        <thead><tr><th>Category</th><th>Total</th><th>Resolved</th><th>Share</th></tr></thead>
        <tbody>${categoryRowsHtml || '<tr><td colspan="4">No data</td></tr>'}</tbody>
      </table>
    </div>
    <div class="panel">
      <h2>Monthly Volume Trend</h2>
      <table>
        <thead><tr><th>Month</th><th>Filed</th><th>Resolved</th><th>Escalated</th><th>Rate</th></tr></thead>
        <tbody>${monthlyRowsHtml || '<tr><td colspan="5">No data</td></tr>'}</tbody>
      </table>
    </div>
  </div>

  ${isAdminHub && deptRowsHtml ? `<div class="section-title">Department Performance Matrix</div><table><thead><tr><th>Department</th><th>Total</th><th>Active</th><th>Resolved</th><th>Escalated</th><th>Resolution %</th><th>Avg Time</th></tr></thead><tbody>${deptRowsHtml}</tbody></table>` : ''}

  <div class="section-title">Detailed Grievance Register (${Math.min(complaints.length, 300)} of ${complaints.length} Records)</div>
  <table>
    <thead>
      <tr>
        <th style="width:15%;">ID &amp; Date</th>
        <th style="width:18%;">Department &amp; Category</th>
        <th style="width:12%;">Status &amp; Urgency</th>
        <th style="width:20%;">Citizen &amp; Location</th>
        <th style="width:35%;">Problem Statement &amp; Resolution</th>
      </tr>
    </thead>
    <tbody>${registerRowsHtml || '<tr><td colspan="5">No grievances recorded for this period.</td></tr>'}</tbody>
  </table>

  <div class="footer-sign">
    <span>Official System-Generated Report • JanSahayata (CPGRAMS)</span>
    <span>Escalated/Disputed: ${escalated} • Avg Resolution Time: ${analytics.avgResolutionHours || '—'}h</span>
  </div>
</body>
</html>`;

  printHtmlInPlace(html);
}

function openStyledTablePdf({ title, subtitle, badgeLabel, headers = [], rows = [], summaryItems = [] }) {
  const kpisHtml = summaryItems
    .map((item) => `<div class="kpi"><div class="label">${escapeHtml(item.label)}</div><div class="val">${escapeHtml(item.value)}</div></div>`)
    .join('');

  const headHtml = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const bodyHtml = rows.length
    ? rows
        .slice(0, 400)
        .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
        .join('')
    : `<tr><td colspan="${headers.length || 1}">No matching records found.</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 20px; background: #fff; }
    .tricolor { height: 5px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); border-radius: 3px; margin-bottom: 10px; }
    .masthead { background: #0b2545; color: #fff; padding: 16px 20px; border-radius: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .masthead h1 { margin: 0; font-size: 17px; font-weight: 800; }
    .masthead p { margin: 4px 0 0; font-size: 11px; color: #cbd5e1; }
    .badge { background: #f59e0b; color: #0f172a; font-size: 10px; font-weight: 800; padding: 5px 10px; border-radius: 6px; text-transform: uppercase; white-space: nowrap; }
    .kpis { display: grid; grid-template-columns: repeat(${Math.max(1, Math.min(4, summaryItems.length))}, 1fr); gap: 8px; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; background: #f8fafc; }
    .kpi .label { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi .val { font-size: 18px; font-weight: 800; color: #0b2545; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #0b2545; color: #fff; font-weight: 700; font-size: 9.5px; text-transform: uppercase; }
    tr { break-inside: avoid; }
    @page { size: A4; margin: 12mm; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="tricolor"></div>
  <div class="masthead">
    <div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)} • Generated ${new Date().toLocaleString('en-IN')}</p>
    </div>
    ${badgeLabel ? `<div class="badge">${escapeHtml(badgeLabel)}</div>` : ''}
  </div>
  ${summaryItems.length ? `<div class="kpis">${kpisHtml}</div>` : ''}
  <table>
    <thead><tr>${headHtml}</tr></thead>
    <tbody>${bodyHtml}</tbody>
  </table>
</body>
</html>`;

  printHtmlInPlace(html);
}

function downloadGenericCsv(headers, rows, filename) {
  const csvContent = '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  triggerDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportCitizensCsv(citizens = [], prefix = 'jansahayata-citizens') {
  const headers = ['Name', 'Email', 'Phone', 'Status', 'Registered Date'];
  const rows = citizens.map((c) => [
    c.name || '',
    c.email || '',
    c.phone || '',
    c.status || 'Active',
    c.createdAt ? new Date(c.createdAt).toLocaleString('en-IN') : ''
  ]);
  downloadGenericCsv(headers, rows, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function openCitizensPdfReport({ citizens = [], subtitle = 'JanSahayata (CPGRAMS)', badgeLabel = 'Citizens Directory' }) {
  const activeCount = citizens.filter((c) => (c.status || 'Active') === 'Active').length;
  const disabledCount = citizens.length - activeCount;
  openStyledTablePdf({
    title: 'Registered Citizens Directory Report',
    subtitle,
    badgeLabel,
    summaryItems: [
      { label: 'Total Citizens', value: citizens.length },
      { label: 'Active Accounts', value: activeCount },
      { label: 'Disabled Accounts', value: disabledCount }
    ],
    headers: ['Name', 'Email', 'Phone', 'Status', 'Registered Date'],
    rows: citizens.map((c) => [
      c.name || '',
      c.email || '',
      c.phone || '—',
      c.status || 'Active',
      c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : ''
    ])
  });
}

export function exportEmployeesCsv(employees = [], prefix = 'jansahayata-officers') {
  const headers = ['Employee ID', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Status', '2FA Enabled', 'Joined Date'];
  const rows = employees.map((e) => [
    e.employeeId || '',
    e.name || '',
    e.email || '',
    e.phone || '',
    e.department?.name || 'All / Directorate',
    e.designation || '',
    e.status || 'Active',
    e.twoFactorEnabled ? 'Yes' : 'No',
    e.createdAt ? new Date(e.createdAt).toLocaleString('en-IN') : ''
  ]);
  downloadGenericCsv(headers, rows, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function openEmployeesPdfReport({ employees = [], subtitle = 'JanSahayata (CPGRAMS)', badgeLabel = 'All Departments' }) {
  const activeCount = employees.filter((e) => (e.status || 'Active') === 'Active').length;
  const twoFaCount = employees.filter((e) => e.twoFactorEnabled).length;
  openStyledTablePdf({
    title: 'Department Officers & Staff Directory Report',
    subtitle,
    badgeLabel,
    summaryItems: [
      { label: 'Total Officials', value: employees.length },
      { label: 'Active', value: activeCount },
      { label: '2FA Enabled', value: twoFaCount }
    ],
    headers: ['Employee ID', 'Name', 'Department', 'Designation', 'Email / Phone', 'Status', '2FA'],
    rows: employees.map((e) => [
      e.employeeId || '—',
      e.name || '',
      e.department?.name || 'All / Directorate',
      e.designation || 'Officer',
      `${e.email || ''} ${e.phone ? `(${e.phone})` : ''}`,
      e.status || 'Active',
      e.twoFactorEnabled ? 'Enabled' : 'Pending'
    ])
  });
}

export function exportAuditLogsCsv(auditLogs = [], prefix = 'jansahayata-audit-logs') {
  const headers = ['Timestamp', 'Action', 'Performed By', 'Role', 'Target Type', 'Target ID', 'Details', 'IP Address'];
  const rows = auditLogs.map((l) => [
    l.createdAt || l.timestamp ? new Date(l.createdAt || l.timestamp).toLocaleString('en-IN') : '',
    l.action || '',
    l.performedBy?.name || 'System',
    l.performedBy?.role || '',
    l.targetType || '',
    l.targetId || '',
    l.details || '',
    l.ipAddress || ''
  ]);
  downloadGenericCsv(headers, rows, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function openAuditLogsPdfReport({ auditLogs = [], subtitle = 'JanSahayata (CPGRAMS)', badgeLabel = 'Security Audit Trail' }) {
  openStyledTablePdf({
    title: 'System Security & Activity Audit Trail',
    subtitle,
    badgeLabel,
    summaryItems: [
      { label: 'Audit Events', value: auditLogs.length }
    ],
    headers: ['Timestamp', 'Action', 'Performed By', 'Target', 'Details'],
    rows: auditLogs.map((l) => [
      l.createdAt || l.timestamp ? new Date(l.createdAt || l.timestamp).toLocaleString('en-IN') : '',
      l.action || '',
      `${l.performedBy?.name || 'System'} (${l.performedBy?.role || 'SYSTEM'})`,
      `${l.targetType || ''} ${l.targetId || ''}`,
      l.details || ''
    ])
  });
}

export function exportTransferRequestsCsv(transfers = [], prefix = 'jansahayata-transfers') {
  const headers = ['Complaint ID', 'From Department', 'To Department', 'Requested By', 'Status', 'Reason', 'Requested At'];
  const rows = transfers.map((t) => [
    t.complaintId || '',
    t.pendingTransfer?.fromDepartment?.name || t.department?.name || '',
    t.pendingTransfer?.toDepartment?.name || '',
    t.pendingTransfer?.requestedBy?.name || '',
    t.pendingTransfer?.status || '',
    t.pendingTransfer?.reason || '',
    t.pendingTransfer?.requestedAt ? new Date(t.pendingTransfer.requestedAt).toLocaleString('en-IN') : ''
  ]);
  downloadGenericCsv(headers, rows, `${prefix}-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function openTransferRequestsPdfReport({ transfers = [], subtitle = 'JanSahayata (CPGRAMS)', badgeLabel = 'Department Transfers' }) {
  openStyledTablePdf({
    title: 'Department Transfer Requests Report',
    subtitle,
    badgeLabel,
    summaryItems: [
      { label: 'Total Requests', value: transfers.length },
      { label: 'Pending', value: transfers.filter((t) => t.pendingTransfer?.status === 'PENDING').length }
    ],
    headers: ['Complaint ID', 'From Dept', 'To Dept', 'Requested By', 'Status', 'Reason'],
    rows: transfers.map((t) => [
      t.complaintId || '',
      t.pendingTransfer?.fromDepartment?.name || t.department?.name || '',
      t.pendingTransfer?.toDepartment?.name || '',
      t.pendingTransfer?.requestedBy?.name || '',
      t.pendingTransfer?.status || '',
      t.pendingTransfer?.reason || ''
    ])
  });
}

export function exportFullPlatformBackupJson({
  complaints = [],
  citizens = [],
  employees = [],
  auditLogs = [],
  transferRequests = []
}) {
  const payload = {
    exportedAt: new Date().toISOString(),
    platform: 'JanSahayata (CPGRAMS)',
    counts: {
      complaints: complaints.length,
      citizens: citizens.length,
      employees: employees.length,
      auditLogs: auditLogs.length,
      transferRequests: transferRequests.length
    },
    analytics: computeReportAnalytics(complaints),
    complaints,
    citizens,
    employees,
    auditLogs,
    transferRequests
  };
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }),
    `jansahayata-full-platform-backup-${dateTag}.json`
  );
}

export function buildDatasetCsvPayload(dataset, { complaints = [], citizens = [], employees = [], auditLogs = [], transferRequests = [] } = {}) {
  const toCsv = (headers, rows) => '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const dateTag = new Date().toISOString().slice(0, 10);

  if (dataset === 'citizens') {
    return {
      filename: `jansahayata-citizens-${dateTag}.csv`,
      content: toCsv(
        ['Name', 'Email', 'Phone', 'Status', 'Registered Date'],
        citizens.map((c) => [c.name || '', c.email || '', c.phone || '', c.status || 'Active', c.createdAt ? new Date(c.createdAt).toLocaleString('en-IN') : ''])
      )
    };
  }
  if (dataset === 'employees') {
    return {
      filename: `jansahayata-officers-${dateTag}.csv`,
      content: toCsv(
        ['Employee ID', 'Name', 'Email', 'Phone', 'Department', 'Designation', 'Status', '2FA Enabled'],
        employees.map((e) => [e.employeeId || '', e.name || '', e.email || '', e.phone || '', e.department?.name || 'All', e.designation || '', e.status || 'Active', e.twoFactorEnabled ? 'Yes' : 'No'])
      )
    };
  }
  if (dataset === 'auditLogs') {
    return {
      filename: `jansahayata-audit-logs-${dateTag}.csv`,
      content: toCsv(
        ['Timestamp', 'Action', 'Performed By', 'Role', 'Target Type', 'Target ID', 'Details'],
        auditLogs.map((l) => [l.createdAt || l.timestamp ? new Date(l.createdAt || l.timestamp).toLocaleString('en-IN') : '', l.action || '', l.performedBy?.name || 'System', l.performedBy?.role || '', l.targetType || '', l.targetId || '', l.details || ''])
      )
    };
  }
  if (dataset === 'transfers') {
    return {
      filename: `jansahayata-transfers-${dateTag}.csv`,
      content: toCsv(
        ['Complaint ID', 'From Department', 'To Department', 'Requested By', 'Status', 'Reason'],
        transferRequests.map((t) => [t.complaintId || '', t.pendingTransfer?.fromDepartment?.name || t.department?.name || '', t.pendingTransfer?.toDepartment?.name || '', t.pendingTransfer?.requestedBy?.name || '', t.pendingTransfer?.status || '', t.pendingTransfer?.reason || ''])
      )
    };
  }

  return {
    filename: `jansahayata-grievances-${dateTag}.csv`,
    content: toCsv(
      ['Complaint ID', 'Filed Date', 'Department', 'Category', 'Urgency', 'Status', 'Citizen Name', 'Location', 'Problem Description', 'Resolution Notes'],
      complaints.map((c) => [
        c.complaintId || '',
        c.createdAt ? new Date(c.createdAt).toLocaleString('en-IN') : '',
        c.department?.name || 'Public Department',
        c.category || '',
        c.urgency || 'Medium',
        c.status || '',
        c.citizenDetails?.name || 'Citizen',
        c.location?.address || 'Public Premises',
        c.generatedProblemStatement || c.description || '',
        c.resolution?.notes || ''
      ])
    )
  };
}
