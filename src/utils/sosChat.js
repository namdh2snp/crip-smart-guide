/**
 * SOS Live Chat Data Layer (v2: Multi-Passenger Triage, Staff Assignment, Cooldown & Quick Replies)
 *
 * Dual-mode architecture:
 * - Primary: Dedicated Supabase tables `public.sos_chat_sessions` & `public.sos_chat_messages` + Realtime
 * - Seamless Zero-Setup Fallback: Stores sessions inside `app_config (id = 1).sosChatSessions`
 *   if the admin has not yet executed `supabase/sos_chat.sql` — plus safe column fallback if v1 SQL
 *   tables exist without the v2 `priority`/`assigned_to` columns yet.
 */

import { supabase, getConfig, saveConfig } from './storage';

const SESSION_ID_KEY = 'CRIP_SOS_CHAT_SESSION_ID';
const PASSENGER_LABEL_KEY = 'CRIP_SOS_PASSENGER_LABEL';
const LAST_DISCORD_NOTIFY_KEY = 'CRIP_SOS_LAST_DISCORD_NOTIFY_MS';
const ADMIN_STAFF_NAME_KEY = 'CRIP_ADMIN_SOS_STAFF_NAME';
const DISCORD_COOLDOWN_MS = 25 * 1000; // Prevent Discord channel flooding on rapid bursts

let dedicatedTablesAvailable = null; // null = unknown, true = yes, false = fallback

export const PRIORITY_RANK = {
  urgent: 3,
  high: 2,
  normal: 1,
};

/**
 * 6 One-Tap 4-Language Canned Quick Replies for Port Duty Officers
 * Enables 1 staff member to reply accurately to 10-15 passengers/minute with zero AI latency.
 */
