import React from 'react';
import EmblemLogo from '../EmblemLogo';
import { useAuth } from '../../context/AuthContext';
import { generateQrMatrix } from '../../utils/qrCode';

const DOSSIER_STAGES = [
  'Submitted',
  'Under Review',
  'Accepted',
  'In Progress',
  'Resolved',
  'Verification',
  'Closed',
];

function getStageIndex(status) {
  if (status === 'Submitted') return 0;
  if (status === 'Under Review') return 1;
  if (status === 'Accepted') return 2;
  if (['In Progress', 'Awaiting Citizen', 'Escalated', 'Disputed'].includes(status)) return 3;
  if (status === 'Resolved') return 5;
  if (status === 'Closed') return 6;
  return 0;
}

/** Simple deterministic 32-bit FNV-1a hash so each officer gets a unique signature & seal. */
function hashString(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SEAL_PALETTES = [
  { ink: '#1e3a8a', ring: '#1d4ed8' }, // Official Navy-Blue
  { ink: '#312e81', ring: '#4338ca' }, // Royal Indigo
  { ink: '#0f4c5c', ring: '#0e7490' }, // Deep Teal
  { ink: '#1e293b', ring: '#334155' }, // Charcoal Slate
  { ink: '#4c1d95', ring: '#6d28d9' }, // Secretariat Violet
];

function OfficerSignatureSvg({ seedKey, officerName }) {
  const h = hashString(seedKey || officerName || 'Officer');
  const slant = -8 + (h % 5); // -8deg to -4deg natural forward slant
  const flourishEnd = 164 + (h % 28);
  const flourishDrop = 34 + (h % 4);
  const name = officerName || 'Department Officer';
  const fontSize = name.length > 22 ? 18 : name.length > 16 ? 21 : 24;

  return (
    <svg
      viewBox="0 0 210 46"
      className="w-48 h-11 overflow-visible"
      aria-label={`Signature of ${name}`}
    >
      <text
        x="105"
        y="27"
        textAnchor="middle"
        fill="#0b1f3a"
        fontSize={fontSize}
        fontStyle="italic"
        fontFamily="'Snell Roundhand', 'Apple Chancery', 'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive"
        transform={`skewX(${slant})`}
      >
        {name}
      </text>
      <path
        d={`M 26 ${flourishDrop + 2} Q 105 ${flourishDrop - 4} ${Math.min(194, flourishEnd)} ${flourishDrop}`}
        fill="none"
        stroke="#0b1f3a"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}

function OfficerSealSvg({ seedKey, officerName, deptCode, designation }) {
  const h = hashString(seedKey || officerName || 'Officer');
  const palette = SEAL_PALETTES[h % SEAL_PALETTES.length];
  const tiltDeg = ((h >> 3) % 9) - 5; // -5deg to +3deg realistic stamp angle
  const sealNumber = String(1000 + (h % 9000));
  const code = (deptCode || 'GOV').toUpperCase().slice(0, 6);
  const exactName = (officerName || 'Department Officer').toUpperCase();
  const displayName = exactName.length > 24 ? `${exactName.slice(0, 23)}…` : exactName;
  const roleText = (designation || 'Reviewing Officer').toUpperCase();
  const displayRole = roleText.length > 24 ? `${roleText.slice(0, 23)}…` : roleText;

  return (
    <svg
      viewBox="0 0 120 120"
      className="w-[74px] h-[74px] shrink-0"
      style={{ transform: `rotate(${tiltDeg}deg)` }}
      aria-label={`Official seal for ${officerName} (${code}-${sealNumber})`}
    >
      {/* Outer & inner official rubber-stamp rings */}
      <circle cx="60" cy="60" r="56" fill="none" stroke={palette.ink} strokeWidth="2.4" opacity="0.9" />
      <circle cx="60" cy="60" r="51" fill="none" stroke={palette.ring} strokeWidth="0.9" strokeDasharray="2.5 1.5" opacity="0.8" />
      <circle cx="60" cy="60" r="46" fill="none" stroke={palette.ink} strokeWidth="1.1" opacity="0.75" />

      {/* Top official header */}
      <text
        x="60"
        y="30"
        textAnchor="middle"
        fill={palette.ink}
        fontSize="6.2"
        fontWeight="800"
        letterSpacing="0.7"
      >
        GOVT. OF INDIA
      </text>
      <text
        x="60"
        y="38"
        textAnchor="middle"
        fill={palette.ring}
        fontSize="5.4"
        fontWeight="700"
        letterSpacing="0.5"
      >
        DARPG · {code}
      </text>

      <line x1="20" y1="43" x2="100" y2="43" stroke={palette.ink} strokeWidth="0.9" opacity="0.75" />

      {/* Center: Exact Officer Name + Designation */}
      <text
        x="60"
        y="55"
        textAnchor="middle"
        fill={palette.ink}
        fontSize={displayName.length > 18 ? '5.4' : '6.2'}
        fontWeight="800"
        letterSpacing="0.2"
      >
        {displayName}
      </text>
      <text
        x="60"
        y="65"
        textAnchor="middle"
        fill={palette.ring}
        fontSize="5"
        fontWeight="700"
        letterSpacing="0.2"
      >
        {displayRole}
      </text>

      <line x1="20" y1="71" x2="100" y2="71" stroke={palette.ink} strokeWidth="0.9" opacity="0.75" />

      {/* Bottom: Unique Officer Seal ID */}
      <text
        x="60"
        y="82"
        textAnchor="middle"
        fill={palette.ink}
        fontSize="6.8"
        fontWeight="800"
        fontFamily="monospace"
      >
        SEAL #{sealNumber}
      </text>
      <text
        x="60"
        y="91"
        textAnchor="middle"
        fill={palette.ring}
        fontSize="5.2"
        fontWeight="700"
        letterSpacing="0.7"
      >
        OFFICIAL VERIFIED
      </text>
    </svg>
  );
}

/**
 * Print-only official Government of India / JanSahayata Case Dossier.
 * Hidden on screen (`hidden print:block`), rendered cleanly when the officer prints or saves as PDF.
 */
export default function CaseDossierPrint({ complaint }) {
  const { user } = useAuth();
  if (!complaint) return null;

  const updates = [...(complaint.progressUpdates || [])].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  );

  // Determine the reviewing officer: logged-in officer -> assignedOfficer -> latest officer in timeline
  const latestOfficerEntry = [...updates]
    .reverse()
    .find((u) => u.officer?.name && u.officer?.role !== 'Citizen');
  const reviewingOfficer = user?.name
    ? user
    : complaint.assignedOfficer?.name
      ? complaint.assignedOfficer
      : latestOfficerEntry?.officer || { name: 'Department Officer' };

  const officerName = reviewingOfficer.name || 'Department Officer';
  const officerDesignation = reviewingOfficer.designation || 'Reviewing Officer';
  const officerSeedKey = [
    reviewingOfficer._id || reviewingOfficer.id || '',
    reviewingOfficer.email || '',
    officerName,
    complaint.department?.code || '',
  ]
    .filter(Boolean)
    .join('|');

  const submittedAt = complaint.createdAt
    ? new Date(complaint.createdAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—';

  const slaAt = complaint.slaDueAt
    ? new Date(complaint.slaDueAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'No SLA set';

  const printedAt = new Date().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const deptLabel = complaint.department?.name
    ? complaint.department?.code
      ? `${complaint.department.name} (${complaint.department.code})`
      : complaint.department.name
    : '—';

  const rawStatement =
    complaint.generatedProblemStatement || complaint.aiGeneratedDescription || '';
  const hasAiStatement =
    Boolean(rawStatement.trim()) &&
    rawStatement.trim() !== String(complaint.description || '').trim();

  const activeStageIdx = getStageIndex(complaint.status);
  const trackingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/complaint/${complaint.complaintId}`
      : `http://localhost:5173/complaint/${complaint.complaintId}`;
  let qrMatrix = null;
  try {
    qrMatrix = generateQrMatrix(trackingUrl);
  } catch {}

  return (
    <article className="hidden print:flex print:flex-col print:justify-between print:min-h-[277mm] bg-white text-slate-900 text-[10.5px] leading-snug">
      <div>
      {/* Tricolor Top Strip */}
      <div className="grid grid-cols-3 h-1 mb-2 rounded-sm overflow-hidden border border-slate-200">
        <div className="bg-[#FF9933]" />
        <div className="bg-white" />
        <div className="bg-[#138808]" />
      </div>

      {/* Official Government Letterhead */}
      <div className="border-b-2 border-[#0b2545] pb-2 mb-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-lg bg-[#0b2545] p-1 flex items-center justify-center shrink-0">
            <EmblemLogo className="w-full h-full" />
          </div>
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#b91c1c]">
              भारत सरकार · Government of India
            </p>
            <p className="text-[9.5px] font-semibold text-slate-700">
              Ministry of Personnel, Public Grievances &amp; Pensions · DARPG
            </p>
            <h1 className="text-[15px] font-extrabold text-[#0b2545] tracking-tight">
              JanSahayata — Official Grievance Case Dossier
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="border border-[#0b2545]/30 bg-slate-50 rounded-md px-2.5 py-1.5 text-right shrink-0">
            <div className="text-[8.5px] font-bold uppercase tracking-wider text-slate-500">
              Grievance Reference No.
            </div>
            <div className="text-[13px] font-mono font-bold text-[#0b2545]">
              {complaint.complaintId}
            </div>
            <div className="mt-0.5 inline-flex items-center gap-1.5 text-[9.5px]">
              <span className="px-1.5 py-0.5 rounded bg-[#0b2545] text-white font-semibold">
                {complaint.status}
              </span>
              <span className="text-slate-600">· {printedAt}</span>
            </div>
          </div>
          {qrMatrix && (
            <div className="border border-slate-300 rounded p-1 bg-white shrink-0">
              <svg
                viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
                className="w-12 h-12"
                aria-label={`QR code for ${complaint.complaintId}`}
              >
                <defs>
                  <filter id="dossier-qr-emblem-navy" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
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
                  filter="url(#dossier-qr-emblem-navy)"
                  preserveAspectRatio="xMidYMid meet"
                />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Case Metadata */}
      <section className="mb-2">
        <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border border-slate-300 border-b-0 px-2 py-0.5">
          1. Case Metadata &amp; Departmental Routing
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10.5px]">
          <tbody>
            <tr>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left w-[18%] font-semibold text-slate-700">
                Complaint ID
              </th>
              <td className="border border-slate-300 px-2 py-1 font-mono font-semibold w-[32%]">
                {complaint.complaintId}
              </td>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left w-[18%] font-semibold text-slate-700">
                Urgency Level
              </th>
              <td className="border border-slate-300 px-2 py-1 font-semibold w-[32%]">
                {complaint.urgency || '—'}
              </td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left font-semibold text-slate-700">
                Department
              </th>
              <td className="border border-slate-300 px-2 py-1">{deptLabel}</td>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left font-semibold text-slate-700">
                Category
              </th>
              <td className="border border-slate-300 px-2 py-1">{complaint.category || '—'}</td>
            </tr>
            <tr>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left font-semibold text-slate-700">
                Registered On
              </th>
              <td className="border border-slate-300 px-2 py-1">{submittedAt}</td>
              <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-left font-semibold text-slate-700">
                SLA Deadline
              </th>
              <td className="border border-slate-300 px-2 py-1">{slaAt}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 2: Stage Progression */}
      <section className="mb-2">
        <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border border-slate-300 border-b-0 px-2 py-0.5">
          2. Case Stage Progression (Step {activeStageIdx + 1} of {DOSSIER_STAGES.length})
        </h2>
        <div className="border border-slate-300 px-2.5 py-1.5 grid grid-cols-7 gap-1 text-center">
          {DOSSIER_STAGES.map((stage, idx) => {
            const done = idx < activeStageIdx;
            const current = idx === activeStageIdx;
            return (
              <div key={stage} className="flex flex-col items-center gap-0.5">
                <span
                  className={`w-3.5 h-3.5 rounded-full text-[8.5px] font-bold inline-flex items-center justify-center border ${
                    current
                      ? 'bg-[#0b2545] text-white border-[#0b2545]'
                      : done
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-400 border-slate-300'
                  }`}
                >
                  {done ? '✓' : idx + 1}
                </span>
                <span
                  className={`text-[9px] leading-tight ${
                    current
                      ? 'font-bold text-[#0b2545]'
                      : done
                        ? 'font-semibold text-slate-800'
                        : 'text-slate-400'
                  }`}
                >
                  {stage}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Complainant & Incident Location */}
      <section className="mb-2 grid grid-cols-2 gap-2.5">
        <div className="border border-slate-300">
          <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border-b border-slate-300 px-2 py-0.5">
            3A. Complainant Particulars
          </h2>
          <div className="p-2 space-y-0.5">
            <p>
              <span className="text-slate-600">Full Name:</span>{' '}
              <strong className="text-slate-950">{complaint.citizenDetails?.name || 'Citizen'}</strong>
            </p>
            <p>
              <span className="text-slate-600">Contact No.:</span>{' '}
              <span className="font-mono">{complaint.citizenDetails?.phone || 'Not provided'}</span>
            </p>
            <p>
              <span className="text-slate-600">Email Address:</span>{' '}
              <span className="font-mono">{complaint.citizenDetails?.email || 'Not provided'}</span>
            </p>
          </div>
        </div>

        <div className="border border-slate-300">
          <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border-b border-slate-300 px-2 py-0.5">
            3B. Incident Location
          </h2>
          <div className="p-2 space-y-0.5">
            <p>
              <span className="text-slate-600">Address:</span>{' '}
              <strong className="text-slate-950">{complaint.location?.address || 'Not specified'}</strong>
            </p>
            {complaint.location?.landmark && (
              <p>
                <span className="text-slate-600">Landmark:</span> {complaint.location.landmark}
              </p>
            )}
            {complaint.location?.latitude != null && complaint.location?.longitude != null && (
              <p className="font-mono text-[9.5px] text-slate-700">
                Geo-Coordinates: {Number(complaint.location.latitude).toFixed(5)},{' '}
                {Number(complaint.location.longitude).toFixed(5)}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Grievance Statement */}
      <section className="mb-2 border border-slate-300">
        <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border-b border-slate-300 px-2 py-0.5">
          4. Grievance Statement
        </h2>
        <div className="p-2 space-y-1.5">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
              Original Submission
            </p>
            <p className="text-[11px] text-slate-950 mt-0.5 border-l-2 border-[#0b2545] pl-2">
              &ldquo;{complaint.description}&rdquo;
            </p>
          </div>

          {complaint.translatedText && (
            <div className="pt-1 border-t border-slate-200">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                English Translation
              </p>
              <p className="text-slate-900 mt-0.5">{complaint.translatedText}</p>
            </div>
          )}

          {hasAiStatement && (
            <div className="pt-1 border-t border-slate-200">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                AI-Formalised Summary
              </p>
              <p className="text-slate-800 mt-0.5 text-[10px] leading-snug">{rawStatement}</p>
            </div>
          )}
        </div>
      </section>

      {/* Resolution Summary if present */}
      {complaint.resolution?.notes && (
        <section className="mb-2 border border-emerald-300">
          <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-950 bg-emerald-50 border-b border-emerald-300 px-2 py-0.5">
            Resolution Report
          </h2>
          <div className="p-2 text-slate-900">{complaint.resolution.notes}</div>
        </section>
      )}

      {/* Section 5: Activity & Audit Trail */}
      <section className="mb-2.5">
        <h2 className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b2545] bg-slate-100 border border-slate-300 border-b-0 px-2 py-0.5">
          5. Official Activity &amp; Audit Trail ({updates.length} Entries)
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead>
            <tr className="bg-slate-50">
              <th className="border border-slate-300 px-1.5 py-0.5 text-left w-6">#</th>
              <th className="border border-slate-300 px-1.5 py-0.5 text-left">Timestamp</th>
              <th className="border border-slate-300 px-1.5 py-0.5 text-left">Stage / Visibility</th>
              <th className="border border-slate-300 px-1.5 py-0.5 text-left">Officer / Actor</th>
              <th className="border border-slate-300 px-1.5 py-0.5 text-left">Action &amp; Remarks</th>
            </tr>
          </thead>
          <tbody>
            {updates.map((u, idx) => (
              <tr key={u._id || idx}>
                <td className="border border-slate-300 px-1.5 py-0.5 font-mono text-slate-500">
                  {idx + 1}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 whitespace-nowrap font-mono">
                  {u.timestamp
                    ? new Date(u.timestamp).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })
                    : '—'}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 whitespace-nowrap font-semibold">
                  {u.status}
                  {u.visibility === 'internal' ? ' (Personal note)' : ''}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5">
                  {u.officer?.name || 'System'}
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5">{u.message || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      </div>

      {/* Official Sign-off Footer: Pinned to bottom of the single A4 page */}
      <div className="border-t border-slate-300 pt-2.5 mt-3 flex items-end justify-between gap-4 text-[9.5px] text-slate-600 break-inside-avoid">
        <div>
          <p className="font-semibold text-slate-800">
            System-Generated Official Record · JanSahayata Portal (DARPG)
          </p>
          <p>Reference ID: {complaint.complaintId} · Generated {printedAt}</p>
        </div>

        <div className="text-right shrink-0">
          <div className="relative inline-flex items-center justify-center w-44 h-[74px]">
            <div className="opacity-80">
              <OfficerSealSvg
                seedKey={officerSeedKey}
                officerName={officerName}
                deptCode={complaint.department?.code}
                designation={officerDesignation}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <OfficerSignatureSvg seedKey={officerSeedKey} officerName={officerName} />
            </div>
          </div>
          <div className="border-t border-slate-400 pt-1">
            <p className="font-bold text-slate-900">{officerName}</p>
            <p className="text-[9.5px] text-slate-600">
              {officerDesignation} · {complaint.department?.code || 'GOV'}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
