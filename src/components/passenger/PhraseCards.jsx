import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { speakVietnamese, stopSpeech } from '../../utils/speech';
import {
  Volume2,
  Square,
  MessageSquareQuote,
  Maximize2,
  X,
  AlertCircle,
} from 'lucide-react';

export default function PhraseCards() {
  const { config, t } = useConfig();
  const { currentLang } = useLanguage();
  const [playingId, setPlayingId] = useState(null);
  const [fullscreenCard, setFullscreenCard] = useState(null);
  const [audioNotice, setAudioNotice] = useState('');

  const phrases = config.phraseCards || [];

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleToggleSpeak = (phrase, e) => {
    if (e) e.stopPropagation();
    setAudioNotice('');

    if (playingId === phrase.id) {
      stopSpeech();
      setPlayingId(null);
      return;
    }

    setPlayingId(phrase.id);
    speakVietnamese(
      phrase.speechText || phrase.vietnamese,
      {
        onEnd: () => {
          setPlayingId((prev) => (prev === phrase.id ? null : prev));
        },
        onError: () => {
          setAudioNotice(t('phraseAudioUnavailable', currentLang));
        },
      },
      currentLang
    );
  };

  const getMeaning = (card) =>
    currentLang === 'vi'
      ? card.meaning?.vi || card.meaning?.en || ''
      : card.meaning?.[currentLang] || card.meaning?.en || '';

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase text-navy tracking-wider flex items-center space-x-1.5">
          <MessageSquareQuote className="w-4 h-4 text-teal shrink-0" />
          <span>{t('phrasesTitle', currentLang)}</span>
        </h2>
        <span className="text-[11px] text-slate-500 font-medium shrink-0">
          {t('phraseTapSpeakHint', currentLang)}
        </span>
      </div>

      {/* Non-blocking inline audio fallback hint if device blocks sound */}
      {audioNotice && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs text-amber-900 font-semibold animate-fadeIn">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{audioNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setAudioNotice('')}
            aria-label={t('closeModal', currentLang)}
            className="text-amber-700 hover:text-amber-950 p-0.5 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {phrases.map((card) => {
          const isPlaying = playingId === card.id;
          const translatedMeaning = getMeaning(card);

          return (
            <div
              key={card.id}
              role="button"
              tabIndex={0}
              onClick={() => handleToggleSpeak(card)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleToggleSpeak(card);
                }
              }}
              className={`p-4 rounded-2xl border-2 transition-all flex flex-col justify-between cursor-pointer select-none active:scale-[0.99] ${
                isPlaying
                  ? 'bg-teal/10 border-teal shadow-md ring-2 ring-teal/30'
                  : card.category === 'urgent'
                  ? 'bg-rose-50/70 border-sos/40 hover:border-sos shadow-sm'
                  : 'bg-slate-50/80 border-slate-200 hover:border-teal/60'
              }`}
            >
              <div>
                {/* Meaning in tourist's language */}
                {translatedMeaning && (
                  <p className="text-xs sm:text-sm font-extrabold text-navy mb-2 leading-snug">
                    {translatedMeaning}
                  </p>
                )}

                {/* Clear label indicating this box is Vietnamese for locals */}
                {currentLang !== 'vi' && (
                  <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-0.5">
                    {t('phraseVietnameseLabel', currentLang)}
                  </span>
                )}

                {/* Giant Vietnamese Text (for showing to Vietnamese locals) */}
                <h3 className="text-base sm:text-lg font-black text-navy tracking-tight leading-snug">
                  {card.vietnamese}
                </h3>

                {/* Phonetics */}
                {card.phonetic && (
                  <p className="text-xs text-teal-dark font-medium italic mt-1">
                    &quot;{card.phonetic}&quot;
                  </p>
                )}
              </div>

              {/* Action buttons: Fullscreen Show Card + Play/Stop Audio */}
              <div className="pt-3 mt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFullscreenCard(card);
                  }}
                  className="flex items-center space-x-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold text-slate-600 hover:text-navy bg-white hover:bg-slate-100 border border-slate-200 transition-all"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-navy" />
                  <span>{t('phraseFullscreenBtn', currentLang)}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleSpeak(card, e)}
                  className={`flex items-center space-x-1.5 py-1.5 px-3 rounded-xl text-xs font-bold transition-all ${
                    isPlaying
                      ? 'bg-teal text-white shadow'
                      : 'bg-navy hover:bg-navy-light text-white shadow-sm'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current animate-pulse" />
                      <span>{t('phraseStopButton', currentLang)}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-teal-light" />
                      <span>{t('speakButton', currentLang)}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fullscreen High-Contrast Show Card Modal (for taxi drivers & local staff) */}
      {fullscreenCard && (
        <div
          className="fixed inset-0 z-50 bg-navy/95 backdrop-blur-md flex flex-col justify-between p-5 text-white animate-fadeIn"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full mx-auto flex items-center justify-between">
            <span className="text-xs font-bold text-teal-light uppercase tracking-wider">
              {t('phraseShowLocalHint', currentLang)}
            </span>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setPlayingId(null);
                setFullscreenCard(null);
              }}
              aria-label={t('closeModal', currentLang)}
              className="p-2 rounded-full bg-white/15 hover:bg-sos text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="max-w-lg w-full mx-auto my-auto bg-white text-navy rounded-3xl p-6 sm:p-8 shadow-2xl border-4 border-teal text-center space-y-4">
            {getMeaning(fullscreenCard) && (
              <p className="text-sm sm:text-base font-extrabold text-slate-600">
                {getMeaning(fullscreenCard)}
              </p>
            )}

            <h3 className="text-2xl sm:text-4xl font-black text-navy leading-tight tracking-tight">
              {fullscreenCard.vietnamese}
            </h3>

            {fullscreenCard.phonetic && (
              <p className="text-sm sm:text-base text-teal-dark font-semibold italic">
                &quot;{fullscreenCard.phonetic}&quot;
              </p>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={(e) => handleToggleSpeak(fullscreenCard, e)}
                className={`w-full py-3.5 px-5 rounded-2xl text-sm sm:text-base font-black uppercase shadow-lg flex items-center justify-center space-x-2 transition-all ${
                  playingId === fullscreenCard.id
                    ? 'bg-sos text-white'
                    : 'bg-teal hover:bg-teal-dark text-white'
                }`}
              >
                {playingId === fullscreenCard.id ? (
                  <>
                    <Square className="w-5 h-5 fill-current animate-pulse" />
                    <span>{t('phraseStopButton', currentLang)}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-5 h-5" />
                    <span>{t('speakButton', currentLang)}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="max-w-lg w-full mx-auto text-center">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setPlayingId(null);
                setFullscreenCard(null);
              }}
              className="text-xs font-bold text-slate-300 hover:text-white px-4 py-2 rounded-full bg-white/10"
            >
              {t('closeModal', currentLang)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
