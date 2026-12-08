import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Copy, Check, ExternalLink, LocateFixed } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

function loadLeaflet() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.L) return Promise.resolve(window.L);
  if (window.__leafletLoadingPromise) return window.__leafletLoadingPromise;

  window.__leafletLoadingPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[href*="leaflet.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const existingScript = document.querySelector('script[src*="leaflet.js"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.L));
      existingScript.addEventListener('error', () => reject(new Error('Leaflet failed')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => (window.L ? resolve(window.L) : reject(new Error('Leaflet missing')));
    script.onerror = () => reject(new Error('Leaflet load error'));
    document.head.appendChild(script);
  });

  return window.__leafletLoadingPromise;
}

export default function LocationCard({ location, complaintId, embedded = false }) {
  const toast = useToast();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [copiedCoords, setCopiedCoords] = useState(false);

  const lat = Number(location?.latitude);
  const lng = Number(location?.longitude);
  const hasCoords =
    location?.latitude != null &&
    location?.longitude != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng);

  useEffect(() => {
    if (!hasCoords || !mapContainerRef.current) return undefined;
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapContainerRef.current) return;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
        const map = L.map(mapContainerRef.current, {
          center: [lat, lng],
          zoom: 16,
          scrollWheelZoom: false,
          zoomControl: true,
          attributionControl: false
        });
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19
        }).addTo(map);
        const pinIcon = L.divIcon({
          className: 'jansahayata-map-pin',
          html: '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 24 32"><path d="M12 0C5.37 0 0 5.37 0 12c0 8.25 12 20 12 20s12-11.75 12-20C24 5.37 18.63 0 12 0z" fill="#b91c1c" stroke="#ffffff" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>',
          iconSize: [28, 36],
          iconAnchor: [14, 36]
        });
        L.marker([lat, lng], { icon: pinIcon }).addTo(map);
        map.on('click', () => {
          if (map.scrollWheelZoom && !map.scrollWheelZoom.enabled()) {
            map.scrollWheelZoom.enable();
          }
        });
        setTimeout(() => map.invalidateSize(), 120);
        mapInstanceRef.current = map;
      })
      .catch(() => {
        if (!cancelled) setMapFailed(true);
      });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [hasCoords, lat, lng]);

  const handleCopyCoords = async () => {
    if (!hasCoords) return;
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      toast.success('Coordinates copied', { title: 'Copied' });
      setTimeout(() => setCopiedCoords(false), 1800);
    } catch {}
  };

  const wrapperClass = embedded
    ? 'space-y-2'
    : 'bg-white rounded-xl border border-slate-200 shadow-gov-card p-4 sm:p-5 space-y-2.5';

  return (
    <div className={wrapperClass}>
      {!embedded && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-navy-900 inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-gov-700" />
            <span>Location</span>
          </h2>
        </div>
      )}

      {hasCoords && !mapFailed && (
        <div className="relative z-0 isolate">
          <div
            ref={mapContainerRef}
            className="relative z-0 isolate h-[160px] w-full rounded-lg border border-slate-200 bg-slate-100 overflow-hidden leaflet-compact-zoom"
            aria-label="Complaint location map"
          />
        </div>
      )}

      <div className="flex items-start gap-1.5 pt-0.5">
        <MapPin className="w-4 h-4 text-gov-700 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-navy-900 leading-snug">{location?.address || 'Not specified'}</p>
          {location?.landmark && (
            <p className="text-xs text-slate-500 mt-0.5">Landmark: {location.landmark}</p>
          )}
        </div>
      </div>

      {hasCoords && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gov-200 bg-gov-50/70 hover:bg-gov-100/80 font-semibold text-gov-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
          >
            <span>Directions</span>
            <ExternalLink className="w-3 h-3" />
          </a>

          <Link
            to={`/staff/hotspots?lat=${lat}&lng=${lng}&complaintId=${encodeURIComponent(complaintId || '')}`}
            title="Open Hotspot Map centered on this complaint"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-medium text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
          >
            <LocateFixed className="w-3.5 h-3.5 text-gov-700" />
            <span>Hotspot map</span>
          </Link>

          <button
            type="button"
            onClick={handleCopyCoords}
            title={`${lat.toFixed(6)}, ${lng.toFixed(6)}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-medium text-slate-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gov-600"
          >
            {copiedCoords ? <Check className="w-3.5 h-3.5 text-tiranga-green" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCoords ? 'Copied' : 'Copy coords'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
