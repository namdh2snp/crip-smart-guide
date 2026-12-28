/**
 * Multi-ship & Overnight Berthing utilities for CRIP Smart Guide
 * Supports multiple cruise ships docked simultaneously and multi-day / overnight stays.
 */

export const SELECTED_SHIP_STORAGE_KEY = 'CRIP_SELECTED_SHIP_ID';

export const DEFAULT_OVERNIGHT_NOTE = {
  vi: 'Tàu cập cảng qua đêm — cầu thang lên xuống mở 24/24. Hành khách vui lòng mang theo thẻ tàu & hộ chiếu khi ra vào cảng.',
  en: 'Overnight port stay — 24/7 gangway access is available. Please carry your cruise card & passport when going ashore.',
  zh: '游轮过夜停靠 — 舷梯24小时开放。上下岸请随身携带房卡与护照。',
  kr: '1박 이상 정박 — 승선 통로(갱웨이)가 24시간 개방됩니다. 외출 시 선박 카드와 여권을 꼭 지참해 주세요.',
};

/**
 * Format a Date object as local YYYY-MM-DD (never shifts timezone like toISOString)
 */
export function toLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Add calendar days to a YYYY-MM-DD date string (or today if invalid)
 */
export function addDaysToDateString(dateStr, days = 1) {
  const parsed = parseLocalDate(dateStr) || new Date();
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + days);
  return toLocalDateString(next);
}

/**
 * Parse YYYY-MM-DD into a local Date at 00:00:00
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Calculate number of overnight nights between arrivalDate and departureDate/allAboardDate
 */
export function getStayNights(ship) {
  if (!ship) return 0;
  const arr = parseLocalDate(ship.arrivalDate);
  const dep = parseLocalDate(ship.departureDate) || parseLocalDate(ship.allAboardDate);
  if (arr && dep) {
    const diffDays = Math.round((dep.getTime() - arr.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 0) return diffDays;
  }
  return ship.isOvernight ? Math.max(1, Number(ship.overnightNights) || 1) : 0;
}

/**
 * Determine whether a ship is an overnight / multi-day stay
 */
export function isShipOvernight(ship) {
  if (!ship) return false;
  if (ship.isOvernight === true) return true;
  const arr = parseLocalDate(ship.arrivalDate);
  const dep = parseLocalDate(ship.departureDate) || parseLocalDate(ship.allAboardDate);
  if (arr && dep && dep.getTime() > arr.getTime()) return true;
  return false;
}

/**
 * Format YYYY-MM-DD into concise localized short date (e.g., "29/12", "Dec 29", "12月29日", "12월 29일")
 */
export function formatShortDate(dateStr, lang = 'vi') {
  const date = parseLocalDate(dateStr);
  if (!date) return '';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');

  if (lang === 'zh') return `${month}月${day}日`;
  if (lang === 'kr') return `${month}월 ${day}일`;
  if (lang === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${day}`;
  }
  return `${dd}/${mm}`;
}

/**
 * Normalize a single ship entry to ensure consistent schema
 */
export function normalizeShip(rawShip, idx = 0) {
  const s = rawShip && typeof rawShip === 'object' ? rawShip : {};
  const overnight = isShipOvernight(s);
  return {
    id: s.id || `ship-${idx + 1}`,
    name: s.name || `Cruise Ship ${idx + 1}`,
    berth: s.berth || `Cầu Bến 0${idx + 1} - Cảng Quốc tế Cam Ranh`,
    arrivalDate: s.arrivalDate || '',
    arrivalTime: s.arrivalTime || '07:00',
    allAboardDate: s.allAboardDate || '',
    allAboardTime: s.allAboardTime || '17:30',
    departureDate: s.departureDate || '',
    departureTime: s.departureTime || '18:00',
    isOvernight: overnight,
    overnightNote:
      s.overnightNote && typeof s.overnightNote === 'object'
        ? { ...DEFAULT_OVERNIGHT_NOTE, ...s.overnightNote }
        : { ...DEFAULT_OVERNIGHT_NOTE },
    weather: s.weather || undefined,
  };
}

/**
 * Extract the normalized array of active ships from config (backward-compatible with legacy single config.ship)
 */
export function getActiveShips(config) {
  if (Array.isArray(config?.ships) && config.ships.length > 0) {
    return config.ships.map((s, idx) => normalizeShip(s, idx));
  }
  if (config?.ship && typeof config.ship === 'object') {
    return [normalizeShip({ ...config.ship, id: config.ship.id || 'ship-1' }, 0)];
  }
  return [normalizeShip({}, 0)];
}

/**
 * Get the passenger's currently selected ship (persisted in localStorage)
 */
export function getSelectedShip(config) {
  const ships = getActiveShips(config);
  try {
    const savedId = localStorage.getItem(SELECTED_SHIP_STORAGE_KEY);
    if (savedId) {
      const found = ships.find((s) => s.id === savedId);
      if (found) return found;
    }
  } catch {
    // Ignore storage access errors
  }
  return ships[0];
}

/**
 * Compute exact countdown to All Aboard cutoff time (properly supporting overnight / multi-day stays)
 */
export function computeAllAboardCountdown(ship, now = new Date()) {
  if (!ship?.allAboardTime || !String(ship.allAboardTime).includes(':')) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0, expired: false, targetDate: null };
  }

  const [allHours, allMins] = String(ship.allAboardTime).split(':').map(Number);
  if (Number.isNaN(allHours) || Number.isNaN(allMins)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0, expired: false, targetDate: null };
  }

  const overnight = isShipOvernight(ship);
  let targetBase = null;

  if (overnight) {
    targetBase =
      parseLocalDate(ship.allAboardDate) ||
      parseLocalDate(ship.departureDate) ||
      (parseLocalDate(ship.arrivalDate)
        ? parseLocalDate(addDaysToDateString(ship.arrivalDate, Math.max(1, getStayNights(ship))))
        : parseLocalDate(addDaysToDateString(toLocalDateString(now), 1)));
  } else if (ship.allAboardDate) {
    targetBase = parseLocalDate(ship.allAboardDate);
  }

  const target = targetBase
    ? new Date(targetBase.getFullYear(), targetBase.getMonth(), targetBase.getDate(), allHours, allMins, 0, 0)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), allHours, allMins, 0, 0);

  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0, expired: true, targetDate: target };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const totalHours = Math.floor(totalSeconds / 3600);

  return { days, hours, minutes, seconds, totalHours, expired: false, targetDate: target };
}

/**
 * Format compact schedule range string for a ship (handles same-day and overnight stays)
 */
export function formatShipScheduleRange(ship, lang = 'vi') {
  if (!ship) return '';
  const overnight = isShipOvernight(ship);
  const arrTime = ship.arrivalTime || '';
  const depTime = ship.departureTime || '';
  if (!overnight) {
    if (arrTime && depTime) return `${arrTime} – ${depTime}`;
    return arrTime || depTime || '';
  }

  const arrDateLabel = formatShortDate(ship.arrivalDate, lang);
  const depDateLabel = formatShortDate(ship.departureDate || ship.allAboardDate, lang);
  const left = [arrDateLabel, arrTime].filter(Boolean).join(' ');
  const right = [depDateLabel, depTime].filter(Boolean).join(' ');
  if (left && right) return `${left} → ${right}`;
  return left || right || '';
}
