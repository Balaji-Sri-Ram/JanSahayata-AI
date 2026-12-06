import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ChevronDown,
  Search,
  Check,
  X,
  ExternalLink,
  ArrowLeft,
  MapPin,
  Globe,
  Building2,
  RefreshCw,
  Download,
  AlertCircle,
  ArrowUpDown
} from 'lucide-react';
import FilterBar from './FilterBar';
import StateCard from './StateCard';
import { adminApi, staffApi } from '../../services/api';
import {
  clusterGrievances,
  isValidCoordinate,
  CLUSTER_COLORS,
  clusterByPixelDistance,
  getUrgencyStyle
} from './hotspotClustering';
import {
  INDIA_NATIONAL_BOUNDS,
  INDIAN_STATES,
  detectComplaintTerritory,
  getStateBoundaryPolygon
} from './indiaGeoData';
import { SHOWCASE_INDIAN_GRIEVANCES } from './showcaseIndiaData';

// Lazy-loaded 923 KB state GeoJSON so initial map & bundle load stay fast
let cachedGeoBoundaries = null;
let geoBoundariesPromise = null;
function loadGeoBoundaries() {
  if (cachedGeoBoundaries) return Promise.resolve(cachedGeoBoundaries);
  if (!geoBoundariesPromise) {
    geoBoundariesPromise = import('./geoBoundariesAllStates.json').then((mod) => {
      cachedGeoBoundaries = mod.default || mod;
      return cachedGeoBoundaries;
    });
  }
  return geoBoundariesPromise;
}

const MAX_CLUSTER_ZOOM = 17;
const PIXEL_CLUSTER_THRESHOLD = 45;

// Web Mercator world projection fallback (used if google.maps.Projection is not yet ready)
function latLngToWorldPoint(lat, lng) {
  const siny = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: 256 * (0.5 + lng / 360),
    y: 256 * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
  };
}

function buildSingleComplaintHeaderElement(item, complaintNumber, color) {
  const prioBg = item.priority === 'Critical' ? '#fee2e2' : item.priority === 'High' ? '#fef3c7' : '#e0f2fe';
  const prioFg = item.priority === 'Critical' ? '#991b1b' : item.priority === 'High' ? '#92400e' : '#0369a1';
  const el = document.createElement('div');
  el.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 8px; font-family: system-ui, -apple-system, sans-serif; padding-right: 4px;';
  el.innerHTML = `
    <div style="display: flex; align-items: center; gap: 6px;">
      <span style="background: ${color}; color: #fff; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0;">
        ${complaintNumber}
      </span>
      <span style="font-family: monospace; font-size: 12px; font-weight: 800; color: #1e40af;">
        ${item.grievance_id}
      </span>
    </div>
    <div style="display: flex; align-items: center; gap: 4px;">
      <span style="font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: ${prioBg}; color: ${prioFg};">
        ${item.priority || 'Normal'}
      </span>
      <span style="font-size: 9px; font-weight: 600; padding: 2px 6px; border-radius: 4px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;">
        ${item.status || 'Submitted'}
      </span>
    </div>
  `;
  return el;
}

function buildSingleComplaintPopupHtml(item, complaintNumber, color, includeHeader = true) {
  const prioBg = item.priority === 'Critical' ? '#fee2e2' : item.priority === 'High' ? '#fef3c7' : '#e0f2fe';
  const prioFg = item.priority === 'Critical' ? '#991b1b' : item.priority === 'High' ? '#92400e' : '#0369a1';
  const targetId = item._id || item.grievance_id;

  const headerHtml = includeHeader
    ? `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">
        <div style="display: flex; align-items: center; gap: 6px;">
          <span style="background: ${color}; color: #fff; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800;">
            ${complaintNumber}
          </span>
          <span style="font-family: monospace; font-size: 12px; font-weight: 800; color: #1e40af;">
            ${item.grievance_id}
          </span>
        </div>
        <div style="display: flex; align-items: center; gap: 4px;">
          <span style="font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: ${prioBg}; color: ${prioFg};">
            ${item.priority || 'Normal'}
          </span>
          <span style="font-size: 9px; font-weight: 600; padding: 2px 6px; border-radius: 4px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;">
            ${item.status || 'Submitted'}
          </span>
        </div>
      </div>`
    : '';

  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; min-width: 250px; max-width: 290px; padding: 4px; color: #0f172a;">
      ${headerHtml}

      <div style="font-size: 12px; font-weight: 700; color: #1e293b; margin-bottom: 2px;">
        ${item.category || 'Civic Issue'}
      </div>
      <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
        Citizen: <strong style="color: #334155;">${item.citizen_name || 'Anonymous'}</strong>
      </div>

      <div style="font-size: 11px; color: #475569; background: #f8fafc; padding: 6px 8px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 8px; line-height: 1.35;">
        <div style="font-weight: 600; color: #0f172a; margin-bottom: 1px;">
          ${item.landmark ? '📍 Near ' + item.landmark : '📍 Location'}
        </div>
        <div style="color: #64748b; font-size: 10px;">
          ${item.address || 'GPS Registered Location'}
        </div>
      </div>

      <div style="display: flex; justify-content: flex-end; align-items: center; padding-top: 4px; border-top: 1px solid #f1f5f9;">
        <a
          href="/complaint/${targetId}"
          onclick="if(window.__antigravity_view_complaint){event.preventDefault(); window.__antigravity_view_complaint('${targetId}');}"
          style="color: #2563eb; font-size: 11px; font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; gap: 3px; cursor: pointer;"
        >
          View Complaint &rarr;
        </a>
      </div>
    </div>
  `;
}

function buildClusterHeaderElement(group) {
  const el = document.createElement('div');
  el.style.cssText = 'display: flex; align-items: center; gap: 8px; font-family: system-ui, -apple-system, sans-serif; padding-right: 6px;';
  el.innerHTML = `
    <span style="font-size: 12px; font-weight: 800; color: #0b2545;">
      ${group.count} Complaints at Same Location
    </span>
    <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 999px; background: ${group.color}; color: #fff;">
      ${group.highestUrgency}
    </span>
  `;
  return el;
}

function buildClusterListPopupHtml(group, includeHeader = true) {
  const rows = group.items
    .map((item) => {
      const style = getUrgencyStyle(item.priority);
      const prioBg = item.priority === 'Critical' ? '#fee2e2' : item.priority === 'High' ? '#fef3c7' : '#e0f2fe';
      const prioFg = item.priority === 'Critical' ? '#991b1b' : item.priority === 'High' ? '#92400e' : '#0369a1';
      const targetId = item._id || item.grievance_id;

      return `
        <div style="padding: 8px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; margin-bottom: 6px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 4px;">
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="background: ${style.color}; color: #fff; width: 20px; height: 20px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; flex-shrink: 0;">
                ${item.complaintNumber}
              </span>
              <span style="font-family: monospace; font-size: 11px; font-weight: 800; color: #1e40af;">
                ${item.grievance_id}
              </span>
            </div>
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 4px; background: ${prioBg}; color: ${prioFg};">
                ${item.priority || 'Normal'}
              </span>
              <span style="font-size: 9px; font-weight: 600; padding: 1px 5px; border-radius: 4px; background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0;">
                ${item.status || 'Submitted'}
              </span>
            </div>
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <span style="font-size: 11px; font-weight: 700; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              ${item.category || 'Civic Issue'}
            </span>
            <a
              href="/complaint/${targetId}"
              onclick="if(window.__antigravity_view_complaint){event.preventDefault(); window.__antigravity_view_complaint('${targetId}');}"
              style="color: #2563eb; font-size: 10px; font-weight: 700; text-decoration: none; white-space: nowrap; cursor: pointer;"
            >
              View Complaint &rarr;
            </a>
          </div>
        </div>
      `;
    })
    .join('');

  const headerHtml = includeHeader
    ? `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">
        <span style="font-size: 12px; font-weight: 800; color: #0b2545;">
          ${group.count} Complaints at Same Location
        </span>
        <span style="font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 999px; background: ${group.color}; color: #fff;">
          ${group.highestUrgency}
        </span>
      </div>`
    : '';

  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; min-width: 265px; max-width: 310px; padding: 2px; color: #0f172a;">
      ${headerHtml}
      <div style="max-height: 240px; overflow-y: auto; padding-right: 2px;">
        ${rows}
      </div>
    </div>
  `;
}

// Radius options in kilometers
const RADIUS_OPTIONS = [
  { label: '500 m', value: 0.5 },
  { label: '1 km', value: 1.0 },
  { label: '2 km (Default)', value: 2.0 },
  { label: '5 km', value: 5.0 },
];

// Subdivided clockwise outer world box (max 60° lng step prevents Google Maps antimeridian wrap inversion)
const WORLD_MASK_CW_POINTS = [
  [85.0, -179.9],
  [85.0, -120.0],
  [85.0, -60.0],
  [85.0, 0.0],
  [85.0, 60.0],
  [85.0, 120.0],
  [85.0, 179.9],
  [0.0, 179.9],
  [-85.0, 179.9],
  [-85.0, 120.0],
  [-85.0, 60.0],
  [-85.0, 0.0],
  [-85.0, -60.0],
  [-85.0, -120.0],
  [-85.0, -179.9],
  [0.0, -179.9],
  [85.0, -179.9]
];

const WORLD_MASK_GOOGLE_CW = WORLD_MASK_CW_POINTS.map(([lat, lng]) => ({ lat, lng }));

// Force strictly counter-clockwise winding (area < 0) so state polygon cuts a crystal-clear hole in WORLD_MASK_CW
function ensureCounterClockwiseRing(pts) {
  if (!pts || pts.length < 3) return [];
  const closed =
    pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]
      ? pts
      : [...pts, pts[0]];
  let area = 0;
  for (let i = 0; i < closed.length - 1; i++) {
    const x1 = closed[i][1], y1 = closed[i][0];
    const x2 = closed[i + 1][1], y2 = closed[i + 1][0];
    area += (x2 - x1) * (y2 + y1);
  }
  return area > 0 ? [...closed].reverse() : [...closed];
}

// Extract all exterior rings of a GeoJSON state feature (Polygon or MultiPolygon) as CCW cutout holes
function getStateHoleRingsCCW(geoFeature, fallbackBoundary) {
  const rings = [];
  if (geoFeature?.geometry?.type === 'Polygon' && geoFeature.geometry.coordinates?.[0]) {
    const latLng = geoFeature.geometry.coordinates[0].map(([lng, lat]) => [lat, lng]);
    rings.push(ensureCounterClockwiseRing(latLng));
  } else if (geoFeature?.geometry?.type === 'MultiPolygon' && Array.isArray(geoFeature.geometry.coordinates)) {
    geoFeature.geometry.coordinates.forEach((poly) => {
      if (poly?.[0]?.length >= 3) {
        const latLng = poly[0].map(([lng, lat]) => [lat, lng]);
        rings.push(ensureCounterClockwiseRing(latLng));
      }
    });
  } else if (fallbackBoundary?.length >= 3) {
    rings.push(ensureCounterClockwiseRing(fallbackBoundary));
  }
  return rings;
}

// Exact bounding box of Republic of India (Kashmir/Ladakh to Kanyakumari, Gujarat to Arunachal)
const INDIA_TIGHT_BOUNDS = {
  south: 8.0,
  west: 68.1,
  north: 37.1,
  east: 97.4
};
const INDIA_MIN_ZOOM = 4.55;

// Compute exact tight geographic bounding box from official GeoJSON border so entire state border fits cleanly
function getStateGeoBounds(stateId, fallbackStateObj, geoJson = cachedGeoBoundaries) {
  const feat = geoJson?.features?.find((f) => f.id === stateId);
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  const scanRing = (ring) => {
    for (const [lng, lat] of ring) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  };

  if (feat?.geometry?.type === 'Polygon' && feat.geometry.coordinates?.[0]) {
    scanRing(feat.geometry.coordinates[0]);
  } else if (feat?.geometry?.type === 'MultiPolygon' && Array.isArray(feat.geometry.coordinates)) {
    feat.geometry.coordinates.forEach((poly) => {
      if (poly?.[0]) scanRing(poly[0]);
    });
  }

  if (minLat !== Infinity) {
    return { south: minLat, west: minLng, north: maxLat, east: maxLng };
  }
  if (fallbackStateObj?.bounds) {
    return {
      south: fallbackStateObj.bounds[0][0],
      west: fallbackStateObj.bounds[0][1],
      north: fallbackStateObj.bounds[1][0],
      east: fallbackStateObj.bounds[1][1]
    };
  }
  return null;
}

