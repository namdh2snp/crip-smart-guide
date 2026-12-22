import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { askChatbot } from '../../utils/chatbot';
import {
  Bot,
  Save,
  Check,
  Plus,
  Trash2,
  Globe,
  Sparkles,
  BookOpen,
  MessageSquarePlus,
  Play,
  Loader2,
  Info,
} from 'lucide-react';

const clone = (val, fallback) => JSON.parse(JSON.stringify(val ?? fallback));

const LANG_FIELDS = [
  { code: 'vi', label: '🇻🇳 Tiếng Việt (VI)' },
  { code: 'en', label: '🇬🇧 English (EN)' },
  { code: 'zh', label: '🇨🇳 中文 (ZH)' },
  { code: 'kr', label: '🇰🇷 한국어 (KR)' },
];

export default function Tab9Chatbot() {
  const { config, updateConfig, t } = useConfig();
  const [chatbot, setChatbot] = useState(() => clone(config.chatbot, {}));
  const [saved, setSaved] = useState(false);

  // Live test sandbox inside Tab 9
  const [testLang, setTestLang] = useState('vi');
  const [testInput, setTestInput] = useState('');
  const [testBusy, setTestBusy] = useState(false);
  const [testReply, setTestReply] = useState(null);

  useEffect(() => {
    setChatbot(clone(config.chatbot, {}));
  }, [config]);

  const handleSave = async (e) => {
    e.preventDefault();
    await updateConfig({
      ...config,
      chatbot,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // --- Suggested Questions CRUD ---
  const suggestions = Array.isArray(chatbot.suggestedQuestions) ? chatbot.suggestedQuestions : [];

  const handleAddSuggestion = () => {
    setChatbot({
      ...chatbot,
      suggestedQuestions: [
        ...suggestions,
        {
          id: 'sq_' + Date.now(),
          text: {
            vi: 'Câu hỏi gợi ý mới?',
            en: 'New suggested question?',
            zh: '新的推荐问题？',
            kr: '새로운 추천 질문?',
          },
        },
      ],
    });
  };

  const handleUpdateSuggestion = (idx, lang, value) => {
    const next = [...suggestions];
    next[idx] = {
      ...next[idx],
      text: { ...(next[idx].text || {}), [lang]: value },
    };
    setChatbot({ ...chatbot, suggestedQuestions: next });
  };

  const handleRemoveSuggestion = (idx) => {
    setChatbot({
      ...chatbot,
      suggestedQuestions: suggestions.filter((_, i) => i !== idx),
    });
  };

  // --- Knowledge Base (Admin Training Q&A) CRUD ---
  const kb = Array.isArray(chatbot.knowledgeBase) ? chatbot.knowledgeBase : [];

  const handleAddKbItem = () => {
    setChatbot({
      ...chatbot,
      knowledgeBase: [
        {
          id: 'kb_' + Date.now(),
          enabled: true,
          question: {
            vi: 'Câu hỏi thường gặp mới',
            en: 'New trained FAQ question',
            zh: '新训练的常见问题',
            kr: '새 학습 FAQ 질문',
          },
          keywords: 'từ khóa 1, keyword 1',
          answer: {
            vi: 'Nhập câu trả lời chính thức của Cảng tại đây...',
            en: 'Enter official Port answer here...',
            zh: '在此输入港口官方解答...',
            kr: '항만 공식 답변을 입력하세요...',
          },
        },
        ...kb,
      ],
    });
  };

  const handleUpdateKbField = (idx, field, value) => {
    const next = [...kb];
    next[idx] = { ...next[idx], [field]: value };
    setChatbot({ ...chatbot, knowledgeBase: next });
  };

  const handleUpdateKbLang = (idx, field, lang, value) => {
    const next = [...kb];
    next[idx] = {
      ...next[idx],
      [field]: { ...(next[idx][field] || {}), [lang]: value },
    };
    setChatbot({ ...chatbot, knowledgeBase: next });
  };

  const handleRemoveKbItem = (idx) => {
    setChatbot({
      ...chatbot,
      knowledgeBase: kb.filter((_, i) => i !== idx),
    });
  };

  // --- Quick Sandbox Test ---
  const handleRunTest = async () => {
    const q = testInput.trim();
    if (!q || testBusy) return;
    setTestBusy(true);
    setTestReply(null);
    try {
      const draftConfig = { ...config, chatbot };
      const res = await askChatbot({
        message: q,
        history: [],
        lang: testLang,
        config: draftConfig,
        noMatchFallback: t('chatbotNoMatch', testLang),
      });
      setTestReply(res);
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* 9.1 General Settings & Gemini Web Search */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-2">
            <Bot className="w-5 h-5 text-teal" />
            <span>9.1 CẤU HÌNH CHATBOT AI & TRA CỨU MẠNG</span>
          </h3>

          <div className="flex flex-wrap items-center gap-4">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={chatbot.enabled !== false}
                onChange={(e) => setChatbot({ ...chatbot, enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal" />
              <span className="ml-2 text-xs font-bold text-slate-700">
                {chatbot.enabled !== false ? 'Đang bật trên Tab 1' : 'Đang ẩn Chatbot'}
              </span>
            </label>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={chatbot.enableWebSearch !== false}
                onChange={(e) => setChatbot({ ...chatbot, enableWebSearch: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy" />
              <span className="ml-2 text-xs font-bold text-slate-700 flex items-center space-x-1">
                <Globe className="w-3.5 h-3.5 text-teal" />
                <span>Tra cứu mạng (Google Search)</span>
              </span>
            </label>
          </div>
        </div>

        <div className="bg-teal/5 border border-teal/25 rounded-2xl p-3.5 text-xs text-slate-700 flex items-start space-x-2.5">
          <Info className="w-4 h-4 text-teal shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p className="font-bold text-navy">
              Cơ chế hoạt động thông minh 2 lớp (Gemini AI + Tri thức Cảng):
            </p>
            <p>
              • Khi cấu hình biến môi trường <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono font-bold text-navy">GEMINI_API_KEY</code> trên <strong>Vercel → Settings → Environment Variables</strong>, Chatbot sẽ gọi <code className="font-mono">/api/chat</code> (Google Gemini + Google Search) để tự trả lời mọi câu hỏi mở theo thông tin mới nhất trên mạng, đồng thời <strong>ưu tiên tuyệt đối dữ liệu CMS &amp; các câu trả lời Admin huấn luyện bên dưới</strong>.
            </p>
            <p>
              • Khi mất mạng (Offline PWA) hoặc chưa thêm API key, Chatbot vẫn tự động trả lời ngay từ <strong>Kho Tri thức Admin</strong> và <strong>Dữ liệu trực tiếp của Cảng</strong> (giờ tàu, Wi-Fi, Shuttle, Taxi, bản đồ, lịch trình, SOS).
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center space-x-1">
            <Sparkles className="w-3.5 h-3.5 text-teal" />
            <span>Quy tắc &amp; Vai trò Huấn luyện AI (System Prompt):</span>
          </label>
          <textarea
            rows="3"
            value={chatbot.systemInstruction || ''}
            onChange={(e) => setChatbot({ ...chatbot, systemInstruction: e.target.value })}
            placeholder="Mô tả phong cách trả lời, quy định bắt buộc và phạm vi hỗ trợ của Trợ lý AI..."
            className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal"
          />
        </div>
      </div>

      {/* 9.2 Assistant Name & Welcome Message (4 languages) */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-black text-sm text-navy uppercase tracking-wider">
          9.2 TÊN TRỢ LÝ &amp; LỜI CHÀO ĐA NGÔN NGỮ (VI / EN / ZH / KR)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANG_FIELDS.map(({ code, label }) => (
            <div key={`name-${code}`}>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Tên Trợ lý — {label}:
              </label>
              <input
                type="text"
                value={chatbot.assistantName?.[code] || ''}
                onChange={(e) =>
                  setChatbot({
                    ...chatbot,
                    assistantName: { ...(chatbot.assistantName || {}), [code]: e.target.value },
                  })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {LANG_FIELDS.map(({ code, label }) => (
            <div key={`welcome-${code}`}>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Lời chào mở đầu — {label}:
              </label>
              <textarea
                rows="2"
                value={chatbot.welcomeMessage?.[code] || ''}
                onChange={(e) =>
                  setChatbot({
                    ...chatbot,
                    welcomeMessage: { ...(chatbot.welcomeMessage || {}), [code]: e.target.value },
                  })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 9.3 Quick Suggested Questions */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <MessageSquarePlus className="w-4 h-4 text-teal" />
            <span>9.3 CÂU HỎI GỢI Ý 1 CHẠM ({suggestions.length})</span>
          </h3>
          <button
            type="button"
            onClick={handleAddSuggestion}
            className="bg-teal hover:bg-teal-dark text-white font-bold text-xs py-2 px-3 rounded-xl flex items-center space-x-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Gợi Ý</span>
          </button>
        </div>

        <div className="space-y-3">
          {suggestions.map((sq, idx) => (
            <div
              key={sq.id || idx}
              className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 relative pr-10"
            >
              <button
                type="button"
                onClick={() => handleRemoveSuggestion(idx)}
                className="absolute top-3 right-3 text-rose-500 hover:text-rose-700 p-1"
                title="Xóa câu hỏi gợi ý"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANG_FIELDS.map(({ code, label }) => (
                  <div key={code}>
                    <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                      #{idx + 1} — {label}:
                    </label>
                    <input
                      type="text"
                      value={sq.text?.[code] || ''}
                      onChange={(e) => handleUpdateSuggestion(idx, code, e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 9.4 Admin-Trained Q&A Knowledge Base */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
              <BookOpen className="w-4 h-4 text-teal" />
              <span>9.4 KHO TRI THỨC HUẤN LUYỆN BỞI ADMIN ({kb.length} CẶP Q&amp;A)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chatbot luôn ưu tiên trả lời theo các mục bên dưới trước khi tìm thông tin mở trên mạng.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddKbItem}
            className="bg-navy hover:bg-navy-light text-white font-bold text-xs py-2 px-3.5 rounded-xl flex items-center space-x-1.5 shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4 text-teal-light" />
            <span>Thêm Câu Huấn Luyện Mới</span>
          </button>
        </div>

        <div className="space-y-4">
          {kb.length === 0 && (
            <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
              Chưa có mục huấn luyện nào. Bấm <strong>Thêm Câu Huấn Luyện Mới</strong> để dạy câu trả lời riêng cho Chatbot.
            </div>
          )}

          {kb.map((item, idx) => (
            <div
              key={item.id || idx}
              className={`p-4 rounded-2xl border space-y-3 transition-all ${
                item.enabled === false
                  ? 'bg-slate-100/80 border-slate-200 opacity-70'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                <div className="flex items-center space-x-2">
                  <span className="bg-navy text-white text-[10px] font-black px-2 py-0.5 rounded-md">
                    Q&amp;A #{idx + 1}
                  </span>
                  <label className="inline-flex items-center space-x-1.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={item.enabled !== false}
                      onChange={(e) => handleUpdateKbField(idx, 'enabled', e.target.checked)}
                      className="rounded border-slate-300 text-teal focus:ring-teal"
                    />
                    <span>Kích hoạt</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveKbItem(idx)}
                  className="text-rose-500 hover:text-rose-700 text-xs font-bold flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa</span>
                </button>
              </div>

              {/* Trigger Keywords */}
              <div>
                <label className="block text-[11px] font-bold text-amber-800 mb-0.5">
                  Từ khóa kích hoạt (cách nhau bởi dấu phẩy — hỗ trợ nhiều ngôn ngữ):
                </label>
                <input
                  type="text"
                  value={item.keywords || ''}
                  onChange={(e) => handleUpdateKbField(idx, 'keywords', e.target.value)}
                  placeholder="VD: grab, cổng 2, gate 2, 网约车, 그랩..."
                  className="w-full bg-amber-50/70 border border-amber-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-navy"
                />
              </div>

              {/* Question Titles (4 languages) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANG_FIELDS.map(({ code, label }) => (
                  <div key={`q-${code}`}>
                    <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                      Câu hỏi / Chủ đề ({label}):
                    </label>
                    <input
                      type="text"
                      value={item.question?.[code] || ''}
                      onChange={(e) => handleUpdateKbLang(idx, 'question', code, e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                    />
                  </div>
                ))}
              </div>

              {/* Official Answers (4 languages) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANG_FIELDS.map(({ code, label }) => (
                  <div key={`a-${code}`}>
                    <label className="block text-[11px] font-bold text-teal-dark mb-0.5">
                      Câu trả lời chuẩn ({label}):
                    </label>
                    <textarea
                      rows="3"
                      value={item.answer?.[code] || ''}
                      onChange={(e) => handleUpdateKbLang(idx, 'answer', code, e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 leading-relaxed"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 9.5 Live Chatbot Test Sandbox */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
          <Play className="w-4 h-4 text-teal" />
          <span>9.5 KIỂM THỬ NHANH CHATBOT (DÙNG DỮ LIỆU ĐANG BIÊN TẬP)</span>
        </h3>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={testLang}
            onChange={(e) => setTestLang(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy sm:w-40"
          >
            <option value="vi">🇻🇳 Tiếng Việt</option>
            <option value="en">🇬🇧 English</option>
            <option value="zh">🇨🇳 中文</option>
            <option value="kr">🇰🇷 한국어</option>
          </select>

          <input
            type="text"
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleRunTest();
              }
            }}
            placeholder="Nhập thử câu hỏi hành khách (VD: Đón Grab ở đâu? / What time is All Aboard?)..."
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800"
          />

          <button
            type="button"
            onClick={handleRunTest}
            disabled={testBusy || !testInput.trim()}
            className="bg-teal hover:bg-teal-dark disabled:opacity-50 text-white font-black text-xs px-4 py-2 rounded-xl flex items-center justify-center space-x-1.5 shrink-0"
          >
            {testBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Chạy thử</span>
          </button>
        </div>

        {testReply && (
          <div className="bg-slate-50 border border-teal/30 rounded-2xl p-3.5 text-xs text-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-black text-navy uppercase text-[11px]">Kết quả phản hồi:</span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal/15 text-teal-dark uppercase">
                Nguồn: {testReply.source}
              </span>
            </div>
            <p className="whitespace-pre-line leading-relaxed">{testReply.text}</p>
          </div>
        )}
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-navy hover:bg-navy-light text-white font-black py-3 px-6 rounded-2xl text-xs uppercase shadow-lg flex items-center space-x-2 transition-all"
        >
          {saved ? <Check className="w-4 h-4 text-teal" /> : <Save className="w-4 h-4 text-teal" />}
          <span>{saved ? 'ĐÃ LƯU & ĐỒNG BỘ CHATBOT AI!' : 'LƯU CẤU HÌNH & TRI THỨC CHATBOT AI'}</span>
        </button>
      </div>
    </form>
  );
}
