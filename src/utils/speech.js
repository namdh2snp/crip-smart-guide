/**
 * Reliable Vietnamese Speech Engine for Phrase Cards
 *
 * Tier 1 (Online): Same-origin /api/tts MP3 stream via HTMLAudioElement
 *   - Plays real native Vietnamese voice even on iOS/Android/WeChat/Zalo/Desktop devices
 *     that have no Vietnamese Web Speech voice installed.
 *   - Starts audio.play() synchronously inside the user click handler to satisfy iOS Safari autoplay rules.
 *
 * Tier 2 (Offline / Local Dev / Fallback): Hardened Web Speech API (window.speechSynthesis)
 *   - Preloads voices via voiceschanged listener.
 *   - Avoids Chrome/Safari cancel()->speak() swallow bug and Chromium GC bug.
 *   - Includes start watchdog & safety timeout so the UI button NEVER hangs on "Speaking...".
 */

let playbackToken = 0;
let sharedAudio = null;
let activeUtterance = null;
let safetyTimer = null;
let startWatchdogTimer = null;
let voicesLoaded = false;

const UNSUPPORTED_MSG = {
  vi: 'Thiết bị chưa bật âm thanh hoặc thiếu giọng đọc tiếng Việt — bạn có thể bấm "Phóng to" để đưa trực tiếp cho tài xế / người bản địa xem.',
  en: 'Audio playback is unavailable on this device — tap "Full Screen" to show the Vietnamese card directly.',
  zh: '当前设备暂不支持语音播放 — 请点击“全屏展示”直接向司机或当地人出示。',
  kr: '이 기기에서 음성 재생이 지원되지 않습니다 — "전체 화면"을 눌러 현지인에게 직접 보여주세요.',
};

// Preload Web Speech voices as early as possible
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const warmVoices = () => {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      voicesLoaded = true;
    }
  };
  warmVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', warmVoices);
  }
}

function clearTimers() {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  if (startWatchdogTimer) {
    clearTimeout(startWatchdogTimer);
    startWatchdogTimer = null;
  }
}

/**
 * Stop any currently playing audio or speech synthesis cleanly
 */
export function stopSpeech() {
  playbackToken += 1;
  clearTimers();

  if (sharedAudio) {
    try {
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // Ignore media reset errors
    }
  }

  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore cancel errors
    }
  }
}

function pickBestVietnameseVoice(voices = []) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const viVoices = voices.filter((v) => {
    const l = (v.lang || '').toLowerCase();
    return l === 'vi-vn' || l === 'vi_vn' || l.startsWith('vi');
  });
  if (viVoices.length === 0) return null;

  const preferred = viVoices.find((v) =>
    /google|linh|hoaimy|namminh|an\b|natural|vietnam/i.test(v.name || '')
  );
  return preferred || viVoices[0];
}