// Compute exact Web Mercator center + fractional zoom so bounds fill container cleanly without fitBounds drift
function computeBoundsCenterAndZoom(gb, containerEl, paddingPx = 68, maxZoom = 12) {
  const centerLat = (gb.south + gb.north) / 2;
  const centerLng = (gb.west + gb.east) / 2;
  const width = Math.max(300, (containerEl?.clientWidth || 820) - paddingPx * 2);
  const height = Math.max(300, (containerEl?.clientHeight || 660) - paddingPx * 2);

  const radY = (lat) => {
    const s = Math.sin((lat * Math.PI) / 180);
    const r = Math.log((1 + s) / (1 - s)) / 2;
    return Math.max(Math.min(r, Math.PI), -Math.PI) / 2;
  };
  const yFrac = Math.abs(radY(gb.north) - radY(gb.south)) / Math.PI;
  const xFrac = Math.abs(gb.east - gb.west) / 360;

  const zoomY = yFrac > 0 ? Math.log2(height / 256 / yFrac) : maxZoom;
  const zoomX = xFrac > 0 ? Math.log2(width / 256 / xFrac) : maxZoom;
  const zoom = Math.min(maxZoom, Math.max(INDIA_MIN_ZOOM, Number(Math.min(zoomY, zoomX).toFixed(2))));
  return { lat: centerLat, lng: centerLng, zoom };
}

// Compute smart zoom threshold where ~half of India is visible so zoom-out resets early & smoothly
function getAutoResetZoomThreshold(stateObj, actualEnteredZoom) {
  const refZoom =
    typeof actualEnteredZoom === 'number' && !Number.isNaN(actualEnteredZoom)
      ? actualEnteredZoom
      : stateObj?.zoom || 8.0;
  return Math.min(6.3, Number((refZoom - 0.9).toFixed(2)));
}

// Interpolate outer shadow opacity smoothly while zooming out toward threshold
function getDynamicMaskOpacity(currentZoom, stateObj, actualEnteredZoom) {
  const refZoom =
    typeof actualEnteredZoom === 'number' && !Number.isNaN(actualEnteredZoom)
      ? actualEnteredZoom
      : stateObj?.zoom || 8.0;
  const threshold = getAutoResetZoomThreshold(stateObj, actualEnteredZoom);
  if (typeof currentZoom !== 'number' || currentZoom >= refZoom - 0.15) return 0.48;
  const span = Math.max(0.4, (refZoom - 0.15) - threshold);
  const t = Math.max(0, Math.min(1, (currentZoom - threshold) / span));
  return Number((0.14 + t * 0.34).toFixed(2));
}

/**
 * Inbuilt Searchable Dropdown / Combobox Component
 * Solid opaque background, high-contrast crisp typography, real-time keyboard search
 */
function SearchableSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Search...',
  allOptionLabel,
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle ESC key to close
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  const selectedItem = options.find((opt) => opt.id === value);
  const displayLabel =
    value === 'all'
      ? allOptionLabel || 'All'
      : selectedItem?.name || value || 'Select...';

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const q = searchTerm.toLowerCase().trim();
    return options.filter((opt) => {
      if (opt.name.toLowerCase().includes(q)) return true;
      if (opt.keywords && opt.keywords.some((kw) => kw.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [options, searchTerm]);

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all shadow-md ${
          isOpen
            ? 'bg-slate-900 border-amber-400 text-white ring-2 ring-amber-400/30'
            : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-100 hover:text-white hover:border-slate-500'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        title={`Click to search or select ${label}`}
      >
        <span className="text-[11px] text-amber-300 font-bold">{label}:</span>
        <span className="max-w-[150px] truncate text-white">{displayLabel}</span>
        {selectedItem?.count > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[10px] tracking-wide">
            {selectedItem.count}
          </span>
        )}
        <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Floating Solid Dropdown Popover (z-[2000], 100% solid background, zero transparency) */}
      {isOpen && (
        <div 
          className="absolute left-0 top-full mt-1.5 z-[2000] w-72 sm:w-80 rounded-xl shadow-2xl border-2 border-slate-600 overflow-hidden"
          style={{ backgroundColor: '#0f172a' }}
        >
          {/* Inbuilt Search Input Bar */}
          <div className="p-2.5 border-b border-slate-700 bg-slate-950 flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="p-1 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* List of Options */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800 py-1 text-xs" style={{ backgroundColor: '#0f172a' }}>
            {allOptionLabel && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setIsOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                  value === 'all'
                    ? 'bg-amber-400 text-slate-950 font-black'
                    : 'text-amber-300 hover:bg-slate-800 font-bold'
                }`}
              >
                <span>{allOptionLabel}</span>
                {value === 'all' && <Check className="w-4 h-4 shrink-0 font-black" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-6 text-center text-slate-300 text-xs font-medium">
                No matching {label.toLowerCase()} found for &ldquo;{searchTerm}&rdquo;
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.id === value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChange(opt.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 font-black'
                        : 'text-slate-100 hover:bg-slate-800 hover:text-white font-medium'
                    }`}
                  >
                    <span className="truncate pr-2">{opt.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {opt.count > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            isSelected
                              ? 'bg-slate-950 text-white'
                              : 'bg-emerald-600 text-white shadow-sm'
                          }`}
                        >
                          {opt.count}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-slate-950 font-black" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminHotspotMap({ mode = 'admin', departmentName = '' }) {
  const isStaffMode = mode === 'staff';
  // ── State Management (Real Database Complaints Only) ──
  const [liveGrievances, setLiveGrievances] = useState([]);
  const [loadingLive, setLoadingLive] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [selectedRadius, setSelectedRadius] = useState(2.0);
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedUrgency, setSelectedUrgency] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDateRange, setSelectedDateRange] = useState('all');
  const [stateSortBy, setStateSortBy] = useState('count');
  const [activeZoneId, setActiveZoneId] = useState(null);
  const [mapZoomVersion, setMapZoomVersion] = useState(0);
  const [showUnmappedList, setShowUnmappedList] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isShowcaseActive, setIsShowcaseActive] = useState(false);
  const [autoResetToast, setAutoResetToast] = useState(false);

  // ── 3-Tier Administrative Spatial Intelligence (Whole India -> State -> District) ──
  const [adminLevel, setAdminLevel] = useState('national'); // 'national' | 'state' | 'district'
  const [selectedState, setSelectedState] = useState('all');
  const [selectedDistrict, setSelectedDistrict] = useState('all');

  // Map Provider: Leaflet (OpenStreetMap - 100% Free out-of-the-box, 0 API keys required)
  // Or Google Maps JavaScript API if VITE_GOOGLE_MAPS_API_KEY is configured in client/.env
  const envGoogleKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const hasGoogleMapsKey = Boolean(envGoogleKey);
  const [mapProvider, setMapProvider] = useState(hasGoogleMapsKey ? 'google' : 'leaflet');
  const [geoBoundaries, setGeoBoundaries] = useState(cachedGeoBoundaries);

  useEffect(() => {
    if (geoBoundaries) return;
    let cancelled = false;
    const startLoad = () => {
      loadGeoBoundaries()
        .then((data) => {
          if (!cancelled) setGeoBoundaries(data);
        })
        .catch(() => {});
    };
    if (adminLevel !== 'national') {
      startLoad();
      return () => {
        cancelled = true;
      };
    }
    const timer = setTimeout(startLoad, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [geoBoundaries, adminLevel]);

  const navigate = useNavigate();

  // DOM Refs
  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletLayerGroupRef = useRef(null);
  const leafletStateHighlightRef = useRef(null);
  const leafletMaskRef = useRef(null);
  const leafletGeoBorderRef = useRef(null);
  const leafletComplaintMarkersRef = useRef([]);
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const googleCirclesRef = useRef([]);
  const googleStateHighlightRef = useRef(null);
  const googleStateMaskRef = useRef(null);
  const googleStateGlowRef = useRef(null);
  const googleComplaintInfoWindowsRef = useRef([]);
  const activeGoogleInfoWindowRef = useRef(null);
  const adminLevelRef = useRef(adminLevel);
  adminLevelRef.current = adminLevel;
  const activeStateObjRef = useRef(null);
  const enteredStateZoomRef = useRef(null);
  const autoResetArmedRef = useRef(false);
  const autoResetArmTimerRef = useRef(null);
  const lastRenderedNavKeyRef = useRef('');
  const navigateAdminRef = useRef(null);
  const autoResetToastTimerRef = useRef(null);
  const googleAnimTimersRef = useRef([]);
  const zoomClusterDebounceRef = useRef(null);

  const scheduleClusterRecompute = useCallback(() => {
    if (zoomClusterDebounceRef.current) {
      clearTimeout(zoomClusterDebounceRef.current);
    }
    zoomClusterDebounceRef.current = setTimeout(() => {
      setMapZoomVersion((v) => v + 1);
    }, 120);
  }, []);

  // Sleek, slim 3D Red Location Pin SVG Marker for States with registered complaints (compact, reduced thickness)
  const RED_MAP_PIN_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="30" viewBox="0 0 22 30">
      <defs>
        <filter id="pin-drop-shadow" x="-30%" y="-15%" width="160%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.8" flood-color="#000000" flood-opacity="0.45"/>
        </filter>
        <radialGradient id="pin-radial" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ff4a4a"/>
          <stop offset="40%" stop-color="#e60000"/>
          <stop offset="85%" stop-color="#b30000"/>
          <stop offset="100%" stop-color="#730000"/>
        </radialGradient>
        <linearGradient id="pin-sheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
          <stop offset="35%" stop-color="#ffffff" stop-opacity="0.25"/>
          <stop offset="70%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="M11 1.5 C5.5 1.5 1.2 5.8 1.2 11.2 C1.2 18.2 9.9 28.3 10.4 28.9 C10.7 29.2 11.3 29.2 11.6 28.9 C12.1 28.3 20.8 18.2 20.8 11.2 C20.8 5.5 16.5 1.5 11 1.5 Z"
            fill="url(#pin-radial)"
            stroke="#660000"
            stroke-width="0.8"
            filter="url(#pin-drop-shadow)"/>
      <path d="M11 2.8 C6.5 2.8 2.8 6.5 2.8 11.2 C2.8 14.5 6.5 19.5 9.8 23.8 C9.2 20.5 4.2 15 4.2 11.2 C4.2 7 7.2 3.8 11 3.8 C13 3.8 15 4.8 16.2 6.2 C14.8 4 13 2.8 11 2.8 Z"
            fill="url(#pin-sheen)"/>
      <circle cx="11" cy="11.2" r="4.2" fill="#590000" opacity="0.65"/>
      <circle cx="11" cy="11.2" r="3.2" fill="#ffffff" stroke="#990000" stroke-width="0.8"/>
    </svg>
  `;
  const RED_MAP_PIN_DATA_URL = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(RED_MAP_PIN_SVG)}`;

  // Global navigation bridge for Leaflet and Google Maps InfoWindows
  useEffect(() => {
    window.__antigravity_view_complaint = (complaintId) => {
      if (complaintId) {
        navigate(isStaffMode ? `/staff/complaints/${complaintId}` : `/complaint/${complaintId}`);
      }
    };
    return () => {
      delete window.__antigravity_view_complaint;
    };
  }, [navigate, isStaffMode]);

  // ── Fetch Live Grievances from Backend Database API ──
  const fetchLiveComplaints = useCallback(async () => {
    setLoadingLive(true);
    setIsRefreshing(true);
    setFetchError(null);
    try {
      const res = isStaffMode
        ? await staffApi.getComplaints()
        : await adminApi.getAllComplaints({ limit: 200 });
      if (res.data?.success && Array.isArray(res.data.data)) {
        // Normalize backend complaint model and enrich with Indian administrative territory
        const normalized = res.data.data.map((c) => {
          const item = {
            _id: c._id || c.complaintId,
            grievance_id: c.complaintId || c._id || 'N/A',
            category: c.category || c.department?.name || 'General Civic Issue',
            department: c.department?.name || '',
            status: c.status || 'Submitted',
            priority: c.urgency || c.priority || 'Medium',
            citizen_name: c.citizenDetails?.name || 'Citizen',
            address: c.location?.address || 'Municipal Ward Area',
            landmark: c.location?.landmark || c.location?.address || '',
            created_at: c.createdAt || new Date().toISOString(),
            latitude: Number(c.location?.latitude),
            longitude: Number(c.location?.longitude)
          };
          const territory = detectComplaintTerritory(item);
          return {
            ...item,
            stateId: territory.stateId,
            stateName: territory.stateName,
            districtId: territory.districtId,
            districtName: territory.districtName
          };
        });
        setLiveGrievances(normalized);
      } else {
        setLiveGrievances([]);
        setFetchError('Failed to load complaints from the server.');
      }
    } catch (err) {
      console.warn('[HotspotMap] Could not fetch live database grievances:', err);
      setLiveGrievances([]);
      setFetchError(
        err?.response?.data?.message || err?.message || 'Unable to load complaint hotspot data.'
      );
    } finally {
      setLoadingLive(false);
      setIsRefreshing(false);
    }
  }, [isStaffMode]);

  useEffect(() => {
    fetchLiveComplaints();
  }, [fetchLiveComplaints]);

  // ── Active Grievance Dataset (100% Real Live Database by default; + Nationwide Showcase when toggled for faculty) ──
  const activeRawList = useMemo(() => {
    if (isShowcaseActive) {
      const deptShowcase = isStaffMode && departmentName
        ? SHOWCASE_INDIAN_GRIEVANCES.filter(
            (g) => (g.department || '').toLowerCase() === departmentName.toLowerCase()
          )
        : SHOWCASE_INDIAN_GRIEVANCES;
      return [...liveGrievances, ...deptShowcase];
    }
    return liveGrievances;
  }, [liveGrievances, isShowcaseActive, isStaffMode, departmentName]);

  // ── Extract Available Filter Options ──
  const availableDepartments = useMemo(() => {
    const depts = new Set(['All']);
    activeRawList.forEach((g) => {
      if (g.department) depts.add(g.department);
    });
    return Array.from(depts);
  }, [activeRawList]);

  const availableCategories = useMemo(() => {
    if (!isStaffMode && selectedDepartment === 'All') return ['All'];
    const cats = new Set(['All']);
    activeRawList.forEach((g) => {
      if ((isStaffMode || g.department === selectedDepartment) && g.category) {
        cats.add(g.category);
      }
    });
    return Array.from(cats);
  }, [activeRawList, selectedDepartment, isStaffMode]);

  const availableStatuses = useMemo(() => {
    const sts = new Set(['All']);
    activeRawList.forEach((g) => {
      if (g.status) sts.add(g.status);
    });
    return Array.from(sts);
  }, [activeRawList]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedDepartment !== 'All') count += 1;
    if (selectedCategory !== 'All') count += 1;
    if (selectedUrgency !== 'All') count += 1;
    if (selectedStatus !== 'All') count += 1;
    if (selectedDateRange !== 'all') count += 1;
    return count;
  }, [selectedDepartment, selectedCategory, selectedUrgency, selectedStatus, selectedDateRange]);

  const handleDepartmentChange = useCallback((dept) => {
    setSelectedDepartment(dept);
    setSelectedCategory('All');
  }, []);

  const handleClearFilters = useCallback(() => {
    setSelectedDepartment('All');
    setSelectedCategory('All');
    setSelectedUrgency('All');
    setSelectedStatus('All');
    setSelectedDateRange('all');
  }, []);

  // ── Filter by Department, Category, Urgency, Status, and Date Range (before GPS check) ──
  const attributeFilteredRawList = useMemo(() => {
    const now = Date.now();
    const daysNum = selectedDateRange === 'all' ? null : Number(selectedDateRange);
    const cutoffMs = daysNum ? now - daysNum * 24 * 60 * 60 * 1000 : null;

    return activeRawList.filter((g) => {
      if (selectedDepartment !== 'All' && g.department !== selectedDepartment) return false;
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      if (selectedUrgency !== 'All' && (g.priority || 'Medium').toLowerCase() !== selectedUrgency.toLowerCase()) {
        return false;
      }
      if (selectedStatus !== 'All' && g.status !== selectedStatus) return false;
      if (cutoffMs) {
        const createdMs = new Date(g.created_at).getTime();
        if (Number.isNaN(createdMs) || createdMs < cutoffMs) return false;
      }
      return true;
    });
  }, [activeRawList, selectedDepartment, selectedCategory, selectedUrgency, selectedStatus, selectedDateRange]);

  // ── Pre-compute State Stats & Counts from Filtered Mapped Grievances ──
  const stateStatsMap = useMemo(() => {
    const stats = {};
    attributeFilteredRawList.forEach((g) => {
      if (!isValidCoordinate(g.latitude, g.longitude) || !g.stateId) return;
      if (!stats[g.stateId]) {
        stats[g.stateId] = {
          count: 0,
          districtsSet: new Set(),
          categoryCounts: {},
          criticalHighCount: 0,
        };
      }
      const entry = stats[g.stateId];
      entry.count += 1;
      if (g.districtId) entry.districtsSet.add(g.districtId);
      const cat = g.category || 'General';
      entry.categoryCounts[cat] = (entry.categoryCounts[cat] || 0) + 1;
      const prio = (g.priority || '').toLowerCase();
      if (prio === 'critical' || prio === 'high') {
        entry.criticalHighCount += 1;
      }
    });

    const formatted = {};
    Object.entries(stats).forEach(([stateId, entry]) => {
      const topCat =
        Object.entries(entry.categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
        'General';
      formatted[stateId] = {
        count: entry.count,
        coveredDistricts: entry.districtsSet.size,
        topCategory: topCat,
        criticalHighCount: entry.criticalHighCount,
      };
    });
    return formatted;
  }, [attributeFilteredRawList]);

  const stateGrievanceCounts = useMemo(() => {
    const counts = {};
    Object.entries(stateStatsMap).forEach(([id, st]) => {
      counts[id] = st.count;
    });
    return counts;
  }, [stateStatsMap]);

  // List of states sorted: states with active grievances first (for dropdowns & default)
  const sortedStates = useMemo(() => {
    return [...INDIAN_STATES].sort((a, b) => {
      const countA = stateGrievanceCounts[a.id] || 0;
      const countB = stateGrievanceCounts[b.id] || 0;
      if (countA !== countB) return countB - countA;
      return a.name.localeCompare(b.name);
    });
  }, [stateGrievanceCounts]);

  // States with at least 1 filed complaint, sorted by user's sort control
  const activeStatesList = useMemo(() => {
    const list = sortedStates.filter((st) => (stateGrievanceCounts[st.id] || 0) > 0);
    return [...list].sort((a, b) => {
      if (stateSortBy === 'az') {
        return a.name.localeCompare(b.name);
      }
      if (stateSortBy === 'critical') {
        const critA = stateStatsMap[a.id]?.criticalHighCount || 0;
        const critB = stateStatsMap[b.id]?.criticalHighCount || 0;
        if (critA !== critB) return critB - critA;
      }
      const countA = stateGrievanceCounts[a.id] || 0;
      const countB = stateGrievanceCounts[b.id] || 0;
      if (countA !== countB) return countB - countA;
      return a.name.localeCompare(b.name);
    });
  }, [sortedStates, stateGrievanceCounts, stateStatsMap, stateSortBy]);

  // Active selected state object
  const activeStateObj = useMemo(() => {
    return INDIAN_STATES.find((s) => s.id === selectedState) || null;
  }, [selectedState]);
  activeStateObjRef.current = activeStateObj;

  // Available districts for the currently selected state
  const availableDistricts = useMemo(() => {
    if (!activeStateObj) return [];
    return activeStateObj.districts || [];
  }, [activeStateObj]);

  // Pre-compute District Grievance Counts for selected state
  const districtGrievanceCounts = useMemo(() => {
    const counts = {};
    attributeFilteredRawList.forEach((g) => {
      if (
        isValidCoordinate(g.latitude, g.longitude) &&
        g.stateId === selectedState &&
        g.districtId
      ) {
        counts[g.districtId] = (counts[g.districtId] || 0) + 1;
      }
    });
    return counts;
  }, [attributeFilteredRawList, selectedState]);

  // ── Searchable Combobox Options for States & Districts ──
  const stateOptions = useMemo(() => {
    return sortedStates.map((st) => ({
      id: st.id,
      name: st.name,
      count: stateGrievanceCounts[st.id] || 0
    }));
  }, [sortedStates, stateGrievanceCounts]);

  const districtOptions = useMemo(() => {
    if (!activeStateObj) return [];
    return availableDistricts.map((d) => ({
      id: d.id,
      name: d.name,
      count: districtGrievanceCounts[d.id] || 0,
      keywords: d.keywords || []
    }));
  }, [activeStateObj, availableDistricts, districtGrievanceCounts]);

  // ── Filter by 3-Tier Administrative Geography & Valid GPS Coordinates ──
  const { filteredGrievances, unlocatedComplaints } = useMemo(() => {
    const mapped = [];
    const unlocated = [];

    attributeFilteredRawList.forEach((g) => {
      if (adminLevel !== 'national' && selectedState !== 'all' && g.stateId !== selectedState) {
        return;
      }
      if (adminLevel === 'district' && selectedDistrict !== 'all' && g.districtId !== selectedDistrict) {
        return;
      }
      if (!isValidCoordinate(g.latitude, g.longitude)) {
        unlocated.push(g);
        return;
      }
      mapped.push(g);
    });

    return { filteredGrievances: mapped, unlocatedComplaints: unlocated };
  }, [attributeFilteredRawList, adminLevel, selectedState, selectedDistrict]);

  const unlocatedCount = unlocatedComplaints.length;

  // Assign stable 1..N complaintNumber matching the side-panel list order
  const numberedGrievances = useMemo(() => {
    return filteredGrievances.map((item, index) => ({
      ...item,
      complaintNumber: index + 1,
    }));
  }, [filteredGrievances]);

  // ── Compute Spatial Clusters (Haversine Logic) ──
  const clusters = useMemo(() => {
    return clusterGrievances(filteredGrievances, selectedRadius);
  }, [filteredGrievances, selectedRadius]);

  // Guaranteed sorted clusters from highest complaints to lowest
  const sortedClusters = useMemo(() => {
    return [...clusters].sort((a, b) => b.complaintCount - a.complaintCount);
  }, [clusters]);

  // Set initial active zone if none selected or if active zone no longer exists
  useEffect(() => {
    if (clusters.length > 0) {
      if (!activeZoneId || !clusters.some((c) => c.id === activeZoneId)) {
        setActiveZoneId(clusters[0].id);
      }
    } else {
      setActiveZoneId(null);
    }
  }, [clusters, activeZoneId]);

  const activeZone = useMemo(() => {
    return clusters.find((c) => c.id === activeZoneId) || clusters[0] || null;
  }, [clusters, activeZoneId]);

  // Total pinned stats
  const totalWithGps = filteredGrievances.length;

  const clearGoogleAnimTimers = useCallback(() => {
    if (googleAnimTimersRef.current.length > 0) {
      googleAnimTimersRef.current.forEach((id) => clearTimeout(id));
      googleAnimTimersRef.current = [];
    }
  }, []);

  // Helper: Traverse & Zoom Google Map smoothly to exact (lat, lng, zoom) — stepped for large deltas (e.g. Delhi) so Google Maps animates instead of snapping
  const traverseAndZoomGoogleMap = useCallback(
    (map, lat, lng, zoom, { animateTraverse = true, isStateEntry = false } = {}) => {
      if (!map) return;
      clearGoogleAnimTimers();

      const applyCameraStep = (stepZoom, isFinal) => {
        if (!animateTraverse) {
          map.setCenter({ lat, lng });
          map.setZoom(stepZoom);
        } else {
          map.panTo({ lat, lng });
          map.setZoom(stepZoom);
        }
        if (isFinal && isStateEntry) {
          enteredStateZoomRef.current = stepZoom;
          autoResetArmedRef.current = true;
        }
      };

      if (!animateTraverse) {
        applyCameraStep(zoom, true);
        return;
      }

      const startZoom = typeof map.getZoom() === 'number' ? map.getZoom() : zoom;
      const zoomDelta = Math.abs(zoom - startZoom);
      // Google Maps snaps instead of animating when single-step zoom delta exceeds ~3 levels
      const stepsCount = zoomDelta > 3.0 ? Math.min(3, Math.ceil(zoomDelta / 2.8)) : 1;

      // Step 0: Glide horizontally to the target state first
      map.panTo({ lat, lng });

      for (let i = 1; i <= stepsCount; i++) {
        const isFinal = i === stepsCount;
        const stepZoom = isFinal
          ? zoom
          : Number((startZoom + ((zoom - startZoom) * i) / stepsCount).toFixed(2));
        const delayMs = 220 * i;
        const timerId = setTimeout(() => {
          applyCameraStep(stepZoom, isFinal);
        }, delayMs);
        googleAnimTimersRef.current.push(timerId);
      }
    },
    [clearGoogleAnimTimers]
  );

  // ── Smooth Camera Navigation between 3-Tiers (Whole India -> State -> District) ──
  const navigateAdministrativeView = useCallback(
    (level, stateId = 'all', districtId = 'all', { viaZoomOut = false } = {}) => {
      if (autoResetArmTimerRef.current) {
        clearTimeout(autoResetArmTimerRef.current);
        autoResetArmTimerRef.current = null;
      }
      clearGoogleAnimTimers();

      if (level === 'national') {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
        // Immediately strip outer shadow & single-state border so transition back to normal map feels instant
        if (googleStateMaskRef.current) {
          googleStateMaskRef.current.setMap(null);
          googleStateMaskRef.current = null;
        }
        if (googleStateHighlightRef.current) {
          googleStateHighlightRef.current.setMap(null);
          googleStateHighlightRef.current = null;
        }
        if (googleMapRef.current?.data) {
          googleMapRef.current.data.forEach((f) => googleMapRef.current.data.remove(f));
        }
        if (leafletMaskRef.current) {
          leafletMaskRef.current.remove();
          leafletMaskRef.current = null;
        }
        if (leafletGeoBorderRef.current) {
          leafletGeoBorderRef.current.remove();
          leafletGeoBorderRef.current = null;
        }

        if (viaZoomOut) {
          setAutoResetToast(true);
          if (autoResetToastTimerRef.current) clearTimeout(autoResetToastTimerRef.current);
          autoResetToastTimerRef.current = setTimeout(() => setAutoResetToast(false), 2200);
        }
      } else {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
      }

      lastRenderedNavKeyRef.current = `${mapProvider}:${level}:${stateId}:${districtId}`;
      adminLevelRef.current = level;
      setAdminLevel(level);
      setSelectedState(stateId);
      setSelectedDistrict(districtId);

      // 1. National Level: Smoothly zoom out to Whole India
      if (level === 'national') {
        const indiaCam = computeBoundsCenterAndZoom(INDIA_TIGHT_BOUNDS, mapContainerRef.current, 16, 5.4);
        if (mapProvider === 'leaflet' && leafletMapRef.current && window.L) {
          leafletMapRef.current.stop();
          leafletMapRef.current.flyTo([indiaCam.lat, indiaCam.lng], indiaCam.zoom, {
            duration: 0.65,
            easeLinearity: 0.25
          });
        } else if (mapProvider === 'google' && googleMapRef.current && window.google?.maps) {
          traverseAndZoomGoogleMap(googleMapRef.current, indiaCam.lat, indiaCam.lng, indiaCam.zoom, {
            animateTraverse: true,
            isStateEntry: false
          });
        }
        return;
      }

      // 2. State Level: Smoothly traverse to the state and zoom so complete border is centered & visible
      if (level === 'state' && stateId !== 'all') {
        const st = INDIAN_STATES.find((s) => s.id === stateId);
        const gb = getStateGeoBounds(stateId, st);
        const stateCam = gb
          ? computeBoundsCenterAndZoom(gb, mapContainerRef.current, 68, 12)
          : { lat: st?.center?.[0] || 22.4, lng: st?.center?.[1] || 82.2, zoom: st?.zoom || 8 };

        if (mapProvider === 'leaflet' && leafletMapRef.current) {
          const map = leafletMapRef.current;
          map.flyTo([stateCam.lat, stateCam.lng], stateCam.zoom, { duration: 0.7, easeLinearity: 0.25 });
          map.once('moveend', () => {
            enteredStateZoomRef.current = map.getZoom();
            autoResetArmedRef.current = true;
          });
          autoResetArmTimerRef.current = setTimeout(() => {
            if (enteredStateZoomRef.current === null) enteredStateZoomRef.current = stateCam.zoom;
            autoResetArmedRef.current = true;
          }, 800);
        } else if (mapProvider === 'google' && googleMapRef.current && window.google?.maps) {
          traverseAndZoomGoogleMap(googleMapRef.current, stateCam.lat, stateCam.lng, stateCam.zoom, {
            animateTraverse: true,
            isStateEntry: true
          });
        }
        return;
      }

      // 3. District Level: Deep zoom into District
      if (level === 'district' && stateId !== 'all') {
        const st = INDIAN_STATES.find((s) => s.id === stateId);
        const dist = st?.districts?.find((d) => d.id === districtId);
        const targetCenter = dist ? dist.center : st?.center || INDIA_NATIONAL_BOUNDS.center;
        const targetZoom = dist ? dist.zoom : st?.zoom || 7;

        if (mapProvider === 'leaflet' && leafletMapRef.current && window.L) {
          leafletMapRef.current.flyTo(targetCenter, targetZoom, { duration: 0.65 });
          leafletMapRef.current.once('moveend', () => {
            enteredStateZoomRef.current = leafletMapRef.current?.getZoom() ?? targetZoom;
            autoResetArmedRef.current = true;
          });
        } else if (mapProvider === 'google' && googleMapRef.current && window.google?.maps) {
          traverseAndZoomGoogleMap(googleMapRef.current, targetCenter[0], targetCenter[1], targetZoom, {
            animateTraverse: true,
            isStateEntry: true
          });
        }
        autoResetArmTimerRef.current = setTimeout(() => {
          autoResetArmedRef.current = true;
        }, 700);
      }
    },
    [mapProvider, traverseAndZoomGoogleMap, clearGoogleAnimTimers]
  );

  navigateAdminRef.current = navigateAdministrativeView;

  useEffect(() => {
    window.__antigravity_zoom_state = (stateId) => {
      navigateAdministrativeView('state', stateId, 'all');
    };
    return () => {
      delete window.__antigravity_zoom_state;
    };
  }, [navigateAdministrativeView]);

  // ── Seamless Searchable Dropdown Handlers ──
  const handleStateSelect = useCallback(
    (stId) => {
      if (stId === 'all') {
        navigateAdministrativeView('national', 'all', 'all');
      } else {
        const nextLevel = adminLevel === 'district' ? 'district' : 'state';
        const stObj = INDIAN_STATES.find((s) => s.id === stId);
        const nextDist = nextLevel === 'district' ? (stObj?.districts[0]?.id || 'all') : 'all';
        navigateAdministrativeView(nextLevel, stId, nextDist);
      }
    },
    [adminLevel, navigateAdministrativeView]
  );

  const handleDistrictSelect = useCallback(
    (distId) => {
      if (distId === 'all') {
        navigateAdministrativeView('state', selectedState, 'all');
      } else {
        navigateAdministrativeView('district', selectedState, distId);
      }
    },
    [selectedState, navigateAdministrativeView]
  );

  // ── Dynamically Load Leaflet Assets ──
  const [leafletLoaded, setLeafletLoaded] = useState(false);

  useEffect(() => {
    if (mapProvider !== 'leaflet') return;

    if (window.L) {
      setLeafletLoaded(true);
      return;
    }

    // Add Leaflet CSS
    const existingCss = document.getElementById('leaflet-css');
    if (!existingCss) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Add Leaflet JS
    const existingJs = document.getElementById('leaflet-js');
    if (!existingJs) {
      const script = document.createElement('script');
      script.id = 'leaflet-js';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => setLeafletLoaded(true);
      document.body.appendChild(script);
    } else {
      existingJs.addEventListener('load', () => setLeafletLoaded(true));
    }
  }, [mapProvider]);

  // ── Dynamically Load Google Maps JS API ──
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const [googleLoadError, setGoogleLoadError] = useState(false);

  useEffect(() => {
    if (mapProvider !== 'google' || !envGoogleKey) return;

    if (window.google?.maps) {
      setGoogleLoaded(true);
      return;
    }

    window.gm_authFailure = () => {
      console.warn('[HotspotMap] Google Maps authentication failed. Falling back to OpenStreetMap.');
      setGoogleLoadError(true);
      setMapProvider('leaflet');
    };

    const scriptId = 'google-maps-js';
    const existingScript = document.getElementById(scriptId);
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${envGoogleKey}&libraries=geometry`;
      script.async = true;
      script.onload = () => setGoogleLoaded(true);
      script.onerror = () => {
        console.warn('[HotspotMap] Google Maps script failed to load. Falling back to OpenStreetMap.');
        setGoogleLoadError(true);
        setMapProvider('leaflet');
      };
      document.body.appendChild(script);
    } else {
      existingScript.addEventListener('load', () => setGoogleLoaded(true));
      existingScript.addEventListener('error', () => {
        setGoogleLoadError(true);
        setMapProvider('leaflet');
      });
    }
  }, [mapProvider, envGoogleKey]);

  // ── Render Map Pins & Polygons: Google Maps Engine (Locked to India) ──
  useEffect(() => {
    if (mapProvider !== 'google' || !googleLoaded || !window.google?.maps || !mapContainerRef.current) {
      return;
    }

    // Clean up Leaflet map if previously initialized
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
      leafletLayerGroupRef.current = null;
    }

    const container = mapContainerRef.current;
    const isAttached = Boolean(
      googleMapRef.current &&
      googleMapRef.current.getDiv &&
      container.contains(googleMapRef.current.getDiv())
    );

    if (!googleMapRef.current || !isAttached) {
      container.innerHTML = '';
      googleMapRef.current = new window.google.maps.Map(container, {
        center: { lat: 22.4, lng: 82.2 },
        zoom: 4.55,
        minZoom: INDIA_MIN_ZOOM,
        maxZoom: INDIA_NATIONAL_BOUNDS.maxZoom,
        isFractionalZoomEnabled: true,
        restriction: {
          latLngBounds: { north: 45.0, south: 0.0, west: 55.0, east: 110.0 },
          strictBounds: false
        },
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true
      });

      // Initially position camera interactively: tight to India (only India displayed) or selected state
      autoResetArmedRef.current = false;
      enteredStateZoomRef.current = null;
      if (adminLevel === 'state' && activeStateObj) {
        const gb = getStateGeoBounds(activeStateObj.id, activeStateObj);
        const stateCam = gb
          ? computeBoundsCenterAndZoom(gb, container, 68, 12)
          : { lat: activeStateObj.center[0], lng: activeStateObj.center[1], zoom: activeStateObj.zoom || 8 };
        traverseAndZoomGoogleMap(googleMapRef.current, stateCam.lat, stateCam.lng, stateCam.zoom, {
          animateTraverse: false,
          isStateEntry: true
        });
      } else if (adminLevel !== 'district') {
        lastRenderedNavKeyRef.current = `google:${adminLevel}:${selectedState}:${selectedDistrict}`;
        // Interactive entry zoom right into ONLY India once container measures
        setTimeout(() => {
          if (googleMapRef.current && window.google?.maps && adminLevelRef.current === 'national') {
            window.google.maps.event.trigger(googleMapRef.current, 'resize');
            const indiaCam = computeBoundsCenterAndZoom(INDIA_TIGHT_BOUNDS, container, 16, 5.4);
            googleMapRef.current.setCenter({ lat: indiaCam.lat, lng: indiaCam.lng });
            googleMapRef.current.setZoom(indiaCam.zoom);
          }
        }, 90);
      }

      // Smoothly lighten outer shadow while zooming out, and restore normal India map once ~half country is visible
      googleMapRef.current.addListener('zoom_changed', () => {
        if (adminLevelRef.current !== 'national') {
          scheduleClusterRecompute();
        }
        const currentZoom = googleMapRef.current?.getZoom();
        if (typeof currentZoom !== 'number' || adminLevelRef.current === 'national') return;

        const stObj = activeStateObjRef.current;
        const threshold = getAutoResetZoomThreshold(stObj, enteredStateZoomRef.current);

        if (!autoResetArmedRef.current) {
          if (currentZoom > threshold + 0.35) {
            enteredStateZoomRef.current = currentZoom;
            autoResetArmedRef.current = true;
          }
          return;
        }

        if (currentZoom <= threshold) {
          navigateAdminRef.current?.('national', 'all', 'all', { viaZoomOut: true });
        } else if (googleStateMaskRef.current) {
          googleStateMaskRef.current.setOptions({
            fillOpacity: getDynamicMaskOpacity(currentZoom, stObj, enteredStateZoomRef.current)
          });
        }
      });

      // Clicking empty map area closes any open problem InfoWindow
      googleMapRef.current.addListener('click', () => {
        if (activeGoogleInfoWindowRef.current) {
          activeGoogleInfoWindowRef.current.close();
          activeGoogleInfoWindowRef.current = null;
        }
        googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());
      });
    }

    const map = googleMapRef.current;

    // Reposition camera accurately when administrative navigation level/target changes
    const navKey = `google:${adminLevel}:${selectedState}:${selectedDistrict}`;
    if (lastRenderedNavKeyRef.current !== navKey) {
      lastRenderedNavKeyRef.current = navKey;
      if (adminLevel === 'state' && activeStateObj) {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
        const gb = getStateGeoBounds(activeStateObj.id, activeStateObj);
        const stateCam = gb
          ? computeBoundsCenterAndZoom(gb, container, 68, 12)
          : { lat: activeStateObj.center[0], lng: activeStateObj.center[1], zoom: activeStateObj.zoom || 8 };
        traverseAndZoomGoogleMap(map, stateCam.lat, stateCam.lng, stateCam.zoom, {
          animateTraverse: true,
          isStateEntry: true
        });
      } else if (adminLevel === 'national') {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
        const indiaCam = computeBoundsCenterAndZoom(INDIA_TIGHT_BOUNDS, container, 16, 5.4);
        traverseAndZoomGoogleMap(map, indiaCam.lat, indiaCam.lng, indiaCam.zoom, {
          animateTraverse: true,
          isStateEntry: false
        });
      }
    }

    // Clear previous Google markers, circles, mask, and state highlights
    googleMarkersRef.current.forEach((m) => m.setMap(null));
    googleMarkersRef.current = [];
    googleCirclesRef.current.forEach((c) => c.setMap(null));
    googleCirclesRef.current = [];
    if (googleStateHighlightRef.current) {
      googleStateHighlightRef.current.setMap(null);
      googleStateHighlightRef.current = null;
    }
    if (googleStateMaskRef.current) {
      googleStateMaskRef.current.setMap(null);
      googleStateMaskRef.current = null;
    }
    if (googleStateGlowRef.current) {
      googleStateGlowRef.current.setMap(null);
      googleStateGlowRef.current = null;
    }
    if (map.data) {
      map.data.forEach((feature) => map.data.remove(feature));
    }
    if (activeGoogleInfoWindowRef.current) {
      activeGoogleInfoWindowRef.current.close();
      activeGoogleInfoWindowRef.current = null;
    }
    googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());
    googleComplaintInfoWindowsRef.current = [];

    // ── MODE 1: WHOLE INDIA (Sleek Red Map Indicator Pin for states with filed complaints ONLY) ──
    if (adminLevel === 'national') {
      const activeStates = INDIAN_STATES.filter((st) => (stateGrievanceCounts[st.id] || 0) > 0);

      activeStates.forEach((st) => {
        const stateCount = stateGrievanceCounts[st.id] || 0;

        // Sleek compact 3D Red location marker pin (reduced thickness & size)
        const stateMarker = new window.google.maps.Marker({
          position: { lat: st.center[0], lng: st.center[1] },
          map,
          title: `${st.name}: ${stateCount} Registered Problems (Click to zoom & illuminate state)`,
          icon: {
            url: RED_MAP_PIN_DATA_URL,
            scaledSize: new window.google.maps.Size(22, 30),
            anchor: new window.google.maps.Point(11, 29)
          }
        });

        const stateInfo = new window.google.maps.InfoWindow({
          content: `
            <div style="font-family: system-ui, -apple-system, sans-serif; padding: 6px; text-align: center; min-width: 180px;">
              <div style="display: flex; align-items: center; justify-content: center; gap: 5px; margin-bottom: 2px;">
                <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #dc2626;"></span>
                <div style="font-weight: 800; font-size: 14px; color: #0b2545;">${st.name}</div>
              </div>
              <div style="font-size: 12px; color: #dc2626; font-weight: 800; margin: 2px 0 6px;">
                ${stateCount} Registered Problem${stateCount > 1 ? 's' : ''}
              </div>
              <div style="font-size: 10px; color: #64748b; margin-bottom: 8px;">
                Click to zoom in and illuminate state border
              </div>
              <button 
                onclick="window.__antigravity_zoom_state && window.__antigravity_zoom_state('${st.id}')"
                style="background: #dc2626; color: #ffffff; font-size: 11px; font-weight: 700; border: none; padding: 5px 12px; border-radius: 6px; cursor: pointer; box-shadow: 0 2px 5px rgba(220,38,38,0.4);"
              >
                Zoom into ${st.name} &rarr;
              </button>
            </div>
          `
        });

        stateMarker.addListener('click', () => {
          navigateAdministrativeView('state', st.id, 'all');
        });

        stateMarker.addListener('mouseover', () => {
          stateInfo.open(map, stateMarker);
        });
        stateMarker.addListener('mouseout', () => {
          stateInfo.close();
        });

        googleMarkersRef.current.push(stateMarker);
      });
      return;
    }

    // ── MODE 2: STATE / DISTRICT ZOOM (Entire world outside selected state becomes black shadow + Selected state stays 100% normal & highlighted) ──
    if (activeStateObj) {
      const selectedFeature = geoBoundaries?.features?.find((f) => f.id === activeStateObj.id);
      const fallbackBoundary = getStateBoundaryPolygon(activeStateObj.id);
      const holeRingsCCW = getStateHoleRingsCCW(selectedFeature, fallbackBoundary);

      if (holeRingsCCW.length > 0) {
        const holePaths = holeRingsCCW.map((ring) => ring.map(([lat, lng]) => ({ lat, lng })));
        googleStateMaskRef.current = new window.google.maps.Polygon({
          paths: [WORLD_MASK_GOOGLE_CW, ...holePaths],
          fillColor: '#000000',
          fillOpacity:
            enteredStateZoomRef.current === null
              ? 0.48
              : getDynamicMaskOpacity(map.getZoom(), activeStateObj, enteredStateZoomRef.current),
          strokeWeight: 0,
          strokeColor: 'transparent',
          clickable: false,
          zIndex: 5,
          map
        });
      }

      if (selectedFeature && map.data) {
        map.data.addGeoJson(selectedFeature);
        map.data.setStyle({
          fillColor: 'transparent',
          fillOpacity: 0,
          strokeColor: '#dc2626',
          strokeWeight: 2.5,
          strokeOpacity: 0.95,
          zIndex: 10
        });
      } else if (fallbackBoundary) {
        googleStateHighlightRef.current = new window.google.maps.Polyline({
          path: fallbackBoundary.map(([lat, lng]) => ({ lat, lng })),
          strokeColor: '#dc2626',
          strokeOpacity: 0.95,
          strokeWeight: 2.5,
          clickable: false,
          zIndex: 10,
          map
        });
      }
    }

    // Render all filed complaints in this state using pixel-distance clustering at current zoom
    const currentZoom = map.getZoom() || 8;
    const scale = Math.pow(2, currentZoom);
    const mapProj = map.getProjection?.();
    const projectGooglePx = (lat, lng) => {
      const worldPt = mapProj
        ? mapProj.fromLatLngToPoint(new window.google.maps.LatLng(lat, lng))
        : latLngToWorldPoint(lat, lng);
      if (!worldPt) return null;
      return { x: worldPt.x * scale, y: worldPt.y * scale };
    };

    const groups = clusterByPixelDistance(numberedGrievances, projectGooglePx, PIXEL_CLUSTER_THRESHOLD);

    groups.forEach((group) => {
      if (!group.isCluster) {
        const item = group.items[0];
        const complaintNumber = item.complaintNumber;
        const color = group.color;

        const marker = new window.google.maps.Marker({
          position: { lat: item.latitude, lng: item.longitude },
          map,
          title: `Complaint #${complaintNumber}: ${item.grievance_id}`,
          label: {
            text: String(complaintNumber),
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: '11px'
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 14,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: '#FFFFFF',
            strokeWeight: 2.5
          }
        });

        const infoWindow = new window.google.maps.InfoWindow({
          headerContent: buildSingleComplaintHeaderElement(item, complaintNumber, color),
          content: buildSingleComplaintPopupHtml(item, complaintNumber, color, false)
        });

        marker.addListener('click', () => {
          if (activeGoogleInfoWindowRef.current) {
            activeGoogleInfoWindowRef.current.close();
          }
          googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());
          infoWindow.open(map, marker);
          activeGoogleInfoWindowRef.current = infoWindow;
        });

        googleMarkersRef.current.push(marker);
        googleComplaintInfoWindowsRef.current.push({
          id: item.grievance_id,
          ids: [item.grievance_id],
          marker,
          infoWindow
        });
      } else {
        const normalScale = 1.1 + Math.min(0.45, Math.floor(group.count / 3) * 0.1);
        const clusterLabel = `${group.count} complaints at same location, click to view or zoom`;
        const clusterBadgeText = `×${group.count}`;
        const normalIcon = {
          path: 'M -10,-14 H 10 Q 14,-14 14,-10 V 10 Q 14,14 10,14 H -10 Q -14,14 -14,10 V -10 Q -14,-14 -10,-14 Z',
          scale: normalScale,
          anchor: new window.google.maps.Point(0, 0),
          labelOrigin: new window.google.maps.Point(0, 0),
          fillColor: '#1e1b4b',
          fillOpacity: 0.96,
          strokeColor: '#FFFFFF',
          strokeWeight: 3
        };
        const hoverIcon = {
          ...normalIcon,
          scale: normalScale * 1.12
        };

        const clusterMarker = new window.google.maps.Marker({
          position: group.center,
          map,
          title: clusterLabel,
          cursor: 'pointer',
          zIndex: 50 + group.count,
          label: {
            text: clusterBadgeText,
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: '12px'
          },
          icon: normalIcon
        });

        const clusterInfoWindow = new window.google.maps.InfoWindow({
          headerContent: buildClusterHeaderElement(group),
          content: buildClusterListPopupHtml(group, false)
        });

        clusterMarker.addListener('mouseover', () => {
          clusterMarker.setIcon(hoverIcon);
        });
        clusterMarker.addListener('mouseout', () => {
          clusterMarker.setIcon(normalIcon);
        });

        const handleClusterAction = () => {
          const z = map.getZoom() || 8;
          if (group.allSameCoordinates || z >= MAX_CLUSTER_ZOOM) {
            if (activeGoogleInfoWindowRef.current) {
              activeGoogleInfoWindowRef.current.close();
            }
            googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());
            clusterInfoWindow.open(map, clusterMarker);
            activeGoogleInfoWindowRef.current = clusterInfoWindow;
            return;
          }

          if (activeGoogleInfoWindowRef.current) {
            activeGoogleInfoWindowRef.current.close();
            activeGoogleInfoWindowRef.current = null;
          }
          googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());

          // Keep auto-reset armed so zooming in never triggers or fights state-exit reset
          autoResetArmedRef.current = true;
          const bounds = new window.google.maps.LatLngBounds(
            new window.google.maps.LatLng(group.bounds.south, group.bounds.west),
            new window.google.maps.LatLng(group.bounds.north, group.bounds.east)
          );
          map.fitBounds(bounds, 60);
          window.google.maps.event.addListenerOnce(map, 'idle', () => {
            const afterZoom = map.getZoom() || z;
            const minNextZoom = Math.min(MAX_CLUSTER_ZOOM, Math.floor(z) + 2);
            if (afterZoom <= z) {
              map.setZoom(minNextZoom);
            } else if (afterZoom > MAX_CLUSTER_ZOOM) {
              map.setZoom(MAX_CLUSTER_ZOOM);
            }
          });
        };

        clusterMarker.addListener('click', handleClusterAction);
        clusterMarker.addListener('dblclick', handleClusterAction);

        googleMarkersRef.current.push(clusterMarker);
        googleComplaintInfoWindowsRef.current.push({
          id: group.id,
          ids: group.items.map((i) => i.grievance_id),
          marker: clusterMarker,
          infoWindow: clusterInfoWindow
        });
      }
    });
  }, [numberedGrievances, activeRawList, adminLevel, selectedState, selectedDistrict, activeStateObj, stateGrievanceCounts, mapProvider, googleLoaded, mapZoomVersion, geoBoundaries]);

  // ── Render Map Pins & Polygons: Leaflet Engine (Locked to India) ──
  useEffect(() => {
    if (mapProvider !== 'leaflet' || !leafletLoaded || !window.L || !mapContainerRef.current) {
      return;
    }

    // Clean up Google Maps if previously initialized
    if (googleMapRef.current) {
      googleMarkersRef.current.forEach((m) => m.setMap(null));
      googleMarkersRef.current = [];
      googleCirclesRef.current.forEach((c) => c.setMap(null));
      googleCirclesRef.current = [];
      googleMapRef.current = null;
      if (mapContainerRef.current) {
        mapContainerRef.current.innerHTML = '';
      }
    }

    const L = window.L;
    const container = mapContainerRef.current;
    const isAttached = Boolean(
      leafletMapRef.current &&
      leafletMapRef.current.getContainer &&
      container.contains(leafletMapRef.current.getContainer())
    );

    // Initialize Map locked to India bounds if not yet created
    if (!leafletMapRef.current || !isAttached) {
      container.innerHTML = '';
      const map = L.map(container, {
        center: [22.4, 82.2],
        zoom: 4.55,
        zoomSnap: 0.1,
        zoomDelta: 0.5,
        minZoom: INDIA_MIN_ZOOM,
        maxZoom: INDIA_NATIONAL_BOUNDS.maxZoom,
        maxBounds: [
          [2.0, 60.0],
          [42.0, 105.0]
        ],
        maxBoundsViscosity: 0.7,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors | Government of India Spatial Portal'
      }).addTo(map);

      // Position camera interactively: tight onto ONLY India or selected state
      autoResetArmedRef.current = false;
      enteredStateZoomRef.current = null;
      if (adminLevel === 'state' && activeStateObj) {
        const gb = getStateGeoBounds(activeStateObj.id, activeStateObj);
        const stateCam = gb
          ? computeBoundsCenterAndZoom(gb, container, 68, 12)
          : { lat: activeStateObj.center[0], lng: activeStateObj.center[1], zoom: activeStateObj.zoom || 8 };
        map.flyTo([stateCam.lat, stateCam.lng], stateCam.zoom, { duration: 0.7, easeLinearity: 0.25 });
        map.once('moveend', () => {
          enteredStateZoomRef.current = map.getZoom();
          autoResetArmedRef.current = true;
        });
        autoResetArmTimerRef.current = setTimeout(() => {
          if (enteredStateZoomRef.current === null) enteredStateZoomRef.current = stateCam.zoom;
          autoResetArmedRef.current = true;
        }, 800);
      } else if (adminLevel !== 'district') {
        lastRenderedNavKeyRef.current = `leaflet:${adminLevel}:${selectedState}:${selectedDistrict}`;
        setTimeout(() => {
          if (leafletMapRef.current && adminLevelRef.current === 'national') {
            leafletMapRef.current.invalidateSize({ pan: false });
            const indiaCam = computeBoundsCenterAndZoom(INDIA_TIGHT_BOUNDS, container, 16, 5.4);
            leafletMapRef.current.flyTo([indiaCam.lat, indiaCam.lng], indiaCam.zoom, { duration: 0.6 });
          }
        }, 90);
      }

      // Smoothly fade shadow while zooming out and restore normal India map once ~half country is visible
      const handleLeafletZoomProgress = () => {
        const currentZoom = map.getZoom();
        if (typeof currentZoom !== 'number' || adminLevelRef.current === 'national') return;

        const stObj = activeStateObjRef.current;
        const threshold = getAutoResetZoomThreshold(stObj, enteredStateZoomRef.current);

        if (!autoResetArmedRef.current) {
          if (currentZoom > threshold + 0.35) {
            enteredStateZoomRef.current = currentZoom;
            autoResetArmedRef.current = true;
          }
          return;
        }

        if (currentZoom <= threshold) {
          navigateAdminRef.current?.('national', 'all', 'all', { viaZoomOut: true });
        } else if (leafletMaskRef.current) {
          leafletMaskRef.current.setStyle({
            fillOpacity: getDynamicMaskOpacity(currentZoom, stObj, enteredStateZoomRef.current)
          });
        }
      };
      map.on('zoom', handleLeafletZoomProgress);
      map.on('zoomend', () => {
        handleLeafletZoomProgress();
        if (adminLevelRef.current !== 'national') {
          scheduleClusterRecompute();
        }
      });

      leafletMapRef.current = map;
      leafletLayerGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = leafletMapRef.current;

    // Reposition camera accurately when administrative navigation level/target changes
    const navKey = `leaflet:${adminLevel}:${selectedState}:${selectedDistrict}`;
    if (lastRenderedNavKeyRef.current !== navKey) {
      lastRenderedNavKeyRef.current = navKey;
      if (adminLevel === 'state' && activeStateObj) {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
        const gb = getStateGeoBounds(activeStateObj.id, activeStateObj);
        const stateCam = gb
          ? computeBoundsCenterAndZoom(gb, container, 68, 12)
          : { lat: activeStateObj.center[0], lng: activeStateObj.center[1], zoom: activeStateObj.zoom || 8 };
        map.flyTo([stateCam.lat, stateCam.lng], stateCam.zoom, { duration: 0.7, easeLinearity: 0.25 });
        map.once('moveend', () => {
          enteredStateZoomRef.current = map.getZoom();
          autoResetArmedRef.current = true;
        });
        if (autoResetArmTimerRef.current) clearTimeout(autoResetArmTimerRef.current);
        autoResetArmTimerRef.current = setTimeout(() => {
          if (enteredStateZoomRef.current === null) enteredStateZoomRef.current = stateCam.zoom;
          autoResetArmedRef.current = true;
        }, 800);
      } else if (adminLevel === 'national') {
        autoResetArmedRef.current = false;
        enteredStateZoomRef.current = null;
        const indiaCam = computeBoundsCenterAndZoom(INDIA_TIGHT_BOUNDS, container, 16, 5.4);
        map.stop();
        map.flyTo([indiaCam.lat, indiaCam.lng], indiaCam.zoom, {
          duration: 0.65,
          easeLinearity: 0.25
        });
      }
    }

    const layerGroup = leafletLayerGroupRef.current;
    layerGroup.clearLayers();
    leafletMaskRef.current = null;
    leafletGeoBorderRef.current = null;
    leafletComplaintMarkersRef.current = [];

    // ── MODE 1: WHOLE INDIA (Sleek Red Map Indicator Pin for states with filed complaints ONLY) ──
    if (adminLevel === 'national') {
      const activeStates = INDIAN_STATES.filter((st) => (stateGrievanceCounts[st.id] || 0) > 0);

      activeStates.forEach((st) => {
        const stateCount = stateGrievanceCounts[st.id] || 0;

        const stateRedPin = L.divIcon({
          className: 'state-red-pin-indicator',
          html: `
            <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer; transform: translate(-50%, -100%);">
              <!-- Ground Shadow -->
              <div style="position: absolute; bottom: 0; width: 14px; height: 5px; border-radius: 50%; background: rgba(0,0,0,0.3); filter: blur(1.5px);"></div>
              <!-- Sleek 3D Red Location Pin SVG -->
              <div style="transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);" onmouseover="this.style.transform='scale(1.15) translateY(-2px)'" onmouseout="this.style.transform='scale(1) translateY(0)'">
                ${RED_MAP_PIN_SVG}
              </div>
              <!-- Sleek State Chip -->
              <div style="margin-top: 1px; background: #990000; color: #ffffff; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 8px; border: 1px solid #ffffff; box-shadow: 0 2px 5px rgba(0,0,0,0.4); white-space: nowrap; pointer-events: none;">
                ${st.name} <span style="background: rgba(255,255,255,0.25); padding: 0.5px 4px; border-radius: 6px; margin-left: 2px;">${stateCount}</span>
              </div>
            </div>
          `,
          iconSize: [0, 0]
        });

        const marker = L.marker(st.center, { icon: stateRedPin });
        marker.on('click', () => {
          navigateAdministrativeView('state', st.id, 'all');
        });
        marker.bindTooltip(`
          <div style="font-family: system-ui, sans-serif; font-weight: 700; font-size: 11px; text-align: center; padding: 2px;">
            <span style="font-size: 12px; color: #0b2545; font-weight: 800;">${st.name}</span><br/>
            <span style="color: #dc2626; font-weight: 800;">${stateCount} Registered Problem${stateCount > 1 ? 's' : ''}</span><br/>
            <span style="font-size: 10px; color: #64748b;">Click to zoom & illuminate state border</span>
          </div>
        `, { direction: 'top', offset: [0, -48] });
        marker.addTo(layerGroup);
      });
      return;
    }

    // ── MODE 2: STATE / DISTRICT ZOOM (Entire world outside selected state becomes black shadow on Leaflet) ──
    if (activeStateObj) {
      const selectedFeature = geoBoundaries?.features?.find((f) => f.id === activeStateObj.id);
      const fallbackBoundary = getStateBoundaryPolygon(activeStateObj.id);
      const holeRingsCCW = getStateHoleRingsCCW(selectedFeature, fallbackBoundary);

      if (holeRingsCCW.length > 0) {
        leafletMaskRef.current = L.polygon([WORLD_MASK_CW_POINTS, ...holeRingsCCW], {
          fillColor: '#000000',
          fillOpacity:
            enteredStateZoomRef.current === null
              ? 0.48
              : getDynamicMaskOpacity(map.getZoom(), activeStateObj, enteredStateZoomRef.current),
          stroke: false,
          interactive: false
        }).addTo(layerGroup);
      }

      if (selectedFeature) {
        leafletGeoBorderRef.current = L.geoJSON(selectedFeature, {
          style: {
            color: '#dc2626',
            weight: 2.5,
            opacity: 0.95,
            fillColor: 'transparent',
            fillOpacity: 0
          },
          interactive: false
        }).addTo(layerGroup);
      } else if (fallbackBoundary) {
        leafletGeoBorderRef.current = L.polyline(fallbackBoundary, {
          color: '#dc2626',
          weight: 2.5,
          opacity: 0.95,
          interactive: false
        }).addTo(layerGroup);
      }
    }

    // Render all filed complaints in this state using pixel-distance clustering at current zoom
    const projectLeafletPx = (lat, lng) => {
      const pt = map.latLngToContainerPoint([lat, lng]);
      return { x: pt.x, y: pt.y };
    };

    const groups = clusterByPixelDistance(numberedGrievances, projectLeafletPx, PIXEL_CLUSTER_THRESHOLD);

    groups.forEach((group) => {
      if (!group.isCluster) {
        const item = group.items[0];
        const complaintNumber = item.complaintNumber;
        const color = group.color;

        const customIcon = L.divIcon({
          html: `
            <div aria-label="Complaint #${complaintNumber}: ${item.grievance_id}" style="position: relative; transform: translate(-50%, -50%); cursor: pointer;">
              <div style="
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background-color: ${color};
                border: 2px solid #ffffff;
                box-shadow: 0 3px 8px rgba(0,0,0,0.35);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                font-weight: 800;
                font-size: 11px;
                font-family: ui-monospace, monospace;
                transition: transform 0.15s ease;
              ">
                ${complaintNumber}
              </div>
            </div>
          `,
          className: 'custom-complaint-numbered-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const marker = L.marker([item.latitude, item.longitude], {
          icon: customIcon,
          title: `Complaint #${complaintNumber}: ${item.grievance_id}`
        });
        marker.bindPopup(buildSingleComplaintPopupHtml(item, complaintNumber, color));
        marker.addTo(layerGroup);
        leafletComplaintMarkersRef.current.push({
          id: item.grievance_id,
          ids: [item.grievance_id],
          marker
        });
      } else {
        const sizePx = Math.min(44, 32 + Math.floor(group.count / 3) * 2);
        const clusterLabel = `${group.count} complaints at same location, click to view or zoom`;
        const clusterBadgeText = `×${group.count}`;
        const clusterIcon = L.divIcon({
          html: `
            <div role="button" aria-label="${clusterLabel}" title="${clusterLabel}" class="hotspot-cluster-pin" style="position: relative; transform: translate(-50%, -50%); cursor: pointer;">
              <div style="
                width: ${sizePx}px;
                height: ${sizePx}px;
                border-radius: 10px;
                background-color: #1e1b4b;
                border: 3px solid #ffffff;
                box-shadow: 0 4px 12px rgba(0,0,0,0.38);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #ffffff;
                font-weight: 900;
                font-size: 12px;
                font-family: ui-monospace, monospace;
                letter-spacing: -0.02em;
              ">
                ${clusterBadgeText}
              </div>
            </div>
          `,
          className: 'custom-complaint-cluster-pin',
          iconSize: [sizePx, sizePx],
          iconAnchor: [sizePx / 2, sizePx / 2]
        });

        const clusterMarker = L.marker([group.center.lat, group.center.lng], {
          icon: clusterIcon,
          title: clusterLabel,
          zIndexOffset: 200 + group.count
        });
        clusterMarker.bindPopup(buildClusterListPopupHtml(group));

        const handleLeafletClusterAction = (e) => {
          if (e?.originalEvent) {
            L.DomEvent.stopPropagation(e.originalEvent);
          }
          const z = map.getZoom() || 8;
          if (group.allSameCoordinates || z >= MAX_CLUSTER_ZOOM) {
            clusterMarker.openPopup();
            return;
          }

          clusterMarker.closePopup();
          autoResetArmedRef.current = true;
          const targetMinZoom = Math.min(MAX_CLUSTER_ZOOM, Math.floor(z) + 2);
          const bounds = L.latLngBounds(
            [group.bounds.south, group.bounds.west],
            [group.bounds.north, group.bounds.east]
          );
          const fitZoom = map.getBoundsZoom(bounds, false, L.point(60, 60));
          const nextZoom = Math.min(MAX_CLUSTER_ZOOM, Math.max(targetMinZoom, fitZoom));
          map.flyTo(bounds.getCenter(), nextZoom, { duration: 0.65 });
        };

        clusterMarker.on('click', handleLeafletClusterAction);
        clusterMarker.on('dblclick', handleLeafletClusterAction);
        clusterMarker.addTo(layerGroup);
        leafletComplaintMarkersRef.current.push({
          id: group.id,
          ids: group.items.map((i) => i.grievance_id),
          marker: clusterMarker
        });
      }
    });
  }, [numberedGrievances, activeRawList, adminLevel, selectedState, selectedDistrict, activeStateObj, stateGrievanceCounts, mapProvider, leafletLoaded, mapZoomVersion, geoBoundaries]);

  // ── Pan Map to Selected Zone when Card Clicked ──
  const panToZone = useCallback((zone) => {
    setActiveZoneId(zone.id);
    if (mapProvider === 'leaflet' && leafletMapRef.current && window.L) {
      const map = leafletMapRef.current;
      const zoneBounds = [
        [zone.bounds.south, zone.bounds.west],
        [zone.bounds.north, zone.bounds.east]
      ];
      map.flyToBounds(zoneBounds, { padding: [50, 50], maxZoom: 16, duration: 0.8 });
    } else if (mapProvider === 'google' && googleMapRef.current && window.google?.maps) {
      const map = googleMapRef.current;
      const bounds = new window.google.maps.LatLngBounds(
        new window.google.maps.LatLng(zone.bounds.south, zone.bounds.west),
        new window.google.maps.LatLng(zone.bounds.north, zone.bounds.east)
      );
      map.fitBounds(bounds, { padding: 50 });
    }
  }, [mapProvider]);

  // ── Pan Map to Specific Complaint Pin when Clicked (Animated) ──
  const panToComplaint = useCallback((complaint) => {
    if (!complaint || !complaint.latitude || !complaint.longitude) return;

    const openTargetPopup = () => {
      if (mapProvider === 'leaflet') {
        const found =
          leafletComplaintMarkersRef.current.find((m) => m.id === complaint.grievance_id) ||
          leafletComplaintMarkersRef.current.find((m) => m.ids?.includes(complaint.grievance_id));
        if (found) {
          found.marker.openPopup();
        }
      } else if (mapProvider === 'google' && googleMapRef.current) {
        const found =
          googleComplaintInfoWindowsRef.current.find((m) => m.id === complaint.grievance_id) ||
          googleComplaintInfoWindowsRef.current.find((m) => m.ids?.includes(complaint.grievance_id));
        if (found) {
          found.infoWindow.open(googleMapRef.current, found.marker);
          activeGoogleInfoWindowRef.current = found.infoWindow;
        }
      }
    };

    if (mapProvider === 'leaflet' && leafletMapRef.current) {
      const map = leafletMapRef.current;
      const targetZoom = Math.max(map.getZoom() || 8, 16);
      autoResetArmedRef.current = true;
      map.flyTo([complaint.latitude, complaint.longitude], targetZoom, { duration: 0.75 });
      map.once('moveend', () => {
        setTimeout(openTargetPopup, 180);
      });
    } else if (mapProvider === 'google' && googleMapRef.current) {
      const map = googleMapRef.current;
      if (activeGoogleInfoWindowRef.current) {
        activeGoogleInfoWindowRef.current.close();
        activeGoogleInfoWindowRef.current = null;
      }
      googleComplaintInfoWindowsRef.current.forEach((entry) => entry.infoWindow.close());
      autoResetArmedRef.current = true;

      // Smoothly pan first, then step zoom so Google Maps animates instead of snapping
      map.panTo({ lat: complaint.latitude, lng: complaint.longitude });
      const targetZoom = Math.max(map.getZoom() || 8, 16);
      setTimeout(() => {
        if (!googleMapRef.current) return;
        if ((googleMapRef.current.getZoom() || 8) < targetZoom) {
          googleMapRef.current.setZoom(targetZoom);
        }
        setTimeout(openTargetPopup, 260);
      }, 280);
    }
  }, [mapProvider]);

  // ── Quick CSV Export for Zone Complaints ──
  const exportZoneComplaints = (zone) => {
    const headers = ['Grievance ID', 'Category', 'Status', 'Priority', 'Citizen Name', 'Address', 'Landmark', 'Latitude', 'Longitude'];
    const rows = zone.items.map((g) => [
      `"${g.grievance_id}"`,
      `"${g.category}"`,
      `"${g.status}"`,
      `"${g.priority}"`,
      `"${g.citizen_name}"`,
      `"${g.address.replace(/"/g, '""')}"`,
      `"${(g.landmark || '').replace(/"/g, '""')}"`,
      g.latitude,
      g.longitude
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Grievance_Zone_${zone.zoneNumber}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // ── Export CSV for Currently Filtered Data ──
  const exportFilteredComplaints = useCallback(() => {
    if (!filteredGrievances.length) return;
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Grievance ID',
      'State',
      'District',
      'Department',
      'Category',
      'Urgency',
      'Status',
      'Citizen Name',
      'Address',
      'Landmark',
      'Created At',
      'Latitude',
      'Longitude',
    ];
    const rows = filteredGrievances.map((g) =>
      [
        escapeCsv(g.grievance_id),
        escapeCsv(g.stateName || ''),
        escapeCsv(g.districtName || ''),
        escapeCsv(g.department || ''),
        escapeCsv(g.category),
        escapeCsv(g.priority),
        escapeCsv(g.status),
        escapeCsv(g.citizen_name),
        escapeCsv(g.address),
        escapeCsv(g.landmark || ''),
        escapeCsv(g.created_at),
        g.latitude,
        g.longitude,
      ].join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Hotspot_Complaints_${adminLevel}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredGrievances, adminLevel]);

  return (
    <div className="pt-4 sm:pt-6 scroll-mt-20 space-y-3.5 animate-in fade-in duration-150">
      
      {/* ───────────────────────────────────────────────────────────────────────
          1. EXECUTIVE SPATIAL COMMAND BAR (#0b2545 Navigation Palette, Icon-Free)
      ──────────────────────────────────────────────────────────────────────── */}
      <div className="bg-[#0b2545] text-white rounded-xl shadow-sm border border-[#163b6b] p-4 space-y-3">
        
        {/* Row 1: Professional Title, 3-Tier Switcher, and Engine Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          
          {/* Title with uploaded logo (aligned, yellow #fbbf24 matching app accent, background-free) */}
          <div className="flex items-center gap-2.5">
            <img
              src="/hotspot-map-logo-yellow.png"
              alt="Map Hotspot Logo"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
            />
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
              {isStaffMode
                ? `${departmentName || 'Department'} Grievance Hotspot Analysis`
                : 'National Grievance Hotspot Analysis'}
            </h1>
          </div>

          {/* 3-Tier Mode Selector Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-black/40 p-1 border border-white/10 text-xs shadow-inner">
              {/* Option 1: Whole India */}
              <button
                type="button"
                aria-label="Switch to Whole India view"
                onClick={() => navigateAdministrativeView('national', 'all', 'all')}
                className={`px-3 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                  adminLevel === 'national'
                    ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/30'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
                title="View full territory of India (Kashmir to Kanyakumari)"
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>Whole India</span>
              </button>

              {/* Option 2: State Level */}
              <button
                type="button"
                aria-label="Switch to State Level view"
                onClick={() => {
                  const defaultSt = selectedState !== 'all' ? selectedState : (sortedStates[0]?.id || 'punjab');
                  navigateAdministrativeView('state', defaultSt, 'all');
                }}
                className={`px-3 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                  adminLevel === 'state'
                    ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/30'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
                title="Filter and zoom camera to specific Indian State"
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span>State Level</span>
              </button>

              {/* Option 3: District Level */}
              <button
                type="button"
                aria-label="Switch to District Level view"
                onClick={() => {
                  const defaultSt = selectedState !== 'all' ? selectedState : (sortedStates[0]?.id || 'punjab');
                  const stObj = INDIAN_STATES.find((s) => s.id === defaultSt);
                  const defaultDist = selectedDistrict !== 'all' ? selectedDistrict : (stObj?.districts[0]?.id || 'all');
                  navigateAdministrativeView('district', defaultSt, defaultDist);
                }}
                className={`px-3 py-1 rounded-md font-bold transition-all flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                  adminLevel === 'district'
                    ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/30'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
                title="Filter down to street/ward district level"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>District Level</span>
              </button>
            </div>

            {/* Quick Engine Switcher (Icon-free) */}
            {hasGoogleMapsKey ? (
              <div className="inline-flex rounded-lg bg-black/40 p-0.5 border border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => setMapProvider('leaflet')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    mapProvider === 'leaflet'
                      ? 'bg-white text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title="Switch to OpenStreetMap"
                >
                  OSM
                </button>
                <button
                  type="button"
                  onClick={() => setMapProvider('google')}
                  className={`px-2.5 py-1 rounded font-bold transition-all ${
                    mapProvider === 'google'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title="Switch to Google Maps"
                >
                  Google Maps
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/10 text-xs text-slate-200 font-semibold border border-white/10">
                <span>OSM (Free)</span>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Territory Dropdowns, Category, Radius, and Refresh (Icon-free) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-white/10 text-xs">
          
          {/* Left territory and filters */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Searchable State Dropdown */}
            <SearchableSelect
              label="State"
              value={selectedState}
              allOptionLabel="Whole India (All States)"
              onChange={handleStateSelect}
              options={stateOptions}
              placeholder="Search State or UT (e.g. Punjab, Delhi)..."
            />

            {/* Searchable District Dropdown (Shown in District Level only) */}
            {adminLevel === 'district' && selectedState !== 'all' && activeStateObj && (
              <SearchableSelect
                label="District"
                value={selectedDistrict}
                allOptionLabel={`All Districts in ${activeStateObj.name}`}
                onChange={handleDistrictSelect}
                options={districtOptions}
                placeholder={`Search District in ${activeStateObj.name}...`}
              />
            )}

          </div>

          {/* Right Action buttons */}
          <div className="flex items-center gap-2">
            {/* Export CSV for currently filtered data */}
            <button
              type="button"
              onClick={exportFilteredComplaints}
              disabled={filteredGrievances.length === 0 || loadingLive}
              aria-label="Export filtered complaints to CSV"
              className={`px-3 py-1 rounded font-bold transition-colors border text-[11px] flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400 ${
                filteredGrievances.length > 0 && !loadingLive
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300 cursor-pointer'
                  : 'bg-white/5 text-slate-400 border-white/10 cursor-not-allowed'
              }`}
              title="Export currently filtered complaints as CSV"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRefreshing(true);
                fetchLiveComplaints();
              }}
              disabled={isRefreshing || loadingLive}
              aria-label="Refresh grievances from database"
              className="px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-bold transition-colors border border-white/20 text-[11px] flex items-center gap-1.5 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
              title="Refresh Real Grievances from Database"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            {/* Faculty Showcase Preset Toggle */}
            <button
              type="button"
              onClick={() => setIsShowcaseActive((prev) => !prev)}
              className={`px-3 py-1 rounded text-xs font-bold transition-all border shadow-sm cursor-pointer ${
                isShowcaseActive
                  ? 'bg-purple-600 hover:bg-purple-500 text-white border-purple-400 ring-2 ring-purple-400/40'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/20 hover:text-white'
              }`}
              title={
                isShowcaseActive
                  ? 'Faculty Showcase Active (Click to switch back to Pure Live DB Data)'
                  : 'Toggle All-India Demonstration Preset to showcase nationwide hotspot clustering to faculty (purely client-side preview, real database remains untouched)'
              }
            >
              <span>{isShowcaseActive ? 'Demo: All-India ON' : 'Showcase Demo'}</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  isShowcaseActive
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-black/30 text-slate-300'
                }`}
              >
                {isShowcaseActive ? `+${SHOWCASE_INDIAN_GRIEVANCES.length}` : 'Off'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────
          1B. FILTER BAR & MARKER LEGEND
      ──────────────────────────────────────────────────────────────────────── */}
      <FilterBar
        departments={availableDepartments}
        categories={availableCategories}
        statuses={availableStatuses}
        selectedDepartment={selectedDepartment}
        onDepartmentChange={handleDepartmentChange}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedUrgency={selectedUrgency}
        onUrgencyChange={setSelectedUrgency}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        selectedDateRange={selectedDateRange}
        onDateRangeChange={setSelectedDateRange}
        activeFilterCount={activeFilterCount}
        onClearFilters={handleClearFilters}
        hideDepartmentFilter={isStaffMode}
        hideCategoryFilter={isStaffMode}
      />

      {/* Error Banner with Retry */}
      {fetchError && !loadingLive && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-800 shadow-xs"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
            <span>{fetchError}</span>
          </div>
          <button
            type="button"
            onClick={fetchLiveComplaints}
            aria-label="Retry loading complaints"
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            Retry
          </button>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────────
          2. SPLIT-SCREEN ARCHITECTURE (Map Left / Zones Ranked Highest to Lowest Right)
      ──────────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        
        {/* ── Left Column: High-Resolution Interactive Map ── */}
        <div className="lg:col-span-7 xl:col-span-8 relative isolate z-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[650px] lg:h-[720px]">
          
          {/* Map Header Status */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
            <div className="flex items-center gap-2">
              {adminLevel !== 'national' && (
                <>
                  <span className="font-bold text-slate-800">
                    {`${activeStateObj?.name || 'State'} · Detailed Complaints`}
                  </span>
                  <span className="text-slate-400">·</span>
                </>
              )}
              <span className="text-slate-500 text-[11px] font-medium">
                {mapProvider === 'google' ? 'Google Maps' : 'OpenStreetMap'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              {adminLevel !== 'national' ? (
                <button
                  type="button"
                  onClick={() => navigateAdministrativeView('national', 'all', 'all')}
                  className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 flex items-center gap-1 transition-colors cursor-pointer"
                  title="Zoom out to whole India view"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Whole India View
                </button>
              ) : (
                <span className="text-slate-500">
                  <span className="font-bold text-slate-800">{activeStatesList.length}</span> State{activeStatesList.length === 1 ? '' : 's'} with Complaints
                </span>
              )}
            </div>
          </div>

          {/* Map Canvas */}
          <div className="relative isolate z-0 overflow-hidden flex-1 w-full min-h-0 bg-slate-100">
            {/* Map Target Container (Fills 100% of left column) */}
            <div 
              ref={mapContainerRef} 
              id="hotspot-map-canvas-container"
              className="absolute inset-0 w-full h-full z-0" 
              style={{ width: '100%', height: '100%' }}
            />

            {/* Interactive State Focus Pill / Auto-Reset Hint */}
            {adminLevel !== 'national' && activeStateObj && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] pointer-events-auto flex items-center gap-2 bg-slate-900/85 backdrop-blur-md text-white px-3 py-1.5 rounded-full shadow-lg border border-white/15 text-[11px] transition-all">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                <span className="font-bold whitespace-nowrap">{activeStateObj.name}</span>
                <span className="hidden sm:inline text-slate-300 text-[10px] border-l border-white/20 pl-2 whitespace-nowrap">
                  Zoom out slightly to restore normal map
                </span>
                <button
                  type="button"
                  onClick={() => navigateAdministrativeView('national', 'all', 'all')}
                  className="ml-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-amber-300 font-bold text-[10px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Normal Map
                </button>
              </div>
            )}

            {/* Smooth Auto-Restore Notification Pill */}
            {adminLevel === 'national' && autoResetToast && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] pointer-events-none flex items-center gap-2 bg-emerald-950/90 backdrop-blur-md text-emerald-100 px-3.5 py-1.5 rounded-full shadow-lg border border-emerald-400/30 text-[11px] font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>Restored normal Whole India map</span>
              </div>
            )}

            {/* Non-blocking Loading Pill */}
            {loadingLive && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] pointer-events-none">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-white/95 backdrop-blur-sm px-3.5 py-1.5 rounded-full shadow-md border border-slate-200">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" aria-hidden="true" />
                  <span>Loading live grievances...</span>
                </div>
              </div>
            )}

            {/* Empty State Overlay */}
            {!loadingLive && filteredGrievances.length === 0 && (
              <div className="absolute inset-0 z-[400] flex items-center justify-center pointer-events-none p-4">
                <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl p-5 shadow-xl max-w-sm text-center pointer-events-auto">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    No Complaints in {adminLevel === 'national' ? 'Current Filters' : activeStateObj?.name || 'Selected Area'}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed mb-3">
                    There are no recorded grievances with coordinates in this territory.
                  </p>
                  {adminLevel !== 'national' && (
                    <button
                      type="button"
                      onClick={() => navigateAdministrativeView('national', 'all', 'all')}
                      className="gov-btn-primary text-xs py-1.5 px-3 font-bold"
                    >
                      Return to Whole India View
                    </button>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* ── Right Column: Interactive State Overview / Numbered Complaint Details ── */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-3.5 h-[480px] sm:h-[540px] lg:h-[720px] min-h-0">
          
          {/* Dynamic CSS for Clean State Border & Pin Indicator */}
          <style>{`
            @keyframes pinPulse {
              0% { transform: scale(0.6); opacity: 0.8; }
              100% { transform: scale(2.0); opacity: 0; }
            }
            .hotspot-cluster-pin {
              transition: transform 0.15s ease;
            }
            .hotspot-cluster-pin:hover {
              transform: translate(-50%, -50%) scale(1.12) !important;
            }
            .gm-style-iw-chr {
              padding-top: 2px !important;
              padding-bottom: 4px !important;
              align-items: center !important;
            }
            .gm-style-iw-ch {
              padding-top: 0 !important;
              padding-bottom: 0 !important;
            }
          `}</style>

          {/* Minimal Summary Metric Card */}
          <div className="bg-[#0b2545] text-white rounded-xl px-4 py-3 border border-[#163b6b] shadow-sm flex flex-col gap-1.5 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-xl font-black tracking-tight text-white">
                    {adminLevel === 'national' ? totalWithGps : filteredGrievances.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-300">
                    Complaint{(adminLevel === 'national' ? totalWithGps : filteredGrievances.length) === 1 ? '' : 's'} Mapped
                  </span>
                </div>
                <span className="h-4 w-px bg-white/20 shrink-0" />
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <span className="text-xl font-black tracking-tight text-amber-400">
                    {adminLevel === 'national' ? activeStatesList.length : clusters.length}
                  </span>
                  <span className="text-xs font-semibold text-amber-200/90 truncate">
                    {adminLevel === 'national'
                      ? `State${activeStatesList.length === 1 ? '' : 's'}`
                      : `Hotspot${clusters.length === 1 ? '' : 's'}`}
                  </span>
                </div>
              </div>
              <span className="text-[10px] bg-white/10 border border-white/15 px-2.5 py-1 rounded-full font-bold text-slate-100 shrink-0 truncate max-w-[130px]">
                {adminLevel === 'national'
                  ? 'National View'
                  : adminLevel === 'district'
                  ? availableDistricts.find((d) => d.id === selectedDistrict)?.name || activeStateObj?.name || 'District'
                  : activeStateObj?.name || 'State View'}
              </span>
            </div>
            {unlocatedCount > 0 && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowUnmappedList((prev) => !prev)}
                  aria-expanded={showUnmappedList}
                  className="text-[11px] text-amber-200 hover:text-amber-100 font-medium underline underline-offset-2 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-amber-400 rounded"
                >
                  {unlocatedCount} complaint{unlocatedCount === 1 ? ' has' : 's have'} no location and {unlocatedCount === 1 ? 'is' : 'are'} not on the map ({showUnmappedList ? 'hide' : 'view list'})
                </button>
                {showUnmappedList && (
                  <div className="mt-2 max-h-40 overflow-y-auto bg-slate-950/60 border border-white/15 rounded-lg p-2 space-y-1.5">
                    {unlocatedComplaints.map((c) => (
                      <div
                        key={c.grievance_id}
                        className="flex items-center justify-between gap-2 text-[10px] bg-white/5 rounded px-2 py-1"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-amber-300">{c.grievance_id}</span>
                          <span className="text-slate-300 ml-1.5 truncate">· {c.category}</span>
                        </div>
                        <Link
                          to={`/complaint/${c._id || c.grievance_id}`}
                          className="text-amber-300 hover:text-amber-200 font-bold shrink-0 hover:underline"
                        >
                          View &rarr;
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── View A: Nationwide States List (Active in Whole India view) ── */}
          {adminLevel === 'national' ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs shrink-0">
                <span className="font-bold text-slate-800 truncate">
                  States with Filed Complaints
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                  <label htmlFor="state-sort-select" className="sr-only">
                    Sort states
                  </label>
                  <select
                    id="state-sort-select"
                    aria-label="Sort states list"
                    value={stateSortBy}
                    onChange={(e) => setStateSortBy(e.target.value)}
                    className="bg-white border border-slate-200 rounded-md px-2 py-0.5 text-[11px] font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    <option value="count">Most complaints</option>
                    <option value="critical">Most critical</option>
                    <option value="az">A-Z</option>
                  </select>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
                {loadingLive ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 animate-pulse space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-3.5 w-28 bg-slate-200 rounded" />
                        <div className="h-4 w-16 bg-slate-200 rounded-full" />
                      </div>
                      <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                      <div className="flex justify-between pt-1">
                        <div className="h-3 w-24 bg-slate-200 rounded" />
                        <div className="h-3 w-14 bg-slate-200 rounded" />
                      </div>
                    </div>
                  ))
                ) : fetchError ? (
                  <div className="p-6 text-center space-y-2.5">
                    <AlertCircle className="w-6 h-6 text-red-500 mx-auto" aria-hidden="true" />
                    <p className="text-xs font-bold text-slate-800">Could not load state data</p>
                    <p className="text-[11px] text-slate-500">{fetchError}</p>
                    <button
                      type="button"
                      onClick={fetchLiveComplaints}
                      className="px-3 py-1.5 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      Retry
                    </button>
                  </div>
                ) : activeStatesList.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-700">
                      No complaints match these filters
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Try adjusting or clearing your active filters.
                    </p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                ) : (
                  activeStatesList.map((st) => {
                    const stStats = stateStatsMap[st.id] || {
                      count: 0,
                      coveredDistricts: 0,
                      topCategory: 'General',
                      criticalHighCount: 0,
                    };
                    return (
                      <StateCard
                        key={st.id}
                        state={st}
                        count={stStats.count}
                        coveredDistricts={stStats.coveredDistricts}
                        totalDistricts={st.districts?.length || 0}
                        topCategory={stStats.topCategory}
                        criticalHighCount={stStats.criticalHighCount}
                        onSelect={(stateId) => navigateAdministrativeView('state', stateId, 'all')}
                      />
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* ── View B: State-Level Numbered Complaints List ── */
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs shrink-0">
                <span className="font-bold text-slate-800">
                  Complaints in {activeStateObj?.name || 'Selected State'}
                </span>
                <span className="text-[10px] text-slate-500 font-semibold">
                  Numbered #1 to #{filteredGrievances.length}
                </span>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
                {loadingLive ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 animate-pulse space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="h-3.5 w-24 bg-slate-200 rounded" />
                        <div className="h-3.5 w-16 bg-slate-200 rounded" />
                      </div>
                      <div className="h-3 w-3/4 bg-slate-200 rounded" />
                      <div className="h-2.5 w-full bg-slate-200 rounded" />
                    </div>
                  ))
                ) : fetchError ? (
                  <div className="p-6 text-center space-y-2.5">
                    <AlertCircle className="w-6 h-6 text-red-500 mx-auto" aria-hidden="true" />
                    <p className="text-xs font-bold text-slate-800">Could not load complaints</p>
                    <p className="text-[11px] text-slate-500">{fetchError}</p>
                    <button
                      type="button"
                      onClick={fetchLiveComplaints}
                      className="px-3 py-1.5 rounded-lg bg-[#0b2545] hover:bg-[#163b6b] text-white text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      Retry
                    </button>
                  </div>
                ) : filteredGrievances.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <p className="text-xs font-bold text-slate-700">
                      No complaints match these filters
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Try adjusting filters or returning to National View.
                    </p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                ) : (
                  numberedGrievances.map((complaint) => {
                    const complaintNumber = complaint.complaintNumber;
                    const color = complaint.priority === 'Critical' ? '#ef4444' : complaint.priority === 'High' ? '#f59e0b' : '#2563eb';

                    return (
                      <div
                        key={complaint.grievance_id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Focus complaint ${complaint.grievance_id}, ${complaint.category}, ${complaint.priority} urgency`}
                        onClick={() => panToComplaint(complaint)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            panToComplaint(complaint);
                          }
                        }}
                        className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-sm bg-white transition-all cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        {/* Header: Number Badge, ID, Priority & Status */}
                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-black shadow-xs shrink-0"
                              style={{ backgroundColor: color }}
                            >
                              {complaintNumber}
                            </span>
                            <span className="font-mono font-bold text-blue-700 hover:underline text-xs">
                              {complaint.grievance_id}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {complaint.isShowcase && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-700 border border-purple-300">
                                Demo
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                complaint.priority === 'Critical'
                                  ? 'bg-red-100 text-red-800'
                                  : complaint.priority === 'High'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {complaint.priority}
                            </span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {complaint.status}
                            </span>
                          </div>
                        </div>

                        {/* Category & Citizen */}
                        <div className="text-[11px] font-bold text-slate-900 mb-0.5">
                          {complaint.category}
                          <span className="text-[10px] font-normal text-slate-500 ml-1.5">
                            · {complaint.citizen_name}
                          </span>
                        </div>

                        {/* Location / Address */}
                        <p className="text-[10px] text-slate-500 leading-tight truncate mb-2">
                          {complaint.landmark ? `Near ${complaint.landmark}, ` : ''}{complaint.address}
                        </p>

                        {/* Bottom Right: View Complaint Redirect Link */}
                        <div className="flex justify-end items-center pt-1.5 border-t border-slate-100">
                          <Link
                            to={`/complaint/${complaint._id || complaint.grievance_id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1"
                          >
                            View Complaint
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
