import React from 'react';
import EmblemLogo from './EmblemLogo';
import { generateQrMatrix } from '../utils/qrCode';

function GovernmentStamp({ filedDate }) {
  return (
    <div
      className="shrink-0 select-none"
      style={{
        width: '32mm',
        height: '32mm',
        transform: 'rotate(-8deg)',
        opacity: 0.9,
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact'
      }}
      aria-label="Official Government Stamp"
    >
      <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <path id="stampTopArc" d="M 26,100 A 74,74 0 1,1 174,100" />
          <path id="stampBottomArc" d="M 21,100 A 79,79 0 0,0 179,100" />
          <clipPath id="stampEmblemClip">
            <circle cx="100" cy="65" r="20" />
          </clipPath>
        </defs>

        {/* Outer thick ring & inner thin ring */}
        <circle cx="100" cy="100" r="93" fill="none" stroke="#1d3a8a" strokeWidth="3.5" />
        <circle cx="100" cy="100" r="87" fill="none" stroke="#1d3a8a" strokeWidth="1" />
        <circle cx="100" cy="100" r="62" fill="none" stroke="#1d3a8a" strokeWidth="1.2" />

        {/* Curved top & bottom text (both readable upright) */}
        <text
          fill="#1d3a8a"
          fontSize="11.2"
          fontWeight="800"
          letterSpacing="1.8"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          <textPath href="#stampTopArc" startOffset="50%" textAnchor="middle">
            • GOVERNMENT OF INDIA •
          </textPath>
        </text>
        <text
          fill="#1d3a8a"
          fontSize="10"
          fontWeight="800"
          letterSpacing="1.4"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          <textPath href="#stampBottomArc" startOffset="50%" textAnchor="middle">
            • JANSAHAYATA (CPGRAMS) •
          </textPath>
        </text>

        {/* Center official logo (/emblem.jpg), RECEIVED label, and filing date */}
        <circle cx="100" cy="65" r="21" fill="#0b2545" stroke="#1d3a8a" strokeWidth="1.2" />
        <image
          href="/emblem.jpg"
          x="80"
          y="45"
          width="40"
          height="40"
          clipPath="url(#stampEmblemClip)"
          preserveAspectRatio="xMidYMid slice"
        />
        <text
          x="100"
          y="108"
          textAnchor="middle"
          fill="#1d3a8a"
          fontSize="14"
          fontWeight="900"
          letterSpacing="1.6"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          RECEIVED
        </text>
        <line x1="60" y1="115" x2="140" y2="115" stroke="#1d3a8a" strokeWidth="1" />
        <text
          x="100"
          y="131"
          textAnchor="middle"
          fill="#1d3a8a"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="ui-monospace, monospace"
        >
          {filedDate}
        </text>
      </svg>
    </div>
  );
}

const RECEIPT_STAGES = [
  'Submitted',
  'Under Review',
  'Accepted',
  'In Progress',
  'Resolved'
];

function getReceiptStageIdx(status) {
  if (status === 'Submitted') return 0;
  if (status === 'Under Review') return 1;
  if (status === 'Accepted') return 2;
  if (['In Progress', 'Awaiting Citizen', 'Escalated', 'Disputed'].includes(status)) return 3;
  if (['Resolved', 'Closed'].includes(status)) return 4;
  return 0;
}

