/**
 * SOS Live Chat Data Layer (Option 3)
 *
 * Dual-mode architecture:
 * - Primary: Dedicated Supabase tables `public.sos_chat_sessions` & `public.sos_chat_messages` + Realtime
 * - Seamless Zero-Setup Fallback: Stores sessions inside `app_config (id = 1).sosChatSessions`
 *   if the admin has not yet executed `supabase/sos_chat.sql` — so Live Chat works immediately out of the box!
 *
 * Also provides 1-tap WhatsApp (`wa.me`) and Zalo (`zalo.me`) forwarding URL builders
 * and `/api/sos-notify` triggers for instant Telegram alerts + optional AI translation.
 */

import { supabase, getConfig, saveConfig } from './storage';

const SESSION_ID_KEY = 'CRIP_SOS_CHAT_SESSION_ID';
const PASSENGER_LABEL_KEY = 'CRIP_SOS_PASSENGER_LABEL';

// Cache whether dedicated Supabase tables exist in this project
let dedicatedTablesAvailable = null; // null = unknown, true = yes, false = fallback to app_config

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
 * Detect whether dedicated sos_chat_sessions table is ready on Supabase
 */
export async function checkDedicatedTables() {
  if (dedicatedTablesAvailable !== null) return dedicatedTablesAvailable;
  try {
    const { error } = await supabase
      .from('sos_chat_sessions')
      .select('id')
      .limit(1);
    if (error && isMissingTableError(error)) {
      dedicatedTablesAvailable = false;
      return false;
    }
    if (!error) {
      dedicatedTablesAvailable = true;
      return true;
    }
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

/**
 * Normalize phone number for WhatsApp `wa.me/<digits>` (defaults 0xxx -> 84xxx for Vietnam)
 */
export function normalizeWhatsAppDigits(raw = '') {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 11) {
    digits = `84${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Normalize phone number for Zalo `zalo.me/<digits>`
 */
export function normalizeZaloDigits(raw = '') {
  let digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('84') && digits.length >= 10) {
    digits = `0${digits.slice(2)}`;
  }
  return digits;
}

/**
 * Build prefilled SOS text for WhatsApp / Zalo forwarding
 */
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

/**
 * Call Vercel /api/sos-notify for Telegram alert & optional AI translation
 */
export async function triggerSosNotifyApi(payload) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, telegramSent: false, translatedText: '', reason: 'Offline' };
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
    return { ok: false, telegramSent: false, translatedText: '', reason: `HTTP ${resp.status}` };
  } catch (err) {
    return {
      ok: false,
      telegramSent: false,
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
  text,
  translatedText = '',
  gps = null,
  shipName = '',
  language = 'en',
  passengerLabel = '',
}) {
  const current = getConfig();
  const existing = getFallbackSessionsFromConfig(current);
  const nowIso = new Date().toISOString();

  const newMsg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    session_id: sessionId,
    sender,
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
      unread_admin: sender === 'passenger' ? 1 : 0,
      last_message: text,
      last_message_at: nowIso,
      created_at: nowIso,
      messages: [newMsg],
    });
  }

  // Sort latest first & cap at 30 sessions so app_config stays compact
  updated.sort((a, b) => new Date(b.last_message_at || 0) - new Date(a.last_message_at || 0));
  await saveConfig({
    ...current,
    sosChatSessions: updated.slice(0, 30),
  });
  return newMsg;
}

/* ============================================================================
 * PUBLIC API: PASSENGER & ADMIN CHAT OPERATIONS
 * ========================================================================== */

/**
 * Load messages for a single session
 */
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

/**
 * Send a passenger SOS message -> auto-translate & trigger Telegram -> persist Realtime
 */
export async function sendPassengerSosMessage({
  sessionId,
  text,
  shipName = '',
  language = 'en',
  passengerLabel = '',
  gps = null,
  telegramNotifyEnabled = true,
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ok: false };

  // Fire /api/sos-notify in parallel/first to get Vietnamese translation + send Telegram alert
  const notifyRes = await triggerSosNotifyApi({
    mode: 'notify',
    sessionId,
    text: cleanText,
    shipName,
    language,
    passengerLabel,
    gps,
    telegramNotifyEnabled,
  });

  const translatedText = notifyRes?.translatedText || '';
  const useDedicated = await checkDedicatedTables();
  const nowIso = new Date().toISOString();

  if (useDedicated) {
    try {
      // Read current unread count
      const { data: existingSession } = await supabase
        .from('sos_chat_sessions')
        .select('unread_admin')
        .eq('id', sessionId)
        .maybeSingle();

      const nextUnread = (Number(existingSession?.unread_admin) || 0) + 1;

      await supabase.from('sos_chat_sessions').upsert(
        {
          id: sessionId,
          ship_name: shipName || '',
          language: language || 'en',
          passenger_label: passengerLabel || '',
          status: 'open',
          unread_admin: nextUnread,
          last_message: cleanText,
          last_message_at: nowIso,
        },
        { onConflict: 'id' }
      );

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
        return { ok: true, message: inserted, notify: notifyRes };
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
    language,
    passengerLabel,
  });
  return { ok: true, message: fallbackMsg, notify: notifyRes };
}

/**
 * Send an Admin reply to a passenger session (with optional auto-translation to passenger's language)
 */
export async function sendAdminSosReply({
  sessionId,
  text,
  passengerLang = 'en',
  autoTranslate = true,
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText || !sessionId) return { ok: false };

  let translatedText = '';
  if (autoTranslate && passengerLang && passengerLang !== 'vi') {
    const tr = await triggerSosNotifyApi({
      mode: 'translate',
      text: cleanText,
      targetLang: passengerLang,
    });
    translatedText = tr?.translatedText || '';
  }

  const useDedicated = await checkDedicatedTables();
  const nowIso = new Date().toISOString();

  if (useDedicated) {
    try {
      await supabase
        .from('sos_chat_sessions')
        .update({
          unread_admin: 0,
          last_message: cleanText,
          last_message_at: nowIso,
        })
        .eq('id', sessionId);

      const { data: inserted, error: msgErr } = await supabase
        .from('sos_chat_messages')
        .insert({
          session_id: sessionId,
          sender: 'admin',
          text: cleanText,
          translated_text: translatedText,
        })
        .select('*')
        .single();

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
    text: cleanText,
    translatedText,
  });
  return { ok: true, message: fallbackMsg };
}

/**
 * Fetch all SOS chat sessions (for Admin Inbox)
 */
export async function fetchAllSosSessions(fallbackConfig = null) {
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { data, error } = await supabase
      .from('sos_chat_sessions')
      .select('*')
      .order('last_message_at', { ascending: false })
      .limit(50);
    if (!error && Array.isArray(data)) {
      return data;
    }
  }
  return getFallbackSessionsFromConfig(fallbackConfig);
}

/**
 * Mark a session read / change status ('open' | 'resolved')
 */
export async function updateSosSessionStatus(sessionId, updates = {}) {
  if (!sessionId) return;
  const useDedicated = await checkDedicatedTables();
  if (useDedicated) {
    const { error } = await supabase
      .from('sos_chat_sessions')
      .update(updates)
      .eq('id', sessionId);
    if (!error) return;
  }

  const current = getConfig();
  const nextSessions = getFallbackSessionsFromConfig(current).map((s) =>
    s.id === sessionId ? { ...s, ...updates } : s
  );
  await saveConfig({ ...current, sosChatSessions: nextSessions });
}

/**
 * Delete a session cleanly
 */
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

/**
 * Subscribe to real-time messages for a specific passenger session
 */
export function subscribeSessionMessages(sessionId, onChange) {
  if (!sessionId) return () => {};
  let channel = null;

  checkDedicatedTables().then((useDedicated) => {
    if (!useDedicated) return;
    channel = supabase
      .channel(`sos-chat-msg-${sessionId}`)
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
      .subscribe();
  });

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
}

/**
 * Subscribe to real-time session & message updates for Admin Inbox
 */
export function subscribeAdminSosChat(onChange) {
  let channel = null;

  checkDedicatedTables().then((useDedicated) => {
    if (!useDedicated) return;
    channel = supabase
      .channel('admin-sos-chat-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_chat_sessions' },
        () => onChange && onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sos_chat_messages' },
        () => onChange && onChange()
      )
      .subscribe();
  });

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
}
