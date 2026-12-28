/**
 * Web Speech API Helper for Vietnamese Phrase Cards
 */

const UNSUPPORTED_MSG = {
  vi: 'Trình duyệt của bạn không hỗ trợ đọc giọng nói (Web Speech API).',
  en: 'Your browser does not support voice playback (Web Speech API).',
  zh: '您的浏览器不支持语音朗读功能（Web Speech API）。',
  kr: '이 브라우저에서는 음성 재생(Web Speech API)을 지원하지 않습니다.',
};

export function speakVietnamese(text, onEnd, lang = 'vi') {
  if (!('speechSynthesis' in window)) {
    alert(UNSUPPORTED_MSG[lang] || UNSUPPORTED_MSG.en);
    if (onEnd) onEnd();
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'vi-VN';
  utterance.rate = 0.85; // Slightly slower for clear tourist comprehension
  utterance.pitch = 1.0;

  // Try to pick a Vietnamese voice if available
  const voices = window.speechSynthesis.getVoices();
  const viVoice = voices.find((v) => v.lang.toLowerCase().includes('vi'));
  if (viVoice) {
    utterance.voice = viVoice;
  }

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  utterance.onerror = () => {
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);
}
