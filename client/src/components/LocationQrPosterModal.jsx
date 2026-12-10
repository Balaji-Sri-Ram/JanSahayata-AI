import React, { useMemo, useState, useEffect } from 'react';
import { QrCode, Printer, Copy, Check, X, MapPin, Building2 } from 'lucide-react';
import { generateQrMatrix } from '../utils/qrCode';

const DEPARTMENTS = [
  { id: 'railway', name: 'Railway Department (RLY)' },
  { id: 'municipality', name: 'Municipal Corporation (MUN)' },
  { id: 'water_supply', name: 'Water Supply & Sewerage (WTR)' },
  { id: 'roads_infra', name: 'Roads & Infrastructure PWD (RDS)' },
  { id: 'electricity', name: 'Electricity Board DISCOM (ELE)' },
  { id: 'health_sanitation', name: 'Public Health & Sanitation (HLT)' },
  { id: 'education', name: 'Department of Education (EDU)' },
  { id: 'public_transport', name: 'State Public Transport (TRN)' },
  { id: 'police', name: 'Police Department (POL)' },
  { id: 'other_services', name: 'Other Government Services (OTH)' },
];

export default function LocationQrPosterModal({ onClose, defaultDeptId = 'railway' }) {
  const initialDept = DEPARTMENTS.some((d) => d.id === defaultDeptId) ? defaultDeptId : 'railway';
  const [locationTitle, setLocationTitle] = useState('Secunderabad Railway Station');
  const [deptId, setDeptId] = useState(initialDept);
  const [address, setAddress] = useState('Secunderabad Stn');
  const [landmark, setLandmark] = useState('');
  const [lat, setLat] = useState('17.4344');
  const [lng, setLng] = useState('78.5016');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  const reportUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const params = new URLSearchParams();
    if (deptId) params.set('dept', deptId);
    if (address.trim()) params.set('address', address.trim());
    if (landmark.trim()) params.set('landmark', landmark.trim());
    if (lat.trim() && lng.trim() && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      params.set('lat', lat.trim());
      params.set('lng', lng.trim());
    }
    return `${base}/report?${params.toString()}`;
  }, [deptId, address, landmark, lat, lng]);

  const { qrMatrix, qrError } = useMemo(() => {
    try {
      return { qrMatrix: generateQrMatrix(reportUrl, { centerCutout: false }), qrError: '' };
    } catch {
      const base = typeof window !== 'undefined' ? window.location.origin : '';
      const compactParams = new URLSearchParams();
      if (deptId) compactParams.set('dept', deptId);
      if (lat.trim() && lng.trim() && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
        compactParams.set('lat', lat.trim());
        compactParams.set('lng', lng.trim());
      }
      const compactUrl = `${base}/report?${compactParams.toString()}`;
      try {
        return {
          qrMatrix: generateQrMatrix(compactUrl, { centerCutout: false }),
          qrError: 'Address/landmark was too long for the QR code, so the QR encodes Department + GPS coordinates.'
        };
      } catch {
        return { qrMatrix: null, qrError: 'URL is too long to encode in a QR code. Please shorten the text.' };
      }
    }
  }, [reportUrl, deptId, lat, lng]);
  const deptLabel = DEPARTMENTS.find((d) => d.id === deptId)?.name || deptId;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handlePrintPoster = () => {
    if (!qrMatrix) return;
    const size = qrMatrix.length;
    const rects = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (qrMatrix[r][c]) {
          rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#0b2545" />`);
        }
      }
    }
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${size + 4} ${size + 4}" width="260" height="260" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#ffffff"/>${rects.join('')}</svg>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Scan-to-Report QR Poster — ${locationTitle}</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 28px; background: #fff; color: #0f172a; }
    .poster { max-width: 640px; margin: 0 auto; border: 3px solid #0b2545; border-radius: 16px; overflow: hidden; text-align: center; }
    .tricolor { height: 8px; background: linear-gradient(90deg, #ff671f 0%, #ffffff 50%, #046a38 100%); }
    .header { background: #0b2545; color: #fff; padding: 22px; }
    .header h1 { margin: 6px 0 4px; font-size: 24px; font-weight: 800; }
    .header p { margin: 0; font-size: 12px; color: #cbd5e1; }
    .badge { display: inline-block; background: #f59e0b; color: #0f172a; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 6px; text-transform: uppercase; }
    .body { padding: 28px 24px; }
    .loc { font-size: 20px; font-weight: 800; color: #0b2545; margin-bottom: 6px; }
    .dept { font-size: 13px; font-weight: 700; color: #e86100; margin-bottom: 18px; }
    .qr-box { display: inline-block; padding: 16px; border: 2px dashed #94a3b8; border-radius: 14px; background: #f8fafc; margin-bottom: 16px; }
    .cta { font-size: 16px; font-weight: 800; color: #0b2545; margin: 8px 0 4px; }
    .sub { font-size: 12px; color: #475569; margin: 0 0 14px; }
    .addr { font-size: 11px; color: #334155; background: #f1f5f9; padding: 10px 14px; border-radius: 8px; display: inline-block; }
    @page { size: A4; margin: 12mm; }
  </style>
</head>
<body>
  <div class="poster">
    <div class="tricolor"></div>
    <div class="header">
      <div class="badge">Government of India • JanSahayata (CPGRAMS)</div>
      <h1>Scan to Report a Civic or Railway Issue</h1>
      <p>Instant Public Grievance Redressal • 22+ Languages Supported</p>
    </div>
    <div class="body">
      <div class="loc">${locationTitle.replace(/</g, '&lt;')}</div>
      <div class="dept">${deptLabel.replace(/</g, '&lt;')}</div>
      <div class="qr-box">${svgMarkup}</div>
      <div class="cta">Scan this QR Code with your Phone Camera</div>
      <p class="sub">Opens the grievance form with this location and department automatically pre-filled.</p>
      <div class="addr"><strong>Location:</strong> ${address.replace(/</g, '&lt;')}${landmark ? ` (${landmark.replace(/</g, '&lt;')})` : ''}</div>
    </div>
  </div>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1000);
    }, 150);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Location QR Poster Generator"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden my-auto"
      >
        <div className="bg-[#0b2545] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold">Location QR Poster Generator (Scan-to-Report)</h3>
              <p className="text-[11px] text-slate-300">
                Print posters for stations, parks, or wards that pre-fill department &amp; location.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                Location / Poster Title
              </label>
              <input
                type="text"
                value={locationTitle}
                onChange={(e) => setLocationTitle(e.target.value)}
                className="gov-input text-xs py-2 w-full"
                placeholder="e.g. Ward 12 Central Park"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                Pre-filled Department
              </label>
              <div className="relative">
                <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <select
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                  className="gov-select pl-8 text-xs py-2 w-full"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                Pre-filled Address
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="gov-input pl-8 text-xs py-2 w-full"
                  placeholder="Street, Area, City"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                Landmark (Optional)
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="gov-input text-xs py-2 w-full"
                placeholder="e.g. Platform 1 / Main Gate"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Latitude</label>
                <input
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="gov-input text-xs py-1.5 w-full font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">Longitude</label>
                <input
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="gov-input text-xs py-1.5 w-full font-mono"
                />
              </div>
            </div>
          </div>

          {/* Live Poster Preview */}
          <div className="border-2 border-[#0b2545] rounded-xl overflow-hidden text-center bg-white shadow-sm">
            <div className="h-1.5 bg-gradient-to-r from-[#ff671f] via-white to-[#046a38]" />
            <div className="bg-[#0b2545] text-white px-4 py-3">
              <span className="inline-block px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black uppercase">
                JanSahayata • Scan to Report
              </span>
              <p className="text-xs font-bold mt-1 truncate">{locationTitle || 'Public Location'}</p>
            </div>
            <div className="p-4 space-y-2.5">
              <p className="text-[11px] font-bold text-[#e86100]">{deptLabel}</p>
              <div className="inline-block p-2.5 bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                {qrMatrix ? (
                  <svg
                    viewBox={`-2 -2 ${qrMatrix.length + 4} ${qrMatrix.length + 4}`}
                    className="w-40 h-40"
                    shapeRendering="crispEdges"
                  >
                    <rect x="-2" y="-2" width={qrMatrix.length + 4} height={qrMatrix.length + 4} fill="#ffffff" />
                    {qrMatrix.map((row, r) =>
                      row.map((cell, c) =>
                        cell ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0b2545" /> : null
                      )
                    )}
                  </svg>
                ) : (
                  <div className="w-40 h-40 flex items-center justify-center text-[11px] text-red-600 font-semibold p-2">
                    QR unavailable for long URL
                  </div>
                )}
              </div>
              {qrError && (
                <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                  {qrError}
                </p>
              )}
              <p className="text-[11px] text-slate-600">
                Scan with phone camera to open pre-filled report form.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePrintPoster}
                  className="gov-btn-primary text-xs py-2 px-3.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Poster PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="gov-btn-secondary text-xs py-2 px-3 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
