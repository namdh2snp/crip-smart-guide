/**
 * Google Maps URL helpers for CRIP Smart Guide
 * Builds safe embed URLs, single-destination directions, and multi-stop itinerary routes.
 */

export const CRIP_PORT_COORDS = {
  lat: 11.8328,
  lng: 109.2054,
};

function hasCoords(lat, lng) {
  return (
    lat !== '' &&
    lng !== '' &&
    lat !== null &&
    lng !== null &&
    lat !== undefined &&
    lng !== undefined &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng))
  );
}

/**
 * Build a Google Maps embed iframe URL for a location ({ lat, lng, address, label })
 */
export function buildGoogleMapsEmbedUrl({ lat, lng, address, label, zoom = 14 } = {}) {
  const query = hasCoords(lat, lng)
    ? `${Number(lat)},${Number(lng)}`
    : (address || label || 'Cam Ranh International Port, Khanh Hoa, Vietnam');
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&output=embed`;
}

/**
 * Build a 1-tap Google Maps directions URL to a destination
 */
export function buildDirectionsUrl({ lat, lng, address, mapUrl } = {}) {
  if (typeof mapUrl === 'string' && mapUrl.trim().startsWith('http')) {
    return mapUrl.trim();
  }
  const dest = hasCoords(lat, lng)
    ? `${Number(lat)},${Number(lng)}`
    : address || `${CRIP_PORT_COORDS.lat},${CRIP_PORT_COORDS.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

/**
 * Build a full multi-stop Google Maps route starting from Cam Ranh International Port
 */
export function buildItineraryRouteUrl(stops = [], origin = CRIP_PORT_COORDS) {
  const validStops = (stops || []).filter((s) => hasCoords(s.lat, s.lng) || (s.address && s.address.trim()));
  if (validStops.length === 0) {
    return buildDirectionsUrl(origin);
  }

  const toParam = (s) =>
    hasCoords(s.lat, s.lng) ? `${Number(s.lat)},${Number(s.lng)}` : s.address.trim();

  const originStr = hasCoords(origin?.lat, origin?.lng)
    ? `${Number(origin.lat)},${Number(origin.lng)}`
    : `${CRIP_PORT_COORDS.lat},${CRIP_PORT_COORDS.lng}`;

  const lastStop = validStops[validStops.length - 1];
  const waypoints = validStops.slice(0, -1).map(toParam);

  let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    originStr
  )}&destination=${encodeURIComponent(toParam(lastStop))}&travelmode=driving`;

  if (waypoints.length > 0) {
    url += `&waypoints=${encodeURIComponent(waypoints.join('|'))}`;
  }
  return url;
}
