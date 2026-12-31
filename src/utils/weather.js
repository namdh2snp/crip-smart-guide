/**
 * Live Weather Utility for Cam Ranh International Port (CRIP)
 * Automatically fetches real-time temperature & weather conditions at CRIP
 * coordinates (11.882204°N, 109.226772°E) with zero API key required.
 *
 * Primary source : Open-Meteo (free, CORS-open, WMO weather codes)
 * Backup source  : wttr.in JSON API
 * Caching        : 15-minute LocalStorage cache with seamless offline fallback
 */

const WEATHER_CACHE_KEY = 'CRIP_LIVE_WEATHER_V1';
const WEATHER_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const CRIP_COORDS = {
  lat: 11.882204,
  lon: 109.226772,
  label: '11.8822°N, 109.2268°E',
};

/**
 * Map WMO Weather Interpretation Codes to 4-language labels + icon type
 */
export function mapWmoWeatherCode(code, isDay = 1) {
  const c = Number(code);
  const daytime = Number(isDay) !== 0;

  if (c === 0) {
    return {
      icon: daytime ? 'sun' : 'moon',
      condition: daytime
        ? { vi: 'Nắng đẹp, quang đãng', en: 'Clear & Sunny', zh: '晴朗明媚', kr: '맑고 화창함' }
        : { vi: 'Đêm quang đãng', en: 'Clear Night', zh: '晴夜', kr: '맑은 밤' },
    };
  }
  if (c === 1 || c === 2) {
    return {
      icon: daytime ? 'partly-cloudy' : 'moon',
      condition: daytime
        ? { vi: 'Nắng nhẹ, ít mây', en: 'Partly Cloudy', zh: '少云微晴', kr: '구름 조금' }
        : { vi: 'Ít mây', en: 'Partly Cloudy', zh: '局部多云', kr: '구름 조금' },
    };
  }
  if (c === 3) {
    return {
      icon: 'cloud',
      condition: { vi: 'Nhiều mây', en: 'Overcast', zh: '阴天多云', kr: '흐림' },
    };
  }
  if (c === 45 || c === 48) {
    return {
      icon: 'fog',
      condition: { vi: 'Có sương mù', en: 'Foggy', zh: '有雾', kr: '안개' },
    };
  }
  if (c >= 51 && c <= 57) {
    return {
      icon: 'rain',
      condition: { vi: 'Mưa phùn nhẹ', en: 'Light Drizzle', zh: '毛毛细雨', kr: '이슬비' },
    };
  }
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) {
    const heavy = c === 65 || c === 82;
    return {
      icon: 'rain',
      condition: heavy
        ? { vi: 'Mưa vừa đến mưa to', en: 'Heavy Rain', zh: '中到大雨', kr: '강한 비' }
        : { vi: 'Có mưa rào', en: 'Rain Showers', zh: '阵雨', kr: '소나기' },
    };
  }
  if (c >= 95 && c <= 99) {
    return {
      icon: 'storm',
      condition: { vi: 'Có mưa dông', en: 'Thunderstorm', zh: '雷阵雨', kr: '뇌우' },
    };
  }

  return {
    icon: daytime ? 'partly-cloudy' : 'cloud',
    condition: { vi: 'Thời tiết ôn hòa', en: 'Fair Weather', zh: '天气温和', kr: '온화한 날씨' },
  };
}

/**
 * Fallback mapping for wttr.in weatherCode strings
 */
function mapWttrCode(rawCode, isDay = 1) {
  const n = Number(rawCode);
  if (n === 113) return mapWmoWeatherCode(0, isDay);
  if (n === 116) return mapWmoWeatherCode(2, isDay);
  if (n === 119 || n === 122) return mapWmoWeatherCode(3, isDay);
  if (n === 143 || n === 248 || n === 260) return mapWmoWeatherCode(45, isDay);
  if ([200, 386, 389, 392, 395].includes(n)) return mapWmoWeatherCode(95, isDay);
  if (n >= 176) return mapWmoWeatherCode(61, isDay);
  return mapWmoWeatherCode(1, isDay);
}

export function getCachedLiveWeather({ allowStale = false } = {}) {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.temp) return null;
    const age = Date.now() - (Number(parsed.fetchedAt) || 0);
    if (!allowStale && age > WEATHER_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveWeatherCache(payload) {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchFromOpenMeteo() {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${CRIP_COORDS.lat}&longitude=${CRIP_COORDS.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day` +
    `&timezone=Asia%2FHo_Chi_Minh`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = await resp.json();
    const cur = data?.current;
    if (!cur || typeof cur.temperature_2m !== 'number') return null;

    const mapped = mapWmoWeatherCode(cur.weather_code, cur.is_day);
    return {
      temp: `${Math.round(cur.temperature_2m)}°C`,
      tempC: Math.round(cur.temperature_2m),
      feelsLike:
        typeof cur.apparent_temperature === 'number'
          ? `${Math.round(cur.apparent_temperature)}°C`
          : null,
      humidity:
        typeof cur.relative_humidity_2m === 'number'
          ? Math.round(cur.relative_humidity_2m)
          : null,
      windKmh:
        typeof cur.wind_speed_10m === 'number' ? Math.round(cur.wind_speed_10m) : null,
      weatherCode: cur.weather_code,
      isDay: cur.is_day,
      icon: mapped.icon,
      condition: mapped.condition,
      source: 'Open-Meteo',
      live: true,
      fetchedAt: Date.now(),
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function fetchFromWttr() {
  const url = `https://wttr.in/${CRIP_COORDS.lat},${CRIP_COORDS.lon}?format=j1`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const data = await resp.json();
    const cur = data?.current_condition?.[0];
    if (!cur || cur.temp_C == null) return null;

    const vnHour = Number(
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Ho_Chi_Minh',
        hour: '2-digit',
        hour12: false,
      }).format(new Date())
    );
    const isDay = vnHour >= 6 && vnHour < 18 ? 1 : 0;
    const mapped = mapWttrCode(cur.weatherCode, isDay);

    return {
      temp: `${Math.round(Number(cur.temp_C))}°C`,
      tempC: Math.round(Number(cur.temp_C)),
      feelsLike: cur.FeelsLikeC != null ? `${Math.round(Number(cur.FeelsLikeC))}°C` : null,
      humidity: cur.humidity != null ? Math.round(Number(cur.humidity)) : null,
      windKmh: cur.windspeedKmph != null ? Math.round(Number(cur.windspeedKmph)) : null,
      weatherCode: Number(cur.weatherCode) || 0,
      isDay,
      icon: mapped.icon,
      condition: mapped.condition,
      source: 'wttr.in',
      live: true,
      fetchedAt: Date.now(),
    };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

let inFlightPromise = null;

/**
 * Fetch live weather for Cam Ranh International Port (uses 15-min cache unless force=true)
 */
export async function fetchLivePortWeather({ force = false } = {}) {
  if (!force) {
    const fresh = getCachedLiveWeather({ allowStale: false });
    if (fresh) return fresh;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return getCachedLiveWeather({ allowStale: true });
  }

  if (!force && inFlightPromise) return inFlightPromise;

  const task = (async () => {
    const primary = await fetchFromOpenMeteo();
    if (primary) {
      saveWeatherCache(primary);
      return primary;
    }

    const backup = await fetchFromWttr();
    if (backup) {
      saveWeatherCache(backup);
      return backup;
    }

    return getCachedLiveWeather({ allowStale: true });
  })();

  if (!force) {
    inFlightPromise = task;
    task.finally(() => {
      inFlightPromise = null;
    });
  }

  return task;
}