export const ADMIN_QUICK_REPLIES = [
  {
    id: 'qr-dispatch',
    shortLabel: 'Nhân viên đang tới (5p)',
    text: {
      vi: 'Trực ban Cảng đã tiếp nhận thông tin. Nhân viên an ninh đang di chuyển tới hỗ trợ bạn trong khoảng 5 phút, vui lòng giữ nguyên vị trí.',
      en: 'Port Duty Officer has received your request. Security staff are on their way to assist you within 5 minutes — please stay where you are.',
      zh: '港口值班室已收到您的求助。安全人员正在赶往协助，预计5分钟内到达，请您留在原地等候。',
      kr: '항구 당직실에서 요청을 접수했습니다. 보안 직원이 5분 내로 도착하여 도와드릴 예정이니 현재 위치에서 잠시 기다려 주세요.',
    },
  },
  {
    id: 'qr-gps',
    shortLabel: 'Đề nghị gửi GPS 📍',
    text: {
      vi: 'Vui lòng bấm nút định vị GPS 📍 ngay trên khung chat để gửi vị trí chính xác, chúng tôi sẽ điều xe/nhân viên tới đón ngay.',
      en: 'Please tap the GPS button 📍 on the chat bar to share your exact location so we can dispatch staff or a vehicle to assist you immediately.',
      zh: '请点击聊天栏中的定位按钮 📍 发送您的准确GPS位置，我们将立即派员或派车前往协助。',
      kr: '정확한 위치 확인을 위해 채팅창의 GPS 버튼 📍을 눌러 현재 위치를 보내주시면 즉시 직원이나 차량을 보내드리겠습니다.',
    },
  },
  {
    id: 'qr-shuttle',
    shortLabel: 'Hướng dẫn xe Shuttle (15p)',
    text: {
      vi: 'Xe Shuttle Bus miễn phí chạy liên tục mỗi 15 phút giữa Cầu tàu và Cổng kiểm soát số 2. Quý khách vui lòng đứng đợi tại khu nhà chờ có mái che.',
      en: 'The free Port Shuttle Bus runs every 15 minutes between the Cruise Berth and Security Gate 2. Please wait under the covered shuttle shelter.',
      zh: '港口免费穿梭巴士每15分钟往返于码头泊位与2号安检门之间。请在有遮阳棚的候车区稍候。',
      kr: '무료 항구 셔틀버스가 선석과 제2검문소 사이를 15분 간격으로 운행합니다. 지붕이 있는 셔틀 승차장에서 잠시 대기해 주세요.',
    },
  },
  {
    id: 'qr-return-route',
    shortLabel: 'Thẻ về cảng & tuyến chuẩn',
    text: {
      vi: 'Quý khách hãy mở thẻ "ĐƯA TÔI VỀ CẢNG" (nút SOS màu đỏ) đưa cho tài xế taxi và yêu cầu đi đúng tuyến chuẩn vào Bán đảo Cam Ranh.',
      en: 'Please tap the red SOS button to show the "TAKE ME BACK TO PORT" driver card to your taxi driver and ask them to follow the official Cam Ranh Peninsula access route.',
      zh: '请点击红色SOS按钮向出租车司机出示“送我回金兰国际港”卡片，并请司机沿金兰半岛官方进港路线直达港口。',
      kr: '빨간색 SOS 버튼을 눌러 기사님께 "깜라인 국제항 복귀 카드"를 보여주시고 공식 반도 진입 도로로 이동해 달라고 요청하세요.',
    },
  },
  {
    id: 'qr-medical',
    shortLabel: 'Hỗ trợ Y tế 24/7',
    text: {
      vi: 'Bộ phận Y tế Cảng đã được thông báo và sẵn sàng hỗ trợ. Nếu tình huống nguy kịch, vui lòng gọi ngay Cấp cứu 115 hoặc Trực ban Cảng 24/7.',
      en: 'Port Medical Staff have been alerted and are ready to assist you. For life-threatening emergencies, please call 115 (Ambulance) or our 24/7 Port Hotline immediately.',
      zh: '港口医疗组已收到通知并准备协助。如遇危及生命的紧急情况，请立即拨打115急救电话或港口24小时热线。',
      kr: '항구 의료팀에 즉시 전달되었습니다. 생명이 위급한 상황이라면 지체 없이 115(구급) 또는 24시간 항구 핫라인으로 전화해 주세요.',
    },
  },
  {
    id: 'qr-safe',
    shortLabel: 'Xác nhận đã an toàn',
    text: {
      vi: 'Cảm ơn quý khách đã liên hệ Cảng Quốc tế Cam Ranh! Nếu cần thêm bất kỳ hỗ trợ nào, hãy nhắn lại ngay cho chúng tôi. Chúc quý khách hành trình an toàn!',
      en: 'Thank you for contacting Cam Ranh International Port! If you need any further assistance, message us anytime. Wishing you a safe and pleasant voyage!',
      zh: '感谢您联系金兰国际港！如需任何进一步协助，请随时再次留言。祝您旅途愉快平安！',
      kr: '깜라인 국제항에 문의해 주셔서 감사합니다! 추가 도움이 필요하시면 언제든 다시 메시지를 보내주세요. 안전하고 즐거운 여행 되세요!',
    },
  },
];

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

function isMissingColumnError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return code === '42703' || code === 'PGRST204' || msg.includes('column');
}

/**
 * Automatic 4-language SOS priority triage ('urgent' | 'high' | 'normal')
 */
export function classifySosPriority(text = '') {
  const raw = String(text || '').toLowerCase();
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

  const urgentTerms = [
    'y te', 'cap cuu', 'ngat', 'tai nan', 'chay mau', 'dau tim', 'kho tho', 'cong an', 'canh sat',
    'nguy hiem', 'bi danh', 'cuop', 'lac tre', 'lac mat', 'that lac nguoi', 'mat tich', 'khan cap',
    'medical', 'ambulance', 'doctor', 'faint', 'unconscious', 'bleed', 'injury', 'hurt', 'heart',
    'accident', 'police', 'danger', 'threat', 'assault', 'robbed', 'missing', 'lost child', 'urgent', 'emergency',
    '急救', '医疗', '医生', '晕倒', '受伤', '流血', '事故', '警察', '报警', '危险', '抢劫', '走失', '失踪', '紧急',
    '응급', '의료', '구급', '의사', '기절', '부상', '출혈', '사고', '경찰', '위험', '미아', '실종', '긴급',
  ];

  if (urgentTerms.some((term) => raw.includes(term) || ascii.includes(term))) {
    return 'urgent';
  }

  const highTerms = [
    'lo xe', 'tre tau', 've tau gap', 'all aboard', 'shuttle', 'taxi', 'chat chem', 'lua dao',
    'mat ho chieu', 'ho chieu', 'lac duong', 'bo quen',
    'missed', 'late', 'return to ship', 'scam', 'overcharge', 'passport', 'lost', 'stranded',
    '错过', '巴士', '回船', '出租车', '宰客', '护照', '迷路', '丢了',
    '놓쳤', '셔틀', '배로', '택시', '바가지', '여권', '길을', '분실',
  ];

  if (highTerms.some((term) => raw.includes(term) || ascii.includes(term))) {
    return 'high';
  }

  return 'normal';
}

