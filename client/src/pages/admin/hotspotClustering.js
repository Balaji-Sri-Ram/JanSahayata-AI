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

/**
 * Returns urgency rank and marker color matching AdminHotspotMap's palette:
 * Critical = red (#ef4444), High = amber (#f59e0b), Medium/Low/Normal = blue (#2563eb).
 */
export function getUrgencyStyle(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'critical') return { rank: 3, label: 'Critical', color: '#ef4444' };
  if (p === 'high') return { rank: 2, label: 'High', color: '#f59e0b' };
  return { rank: 1, label: priority || 'Normal', color: '#2563eb' };
}

/**
 * Groups complaints that visually overlap within `thresholdPx` pixels at the current map zoom.
 * @param {Array} items - Complaints with latitude, longitude, and complaintNumber
 * @param {Function} projectFn - (lat, lng) => { x, y } | null in screen/world pixels
 * @param {number} thresholdPx - Pixel distance threshold (~45px)
 */
export function clusterByPixelDistance(items, projectFn, thresholdPx = 45) {
  if (!Array.isArray(items) || items.length === 0 || typeof projectFn !== 'function') {
    return [];
  }

  const groups = [];

  for (const item of items) {
    if (!isValidCoordinate(item.latitude, item.longitude)) continue;
    const pt = projectFn(item.latitude, item.longitude);
    if (!pt || Number.isNaN(pt.x) || Number.isNaN(pt.y)) continue;

    let matchedGroup = null;
    let minDist = Infinity;

    for (const grp of groups) {
      const dist = Math.hypot(grp.px - pt.x, grp.py - pt.y);
      if (dist <= thresholdPx && dist < minDist) {
        minDist = dist;
        matchedGroup = grp;
      }
    }

    if (matchedGroup) {
      matchedGroup.items.push(item);
      const n = matchedGroup.items.length;
      matchedGroup.lat =
        matchedGroup.items.reduce((sum, g) => sum + g.latitude, 0) / n;
      matchedGroup.lng =
        matchedGroup.items.reduce((sum, g) => sum + g.longitude, 0) / n;
      const centerPt = projectFn(matchedGroup.lat, matchedGroup.lng);
      if (centerPt) {
        matchedGroup.px = centerPt.x;
        matchedGroup.py = centerPt.y;
      }
    } else {
      groups.push({
        px: pt.x,
        py: pt.y,
        lat: item.latitude,
        lng: item.longitude,
        items: [item],
      });
    }
  }

  return groups.map((grp, idx) => {
    const lats = grp.items.map((g) => g.latitude);
    const lngs = grp.items.map((g) => g.longitude);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    // Same coordinates if all points are within ~1 meter (cannot be separated by fitBounds)
    const allSameCoordinates = maxLat - minLat < 1e-5 && maxLng - minLng < 1e-5;

    let highestStyle = getUrgencyStyle('Normal');
    for (const item of grp.items) {
      const st = getUrgencyStyle(item.priority);
      if (st.rank > highestStyle.rank) {
        highestStyle = st;
      }
    }

    return {
      id: `px-cluster-${idx}`,
      items: grp.items,
      count: grp.items.length,
      isCluster: grp.items.length > 1,
      center: { lat: grp.lat, lng: grp.lng },
      bounds: { north: maxLat, south: minLat, east: maxLng, west: minLng },
      allSameCoordinates,
      color: highestStyle.color,
      highestUrgency: highestStyle.label,
    };
  });
}
