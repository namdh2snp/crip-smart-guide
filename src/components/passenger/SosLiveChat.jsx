import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { pickLocalized } from '../../utils/i18n';
import { getSelectedShip } from '../../utils/ships';
import {
  getOrCreatePassengerSessionId,
  getSavedPassengerLabel,
  savePassengerLabel,
  fetchSessionMeta,
  fetchSessionMessages,
  sendPassengerSosMessage,
  updateSosSessionStatus,
  subscribeSessionMessages,
  translateSosText,
  buildWhatsAppDirectUrl,
  buildZaloDirectUrl,
  buildSosForwardText,
  normalizeWhatsAppDigits,
  normalizeZaloDigits,
} from '../../utils/sosChat';
import {
  MessageCircle,
  Send,
  Crosshair,
  MapPin,
  Loader2,
  ShieldCheck,
  ExternalLink,
  Check,
  User,
  X,
  Clock,
  UserCheck,
} from 'lucide-react';

const UI = {
  title: {
    vi: 'CHAT TRỰC TIẾP VỚI TRỰC BAN CẢNG (SOS)',
    en: 'DIRECT LIVE CHAT WITH PORT DUTY OFFICER',
    zh: '直接连线港口值班安全员（SOS实时对话）',
    kr: '항구 당직 보안요원 실시간 직통 채팅 (SOS)',
  },
  liveBadge: {
    vi: 'TRỰC TUYẾN 24/7',
    en: 'LIVE 24/7',
    zh: '24小时在线',
    kr: '24시간 실시간',
  },
  namePlaceholder: {
    vi: 'Tên / Số phòng tàu của bạn (không bắt buộc)',
    en: 'Your Name / Cabin No. (optional)',
    zh: '您的姓名 / 客舱号（选填）',
    kr: '성함 / 객실 번호 (선택 사항)',
  },
  inputPlaceholder: {
    vi: 'Nhập tin nhắn cần Trực ban Cảng hỗ trợ ngay...',
    en: 'Type your message to the Port Duty Officer...',
    zh: '输入需要港口值班人员协助的消息...',
    kr: '항구 당직자에게 보낼 메시지를 입력하세요...',
  },
  attachGps: {
    vi: 'Đính kèm GPS',
    en: 'Attach GPS',
    zh: '附带GPS位置',
    kr: 'GPS 위치 첨부',
  },
  gpsAttached: {
    vi: 'Đã đính kèm GPS',
    en: 'GPS attached',
    zh: '已附带GPS',
    kr: 'GPS 첨부됨',
  },
  gpsLocating: {
    vi: 'Đang định vị...',
    en: 'Locating...',
    zh: '定位中...',
    kr: '위치 확인 중...',
  },
  gpsFailed: {
    vi: 'Chưa lấy được GPS — bạn vẫn có thể nhắn tin trực tiếp.',
    en: 'Could not read GPS — you can still send your message directly.',
    zh: '暂未获取到GPS — 您仍可直接发送消息。',
    kr: 'GPS를 가져오지 못했습니다 — 메시지는 그대로 전송할 수 있습니다.',
  },
  quickAppsLabel: {
    vi: 'Hoặc nhắn trực tiếp qua ứng dụng điện thoại (tự điền thông tin):',
    en: 'Or message directly via phone app (auto-filled with your details):',
    zh: '或通过手机通讯软件直接联系（自动填入信息）：',
    kr: '또는 모바일 메신저로 바로 문의 (정보 자동 입력):',
  },
  whatsappBtn: {
    vi: 'Nhắn WhatsApp Trực ban',
    en: 'Chat via WhatsApp',
    zh: '通过 WhatsApp 联系',
    kr: 'WhatsApp으로 문의',
  },
  zaloBtn: {
    vi: 'Nhắn Zalo Trực ban',
    en: 'Chat via Zalo',
    zh: '通过 Zalo 联系',
    kr: 'Zalo로 문의',
  },
  zaloCopiedHint: {
    vi: 'Đã sao chép nội dung + GPS! Dán vào Zalo để gửi ngay.',
    en: 'Copied message & GPS! Paste in Zalo to send immediately.',
    zh: '已复制消息与GPS位置！打开Zalo粘贴即可发送。',
    kr: '메시지와 GPS가 복사되었습니다! Zalo에 붙여넣어 보내세요.',
  },
  sentHint: {
    vi: 'Đã gửi tới Trực ban Cảng',
    en: 'Delivered to Port Duty Officer',
    zh: '已送达港口值班室',
    kr: '항구 당직실로 전송됨',
  },
  autoAckNotice: {
    vi: 'Trực ban Cảng CRIP đã tiếp nhận yêu cầu của bạn và đang kết nối nhân viên hỗ trợ trong ít phút. Nếu khẩn cấp y tế hoặc an ninh, vui lòng bấm gọi ngay Hotline 24/7 phía trên.',
    en: 'CRIP Port Duty Desk has received your request and is connecting a staff member shortly. For urgent medical or security emergencies, please tap the 24/7 Hotline above.',
    zh: '金兰国际港值班室已收到您的求助，工作人员将尽快回复您。如遇紧急医疗或安全情况，请立即点击上方24小时急救热线。',
    kr: '깜라인 국제항 당직실에서 요청을 접수했으며 곧 담당 직원이 답변드릴 예정입니다. 긴급 의료·보안 상황 시 상단 24시간 핫라인으로 바로 전화해 주세요.',
  },
  assistedByLabel: {
    vi: 'Đang được hỗ trợ trực tiếp bởi Trực ban Cảng',
    en: 'Port Duty Officer is currently assisting you',
    zh: '港口值班人员正在为您一对一协助',
    kr: '항구 당직 담당자가 실시간으로 지원 중입니다',
  },
  youLabel: {
    vi: 'Bạn',
    en: 'You',
    zh: '您',
    kr: '나',
  },
  officerLabel: {
    vi: 'Trực ban Cảng CRIP',
    en: 'CRIP Duty Officer',
    zh: '金兰港值班员',
    kr: 'CRIP 당직자',
  },
  viewMap: {
    vi: 'Xem vị trí',
    en: 'View GPS',
    zh: '查看位置',
    kr: '위치 보기',
  },
  quickPrompts: {
    vi: [
      'Tôi cần hỗ trợ khẩn cấp tại cảng',
      'Tôi bị lỡ xe Shuttle / cần về tàu gấp',
      'Tôi gặp vấn đề với tài xế taxi',
      'Tôi cần hỗ trợ y tế ngay',
    ],
    en: [
      'I need urgent port assistance',
      'I missed the shuttle / need to return to ship',
      'I have an issue with a taxi driver',
      'I need medical assistance right away',
    ],
    zh: [
      '我需要港口紧急协助',
      '我错过了穿梭巴士，急需回船',
      '我与出租车司机遇到问题',
      '我需要紧急医疗帮助',
    ],
    kr: [
      '항구 긴급 지원이 필요합니다',
      '셔틀버스를 놓쳐 급히 배로 돌아가야 합니다',
      '택시 기사와 문제가 발생했습니다',
      '긴급 의료 지원이 필요합니다',
    ],
  },
};

