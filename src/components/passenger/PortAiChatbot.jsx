import React, { useState, useRef, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { pickLocalized } from '../../utils/i18n';
import { askChatbot } from '../../utils/chatbot';
import {
  Bot,
  Sparkles,
  Send,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Globe,
  BookOpen,
  ExternalLink,
  Loader2,
  MessageCircle,
  Headset,
  ArrowRight,
} from 'lucide-react';

const STAFF_CHAT_UI = {
  btnTitle: {
    vi: 'Liên hệ trực tiếp với Nhân viên Cảng',
    en: 'Chat Live with Port Staff',
    zh: '直接联系港口工作人员（在线客服）',
    kr: '항구 직원과 실시간 채팅',
  },
  btnSubtitle: {
    vi: 'Chat online 24/7 • Tự động dịch 4 ngôn ngữ & gửi GPS',
    en: '24/7 Online Desk • Auto-translation & GPS sharing',
    zh: '24小时在线值班 • 自动翻译并支持发送GPS定位',
    kr: '24시간 온라인 당직 • 자동 번역 및 GPS 위치 공유',
  },
  openNow: {
    vi: 'Mở Chat Online',
    en: 'Open Live Chat',
    zh: '进入在线聊天',
    kr: '실시간 채팅 열기',
  },
  liveTag: {
    vi: 'TRỰC TUYẾN 24/7',
    en: 'LIVE 24/7',
    zh: '24小时在线',
    kr: '24시간 실시간',
  },
};

/**
 * Safely render simple inline markdown (**bold**, _italic_, *italic*, and `code`) + line breaks as React nodes.
 */
function renderFormattedText(text = '') {
  const lines = String(text).split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_|\*[^*\n]+\*)/g);
    return (
      <span key={lineIdx} className="block leading-relaxed">
        {parts.map((part, partIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIdx} className="font-extrabold text-navy">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={partIdx}
                className="px-1.5 py-0.5 rounded bg-slate-200/80 text-navy font-mono text-[11px] font-bold"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          if (
            (part.startsWith('_') && part.endsWith('_') && part.length > 2) ||
            (part.startsWith('*') && part.endsWith('*') && part.length > 2)
          ) {
            return (
              <em key={partIdx} className="italic text-slate-600">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={partIdx}>{part}</React.Fragment>;
        })}
      </span>
    );
  });
}

