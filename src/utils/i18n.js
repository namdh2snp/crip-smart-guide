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

/**
 * Strip Vietnamese diacritics to clean ASCII Latin when romanizing unknown Vietnamese place names
 */
export function romanizeVietnamese(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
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
  text = text.replace(/(?:Cầu\s*Bến|Cầu\s*tàu|Bến\s*số|Bến)\s*(\d+)/gi, (_, num) => {
    const formatter = BERTH_LABEL_BY_LANG[lang] || BERTH_LABEL_BY_LANG.en;
    return formatter(num);
  });
  text = text.replace(
    /Cảng\s*Quốc\s*tế\s*Cam\s*Ranh/gi,
    PORT_NAME_BY_LANG[lang] || PORT_NAME_BY_LANG.en
  );
  text = text.replace(
    /Cảng\s*Cam\s*Ranh/gi,
    PORT_NAME_BY_LANG[lang] || PORT_NAME_BY_LANG.en
  );
  text = text.replace(
    /Nhà\s*ga\s*hành\s*khách/gi,
    lang === 'zh' ? '旅客航站楼' : lang === 'kr' ? '여객 터미널' : 'Passenger Terminal'
  );
  text = text.replace(
    /Khu\s*neo\s*đậu/gi,
    lang === 'zh' ? '锚地' : lang === 'kr' ? '묘박지' : 'Anchorage'
  );
  text = text.replace(
    /Tàu\s*trung\s*chuyển/gi,
    lang === 'zh' ? '接驳艇' : lang === 'kr' ? '텐더 보트' : 'Tender Boat'
  );
  return lang === 'en' ? romanizeVietnamese(text) : text;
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
  text = text.replace(
    /Hãng\s+Taxi\s+Mới/gi,
    lang === 'zh' ? '新出租车公司' : lang === 'kr' ? '신규 택시 회사' : 'New Taxi Company'
  );
  return romanizeVietnamese(text);
}

const PER_TRIP_BY_LANG = {
  vi: '/ chuyến',
  en: '/ trip',
  zh: '/ 趟',
  kr: '/ 편도',
};

/**
 * Localize taxi fare strings containing Vietnamese units such as "/ chuyến", "/ lượt", "/ chiều"
 */
export function localizeTaxiFare(fare, lang = 'vi') {
  if (!fare) return '';
  if (typeof fare === 'object') {
    return pickLocalized(fare, lang, '');
  }
  if (lang === 'vi') return fare;

  let text = String(fare).replace(
    /\/\s*(?:chuyến|lượt|chiều)/gi,
    PER_TRIP_BY_LANG[lang] || PER_TRIP_BY_LANG.en
  );
  text = text.replace(
    /trọn\s*gói/gi,
    lang === 'zh' ? '一口价' : lang === 'kr' ? '정액' : 'Flat rate'
  );
  return romanizeVietnamese(text);
}