export default function SosLiveChat({ compact = false } = {}) {
  const { config } = useConfig();
  const { currentLang } = useLanguage();

  const sosChatCfg = config.sosChat || {};
  const isEnabled = sosChatCfg.enabled !== false;

  const sessionId = useMemo(() => getOrCreatePassengerSessionId(), []);
  const activeShip = getSelectedShip(config);

  const [sessionMeta, setSessionMeta] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [passengerLabel, setPassengerLabel] = useState(() => getSavedPassengerLabel());
  const [gps, setGps] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsNotice, setGpsNotice] = useState('');
  const [sending, setSending] = useState(false);
  const [deliveryToast, setDeliveryToast] = useState('');
  const [zaloToast, setZaloToast] = useState(false);
  const [liveTranslations, setLiveTranslations] = useState({});

  const listRef = useRef(null);
  const pendingTranslationsRef = useRef(new Set());

  const pick = (obj) => obj?.[currentLang] || obj?.en || obj?.vi || '';
  const officerName = pickLocalized(sosChatCfg.dutyOfficerName, currentLang) || pick(UI.officerLabel);
  const welcomeMsg = pickLocalized(sosChatCfg.welcomeMessage, currentLang);
  const quickPrompts = UI.quickPrompts[currentLang] || UI.quickPrompts.en;

  const isStoredTranslationMatchingLang = (translated, lang) => {
    const t = String(translated || '').trim();
    if (!t) return false;
    if (lang === 'zh') return /[\u4E00-\u9FFF]/.test(t);
    if (lang === 'kr') return /[\uAC00-\uD7AF]/.test(t);
    if (lang === 'en') return !/[\u4E00-\u9FFF\uAC00-\uD7AF]/.test(t);
    return true;
  };

  const refreshMessages = async () => {
    const [list, meta] = await Promise.all([
      fetchSessionMessages(sessionId, config),
      fetchSessionMeta(sessionId, config),
    ]);
    setMessages(list);
    if (meta) setSessionMeta(meta);
  };

  useEffect(() => {
    if (!isEnabled) return;
    refreshMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnabled, sessionId, config.sosChatSessions]);

  useEffect(() => {
    if (!isEnabled) return undefined;
    const unsub = subscribeSessionMessages(sessionId, () => {
      refreshMessages();
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEnabled, sessionId]);

  // Keep session language in sync when passenger switches site language mid-chat
  useEffect(() => {
    if (!isEnabled || !sessionMeta?.id || !currentLang) return;
    if (sessionMeta.language !== currentLang) {
      updateSosSessionStatus(sessionMeta.id, { language: currentLang })
        .then(() => {
          setSessionMeta((prev) => (prev ? { ...prev, language: currentLang } : prev));
        })
        .catch(() => {});
    }
  }, [isEnabled, sessionMeta?.id, sessionMeta?.language, currentLang]);

  // Live fallback translation for any staff reply missing translation or from a different language
  useEffect(() => {
    if (!isEnabled || !currentLang || currentLang === 'vi') return undefined;
    let cancelled = false;

    const toTranslate = messages.filter((msg) => {
      if (msg.sender !== 'admin' || !msg.text) return false;
      const cacheKey = `${msg.id}::${currentLang}`;
      if (liveTranslations[cacheKey] || pendingTranslationsRef.current.has(cacheKey)) {
        return false;
      }
      if (isStoredTranslationMatchingLang(msg.translated_text, currentLang)) {
        return false;
      }
      return true;
    });

    if (toTranslate.length === 0) return undefined;

    toTranslate.forEach((msg) => {
      const cacheKey = `${msg.id}::${currentLang}`;
      pendingTranslationsRef.current.add(cacheKey);
      translateSosText(msg.text, currentLang, 'vi')
        .then((translated) => {
          if (!cancelled && translated && translated !== msg.text) {
            setLiveTranslations((prev) => ({ ...prev, [cacheKey]: translated }));
          }
        })
        .finally(() => {
          pendingTranslationsRef.current.delete(cacheKey);
        });
    });

    return () => {
      cancelled = true;
    };
  }, [isEnabled, messages, currentLang, liveTranslations]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleAttachGps = () => {
    if (!('geolocation' in navigator)) {
      setGpsNotice(pick(UI.gpsFailed));
      return;
    }
    setGpsLoading(true);
    setGpsNotice('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsLoading(false);
      },
      () => {
        setGpsNotice(pick(UI.gpsFailed));
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 15000 }
    );
  };

  const handleSend = async (customText) => {
    const textToSend = (typeof customText === 'string' ? customText : inputText).trim();
    if (!textToSend || sending) return;

    setSending(true);
    setDeliveryToast('');
    if (passengerLabel.trim()) {
      savePassengerLabel(passengerLabel.trim());
    }

    const tempId = `temp_${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      session_id: sessionId,
      sender: 'passenger',
      text: textToSend,
      translated_text: '',
      gps: gps || null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    if (typeof customText !== 'string') setInputText('');

    try {
      const res = await sendPassengerSosMessage({
        sessionId,
        text: textToSend,
        shipName: activeShip?.name || config.ship?.name || '',
        language: currentLang,
        passengerLabel: passengerLabel.trim(),
        gps,
        discordNotifyEnabled: sosChatCfg.discordNotifyEnabled !== false,
      });

      if (res?.message) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? res.message : m))
        );
      }
      setGps(null);
      setDeliveryToast(pick(UI.sentHint));
      setTimeout(() => setDeliveryToast(''), 3500);
    } finally {
      setSending(false);
    }
  };

  const latestTextForApp =
    inputText.trim() ||
    [...messages].reverse().find((m) => m.sender === 'passenger')?.text ||
    quickPrompts[0];

  const hasWhatsapp = Boolean(normalizeWhatsAppDigits(sosChatCfg.whatsappNumber));
  const hasZalo = Boolean(normalizeZaloDigits(sosChatCfg.zaloNumber));

  const whatsappUrl = hasWhatsapp
    ? buildWhatsAppDirectUrl(sosChatCfg.whatsappNumber, {
        text: latestTextForApp,
        shipName: activeShip?.name || '',
        gps,
        lang: currentLang,
      })
    : '';

  const zaloUrl = hasZalo ? buildZaloDirectUrl(sosChatCfg.zaloNumber) : '';

  const handleOpenZalo = () => {
    const textCopy = buildSosForwardText({
      text: latestTextForApp,
      shipName: activeShip?.name || '',
      gps,
      lang: currentLang,
    });
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(textCopy).catch(() => {});
      setZaloToast(true);
      setTimeout(() => setZaloToast(false), 4000);
    }
  };

  const hasPassengerSent = messages.some((m) => m.sender === 'passenger');
  const hasAdminReplied = messages.some((m) => m.sender === 'admin');
  const isStaffAssigned = Boolean(sessionMeta?.assigned_to && String(sessionMeta.assigned_to).trim());

  if (!isEnabled) return null;

  return (
    <div className="bg-white rounded-3xl overflow-hidden shadow-sm border-2 border-teal/40">
      {/* Header */}
      <div className="bg-gradient-to-r from-navy via-navy-dark to-slate-900 text-white px-5 py-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center space-x-2 min-w-0">
          <MessageCircle className="w-5 h-5 text-teal-light shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider truncate">
              {pick(UI.title)}
            </h2>
            <p className="text-[11px] text-slate-300 font-medium truncate">
              {officerName}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center space-x-1 text-[10px] font-black uppercase bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-2.5 py-1 rounded-full shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{pick(UI.liveBadge)}</span>
        </span>
      </div>

      <div className="p-4 space-y-3">
        {/* Live Staff Assigned Indicator (when duty officer claims the chat) */}
        {isStaffAssigned && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-3 py-1.5 text-[11px] font-bold flex items-center space-x-1.5">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{pick(UI.assistedByLabel)}</span>
          </div>
        )}

        {/* Optional Passenger Name / Cabin */}
        <div className="relative">
          <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={passengerLabel}
            onChange={(e) => setPassengerLabel(e.target.value)}
            onBlur={() => savePassengerLabel(passengerLabel)}
            placeholder={pick(UI.namePlaceholder)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>

        {/* Live 2-Way Messages Stream */}
        <div
          ref={listRef}
          className={`bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2.5 overflow-y-auto ${
            compact ? 'max-h-48' : 'max-h-64'
          }`}
        >
          {/* Welcome message from Duty Officer */}
          {welcomeMsg && (
            <div className="flex items-start space-x-2">
              <div className="w-7 h-7 rounded-full bg-navy text-teal-light flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-3 py-2 text-xs text-slate-800 shadow-sm max-w-[85%]">
                <span className="block text-[10px] font-black text-teal-dark mb-0.5">
                  {pick(UI.officerLabel)}
                </span>
                <p className="leading-relaxed">{welcomeMsg}</p>
              </div>
            </div>
          )}

          {/* Live Messages */}
          {messages.map((msg) => {
            const isPassenger = msg.sender === 'passenger';
            const liveTr = liveTranslations[`${msg.id}::${currentLang}`] || '';
            const resolvedTranslated =
              !isPassenger && currentLang !== 'vi'
                ? liveTr ||
                  (isStoredTranslationMatchingLang(msg.translated_text, currentLang)
                    ? msg.translated_text
                    : '')
                : '';
            const displayAdminText = resolvedTranslated || msg.text;

            return (
              <div
                key={msg.id}
                className={`flex ${isPassenger ? 'justify-end' : 'justify-start items-start space-x-2'}`}
              >
                {!isPassenger && (
                  <div className="w-7 h-7 rounded-full bg-navy text-teal-light flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`rounded-2xl px-3 py-2 text-xs max-w-[85%] shadow-sm space-y-1 ${
                    isPassenger
                      ? 'bg-navy text-white rounded-tr-sm'
                      : 'bg-white border border-teal/40 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] opacity-80 font-bold">
                    <span>{isPassenger ? pick(UI.youLabel) : pick(UI.officerLabel)}</span>
                    <span>
                      {msg.created_at
                        ? new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>

                  <p className="leading-relaxed whitespace-pre-line font-medium">
                    {isPassenger ? msg.text : displayAdminText}
                  </p>

                  {!isPassenger &&
                    currentLang !== 'vi' &&
                    resolvedTranslated &&
                    resolvedTranslated !== msg.text && (
                      <p className="text-[10px] text-slate-400 border-t border-slate-100 pt-1">
                        {msg.text}
                      </p>
                    )}

                  {msg.gps && msg.gps.lat && msg.gps.lng && (
                    <a
                      href={`https://www.google.com/maps?q=${msg.gps.lat},${msg.gps.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isPassenger
                          ? 'bg-white/15 text-teal-light hover:bg-white/25'
                          : 'bg-teal/10 text-teal-dark'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>
                        {pick(UI.viewMap)} ({msg.gps.lat}, {msg.gps.lng})
                      </span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}

          {/* Reassuring Auto-Acknowledge Banner while waiting for duty staff during peak hours */}
          {hasPassengerSent && !hasAdminReplied && (
            <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl px-3 py-2 text-[11px] font-semibold flex items-start space-x-2 leading-relaxed">
              <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{pick(UI.autoAckNotice)}</span>
            </div>
          )}
        </div>

        {/* Quick SOS Starter Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => handleSend(prompt)}
              className="shrink-0 text-[11px] font-bold bg-rose-50 hover:bg-sos hover:text-white text-sos border border-rose-200 px-2.5 py-1 rounded-full transition-all"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Composer + GPS Attach */}
        <div className="space-y-1.5">
          {gps && (
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-2.5 py-1 text-[11px] font-bold">
              <span className="flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {pick(UI.gpsAttached)}: {gps.lat}, {gps.lng}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setGps(null)}
                className="text-emerald-700 hover:text-sos p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {gpsNotice && (
            <p className="text-[11px] text-amber-700 font-semibold px-1">{gpsNotice}</p>
          )}

          {deliveryToast && (
            <p className="text-[11px] text-emerald-700 font-bold flex items-center space-x-1 px-1">
              <Check className="w-3.5 h-3.5" />
              <span>{deliveryToast}</span>
            </p>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAttachGps}
              disabled={gpsLoading}
              title={pick(UI.attachGps)}
              className={`p-2.5 rounded-xl border transition-all shrink-0 ${
                gps
                  ? 'bg-emerald-100 border-emerald-300 text-emerald-700'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-navy'
              }`}
            >
              {gpsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-teal" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={pick(UI.inputPlaceholder)}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-teal"
            />

            <button
              type="button"
              disabled={sending || !inputText.trim()}
              onClick={() => handleSend()}
              className="bg-teal hover:bg-teal-dark disabled:opacity-50 text-white font-black p-2.5 rounded-xl shadow transition-all shrink-0"
              aria-label="Send"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* 1-Tap Direct Forwarding to WhatsApp & Zalo */}
        {(hasWhatsapp || hasZalo) && (
          <div className="pt-2.5 border-t border-slate-200 space-y-2">
            <p className="text-[11px] font-bold text-slate-500">
              {pick(UI.quickAppsLabel)}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {hasWhatsapp && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs shadow-sm flex items-center justify-center space-x-1.5 transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{pick(UI.whatsappBtn)}</span>
                  <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                </a>
              )}

              {hasZalo && (
                <a
                  href={zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleOpenZalo}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-2.5 px-3 rounded-xl text-xs shadow-sm flex items-center justify-center space-x-1.5 transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{pick(UI.zaloBtn)}</span>
                  <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                </a>
              )}
            </div>

            {zaloToast && (
              <p className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3 py-1.5">
                ✓ {pick(UI.zaloCopiedHint)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