export function escalatePriority(currentPriority = 'normal', incomingPriority = 'normal') {
  const curRank = PRIORITY_RANK[currentPriority] || 1;
  const incRank = PRIORITY_RANK[incomingPriority] || 1;
  return incRank > curRank ? incomingPriority : currentPriority || 'normal';
}

/**
 * Sort sessions for high-concurrency port operations:
 * Open urgent -> Open high -> Unread -> Most recent -> Resolved at bottom
 */
export function sortSosSessionsForTriage(sessions = []) {
  return [...sessions].sort((a, b) => {
    const aResolved = a.status === 'resolved' ? 1 : 0;
    const bResolved = b.status === 'resolved' ? 1 : 0;
    if (aResolved !== bResolved) return aResolved - bResolved;

    const aPri = PRIORITY_RANK[a.priority] || 1;
    const bPri = PRIORITY_RANK[b.priority] || 1;
    if (aPri !== bPri) return bPri - aPri;

    const aUnread = Number(a.unread_admin) > 0 ? 1 : 0;
    const bUnread = Number(b.unread_admin) > 0 ? 1 : 0;
    if (aUnread !== bUnread) return bUnread - aUnread;

    return new Date(b.last_message_at || 0).getTime() - new Date(a.last_message_at || 0).getTime();
  });
}

/**
 * Web Audio API alert chime for Admin Tab 8 duty desk (no external MP3 needed, works offline)
 */
export function playAdminAlertSound(priority = 'normal') {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes =
      priority === 'urgent'
        ? [
            { freq: 880, start: 0, dur: 0.14 },
            { freq: 1175, start: 0.16, dur: 0.14 },
            { freq: 880, start: 0.34, dur: 0.14 },
            { freq: 1175, start: 0.5, dur: 0.22 },
          ]
        : [
            { freq: 660, start: 0, dur: 0.12 },
            { freq: 880, start: 0.14, dur: 0.18 },
          ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = priority === 'urgent' ? 'triangle' : 'sine';
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + n.start);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + n.start);
      osc.stop(ctx.currentTime + n.start + n.dur + 0.02);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // Ignore autoplay restriction until user interacts with admin tab
  }
}

export function getSavedAdminStaffName() {
  try {
    return localStorage.getItem(ADMIN_STAFF_NAME_KEY) || 'Trực ban Cảng';
  } catch {
    return 'Trực ban Cảng';
  }
}

export function saveAdminStaffName(name = '') {
  try {
    localStorage.setItem(ADMIN_STAFF_NAME_KEY, String(name || '').trim() || 'Trực ban Cảng');
  } catch {
    // Ignore
  }
}

/**
 * Get or create persistent anonymous session ID for this passenger device
 */
