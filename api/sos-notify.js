/**
 * Vercel Serverless Function: POST /api/sos-notify
 *
 * Powers SOS Live Chat instant Discord alerts & optional 2-way AI translation:
 * - Sends rich color-coded Discord Embed alerts via DISCORD_WEBHOOK_URL (free, reliable in Vietnam)
 * - Optionally translates passenger messages into Vietnamese (or Admin replies into EN/ZH/KR) if GEMINI_API_KEY is set
 * - Supports Admin Tab 6 live test mode ({ mode: 'test' })
 *
 * Vercel Environment Variables:
 * - DISCORD_WEBHOOK_URL : Discord Channel Webhook URL (supports comma-separated list for multiple channels)
 * - PUBLIC_SITE_URL     : Optional public URL (e.g. https://crip-smart-guide.vercel.app) for 1-tap reply link
 * - GEMINI_API_KEY      : Optional (already used by /api/chat) for automatic 4-language translation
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
  ko: 'Korean',
};

const GOOGLE_LANG_CODE = {
  vi: 'vi',
  en: 'en',
  zh: 'zh-CN',
  kr: 'ko',
  ko: 'ko',
};

const MYMEMORY_LANG_CODE = {
  vi: 'vi',
  en: 'en',
  zh: 'zh-CN',
  kr: 'ko',
  ko: 'ko',
};

const DISCORD_COLORS = {
  urgent: 0xe63946, // CRIP SOS Red
  high: 0xf59e0b,   // Amber High Priority
  normal: 0x00a896, // CRIP Teal
  test: 0x10b981,   // Emerald Success
};

function cleanEnvVal(val = '') {
  return String(val || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

function normalizeLangKey(lang = '') {
  const k = String(lang || '').trim().toLowerCase();
  if (k === 'ko' || k.startsWith('ko-')) return 'kr';
  if (k.startsWith('zh')) return 'zh';
  if (k.startsWith('vi')) return 'vi';
  if (k.startsWith('en')) return 'en';
  return k || 'en';
}

async function translateWithGemini(text, targetKey) {
  const apiKey = cleanEnvVal(process.env.GEMINI_API_KEY);
  if (!apiKey) return '';

  const targetName = TARGET_LANG_NAME[targetKey] || 'English';
  const model = cleanEnvVal(process.env.GEMINI_MODEL) || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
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
          maxOutputTokens: 300,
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

async function translateWithGoogleGtx(text, targetKey, sourceKey = 'auto') {
  const tl = GOOGLE_LANG_CODE[targetKey] || 'en';
  const sl = sourceKey && sourceKey !== 'auto' ? GOOGLE_LANG_CODE[sourceKey] || 'auto' : 'auto';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
    sl
  )}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const resp = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
      },
      signal: controller.signal,
    });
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

async function translateWithMyMemory(text, targetKey, sourceKey = 'vi') {
  const tl = MYMEMORY_LANG_CODE[targetKey] || 'en';
  const sl = MYMEMORY_LANG_CODE[sourceKey] || (tl === 'vi' ? 'en' : 'vi');
  if (sl === tl) return '';

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text.slice(0, 500)
  )}&langpair=${encodeURIComponent(`${sl}|${tl}`)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return '';
    const data = await resp.json();
    const out = String(data?.responseData?.translatedText || '').trim();
    if (
      Number(data?.responseStatus) === 200 &&
      out &&
      !/MYMEMORY WARNING|INVALID LANGUAGE|QUERY LENGTH LIMIT/i.test(out)
    ) {
      return out;
    }
    return '';
  } catch {
    return '';
  }
}

async function translateTextResilient(text, targetLang, sourceLang = 'auto') {
  const clean = String(text || '').trim();
  if (!clean || !targetLang) return { translatedText: '', provider: 'none' };

  const targetKey = normalizeLangKey(targetLang);
  const sourceKey = sourceLang && sourceLang !== 'auto' ? normalizeLangKey(sourceLang) : 'auto';
  if (sourceKey !== 'auto' && sourceKey === targetKey) {
    return { translatedText: '', provider: 'same-lang' };
  }

  // Tier 1: Gemini (if GEMINI_API_KEY is configured)
  const geminiOut = await translateWithGemini(clean, targetKey);
  if (geminiOut) {
    return { translatedText: geminiOut, provider: 'gemini' };
  }

  // Tier 2: Free Google Translate GTX endpoint (zero API key required)
  const gtxOut = await translateWithGoogleGtx(clean, targetKey, sourceKey);
  if (gtxOut) {
    return { translatedText: gtxOut, provider: 'google-gtx' };
  }

  // Tier 3: Free MyMemory Translation API backup
  const mmOut = await translateWithMyMemory(clean, targetKey, sourceKey === 'auto' ? (targetKey === 'vi' ? 'en' : 'vi') : sourceKey);
  if (mmOut) {
    return { translatedText: mmOut, provider: 'mymemory' };
  }

  return { translatedText: '', provider: 'failed' };
}

async function sendDiscordWebhook(payload) {
  const rawUrls =
    cleanEnvVal(process.env.DISCORD_WEBHOOK_URL) ||
    cleanEnvVal(process.env.VITE_DISCORD_WEBHOOK_URL) ||
    cleanEnvVal(process.env.DISCORD_WEBHOOK);

  if (!rawUrls) {
    const envName = process.env.VERCEL_ENV || 'unknown';
    return {
      sent: false,
      configured: false,
      reason: `Máy chủ Vercel (môi trường: ${envName}) chưa cấu hình biến DISCORD_WEBHOOK_URL. Hãy thêm biến trong Settings → Environment Variables (tick "${envName}") rồi Redeploy.`,
    };
  }

  const webhookUrls = rawUrls
    .split(/[,;\n\s]+/)
    .map((u) => u.trim())
    .filter((u) => /^https:\/\/(discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\//i.test(u));

  if (webhookUrls.length === 0) {
    return {
      sent: false,
      configured: false,
      reason: 'DISCORD_WEBHOOK_URL không đúng định dạng (phải bắt đầu bằng https://discord.com/api/webhooks/...).',
    };
  }

  const results = [];
  for (const url of webhookUrls) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'CRIP SOS Alert',
          ...payload,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (resp.ok || resp.status === 204) {
        results.push({ ok: true, description: '' });
      } else {
        const errText = await resp.text().catch(() => '');
        results.push({ ok: false, description: `HTTP ${resp.status}${errText ? `: ${errText.slice(0, 120)}` : ''}` });
      }
    } catch (err) {
      results.push({ ok: false, description: err?.message || 'Network error' });
    }
  }

  const successCount = results.filter((r) => r.ok).length;
  return {
    sent: successCount > 0,
    configured: true,
    successCount,
    totalCount: webhookUrls.length,
    reason:
      successCount > 0
        ? ''
        : results.map((r) => r.description).filter(Boolean).join('; ') || 'Discord Webhook error',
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
    const adminUrl = siteUrl ? `${siteUrl}/admin?tab=dataops` : '';
    const vnTime = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    const dc = await sendDiscordWebhook({
      content: '✅ **Kiểm tra kết nối Discord SOS — Cảng Quốc tế Cam Ranh (CRIP)**',
      embeds: [
        {
          title: '✅ Kết nối Discord Webhook thành công!',
          description:
            'Hệ thống nhận thông báo Live Chat SOS trên điện thoại qua Discord đã sẵn sàng hoạt động 24/7.',
          color: DISCORD_COLORS.test,
          fields: [
            { name: '🕒 Thời gian kiểm tra', value: vnTime, inline: true },
            ...(adminUrl
              ? [{ name: '🔗 Trang quản trị', value: `[Mở Hộp thư SOS /admin](${adminUrl})`, inline: true }]
              : []),
          ],
          footer: { text: 'CRIP Smart Guide • Cam Ranh International Port' },
          timestamp: new Date().toISOString(),
        },
      ],
    });

    return res.status(200).json({
      ok: dc.sent,
      discordSent: dc.sent,
      configured: dc.configured,
      reason: dc.reason,
    });
  }

  // 2. Translation-only mode (for Staff/Admin replying to EN/ZH/KR passenger, or passenger live auto-translate)
  if (mode === 'translate') {
    const text = String(body.text || '').trim().slice(0, 1000);
    const targetLang = String(body.targetLang || 'en').trim();
    const sourceLang = String(body.sourceLang || 'auto').trim();
    const { translatedText, provider } = await translateTextResilient(text, targetLang, sourceLang);
    return res.status(200).json({
      ok: true,
      translatedText,
      provider,
    });
  }

  // 3. Passenger SOS message -> auto-translate to VI (if non-VI) + send Discord Webhook Embed
  const sessionId = String(body.sessionId || '').trim();
  const text = String(body.text || '').trim().slice(0, 1500);
  let language = normalizeLangKey(body.language || 'en');
  if (/[\uAC00-\uD7AF]/.test(text)) {
    language = 'kr';
  } else if (/[\u4E00-\u9FFF]/.test(text)) {
    language = 'zh';
  }
  const shipName = String(body.shipName || '').trim();
  const passengerLabel = String(body.passengerLabel || '').trim();
  const rawPriority = String(body.priority || 'normal').trim().toLowerCase();
  const priority = ['urgent', 'high', 'normal'].includes(rawPriority) ? rawPriority : 'normal';
  const gps = body.gps && typeof body.gps === 'object' ? body.gps : null;
  const shouldNotifyDiscord = body.discordNotifyEnabled !== false;

  if (!text) {
    return res.status(400).json({ ok: false, error: 'Missing message text' });
  }

  let translatedText = '';
  if (language !== 'vi') {
    const tr = await translateTextResilient(text, 'vi', language);
    translatedText = tr.translatedText;
  }

  let discordResult = { sent: false, configured: false, reason: 'Cooldown or disabled' };
  if (shouldNotifyDiscord) {
    const siteUrl = resolveSiteUrl(req, body.origin);
    const staffReplyUrl =
      siteUrl && sessionId
        ? `${siteUrl}/staff?session=${encodeURIComponent(sessionId)}`
        : siteUrl
        ? `${siteUrl}/staff`
        : '';
    const adminReplyUrl =
      siteUrl && sessionId
        ? `${siteUrl}/admin?tab=dataops&session=${encodeURIComponent(sessionId)}`
        : siteUrl
        ? `${siteUrl}/admin?tab=dataops`
        : '';

    const title =
      priority === 'urgent'
        ? '🚨 KHẨN CẤP CẤP ĐỘ 1 — SOS CẢNG QUỐC TẾ CAM RANH'
        : priority === 'high'
        ? '🟠 ƯU TIÊN CAO — SOS LIVE CHAT CRIP'
        : '🆘 TIN NHẮN SOS MỚI — CẢNG QUỐC TẾ CAM RANH';

    const pingContent =
      priority === 'urgent'
        ? '@here 🚨 **CẢNH BÁO KHẨN CẤP SOS TỪ HÀNH KHÁCH!**'
        : priority === 'high'
        ? '🟠 **Tin nhắn SOS ưu tiên cao từ hành khách**'
        : '🆘 **Tin nhắn hỗ trợ SOS mới từ hành khách**';

    const fields = [
      {
        name: '🚢 Chuyến tàu',
        value: shipName || 'Chưa xác định',
        inline: true,
      },
      {
        name: '🌐 Ngôn ngữ khách',
        value: LANG_LABEL[language] || language.toUpperCase(),
        inline: true,
      },
    ];

    if (passengerLabel) {
      fields.push({ name: '👤 Hành khách / Phòng tàu', value: passengerLabel, inline: true });
    }

    fields.push({
      name: '💬 Tin nhắn gốc',
      value: text.slice(0, 1000),
      inline: false,
    });

    if (translatedText) {
      fields.push({
        name: '🇻🇳 Dịch nhanh tiếng Việt',
        value: translatedText.slice(0, 1000),
        inline: false,
      });
    }

    if (gps && gps.lat && gps.lng) {
      const mapsUrl = `https://www.google.com/maps?q=${encodeURIComponent(`${gps.lat},${gps.lng}`)}`;
      fields.push({
        name: '📍 Vị trí GPS hành khách',
        value: `[${gps.lat}, ${gps.lng} — Mở Google Maps](${mapsUrl})`,
        inline: false,
      });
    }

    if (staffReplyUrl) {
      fields.push({
        name: '👉 Trả lời trực tiếp 2 chiều',
        value: `[🛡️ Cổng Ca trực (/staff)](${staffReplyUrl})  •  [⚙️ Quản trị (/admin)](${adminReplyUrl})`,
        inline: false,
      });
    }

    discordResult = await sendDiscordWebhook({
      content: pingContent,
      allowed_mentions: priority === 'urgent' ? { parse: ['everyone'] } : { parse: [] },
      embeds: [
        {
          title,
          color: DISCORD_COLORS[priority] || DISCORD_COLORS.normal,
          fields,
          footer: {
            text: `Phiên: ${sessionId || 'N/A'} • CRIP Smart Guide 24/7`,
          },
          timestamp: new Date().toISOString(),
        },
      ],
    });
  }

  return res.status(200).json({
    ok: true,
    priority,
    translatedText,
    discordSent: discordResult.sent,
    discordConfigured: discordResult.configured,
    reason: discordResult.reason || '',
  });
}
