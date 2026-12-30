/**
 * Vercel Serverless Function: POST /api/sos-notify
 *
 * Powers Option 3 SOS Live Chat notifications & optional 2-way AI translation:
 * - Sends instant formatted alerts to Telegram (personal chat or duty group) via TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID
 * - Optionally translates passenger messages into Vietnamese (or Admin replies into EN/ZH/KR) if GEMINI_API_KEY is set
 * - Supports Admin Tab 6 live test mode ({ mode: 'test' })
 *
 * Vercel Environment Variables:
 * - TELEGRAM_BOT_TOKEN : Bot token from @BotFather
 * - TELEGRAM_CHAT_ID   : Single chat ID or comma-separated list of chat IDs (personal + group)
 * - PUBLIC_SITE_URL    : Optional public URL (e.g. https://crip-smart-guide.vercel.app) for 1-tap reply link
 * - GEMINI_API_KEY     : Optional (already used by /api/chat) for automatic 4-language translation
 */

const LANG_LABEL = {
  vi: 'Tiếng Việt (VI)',
  en: 'English (EN)',
  zh: '中文 (ZH)',
  kr: '한국어 (KR)',
};

const TARGET_LANG_NAME = {
  vi: 'Vietnamese',
  en: 'English',
  zh: 'Simplified Chinese',
  kr: 'Korean',
};

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function translateTextIfAvailable(text, targetLang) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !text || !targetLang) return '';

  const targetName = TARGET_LANG_NAME[targetLang] || 'Vietnamese';
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Translate the following cruise port passenger/staff SOS chat message accurately and concisely into ${targetName}. Return ONLY the translated text with no quotes or extra explanation:\n\n${text}`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 250,
        },
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return '';
    const data = await resp.json();
    const out = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => p?.text || '')
      .join('')
      .trim();
    return out;
  } catch {
    return '';
  }
}

function cleanEnvVal(val = '') {
  return String(val || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

async function sendTelegramHtml(htmlMessage) {
  const rawToken =
    cleanEnvVal(process.env.TELEGRAM_BOT_TOKEN) ||
    cleanEnvVal(process.env.VITE_TELEGRAM_BOT_TOKEN) ||
    cleanEnvVal(process.env.TELEGRAM_TOKEN) ||
    cleanEnvVal(process.env.TG_BOT_TOKEN);
  const token = rawToken.replace(/^bot(?=\d+:)/i, '');

  const rawChatIds =
    cleanEnvVal(process.env.TELEGRAM_CHAT_ID) ||
    cleanEnvVal(process.env.VITE_TELEGRAM_CHAT_ID) ||
    cleanEnvVal(process.env.TELEGRAM_CHAT_IDS) ||
    cleanEnvVal(process.env.TG_CHAT_ID);

  if (!token || !rawChatIds) {
    const missing = [];
    if (!token) missing.push('TELEGRAM_BOT_TOKEN');
    if (!rawChatIds) missing.push('TELEGRAM_CHAT_ID');
    const envName = process.env.VERCEL_ENV || 'unknown';
    return {
      sent: false,
      configured: false,
      reason: `Máy chủ Vercel (môi trường: ${envName}) đang thiếu biến: ${missing.join(' và ')}. Hãy kiểm tra cột Environments đã tick "${envName}" và bấm Redeploy trên Vercel.`,
    };
  }

  const chatIds = rawChatIds
    .split(/[,;\s]+/)
    .map((id) => id.trim())
    .filter(Boolean);

  if (chatIds.length === 0) {
    return {
      sent: false,
      configured: false,
      reason: 'TELEGRAM_CHAT_ID trống.',
    };
  }

  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;
  const results = [];

  for (const chatId of chatIds) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlMessage,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const json = await resp.json().catch(() => ({}));
      results.push({ chatId, ok: Boolean(resp.ok && json.ok), description: json.description || '' });
    } catch (err) {
      results.push({ chatId, ok: false, description: err?.message || 'Network error' });
    }
  }

  const successCount = results.filter((r) => r.ok).length;
  return {
    sent: successCount > 0,
    configured: true,
    successCount,
    totalCount: chatIds.length,
    reason:
      successCount > 0
        ? ''
        : results.map((r) => r.description).filter(Boolean).join('; ') || 'Telegram API error',
  };
}

function resolveSiteUrl(req, bodyOrigin) {
  if (process.env.PUBLIC_SITE_URL && process.env.PUBLIC_SITE_URL.trim()) {
    return process.env.PUBLIC_SITE_URL.trim().replace(/\/+$/, '');
  }
  if (typeof bodyOrigin === 'string' && /^https?:\/\//i.test(bodyOrigin.trim())) {
    return bodyOrigin.trim().replace(/\/+$/, '');
  }
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  const proto = req.headers?.['x-forwarded-proto'] || 'https';
  if (host) return `${proto}://${host}`;
  return '';
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const mode = body.mode || 'notify';

  // 1. Admin Tab 6 live test mode
  if (mode === 'test') {
    const siteUrl = resolveSiteUrl(req, body.origin);
    const adminLink = siteUrl ? `\n🔗 <a href="${escapeHtml(siteUrl)}/admin?tab=dataops">Mở Trang Quản trị CRIP</a>` : '';
    const testHtml = [
      '✅ <b>[CRIP SMART GUIDE — KIỂM TRA KẾT NỐI SOS]</b>',
      'Hệ thống nhận thông báo Live Chat SOS qua Telegram đã hoạt động thành công!',
      `🕒 Thời gian: ${escapeHtml(new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }))}`,
      adminLink,
    ]
      .filter(Boolean)
      .join('\n');

    const tg = await sendTelegramHtml(testHtml);
    return res.status(200).json({
      ok: tg.sent,
      telegramSent: tg.sent,
      configured: tg.configured,
      reason: tg.reason,
    });
  }

  // 2. Translation-only mode (for Admin replying in Vietnamese to EN/ZH/KR passenger)
  if (mode === 'translate') {
    const text = String(body.text || '').trim().slice(0, 1000);
    const targetLang = String(body.targetLang || 'en').trim();
    const translatedText = await translateTextIfAvailable(text, targetLang);
    return res.status(200).json({
      ok: true,
      translatedText,
    });
  }

  // 3. Passenger SOS message -> auto-translate to VI (if non-VI) + send Telegram alert
  const sessionId = String(body.sessionId || '').trim();
  const text = String(body.text || '').trim().slice(0, 1500);
  const language = String(body.language || 'en').trim();
  const shipName = String(body.shipName || '').trim();
  const passengerLabel = String(body.passengerLabel || '').trim();
  const rawPriority = String(body.priority || 'normal').trim().toLowerCase();
  const priority = ['urgent', 'high', 'normal'].includes(rawPriority) ? rawPriority : 'normal';
  const gps = body.gps && typeof body.gps === 'object' ? body.gps : null;
  const shouldNotifyTelegram = body.telegramNotifyEnabled !== false;

  if (!text) {
    return res.status(400).json({ ok: false, error: 'Missing message text' });
  }

  let translatedText = '';
  if (language !== 'vi') {
    translatedText = await translateTextIfAvailable(text, 'vi');
  }

  let telegramResult = { sent: false, configured: false, reason: 'Cooldown or disabled' };
  if (shouldNotifyTelegram) {
    const siteUrl = resolveSiteUrl(req, body.origin);
    const replyUrl =
      siteUrl && sessionId
        ? `${siteUrl}/admin?tab=dataops&session=${encodeURIComponent(sessionId)}`
        : siteUrl
        ? `${siteUrl}/admin?tab=dataops`
        : '';

    const gpsLine =
      gps && gps.lat && gps.lng
        ? `📍 <b>Vị trí GPS:</b> <a href="https://www.google.com/maps?q=${encodeURIComponent(
            `${gps.lat},${gps.lng}`
          )}">${escapeHtml(`${gps.lat}, ${gps.lng}`)} (Mở Google Maps)</a>`
        : '';

    const headerLine =
      priority === 'urgent'
        ? '🚨🚨 <b>[KHẨN CẤP CẤP ĐỘ 1 — SOS CẢNG CRIP]</b> 🚨🚨'
        : priority === 'high'
        ? '🟠 <b>[ƯU TIÊN CAO — SOS LIVE CHAT CRIP]</b>'
        : '🆘 <b>[SOS LIVE CHAT — CẢNG QUỐC TẾ CAM RANH]</b>';

    const priorityLine =
      priority === 'urgent'
        ? '⚡ <b>Mức độ:</b> KHẨN CẤP (Y tế / An ninh / Thất lạc)'
        : priority === 'high'
        ? '⚠️ <b>Mức độ:</b> Ưu tiên cao (Xe / Tàu / Taxi)'
        : '';

    const lines = [
      headerLine,
      priorityLine,
      shipName ? `🚢 <b>Tàu:</b> ${escapeHtml(shipName)}` : '',
      `🌐 <b>Ngôn ngữ khách:</b> ${escapeHtml(LANG_LABEL[language] || language.toUpperCase())}`,
      passengerLabel ? `👤 <b>Hành khách:</b> ${escapeHtml(passengerLabel)}` : '',
      `💬 <b>Tin nhắn gốc:</b> ${escapeHtml(text)}`,
      translatedText ? `🇻🇳 <b>Dịch nhanh:</b> ${escapeHtml(translatedText)}` : '',
      gpsLine,
      replyUrl ? `\n👉 <a href="${escapeHtml(replyUrl)}">BẤM VÀO ĐÂY ĐỂ TRẢ LỜI TRỰC TIẾP</a>` : '',
    ].filter(Boolean);

    telegramResult = await sendTelegramHtml(lines.join('\n'));
  }

  return res.status(200).json({
    ok: true,
    priority,
    translatedText,
    telegramSent: telegramResult.sent,
    telegramConfigured: telegramResult.configured,
    reason: telegramResult.reason || '',
  });
}
