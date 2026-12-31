import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  fetchAllSosSessions,
  fetchSessionMessages,
  sendAdminSosReply,
  updateSosSessionStatus,
  deleteSosSession,
  subscribeAdminSosChat,
  getSosChatStorageMode,
  getSavedAdminStaffName,
  saveAdminStaffName,
  playAdminAlertSound,
  ADMIN_QUICK_REPLIES,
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
  Bell,
  BellOff,
  Search,
  AlertTriangle,
  UserCheck,
  UserMinus,
  Zap,
} from 'lucide-react';

const LANG_BADGE = {
  vi: '🇻🇳 VI',
  en: '🇬🇧 EN',
  zh: '🇨🇳 ZH',
  kr: '🇰🇷 KR',
};

const STAFF_PRESETS = ['Trực ban Cảng', 'An ninh Cổng 2', 'Điều phối viên', 'Y tế Cảng'];

export default function AdminSosChatInbox({
  initialSessionId = '',
  lockedStaffName = '',
  allowDelete = true,
}) {
  const { config } = useConfig();
  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(initialSessionId || '');
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [replyLangOverride, setReplyLangOverride] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [storageMode, setStorageMode] = useState('checking');

  // Multi-staff & High-concurrency Queue Controls
  const [customStaffName, setCustomStaffName] = useState(() => getSavedAdminStaffName());
  const staffName = lockedStaffName ? lockedStaffName : customStaffName;
  const setStaffName = setCustomStaffName;
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [filterMode, setFilterMode] = useState('all'); // all | urgent | unread | unclaimed | open | resolved
  const [shipFilter, setShipFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const msgBoxRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const loadSessions = useCallback(async () => {
    const list = await fetchAllSosSessions(config);
    setSessions(list);
    setStorageMode(getSosChatStorageMode());
    setLoading(false);

    if (initialSessionId && list.some((s) => s.id === initialSessionId)) {
      setSelectedSessionId(initialSessionId);
    } else if (list.length > 0) {
      setSelectedSessionId((prev) =>
        prev && list.some((s) => s.id === prev) ? prev : list[0].id
      );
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

  // Subscribe to Realtime updates + play chime on incoming passenger message
  useEffect(() => {
    const unsub = subscribeAdminSosChat((source, payload) => {
      if (
        source === 'message' &&
        payload?.eventType === 'INSERT' &&
        payload?.new?.sender === 'passenger' &&
        soundEnabledRef.current
      ) {
        playAdminAlertSound('normal');
      }
      if (
        source === 'session' &&
        (payload?.eventType === 'INSERT' || payload?.eventType === 'UPDATE') &&
        payload?.new?.priority === 'urgent' &&
        Number(payload?.new?.unread_admin) > 0 &&
        soundEnabledRef.current
      ) {
        playAdminAlertSound('urgent');
      }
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

  // Unique ship names for multi-ship filtering
  const shipOptions = useMemo(() => {
    const set = new Set();
    sessions.forEach((s) => {
      if (s.ship_name && s.ship_name.trim()) set.add(s.ship_name.trim());
    });
    return Array.from(set);
  }, [sessions]);

  // Live queue counters
  const stats = useMemo(() => {
    let urgent = 0;
    let unread = 0;
    let unclaimed = 0;
    let open = 0;
    let resolved = 0;
    for (const s of sessions) {
      const isRes = s.status === 'resolved';
      if (isRes) {
        resolved += 1;
      } else {
        open += 1;
        if (s.priority === 'urgent') urgent += 1;
        if (!s.assigned_to || !String(s.assigned_to).trim()) unclaimed += 1;
      }
      if (Number(s.unread_admin) > 0) unread += 1;
    }
    return { total: sessions.length, urgent, unread, unclaimed, open, resolved };
  }, [sessions]);

  // Apply filter pills + ship filter + keyword search
  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filterMode === 'urgent' && (s.priority !== 'urgent' || s.status === 'resolved')) return false;
      if (filterMode === 'unread' && !(Number(s.unread_admin) > 0)) return false;
      if (filterMode === 'unclaimed' && (s.status === 'resolved' || (s.assigned_to && String(s.assigned_to).trim()))) return false;
      if (filterMode === 'open' && s.status === 'resolved') return false;
      if (filterMode === 'resolved' && s.status !== 'resolved') return false;

      if (shipFilter !== 'all' && (s.ship_name || '').trim() !== shipFilter) return false;

      if (q) {
        const hay = `${s.passenger_label || ''} ${s.ship_name || ''} ${s.last_message || ''} ${s.assigned_to || ''} ${s.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, filterMode, shipFilter, searchQuery]);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || null;
  const effectiveReplyLang = replyLangOverride || selectedSession?.language || 'en';
  const totalUnreadMsgs = sessions.reduce((sum, s) => sum + (Number(s.unread_admin) || 0), 0);

  const handleSelectSession = async (sess) => {
    setSelectedSessionId(sess.id);
    setReplyLangOverride('');
    if (Number(sess.unread_admin) > 0) {
      await updateSosSessionStatus(sess.id, { unread_admin: 0 });
      setSessions((prev) =>
        prev.map((item) => (item.id === sess.id ? { ...item, unread_admin: 0 } : item))
      );
    }
  };

  const handleClaimSession = async (sess) => {
    const effectiveStaff = staffName.trim() || 'Trực ban Cảng';
    if (!lockedStaffName) saveAdminStaffName(effectiveStaff);
    await updateSosSessionStatus(sess.id, { assigned_to: effectiveStaff, unread_admin: 0 });
    await loadSessions();
  };

  const handleReleaseSession = async (sess) => {
    await updateSosSessionStatus(sess.id, { assigned_to: '' });
    await loadSessions();
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedSession || !replyText.trim() || sending) return;

    const effectiveStaff = staffName.trim() || 'Trực ban Cảng';
    if (!lockedStaffName) saveAdminStaffName(effectiveStaff);
    setSending(true);
    try {
      const res = await sendAdminSosReply({
        sessionId: selectedSession.id,
        text: replyText.trim(),
        passengerLang: effectiveReplyLang,
        autoTranslate,
        staffName: selectedSession.assigned_to || effectiveStaff,
        senderName: effectiveStaff,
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

  const handleSendQuickReply = async (qr) => {
    if (!selectedSession || sending) return;
    const pLang = effectiveReplyLang;
    const viText = qr.text.vi;
    const preTranslated = autoTranslate && pLang !== 'vi' ? qr.text[pLang] || qr.text.en : '';
    const effectiveStaff = staffName.trim() || 'Trực ban Cảng';
    if (!lockedStaffName) saveAdminStaffName(effectiveStaff);

    setSending(true);
    try {
      const res = await sendAdminSosReply({
        sessionId: selectedSession.id,
        text: viText,
        presetTranslatedText: preTranslated,
        passengerLang: pLang,
        autoTranslate: false,
        staffName: selectedSession.assigned_to || effectiveStaff,
        senderName: effectiveStaff,
      });
      if (res?.message) {
        setMessages((prev) => [...prev, res.message]);
      }
      await loadSessions();
    } finally {
      setSending(false);
    }
  };

  const handleChangePriority = async (nextPriority) => {
    if (!selectedSession) return;
    await updateSosSessionStatus(selectedSession.id, { priority: nextPriority });
    await loadSessions();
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
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex flex-wrap items-center gap-2">
            <MessageCircle className="w-5 h-5 text-teal shrink-0" />
            <span>
              {lockedStaffName
                ? `HỘP THƯ CHUNG CA TRỰC SOS (${sessions.length})`
                : `8.0 TRUNG TÂM ĐIỀU PHỐI CHAT TRỰC TIẾP SOS (${sessions.length})`}
            </span>
            {stats.urgent > 0 && (
              <span className="bg-sos text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                🚨 {stats.urgent} KHẨN CẤP
              </span>
            )}
            {totalUnreadMsgs > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                {totalUnreadMsgs} tin chưa đọc
              </span>
            )}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1.5 flex-wrap">
            <Database className="w-3.5 h-3.5 text-teal shrink-0" />
            <span>
              Lưu trữ:{' '}
              {storageMode === 'dedicated' ? (
                <strong className="text-emerald-700">
                  Bảng Supabase Realtime riêng (chịu tải nhiều khách đồng thời)
                </strong>
              ) : (
                <strong className="text-amber-700">
                  Chế độ dự phòng app_config — nên chạy supabase/sos_chat.sql trước khi đón tàu lớn
                </strong>
              )}
            </span>
          </p>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playAdminAlertSound('normal');
            }}
            className={`text-xs font-bold px-3 py-1.5 rounded-xl flex items-center space-x-1.5 border transition-all ${
              soundEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
            title="Bật/tắt chuông báo khi có tin nhắn SOS mới"
          >
            {soundEnabled ? (
              <Bell className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <BellOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Chuông: Bật' : 'Chuông: Tắt'}</span>
          </button>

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
      </div>

      {/* Staff Identity & Multi-Person Coordination Bar */}
      {lockedStaffName ? (
        <div className="bg-teal/10 border border-teal/30 rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-navy font-bold">
            <UserCheck className="w-4 h-4 text-teal shrink-0" />
            <span>
              Tài khoản đang trực: <strong className="text-teal-dark">{lockedStaffName}</strong>
            </span>
          </div>
          <span className="text-[11px] font-semibold text-slate-600">
            Hộp thư chung: Mọi Staff trong ca đều thấy &amp; có thể phối hợp trả lời cùng lúc (tự ghi rõ tên bộ phận gửi từng tin)
          </span>
        </div>
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black text-navy uppercase flex items-center space-x-1">
              <UserCheck className="w-3.5 h-3.5 text-teal" />
              <span>Ca trực của bạn:</span>
            </span>
            <input
              type="text"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              onBlur={() => saveAdminStaffName(staffName)}
              placeholder="Nhập tên / ca trực..."
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-navy w-40"
            />
            <div className="flex flex-wrap gap-1">
              {STAFF_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setStaffName(preset);
                    saveAdminStaffName(preset);
                  }}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${
                    staffName === preset
                      ? 'bg-navy text-white border-navy'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-teal'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Triage Queue Filter Pills + Ship Filter + Search */}
      {sessions.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `Tất cả (${stats.total})` },
              { id: 'urgent', label: `🚨 Khẩn cấp (${stats.urgent})`, danger: stats.urgent > 0 },
              { id: 'unread', label: `Chưa đọc (${stats.unread})` },
              { id: 'unclaimed', label: `Chưa ai nhận (${stats.unclaimed})` },
              { id: 'open', label: `Đang mở (${stats.open})` },
              { id: 'resolved', label: `Đã xử lý (${stats.resolved})` },
            ].map((pill) => {
              const active = filterMode === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterMode(pill.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border transition-all ${
                    active
                      ? pill.danger
                        ? 'bg-sos text-white border-sos shadow-sm'
                        : 'bg-navy text-white border-navy shadow-sm'
                      : pill.danger
                      ? 'bg-rose-50 text-sos border-rose-200 hover:bg-rose-100'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="relative sm:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên khách, số phòng, tàu, nhân viên nhận ca hoặc nội dung..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs font-medium text-navy focus:outline-none focus:ring-2 focus:ring-teal"
              />
            </div>

            {shipOptions.length > 0 && (
              <select
                value={shipFilter}
                onChange={(e) => setShipFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-navy focus:outline-none focus:ring-2 focus:ring-teal"
              >
                <option value="all">🚢 Tất cả tàu ({shipOptions.length})</option>
                {shipOptions.map((ship) => (
                  <option key={ship} value={ship}>
                    {ship}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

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
            Khi hành khách nhắn tại Tab An toàn &amp; SOS, hội thoại sẽ tự phân loại mức độ ưu tiên và hiển thị ngay tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left: Triage-Sorted Sessions Queue */}
          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {filteredSessions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                Không có hội thoại nào khớp bộ lọc hiện tại.
              </div>
            ) : (
              filteredSessions.map((sess) => {
                const active = sess.id === selectedSessionId;
                const unread = Number(sess.unread_admin) || 0;
                const isUrgent = sess.priority === 'urgent' && sess.status !== 'resolved';
                const isHigh = sess.priority === 'high' && sess.status !== 'resolved';

                return (
                  <div
                    key={sess.id}
                    onClick={() => handleSelectSession(sess)}
                    className={`p-3 rounded-2xl border-2 cursor-pointer transition-all space-y-1 ${
                      active
                        ? 'border-navy bg-navy/5 shadow-sm'
                        : isUrgent
                        ? 'border-sos bg-rose-50/80 shadow-sm'
                        : isHigh
                        ? 'border-amber-300 bg-amber-50/40 hover:border-amber-400'
                        : unread > 0
                        ? 'border-teal/60 bg-teal/5 hover:border-teal'
                        : 'border-slate-200 bg-slate-50 hover:border-teal/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center space-x-1">
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-navy text-white">
                          {LANG_BADGE[sess.language] || (sess.language || 'EN').toUpperCase()}
                        </span>
                        {isUrgent && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-sos text-white animate-pulse">
                            🚨 KHẨN
                          </span>
                        )}
                        {isHigh && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-500 text-white">
                            🟠 Ưu tiên
                          </span>
                        )}
                      </div>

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
                              : 'bg-slate-200 text-slate-700'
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

                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      {sess.ship_name ? (
                        <span className="font-bold text-slate-500 truncate flex items-center space-x-1">
                          <Ship className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{sess.ship_name}</span>
                        </span>
                      ) : (
                        <span />
                      )}

                      {sess.assigned_to ? (
                        <span className="font-extrabold text-teal-dark bg-teal/10 px-1.5 py-0.5 rounded-md shrink-0">
                          👤 {sess.assigned_to}
                        </span>
                      ) : (
                        sess.status !== 'resolved' && (
                          <span className="font-bold text-rose-600 shrink-0">Chưa ai nhận</span>
                        )
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 truncate">{sess.last_message}</p>
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Active Conversation + Quick Replies */}
          <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
            {selectedSession ? (
              <>
                {/* Thread Header with Staff Claim & Priority Selector */}
                <div className="bg-white border-b border-slate-200 px-4 py-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-navy truncate flex items-center space-x-1.5">
                        <span>
                          {selectedSession.passenger_label ||
                            `Hành khách #${selectedSession.id.slice(-5)}`}
                        </span>
                        <span className="text-teal-dark">
                          ({LANG_BADGE[selectedSession.language] || selectedSession.language})
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Tàu: <strong>{selectedSession.ship_name || 'Chưa rõ'}</strong> • Đang phụ
                        trách:{' '}
                        <strong className={selectedSession.assigned_to ? 'text-teal-dark' : 'text-rose-600'}>
                          {selectedSession.assigned_to || 'Chưa có nhân viên nhận'}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {/* Claim / Release Button */}
                      {selectedSession.assigned_to === (staffName.trim() || 'Trực ban Cảng') ? (
                        <button
                          type="button"
                          onClick={() => handleReleaseSession(selectedSession)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                          <span>Nhả ca</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleClaimSession(selectedSession)}
                          className="text-[11px] font-black px-2.5 py-1.5 rounded-xl flex items-center space-x-1 bg-teal hover:bg-teal-dark text-white shadow-sm"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Nhận xử lý</span>
                        </button>
                      )}

                      {/* Priority Override */}
                      <select
                        value={selectedSession.priority || 'normal'}
                        onChange={(e) => handleChangePriority(e.target.value)}
                        className="text-[11px] font-bold px-2 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-navy"
                        title="Mức độ ưu tiên"
                      >
                        <option value="urgent">🚨 Khẩn cấp</option>
                        <option value="high">🟠 Ưu tiên cao</option>
                        <option value="normal">🔵 Thường</option>
                      </select>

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
                          {selectedSession.status === 'resolved' ? 'Mở lại' : 'Đã xử lý'}
                        </span>
                      </button>

                      {allowDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(selectedSession.id)}
                          className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                          title="Xóa hội thoại"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Messages Stream */}
                <div
                  ref={msgBoxRef}
                  className="p-4 space-y-3 flex-1 max-h-[260px] min-h-[180px] overflow-y-auto"
                >
                  {messages.map((m) => {
                    const isAdmin = m.sender === 'admin';
                    const senderLabel = isAdmin
                      ? m.sender_name || 'Trực ban Cảng'
                      : 'Hành khách';
                    const isOtherTeammate =
                      isAdmin &&
                      m.sender_name &&
                      staffName.trim() &&
                      m.sender_name !== staffName.trim();
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm space-y-1 ${
                            isAdmin
                              ? isOtherTeammate
                                ? 'bg-slate-700 text-white rounded-tr-sm'
                                : 'bg-navy text-white rounded-tr-sm'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] opacity-80 font-bold">
                            <span className="flex items-center space-x-1">
                              {isAdmin && <ShieldCheck className="w-3 h-3 text-teal-light" />}
                              <span>{senderLabel}</span>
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

                {/* 6 One-Tap 4-Language Canned Quick Replies */}
                <div className="bg-slate-100/80 border-t border-slate-200 px-3 py-2 space-y-1.5">
                  <div className="flex items-center space-x-1 text-[10px] font-black uppercase text-navy">
                    <Zap className="w-3 h-3 text-amber-500" />
                    <span>
                      Trả lời nhanh 1 chạm (đã dịch sẵn 4 ngôn ngữ VI/EN/ZH/KR — không cần chờ AI):
                    </span>
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    {ADMIN_QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr.id}
                        type="button"
                        disabled={sending}
                        onClick={() => handleSendQuickReply(qr)}
                        className="shrink-0 bg-white hover:bg-teal hover:text-white text-navy border border-slate-300 hover:border-teal text-[11px] font-bold px-2.5 py-1 rounded-xl shadow-sm transition-all"
                      >
                        {qr.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Admin / Staff Shared Reply Form */}
                <form
                  onSubmit={handleSendReply}
                  className="bg-white border-t border-slate-200 p-3 space-y-2"
                >
                  {selectedSession.assigned_to &&
                    selectedSession.assigned_to !== (staffName.trim() || 'Trực ban Cảng') && (
                      <div className="bg-teal/10 border border-teal/25 text-navy rounded-xl px-2.5 py-1.5 text-[11px] font-semibold">
                        👥 <strong>{selectedSession.assigned_to}</strong> đang phụ trách chính — bạn (
                        <strong>{staffName.trim() || 'Trực ban Cảng'}</strong>) vẫn có thể nhắn phối
                        hợp trả lời khách trực tiếp bên dưới.
                      </div>
                    )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoTranslate}
                        onChange={(e) => setAutoTranslate(e.target.checked)}
                        className="rounded text-teal focus:ring-teal"
                      />
                      <Languages className="w-3.5 h-3.5 text-teal" />
                      <span>Tự động dịch câu trả lời sang:</span>
                    </label>

                    <select
                      value={replyLangOverride}
                      onChange={(e) => setReplyLangOverride(e.target.value)}
                      disabled={!autoTranslate}
                      className="text-[11px] font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-navy disabled:opacity-50"
                      title="Chọn ngôn ngữ dịch cho hành khách"
                    >
                      <option value="">
                        Tự theo khách ({LANG_BADGE[selectedSession.language] || (selectedSession.language || 'EN').toUpperCase()})
                      </option>
                      <option value="en">🇬🇧 Tiếng Anh (EN)</option>
                      <option value="zh">🇨🇳 Tiếng Trung (ZH)</option>
                      <option value="kr">🇰🇷 Tiếng Hàn (KR)</option>
                      <option value="vi">🇻🇳 Tiếng Việt (Không dịch)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Trả lời khách với tên "${staffName.trim() || 'Trực ban Cảng'}" (gõ tiếng Việt)...`}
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
              <div className="p-8 text-center text-xs text-slate-400 flex flex-col items-center justify-center space-y-2">
                <AlertTriangle className="w-6 h-6 text-slate-300" />
                <span>Chọn một cuộc trò chuyện bên trái để nhận xử lý và trả lời.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
