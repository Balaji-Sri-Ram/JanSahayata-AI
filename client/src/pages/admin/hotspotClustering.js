/**
 * Haversine Spatial Clustering Utilities for Real Civic Grievances
 */

export const CLUSTER_COLORS = [
  { hex: '#DC2626', name: 'Crimson Red', badgeBg: 'bg-red-500', textClass: 'text-red-700', bgClass: 'bg-red-50', borderClass: 'border-red-500' },
  { hex: '#EA580C', name: 'Flame Orange', badgeBg: 'bg-orange-500', textClass: 'text-orange-700', bgClass: 'bg-orange-50', borderClass: 'border-orange-500' },
  { hex: '#D97706', name: 'Amber Gold', badgeBg: 'bg-amber-500', textClass: 'text-amber-700', bgClass: 'bg-amber-50', borderClass: 'border-amber-500' },
  { hex: '#2563EB', name: 'Royal Blue', badgeBg: 'bg-blue-600', textClass: 'text-blue-700', bgClass: 'bg-blue-50', borderClass: 'border-blue-500' },
  { hex: '#059669', name: 'Emerald Green', badgeBg: 'bg-emerald-600', textClass: 'text-emerald-700', bgClass: 'bg-emerald-50', borderClass: 'border-emerald-500' },
  { hex: '#7C3AED', name: 'Deep Purple', badgeBg: 'bg-purple-600', textClass: 'text-purple-700', bgClass: 'bg-purple-50', borderClass: 'border-purple-500' },
  { hex: '#0891B2', name: 'Cyan Ocean', badgeBg: 'bg-cyan-600', textClass: 'text-cyan-700', bgClass: 'bg-cyan-50', borderClass: 'border-cyan-500' },
  { hex: '#DB2777', name: 'Ruby Pink', badgeBg: 'bg-pink-600', textClass: 'text-pink-700', bgClass: 'bg-pink-50', borderClass: 'border-pink-500' },
  { hex: '#4B5563', name: 'Slate Gray', badgeBg: 'bg-slate-600', textClass: 'text-slate-700', bgClass: 'bg-slate-50', borderClass: 'border-slate-500' },
];

export const URGENCY_RANK = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4
};

export const URGENCY_COLORS = {
  Low: '#16a34a',      // Green
  Medium: '#d97706',   // Amber
  High: '#ea580c',     // Orange
  Critical: '#dc2626'  // Red
};

export function getHighestUrgency(items = []) {
  let highest = 'Low';
  let maxRank = 0;
  for (const item of items) {
    const raw = item.priority || item.urgency || 'Medium';
    const normalized =
      raw === 'Critical' ? 'Critical'
      : raw === 'High' ? 'High'
      : raw === 'Low' ? 'Low'
      : 'Medium';
    const rank = URGENCY_RANK[normalized] || 2;
    if (rank > maxRank) {
      maxRank = rank;
      highest = normalized;
    }
  }
  return highest;
}

export function getUrgencyColor(urgency) {
  return URGENCY_COLORS[urgency] || URGENCY_COLORS.Medium;
}

export function getClusterMarkerSize(count) {
  const safeCount = Math.max(1, Number(count) || 1);
  return Math.min(52, Math.max(28, 26 + Math.round(Math.log2(safeCount) * 6)));
}

export function getZoomClusterRadiusKm(zoom) {
  const z = Number(zoom) || 8;
  if (z <= 6) return 35;
  if (z <= 8) return 12;
  if (z <= 10) return 4;
  if (z <= 11.5) return 1.2;
  return 0.05;
}

