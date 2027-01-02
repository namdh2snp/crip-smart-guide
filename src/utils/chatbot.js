import {
  pickLocalized,
  localizeAddress,
  localizeTaxiCompany,
  localizeTaxiFare,
} from './i18n';
import { formatRateValue } from './currency';
import {
  getActiveShips,
  isShipOvernight,
  formatShortDate,
  getStayNights,
} from './ships';
import { getCachedLiveWeather, fetchLivePortWeather } from './weather';

/**
 * Normalize text for resilient multilingual keyword matching (strips Vietnamese/Latin diacritics,
 * lowercases, preserves Chinese/Korean characters).
 */
export function normalizeQuery(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'la', 'gi', 'o', 'dau', 'nao', 'the', 'cho', 'toi', 'hoi', 've', 'cua', 'co', 'khong', 'bao', 'nhieu', 'hay', 'va', 'cac', 'nhung', 'tai', 'duoc', 'muon', 'can', 'biet', 'xin', 'vui', 'long', 'voi', 'mot', 'nay', 'do', 'di', 'den', 'so', 'cang',
  'what', 'where', 'when', 'how', 'is', 'are', 'the', 'a', 'an', 'to', 'in', 'at', 'of', 'for', 'on', 'with', 'about', 'can', 'i', 'me', 'my', 'please', 'tell', 'need', 'want', 'do', 'does', 'there', 'any', 'port',
]);

function extractSearchTokens(normalizedText) {
  return String(normalizedText || '')
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function collectAllLangStrings(field) {
  if (!field) return [];
  if (typeof field === 'string') return [field];
  if (typeof field === 'object') {
    return Object.values(field).filter((v) => typeof v === 'string' && v.trim());
  }
  return [];
}

function scoreFieldOverlap(normalizedQuery, queryTokens, fields = [], weight = 1) {
  let score = 0;
  for (const raw of fields) {
    const norm = normalizeQuery(raw);
    if (!norm || norm.length < 2) continue;

    // Exact phrase match inside user query (strongest signal, e.g. "bai dai", "chua tu van", "mai linh")
    if (norm.length >= 3 && normalizedQuery.includes(norm)) {
      score += 14 * weight;
      continue;
    }
    if (normalizedQuery.length >= 4 && norm.includes(normalizedQuery)) {
      score += 10 * weight;
      continue;
    }

    if (queryTokens.length === 0) continue;
    const normWordSet = new Set(norm.split(' '));
    let hits = 0;
    for (const tok of queryTokens) {
      if (tok.length < 2) continue;
      const isCjkOrHangul = /[\u4E00-\u9FFF\uAC00-\uD7AF]/.test(tok);
      const matched = isCjkOrHangul
        ? norm.includes(tok)
        : normWordSet.has(tok) || (tok.length >= 5 && norm.includes(tok));
      if (matched) {
        hits += 1;
      }
    }
    if (hits > 0) {
      const ratio = hits / queryTokens.length;
      score += hits * 2.5 * weight + (ratio >= 0.5 ? 4 * weight : 0);
    }
  }
  return score;
}

/**
 * Score how well a user query matches an Admin-trained knowledge base entry
 */
function scoreKnowledgeItem(normalizedQuery, item) {
  if (!item || item.enabled === false) return 0;

  let score = 0;

  // 1. Keyword phrases (comma / semicolon / newline separated)
  const rawKeywords = typeof item.keywords === 'string' ? item.keywords : '';
  const keywordList = rawKeywords
    .split(/[,;\n]+/)
    .map((k) => normalizeQuery(k))
    .filter((k) => k.length >= 2);

  for (const kw of keywordList) {
    if (normalizedQuery.includes(kw)) {
      score += kw.includes(' ') ? 8 : 5;
    } else if (kw.length >= 4 && normalizedQuery.split(' ').some((w) => w === kw)) {
      score += 4;
    }
  }

  // 2. Match against question titles across all 4 languages
  const questionVariants = collectAllLangStrings(item.question);

  for (const qText of questionVariants) {
    const normQ = normalizeQuery(qText);
    if (!normQ) continue;
    if (normalizedQuery === normQ || (normQ.includes(normalizedQuery) && normalizedQuery.length >= 5)) {
      score += 12;
    }
    const qTokens = extractSearchTokens(normQ);
    let tokenHits = 0;
    for (const tok of qTokens) {
      if (normalizedQuery.includes(tok)) tokenHits += 1;
    }
    if (qTokens.length > 0) {
      const ratio = tokenHits / qTokens.length;
      if (ratio >= 0.45) score += Math.round(ratio * 8);
    }
  }

  return score;
}

/**
 * Detect whether the user is asking for urgent help or to contact live port staff
 */
export function isStaffContactQuery(normalizedQuery) {
  const terms = [
    'nhan vien', 'truc ban', 'lien he', 'chat truc tiep', 'chat voi', 'ho tro truc tiep', 'gap nguoi', 'tong dai',
    'sos', 'khan cap', 'cap cuu', 'canh sat', 'an ninh', 'hotline', 'lac duong', 'mat do', 'that lac', 'khieu nai', 'taxi du', 'chat chem', 'bi om', 'tai nan',
    'staff', 'human', 'agent', 'officer', 'live chat', 'contact port', 'talk to', 'speak to', 'representative',
    'emergency', 'police', 'ambulance', 'security', 'urgent', 'lost', 'scam', 'help me',
    '工作人员', '人工', '客服', '联系港口', '在线聊天', '紧急', '求救', '报警', '急救', '迷路', '丢失',
    '직원', '상담원', '실시간 채팅', '항구 연락', '긴급', '경찰', '구급', '보안', '분실', '도움',
  ];
  return terms.some((t) => normalizedQuery.includes(normalizeQuery(t)));
}

/**
 * Format a single Itinerary Stop with full CRIP website details (time, distance, address, summary, safe return)
 */
function formatStopDetail(stop, itinerary, lang) {
  const name = pickLocalized(stop.name, lang);
  const addr = localizeAddress(stop.address, lang);
  const summary = pickLocalized(stop.summary, lang) || pickLocalized(stop.desc, lang);
  const safeReturn = pickLocalized(itinerary?.safeReturnNotice, lang);
  const itinTitle = pickLocalized(itinerary?.title, lang);

  const labels = {
    vi: {
      inItinerary: 'Thuộc lịch trình',
      time: 'Thời gian tham quan gợi ý',
      dist: 'Khoảng cách từ Cảng',
      addr: 'Địa chỉ',
      returnNotice: 'Lưu ý quay về cảng',
      tip: '💡 Mở Tab **Lịch trình** phía trên để xem ảnh thực tế và mở bản đồ dẫn đường.',
    },
    en: {
      inItinerary: 'Part of itinerary',
      time: 'Suggested visit time',
      dist: 'Distance from port',
      addr: 'Address',
      returnNotice: 'Safe return notice',
      tip: '💡 Open the **Itineraries** tab above for photos and Google Maps directions.',
    },
    zh: {
      inItinerary: '所属行程',
      time: '建议游览时长',
      dist: '距港口距离',
      addr: '地址',
      returnNotice: '安全返港提示',
      tip: '💡 点击上方 **推荐行程** 标签可查看实拍照片并开启地图导航。',
    },
    kr: {
      inItinerary: '포함 일정',
      time: '권장 체류 시간',
      dist: '항구에서의 거리',
      addr: '주소',
      returnNotice: '안전 복귀 안내',
      tip: '💡 상단 **추천 일정** 탭에서 실제 사진과 길찾기 지도를 확인할 수 있습니다.',
    },
  };
  const L = labels[lang] || labels.en;

  const lines = [`📍 **${name}**`];
  if (itinTitle) lines.push(`• ${L.inItinerary}: ${itinTitle}`);
  const metaParts = [];
  if (stop.time) metaParts.push(`${L.time}: **${stop.time}**`);
  if (stop.distanceFromPort) metaParts.push(`${L.dist}: **${stop.distanceFromPort}**`);
  if (metaParts.length) lines.push(`• ${metaParts.join(' | ')}`);
  if (addr) lines.push(`• ${L.addr}: ${addr}`);
  if (summary) lines.push(`\n${summary}`);
  if (safeReturn) lines.push(`\n⏰ ${L.returnNotice}: **${safeReturn}**`);
  lines.push(L.tip);

  return lines.join('\n');
}

/**
 * Search specific destinations / stops inside config.itineraries
 */
function findMatchingItineraryStop(normalizedQuery, queryTokens, itineraries = []) {
  let best = null;
  let bestScore = 0;

  for (const it of itineraries) {
    for (const stop of it.stops || []) {
      const nameScore = scoreFieldOverlap(
        normalizedQuery,
        queryTokens,
        collectAllLangStrings(stop.name),
        2.2
      );
      const detailScore = scoreFieldOverlap(
        normalizedQuery,
        queryTokens,
        [
          ...collectAllLangStrings(stop.address),
          ...collectAllLangStrings(stop.desc),
          ...collectAllLangStrings(stop.summary),
        ],
        0.65
      );
      const total = nameScore + detailScore;
      if (total > bestScore) {
        bestScore = total;
        best = { stop, itinerary: it, score: total, nameScore };
      }
    }
  }

  return best && (best.nameScore >= 8 || best.score >= 22) ? best : null;
}

/**
 * Search specific Terminal Facilities (mapPois)
 */
function findMatchingPois(normalizedQuery, queryTokens, mapPois = []) {
  const scored = mapPois
    .map((poi) => {
      const nameScore = scoreFieldOverlap(
        normalizedQuery,
        queryTokens,
        [...collectAllLangStrings(poi.name), poi.category || ''],
        2.0
      );
      const descScore = scoreFieldOverlap(
        normalizedQuery,
        queryTokens,
        collectAllLangStrings(poi.description),
        0.8
      );
      return { poi, score: nameScore + descScore, nameScore };
    })
    .filter((x) => x.score >= 8)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3);
}