export default function PortAiChatbot({ onOpenStaffChat } = {}) {
  const { config, t } = useConfig();
  const { currentLang } = useLanguage();

  const chatbotConfig = config.chatbot || {};
  const liveStaffChatEnabled = config.sosChat?.enabled !== false && typeof onOpenStaffChat === 'function';
  const pickUi = (obj) => obj?.[currentLang] || obj?.en || obj?.vi || '';

  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (expanded && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading, expanded]);

  if (chatbotConfig.enabled === false) {
    return null;
  }

  const assistantName = pickLocalized(chatbotConfig.assistantName, currentLang, 'CRIP AI');
  const welcomeMessage = pickLocalized(chatbotConfig.welcomeMessage, currentLang, '');
  const suggestions = Array.isArray(chatbotConfig.suggestedQuestions)
    ? chatbotConfig.suggestedQuestions
    : [];

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const webSearchEnabled = chatbotConfig.enableWebSearch !== false && isOnline;

  const getSourceMeta = (source) => {
    switch (source) {
      case 'web':
        return {
          label: t('chatbotSourceWeb', currentLang),
          icon: Globe,
          className: 'bg-teal/10 text-teal-dark border-teal/30',
        };
      case 'ai':
        return {
          label: t('chatbotSourceAi', currentLang),
          icon: Sparkles,
          className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        };
      case 'trained':
        return {
          label: t('chatbotSourceTrained', currentLang),
          icon: BookOpen,
          className: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      default:
        return {
          label: t('chatbotSourceCms', currentLang),
          icon: Bot,
          className: 'bg-slate-100 text-slate-600 border-slate-200',
        };
    }
  };

  const sendMessage = async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || loading) return;

    if (!expanded) {
      setExpanded(true);
    }

    const userMsg = {
      id: 'u_' + Date.now(),
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await askChatbot({
        message: trimmed,
        history: messages,
        lang: currentLang,
        config,
        noMatchFallback: t('chatbotNoMatch', currentLang),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: 'a_' + Date.now(),
          role: 'assistant',
          text: reply.text || t('chatbotNoMatch', currentLang),
          source: reply.source || 'cms',
          citations: reply.citations || [],
          suggestStaffChat: Boolean(reply.suggestStaffChat),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([]);
    setInput('');
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden transition-all">
      {/* Compact Header Bar */}
      <div className="bg-gradient-to-r from-navy via-navy-dark to-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center space-x-2.5 text-left min-w-0 flex-1 min-h-[44px]"
        >
          <div className="w-10 h-10 rounded-2xl bg-teal/20 border border-teal/40 flex items-center justify-center shrink-0 relative">
            <Bot className="w-5 h-5 text-teal-light" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-navy absolute -top-0.5 -right-0.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5 flex-wrap gap-y-0.5">
              <h2 className="text-sm font-black tracking-tight text-white truncate">
                {assistantName}
              </h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal/25 text-teal-light border border-teal/40 inline-flex items-center space-x-1 shrink-0">
                <Sparkles className="w-2.5 h-2.5" />
                <span>
                  {webSearchEnabled
                    ? t('chatbotBadge', currentLang)
                    : t('chatbotBadgeOffline', currentLang)}
                </span>
              </span>
            </div>
            {!expanded && (
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                {welcomeMessage}
              </p>
            )}
          </div>
        </button>

        <div className="flex items-center space-x-1 shrink-0">
          {expanded && messages.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              title={t('chatbotReset', currentLang)}
              aria-label={t('chatbotReset', currentLang)}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold flex items-center space-x-1 transition-all min-h-[40px]"
            aria-expanded={expanded}
          >
            <span className="hidden sm:inline">
              {expanded ? t('chatbotCollapse', currentLang) : t('chatbotExpand', currentLang)}
            </span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Conversation Stream */}
      {expanded && (
        <div className="bg-surface/80 border-b border-slate-200 px-3.5 py-3.5 max-h-[380px] overflow-y-auto space-y-3 animate-fadeIn">
          {/* Welcome Assistant Bubble */}
          <div className="flex items-start space-x-2">
            <div className="w-7 h-7 rounded-xl bg-teal text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 shadow-sm max-w-[88%]">
              {renderFormattedText(welcomeMessage)}
            </div>
          </div>

          {/* Chat Turns */}
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="bg-navy text-white rounded-2xl rounded-tr-md px-3.5 py-2.5 text-xs sm:text-sm font-medium shadow-sm max-w-[85%] leading-relaxed">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const meta = getSourceMeta(msg.source);
            const SourceIcon = meta.icon;

            return (
              <div key={msg.id} className="flex items-start space-x-2">
                <div className="w-7 h-7 rounded-xl bg-teal text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 shadow-sm max-w-[88%] space-y-2">
                  <div className="space-y-1">{renderFormattedText(msg.text)}</div>

                  {/* Direct Live Staff Chat Handoff CTA when AI suggests human help */}
                  {msg.suggestStaffChat && liveStaffChatEnabled && (
                    <button
                      type="button"
                      onClick={onOpenStaffChat}
                      className="w-full bg-teal hover:bg-teal-dark active:scale-[0.99] text-white font-black text-xs px-3 py-2 rounded-xl shadow-sm flex items-center justify-between gap-2 transition-all"
                    >
                      <span className="flex items-center space-x-1.5 min-w-0">
                        <Headset className="w-4 h-4 shrink-0" />
                        <span className="truncate">{pickUi(STAFF_CHAT_UI.btnTitle)}</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}

                  {/* Source Badge */}
                  <div className="pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.className}`}
                    >
                      <SourceIcon className="w-3 h-3 shrink-0" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {/* Web Citations (when Gemini used Google Search Grounding) */}
                  {Array.isArray(msg.citations) && msg.citations.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">
                        {t('chatbotSourcesLabel', currentLang)}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations.map((cite, idx) => (
                          <a
                            key={idx}
                            href={cite.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center space-x-1 text-[10px] font-bold text-navy bg-slate-100 hover:bg-teal/15 hover:text-teal-dark px-2 py-1 rounded-lg border border-slate-200 transition-all max-w-full"
                          >
                            <ExternalLink className="w-2.5 h-2.5 text-teal shrink-0" />
                            <span className="truncate max-w-[180px]">{cite.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex items-start space-x-2">
              <div className="w-7 h-7 rounded-xl bg-teal text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-xs text-slate-500 font-semibold flex items-center space-x-2 shadow-sm">
                <Loader2 className="w-3.5 h-3.5 text-teal animate-spin" />
                <span>{t('chatbotThinking', currentLang)}</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Quick 1-Tap Suggested Questions & Input Bar */}
      <div className="p-3.5 space-y-3 bg-white">
        {suggestions.length > 0 && (
          <div className="space-y-1.5">
            {!expanded && (
              <p className="text-[11px] font-bold text-slate-500 flex items-center space-x-1">
                <MessageCircle className="w-3.5 h-3.5 text-teal" />
                <span>{t('chatbotSuggestedLabel', currentLang)}</span>
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((item) => {
                const qText = pickLocalized(item.text, currentLang);
                if (!qText) return null;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={loading}
                    onClick={() => sendMessage(qText)}
                    className="text-left text-xs font-bold text-navy bg-slate-50 hover:bg-teal/10 hover:text-teal-dark hover:border-teal/40 border border-slate-200 px-3 py-2 rounded-2xl transition-all active:scale-95 disabled:opacity-50"
                  >
                    {qText}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Question Input Form */}
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onFocus={() => {
              if (!expanded) setExpanded(true);
            }}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chatbotPlaceholder', currentLang)}
            disabled={loading}
            className="flex-1 bg-slate-50 border border-slate-300 rounded-2xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal focus:bg-white min-h-[44px]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={t('chatbotSend', currentLang)}
            className="bg-navy hover:bg-navy-light disabled:opacity-50 text-white font-black px-4 py-2.5 rounded-2xl shadow-sm flex items-center justify-center space-x-1.5 transition-all active:scale-95 min-h-[44px] min-w-[44px] shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin text-teal-light" />
            ) : (
              <Send className="w-4 h-4 text-teal-light" />
            )}
            <span className="text-xs hidden sm:inline">{t('chatbotSend', currentLang)}</span>
          </button>
        </form>

        {/* Direct 1-Tap Button: Contact Port Staff (Switches to Configured Online Live Chat) */}
        {liveStaffChatEnabled && (
          <button
            type="button"
            onClick={onOpenStaffChat}
            className="w-full bg-gradient-to-r from-teal/10 via-emerald-50 to-teal/10 hover:from-teal hover:to-teal-dark text-navy hover:text-white border-2 border-teal/40 hover:border-teal rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-all active:scale-[0.99] group shadow-xs"
          >
            <div className="flex items-center space-x-2.5 min-w-0 text-left">
              <div className="w-9 h-9 rounded-xl bg-teal text-white group-hover:bg-white group-hover:text-teal flex items-center justify-center shrink-0 relative shadow-sm transition-colors">
                <Headset className="w-4 h-4" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white absolute -top-0.5 -right-0.5 animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5 flex-wrap">
                  <span className="text-xs font-black tracking-tight truncate">
                    {pickUi(STAFF_CHAT_UI.btnTitle)}
                  </span>
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 group-hover:bg-white/20 group-hover:text-white shrink-0">
                    {pickUi(STAFF_CHAT_UI.liveTag)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 group-hover:text-teal-light font-semibold truncate">
                  {pickUi(STAFF_CHAT_UI.btnSubtitle)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center space-x-1 text-[11px] font-black text-teal-dark group-hover:text-white shrink-0">
              <span className="hidden sm:inline">{pickUi(STAFF_CHAT_UI.openNow)}</span>
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
