/**
 * Multilingual localization helpers for CRIP Smart Guide (VI / EN / ZH / KR)
 * Handles both structured multilingual objects { vi, en, zh, kr } and legacy single-string fields
 * that may already be persisted in Supabase app_config.
 */

export function pickLocalized(field, lang = 'vi', fallback = '') {
  if (field == null) return fallback;
  if (typeof field === 'string') return field;
  if (typeof field === 'object') {
    const preferred = field[lang];
    if (typeof preferred === 'string' && preferred.trim()) return preferred;
    if (lang !== 'vi' && typeof field.en === 'string' && field.en.trim()) return field.en;
    if (typeof field.vi === 'string' && field.vi.trim()) return field.vi;
    if (typeof field.en === 'string' && field.en.trim()) return field.en;
    for (const val of Object.values(field)) {
      if (typeof val === 'string' && val.trim()) return val;
    }
  }
  return fallback;
}

const PORT_NAME_BY_LANG = {
  vi: 'Cảng Quốc tế Cam Ranh',
  en: 'Cam Ranh International Port',
  zh: '金兰国际港',
  kr: '깜라인 국제항',
};

const BERTH_LABEL_BY_LANG = {
  vi: (num) => `Cầu Bến ${num}`,
  en: (num) => `Berth ${num}`,
  zh: (num) => `${num}号泊位`,
  kr: (num) => `${num}번 선석`,
};

/**
 * Localize ship berth whether stored as { vi, en, zh, kr } or legacy Vietnamese string
 * e.g. "Cầu Bến 01 - Cảng Quốc tế Cam Ranh"
 */
export function localizeBerth(berth, lang = 'vi') {
  if (!berth) return '';
  if (typeof berth === 'object') {
    return pickLocalized(berth, lang, '');
  }
  if (lang === 'vi') return berth;

  let text = String(berth);
  text = text.replace(/Cầu\s*Bến\s*(\d+)/gi, (_, num) => {
    const formatter = BERTH_LABEL_BY_LANG[lang] || BERTH_LABEL_BY_LANG.en;
    return formatter(num);
  });
  text = text.replace(
    /Cảng\s*Quốc\s*tế\s*Cam\s*Ranh/gi,
    PORT_NAME_BY_LANG[lang] || PORT_NAME_BY_LANG.en
  );
  return text;
}

const GREEN_COLOR_BY_LANG = {
  vi: 'Màu Xanh Lá',
  en: 'Green',
  zh: '绿色',
  kr: '초록색',
};

const INTL_TAXI_BY_LANG = {
  vi: 'Taxi Quốc Tế Cam Ranh',
  en: 'Cam Ranh International Taxi',
  zh: '金兰国际出租车',
  kr: '깜라인 국제 택시',
};

const MAI_LINH_BY_LANG = {
  vi: 'Taxi Mai Linh',
  en: 'Mai Linh Taxi',
  zh: '美玲出租车',
  kr: '마이린 택시',
};

/**
 * Localize taxi company names stored as plain Vietnamese strings or multilingual objects
 */
export function localizeTaxiCompany(company, lang = 'vi') {
  if (!company) return '';
  if (typeof company === 'object') {
    return pickLocalized(company, lang, '');
  }
  if (lang === 'vi') return company;

  let text = String(company);
  text = text.replace(/Taxi\s+Quốc\s+Tế\s+Cam\s+Ranh/gi, INTL_TAXI_BY_LANG[lang] || INTL_TAXI_BY_LANG.en);
  text = text.replace(/Taxi\s+Mai\s+Linh/gi, MAI_LINH_BY_LANG[lang] || MAI_LINH_BY_LANG.en);
  text = text.replace(/Màu\s+Xanh\s+Lá/gi, GREEN_COLOR_BY_LANG[lang] || GREEN_COLOR_BY_LANG.en);
  text = text.replace(/Hãng\s+Taxi\s+Mới/gi, lang === 'zh' ? '新出租车公司' : lang === 'kr' ? '신규 택시 회사' : 'New Taxi Company');
  return text;
}

const PER_TRIP_BY_LANG = {
  vi: '/ chuyến',
  en: '/ trip',
  zh: '/ 趟',
  kr: '/ 편도',
};

/**
 * Localize taxi fare strings containing Vietnamese units such as "/ chuyến"
 */
export function localizeTaxiFare(fare, lang = 'vi') {
  if (!fare) return '';
  if (typeof fare === 'object') {
    return pickLocalized(fare, lang, '');
  }
  if (lang === 'vi') return fare;

  return String(fare).replace(/\/\s*chuyến/gi, PER_TRIP_BY_LANG[lang] || PER_TRIP_BY_LANG.en);
}

/**
 * Format duration badge such as "4h", "6h", "8h" in the user's language
 */
export function formatDurationLabel(duration, lang = 'vi') {
  if (!duration) return '';
  const match = String(duration).trim().match(/^(\d+(?:\.\d+)?)\s*h$/i);
  if (!match) return String(duration).toUpperCase();
  const num = match[1];
  switch (lang) {
    case 'vi':
      return `${num} Giờ`;
    case 'zh':
      return `${num} 小时`;
    case 'kr':
      return `${num}시간`;
    default:
      return `${num} Hours`;
  }
}