/**
 * Search specific Vietnamese Phrase Cards (phraseCards)
 */
function findMatchingPhrases(normalizedQuery, queryTokens, phraseCards = []) {
  return phraseCards
    .map((card) => {
      const score = scoreFieldOverlap(
        normalizedQuery,
        queryTokens,
        [
          card.vietnamese,
          card.phonetic,
          card.category,
          ...collectAllLangStrings(card.meaning),
        ],
        1.5
      );
      return { card, score };
    })
    .filter((x) => x.score >= 8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

/**
 * Parse live currency conversion queries such as "100 usd", "500 cny", "50000 krw"
 */
function tryLiveCurrencyCalculation(rawMessage, rates, lang) {
  const match = String(rawMessage || '').match(
    /(\d[\d.,]*)\s*(usd|us\$|\$|dollar|do la|cny|rmb|yuan|te|nhan dan te|krw|won|vnd|dong|đ)/i
  );
  if (!match) return null;

  const numStr = match[1].replace(/,/g, '');
  const amount = Number(numStr);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const unitRaw = match[2].toLowerCase();
  let code = null;
  if (/usd|\$|dollar|do la/.test(unitRaw)) code = 'USD';
  else if (/cny|rmb|yuan|te/.test(unitRaw)) code = 'CNY';
  else if (/krw|won/.test(unitRaw)) code = 'KRW';
  else if (/vnd|dong|đ/.test(unitRaw)) code = 'VND';
  if (!code) return null;

  if (code === 'VND') {
    const usd = rates.USD ? (amount / Number(rates.USD)).toFixed(2) : '—';
    const cny = rates.CNY ? (amount / Number(rates.CNY)).toFixed(2) : '—';
    const krw = rates.KRW ? Math.round(amount / Number(rates.KRW)).toLocaleString() : '—';
    const vndFmt = amount.toLocaleString();
    const replies = {
      vi: `💱 **${vndFmt} VND** quy đổi theo tỷ giá tham khảo trên ứng dụng:\n• ≈ **${usd} USD**\n• ≈ **${cny} CNY**\n• ≈ **${krw} KRW**`,
      en: `💱 **${vndFmt} VND** using CRIP app reference rates:\n• ≈ **${usd} USD**\n• ≈ **${cny} CNY**\n• ≈ **${krw} KRW**`,
      zh: `💱 按应用参考汇率，**${vndFmt} VND** 约合：\n• **${usd} USD**\n• **${cny} CNY**\n• **${krw} KRW**`,
      kr: `💱 앱 참고 환율 기준 **${vndFmt} VND** 환산:\n• ≈ **${usd} USD**\n• ≈ **${cny} CNY**\n• ≈ **${krw} KRW**`,
    };
    return replies[lang] || replies.en;
  }

  const rate = Number(rates[code]);
  if (!rate) return null;
  const vndTotal = Math.round(amount * rate).toLocaleString();
  const replies = {
    vi: `💱 **${amount.toLocaleString()} ${code}** ≈ **${vndTotal} VND** (tỷ giá trên ứng dụng: 1 ${code} ≈ ${formatRateValue(rate, lang)}).\n💡 Bạn có thể quy đổi nhanh hơn ở Tab **Đổi tiền**.`,
    en: `💱 **${amount.toLocaleString()} ${code}** ≈ **${vndTotal} VND** (app rate: 1 ${code} ≈ ${formatRateValue(rate, lang)}).\n💡 Use the **Currency** tab above for quick conversions.`,
    zh: `💱 **${amount.toLocaleString()} ${code}** ≈ **${vndTotal} VND**（参考汇率：1 ${code} ≈ ${formatRateValue(rate, lang)}）。\n💡 点击上方 **汇率换算** 标签可快速计算。`,
    kr: `💱 **${amount.toLocaleString()} ${code}** ≈ **${vndTotal} VND** (참고 환율: 1 ${code} ≈ ${formatRateValue(rate, lang)}).\n💡 상단 **환율 계산** 탭에서 빠르게 계산할 수 있습니다.`,
  };
  return replies[lang] || replies.en;
}

/**
 * Build live CMS-driven answers using 100% of ALL content currently configured on the CRIP website
 */
function matchLiveCmsIntent(rawMessage, normalizedQuery, config, lang) {
  const paddedQuery = ` ${normalizedQuery} `;
  const hasAny = (terms) =>
    terms.some((term) => {
      const norm = normalizeQuery(term);
      if (!norm) return false;
      if (/[\u4E00-\u9FFF\uAC00-\uD7AF]/.test(norm)) {
        return normalizedQuery.includes(norm);
      }
      return paddedQuery.includes(` ${norm} `);
    });
  const queryTokens = extractSearchTokens(normalizedQuery);

  const ship = config.ship || {};
  const activeShips = getActiveShips(config);
  const wifi = config.wifi || {};
  const shuttle = config.logistics?.shuttleBus || {};
  const tourBus = config.logistics?.tourBusArea || {};
  const taxiFares = Array.isArray(config.taxiFares) ? config.taxiFares : [];
  const mapPois = Array.isArray(config.mapPois) ? config.mapPois : [];
  const itineraries = Array.isArray(config.itineraries) ? config.itineraries : [];
  const phraseCards = Array.isArray(config.phraseCards) ? config.phraseCards : [];
  const contacts = Array.isArray(config.emergencyContacts) ? config.emergencyContacts : [];
  const rates = config.currencyRates || {};
  const returnCard = config.returnPortCard || {};
  const sosDest = config.sosDestination || {};
  const sosChat = config.sosChat || {};
  const liveW = getCachedLiveWeather({ allowStale: true });

  // 0. Direct request to contact/chat with Port Staff (immediate handoff)
  if (
    hasAny([
      'nhan vien cang', 'gap nhan vien', 'chat voi nhan vien', 'lien he truc tiep', 'truc ban cang', 'chat online', 'chat truc tiep',
      'talk to staff', 'port staff', 'live chat', 'human agent', 'contact staff', 'speak with staff', 'real person',
      '联系工作人员', '人工客服', '在线客服', '联系港口人员',
      '직원 연결', '항구 직원', '실시간 채팅', '상담원 연결',
    ])
  ) {
    const officer = pickLocalized(sosChat.dutyOfficerName, lang) || 'CRIP Port Duty Officer (24/7)';
    const contactLines = contacts.map((c) => `• **${pickLocalized(c.role, lang)}**: ${c.phone}`).join('\n');
    const replies = {
      vi: `👨‍✈️ **Kết nối trực tiếp với ${officer}**\nBạn có thể bấm nút **"Chat trực tiếp với Nhân viên Cảng"** ngay bên dưới để mở kênh chat online 2 chiều (có tự động dịch ngôn ngữ & gửi vị trí GPS).\n${contactLines ? `\n📞 Đường dây nóng 24/7:\n${contactLines}` : ''}`,
      en: `👨‍✈️ **Connect Directly with ${officer}**\nTap the **"Chat Live with Port Staff"** button right below to open our 2-way online chat (with automatic translation & GPS sharing).\n${contactLines ? `\n📞 24/7 Hotlines:\n${contactLines}` : ''}`,
      zh: `👨‍✈️ **直接联系 ${officer}**\n请点击下方的 **“直接联系港口工作人员（在线客服）”** 按钮，即可进入24小时双向在线聊天（支持自动翻译与GPS定位）。\n${contactLines ? `\n📞 24小时热线：\n${contactLines}` : ''}`,
      kr: `👨‍✈️ **${officer}와 직접 연결**\n아래 **"항구 직원과 실시간 채팅"** 버튼을 누르시면 자동 번역 및 GPS 위치 공유가 지원되는 24시간 실시간 채팅으로 바로 연결됩니다.\n${contactLines ? `\n📞 24시간 핫라인:\n${contactLines}` : ''}`,
    };
    return {
      text: replies[lang] || replies.en,
      source: 'cms',
      suggestStaffChat: true,
    };
  }

  // 1. Dedicated Live Weather Intent (strictly avoids Vietnamese "giờ" vs "gió" collision!)
  const mentionsWindAccented = /(?:^|\s)gió(?:\s|[?!.,]|$)/i.test(String(rawMessage || ''));
  const asksShipOrReturnTime = hasAny([
    'all aboard', 'len tau', 've tau', 'quay lai tau', 'tro lai tau', 'roi cang', 'tau chay', 'tau',
    'departure', 'boarding', 'back to ship', 'return to ship', 'ship', 'cruise',
    '登船', '回船', '游轮', '邮轮', '승선', '배', '선박',
  ]);
  const asksWeatherOnly =
    (mentionsWindAccented ||
      hasAny([
        'thoi tiet', 'nhiet do', 'do am', 'gio manh', 'toc do gio', 'co mua', 'troi mua', 'nang khong', 'nong khong', 'troi nang',
        'weather', 'temperature', 'forecast', 'rain', 'raining', 'humid', 'humidity', 'wind', 'hot', 'sunny',
        '天气', '温度', '气温', '下雨', '湿度', '风速',
        '날씨', '기온', '온도', '비', '습도', '바람',
      ])) &&
    !asksShipOrReturnTime;

  if (asksWeatherOnly) {
    const wSrc = liveW || ship.weather || {};
    const cond = pickLocalized(wSrc.condition, lang);
    const temp = wSrc.temp || '29°C';
    const extraParts = [];
    if (liveW?.humidity != null) {
      extraParts.push(
        { vi: `Độ ẩm: **${liveW.humidity}%**`, en: `Humidity: **${liveW.humidity}%**`, zh: `湿度：**${liveW.humidity}%**`, kr: `습도: **${liveW.humidity}%**` }[lang] || `Humidity: **${liveW.humidity}%**`
      );
    }
    if (liveW?.windKmh != null) {
      extraParts.push(
        { vi: `Gió: **${liveW.windKmh} km/h**`, en: `Wind: **${liveW.windKmh} km/h**`, zh: `风速：**${liveW.windKmh} km/h**`, kr: `풍속: **${liveW.windKmh} km/h**` }[lang] || `Wind: **${liveW.windKmh} km/h**`
      );
    }
    const extraLine = extraParts.length ? `\n• ${extraParts.join(' | ')}` : '';
    const replies = {
      vi: `🌤️ **Thời tiết trực tiếp tại Cảng Quốc tế Cam Ranh**:\n• Nhiệt độ: **${temp}** — **${cond}**${extraLine}\n💡 Dữ liệu được ứng dụng cập nhật tự động theo tọa độ Cảng Quốc tế Cam Ranh.`,
      en: `🌤️ **Live Weather at Cam Ranh International Port**:\n• Temperature: **${temp}** — **${cond}**${extraLine}\n💡 Updated automatically for Cam Ranh International Port coordinates.`,
      zh: `🌤️ **金兰国际港实时天气**：\n• 气温：**${temp}** — **${cond}**${extraLine}\n💡 数据根据金兰国际港坐标自动实时更新。`,
      kr: `🌤️ **깜라인 국제항 실시간 날씨**:\n• 기온: **${temp}** — **${cond}**${extraLine}\n💡 깜라인 국제항 좌표 기준으로 자동 실시간 업데이트됩니다.`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  // 2. Active Emergency Alert Broadcast (if enabled)
  if (
    config.emergencyAlert?.enabled &&
    hasAny(['thong bao', 'canh bao', 'luu y', 'alert', 'notice', 'announcement', '通知', '公告', '공지', '안내'])
  ) {
    const alertText = pickLocalized(config.emergencyAlert.message, lang);
    if (alertText) {
      const headers = {
        vi: '🚨 **Thông báo quan trọng hiện hành từ Cảng Quốc tế Cam Ranh**:',
        en: '🚨 **Active Official Notice from Cam Ranh International Port**:',
        zh: '🚨 **金兰国际港当前重要公告**：',
        kr: '🚨 **깜라인 국제항 현재 중요 공지**:',
      };
      return { text: `${headers[lang] || headers.en}\n${alertText}`, source: 'cms' };
    }
  }

  // 3. Specific Itinerary Destination / Stop Lookup (e.g., Bãi Dài, Chùa Từ Vân, Tháp Bà Ponagar, Chợ Đầm, I-Resort, Chùa Long Sơn, or any custom stop)
  const matchedStop = findMatchingItineraryStop(normalizedQuery, queryTokens, itineraries);
  if (matchedStop) {
    return {
      text: formatStopDetail(matchedStop.stop, matchedStop.itinerary, lang),
      source: 'cms',
    };
  }

  // 4. Return to Port / Official Inbound Route / Port Address
  if (
    hasAny([
      've cang', 'dia chi cang', 'duong ve cang', 'tuyen duong', 'ban dao cam ranh', 'the ve cang', 'dua toi ve', 'diem tap ket',
      'return to port', 'back to port', 'port address', 'official route', 'how to get back', 'driver card', 'assembly point',
      '回港口', '港口地址', '进港路线', '返回码头', '回港卡',
      '항구 복귀', '항구 주소', '진입 경로', '항구로 돌아', '복귀 카드',
    ])
  ) {
    const destName = pickLocalized(sosDest.name, lang);
    const destAddr = localizeAddress(sosDest.address, lang) || returnCard.address;
    const destInstr = pickLocalized(sosDest.instructions, lang) || returnCard.driverNotice;
    const replies = {
      vi: `🧭 **Hướng dẫn & Tuyến đường chuẩn về Cảng Quốc tế Cam Ranh**:\n• Điểm đến: **${destName || 'Cảng Quốc tế Cam Ranh'}**\n• Địa chỉ: ${destAddr}\n• Lộ trình bắt buộc: ${destInstr}\n• Hotline Cảng: **${returnCard.contactPhone || '+84 258 3858 888'}** | An ninh: **${returnCard.securityPhone || '+84 912 345 678'}**\n💡 Bấm nút đỏ **Đưa tôi về Cảng / SOS** ở thanh dưới cùng để mở Thẻ đưa cho tài xế taxi & bản đồ dẫn đường!`,
      en: `🧭 **Return to Cam Ranh International Port & Official Route**:\n• Destination: **${destName || 'Cam Ranh International Port (CRIP)'}**\n• Address: ${destAddr}\n• Mandatory Access Route: ${destInstr}\n• Port Hotline: **${returnCard.contactPhone || '+84 258 3858 888'}** | Security: **${returnCard.securityPhone || '+84 912 345 678'}**\n💡 Tap the red **SOS / Take Me Back** button at the bottom bar to show the Vietnamese Driver Card & open Google Maps!`,
      zh: `🧭 **返回金兰国际港与官方进港路线**：\n• 目的地：**${destName || '金兰国际港 (CRIP)'}**\n• 地址：${destAddr}\n• 指定进港路线：${destInstr}\n• 港口热线：**${returnCard.contactPhone || '+84 258 3858 888'}** | 安保：**${returnCard.securityPhone || '+84 912 345 678'}**\n💡 点击底部红色 **SOS / 送我回港** 按钮即可向司机出示越南语回港卡并打开导航！`,
      kr: `🧭 **깜라인 국제항 복귀 및 공식 진입 경로**:\n• 목적지: **${destName || '깜라인 국제항 (CRIP)'}**\n• 주소: ${destAddr}\n• 공식 진입 경로: ${destInstr}\n• 항구 핫라인: **${returnCard.contactPhone || '+84 258 3858 888'}** | 보안: **${returnCard.securityPhone || '+84 912 345 678'}**\n💡 하단 빨간색 **SOS / 항구로 복귀** 버튼을 눌러 기사님께 베트남어 복귀 카드를 보여주고 지도를 여세요!`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  // 5. All Aboard / Ship / Return-to-Ship Time / Arrival / Departure / Overnight
  if (
    hasAny([
      'all aboard', 'len tau', 've tau', 'quay lai tau', 'tro lai tau', 'may gio quay lai', 'may gio len tau', 'may gio ve tau', 'gio ve tau', 'gio len tau', 'tau chay', 'dong cua tau',
      'roi cang', 'gio tau', 'cap cang', 'tau gi', 'tau nao', 'qua dem', 'lich tau', 'chuyen tau', 'tau',
      'boarding', 'depart', 'departure', 'arrival', 'ship', 'cruise', 'what time', 'return to ship', 'back to ship', 'back on ship', 'be back', 'overnight', 'schedule',
      '登船', '回船', '游轮', '邮轮', '几点', '发船', '过夜', '靠港', '船期',
      '승선', '배', '선박', '마감', '출항', '입항', '몇 시', '1박', '야간', '크루즈',
    ])
  ) {
    const weatherSrc = liveW || ship.weather || {};
    const weather = `${weatherSrc.temp || '29°C'} — ${pickLocalized(weatherSrc.condition, lang)}`;

    const shipLines = activeShips.map((s) => {
      const overnight = isShipOvernight(s);
      const nights = getStayNights(s);
      const arrDate = overnight ? formatShortDate(s.arrivalDate, lang) : '';
      const allAboardDate = overnight ? formatShortDate(s.allAboardDate || s.departureDate, lang) : '';
      const depDate = overnight ? formatShortDate(s.departureDate || s.allAboardDate, lang) : '';
      const arrStr = [arrDate, s.arrivalTime].filter(Boolean).join(' ');
      const allAboardStr = [allAboardDate, s.allAboardTime].filter(Boolean).join(' ');
      const depStr = [depDate, s.departureTime].filter(Boolean).join(' ');
      const note = overnight ? pickLocalized(s.overnightNote, lang) : '';

      const overnightTag = overnight
        ? {
            vi: ` [🌙 Qua đêm ${nights} đêm]`,
            en: ` [🌙 Overnight ${nights} night(s)]`,
            zh: ` [🌙 过夜 ${nights} 晚]`,
            kr: ` [🌙 야간 정박 ${nights}박]`,
          }[lang] || ` [🌙 Overnight]`
        : '';

      const perShipText = {
        vi: `🚢 **${s.name}**${overnightTag}\n  • Cập cảng: ${arrStr} | All Aboard: **${allAboardStr}** | Rời cảng: ${depStr}${note ? `\n  • Ghi chú qua đêm: ${note}` : ''}`,
        en: `🚢 **${s.name}**${overnightTag}\n  • Arrival: ${arrStr} | All Aboard: **${allAboardStr}** | Departure: ${depStr}${note ? `\n  • Overnight note: ${note}` : ''}`,
        zh: `🚢 **${s.name}**${overnightTag}\n  • 靠港：${arrStr} | 登船截止：**${allAboardStr}** | 离港：${depStr}${note ? `\n  • 过夜说明：${note}` : ''}`,
        kr: `🚢 **${s.name}**${overnightTag}\n  • 입항: ${arrStr} | 승선 마감: **${allAboardStr}** | 출항: ${depStr}${note ? `\n  • 야간 안내: ${note}` : ''}`,
      };
      return perShipText[lang] || perShipText.en;
    });

    const alertLine = config.emergencyAlert?.enabled
      ? `\n🚨 ${pickLocalized(config.emergencyAlert.message, lang)}`
      : '';

    const footers = {
      vi: `\n• Thời tiết hiện tại: **${weather}**.${alertLine}\n⚠️ Quý khách nhớ có mặt tại nhà ga trước giờ All Aboard tối thiểu 30–60 phút!`,
      en: `\n• Current port weather: **${weather}**.${alertLine}\n⚠️ Please return to the terminal at least 30–60 minutes before All Aboard!`,
      zh: `\n• 当前港口天气：**${weather}**。${alertLine}\n⚠️ 请务必至少提前 30–60 分钟返回码头！`,
      kr: `\n• 현재 항구 날씨: **${weather}**.${alertLine}\n⚠️ 최소 30~60분 전에는 터미널로 복귀해 주세요!`,
    };

    return {
      text: `${shipLines.join('\n')}${footers[lang] || footers.en}`,
      source: 'cms',
    };
  }

  // 6. Wi-Fi & Shuttle combo or separately
  const asksWifi = hasAny(['wifi', 'wi fi', 'mat khau', 'mat khau wifi', 'pass wifi', 'mang wifi', 'password', 'internet', '密码', '无线', '网络', '와이파이', '비밀번호']);
  const asksShuttle = hasAny(['shuttle', 'trung chuyen', 'xe bus', 'xe buyt', 'mien phi', 'cong 2', 'cong kiem soat', '穿梭', '班车', '免费巴士', '셔틀', '무료 버스']);

  if (asksWifi && asksShuttle) {
    const route = pickLocalized(shuttle.route, lang);
    const replies = {
      vi: `📶 **Wi-Fi Miễn phí**: Mạng \`${wifi.ssid}\` | Mật khẩu: \`${wifi.password}\`\n🚌 **Xe Shuttle miễn phí**: Chạy mỗi **${shuttle.intervalMinutes || 15} phút** (${shuttle.operatingHours}).\n• Lộ trình: ${route}`,
      en: `📶 **Free Terminal Wi-Fi**: Network \`${wifi.ssid}\` | Password: \`${wifi.password}\`\n🚌 **Free Shuttle Bus**: Every **${shuttle.intervalMinutes || 15} mins** (${shuttle.operatingHours}).\n• Route: ${route}`,
      zh: `📶 **免费 Wi-Fi**：网络 \`${wifi.ssid}\` | 密码：\`${wifi.password}\`\n🚌 **免费穿梭巴士**：每 **${shuttle.intervalMinutes || 15} 分钟**一班（${shuttle.operatingHours}）。\n• 路线：${route}`,
      kr: `📶 **무료 Wi-Fi**: 네트워크 \`${wifi.ssid}\` | 비밀번호: \`${wifi.password}\`\n🚌 **무료 셔틀버스**: **${shuttle.intervalMinutes || 15}분** 간격 운행 (${shuttle.operatingHours}).\n• 노선: ${route}`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  if (asksWifi) {
    const replies = {
      vi: `📶 **Wi-Fi Nhà ga Cảng miễn phí**:\n• Tên mạng (SSID): \`${wifi.ssid}\`\n• Mật khẩu: \`${wifi.password}\`\nBạn có thể chạm nút sao chép nhanh ngay trên thẻ Wi-Fi phía trên!`,
      en: `📶 **Free Port Terminal Wi-Fi**:\n• Network (SSID): \`${wifi.ssid}\`\n• Password: \`${wifi.password}\`\nYou can also tap the Copy button on the Wi-Fi banner right above!`,
      zh: `📶 **港口航站楼免费 Wi-Fi**：\n• 网络名称（SSID）：\`${wifi.ssid}\`\n• 密码：\`${wifi.password}\`\n您也可以直接点击上方 Wi-Fi 卡片的一键复制按钮！`,
      kr: `📶 **터미널 무료 Wi-Fi**:\n• 네트워크(SSID): \`${wifi.ssid}\`\n• 비밀번호: \`${wifi.password}\`\n위 Wi-Fi 배너의 복사 버튼을 눌러 바로 복사할 수 있습니다!`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  if (asksShuttle) {
    const route = pickLocalized(shuttle.route, lang);
    const replies = {
      vi: `🚌 **${pickLocalized(shuttle.title, lang)}** (Miễn phí)\n• Tần suất: **${shuttle.intervalMinutes || 15} phút/chuyến** (${shuttle.operatingHours})\n• Lộ trình: ${route}`,
      en: `🚌 **${pickLocalized(shuttle.title, lang)}** (FREE)\n• Frequency: Every **${shuttle.intervalMinutes || 15} mins** (${shuttle.operatingHours})\n• Route: ${route}`,
      zh: `🚌 **${pickLocalized(shuttle.title, lang)}**（免费）\n• 发车间隔：每 **${shuttle.intervalMinutes || 15} 分钟**（${shuttle.operatingHours}）\n• 路线：${route}`,
      kr: `🚌 **${pickLocalized(shuttle.title, lang)}** (무료)\n• 운행 간격: **${shuttle.intervalMinutes || 15}분** (${shuttle.operatingHours})\n• 노선: ${route}`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  // 7. Live Currency Calculation & Exchange Rates (checked before taxi so "100 usd" hits currency!)
  const liveCalc = tryLiveCurrencyCalculation(rawMessage, rates, lang);
  if (liveCalc) {
    return { text: liveCalc, source: 'cms' };
  }

  if (hasAny(['ty gia', 'doi tien', 'ngoai te', 'usd', 'cny', 'krw', 'vnd', 'currency', 'exchange', 'rate', 'money', '汇率', '换钱', '越南盾', '환율', '환전', '베트남 동'])) {
    const replies = {
      vi: `💱 **Tỷ giá tham khảo trên ứng dụng CRIP**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n💡 Bạn có thể hỏi trực tiếp ví dụ \`100 USD\` hoặc mở Tab **Đổi tiền** phía trên.`,
      en: `💱 **CRIP App Reference Exchange Rates**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n💡 Ask me any amount (e.g. \`100 USD\`) or open the **Currency** tab above.`,
      zh: `💱 **应用内参考汇率**：\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n💡 您可以直接输入金额（如 \`500 CNY\`）或点击上方 **汇率换算** 标签。`,
      kr: `💱 **앱 참고 환율**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n💡 금액을 직접 물어보거나 (예: \`50000 KRW\`) 상단 **환율 계산** 탭을 이용하세요.`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  // 8. Vietnamese Communication Phrase Cards
  const asksPhraseGeneral = hasAny([
    'the noi', 'cau noi', 'tieng viet', 'giao tiep', 'noi voi tai xe', 'khong an cay', 'di ung hai san', 'dong ho taxi',
    'phrase', 'speak vietnamese', 'how to say', 'no spicy', 'allergic', 'seafood', 'taxi meter',
    '常用语', '越南语', '沟通卡', '不要辣', '海鲜过敏', '打表',
    '회화', '베트남어', '대화 카드', '맵지 않게', '해산물 알레르기', '미터기',
  ]);
  const matchedPhrases = findMatchingPhrases(normalizedQuery, queryTokens, phraseCards);
  if (asksPhraseGeneral || matchedPhrases.length > 0) {
    const list = matchedPhrases.length > 0 ? matchedPhrases.map((x) => x.card) : phraseCards;
    if (list.length > 0) {
      const lines = list.map((p) => {
        const meaning = pickLocalized(p.meaning, lang);
        return `• **${p.vietnamese}**${p.phonetic ? ` _(${p.phonetic})_` : ''}${meaning ? ` — ${meaning}` : ''}`;
      });
      const headers = {
        vi: '🗣️ **Thẻ câu nói tiếng Việt giao tiếp nhanh (có phát âm chuẩn tại Tab Thẻ nói)**:',
        en: '🗣️ **Vietnamese Quick Phrase Cards (with audio playback in the Phrases tab)**:',
        zh: '🗣️ **越南语快捷沟通卡片（在“常用语”标签可点击语音朗读）**：',
        kr: '🗣️ **베트남어 소통 카드 (상단 회화 카드 탭에서 음성 재생 가능)**:',
      };
      return { text: `${headers[lang] || headers.en}\n${lines.join('\n')}`, source: 'cms' };
    }
  }

  // 9. Taxi Fares (specific company or full official table)
  const matchedTaxi = taxiFares.find((t) =>
    scoreFieldOverlap(normalizedQuery, queryTokens, [t.company, t.hotline], 2) >= 10
  );
  if (
    matchedTaxi ||
    hasAny([
      'taxi', 'gia cuoc', 'di nha trang', 'di cam ranh', 'di chuyen', 'bao nhieu tien', 'mai linh', 'sun taxi', 'xanh sm', 'grab',
      'fare', 'cab', 'transport', 'how much',
      '出租车', '打车', '价格', '多少钱', '芽庄',
      '택시', '요금', '냐짱', '얼마',
    ])
  ) {
    const list = matchedTaxi ? [matchedTaxi] : taxiFares;
    const lines = list.map((t) => {
      const note = pickLocalized(t.note, lang);
      return `• **${localizeTaxiCompany(t.company, lang)}** (${t.hotline}): Nha Trang **${localizeTaxiFare(t.fixedNhaTrang, lang)}** | Cam Ranh **${localizeTaxiFare(t.fixedCamRanhCity, lang)}**${note ? `\n  _${note}_` : ''}`;
    });
    const headers = {
      vi: '🚕 **Bảng giá Taxi niêm yết chính hãng tại Cảng Quốc tế Cam Ranh**:',
      en: '🚕 **Official Listed Taxi Fares at Cam Ranh International Port**:',
      zh: '🚕 **金兰国际港官方公示出租车价目**：',
      kr: '🚕 **깜라인 국제항 공식 지정 택시 요금**:',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}`,
      source: 'cms',
    };
  }

  // 10. Tour Bus / Excursion
  if (hasAny(['tour', 'doan', 'excursion', 'bai do xe', 'xe doan', '岸上游', '跟团', '大巴', '투어', '단체', '관광버스'])) {
    return {
      text: `🚌 **${pickLocalized(tourBus.title, lang)}**\n${pickLocalized(tourBus.description, lang)}`,
      source: 'cms',
    };
  }

  // 11. Specific Terminal Map POI or general Terminal Facilities
  const matchedPois = findMatchingPois(normalizedQuery, queryTokens, mapPois);
  const asksFacilitiesGeneral = hasAny([
    'ban do', 'so do', 'tien ich', 'nha ga', 'atm', 'sim', '4g', 'y te', 'wc', 've sinh', 'nha ve sinh', 'mien thue', 'dac san', 'tram huong', 'yen sao', 'say song',
    'map', 'facility', 'facilities', 'terminal', 'restroom', 'toilet', 'medical', 'doctor', 'sim card', 'souvenir', 'duty free', 'seasick',
    '地图', '洗手间', '卫生间', '医疗', '流量卡', '取款机', '特产', '免税店', '设施',
    '지도', '화장실', '의료', '유심', '환전소', '면세점', '편의시설', '터미널',
  ]);
  if (matchedPois.length > 0 || asksFacilitiesGeneral) {
    const list =
      matchedPois.length > 0 && !hasAny(['tat ca', 'all', 'ban do', 'so do', 'map', '地图', '지도', 'tien ich', 'facilities', '设施', '편의시설'])
        ? matchedPois.map((x) => x.poi)
        : mapPois;
    const lines = list.map(
      (p) => `• **${pickLocalized(p.name, lang)}**: ${pickLocalized(p.description, lang)}`
    );
    const headers = {
      vi: '📍 **Tiện ích tại Nhà ga Cảng Quốc tế Cam Ranh (xem vị trí & ảnh thực tế tại Tab Sơ đồ)**:',
      en: '📍 **Facilities inside Cam Ranh International Port Terminal (see locations & photos in the Map tab)**:',
      zh: '📍 **金兰国际港航站楼内便利设施（在“港图”标签可查看位置与实拍图）**：',
      kr: '📍 **깜라인 국제항 여객 터미널 내 편의시설 (상단 지도 탭에서 위치와 사진 확인)**:',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}`,
      source: 'cms',
    };
  }

  // 12. Full Itineraries & Sightseeing Overview (including stops & addresses!)
  if (
    hasAny([
      'lich trinh', 'an gi', 'an uong', 'choi gi', 'tham quan', 'dia diem', 'du lich', 'gan cang', '4 gio', '6 gio', '8 gio',
      'itinerary', 'itineraries', 'food', 'eat', 'restaurant', 'beach', 'places', 'visit', 'sightseeing', 'near the port', 'things to do', '4h', '6h', '8h',
      '行程', '美食', '景点', '好玩', '海滩', '吃什么', '附近', '推荐',
      '일정', '맛집', '명소', '관광', '해변', '추천', '근처', '가볼만한',
    ])
  ) {
    const lines = itineraries.map((it) => {
      const stopNames = (it.stops || [])
        .map((s) => `${pickLocalized(s.name, lang)} (${s.time || ''}${s.distanceFromPort ? `, ${s.distanceFromPort}` : ''})`)
        .join(' → ');
      return `• **${pickLocalized(it.title, lang)}**\n  📍 ${stopNames}\n  ⏰ ${pickLocalized(it.safeReturnNotice, lang)}`;
    });
    const headers = {
      vi: '🗺️ **Lịch trình gợi ý từ Cảng Quốc tế Cam Ranh**:',
      en: '🗺️ **Recommended Itineraries from Cam Ranh International Port**:',
      zh: '🗺️ **金兰国际港精选推荐行程**：',
      kr: '🗺️ **깜라인 국제항 추천 관광 일정**:',
    };
    const footers = {
      vi: '\n💡 Bạn có thể hỏi tên địa điểm cụ thể (VD: *Bãi Dài*, *Chùa Từ Vân*, *Tháp Bà Ponagar*, *Chợ Đầm*, *I-Resort*, *Chùa Long Sơn*) để xem địa chỉ & mô tả chi tiết, hoặc mở Tab **Lịch trình**.',
      en: '\n💡 Ask me about any specific stop (e.g. *Bai Dai Beach*, *Tu Van Pagoda*, *Ponagar Towers*, *Dam Market*, *I-Resort*, *Long Son Pagoda*) for full address & details, or open the **Itineraries** tab.',
      zh: '\n💡 您可以直接询问具体景点（如 *白戴海滩*、*慈云寺*、*占婆塔*、*达姆市场*、*泥浆浴*、*隆山寺*）获取详细地址和介绍，或打开 **推荐行程** 标签。',
      kr: '\n💡 특정 장소 이름(예: *바이 다이*, *뜨반 사원*, *포나가르*, *담 시장*, *아이리조트*, *롱선사*)을 물어보시면 상세 주소와 안내를 알려드립니다.',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}${footers[lang] || footers.en}`,
      source: 'cms',
    };
  }

  // 13. Emergency SOS / Hotlines / Safety Report / Lost items
  if (
    hasAny([
      'sos', 'khan cap', 'cap cuu', 'canh sat', 'an ninh', 'hotline', 'lac duong', 'mat do', 'ho tro', 'su co', 'bao cao', 'zalo', 'whatsapp',
      'emergency', 'police', 'ambulance', 'security', 'help', 'lost', 'report', 'safety',
      '紧急', '求救', '报警', '急救', '热线', '迷路', '丢失', '举报', '安全',
      '긴급', '경찰', '구급', '보안', '핫라인', '분실', '도움', '신고', '안전',
    ])
  ) {
    const lines = contacts.map((c) => `• **${pickLocalized(c.role, lang)}**: ${c.phone}`);
    const headers = {
      vi: '🆘 **Hỗ trợ khẩn cấp & Đường dây nóng 24/7** (Quốc gia: 113 Cảnh sát | 114 Cứu hỏa | 115 Cấp cứu):',
      en: '🆘 **24/7 Emergency Assistance & Hotlines** (Vietnam National: 113 Police | 114 Fire | 115 Medical):',
      zh: '🆘 **24小时紧急救援热线**（越南全国：113 报警 | 114 火警 | 115 急救）：',
      kr: '🆘 **24시간 긴급 구조 및 핫라인** (베트남 국가: 113 경찰 | 114 소방 | 115 구급):',
    };
    const footers = {
      vi: '\n💬 Cần hỗ trợ ngay? Bấm nút **"Chat trực tiếp với Nhân viên Cảng"** bên dưới để nhắn trực tiếp kèm GPS cho Trực ban Cảng!',
      en: '\n💬 Need immediate help? Tap **"Chat Live with Port Staff"** below to message our 24/7 Port Duty Officer with your GPS!',
      zh: '\n💬 需要立即协助？点击下方 **“直接联系港口工作人员”** 即可发送消息与GPS定位给24小时值班人员！',
      kr: '\n💬 즉시 도움이 필요하신가요? 아래 **"항구 직원과 실시간 채팅"** 버튼을 눌러 GPS와 함께 당직 직원에게 바로 문의하세요!',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}${footers[lang] || footers.en}`,
      source: 'cms',
      suggestStaffChat: true,
    };
  }

  // 14. App Overview / What can you help with?
  if (
    hasAny([
      'ban giup duoc gi', 'ung dung co gi', 'huong dan', 'xin chao', 'hello', 'hi ', 'chao ban', 'menu', 'tinh nang',
      'what can you do', 'how to use', 'guide me', 'overview',
      '你能做什么', '你好', '怎么用', '帮助',
      '안녕하세요', '무엇을 도와', '사용법', '안내',
    ]) ||
    normalizedQuery === 'hi' ||
    normalizedQuery === 'hello'
  ) {
    const firstShip = activeShips[0];
    const replies = {
      vi: `👋 **Tôi là Trợ lý Cảng Quốc tế Cam Ranh (CRIP)** — tích hợp toàn bộ thông tin trên ứng dụng:\n• 🚢 **Lịch tàu & All Aboard**: ${firstShip?.name || 'Tàu đang cập cảng'} (All Aboard **${firstShip?.allAboardTime || '--:--'}**)\n• 📶 **Wi-Fi miễn phí**: \`${wifi.ssid}\` | 🚌 **Shuttle Bus**: mỗi ${shuttle.intervalMinutes || 15} phút\n• 🚕 **Giá Taxi niêm yết**, 📍 **Sơ đồ tiện ích nhà ga**, 🗺️ **Lịch trình & địa chỉ tham quan**\n• 🗣️ **Thẻ câu nói tiếng Việt**, 💱 **Quy đổi tiền tệ**, 🌤️ **Thời tiết trực tiếp**\n• 🆘 **Chat trực tiếp 24/7 với Nhân viên Cảng** (bấm nút bên dưới bất cứ lúc nào)!`,
      en: `👋 **I am the Cam Ranh International Port (CRIP) Assistant**, connected to all live app data:\n• 🚢 **Ship & All Aboard**: ${firstShip?.name || 'Active Ship'} (All Aboard **${firstShip?.allAboardTime || '--:--'}**)\n• 📶 **Free Wi-Fi**: \`${wifi.ssid}\` | 🚌 **Free Shuttle**: every ${shuttle.intervalMinutes || 15} mins\n• 🚕 **Listed Taxi Fares**, 📍 **Terminal Map Facilities**, 🗺️ **Itineraries & Addresses**\n• 🗣️ **Vietnamese Phrase Cards**, 💱 **Currency Converter**, 🌤️ **Live Port Weather**\n• 🆘 **24/7 Live Port Staff Chat** — tap the button below anytime!`,
      zh: `👋 **我是金兰国际港 (CRIP) 智能助手**，已全面整合本应用的所有实时信息：\n• 🚢 **游轮与登船截止**：${firstShip?.name || '在港游轮'}（All Aboard **${firstShip?.allAboardTime || '--:--'}**）\n• 📶 **免费 Wi-Fi**：\`${wifi.ssid}\` | 🚌 **免费穿梭巴士**：每 ${shuttle.intervalMinutes || 15} 分钟\n• 🚕 **官方出租车价目**、📍 **航站楼设施地图**、🗺️ **推荐行程与景点地址**\n• 🗣️ **越南语常用语卡片**、💱 **汇率换算**、🌤️ **港口实时天气**\n• 🆘 随时点击下方按钮 **直接联系港口工作人员**！`,
      kr: `👋 **깜라인 국제항 (CRIP) 안내 도우미**입니다. 앱의 모든 실시간 정보를 바로 안내해 드립니다:\n• 🚢 **선박 및 승선 마감**: ${firstShip?.name || '정박 선박'} (All Aboard **${firstShip?.allAboardTime || '--:--'}**)\n• 📶 **무료 Wi-Fi**: \`${wifi.ssid}\` | 🚌 **무료 셔틀**: ${shuttle.intervalMinutes || 15}분 간격\n• 🚕 **공식 택시 요금**, 📍 **터미널 편의시설 지도**, 🗺️ **추천 일정 및 상세 주소**\n• 🗣️ **베트남어 회화 카드**, 💱 **환율 계산**, 🌤️ **실시간 항구 날씨**\n• 🆘 언제든 아래 버튼으로 **항구 직원과 실시간 채팅**이 가능합니다!`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  return null;
}

/**
 * Universal fallback search across ALL dynamic website CMS items (catches any custom content edited by Admin)
 */
function searchAcrossAllWebsiteContent(normalizedQuery, config, lang) {
  const tokens = extractSearchTokens(normalizedQuery);
  if (tokens.length === 0) return null;

  const candidates = [];

  // 1. All itinerary stops
  for (const it of config.itineraries || []) {
    for (const stop of it.stops || []) {
      const score = scoreFieldOverlap(
        normalizedQuery,
        tokens,
        [
          ...collectAllLangStrings(stop.name),
          ...collectAllLangStrings(stop.address),
          ...collectAllLangStrings(stop.desc),
          ...collectAllLangStrings(stop.summary),
        ],
        1.2
      );
      if (score >= 6) {
        candidates.push({ score, text: formatStopDetail(stop, it, lang), source: 'cms' });
      }
    }
  }

  // 2. All Terminal Map POIs
  for (const poi of config.mapPois || []) {
    const score = scoreFieldOverlap(
      normalizedQuery,
      tokens,
      [...collectAllLangStrings(poi.name), ...collectAllLangStrings(poi.description), poi.category || ''],
      1.2
    );
    if (score >= 6) {
      candidates.push({
        score,
        text: `📍 **${pickLocalized(poi.name, lang)}**\n${pickLocalized(poi.description, lang)}`,
        source: 'cms',
      });
    }
  }

  // 3. All Emergency Contacts
  for (const c of config.emergencyContacts || []) {
    const score = scoreFieldOverlap(normalizedQuery, tokens, [...collectAllLangStrings(c.role), c.phone], 1.1);
    if (score >= 6) {
      candidates.push({
        score,
        text: `📞 **${pickLocalized(c.role, lang)}**: **${c.phone}**`,
        source: 'cms',
        suggestStaffChat: true,
      });
    }
  }

  // 4. All Taxi Companies
  for (const t of config.taxiFares || []) {
    const score = scoreFieldOverlap(
      normalizedQuery,
      tokens,
      [t.company, t.hotline, ...collectAllLangStrings(t.note)],
      1.1
    );
    if (score >= 6) {
      candidates.push({
        score,
        text: `🚕 **${localizeTaxiCompany(t.company, lang)}** (${t.hotline})\n• Nha Trang: **${localizeTaxiFare(t.fixedNhaTrang, lang)}** | Cam Ranh: **${localizeTaxiFare(t.fixedCamRanhCity, lang)}**\n${pickLocalized(t.note, lang)}`,
        source: 'cms',
      });
    }
  }

  // 5. All Phrase Cards
  for (const p of config.phraseCards || []) {
    const score = scoreFieldOverlap(
      normalizedQuery,
      tokens,
      [p.vietnamese, p.phonetic, ...collectAllLangStrings(p.meaning)],
      1.0
    );
    if (score >= 6) {
      const meaning = pickLocalized(p.meaning, lang);
      candidates.push({
        score,
        text: `🗣️ **${p.vietnamese}**${p.phonetic ? ` _(${p.phonetic})_` : ''}${meaning ? `\n• ${meaning}` : ''}`,
        source: 'cms',
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0] || null;
}

/**
 * Local / Offline matching engine:
 * 1) Admin-trained Knowledge Base (high confidence)
 * 2) Live CRIP Website CMS Intents (100% of website content)
 * 3) Admin-trained Knowledge Base (medium confidence)
 * 4) Universal Cross-CMS Token Search
 * 5) Fallback with direct staff chat handoff suggestion
 */
export function answerLocally(message, config, lang = 'vi', noMatchFallback = '') {
  const normalized = normalizeQuery(message);
  const knowledgeBase = Array.isArray(config?.chatbot?.knowledgeBase)
    ? config.chatbot.knowledgeBase
    : [];

  // 0. Exact live numeric currency calculation (e.g. "100 USD", "500 CNY", "50000 KRW")
  const liveCalc = tryLiveCurrencyCalculation(message, config?.currencyRates || {}, lang);
  if (liveCalc) {
    return {
      text: liveCalc,
      source: 'cms',
      citations: [],
      suggestStaffChat: false,
    };
  }

  // 1. Score all Admin-trained Q&A entries first
  let bestItem = null;
  let bestScore = 0;
  for (const item of knowledgeBase) {
    const score = scoreKnowledgeItem(normalized, item);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore >= 6) {
    return {
      text: pickLocalized(bestItem.answer, lang),
      source: 'trained',
      citations: [],
      suggestStaffChat: isStaffContactQuery(normalized),
    };
  }

  // 2. Match live CRIP website CMS data (all 8 tabs & live weather)
  const cmsMatch = matchLiveCmsIntent(message, normalized, config || {}, lang);
  if (cmsMatch) {
    return {
      ...cmsMatch,
      citations: [],
      suggestStaffChat: Boolean(cmsMatch.suggestStaffChat || isStaffContactQuery(normalized)),
    };
  }

  // 3. Medium-threshold KB match
  if (bestItem && bestScore >= 3) {
    return {
      text: pickLocalized(bestItem.answer, lang),
      source: 'trained',
      citations: [],
      suggestStaffChat: isStaffContactQuery(normalized),
    };
  }

  // 4. Universal cross-CMS search across all dynamic Admin-edited website entities
  const crossMatch = searchAcrossAllWebsiteContent(normalized, config || {}, lang);
  if (crossMatch) {
    return {
      text: crossMatch.text,
      source: crossMatch.source,
      citations: [],
      suggestStaffChat: Boolean(crossMatch.suggestStaffChat || isStaffContactQuery(normalized)),
    };
  }

  return {
    text: noMatchFallback,
    source: 'cms',
    citations: [],
    suggestStaffChat: true,
  };
}

/**
 * Build a complete sanitized public context snapshot of ALL CRIP website content to send to /api/chat
 * (strictly excludes adminAuth, staffAccounts, safetyReports, feedbacks).
 */
export function buildPublicContext(config = {}) {
  const liveWeather = getCachedLiveWeather({ allowStale: true });
  return {
    ship: config.ship,
    ships: getActiveShips(config),
    liveWeather,
    emergencyAlert: config.emergencyAlert,
    wifi: config.wifi,
    logistics: config.logistics,
    taxiFares: config.taxiFares,
    mapPois: config.mapPois,
    itineraries: config.itineraries,
    phraseCards: config.phraseCards,
    currencyRates: config.currencyRates,
    returnPortCard: config.returnPortCard,
    sosDestination: config.sosDestination,
    emergencyContacts: config.emergencyContacts,
    sosChat: config.sosChat,
    chatbot: config.chatbot,
  };
}

/**
 * Main Chatbot entry point:
 * 1) Pre-warms live port weather if not yet cached
 * 2) If online, calls Vercel Serverless Function /api/chat (Gemini + Google Search Grounding + Full CRIP Website Data + Admin KB)
 * 3) If offline, local Vite dev, or GEMINI_API_KEY not set, seamlessly answers from the full local CRIP Website Knowledge Engine
 */
export async function askChatbot({ message, history = [], lang = 'vi', config = {}, noMatchFallback = '' }) {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  const normalized = normalizeQuery(message);

  // Ensure live weather is cached before answering weather-related questions
  if (
    isOnline &&
    !getCachedLiveWeather({ allowStale: false }) &&
    /(thoi tiet|nhiet do|weather|temp|rain|天气|温度|날씨|기온)/i.test(normalized)
  ) {
    await fetchLivePortWeather({ force: false }).catch(() => {});
  }

  if (isOnline) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 18000);

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: history.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          lang,
          context: buildPublicContext(config),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        if (data?.ok && data.text) {
          return {
            text: data.text,
            source: data.source || 'ai',
            citations: Array.isArray(data.citations) ? data.citations : [],
            suggestStaffChat: isStaffContactQuery(normalized),
          };
        }
      }
    } catch {
      // Network error, timeout, or local Vite dev without /api/chat -> fall back cleanly
    }
  }

  return answerLocally(message, config, lang, noMatchFallback);
}
