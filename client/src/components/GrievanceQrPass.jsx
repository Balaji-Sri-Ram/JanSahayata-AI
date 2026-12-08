import React, { useMemo } from 'react';
import { QrCode, Download } from 'lucide-react';
import { generateQrMatrix } from '../utils/qrCode';

function isFinderModule(r, c, size) {
  return (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
}

export default function GrievanceQrPass({ complaintId, compact = false }) {
  const trackingUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    return `${origin}/complaint/${complaintId}`;
  }, [complaintId]);

  const matrix = useMemo(() => {
    if (!complaintId) return null;
    try {
      return generateQrMatrix(trackingUrl);
    } catch {
      return null;
    }
  }, [complaintId, trackingUrl]);

  if (!complaintId || !matrix) return null;

  const size = matrix.length;
  const quiet = 2;
  const viewSize = size + quiet * 2;
  const center = viewSize / 2;
  const boxSize = size * 0.36;
  const filterId = `qr-emblem-ink-${String(complaintId).replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const hasNeighbor = (r, c) =>
    (r > 0 && matrix[r - 1][c]) ||
    (r < size - 1 && matrix[r + 1][c]) ||
    (c > 0 && matrix[r][c - 1]) ||
    (c < size - 1 && matrix[r][c + 1]);

  const handleDownloadPng = () => {
    const scale = 10;
    const canvas = document.createElement('canvas');
    canvas.width = viewSize * scale;
    canvas.height = viewSize * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!matrix[r][c]) continue;
        const x = (c + quiet) * scale;
        const y = (r + quiet) * scale;
        if (isFinderModule(r, c, size) || hasNeighbor(r, c)) {
          ctx.fillRect(x, y, scale, scale);
        } else {
          ctx.beginPath();
          ctx.arc(x + scale / 2, y + scale / 2, scale * 0.44, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const triggerDownload = () => {
      const link = document.createElement('a');
      link.download = `JanSahayata-QR-${complaintId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const pxSize = Math.round(boxSize * scale);
      const tmp = document.createElement('canvas');
      tmp.width = pxSize;
      tmp.height = pxSize;
      const tctx = tmp.getContext('2d');
      if (tctx) {
        tctx.drawImage(img, 0, 0, pxSize, pxSize);
        const imgData = tctx.getImageData(0, 0, pxSize, pxSize);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (lum > 110) {
            d[i] = 15;
            d[i + 1] = 23;
            d[i + 2] = 42;
            d[i + 3] = Math.min(255, Math.round(((lum - 110) / 110) * 255));
          } else {
            d[i + 3] = 0;
          }
        }
        tctx.putImageData(imgData, 0, 0);
        const dx = Math.round((center - boxSize / 2) * scale);
        const dy = Math.round((center - boxSize / 2) * scale);
        ctx.drawImage(tmp, dx, dy);
      }
      triggerDownload();
    };
    img.onerror = triggerDownload;
    img.src = '/emblem.jpg';
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white ${
        compact ? 'p-3 flex items-center gap-3' : 'p-4 flex flex-col sm:flex-row items-center gap-4'
      }`}
    >
      <div className="p-1.5 rounded-lg border border-slate-200 bg-white shrink-0 shadow-xs">
        <svg
          viewBox={`0 0 ${viewSize} ${viewSize}`}
          className={compact ? 'w-24 h-24' : 'w-32 h-32'}
          role="img"
          aria-label={`QR code to track complaint ${complaintId}`}
        >
          <defs>
            <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
              <feColorMatrix
                type="matrix"
                in="SourceGraphic"
                result="inkEmblem"
                values="
                  0 0 0 0 0.059
                  0 0 0 0 0.090
                  0 0 0 0 0.165
                  0.45 1.45 0.15 0 -0.60
                "
              />
              <feMorphology in="inkEmblem" operator="dilate" radius="0.8" result="dilated" />
              <feFlood floodColor="#ffffff" result="whiteFill" />
              <feComposite in="whiteFill" in2="dilated" operator="in" result="whiteHalo" />
              <feMerge>
                <feMergeNode in="whiteHalo" />
                <feMergeNode in="inkEmblem" />
              </feMerge>
            </filter>
          </defs>
          <rect width={viewSize} height={viewSize} fill="#ffffff" />
          {matrix.map((row, r) =>
            row.map((dark, c) => {
              if (!dark) return null;
              if (isFinderModule(r, c, size) || hasNeighbor(r, c)) {
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={c + quiet}
                    y={r + quiet}
                    width={1}
                    height={1}
                    fill="#0f172a"
                  />
                );
              }
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={c + quiet + 0.5}
                  cy={r + quiet + 0.5}
                  r={0.44}
                  fill="#0f172a"
                />
              );
            })
          )}
          <image
            href="/emblem.jpg"
            x={center - boxSize / 2}
            y={center - boxSize / 2}
            width={boxSize}
            height={boxSize}
            filter={`url(#${filterId})`}
            preserveAspectRatio="xMidYMid meet"
          />
        </svg>
      </div>

      <div className={`min-w-0 flex-1 ${compact ? 'text-left' : 'text-center sm:text-left'}`}>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b2545]">
          <QrCode className="w-3.5 h-3.5 text-gov-700" />
          <span>Citizen Grievance QR Pass</span>
        </div>
        <p className="text-xs text-slate-600 mt-0.5">
          Scan with any phone camera to open live 24×7 tracking for{' '}
          <span className="font-mono font-semibold text-navy-900">{complaintId}</span>.
        </p>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0b2545] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download QR Pass</span>
        </button>
      </div>
    </div>
  );
}
