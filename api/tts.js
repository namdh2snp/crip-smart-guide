/**
 * Vercel Serverless Function: GET /api/tts?text=...&lang=vi
 * Streams crisp native Vietnamese MP3 audio so Phrase Cards work reliably
 * on ALL devices (iOS Safari, Android Chrome, WeChat/Zalo/KakaoTalk WebViews, Desktop)
 * even when the passenger's phone has no Vietnamese Web Speech voice installed.
 */

const ALLOWED_LANGS = new Set(['vi', 'en', 'zh-CN', 'ko']);

async function fetchTtsAudio(text, lang) {
  const encodedText = encodeURIComponent(text);
  const endpoints = [
    `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&ttsspeed=0.9&q=${encodedText}`,
    `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&ttsspeed=0.9&q=${encodedText}`,
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
          Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.5',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) continue;

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const arrayBuf = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);

      if (buffer.length > 400 && (contentType.includes('audio') || contentType.includes('octet-stream'))) {
        return buffer;
      }
    } catch {
      // Try next fallback endpoint
    }
  }

  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawText = typeof req.query?.text === 'string' ? req.query.text : '';
  const cleanText = rawText.replace(/\s+/g, ' ').trim().slice(0, 220);

  if (!cleanText) {
    return res.status(400).json({ error: 'Missing text parameter' });
  }

  const rawLang = typeof req.query?.lang === 'string' ? req.query.lang.trim() : 'vi';
  const lang = ALLOWED_LANGS.has(rawLang) ? rawLang : 'vi';

  const audioBuffer = await fetchTtsAudio(cleanText, lang);
  if (!audioBuffer) {
    return res.status(502).json({ error: 'TTS audio unavailable' });
  }

  res.setHeader('Content-Type', 'audio/mpeg');
  res.setHeader('Content-Length', String(audioBuffer.length));
  res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=604800, immutable');
  return res.status(200).send(audioBuffer);
}
