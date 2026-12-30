import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  fetchAllSosSessions,
  fetchSessionMessages,
  sendAdminSosReply,
  updateSosSessionStatus,
  deleteSosSession,
  subscribeAdminSosChat,
  getSosChatStorageMode,
} from '../../utils/sosChat';
import {
  MessageCircle,
  Send,
  MapPin,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Loader2,
  Languages,
  Ship,
  Database,
  ShieldCheck,
  User,
} from 'lucide-react';

const LANG_BADGE = {
  vi: '🇻🇳 VI',
  en: '🇬🇧 EN',
  zh: '🇨🇳 ZH',
  kr: '🇰🇷 KR',
};

export default function AdminSosChatInbox({ initialSessionId = '' }) {
  const { config } = useConfig();
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(initialSessionId || '');
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [storageMode, setStorageMode] = useState('checking');

  const msgBoxRef = useRef(null);

  const loadSessions = useCallback(async () => {
    const list = await fetchAllSosSessions(config);
    setSessions(list);
    setStorageMode(getSosChatStorageMode());
    setLoading(false);

    if (initialSessionId && list.some((s) => s.id === initialSessionId)) {
      setSelectedSessionId(initialSessionId);
    } else if (list.length > 0) {
      setSelectedSessionId((prev) => (prev && list.some((s) => s.id === prev) ? prev : list[0].id));
    } else {
      setSelectedSessionId('');
    }
  }, [config, initialSessionId]);

  const loadMessages = useCallback(async () => {
    if (!selectedSessionId) {
      setMessages([]);
      return;
    }
    const list = await fetchSessionMessages(selectedSessionId, config);
    setMessages(list);
  }, [selectedSessionId, config]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions, config.sosChatSessions]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages, config.sosChatSessions]);

  // Subscribe to dedicated Supabase tables Realtime
  useEffect(() => {
    const unsub = subscribeAdminSosChat(() => {
      loadSessions();
      loadMessages();
    });
    return unsub;
  }, [loadSessions, loadMessages]);

  useEffect(() => {
    if (msgBoxRef.current) {
      msgBoxRef.current.scrollTop = msgBoxRef.current.scrollHeight;
    }
  }, [messages.length]);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || null;
  const totalUnread = sessions.reduce((sum, s) => sum + (Number(s.unread_admin) || 0), 0);

  const handleSelectSession = async (sess) => {
    setSelectedSessionId(sess.id);
    if (Number(sess.unread_admin) > 0) {
      await updateSosSessionStatus(sess.id, { unread_admin: 0 });
      setSessions((prev) =>
        prev.map((item) => (item.id === sess.id ? { ...item, unread_admin: 0 } : item))
      );
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedSession || !replyText.trim() || sending) return;

    setSending(true);
    try {
      const res = await sendAdminSosReply({
        sessionId: selectedSession.id,
        text: replyText.trim(),
        passengerLang: selectedSession.language || 'en',
        autoTranslate,
      });
      setReplyText('');
      if (res?.message) {
        setMessages((prev) => [...prev, res.message]);
      }
      await loadSessions();
    } finally {
      setSending(false);
    }
  };

  const handleToggleResolved = async () => {
    if (!selectedSession) return;
    const nextStatus = selectedSession.status === 'resolved' ? 'open' : 'resolved';
    await updateSosSessionStatus(selectedSession.id, { status: nextStatus, unread_admin: 0 });
    await loadSessions();
  };

  const handleDeleteSession = async (sessId) => {
    if (!window.confirm('Xóa toàn bộ hội thoại SOS này?')) return;
    await deleteSosSession(sessId);
    await loadSessions();
  };

  return (
    <div className="bg-white p-5 rounded-3xl border-2 border-teal/40 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-2">
            <MessageCircle className="w-5 h-5 text-teal shrink-0" />
            <span>8.0 HỘP THƯ CHAT TRỰC TIẾP SOS VỚI HÀNH KHÁCH ({sessions.length})</span>
            {totalUnread > 0 && (
              <span className="bg-sos text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                {totalUnread} tin mới
              </span>
            )}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1.5 flex-wrap">
            <Database className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>
              Chế độ lưu trữ:{' '}
              {storageMode === 'dedicated' ? (
                <strong className="text-emerald-700">Bảng Supabase Realtime riêng (sos_chat_sessions)</strong>
              ) : (
                <strong className="text-amber-700">
                  Dự phòng trên app_config (chạy tệp supabase/sos_chat.sql để tối ưu tốc độ)
                </strong>
              )}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadSessions();
            loadMessages();
          }}
          className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-navy px-3 py-1.5 rounded-xl flex items-center space-x-1.5 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-teal" />
          <span>Làm mới</span>
        </button>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin text-teal" />
          <span>Đang tải các cuộc trò chuyện SOS...</span>
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-6 text-center space-y-1">
          <MessageCircle className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-600">
            Chưa có tin nhắn nào từ Kênh Chat Trực Tiếp SOS.
          </p>
          <p className="text-[11px] text-slate-400">
            Khi hành khách nhắn tại Tab An toàn &amp; SOS, hội thoại sẽ hiển thị ngay lập tức tại đây (và tự báo qua Telegram nếu đã cấu hình).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left: Sessions List */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {sessions.map((sess) => {
              const active = sess.id === selectedSessionId;
              const unread = Number(sess.unread_admin) || 0;
              return (
                <div
                  key={sess.id}
                  onClick={() => handleSelectSession(sess)}
                  className={`p-3 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                    active
                      ? 'border-navy bg-navy/5 shadow-sm'
                      : unread > 0
                      ? 'border-sos/40 bg-rose-50/50 hover:border-sos'
                      : 'border-slate-200 bg-slate-50 hover:border-teal/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-navy text-white">
                      {LANG_BADGE[sess.language] || (sess.language || 'EN').toUpperCase()}
                    </span>
                    <div className="flex items-center space-x-1">
                      {unread > 0 && (
                        <span className="bg-sos text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                          {unread}
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          sess.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {sess.status === 'resolved' ? 'Đã xử lý' : 'Đang mở'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-black text-navy truncate flex items-center space-x-1">
                    <User className="w-3 h-3 text-teal shrink-0" />
                    <span>{sess.passenger_label || `Khách #${sess.id.slice(-5)}`}</span>
                  </p>

                  {sess.ship_name && (
                    <p className="text-[10px] font-bold text-slate-500 truncate flex items-center space-x-1">
                      <Ship className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{sess.ship_name}</span>
                    </p>
                  )}

                  <p className="text-[11px] text-slate-600 truncate">{sess.last_message}</p>
                </div>
              );
            })}
          </div>

          {/* Right: Active Conversation */}
          <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
            {selectedSession ? (
              <>
                {/* Thread Header */}
                <div className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-navy truncate">
                      {selectedSession.passenger_label || `Hành khách #${selectedSession.id.slice(-5)}`}{' '}
                      <span className="text-teal-dark">
                        ({LANG_BADGE[selectedSession.language] || selectedSession.language})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Tàu: <strong>{selectedSession.ship_name || 'Chưa rõ'}</strong> • Mã phiên:{' '}
                      <span className="font-mono">{selectedSession.id}</span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleToggleResolved}
                      className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center space-x-1 border transition-all ${
                        selectedSession.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-white hover:bg-emerald-50 text-navy border-slate-200'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {selectedSession.status === 'resolved' ? 'Mở lại' : 'Đánh dấu Đã xử lý'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteSession(selectedSession.id)}
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                      title="Xóa hội thoại"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Messages Stream */}
                <div
                  ref={msgBoxRef}
                  className="p-4 space-y-3 flex-1 max-h-[290px] min-h-[200px] overflow-y-auto"
                >
                  {messages.map((m) => {
                    const isAdmin = m.sender === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm space-y-1 ${
                            isAdmin
                              ? 'bg-navy text-white rounded-tr-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 font-bold">
                            <span className="flex items-center space-x-1">
                              {isAdmin && <ShieldCheck className="w-3 h-3 text-teal-light" />}
                              <span>{isAdmin ? 'Trực ban Cảng' : 'Hành khách'}</span>
                            </span>
                            <span>
                              {m.created_at
                                ? new Date(m.created_at).toLocaleTimeString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : ''}
                            </span>
                          </div>

                          <p className="leading-relaxed whitespace-pre-line font-medium">{m.text}</p>

                          {m.translated_text && m.translated_text !== m.text && (
                            <p
                              className={`text-[11px] pt-1 border-t ${
                                isAdmin
                                  ? 'border-white/15 text-teal-light'
                                  : 'border-slate-100 text-teal-dark font-semibold'
                              }`}
                            >
                              {isAdmin ? '🌐 Bản dịch gửi khách: ' : '🇻🇳 Dịch tiếng Việt: '}
                              {m.translated_text}
                            </p>
                          )}

                          {m.gps && m.gps.lat && m.gps.lng && (
                            <a
                              href={`https://www.google.com/maps?q=${m.gps.lat},${m.gps.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 text-[11px] font-bold bg-rose-50 text-sos border border-rose-200 px-2 py-0.5 rounded-full hover:bg-sos hover:text-white transition-all"
                            >
                              <MapPin className="w-3 h-3" />
                              <span>
                                GPS: {m.gps.lat}, {m.gps.lng} (Mở Bản đồ)
                              </span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Admin Reply Form */}
                <form
                  onSubmit={handleSendReply}
                  className="bg-white border-t border-slate-200 p-3 space-y-2"
                >
                  {selectedSession.language && selectedSession.language !== 'vi' && (
                    <label className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoTranslate}
                        onChange={(e) => setAutoTranslate(e.target.checked)}
                        className="rounded text-teal focus:ring-teal"
                      />
                      <Languages className="w-3.5 h-3.5 text-teal" />
                      <span>
                        Tự động dịch câu trả lời tiếng Việt sang{' '}
                        <strong>{selectedSession.language.toUpperCase()}</strong> (cần GEMINI_API_KEY)
                      </span>
                    </label>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Nhập phản hồi cho hành khách (gõ tiếng Việt)..."
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-teal"
                    />
                    <button
                      type="submit"
                      disabled={sending || !replyText.trim()}
                      className="bg-teal hover:bg-teal-dark disabled:opacity-50 text-white font-black px-4 py-2 rounded-xl text-xs flex items-center space-x-1.5 shadow transition-all shrink-0"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>Gửi</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400">
                Chọn một cuộc trò chuyện bên trái để xem và trả lời.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