const KNOWN_ADDRESSES = [
  {
    match: /Bình\s*Lập.*Cam\s*Lập|Bán\s*đảo\s*Cam\s*Ranh|Cảng\s*Quốc\s*tế\s*Cam\s*Ranh/i,
    i18n: {
      vi: 'Cảng Quốc tế Cam Ranh, Bán đảo Cam Ranh, TP. Cam Ranh, Tỉnh Khánh Hòa',
      en: 'Cam Ranh International Port, Cam Ranh Peninsula, Cam Ranh City, Khanh Hoa Province',
      zh: '越南庆和省金兰市金兰半岛金兰国际港',
      kr: '베트남 카인호아성 깜라인시 깜라인 반도 깜라인 국제항',
    },
  },
  {
    match: /Nguyễn\s*Tất\s*Thành.*Bãi\s*Dài/i,
    i18n: {
      vi: 'Đại lộ Nguyễn Tất Thành, Bãi Dài, Xã Cam Hải Đông, Huyện Cam Lâm, Khánh Hòa',
      en: 'Nguyen Tat Thanh Blvd, Bai Dai Beach, Cam Hai Dong, Cam Lam, Khanh Hoa',
      zh: '越南庆和省甘林县甘海东社白戴海滩阮必成大道',
      kr: '베트남 카인호아성 깜럼현 깜하이동 바이 다이 해변 응우옌떳타인 대로',
    },
  },
  {
    match: /388.*3\s*Tháng\s*4|Cam\s*Linh.*Cam\s*Ranh/i,
    i18n: {
      vi: '388 Đường 3 Tháng 4, Phường Cam Linh, TP. Cam Ranh, Khánh Hòa',
      en: '388 3 Thang 4 Street, Cam Linh Ward, Cam Ranh City, Khanh Hoa',
      zh: '越南庆和省金兰市甘灵坊4月3日路388号',
      kr: '베트남 카인호아성 깜라인시 깜린동 3월4일로 388번지',
    },
  },
  {
    match: /61.*Hai\s*Tháng\s*Tư|Vĩnh\s*Phước.*Nha\s*Trang/i,
    i18n: {
      vi: '61 Đường Hai Tháng Tư, Phường Vĩnh Phước, TP. Nha Trang, Khánh Hòa',
      en: '61 Hai Thang Tu Street, Vinh Phuoc Ward, Nha Trang City, Khanh Hoa',
      zh: '越南庆和省芽庄市永福坊4月2日路61号',
      kr: '베트남 카인호아성 냐짱시 빈프억동 하이탕뜨로 61번지',
    },
  },
  {
    match: /Bến\s*Chợ.*Vạn\s*Thạnh/i,
    i18n: {
      vi: 'Bến Chợ, Phường Vạn Thạnh, TP. Nha Trang, Khánh Hòa',
      en: 'Ben Cho, Van Thanh Ward, Nha Trang City, Khanh Hoa',
      zh: '越南庆和省芽庄市万盛坊集市码头（达姆市场）',
      kr: '베트남 카인호아성 냐짱시 반타인동 벤쩌 (담 시장)',
    },
  },
  {
    match: /Xuân\s*Ngọc.*Vĩnh\s*Ngọc/i,
    i18n: {
      vi: 'Tổ 19, Thôn Xuân Ngọc, Xã Vĩnh Ngọc, TP. Nha Trang, Khánh Hòa',
      en: 'Group 19, Xuan Ngoc Village, Vinh Ngoc Commune, Nha Trang City, Khanh Hoa',
      zh: '越南庆和省芽庄市永玉社春玉村19组（I-Resort）',
      kr: '베트남 카인호아성 냐짱시 빈응옥면 쑤언응옥 마을 19구역 (I-Resort)',
    },
  },
  {
    match: /22.*23\s*Tháng\s*10|Phương\s*Sơn.*Nha\s*Trang/i,
    i18n: {
      vi: '22 Đường 23 Tháng 10, Phường Phương Sơn, TP. Nha Trang, Khánh Hòa',
      en: '22 23 Thang 10 Street, Phuong Son Ward, Nha Trang City, Khanh Hoa',
      zh: '越南庆和省芽庄市芳山坊10月23日路22号',
      kr: '베트남 카인호아성 냐짱시 프엉선동 23월10일로 22번지',
    },
  },
];

/**
 * Localize an address whether stored as { vi, en, zh, kr } or legacy Vietnamese string
 */
export function localizeAddress(address, lang = 'vi') {
  if (!address) return '';
  if (typeof address === 'object') {
    return pickLocalized(address, lang, '');
  }
  if (lang === 'vi') return address;

  const raw = String(address).trim();
  for (const entry of KNOWN_ADDRESSES) {
    if (entry.match.test(raw)) {
      return entry.i18n[lang] || entry.i18n.en;
    }
  }

  // Generic clean fallback without Vietnamese diacritics for custom Admin addresses
  let text = raw
    .replace(/Đại\s*lộ\s+/gi, lang === 'zh' ? '大道 ' : lang === 'kr' ? '대로 ' : 'Blvd ')
    .replace(/Đường\s+/gi, '')
    .replace(/Phường\s+/gi, lang === 'zh' ? '' : lang === 'kr' ? '' : 'Ward ')
    .replace(/Xã\s+/gi, '')
    .replace(/Thôn\s+/gi, '')
    .replace(/Huyện\s+/gi, '')
    .replace(/TP\.\s*/gi, '')
    .replace(/Tỉnh\s+/gi, '');

  return romanizeVietnamese(text);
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
