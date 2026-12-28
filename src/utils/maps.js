/**
 * Google Maps URL helpers for CRIP Smart Guide
 * Enforces the official Cam Ranh International Port access route from outside into the Port:
 * Entry Gateway (12.020253, 109.215189) -> Cam Ranh International Port (11.882204, 109.226772)
 */

export const CRIP_ENTRY_COORDS = {
  lat: 12.020253,
  lng: 109.215189,
};

export const CRIP_PORT_COORDS = {
  lat: 11.882204,
  lng: 109.226772,
};

export const CRIP_INBOUND_ROUTE_URL =
  'https://www.google.com/maps/dir/12.020253,109.215189/11.882204,109.226772/@11.9425846,109.1573122,24837m/data=!3m2!1e3!4b1!4m6!4m5!1m1!4e1!1m1!4e1!3e0?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D';

export function getGoogleMapsHl(lang = 'vi') {
  switch (lang) {
    case 'vi':
      return 'vi';
    case 'zh':
      return 'zh-CN';
    case 'kr':
      return 'ko';
    default:
      return 'en';
  }
}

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
 * Build a localized Google Maps embed iframe URL for a single pin
 */
export function buildGoogleMapsEmbedUrl({ lat, lng, address, label, zoom = 14, lang = 'vi' } = {}) {
  const hl = getGoogleMapsHl(lang);
  const query = hasCoords(lat, lng)
    ? `${Number(lat)},${Number(lng)}`
    : address || label || `${CRIP_PORT_COORDS.lat},${CRIP_PORT_COORDS.lng}`;
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=${zoom}&hl=${hl}&output=embed`;
}

/**
 * Build a localized Google Maps embed iframe URL drawing the driving route
 * from the mandatory outside entry point (12.020253, 109.215189) into Cam Ranh International Port (11.882204, 109.226772).
 */
export function buildInboundPortRouteEmbedUrl(sosDest = {}, lang = 'vi') {
  const hl = getGoogleMapsHl(lang);
  const oLat = hasCoords(sosDest.entryLat, sosDest.entryLng)
    ? Number(sosDest.entryLat)
    : CRIP_ENTRY_COORDS.lat;
  const oLng = hasCoords(sosDest.entryLat, sosDest.entryLng)
    ? Number(sosDest.entryLng)
    : CRIP_ENTRY_COORDS.lng;
  const dLat = hasCoords(sosDest.lat, sosDest.lng)
    ? Number(sosDest.lat)
    : CRIP_PORT_COORDS.lat;
  const dLng = hasCoords(sosDest.lat, sosDest.lng)
    ? Number(sosDest.lng)
    : CRIP_PORT_COORDS.lng;

  return `https://maps.google.com/maps?saddr=${oLat},${oLng}&daddr=${dLat},${dLng}&dirflg=d&t=h&hl=${hl}&output=embed`;
}

/**
 * Build the official inbound route URL from outside into Cam Ranh International Port.
 * Uses the Admin-configured route URL (defaults to the exact provided Google Maps link),
 * or constructs a driving route via entry waypoint -> port destination.
 */
export function buildInboundToPortUrl(sosDest = {}) {
  if (typeof sosDest?.mapUrl === 'string' && sosDest.mapUrl.trim().startsWith('http')) {
    return sosDest.mapUrl.trim();
  }
  const oLat = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLat)
    : CRIP_ENTRY_COORDS.lat;
  const oLng = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLng)
    : CRIP_ENTRY_COORDS.lng;
  const dLat = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lat)
    : CRIP_PORT_COORDS.lat;
  const dLng = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lng)
    : CRIP_PORT_COORDS.lng;

  return `https://www.google.com/maps/dir/${oLat},${oLng}/${dLat},${dLng}/?travelmode=driving`;
}

/**
 * Build a live navigation URL from the passenger's current GPS (or an itinerary stop)
 * back into Cam Ranh International Port, strictly routed through the mandatory entry gateway (12.020253, 109.215189).
 */
export function buildReturnToPortViaRouteUrl({ fromLat, fromLng, sosDest = {} } = {}) {
  const eLat = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLat)
    : CRIP_ENTRY_COORDS.lat;
  const eLng = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLng)
    : CRIP_ENTRY_COORDS.lng;
  const dLat = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lat)
    : CRIP_PORT_COORDS.lat;
  const dLng = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lng)
    : CRIP_PORT_COORDS.lng;

  let url = `https://www.google.com/maps/dir/?api=1&destination=${dLat},${dLng}&waypoints=${eLat},${eLng}&travelmode=driving`;
  if (hasCoords(fromLat, fromLng)) {
    url += `&origin=${Number(fromLat)},${Number(fromLng)}`;
  }
  return url;
}

/**
 * Build a 1-tap Google Maps directions URL to an external sightseeing stop
 */
export function buildDirectionsUrl({ lat, lng, address, mapUrl } = {}) {
  if (typeof mapUrl === 'string' && mapUrl.trim().startsWith('http')) {
    return mapUrl.trim();
  }
  const dest = hasCoords(lat, lng)
    ? `${Number(lat)},${Number(lng)}`
    : typeof address === 'object'
    ? address.vi || address.en || `${CRIP_PORT_COORDS.lat},${CRIP_PORT_COORDS.lng}`
    : address || `${CRIP_PORT_COORDS.lat},${CRIP_PORT_COORDS.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
}

/**
 * Build a full multi-stop Google Maps route starting from Cam Ranh International Port (11.882204, 109.226772),
 * passing through the official port access gateway (12.020253, 109.215189), visiting all stops,
 * and returning via the official gateway back to the Port.
 */
export function buildItineraryRouteUrl(stops = [], sosDest = {}) {
  const portLat = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lat)
    : CRIP_PORT_COORDS.lat;
  const portLng = hasCoords(sosDest?.lat, sosDest?.lng)
    ? Number(sosDest.lng)
    : CRIP_PORT_COORDS.lng;
  const entryLat = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLat)
    : CRIP_ENTRY_COORDS.lat;
  const entryLng = hasCoords(sosDest?.entryLat, sosDest?.entryLng)
    ? Number(sosDest.entryLng)
    : CRIP_ENTRY_COORDS.lng;

  const toParam = (s) => {
    if (hasCoords(s.lat, s.lng)) return `${Number(s.lat)},${Number(s.lng)}`;
    if (typeof s.address === 'object') return s.address.vi || s.address.en || '';
    return String(s.address || '').trim();
  };

  const validStopParams = (stops || []).map(toParam).filter(Boolean);
  if (validStopParams.length === 0) {
    return buildInboundToPortUrl(sosDest);
  }

  const originStr = `${portLat},${portLng}`;
  const entryStr = `${entryLat},${entryLng}`;
  // Route: Port -> Gateway -> Stop 1 -> ... -> Stop N -> Gateway -> Port
  const waypoints = [entryStr, ...validStopParams, entryStr];

  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    originStr
  )}&destination=${encodeURIComponent(originStr)}&waypoints=${encodeURIComponent(
    waypoints.join('|')
  )}&travelmode=driving`;
}
