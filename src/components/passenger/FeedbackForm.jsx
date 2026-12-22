import React, { useState } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { saveFeedback } from '../../utils/storage';
import { Smile, Meh, Frown, Send, CheckCircle2 } from 'lucide-react';

export default function FeedbackForm() {
  const { t } = useConfig();
  const { currentLang } = useLanguage();

  const [ratings, setRatings] = useState({
    facility: 'happy',  // happy, neutral, unhappy
    service: 'happy',
    safety: 'happy'
  });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const criteria = [
    { key: 'facility', label: t('feedbackFacility', currentLang) },
    { key: 'service', label: t('feedbackService', currentLang) },
    { key: 'safety', label: t('feedbackSafety', currentLang) }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await saveFeedback({
        ratings,
        comment,
        language: currentLang
      });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase text-navy tracking-wider flex items-center space-x-1.5">
          <Smile className="w-4 h-4 text-teal shrink-0" />
          <span>{t('surveyTitle', currentLang)}</span>
        </h2>
        <span className="text-[10px] text-teal font-bold bg-teal/10 px-2 py-0.5 rounded-full shrink-0">
          {t('feedbackDurationBadge', currentLang)}
        </span>
      </div>

      {submitted ? (
        <div className="bg-teal/10 border border-teal/40 rounded-2xl p-5 text-center space-y-2 animate-fadeIn">
          <CheckCircle2 className="w-8 h-8 text-teal mx-auto" />
          <h3 className="font-black text-sm text-navy">{t('feedbackThanksTitle', currentLang)}</h3>
          <p className="text-xs text-slate-600">
            {t('feedbackThanksDesc', currentLang)}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            {criteria.map((item) => (
              <div key={item.key} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-navy pr-2">{item.label}</span>
                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRatings(prev => ({ ...prev, [item.key]: 'happy' }))}
                    className={`p-1.5 rounded-xl transition-all ${
                      ratings[item.key] === 'happy' ? 'bg-teal text-white shadow-sm scale-110' : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title={t('ratingHappy', currentLang)}
                  >
                    <Smile className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRatings(prev => ({ ...prev, [item.key]: 'neutral' }))}
                    className={`p-1.5 rounded-xl transition-all ${
                      ratings[item.key] === 'neutral' ? 'bg-amber-500 text-white shadow-sm scale-110' : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title={t('ratingNeutral', currentLang)}
                  >
                    <Meh className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRatings(prev => ({ ...prev, [item.key]: 'unhappy' }))}
                    className={`p-1.5 rounded-xl transition-all ${
                      ratings[item.key] === 'unhappy' ? 'bg-sos text-white shadow-sm scale-110' : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title={t('ratingUnhappy', currentLang)}
                  >
                    <Frown className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('feedbackCommentPlaceholder', currentLang)}
              rows="2"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-navy hover:bg-navy-light disabled:opacity-60 text-white font-black py-2.5 px-4 rounded-xl text-xs uppercase shadow transition-all flex items-center justify-center space-x-1.5"
          >
            <Send className="w-3.5 h-3.5 text-teal" />
            <span>{submitting ? '...' : t('submitFeedback', currentLang)}</span>
          </button>
        </form>
      )}
    </div>
  );
}