export function getOrCreatePassengerSessionId() {
  try {
    let id = localStorage.getItem(SESSION_ID_KEY);
    if (!id) {
      id = `sos_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem(SESSION_ID_KEY, id);
    }
    return id;
  } catch {
    return `sos_${Date.now().toString(36)}`;
  }
}

export function getSavedPassengerLabel() {
  try {
    return localStorage.getItem(PASSENGER_LABEL_KEY) || '';
  } catch {
    return '';
  }
}

export function savePassengerLabel(label = '') {
  try {
    localStorage.setItem(PASSENGER_LABEL_KEY, String(label || '').trim());
  } catch {
    // Ignore storage errors
  }
}

/**
 * Anti-spam cooldown helper: allow immediate Discord alert for urgent messages or after 25s cooldown
 */
function shouldSendDiscordNow(priority) {
  if (priority === 'urgent') return true;
  try {
    const lastMs = Number(localStorage.getItem(LAST_DISCORD_NOTIFY_KEY) || 0);
    const now = Date.now();
    if (!lastMs || now - lastMs >= DISCORD_COOLDOWN_MS) {
      localStorage.setItem(LAST_DISCORD_NOTIFY_KEY, String(now));
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

/**
 * Detect whether dedicated sos_chat_sessions table is ready on Supabase
 */
export async function checkDedicatedTables() {
  if (dedicatedTablesAvailable !== null) return dedicatedTablesAvailable;
  try {
    const { error } = await supabase
      .from('sos_chat_sessions')
      .select('id')
      .limit(1);
    if (error) {
      if (isMissingTableError(error) || String(error.code || '') === '42501' || Number(error.status) === 401 || Number(error.status) === 403) {
        dedicatedTablesAvailable = false;
      }
      return false;
    }
    dedicatedTablesAvailable = true;
    return true;
  } catch {
    // Network/offline -> fallback
  }
  return false;
}

export function getSosChatStorageMode() {
  if (dedicatedTablesAvailable === true) return 'dedicated';
  if (dedicatedTablesAvailable === false) return 'app_config';
  return 'checking';
}

export function normalizeWhatsAppDigits(raw = '') {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 11) {
    digits = `84${digits.slice(1)}`;
  }
  return digits;
}

export function normalizeZaloDigits(raw = '') {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('84') && digits.length >= 10) {
    digits = `0${digits.slice(2)}`;
  }
  return digits;
}

export function buildSosForwardText({ text, shipName, gps, lang = 'en' }) {
  const parts = [];
  const headerByLang = {
    vi: '[SOS - Cảng Quốc tế Cam Ranh]',
    en: '[SOS - Cam Ranh International Port]',
    zh: '[SOS - 金兰国际港紧急求助]',
    kr: '[SOS - 깜라인 국제항 긴급 도움 요청]',
  };
  parts.push(headerByLang[lang] || headerByLang.en);
  if (shipName) parts.push(`Ship: ${shipName}`);
  if (text && text.trim()) parts.push(text.trim());
  if (gps && gps.lat && gps.lng) {
    parts.push(`GPS: https://www.google.com/maps?q=${gps.lat},${gps.lng}`);
  }
  return parts.join('\n');
}

export function buildWhatsAppDirectUrl(phone, payload) {
  const digits = normalizeWhatsAppDigits(phone);
  if (!digits) return '';
  const msg = buildSosForwardText(payload);
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function buildZaloDirectUrl(phone) {
  const digits = normalizeZaloDigits(phone);
  if (!digits) return '';
  return `https://zalo.me/${digits}`;
}

export async function triggerSosNotifyApi(payload) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, discordSent: false, translatedText: '', reason: 'Offline' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const resp = await fetch('/api/sos-notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        origin: typeof window !== 'undefined' ? window.location.origin : '',
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    const contentType = resp.headers.get('content-type') || '';
    if (resp.ok && contentType.includes('application/json')) {
      return await resp.json();
    }
    return { ok: false, discordSent: false, translatedText: '', reason: `HTTP ${resp.status}` };
  } catch (err) {
    return {
      ok: false,
      discordSent: false,
      translatedText: '',
      reason: err?.message || 'Network error',
    };
  }
}

/* ============================================================================
 * FALLBACK STORAGE HELPERS (app_config.sosChatSessions)
 * ========================================================================== */

function getFallbackSessionsFromConfig(configObj) {
  const cfg = configObj || getConfig();
  return Array.isArray(cfg?.sosChatSessions) ? cfg.sosChatSessions : [];
}

async function upsertFallbackSessionAndMessage({
  sessionId,
  sender,
  senderName = '',
  text,
  translatedText = '',
  gps = null,
  shipName = '',
  language = 'en',
  passengerLabel = '',
  priority = 'normal',
  assignedTo = '',
}) {
  const current = getConfig();
  const existing = getFallbackSessionsFromConfig(current);
  const nowIso = new Date().toISOString();

  const newMsg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    session_id: sessionId,
    sender,
    sender_name: senderName || '',
    text,
    translated_text: translatedText,
    gps: gps || null,
    created_at: nowIso,
  };

  let found = false;
  const updated = existing.map((sess) => {
    if (sess.id !== sessionId) return sess;
    found = true;
    const msgs = [...(Array.isArray(sess.messages) ? sess.messages : []), newMsg].slice(-50);
    return {
      ...sess,
      ship_name: shipName || sess.ship_name || '',
      language: language || sess.language || 'en',
      passenger_label: passengerLabel || sess.passenger_label || '',
      status: sender === 'passenger' ? 'open' : sess.status || 'open',
      priority:
        sender === 'passenger'
          ? escalatePriority(sess.priority || 'normal', priority)
          : sess.priority || 'normal',
      assigned_to: assignedTo || sess.assigned_to || '',
      unread_admin: sender === 'passenger' ? (Number(sess.unread_admin) || 0) + 1 : 0,
      last_message: text,
      last_message_at: nowIso,
      messages: msgs,
    };
  });

  if (!found) {
    updated.unshift({
      id: sessionId,
      ship_name: shipName || '',
      language: language || 'en',
      passenger_label: passengerLabel || '',
      status: 'open',
      priority: priority || 'normal',
      assigned_to: assignedTo || '',
      unread_admin: sender === 'passenger' ? 1 : 0,
      last_message: text,
      last_message_at: nowIso,
      created_at: nowIso,
      messages: [newMsg],
    });
  }

  const sorted = sortSosSessionsForTriage(updated);
  await saveConfig({
    ...current,
    sosChatSessions: sorted.slice(0, 40),
  });
  return newMsg;
}

