/**
 * Vercel Serverless Function: POST /api/chat
 * Powers the CRIP Smart Guide AI Passenger Assistant using Google Gemini API
 * with Google Search Grounding (live web info) + Admin-trained Q&A + Live CRIP CMS Data.
 *
 * Environment Variables (set in Vercel Project Settings):
 * - GEMINI_API_KEY (required for online AI + web search; if absent, returns fallback: true)
 * - GEMINI_MODEL   (optional, default: gemini-2.5-flash)
 */

const LANG_NAMES = {
  vi: 'Vietnamese (Tiếng Việt)',
  en: 'English',
  zh: 'Simplified Chinese (简体中文)',
  kr: 'Korean (한국어)',
};

function cleanEnvVal(val = '') {
  return String(val || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

function pickText(field, lang = 'vi') {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.en || field.vi || Object.values(field)[0] || '';
}

function buildSystemInstruction(context = {}, lang = 'vi') {
  const targetLangName = LANG_NAMES[lang] || LANG_NAMES.en;
  const chatbot = context.chatbot || {};
  const ship = context.ship || {};
  const liveWeather = context.liveWeather || null;
  const wifi = context.wifi || {};
  const logistics = context.logistics || {};
  const taxiFares = Array.isArray(context.taxiFares) ? context.taxiFares : [];
  const mapPois = Array.isArray(context.mapPois) ? context.mapPois : [];
  const itineraries = Array.isArray(context.itineraries) ? context.itineraries : [];
  const phraseCards = Array.isArray(context.phraseCards) ? context.phraseCards : [];
  const emergencyContacts = Array.isArray(context.emergencyContacts) ? context.emergencyContacts : [];
  const currencyRates = context.currencyRates || {};
  const returnPortCard = context.returnPortCard || {};
  const sosDestination = context.sosDestination || {};
  const sosChat = context.sosChat || {};
  const knowledgeBase = Array.isArray(chatbot.knowledgeBase)
    ? chatbot.knowledgeBase.filter((item) => item && item.enabled !== false)
    : [];

  const kbLines = knowledgeBase.map((item, idx) => {
    const q = pickText(item.question, lang);
    const a = pickText(item.answer, lang);
    const kw = item.keywords ? ` [Keywords: ${item.keywords}]` : '';
    return `${idx + 1}. Q: ${q}${kw}\n   Official Answer: ${a}`;
  });

  const taxiLines = taxiFares.map(
    (t) =>
      `- ${t.company} (Hotline: ${t.hotline}): Nha Trang ${t.fixedNhaTrang}, Cam Ranh ${t.fixedCamRanhCity}. Note: ${pickText(t.note, lang)}`
  );

  const poiLines = mapPois.map(
    (p) => `- [${p.category || 'facility'}] ${pickText(p.name, lang)}: ${pickText(p.description, lang)}`
  );

  const itineraryLines = itineraries.map((it) => {
    const stops = (it.stops || [])
      .map((s) => {
        const name = pickText(s.name, lang);
        const addr = pickText(s.address, lang);
        const summary = pickText(s.summary, lang) || pickText(s.desc, lang);
        const dist = s.distanceFromPort ? `, ${s.distanceFromPort} from port` : '';
        return `    * ${name} (${s.time || ''}${dist})${addr ? ` | Address: ${addr}` : ''}${summary ? ` | Info: ${summary}` : ''}`;
      })
      .join('\n');
    return `- [${it.duration}] ${pickText(it.title, lang)} | Safe return: ${pickText(it.safeReturnNotice, lang)}\n${stops}`;
  });

  const phraseLines = phraseCards.map(
    (p) =>
      `- "${p.vietnamese}" (Pronunciation: ${p.phonetic || ''}) = ${pickText(p.meaning, lang) || p.vietnamese}`
  );

  const sosLines = emergencyContacts.map(
    (c) => `- ${pickText(c.role, lang)}: ${c.phone}`
  );

  const customRule =
    typeof chatbot.systemInstruction === 'string' && chatbot.systemInstruction.trim()
      ? chatbot.systemInstruction.trim()
      : 'You are the official AI Assistant of Cam Ranh International Port (CRIP). Be concise, helpful, and mobile-friendly.';

  const activeShips =
    Array.isArray(context.ships) && context.ships.length > 0
      ? context.ships
      : ship && ship.name
      ? [ship]
      : [];

  const shipLines = activeShips.map((s, idx) => {
    const overnightTag = s.isOvernight ? ' [OVERNIGHT STAY]' : ' [Same-Day]';
    const arrStr = [s.arrivalDate, s.arrivalTime].filter(Boolean).join(' ') || 'N/A';
    const allStr = [s.allAboardDate, s.allAboardTime].filter(Boolean).join(' ') || 'N/A';
    const depStr = [s.departureDate, s.departureTime].filter(Boolean).join(' ') || 'N/A';
    const note = s.isOvernight && s.overnightNote ? ` | Overnight Note: ${pickText(s.overnightNote, lang)}` : '';
    return `- Ship ${idx + 1}: ${s.name || 'N/A'}${overnightTag} | Arrival: ${arrStr} | All Aboard Cutoff: ${allStr} | Departure: ${depStr}${note}`;
  });

  const weatherSrc = liveWeather || ship.weather || {};
  const weatherDetail = [
    weatherSrc.temp || '',
    pickText(weatherSrc.condition, lang),
    liveWeather?.humidity != null ? `Humidity ${liveWeather.humidity}%` : '',
    liveWeather?.windKmh != null ? `Wind ${liveWeather.windKmh} km/h` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const returnCardInfo = returnPortCard.address
    ? `Return-to-Port Driver Card: "${returnPortCard.title || ''}" | Address: ${returnPortCard.address} | Driver Notice: ${returnPortCard.driverNotice || ''} | Port Phone: ${returnPortCard.contactPhone || ''} | Security Phone: ${returnPortCard.securityPhone || ''}`
    : '';

  const sosDestInfo = sosDestination.enabled !== false && sosDestination.address
    ? `Official Inbound Port Route & SOS Assembly Point: ${pickText(sosDestination.name, lang)} | Address: ${pickText(sosDestination.address, lang)} | Official Route Instructions: ${pickText(sosDestination.instructions, lang)} | Map URL: ${sosDestination.mapUrl || ''}`
    : '';

  const liveStaffChatInfo = sosChat.enabled !== false
    ? `Direct 24/7 Live Chat with Port Staff: Available directly inside this app (passengers can tap the "Chat Live with Port Staff" button in this chat box or open the Safety & SOS tab). Duty Officer: ${pickText(sosChat.dutyOfficerName, lang)}${sosChat.whatsappNumber ? ` | WhatsApp: +${sosChat.whatsappNumber}` : ''}${sosChat.zaloNumber ? ` | Zalo: ${sosChat.zaloNumber}` : ''}`
    : '';

  return [
    customRule,
    '',
    `CRITICAL LANGUAGE RULE: You MUST reply strictly in ${targetLangName}. Do not mix Vietnamese into English, Chinese, or Korean replies unless explicitly quoting a Vietnamese place name, street address, or phrase card for taxi drivers.`,
    '',
    'ANSWER PRIORITY RULES:',
    '1. HIGHEST PRIORITY: Always answer using the LIVE PORT CMS DATA and ADMIN-TRAINED KNOWLEDGE BASE below first — it contains the exact real-time information shown across all tabs of the CRIP Smart Guide app.',
    '2. OPEN / EXTERNAL QUESTIONS: For general travel, local restaurants, attractions, or real-time info not covered below, use Google Search / web knowledge to provide helpful, accurate answers.',
    '3. LIVE HUMAN HANDOFF: If the passenger needs urgent help, lost items, taxi dispute, medical assistance, or asks to speak to port staff, briefly provide the hotline AND invite them to tap the "Chat Live with Port Staff" button right below.',
    '4. SAFETY REMINDER: Whenever recommending off-port travel or sightseeing, briefly remind passengers to return before the ship All Aboard cutoff time.',
    '5. FORMATTING: Keep replies concise (3–6 short sentences or bullet points) so they read cleanly on a mobile phone.',
    '',
    '=== LIVE CRIP APP WEBSITE DATA (OFFICIAL) ===',
    shipLines.length ? `Active Ships in Port (${shipLines.length}):\n${shipLines.join('\n')}` : `Ship Name: ${ship.name || 'N/A'}`,
    weatherDetail ? `Live Port Weather (Cam Ranh International Port): ${weatherDetail}` : '',
    context.emergencyAlert?.enabled
      ? `ACTIVE PORT ALERT: ${pickText(context.emergencyAlert.message, lang)}`
      : '',
    `Free Terminal Wi-Fi: SSID "${wifi.ssid || ''}" | Password "${wifi.password || ''}"`,
    `Free Shuttle Bus: Every ${logistics.shuttleBus?.intervalMinutes || 15} mins (${logistics.shuttleBus?.operatingHours || ''}) | Route: ${pickText(logistics.shuttleBus?.route, lang)}`,
    `Tour Bus Area: ${pickText(logistics.tourBusArea?.title, lang)} — ${pickText(logistics.tourBusArea?.description, lang)}`,
    `Currency Rates (1 unit to VND): USD=${currencyRates.USD || ''}, CNY=${currencyRates.CNY || ''}, KRW=${currencyRates.KRW || ''}`,
    returnCardInfo,
    sosDestInfo,
    liveStaffChatInfo,
    '',
    taxiLines.length ? `Official Listed Taxis:\n${taxiLines.join('\n')}` : '',
    poiLines.length ? `Terminal Facilities (Map POIs):\n${poiLines.join('\n')}` : '',
    itineraryLines.length ? `Recommended Itineraries & Destination Details:\n${itineraryLines.join('\n')}` : '',
    phraseLines.length ? `Vietnamese Communication Phrase Cards:\n${phraseLines.join('\n')}` : '',
    sosLines.length ? `24/7 Emergency Hotlines (Vietnam National: 113 Police, 114 Fire, 115 Medical):\n${sosLines.join('\n')}` : '',
    '',
    kbLines.length
      ? `=== ADMIN-TRAINED KNOWLEDGE BASE (HIGHEST PRIORITY) ===\n${kbLines.join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function callGemini({ apiKey, model, systemInstruction, contents, enableWebSearch }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 700,
    },
  };

  if (enableWebSearch) {
    payload.tools = [{ google_search: {} }];
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

function extractCitations(candidate) {
  const chunks = candidate?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set();
  const citations = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      citations.push({
        title: title || uri.replace(/^https?:\/\//, '').split('/')[0],
        url: uri,
      });
    }
    if (citations.length >= 4) break;
  }
  return citations;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const apiKey = cleanEnvVal(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return res.status(200).json({
      ok: false,
      fallback: true,
      reason: 'NO_API_KEY',
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
    const lang = ['vi', 'en', 'zh', 'kr'].includes(body.lang) ? body.lang : 'vi';
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const context = body.context && typeof body.context === 'object' ? body.context : {};
    const enableWebSearch = context.chatbot?.enableWebSearch !== false;

    if (!message) {
      return res.status(400).json({ ok: false, error: 'Message is required' });
    }

    const model = cleanEnvVal(process.env.GEMINI_MODEL) || 'gemini-2.5-flash';
    const systemInstruction = buildSystemInstruction(context, lang);

    const contents = [
      ...history
        .filter((h) => h && typeof h.text === 'string' && h.text.trim())
        .map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.text.slice(0, 1000) }],
        })),
      {
        role: 'user',
        parts: [{ text: message }],
      },
    ];

    let result = await callGemini({
      apiKey,
      model,
      systemInstruction,
      contents,
      enableWebSearch,
    });

    let usedWebSearch = enableWebSearch;

    // Graceful retry without Google Search tool if the model/key rejects grounding
    if (!result.ok && enableWebSearch) {
      result = await callGemini({
        apiKey,
        model,
        systemInstruction,
        contents,
        enableWebSearch: false,
      });
      usedWebSearch = false;
    }

    if (!result.ok) {
      const apiErrMsg = result.data?.error?.message || `Gemini HTTP ${result.status}`;
      console.error('[CRIP /api/chat] Gemini API error:', apiErrMsg);
      return res.status(200).json({
        ok: false,
        fallback: true,
        reason: 'GEMINI_ERROR',
        error: apiErrMsg,
      });
    }

    const candidate = result.data?.candidates?.[0];
    const replyText = (candidate?.content?.parts || [])
      .map((p) => p.text || '')
      .join('')
      .trim();

    if (!replyText) {
      return res.status(200).json({
        ok: false,
        fallback: true,
        reason: 'EMPTY_REPLY',
      });
    }

    const citations = extractCitations(candidate);
    const hasSearchEvidence =
      citations.length > 0 ||
      Boolean(candidate?.groundingMetadata?.webSearchQueries?.length);

    return res.status(200).json({
      ok: true,
      text: replyText,
      source: usedWebSearch && hasSearchEvidence ? 'web' : 'ai',
      citations,
      model,
    });
  } catch (err) {
    console.error('[CRIP /api/chat] Unexpected error:', err);
    return res.status(200).json({
      ok: false,
      fallback: true,
      reason: 'SERVER_ERROR',
      error: err.message || 'Server error',
    });
  }
}