export default function OfficialGrievanceReceipt({ complaint }) {
  if (!complaint) return null;

  const qrTrackingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/complaint/${complaint.complaintId}`
      : `http://localhost:5173/complaint/${complaint.complaintId}`;
  let qrMatrix = null;
  try {
    qrMatrix = generateQrMatrix(qrTrackingUrl);
  } catch {}

  const formattedCreatedDate = complaint.createdAt
    ? new Date(complaint.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      })
    : '—';

  const filedDateShort = complaint.createdAt
    ? new Date(complaint.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';

  const trackingUrl = `${window.location.origin}/complaint/${complaint.complaintId}`;
  const allUpdates = complaint.progressUpdates || [];
  const visibleUpdates = allUpdates.slice(-4);
  const hiddenUpdatesCount = Math.max(0, allUpdates.length - visibleUpdates.length);
  const currentStageIdx = getReceiptStageIdx(complaint.status);

  return (
    <div
      className="hidden print:flex citizen-receipt-sheet flex-col justify-between text-black text-[11px] leading-snug bg-white"
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      <div className="space-y-2.5">
        {/* National Tricolor Accent Bar */}
        <div
          className="grid grid-cols-3 h-1.5 w-full"
          style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          <div style={{ backgroundColor: '#FF9933', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />
          <div style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1' }} />
          <div style={{ backgroundColor: '#138808', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }} />
        </div>

        {/* Official Government Header */}
        <div className="border-b-2 border-[#0b2545] pb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="shrink-0">
              <EmblemLogo size="md" />
            </div>
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-widest text-[#0b2545]">
                Government of India
              </p>
              <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-700">
                Department of Administrative Reforms &amp; Public Grievances (DARPG)
              </p>
              <h1 className="text-sm font-extrabold uppercase tracking-tight mt-0.5 text-[#0b2545]">
                JanSahayata (CPGRAMS) — Official Grievance Receipt
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="border border-[#0b2545] bg-slate-50 px-3 py-1.5 text-right font-mono text-[9.5px] shrink-0">
              <div className="font-bold uppercase text-[8.5px] tracking-wider border-b border-slate-300 pb-0.5 mb-0.5 text-[#0b2545]">
                Acknowledgement Slip
              </div>
              <div><strong>Ref No:</strong> {complaint.complaintId}</div>
              <div><strong>Printed:</strong> {new Date().toLocaleDateString('en-IN')}</div>
            </div>
            {qrMatrix && (
              <div className="border border-[#0b2545] p-1 bg-white shrink-0">
                <svg
                  viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
                  className="w-12 h-12"
                  aria-label={`QR code for ${complaint.complaintId}`}
                >
                  <defs>
                    <filter id="receipt-qr-emblem-navy" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
                      <feColorMatrix
                        type="matrix"
                        in="SourceGraphic"
                        result="navyEmblem"
                        values="0 0 0 0 0.043  0 0 0 0 0.145  0 0 0 0 0.271  0.45 1.45 0.15 0 -0.58"
                      />
                      <feMorphology in="navyEmblem" operator="dilate" radius="0.75" result="dilated" />
                      <feFlood floodColor="#ffffff" result="whiteFill" />
                      <feComposite in="whiteFill" in2="dilated" operator="in" result="whiteHalo" />
                      <feMerge>
                        <feMergeNode in="whiteHalo" />
                        <feMergeNode in="navyEmblem" />
                      </feMerge>
                    </filter>
                  </defs>
                  <rect width={qrMatrix.length + 2} height={qrMatrix.length + 2} fill="#ffffff" />
                  {qrMatrix.map((row, r) =>
                    row.map((dark, c) =>
                      dark ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#0b2545" /> : null
                    )
                  )}
                  <image
                    href="/emblem.jpg"
                    x={(qrMatrix.length + 2) / 2 - (qrMatrix.length * 0.34) / 2}
                    y={(qrMatrix.length + 2) / 2 - (qrMatrix.length * 0.34) / 2}
                    width={qrMatrix.length * 0.34}
                    height={qrMatrix.length * 0.34}
                    filter="url(#receipt-qr-emblem-navy)"
                    preserveAspectRatio="xMidYMid meet"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* 1. Summary & Citizen Metadata Table */}
        <div>
          <div className="bg-[#0b2545] text-white px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider">
            1. Grievance Registration &amp; Routing Summary
          </div>
          <table className="w-full border-collapse border border-slate-900 text-[11px]">
            <tbody>
              <tr>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-1/4 bg-slate-100">Registration / Ref ID</td>
                <td className="border border-slate-900 px-2.5 py-1.5 font-mono font-bold w-1/4">{complaint.complaintId}</td>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-1/4 bg-slate-100">Current Status</td>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-1/4 uppercase">{complaint.status}</td>
              </tr>
              {complaint.citizenDetails && (
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Complainant Name</td>
                  <td className="border border-slate-900 px-2.5 py-1.5">{complaint.citizenDetails?.name || 'Citizen'}</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Contact Email</td>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-mono text-[10px]">{complaint.citizenDetails?.email || '—'}</td>
                </tr>
              )}
              <tr>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Assigned Department</td>
                <td className="border border-slate-900 px-2.5 py-1.5">{complaint.department?.name || '—'}</td>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Grievance Category</td>
                <td className="border border-slate-900 px-2.5 py-1.5">{complaint.category || '—'}</td>
              </tr>
              <tr>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Priority / Urgency</td>
                <td className="border border-slate-900 px-2.5 py-1.5">{complaint.urgency || 'Medium'}</td>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Date of Filing</td>
                <td className="border border-slate-900 px-2.5 py-1.5">{formattedCreatedDate}</td>
              </tr>
              {complaint.slaDueAt && (
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">SLA Target Date</td>
                  <td className="border border-slate-900 px-2.5 py-1.5" colSpan={3}>
                    {new Date(complaint.slaDueAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit'
                    })}
                  </td>
                </tr>
              )}
              <tr>
                <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Incident Location</td>
                <td className="border border-slate-900 px-2.5 py-1.5" colSpan={3}>
                  {complaint.location?.address || 'Not specified'}
                </td>
              </tr>
              {complaint.verification?.isVerified && (
                <tr>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-100">Citizen Verification</td>
                  <td className="border border-slate-900 px-2.5 py-1.5" colSpan={3}>
                    Verified &amp; Closed
                    {complaint.verification.rating ? ` • Satisfaction Rating: ${complaint.verification.rating}/5` : ''}
                    {complaint.verification.feedback ? ` • "${complaint.verification.feedback}"` : ''}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 2. Redressal Lifecycle Stage Bar */}
        <div className="border border-slate-900 px-3 py-2 bg-slate-50">
          <div className="text-[9.5px] font-bold uppercase tracking-wider mb-1.5 text-slate-700">
            2. Redressal Lifecycle Stage
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {RECEIPT_STAGES.map((stage, idx) => {
              const isDone = idx < currentStageIdx;
              const isCurrent = idx === currentStageIdx;
              return (
                <div
                  key={stage}
                  className={`border px-2 py-1 text-center text-[9.5px] font-bold uppercase tracking-wide ${
                    isCurrent
                      ? 'bg-[#0b2545] text-white border-[#0b2545]'
                      : isDone
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-700'
                      : 'bg-white text-slate-400 border-slate-300'
                  }`}
                >
                  {isDone ? '✓ ' : isCurrent ? '● ' : ''}
                  {stage}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Grievance Statements */}
        <div className="space-y-2">
          <div className="border border-slate-900 p-2.5">
            <div className="text-[9.5px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-1">
              3. Standardized Grievance Statement
            </div>
            <p className="line-clamp-4">{complaint.generatedProblemStatement || complaint.description}</p>
          </div>
          {complaint.generatedProblemStatement && complaint.description && (
            <div className="border border-slate-900 p-2.5">
              <div className="text-[9.5px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-1">
                Original Citizen Submission
              </div>
              <p className="line-clamp-3">{complaint.description}</p>
            </div>
          )}
        </div>

        {complaint.resolution?.notes && (
          <div className="border border-slate-900 p-2.5 bg-emerald-50/40">
            <div className="text-[9.5px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-1">
              Department Resolution Summary
            </div>
            <p className="line-clamp-3">{complaint.resolution.notes}</p>
          </div>
        )}

        {/* 4. Official Action & Investigation Trail */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <div className="text-[9.5px] font-bold uppercase tracking-wider">
              4. Official Action &amp; Investigation Trail
            </div>
            {hiddenUpdatesCount > 0 && (
              <div className="text-[9px] font-mono text-slate-600">
                Showing latest {visibleUpdates.length} of {allUpdates.length} entries
              </div>
            )}
          </div>
          <table className="w-full border-collapse border border-slate-900 text-[10.5px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-900 px-2.5 py-1 text-left">Timestamp</th>
                <th className="border border-slate-900 px-2.5 py-1 text-left">Stage</th>
                <th className="border border-slate-900 px-2.5 py-1 text-left">Department / Role</th>
                <th className="border border-slate-900 px-2.5 py-1 text-left">Action / Remarks</th>
              </tr>
            </thead>
            <tbody>
              {visibleUpdates.map((u, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-mono text-[10px] whitespace-nowrap">
                    {u.timestamp ? new Date(u.timestamp).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-1.5 font-bold">{u.status}</td>
                  <td className="border border-slate-900 px-2.5 py-1.5">
                    {u.officer?.department || complaint.department?.name || 'System'}
                  </td>
                  <td className="border border-slate-900 px-2.5 py-1.5">{u.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 5. Citizen Charter & Redressal Guidelines */}
        <div className="border border-slate-900 p-2.5 bg-slate-50">
          <div className="text-[9.5px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1 mb-1.5">
            5. Citizen Service Charter &amp; Redressal Guidelines
          </div>
          <div className="grid grid-cols-2 gap-3 text-[10px] leading-snug">
            <div>
              <p className="font-bold uppercase text-[9px] tracking-wider mb-0.5">Service Level &amp; Escalation</p>
              <ul className="list-disc pl-3.5 space-y-0.5">
                <li>Initial department review is targeted within <strong>48 hours</strong> of registration.</li>
                <li>Grievances exceeding the SLA target date are flagged for supervisory escalation.</li>
                <li>All status transitions and officer remarks are permanently audit-logged.</li>
              </ul>
            </div>
            <div>
              <p className="font-bold uppercase text-[9px] tracking-wider mb-0.5">Complainant Instructions</p>
              <ul className="list-disc pl-3.5 space-y-0.5">
                <li>Quote Ref ID <span className="font-mono font-bold">{complaint.complaintId}</span> in all official follow-ups.</li>
                <li>Track real-time field updates and resolution proof via the live link below.</li>
                <li>Verify resolution quality on the portal to confirm closure or request re-review.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Official Footer & Government Rubber Stamp */}
      <div className="pt-2 mt-2 border-t-2 border-[#0b2545] flex items-center justify-between gap-4 text-[9.5px] break-inside-avoid">
        <div className="space-y-1 max-w-md">
          <div>
            <strong>Live Tracking Link:</strong>{' '}
            <a href={trackingUrl} className="font-mono underline">
              {trackingUrl}
            </a>
          </div>
          <p className="font-bold uppercase tracking-wider">
            Electronic Acknowledgement — No Physical Signature Required
          </p>
          <p>
            Generated via JanSahayata (CPGRAMS) Citizen Grievance Redressal Portal. Retain Reference ID{' '}
            <span className="font-mono font-bold">{complaint.complaintId}</span> for future correspondence.
          </p>
        </div>
        <GovernmentStamp filedDate={filedDateShort} />
      </div>
    </div>
  );
}