/* ============================================================================
 * PUBLIC API: PASSENGER & ADMIN CHAT OPERATIONS
 * ========================================================================== */

export async function fetchSessionMeta(sessionId, fallbackConfig = null) {
  if (!sessionId) return null;
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { data, error } = await supabase
      .from('sos_chat_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle();
    if (!error && data) return data;
  }
  const sessions = getFallbackSessionsFromConfig(fallbackConfig);
  return sessions.find((s) => s.id === sessionId) || null;
}

export async function fetchSessionMessages(sessionId, fallbackConfig = null) {
  if (!sessionId) return [];
  const useDedicated = await checkDedicatedTables();

  if (useDedicated) {
    const { data, error } = await supabase
      .from('sos_chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(100);
    if (!error && Array.isArray(data)) {
      return data;
    }
  }

  const sessions = getFallbackSessionsFromConfig(fallbackConfig);
  const found = sessions.find((s) => s.id === sessionId);
  return Array.isArray(found?.messages) ? found.messages : [];
}

const CLIENT_GOOGLE_TL = {
  vi: 'vi',
  en: 'en',
  zh: 'zh-CN',
  kr: 'ko',
  ko: 'ko',
};

export function detectEffectiveLanguage(text = '', fallbackLang = 'en') {
  const raw = String(text || '');
  if (/[\uAC00-\uD7AF]/.test(raw)) return 'kr';
  if (/[\u4E00-\u9FFF]/.test(raw)) return 'zh';
  const norm = String(fallbackLang || 'en').trim().toLowerCase();
  if (norm === 'ko') return 'kr';
  return norm || 'en';
}

/**
 * Translate SOS chat message reliably:
 * 1) Calls Vercel serverless `/api/sos-notify` (Gemini -> Google GTX -> MyMemory)
 * 2) Falls back to client-side Google GTX if `/api/sos-notify` returns empty (e.g. local dev / transient failure)
 */
export async function translateSosText(text, targetLang, sourceLang = 'auto') {
  const clean = String(text || '').trim();
  const target = String(targetLang || '').trim().toLowerCase();
  if (!clean || !target) return '';
  if (typeof navigator !== 'undefined' && !navigator.onLine) return '';

  // 1. Server API (primary)
  const apiRes = await triggerSosNotifyApi({
    mode: 'translate',
    text: clean,
    targetLang: target,
    sourceLang,
  });
  if (apiRes?.translatedText && String(apiRes.translatedText).trim()) {
    return String(apiRes.translatedText).trim();
  }

  // 2. Direct client-side Google GTX fallback (zero key, CORS-open)
  try {
    const tl = CLIENT_GOOGLE_TL[target] || 'en';
    const sl =
      sourceLang && sourceLang !== 'auto'
        ? CLIENT_GOOGLE_TL[String(sourceLang).toLowerCase()] || 'auto'
        : 'auto';
    if (sl !== 'auto' && sl === tl) return '';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(clean)}`;
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return '';
    const data = await resp.json();
    const segments = Array.isArray(data?.[0]) ? data[0] : [];
    const out = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    return out;
  } catch {
    return '';
  }
}

/**
 * Send a passenger SOS message -> triage priority -> cooldown-aware Discord notify -> persist Realtime
 */
export async function sendPassengerSosMessage({
  sessionId,
  text,
  shipName = '',
  language = 'en',
  passengerLabel = '',
  gps = null,
  discordNotifyEnabled = true,
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false };

  const effectiveLang = detectEffectiveLanguage(cleanText, language);
  const detectedPriority = classifySosPriority(cleanText);
  const allowDiscord = discordNotifyEnabled && shouldSendDiscordNow(detectedPriority);

  const notifyRes = await triggerSosNotifyApi({
    mode: 'notify',
    sessionId,
    text: cleanText,
    shipName,
    language: effectiveLang,
    passengerLabel,
    priority: detectedPriority,
    gps,
    discordNotifyEnabled: allowDiscord,
  });

  let translatedText = notifyRes?.translatedText || '';
  if (!translatedText && effectiveLang !== 'vi') {
    translatedText = await translateSosText(cleanText, 'vi', effectiveLang);
  }
  const useDedicated = await checkDedicatedTables();
  const nowIso = new Date().toISOString();

  if (useDedicated) {
    try {
      const { data: existingSession } = await supabase
        .from('sos_chat_sessions')
        .select('*')
        .eq('id', sessionId)
        .maybeSingle();

      const nextUnread = (Number(existingSession?.unread_admin) || 0) + 1;
      const nextPriority = escalatePriority(existingSession?.priority || 'normal', detectedPriority);

      const basePayload = {
        id: sessionId,
        ship_name: shipName || existingSession?.ship_name || '',
        language: effectiveLang || existingSession?.language || 'en',
        passenger_label: passengerLabel || existingSession?.passenger_label || '',
        status: 'open',
        unread_admin: nextUnread,
        last_message: cleanText,
        last_message_at: nowIso,
      };

      let { error: upsertErr } = await supabase
        .from('sos_chat_sessions')
        .upsert({ ...basePayload, priority: nextPriority }, { onConflict: 'id' });

      // Backward compatibility if DB still has v1 schema without priority column
      if (upsertErr && isMissingColumnError(upsertErr)) {
        await supabase.from('sos_chat_sessions').upsert(basePayload, { onConflict: 'id' });
      }

      const { data: inserted, error: msgErr } = await supabase
        .from('sos_chat_messages')
        .insert({
          session_id: sessionId,
          sender: 'passenger',
          text: cleanText,
          translated_text: translatedText,
          gps: gps || null,
        })
        .select('*')
        .single();

      if (!msgErr && inserted) {
        return { ok: true, message: inserted, priority: nextPriority, notify: notifyRes };
      }
    } catch {
      // Fall through to app_config fallback
    }
  }

  const fallbackMsg = await upsertFallbackSessionAndMessage({
    sessionId,
    sender: 'passenger',
    text: cleanText,
    translatedText,
    gps,
    shipName,
    language: effectiveLang,
    passengerLabel,
    priority: detectedPriority,
  });
  return { ok: true, message: fallbackMsg, priority: detectedPriority, notify: notifyRes };
}

/**
 * Send an Admin/Staff reply (supports direct pre-translated quick replies OR resilient auto-translation)
 */
export async function sendAdminSosReply({
  sessionId,
  text,
  presetTranslatedText = '',
  passengerLang = 'en',
  autoTranslate = true,
  staffName = '',
  senderName = '',
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText || !sessionId) return { ok: false };

  const effectiveSenderName = String(senderName || staffName || 'Trực ban Cảng').trim();
  const targetLang = String(passengerLang || 'en').trim().toLowerCase();

  let translatedText = String(presetTranslatedText || '').trim();
  if (!translatedText && autoTranslate && targetLang && targetLang !== 'vi') {
    translatedText = await translateSosText(cleanText, targetLang, 'vi');
  }

  const useDedicated = await checkDedicatedTables();
  const nowIso = new Date().toISOString();

  if (useDedicated) {
    try {
      const baseUpdate = {
        unread_admin: 0,
        last_message: cleanText,
        last_message_at: nowIso,
      };
      const withAssign = staffName ? { ...baseUpdate, assigned_to: staffName } : baseUpdate;

      const { error: updErr } = await supabase
        .from('sos_chat_sessions')
        .update(withAssign)
        .eq('id', sessionId);

      if (updErr && isMissingColumnError(updErr)) {
        await supabase.from('sos_chat_sessions').update(baseUpdate).eq('id', sessionId);
      }

      const baseMsg = {
        session_id: sessionId,
        sender: 'admin',
        text: cleanText,
        translated_text: translatedText,
      };

      let { data: inserted, error: msgErr } = await supabase
        .from('sos_chat_messages')
        .insert({ ...baseMsg, sender_name: effectiveSenderName })
        .select('*')
        .single();

      // Backward compatibility if DB hasn't added sender_name column yet
      if (msgErr && isMissingColumnError(msgErr)) {
        const retry = await supabase
          .from('sos_chat_messages')
          .insert(baseMsg)
          .select('*')
          .single();
        inserted = retry.data ? { ...retry.data, sender_name: effectiveSenderName } : null;
        msgErr = retry.error;
      }

      if (!msgErr && inserted) {
        return { ok: true, message: inserted };
      }
    } catch {
      // Fallback below
    }
  }

  const fallbackMsg = await upsertFallbackSessionAndMessage({
    sessionId,
    sender: 'admin',
    senderName: effectiveSenderName,
    text: cleanText,
    translatedText,
    assignedTo: staffName,
  });
  return { ok: true, message: fallbackMsg };
}

export async function fetchAllSosSessions(fallbackConfig = null) {
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { data, error } = await supabase
      .from('sos_chat_sessions')
      .select('*')
      .order('last_message_at', { ascending: false })
      .limit(100);
    if (!error && Array.isArray(data)) {
      return sortSosSessionsForTriage(data);
    }
  }
  return sortSosSessionsForTriage(getFallbackSessionsFromConfig(fallbackConfig));
}

export async function updateSosSessionStatus(sessionId, updates = {}) {
  if (!sessionId) return;
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { error } = await supabase
      .from('sos_chat_sessions')
      .update(updates)
      .eq('id', sessionId);

    if (!error) return;
    if (isMissingColumnError(error)) {
      // Strip v2 columns if DB hasn't been migrated yet
      const { priority, assigned_to, ...safeUpdates } = updates;
      if (Object.keys(safeUpdates).length > 0) {
        await supabase.from('sos_chat_sessions').update(safeUpdates).eq('id', sessionId);
      }
      return;
    }
  }

  const current = getConfig();
  const nextSessions = getFallbackSessionsFromConfig(current).map((s) =>
    s.id === sessionId ? { ...s, ...updates } : s
  );
  await saveConfig({ ...current, sosChatSessions: nextSessions });
}

export async function deleteSosSession(sessionId) {
  if (!sessionId) return;
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { error } = await supabase
      .from('sos_chat_sessions')
      .delete()
      .eq('id', sessionId);
    if (!error) return;
  }

  const current = getConfig();
  const nextSessions = getFallbackSessionsFromConfig(current).filter((s) => s.id !== sessionId);
  await saveConfig({ ...current, sosChatSessions: nextSessions });
}

export function subscribeSessionMessages(sessionId, onChange) {
  if (!sessionId) return () => {};
  let channel = null;
  const channelName = `sos-chat-msg-${sessionId}-${Math.random().toString(36).slice(2, 7)}`;

  checkDedicatedTables().then((useDedicated) => {
    if (!useDedicated) return;
    channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sos_chat_messages',
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          if (onChange) onChange();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'sos_chat_sessions',
          filter: `id=eq.${sessionId}`,
        },
        () => {
          if (onChange) onChange();
        }
      )
      .subscribe();
  });

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
}

export function subscribeAdminSosChat(onChange) {
  let channel = null;

  checkDedicatedTables().then((useDedicated) => {
    if (!useDedicated) return;
    channel = supabase
      .channel('admin-sos-chat-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_chat_sessions' },
        (payload) => onChange && onChange('session', payload)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_chat_messages' },
        (payload) => onChange && onChange('message', payload)
      )
      .subscribe();
  });

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
}
