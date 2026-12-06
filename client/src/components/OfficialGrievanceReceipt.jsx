import React from 'react';
import EmblemLogo from './EmblemLogo';

function GovernmentStamp({ filedDate }) {
  return (
    <div
      className="shrink-0 select-none"
      style={{
        width: '38mm',
        height: '38mm',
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

export default function OfficialGrievanceReceipt({ complaint }) {
  if (!complaint) return null;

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

  return (
    <div
      className="hidden print:flex official-gazette-sheet flex-col justify-between text-black text-xs leading-relaxed bg-white"
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      <div className="space-y-4">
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
        <div className="border-b-2 border-slate-900 pb-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="shrink-0">
              <EmblemLogo size="md" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest">
                Government of India
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-wider">
                Department of Administrative Reforms &amp; Public Grievances (DARPG)
              </p>
              <h1 className="text-base font-extrabold uppercase tracking-tight mt-0.5">
                JanSahayata (CPGRAMS) — Official Grievance Receipt
              </h1>
            </div>
          </div>
          <div className="border border-slate-900 px-3.5 py-2 text-right font-mono text-[10px] shrink-0">
            <div className="font-bold uppercase text-[9px] tracking-wider border-b border-slate-400 pb-0.5 mb-1">
              Acknowledgement Slip
            </div>
            <div><strong>Ref No:</strong> {complaint.complaintId}</div>
            <div><strong>Printed:</strong> {new Date().toLocaleDateString('en-IN')}</div>
          </div>
        </div>

        {/* Summary & Citizen Metadata Table */}
        <table className="w-full border-collapse border border-slate-900 text-xs">
          <tbody>
            <tr>
              <td className="border border-slate-900 px-3 py-2 font-bold w-1/4 bg-slate-100">Registration / Ref ID</td>
              <td className="border border-slate-900 px-3 py-2 font-mono font-bold w-1/4">{complaint.complaintId}</td>
              <td className="border border-slate-900 px-3 py-2 font-bold w-1/4 bg-slate-100">Current Status</td>
              <td className="border border-slate-900 px-3 py-2 font-bold w-1/4 uppercase">{complaint.status}</td>
            </tr>
            {!complaint.isPublicTrackView && (
              <tr>
                <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Complainant Name</td>
                <td className="border border-slate-900 px-3 py-2">{complaint.citizenDetails?.name || 'Citizen'}</td>
                <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Contact Email</td>
                <td className="border border-slate-900 px-3 py-2 font-mono text-[11px]">{complaint.citizenDetails?.email || '—'}</td>
              </tr>
            )}
            <tr>
              <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Assigned Department</td>
              <td className="border border-slate-900 px-3 py-2">{complaint.department?.name || '—'}</td>
              <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Grievance Category</td>
              <td className="border border-slate-900 px-3 py-2">{complaint.category || '—'}</td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Priority / Urgency</td>
              <td className="border border-slate-900 px-3 py-2">{complaint.urgency || 'Medium'}</td>
              <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Date of Filing</td>
              <td className="border border-slate-900 px-3 py-2">{formattedCreatedDate}</td>
            </tr>
            {complaint.slaDueAt && (
              <tr>
                <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">SLA Target Date</td>
                <td className="border border-slate-900 px-3 py-2" colSpan={3}>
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
            {!complaint.isPublicTrackView && (
              <tr>
                <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Incident Location</td>
                <td className="border border-slate-900 px-3 py-2" colSpan={3}>
                  {complaint.location?.address || 'Not specified'}
                </td>
              </tr>
            )}
            {complaint.verification?.isVerified && (
              <tr>
                <td className="border border-slate-900 px-3 py-2 font-bold bg-slate-100">Citizen Verification</td>
                <td className="border border-slate-900 px-3 py-2" colSpan={3}>
                  Verified &amp; Closed
                  {complaint.verification.rating ? ` • Satisfaction Rating: ${complaint.verification.rating}/5` : ''}
                  {complaint.verification.feedback ? ` • "${complaint.verification.feedback}"` : ''}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {!complaint.isPublicTrackView && (
          <div className="space-y-4">
            <div className="border border-slate-900 p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1.5 mb-2">
                Standardized Grievance Statement
              </div>
              <p>{complaint.generatedProblemStatement || complaint.description}</p>
            </div>
            {complaint.generatedProblemStatement && complaint.description && (
              <div className="border border-slate-900 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1.5 mb-2">
                  Original Citizen Submission
                </div>
                <p>{complaint.description}</p>
              </div>
            )}
          </div>
        )}

        {complaint.resolution?.notes && (
          <div className="border border-slate-900 p-3.5">
            <div className="text-[10px] font-bold uppercase tracking-wider border-b border-slate-300 pb-1.5 mb-2">
              Department Resolution Summary
            </div>
            <p>{complaint.resolution.notes}</p>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider">
            Official Action &amp; Investigation Trail
          </div>
          <table className="w-full border-collapse border border-slate-900 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-900 px-3 py-2 text-left">Timestamp</th>
                <th className="border border-slate-900 px-3 py-2 text-left">Stage</th>
                <th className="border border-slate-900 px-3 py-2 text-left">Department / Role</th>
                <th className="border border-slate-900 px-3 py-2 text-left">Action / Remarks</th>
              </tr>
            </thead>
            <tbody>
              {(complaint.progressUpdates || []).map((u, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-900 px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                    {u.timestamp ? new Date(u.timestamp).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="border border-slate-900 px-3 py-2 font-bold">{u.status}</td>
                  <td className="border border-slate-900 px-3 py-2">
                    {u.officer?.department || complaint.department?.name || 'System'}
                  </td>
                  <td className="border border-slate-900 px-3 py-2">{u.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Official Footer & Government Rubber Stamp */}
      <div className="pt-3 mt-4 border-t-2 border-slate-900 flex items-center justify-between gap-6 text-[10px] break-inside-avoid">
        <div className="space-y-1.5 max-w-md">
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
