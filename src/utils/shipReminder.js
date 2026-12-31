/**
 * All Aboard Time Reminder Engine for CRIP Smart Guide
 * - Fires real Browser / ServiceWorker notifications + gentle Web Audio chime + vibration
 *   at 60 minutes and 30 minutes before All Aboard cutoff (supports same-day & overnight stays)
 * - Generates RFC 5545 `.ics` calendar events with built-in 60m & 30m native phone alarms (VALARM)
 *   so iPhone & Android passengers receive reliable offline alarms even when the browser is closed.
 */

export const REMINDER_UI = {
  scheduledPrefix: {
    vi: 'Đã bật nhắc nhở lúc',
    en: 'Reminder active for',
    zh: '已开启提醒，将于',
    kr: '알림 설정 완료:',
  },
  scheduledSuffix: {
    vi: '(trước giờ lên tàu 60 phút)',
    en: '(60 min before All Aboard)',
    zh: '（登船截止前60分钟）提醒',
    kr: '(승선 마감 60분 전)',
  },
  addToCalendar: {
    vi: 'Lưu vào Lịch điện thoại',
    en: 'Add to Phone Calendar',
    zh: '添加到手机日历',
    kr: '휴대폰 캘린더에 저장',
  },
  calendarHint: {
    vi: 'Đổ chuông ngay cả khi tắt trình duyệt / mất mạng',
    en: 'Rings even when browser is closed or offline',
    zh: '即使关闭浏览器或离线也会准时响铃',
    kr: '브라우저를 닫거나 오프라인이어도 알람이 울립니다',
  },
  notifBlockedHint: {
    vi: 'Trình duyệt đang chặn thông báo — hãy bấm "Lưu vào Lịch điện thoại" để chắc chắn có chuông báo.',
    en: 'Browser notifications are blocked — tap "Add to Phone Calendar" for guaranteed phone alarms.',
    zh: '浏览器通知已被屏蔽 — 请点击“添加到手机日历”以确保准时响铃提醒。',
    kr: '브라우저 알림이 차단되어 있습니다 — 확실한 알람을 위해 "휴대폰 캘린더에 저장"을 눌러주세요.',
  },
  confirmedTitle: {
    vi: 'Đã bật nhắc giờ lên tàu — Cảng Cam Ranh',
    en: 'All Aboard Reminder Enabled — Cam Ranh Port',
    zh: '已开启登船提醒 — 金兰国际港',
    kr: '승선 마감 알림 설정됨 — 깜라인 국제항',
  },
  confirmedBody: {
    vi: (ship, reminderClock, allAboardClock) =>
      `Tàu ${ship}: Hệ thống sẽ nhắc bạn lúc ${reminderClock} (trước giờ All Aboard ${allAboardClock} 60 phút).`,
    en: (ship, reminderClock, allAboardClock) =>
      `${ship}: We will alert you at ${reminderClock} (60 min before All Aboard at ${allAboardClock}).`,
    zh: (ship, reminderClock, allAboardClock) =>
      `${ship}：系统将于 ${reminderClock} 提醒您（距登船截止 ${allAboardClock} 前60分钟）。`,
    kr: (ship, reminderClock, allAboardClock) =>
      `${ship}: ${reminderClock}에 알려드립니다 (승선 마감 ${allAboardClock} 60분 전).`,
  },
  alert60Title: {
    vi: '⏰ Còn dưới 60 phút đến giờ lên tàu (All Aboard)!',
    en: '⏰ Less than 60 minutes until All Aboard!',
    zh: '⏰ 距离登船截止（All Aboard）不足60分钟！',
    kr: '⏰ 승선 마감(All Aboard)까지 60분 미만 남았습니다!',
  },
  alert30Title: {
    vi: '🚨 KHẨN: Chỉ còn dưới 30 phút đến giờ lên tàu!',
    en: '🚨 URGENT: Less than 30 minutes until All Aboard!',
    zh: '🚨 紧急：距离登船截止不足30分钟！',
    kr: '🚨 긴급: 승선 마감까지 30분 미만 남았습니다!',
  },
  alertBody: {
    vi: (ship, minsLeft, allAboardClock) =>
      `Tàu ${ship} đóng cửa lên tàu lúc ${allAboardClock} (còn khoảng ${minsLeft} phút). Vui lòng di chuyển về Cảng Quốc tế Cam Ranh ngay!`,
    en: (ship, minsLeft, allAboardClock) =>
      `${ship} All Aboard is at ${allAboardClock} (~${minsLeft} min left). Please head back to Cam Ranh International Port now!`,
    zh: (ship, minsLeft, allAboardClock) =>
      `${ship} 登船截止时间为 ${allAboardClock}（仅剩约 ${minsLeft} 分钟）。请立即返回金兰国际港！`,
    kr: (ship, minsLeft, allAboardClock) =>
      `${ship} 승선 마감 시각은 ${allAboardClock}입니다 (약 ${minsLeft}분 남음). 지금 바로 깜라인 국제항으로 복귀해 주세요!`,
  },
  dismissLabel: {
    vi: 'Đã hiểu',
    en: 'Got it',
    zh: '知道了',
    kr: '확인',
  },
};

