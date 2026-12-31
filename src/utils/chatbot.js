import {
  pickLocalized,
  localizeBerth,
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
import { getCachedLiveWeather } from './weather';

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
  const questionVariants =
    typeof item.question === 'object' ? Object.values(item.question) : [item.question];

  for (const qText of questionVariants) {
    const normQ = normalizeQuery(qText);
    if (!normQ) continue;
    if (normalizedQuery === normQ || (normQ.includes(normalizedQuery) && normalizedQuery.length >= 5)) {
      score += 12;
    }
    const qTokens = normQ.split(' ').filter((w) => w.length >= 2);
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
 * Build live CMS-driven answers when operating offline or before GEMINI_API_KEY is configured
 */
function matchLiveCmsIntent(normalizedQuery, config, lang) {
  const hasAny = (terms) => terms.some((term) => normalizedQuery.includes(normalizeQuery(term)));

  const ship = config.ship || {};
  const activeShips = getActiveShips(config);
  const wifi = config.wifi || {};
  const shuttle = config.logistics?.shuttleBus || {};
  const tourBus = config.logistics?.tourBusArea || {};
  const taxiFares = config.taxiFares || [];
  const mapPois = config.mapPois || [];
  const itineraries = config.itineraries || [];
  const contacts = config.emergencyContacts || [];
  const rates = config.currencyRates || {};

  // 1. All Aboard / Ship / Departure / Weather / Overnight
  if (
    hasAny([
      'all aboard', 'len tau', 've tau', 'roi cang', 'gio tau', 'cau ben', 'thoi tiet', 'tau gi', 'qua dem',
      'boarding', 'depart', 'departure', 'ship', 'berth', 'weather', 'return to ship', 'what time', 'overnight',
      '登船', '回船', '游轮', '泊位', '天气', '几点', '发船', '过夜',
      '승선', '배', '선박', '마감', '출항', '몇 시', '날씨', '선석', '1박', '야간',
    ])
  ) {
    const liveW = getCachedLiveWeather({ allowStale: true });
    const weatherSrc = liveW || ship.weather || {};
    const weather = `${weatherSrc.temp || '29°C'} — ${pickLocalized(weatherSrc.condition, lang)}`;

    const shipLines = activeShips.map((s) => {
      const overnight = isShipOvernight(s);
      const nights = getStayNights(s);
      const allAboardDate = overnight ? formatShortDate(s.allAboardDate || s.departureDate, lang) : '';
      const depDate = overnight ? formatShortDate(s.departureDate || s.allAboardDate, lang) : '';
      const allAboardStr = [allAboardDate, s.allAboardTime].filter(Boolean).join(' ');
      const depStr = [depDate, s.departureTime].filter(Boolean).join(' ');

      const overnightTag = overnight
        ? {
            vi: ` [🌙 Qua đêm ${nights} đêm]`,
            en: ` [🌙 Overnight ${nights} night(s)]`,
            zh: ` [🌙 过夜 ${nights} 晚]`,
            kr: ` [🌙 야간 정박 ${nights}박]`,
          }[lang] || ` [🌙 Overnight]`
        : '';

      const perShipText = {
        vi: `🚢 **${s.name}**${overnightTag}\n  • All Aboard: **${allAboardStr}** | Rời cảng: ${depStr}`,
        en: `🚢 **${s.name}**${overnightTag}\n  • All Aboard: **${allAboardStr}** | Departure: ${depStr}`,
        zh: `🚢 **${s.name}**${overnightTag}\n  • 登船截止：**${allAboardStr}** | 离港：${depStr}`,
        kr: `🚢 **${s.name}**${overnightTag}\n  • 승선 마감: **${allAboardStr}** | 출항: ${depStr}`,
      };
      return perShipText[lang] || perShipText.en;
    });

    const footers = {
      vi: `\n• Thời tiết hiện tại: ${weather}.\n⚠️ Quý khách nhớ có mặt tại cầu tàu trước giờ All Aboard tối thiểu 30–60 phút!`,
      en: `\n• Current weather: ${weather}.\n⚠️ Please return to the terminal at least 30–60 minutes before All Aboard!`,
      zh: `\n• 当前天气：${weather}。\n⚠️ 请务必至少提前 30–60 分钟返回码头！`,
      kr: `\n• 현재 날씨: ${weather}.\n⚠️ 최소 30~60분 전에는 터미널로 복귀해 주세요!`,
    };

    return {
      text: `${shipLines.join('\n')}${footers[lang] || footers.en}`,
      source: 'cms',
    };
  }

  // 2. Wi-Fi & Shuttle combo or Wi-Fi alone
  const asksWifi = hasAny(['wifi', 'wi fi', 'mat khau', 'password', 'internet', 'mang', '密码', '无线', '와이파이', '비밀번호']);
  const asksShuttle = hasAny(['shuttle', 'trung chuyen', 'xe bus', 'xe buyt', 'mien phi', '穿梭', '班车', '셔틀', '무료 버스']);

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
      vi: `📶 **Wi-Fi Nhà ga Cảng miễn phí**:\n• Tên mạng (SSID): **${wifi.ssid}**\n• Mật khẩu: **${wifi.password}**\nBạn có thể chạm nút sao chép nhanh ngay trên thẻ Wi-Fi phía trên!`,
      en: `📶 **Free Port Terminal Wi-Fi**:\n• Network (SSID): **${wifi.ssid}**\n• Password: **${wifi.password}**\nYou can also tap the Copy button on the Wi-Fi banner right above!`,
      zh: `📶 **港口航站楼免费 Wi-Fi**：\n• 网络名称（SSID）：**${wifi.ssid}**\n• 密码：**${wifi.password}**\n您也可以直接点击上方 Wi-Fi 卡片的一键复制按钮！`,
      kr: `📶 **터미널 무료 Wi-Fi**:\n• 네트워크(SSID): **${wifi.ssid}**\n• 비밀번호: **${wifi.password}**\n위 Wi-Fi 배너의 복사 버튼을 눌러 바로 복사할 수 있습니다!`,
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

  // 3. Taxi fares
  if (
    hasAny([
      'taxi', 'gia cuoc', 'nha trang', 'cam ranh', 'di chuyen', 'bao nhieu tien',
      'fare', 'cab', 'transport', 'how much',
      '出租车', '打车', '价格', '多少钱', '芽庄',
      '택시', '요금', '냐짱', '얼마',
    ])
  ) {
    const lines = taxiFares.map(
      (t) =>
        `• **${localizeTaxiCompany(t.company, lang)}** (${t.hotline}): Nha Trang ${localizeTaxiFare(t.fixedNhaTrang, lang)} | Cam Ranh ${localizeTaxiFare(t.fixedCamRanhCity, lang)}`
    );
    const headers = {
      vi: '🚕 **Bảng giá Taxi niêm yết chính hãng tại Cảng**:',
      en: '🚕 **Official Listed Taxi Fares at CRIP**:',
      zh: '🚕 **金兰国际港官方公示出租车价目**：',
      kr: '🚕 **깜라인 국제항 공식 지정 택시 요금**:',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}`,
      source: 'cms',
    };
  }

  // 4. Tour Bus / Excursion
  if (hasAny(['tour', 'doan', 'excursion', 'bai do xe', '岸上游', '跟团', '투어', '단체'])) {
    return {
      text: `🚌 **${pickLocalized(tourBus.title, lang)}**\n${pickLocalized(tourBus.description, lang)}`,
      source: 'cms',
    };
  }

  // 5. Itineraries / Food / Sightseeing / Places
  if (
    hasAny([
      'lich trinh', 'an gi', 'an uong', 'choi gi', 'tham quan', 'bai dai', 'chua', 'ponagar', 'cho dam', 'tam bun', 'gan cang',
      'itinerary', 'food', 'eat', 'restaurant', 'beach', 'places', 'visit', 'sightseeing', 'near the port', 'things to do',
      '行程', '美食', '景点', '好玩', '海滩', '吃什么', '附近',
      '일정', '맛집', '명소', '관광', '해변', '추천', '근처',
    ])
  ) {
    const lines = itineraries.map(
      (it) =>
        `• **${pickLocalized(it.title, lang)}**\n  ⏰ ${pickLocalized(it.safeReturnNotice, lang)}`
    );
    const headers = {
      vi: '🗺️ **Gợi ý lịch trình khám phá Cam Ranh – Nha Trang từ Cảng**:',
      en: '🗺️ **Recommended Cam Ranh – Nha Trang Itineraries from the Port**:',
      zh: '🗺️ **金兰 – 芽庄精选推荐行程**：',
      kr: '🗺️ **깜라인 – 냐짱 추천 관광 일정**:',
    };
    const footers = {
      vi: '\n💡 Xem chi tiết các điểm dừng tại Tab **Lịch trình** ở thanh menu phía trên.',
      en: '\n💡 Open the **Itineraries** tab above for full stops and timings.',
      zh: '\n💡 点击上方 **推荐行程** 标签可查看完整景点与时间安排。',
      kr: '\n💡 상단 **추천 일정** 탭에서 세부 경유지와 소요 시간을 확인하세요.',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}${footers[lang] || footers.en}`,
      source: 'cms',
    };
  }

  // 6. Terminal Map / POIs (ATM, SIM, Medical, WC, Duty-free)
  if (
    hasAny([
      'ban do', 'tien ich', 'atm', 'sim', '4g', 'y te', 'wc', 've sinh', 'nha ve sinh', 'mien thue', 'dac san',
      'map', 'facility', 'facilities', 'restroom', 'toilet', 'medical', 'doctor', 'sim card', 'souvenir',
      '地图', '洗手间', '卫生间', '医疗', '流量卡', '取款机', '特产',
      '지도', '화장실', '의료', '유심', '환전소', '면세점', '편의시설',
    ])
  ) {
    const lines = mapPois.map(
      (p) => `• **${pickLocalized(p.name, lang)}**: ${pickLocalized(p.description, lang)}`
    );
    const headers = {
      vi: '📍 **Các tiện ích ngay tại Nhà ga Cảng Quốc tế Cam Ranh**:',
      en: '📍 **Facilities inside Cam Ranh International Port Terminal**:',
      zh: '📍 **金兰国际港航站楼内便利设施**：',
      kr: '📍 **깜라인 국제항 여객 터미널 내 편의시설**:',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}`,
      source: 'cms',
    };
  }

  // 7. Currency exchange rates
  if (hasAny(['ty gia', 'doi tien', 'usd', 'cny', 'krw', 'vnd', 'currency', 'exchange', 'rate', '汇率', '换钱', '환율', '환전'])) {
    const replies = {
      vi: `💱 **Tỷ giá tham khảo ngoại tuyến**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\nBạn có thể tính nhanh ở Tab **Đổi tiền** phía trên.`,
      en: `💱 **Offline Reference Exchange Rates**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\nUse the **Currency** tab above for instant conversion.`,
      zh: `💱 **离线参考汇率**：\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n可点击上方 **汇率换算** 标签快速计算。`,
      kr: `💱 **오프라인 참고 환율**:\n• 1 USD ≈ **${formatRateValue(rates.USD, lang)}**\n• 1 CNY ≈ **${formatRateValue(rates.CNY, lang)}**\n• 1 KRW ≈ **${formatRateValue(rates.KRW, lang)}**\n상단 **환율 계산** 탭에서 바로 계산할 수 있습니다.`,
    };
    return { text: replies[lang] || replies.en, source: 'cms' };
  }

  // 8. Emergency SOS / Hotlines / Lost
  if (
    hasAny([
      'sos', 'khan cap', 'cap cuu', 'canh sat', 'an ninh', 'hotline', 'lac duong', 'mat do', 'ho tro',
      'emergency', 'police', 'ambulance', 'security', 'help', 'lost',
      '紧急', '求救', '报警', '急救', '热线', '迷路', '丢失',
      '긴급', '경찰', '구급', '보안', '핫라인', '분실', '도움',
    ])
  ) {
    const lines = contacts.map((c) => `• **${pickLocalized(c.role, lang)}**: ${c.phone}`);
    const headers = {
      vi: '🆘 **Đường dây nóng khẩn cấp 24/7** (Quốc gia: 113 Cảnh sát | 114 Cứu hỏa | 115 Cấp cứu):',
      en: '🆘 **24/7 Emergency Hotlines** (Vietnam National: 113 Police | 114 Fire | 115 Medical):',
      zh: '🆘 **24小时紧急救援热线**（越南全国：113 报警 | 114 火警 | 115 急救）：',
      kr: '🆘 **24시간 긴급 구조 연락처** (베트남 국가: 113 경찰 | 114 소방 | 115 구급):',
    };
    return {
      text: `${headers[lang] || headers.en}\n${lines.join('\n')}`,
      source: 'cms',
    };
  }

  return null;
}

/**
 * Local / Offline matching engine (Admin-trained Knowledge Base first, then live CRIP CMS intents)
 */
export function answerLocally(message, config, lang = 'vi', noMatchFallback = '') {
  const normalized = normalizeQuery(message);
  const knowledgeBase = Array.isArray(config?.chatbot?.knowledgeBase)
    ? config.chatbot.knowledgeBase
    : [];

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

  if (bestItem && bestScore >= 5) {
    return {
      text: pickLocalized(bestItem.answer, lang),
      source: 'trained',
      citations: [],
    };
  }

  // 2. Match live CMS data (Ship, Wi-Fi, Shuttle, Taxi, POIs, Itineraries, Currency, SOS)
  const cmsMatch = matchLiveCmsIntent(normalized, config || {}, lang);
  if (cmsMatch) {
    return { ...cmsMatch, citations: [] };
  }

  // 3. Lower-threshold KB match before generic fallback
  if (bestItem && bestScore >= 3) {
    return {
      text: pickLocalized(bestItem.answer, lang),
      source: 'trained',
      citations: [],
    };
  }

  return {
    text: noMatchFallback,
    source: 'cms',
    citations: [],
  };
}

/**
 * Build a sanitized public context snapshot to send to /api/chat
 * (strictly excludes adminAuth, safetyReports, feedbacks).
 */
function buildPublicContext(config = {}) {
  return {
    ship: config.ship,
    ships: getActiveShips(config),
    emergencyAlert: config.emergencyAlert,
    wifi: config.wifi,
    logistics: config.logistics,
    taxiFares: config.taxiFares,
    mapPois: config.mapPois,
    itineraries: config.itineraries,
    currencyRates: config.currencyRates,
    emergencyContacts: config.emergencyContacts,
    chatbot: config.chatbot,
  };
}

/**
 * Main Chatbot entry point:
 * 1) If online, calls Vercel Serverless Function /api/chat (Gemini + Google Search Grounding + Admin KB + Live CMS)
 * 2) If offline, in local Vite dev without serverless API, or GEMINI_API_KEY not set, seamlessly falls back to local Admin-trained + CMS engine
 */
export async function askChatbot({ message, history = [], lang = 'vi', config = {}, noMatchFallback = '' }) {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;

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
          };
        }
      }
    } catch {
      // Network error, timeout, or local Vite dev without /api/chat -> fall back cleanly
    }
  }

  return answerLocally(message, config, lang, noMatchFallback);
}