export function createClusterSvgDataUrl(count, color, size) {
  const r = Math.floor(size / 2) - 2;
  const cx = size / 2;
  const fontSize = size >= 42 ? 13 : size >= 34 ? 12 : 11;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${cx}" cy="${cx}" r="${r}" fill="${color}" fill-opacity="0.92" stroke="#ffffff" stroke-width="2.5"/>
      <text x="${cx}" y="${cx}" dy="0.35em" text-anchor="middle" fill="#ffffff" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="${fontSize}">${count}</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/**
 * Calculates Haversine distance in kilometers between two GPS coordinates
 */
export function getHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Validates GPS coordinates
 */
export function isValidCoordinate(lat, lng) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  return (
    !isNaN(numLat) &&
    !isNaN(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180 &&
    (numLat !== 0 || numLng !== 0)
  );
}

/**
 * Dynamic spatial clustering using Haversine formula and radius threshold
 * @param {Array} items - List of real grievance objects from live database API
 * @param {number} radiusKm - Grouping distance threshold in kilometers
 * @returns {Array} List of clustered zones sorted from highest grievance count to lowest
 */
export function clusterGrievances(items, radiusKm = 2.0) {
  // 1. Filter out grievances missing valid coordinates
  const validItems = items.filter((item) =>
    isValidCoordinate(item.latitude, item.longitude)
  );

  if (validItems.length === 0) return [];

  const clusters = [];

  // 2. Spatial clustering
  for (const item of validItems) {
    let closestCluster = null;
    let minDistance = Infinity;

    for (const cluster of clusters) {
      const dist = getHaversineDistanceKm(
        cluster.centerLat,
        cluster.centerLng,
        item.latitude,
        item.longitude
      );
      if (dist <= radiusKm && dist < minDistance) {
        minDistance = dist;
        closestCluster = cluster;
      }
    }

    if (closestCluster) {
      closestCluster.items.push(item);
      // Recalculate centroid dynamically
      const count = closestCluster.items.length;
      closestCluster.centerLat =
        closestCluster.items.reduce((sum, g) => sum + g.latitude, 0) / count;
      closestCluster.centerLng =
        closestCluster.items.reduce((sum, g) => sum + g.longitude, 0) / count;
    } else {
      clusters.push({
        centerLat: item.latitude,
        centerLng: item.longitude,
        items: [item]
      });
    }
  }

  // 3. Sort clusters from highest grievance count (most problems) to lowest
  clusters.sort((a, b) => b.items.length - a.items.length);

  // 4. Enrich each cluster with metadata (Color, Zone number, Top category, Locality title)
  return clusters.map((cluster, index) => {
    const zoneNumber = index + 1;
    const colorTheme = CLUSTER_COLORS[index % CLUSTER_COLORS.length];

    // Compute dominant problem category
    const categoryCounts = {};
    for (const g of cluster.items) {
      const cat = g.category || 'General';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    const sortedCategories = Object.entries(categoryCounts).sort(
      (a, b) => b[1] - a[1]
    );
    const dominantCategory = sortedCategories[0]?.[0] || 'Civic Issue';
    const dominantPercent = Math.round(
      (sortedCategories[0]?.[1] / cluster.items.length) * 100
    );

    // Derive area name from common locality or nearest landmark
    const areaCandidates = cluster.items
      .map((g) => g.landmark || g.address)
      .filter(Boolean);
    const primaryArea = areaCandidates[0] || `Locality Sector ${zoneNumber}`;

    // Compute bounding box
    const lats = cluster.items.map((g) => g.latitude);
    const lngs = cluster.items.map((g) => g.longitude);
    const bounds = {
      north: Math.max(...lats),
      south: Math.min(...lats),
      east: Math.max(...lngs),
      west: Math.min(...lngs)
    };

    // Attach zone id and color to individual items for easy map lookups
    cluster.items.forEach((item) => {
      item.zoneNumber = zoneNumber;
      item.zoneColor = colorTheme.hex;
    });

    return {
      id: `zone-${zoneNumber}`,
      zoneNumber,
      color: colorTheme,
      areaTitle: primaryArea,
      complaintCount: cluster.items.length,
      center: { lat: cluster.centerLat, lng: cluster.centerLng },
      bounds,
      dominantCategory,
      dominantPercent,
      categoryBreakdown: sortedCategories,
      radiusKm,
      items: cluster.items
    };
  });
}