function speakWithWebSpeech(text, token, onDone, onError, lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    onError(UNSUPPORTED_MSG[lang] || UNSUPPORTED_MSG.en);
    onDone();
    return;
  }

  const synth = window.speechSynthesis;

  const launch = () => {
    if (token !== playbackToken) return;

    const voices = synth.getVoices() || [];
    const viVoice = pickBestVietnameseVoice(voices);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = viVoice?.lang || 'vi-VN';
    utterance.rate = 0.88;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    if (viVoice) {
      utterance.voice = viVoice;
    }

    // Pin reference to avoid Chromium garbage collection dropping onend
    activeUtterance = utterance;

    let started = false;
    let finished = false;
    const finishOnce = (failed = false) => {
      if (finished || token !== playbackToken) return;
      finished = true;
      clearTimers();
      activeUtterance = null;
      if (failed) {
        onError(UNSUPPORTED_MSG[lang] || UNSUPPORTED_MSG.en);
      }
      onDone();
    };

    utterance.onstart = () => {
      started = true;
      if (startWatchdogTimer) {
        clearTimeout(startWatchdogTimer);
        startWatchdogTimer = null;
      }
    };

    utterance.onend = () => finishOnce(false);
    utterance.onerror = (evt) => {
      // 'canceled' / 'interrupted' happens when user clicks another card -> not an error
      const errCode = evt?.error || '';
      if (errCode === 'canceled' || errCode === 'interrupted') {
        finishOnce(false);
      } else {
        finishOnce(true);
      }
    };

    try {
      synth.speak(utterance);
      // Fix Chromium stuck-paused queue bug
      if (typeof synth.resume === 'function') {
        synth.resume();
      }
    } catch {
      finishOnce(true);
      return;
    }

    // If speech never starts (common on browsers with no TTS backend), exit gracefully instead of hanging forever
    startWatchdogTimer = setTimeout(() => {
      if (!started && !synth.speaking && token === playbackToken) {
        try {
          synth.cancel();
        } catch {
          // Ignore
        }
        finishOnce(true);
      }
    }, 1800);

    // Hard safety cap so UI button is guaranteed to reset
    safetyTimer = setTimeout(() => {
      finishOnce(false);
    }, Math.max(5000, text.length * 180));
  };

  // Avoid Chrome/Safari race where cancel() immediately before speak() drops the new utterance
  const needsCancel = synth.speaking || synth.pending;
  if (needsCancel) {
    try {
      synth.cancel();
    } catch {
      // Ignore
    }
    setTimeout(launch, 60);
  } else if (!voicesLoaded && (synth.getVoices() || []).length === 0) {
    setTimeout(launch, 120);
  } else {
    launch();
  }
}

/**
 * Speak a Vietnamese phrase clearly.
 * Supports both legacy signature: speakVietnamese(text, onEnd, lang)
 * and options signature: speakVietnamese(text, { onEnd, onError }, lang)
 */
export function speakVietnamese(text, callbacksOrOnEnd, lang = 'vi') {
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
  const onEnd =
    typeof callbacksOrOnEnd === 'function'
      ? callbacksOrOnEnd
      : typeof callbacksOrOnEnd?.onEnd === 'function'
      ? callbacksOrOnEnd.onEnd
      : () => {};
  const onError =
    typeof callbacksOrOnEnd === 'object' && typeof callbacksOrOnEnd?.onError === 'function'
      ? callbacksOrOnEnd.onError
      : () => {};

  if (!cleanText) {
    onEnd();
    return;
  }

  // Stop previous playback and capture a fresh token
  stopSpeech();
  const myToken = playbackToken;

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const canUseAudio = typeof window !== 'undefined' && typeof Audio !== 'undefined';

  if (isOnline && canUseAudio) {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = 'auto';
    }

    const audio = sharedAudio;
    let settled = false;

    const fallbackToWebSpeech = () => {
      if (settled || myToken !== playbackToken) return;
      settled = true;
      clearTimers();
      audio.onended = null;
      audio.onerror = null;
      speakWithWebSpeech(cleanText, myToken, onEnd, onError, lang);
    };

    const finishAudio = () => {
      if (settled || myToken !== playbackToken) return;
      settled = true;
      clearTimers();
      audio.onended = null;
      audio.onerror = null;
      onEnd();
    };

    audio.onended = finishAudio;
    audio.onerror = fallbackToWebSpeech;

    // Set src and call play() SYNCHRONOUSLY inside user gesture for iOS Safari compatibility
    audio.src = `/api/tts?text=${encodeURIComponent(cleanText)}&lang=vi`;
    audio.defaultPlaybackRate = 0.95;
    audio.playbackRate = 0.95;

    // Safety timeout in case audio stream stalls silently
    safetyTimer = setTimeout(() => {
      if (!settled && myToken === playbackToken) {
        if (audio.paused || audio.currentTime === 0) {
          fallbackToWebSpeech();
        } else {
          finishAudio();
        }
      }
    }, Math.max(8000, cleanText.length * 220));

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          fallbackToWebSpeech();
        });
      }
      return;
    } catch {
      fallbackToWebSpeech();
      return;
    }
  }

  // Offline or Audio unavailable -> Web Speech API directly
  speakWithWebSpeech(cleanText, myToken, onEnd, onError, lang);
}
