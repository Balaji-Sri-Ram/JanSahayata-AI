/**
 * Shared Geolocation & Reverse Geocoding Utilities
 * Used by ReportProblem and VoiceHelpline to convert GPS coordinates into street-level addresses.
 */

export async function reverseGeocode(lat, lon) {
  // 1. Try OpenStreetMap Nominatim with high detail
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`,
      {
        headers: { 'Accept-Language': 'en' },
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.address) {
        const a = data.address;
        const road = a.road || a.pedestrian || a.suburb || a.neighbourhood || a.residential || '';
        const locality = a.suburb || a.city_district || a.town || a.village || '';
        const city = a.city || a.town || a.county || a.state_district || '';
        const state = a.state || '';
        const postcode = a.postcode || '';

        const parts = [road, locality, city, state, postcode].filter(Boolean);
        if (parts.length >= 2) {
          const uniqueParts = parts.filter((part, idx) => parts.indexOf(part) === idx);
          return uniqueParts.join(', ');
        }
        if (data.display_name) {
          return data.display_name
            .split(',')
            .slice(0, 4)
            .map((s) => s.trim())
            .join(', ');
        }
      }
    }
  } catch (e) {
    console.warn('Nominatim reverse geocode error:', e);
  }

  // 2. Fallback to BigDataCloud client reverse geocoding API
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);
    if (res.ok) {
      const bdc = await res.json();
      const parts = [bdc.locality || bdc.city, bdc.principalSubdivision, bdc.postcode].filter(Boolean);
      if (parts.length > 0) {
        return parts.join(', ');
      }
    }
  } catch (e) {
    console.warn('BigDataCloud reverse geocode error:', e);
  }

  return null;
}

export function fetchGpsLocationWithAddress({ currentAddress = '', onSuccess, onError }) {
  if (!navigator.geolocation) {
    onError?.('Geolocation is not supported by your browser.', 'GPS Unavailable');
    return;
  }

  const handlePosition = async (position) => {
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    const accuracy = position.coords.accuracy ? Math.round(position.coords.accuracy) : null;
    const resolvedAddress = await reverseGeocode(lat, lon);
    const fallbackAddress = !currentAddress
      ? `Lat ${lat.toFixed(5)}, Lon ${lon.toFixed(5)} (GPS Verified)`
      : currentAddress;

    onSuccess?.({
      latitude: lat,
      longitude: lon,
      accuracy,
      resolvedAddress,
      displayAddress: resolvedAddress || fallbackAddress,
    });
  };

  const handlePrimaryError = () => {
    navigator.geolocation.getCurrentPosition(
      handlePosition,
      (secondError) => {
        let errorMsg = 'Could not retrieve GPS coordinates. Please enter location manually.';
        if (secondError.code === 1) {
          errorMsg = 'Location permission denied in browser settings. Please enter location manually.';
        } else if (secondError.code === 2) {
          errorMsg = 'Location unavailable. Please enter your street / station manually.';
        }
        onError?.(errorMsg, 'Location Notice');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  navigator.geolocation.getCurrentPosition(handlePosition, handlePrimaryError, {
    enableHighAccuracy: true,
    timeout: 12000,
    maximumAge: 0,
  });
}
