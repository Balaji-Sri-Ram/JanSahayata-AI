import { getUrgencyStyle } from '../hotspotClustering';

export const MAX_CLUSTER_ZOOM = 17;
export const PIXEL_CLUSTER_THRESHOLD = 45;

// Web Mercator world projection fallback (used if google.maps.Projection is not yet ready)
export function latLngToWorldPoint(lat, lng) {
  const siny = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: 256 * (0.5 + lng / 360),
    y: 256 * (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)),
  };
}

export function buildSingleComplaintHeaderElement(item, complaintNumber, color) {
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

export function buildSingleComplaintPopupHtml(item, complaintNumber, color, includeHeader = true) {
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

export function buildClusterHeaderElement(group) {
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

export function buildClusterListPopupHtml(group, includeHeader = true) {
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
export const RADIUS_OPTIONS = [
  { label: '500 m', value: 0.5 },
  { label: '1 km', value: 1.0 },
  { label: '2 km (Default)', value: 2.0 },
  { label: '5 km', value: 5.0 },
];

// Subdivided clockwise outer world box (max 60° lng step prevents Google Maps antimeridian wrap inversion)
export const WORLD_MASK_CW_POINTS = [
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

export const WORLD_MASK_GOOGLE_CW = WORLD_MASK_CW_POINTS.map(([lat, lng]) => ({ lat, lng }));

// Force strictly counter-clockwise winding (area < 0) so state polygon cuts a crystal-clear hole in WORLD_MASK_CW
export function ensureCounterClockwiseRing(pts) {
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
export function getStateHoleRingsCCW(geoFeature, fallbackBoundary) {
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
export const INDIA_TIGHT_BOUNDS = {
  south: 8.0,
  west: 68.1,
  north: 37.1,
  east: 97.4
};
export const INDIA_MIN_ZOOM = 4.55;

// Compute exact tight geographic bounding box from official GeoJSON border so entire state border fits cleanly
export function getStateGeoBounds(stateId, fallbackStateObj, geoJson = null) {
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
export function computeBoundsCenterAndZoom(gb, containerEl, paddingPx = 68, maxZoom = 12) {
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
export function getAutoResetZoomThreshold(stateObj, actualEnteredZoom) {
  const refZoom =
    typeof actualEnteredZoom === 'number' && !Number.isNaN(actualEnteredZoom)
      ? actualEnteredZoom
      : stateObj?.zoom || 8.0;
  return Math.min(6.3, Number((refZoom - 0.9).toFixed(2)));
}

// Interpolate outer shadow opacity smoothly while zooming out toward threshold
export function getDynamicMaskOpacity(currentZoom, stateObj, actualEnteredZoom) {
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