export function formatClockHHMM(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '--:--';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getNotificationPermissionSafe() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission || 'default';
}

export async function requestNotificationPermissionSafe() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission || 'default';
  }
}

/**
 * Display a native browser/PWA notification safely (ServiceWorker first for Android PWA compatibility)
 */
export async function showSystemNotification(title, body, tag = 'crip-all-aboard') {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options = {
    body,
    icon: '/images/crip-icon.png',
    badge: '/images/crip-icon.png',
    tag,
    renotify: true,
    requireInteraction: true,
    vibrate: [250, 120, 250],
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fall back to window.Notification
  }

  try {
    // eslint-disable-next-line no-new
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

/**
 * Play a gentle pleasant chime using Web Audio API (no external audio file needed)
 */
export function playReminderChime(urgent = false) {
  if (typeof window === 'undefined') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(urgent ? [300, 120, 300, 120, 300] : [200, 100, 200]);
    }
  } catch {
    // Ignore vibration errors
  }

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes = urgent
      ? [
          { freq: 880, start: 0, dur: 0.16 },
          { freq: 1175, start: 0.18, dur: 0.16 },
          { freq: 880, start: 0.36, dur: 0.16 },
          { freq: 1318, start: 0.54, dur: 0.25 },
        ]
      : [
          { freq: 587, start: 0, dur: 0.16 },
          { freq: 880, start: 0.18, dur: 0.24 },
        ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + n.start);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + n.start);
      osc.stop(ctx.currentTime + n.start + n.dur + 0.02);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1100);
  } catch {
    // Ignore autoplay restriction
  }
}

function formatIcsUtc(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(str = '') {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Build RFC 5545 `.ics` calendar file with native 60-min and 30-min alarms (VALARM)
 */
export function buildAllAboardIcs({ shipName, targetDate, lang = 'en' }) {
  if (!(targetDate instanceof Date) || Number.isNaN(targetDate.getTime())) return '';

  const startDate = targetDate;
  const endDate = new Date(targetDate.getTime() + 30 * 60 * 1000);
  const now = new Date();
  const clock = formatClockHHMM(targetDate);

  const summaryByLang = {
    vi: `All Aboard — Lên tàu ${shipName} (Cảng Quốc tế Cam Ranh)`,
    en: `All Aboard — ${shipName} (Cam Ranh International Port)`,
    zh: `登船截止 (All Aboard) — ${shipName}（金兰国际港）`,
    kr: `승선 마감 (All Aboard) — ${shipName} (깜라인 국제항)`,
  };

  const descByLang = {
    vi: `Giờ đóng cửa lên tàu (All Aboard): ${clock}. Vui lòng có mặt tại Cảng Quốc tế Cam Ranh trước ít nhất 60 phút.`,
    en: `All Aboard cutoff time: ${clock}. Please return to Cam Ranh International Port at least 60 minutes early.`,
    zh: `登船截止时间：${clock}。请至少提前60分钟返回金兰国际港。`,
    kr: `승선 마감 시각: ${clock}. 최소 60분 전에는 깜라인 국제항으로 복귀해 주세요.`,
  };

  const summary = escapeIcsText(summaryByLang[lang] || summaryByLang.en);
  const description = escapeIcsText(descByLang[lang] || descByLang.en);
  const location = escapeIcsText('Cam Ranh International Port (Cảng Quốc tế Cam Ranh), Khanh Hoa, Vietnam');
  const uid = `crip-allaboard-${targetDate.getTime()}@crip-smart-guide`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CRIP Smart Guide//All Aboard Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsUtc(startDate)}`,
    `DTEND:${formatIcsUtc(endDate)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT60M',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT30M',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadAllAboardCalendar({ shipName, targetDate, lang = 'en' }) {
  const ics = buildAllAboardIcs({ shipName, targetDate, lang });
  if (!ics || typeof document === 'undefined') return false;

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = String(shipName || 'ship')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  a.download = `all-aboard-${safeName || 'crip'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
