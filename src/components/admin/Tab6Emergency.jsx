import React, { useState, useEffect, useRef } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { buildInboundPortRouteEmbedUrl } from '../../utils/maps';
import { triggerSosNotifyApi } from '../../utils/sosChat';
import AdminImageEditorModal from './AdminImageEditorModal';
import {
  Save,
  Check,
  Plus,
  Trash2,
  Navigation,
  Crosshair,
  Upload,
  Camera,
  Crop,
  Loader2,
  MessageCircle,
  Send,
} from 'lucide-react';

const clone = (val, fallback) => JSON.parse(JSON.stringify(val ?? fallback));

const LANGS = [
  { code: 'vi', label: '🇻🇳 Tiếng Việt (VI)' },
  { code: 'en', label: '🇬🇧 English (EN)' },
  { code: 'zh', label: '🇨🇳 中文 (ZH)' },
  { code: 'kr', label: '🇰🇷 한국어 (KR)' },
];

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Không thể đọc ảnh'));
    reader.readAsDataURL(file);
  });
}

export default function Tab6Emergency() {
  const { config, updateConfig } = useConfig();
  const [returnCard, setReturnCard] = useState(() => clone(config.returnPortCard, {}));
  const [contacts, setContacts] = useState(() => clone(config.emergencyContacts, []));
  const [sosDest, setSosDest] = useState(() => clone(config.sosDestination, {}));
  const [sosChat, setSosChat] = useState(() => clone(config.sosChat, {}));
  const [discordTesting, setDiscordTesting] = useState(false);
  const [discordTestResult, setDiscordTestResult] = useState(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSrc, setEditorSrc] = useState('');
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    setReturnCard(clone(config.returnPortCard, {}));
    setContacts(clone(config.emergencyContacts, []));
    setSosDest(clone(config.sosDestination, {}));
    setSosChat(clone(config.sosChat, {}));
  }, [config]);

  const handleTestDiscord = async () => {
    setDiscordTesting(true);
    setDiscordTestResult(null);
    try {
      const res = await triggerSosNotifyApi({ mode: 'test' });
      if (res?.ok && res?.discordSent) {
        setDiscordTestResult({
          ok: true,
          text: 'Đã gửi tin nhắn kiểm tra tới kênh Discord thành công! Hãy kiểm tra ứng dụng Discord trên điện thoại của bạn.',
        });
      } else {
        setDiscordTestResult({
          ok: false,
          text:
            res?.reason ||
            'Chưa gửi được tin kiểm tra (hãy chắc chắn đã thêm DISCORD_WEBHOOK_URL trong Vercel Environment Variables và Redeploy).',
        });
      }
    } finally {
      setDiscordTesting(false);
    }
  };

  const handleCaptureGps = () => {
    if (!('geolocation' in navigator)) return;
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSosDest((prev) => ({
          ...prev,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        }));
        setGpsBusy(false);
      },
      () => {
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleUploadSosPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      setEditorSrc(rawDataUrl);
      setEditorOpen(true);
    } catch (err) {
      console.error('Failed to read SOS destination photo:', err);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateConfig({
      ...config,
      returnPortCard: returnCard,
      emergencyContacts: contacts,
      sosDestination: sosDest,
      sosChat,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* 6.1 Return Port Card Text */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-black text-sm text-navy uppercase tracking-wider">
          6.1 THÔNG TIN THẺ TOÀN MÀN HÌNH &quot;ĐƯA TÔI VỀ CẢNG&quot;
        </h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Dòng chữ lớn hiển thị cho tài xế:
            </label>
            <input
              type="text"
              value={returnCard.title || ''}
              onChange={(e) => setReturnCard({ ...returnCard, title: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-black text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên Cảng Tiếng Anh:
            </label>
            <input
              type="text"
              value={returnCard.portNameEn || ''}
              onChange={(e) => setReturnCard({ ...returnCard, portNameEn: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Địa chỉ chi tiết của Cảng:
            </label>
            <input
              type="text"
              value={returnCard.address || ''}
              onChange={(e) => setReturnCard({ ...returnCard, address: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-medium text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-700 mb-1">
              Lời nhắc dành riêng cho lái xe taxi:
            </label>
            <input
              type="text"
              value={returnCard.driverNotice || ''}
              onChange={(e) => setReturnCard({ ...returnCard, driverNotice: e.target.value })}
              className="w-full bg-amber-50 border border-amber-300 rounded-xl px-3 py-2 text-xs font-semibold text-amber-900"
            />
          </div>
        </div>
      </div>

      {/* 6.2 Emergency Hotlines */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider">
            6.2 BẢNG HOTLINE KHẨN CẤP SOS 24/7
          </h3>
          <button
            type="button"
            onClick={() =>
              setContacts([
                ...contacts,
                {
                  id: 'sos_' + Date.now(),
                  role: {
                    vi: 'Đơn vị hỗ trợ khẩn cấp mới (24/7)',
                    en: 'New 24/7 Emergency Contact',
                    zh: '24小时紧急联系电话',
                    kr: '24시간 긴급 연락처',
                  },
                  phone: '+84 258 000 000',
                },
              ])
            }
            className="bg-teal hover:bg-teal-dark text-white font-bold text-xs py-2 px-3 rounded-xl flex items-center space-x-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Hotline</span>
          </button>
        </div>

        <div className="space-y-3">
          {contacts.map((c, idx) => (
            <div
              key={c.id || idx}
              className="p-3 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 relative pr-10"
            >
              {contacts.length > 1 && (
                <button
                  type="button"
                  onClick={() => setContacts(contacts.filter((_, i) => i !== idx))}
                  className="absolute top-2.5 right-2.5 text-rose-500 hover:text-rose-700 p-1"
                  title="Xóa số hotline này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Số Điện Thoại:</label>
                <input
                  type="text"
                  value={c.phone || ''}
                  onChange={(e) => {
                    const updated = [...contacts];
                    updated[idx] = { ...updated[idx], phone: e.target.value };
                    setContacts(updated);
                  }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-sos"
                />
              </div>

              {LANGS.map(({ code, label }) => (
                <div key={code}>
                  <label className="block text-[11px] font-bold text-slate-600">{label}:</label>
                  <input
                    type="text"
                    value={c.role?.[code] || ''}
                    onChange={(e) => {
                      const updated = [...contacts];
                      updated[idx] = {
                        ...updated[idx],
                        role: { ...(updated[idx].role || {}), [code]: e.target.value },
                      };
                      setContacts(updated);
                    }}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 6.3 Admin-Configured SOS Guided Map Destination */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <Navigation className="w-4 h-4 text-teal" />
            <span>6.3 BẢN ĐỒ HƯỚNG DẪN ĐẾN ĐỊA ĐIỂM SOS DO QUẢN TRỊ QUY ĐỊNH</span>
          </h3>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={sosDest.enabled !== false}
              onChange={(e) => setSosDest({ ...sosDest, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal" />
            <span className="ml-2 text-xs font-bold text-slate-700">
              {sosDest.enabled !== false ? 'Đang hiển thị trên SOS' : 'Đang ẩn'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGS.map(({ code, label }) => (
            <div key={`sos-name-${code}`}>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Tên địa điểm SOS quy định ({label}):
              </label>
              <input
                type="text"
                value={sosDest.name?.[code] || ''}
                onChange={(e) =>
                  setSosDest({
                    ...sosDest,
                    name: { ...(sosDest.name || {}), [code]: e.target.value },
                  })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
              />
            </div>
          ))}
        </div>

        {/* 4-Language Address */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGS.map(({ code, label }) => {
            const addrVal =
              typeof sosDest.address === 'object'
                ? sosDest.address?.[code] || ''
                : code === 'vi'
                ? sosDest.address || ''
                : '';
            return (
              <div key={`sos-addr-${code}`}>
                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                  Địa chỉ cụ thể ({label}):
                </label>
                <input
                  type="text"
                  value={addrVal}
                  onChange={(e) => {
                    const prevObj =
                      typeof sosDest.address === 'object'
                        ? sosDest.address
                        : { vi: sosDest.address || '' };
                    setSosDest({
                      ...sosDest,
                      address: { ...prevObj, [code]: e.target.value },
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                />
              </div>
            );
          })}
        </div>

        {/* Route Waypoint (Entry from Outside) + Port Destination GPS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-teal/5 border border-teal/30 p-3.5 rounded-2xl">
          <div>
            <label className="block text-[11px] font-bold text-teal-dark mb-0.5">
              Điểm đầu tuyến vào cảng — Vĩ độ (Entry Lat):
            </label>
            <input
              type="number"
              step="any"
              value={sosDest.entryLat ?? 12.020253}
              onChange={(e) =>
                setSosDest({
                  ...sosDest,
                  entryLat: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-navy"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-teal-dark mb-0.5">
              Điểm đầu tuyến vào cảng — Kinh độ (Entry Lng):
            </label>
            <input
              type="number"
              step="any"
              value={sosDest.entryLng ?? 109.215189}
              onChange={(e) =>
                setSosDest({
                  ...sosDest,
                  entryLng: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-navy"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Điểm đích tại Cảng — Vĩ độ (Dest Lat):
            </label>
            <input
              type="number"
              step="any"
              value={sosDest.lat ?? 11.882204}
              onChange={(e) =>
                setSosDest({
                  ...sosDest,
                  lat: e.target.value === '' ? '' : Number(e.target.value),
                })
              }
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-navy"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Điểm đích tại Cảng — Kinh độ (Dest Lng):
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="any"
                value={sosDest.lng ?? 109.226772}
                onChange={(e) =>
                  setSosDest({
                    ...sosDest,
                    lng: e.target.value === '' ? '' : Number(e.target.value),
                  })
                }
                className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-navy"
              />
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={gpsBusy}
                title="Lấy tọa độ GPS hiện tại cho điểm đích"
                className="bg-teal hover:bg-teal-dark text-white font-extrabold text-xs py-1.5 px-3 rounded-xl flex items-center space-x-1 shrink-0"
              >
                {gpsBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                <span>GPS</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Link Google Maps tuyến đường vào cảng (ưu tiên mở trực tiếp):
            </label>
            <input
              type="text"
              value={sosDest.mapUrl || ''}
              onChange={(e) => setSosDest({ ...sosDest, mapUrl: e.target.value })}
              placeholder="https://www.google.com/maps/dir/12.020253,109.215189/11.882204,109.226772/..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
              Ảnh thực tế địa điểm tập kết (URL, tải ảnh hoặc chụp trực tiếp):
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={sosDest.photoUrl || ''}
                onChange={(e) => setSosDest({ ...sosDest, photoUrl: e.target.value })}
                placeholder="/images/places/poi-shuttle.jpg"
                className="flex-1 min-w-[160px] bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadSosPhoto}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleUploadSosPhoto}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1 shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-teal-light" />
                <span>Tải &amp; Sửa ảnh</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1 shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Chụp ảnh</span>
              </button>
              {sosDest.photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setEditorSrc(sosDest.photoUrl);
                    setEditorOpen(true);
                  }}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs px-2.5 py-1.5 rounded-xl flex items-center space-x-1 shrink-0"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Cắt / Xoay</span>
                </button>
              )}
            </div>
            {sosDest.photoUrl && (
              <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 h-28 max-w-xs bg-slate-100">
                <img
                  src={sosDest.photoUrl}
                  alt="SOS destination preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {/* 4-Language Route Instructions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGS.map(({ code, label }) => (
            <div key={`sos-inst-${code}`}>
              <label className="block text-[11px] font-bold text-amber-800 mb-0.5">
                Hướng dẫn di chuyển ({label}):
              </label>
              <textarea
                rows="2"
                value={sosDest.instructions?.[code] || ''}
                onChange={(e) =>
                  setSosDest({
                    ...sosDest,
                    instructions: { ...(sosDest.instructions || {}), [code]: e.target.value },
                  })
                }
                className="w-full bg-amber-50/70 border border-amber-300 rounded-xl p-2.5 text-xs text-slate-800"
              />
            </div>
          ))}
        </div>

        {/* Live Route Preview */}
        <div className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
          <iframe
            title="SOS Inbound Route Preview"
            src={buildInboundPortRouteEmbedUrl(sosDest, 'vi')}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full border-0"
          />
        </div>
      </div>

      {/* 6.4 Direct SOS Live Chat, WhatsApp, Zalo & Discord Auto-Alert */}
      <div className="bg-white p-5 rounded-3xl border-2 border-teal/30 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <MessageCircle className="w-4 h-4 text-teal" />
            <span>6.4 KÊNH CHAT TRỰC TIẾP SOS, ZALO, WHATSAPP &amp; CẢNH BÁO DISCORD</span>
          </h3>

          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={sosChat.enabled !== false}
              onChange={(e) => setSosChat({ ...sosChat, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all relative peer-checked:bg-teal" />
            <span className="ml-2 text-xs font-bold text-slate-700">
              {sosChat.enabled !== false ? 'Đang bật' : 'Đang tắt'}
            </span>
          </label>
        </div>

        <p className="text-xs text-slate-500">
          Hành khách nhắn trực tiếp trên web SOS (đồng bộ 2 chiều về Tab 8), tự động đổ chuông báo tức thì qua kênh Discord trực ban (miễn phí, ổn định tại Việt Nam) hoặc bấm 1 chạm chuyển sang WhatsApp / Zalo.
        </p>

        {/* WhatsApp & Zalo Numbers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-emerald-700 mb-1">
              Số WhatsApp trực ban (mã quốc tế, không dấu +):
            </label>
            <input
              type="text"
              value={sosChat.whatsappNumber || ''}
              onChange={(e) => setSosChat({ ...sosChat, whatsappNumber: e.target.value })}
              placeholder="VD: 84387476772 (để trống để ẩn nút)"
              className="w-full bg-emerald-50/50 border border-emerald-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-blue-700 mb-1">
              Số Zalo trực ban (SĐT Việt Nam):
            </label>
            <input
              type="text"
              value={sosChat.zaloNumber || ''}
              onChange={(e) => setSosChat({ ...sosChat, zaloNumber: e.target.value })}
              placeholder="VD: 0387476772 (để trống để ẩn nút)"
              className="w-full bg-blue-50/50 border border-blue-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-navy"
            />
          </div>
        </div>

        {/* Discord Auto-Notify Toggle & Live Test Button */}
        <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sosChat.discordNotifyEnabled !== false}
                onChange={(e) =>
                  setSosChat({ ...sosChat, discordNotifyEnabled: e.target.checked })
                }
                className="rounded text-indigo-600 focus:ring-indigo-600"
              />
              <span className="text-xs font-extrabold text-navy">
                Tự động báo tin nhắn SOS mới về Discord (cấu hình DISCORD_WEBHOOK_URL trên Vercel)
              </span>
            </label>

            <button
              type="button"
              onClick={handleTestDiscord}
              disabled={discordTesting}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1.5 shadow-sm shrink-0"
            >
              {discordTesting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
              ) : (
                <Send className="w-3.5 h-3.5 text-white" />
              )}
              <span>{discordTesting ? 'Đang gửi thử...' : 'Gửi thử tin Discord'}</span>
            </button>
          </div>

          {discordTestResult && (
            <p
              className={`text-xs font-bold px-3 py-2 rounded-xl border ${
                discordTestResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {discordTestResult.ok ? '✅ ' : '⚠️ '}
              {discordTestResult.text}
            </p>
          )}
        </div>

        {/* Duty Officer Display Name (4 languages) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGS.map(({ code, label }) => (
            <div key={`sos-officer-${code}`}>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Tên bộ phận trực ban ({label}):
              </label>
              <input
                type="text"
                value={sosChat.dutyOfficerName?.[code] || ''}
                onChange={(e) =>
                  setSosChat({
                    ...sosChat,
                    dutyOfficerName: {
                      ...(sosChat.dutyOfficerName || {}),
                      [code]: e.target.value,
                    },
                  })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
              />
            </div>
          ))}
        </div>

        {/* Welcome Message (4 languages) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGS.map(({ code, label }) => (
            <div key={`sos-welcome-${code}`}>
              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                Lời chào mở đầu kênh Chat SOS ({label}):
              </label>
              <textarea
                rows="2"
                value={sosChat.welcomeMessage?.[code] || ''}
                onChange={(e) =>
                  setSosChat({
                    ...sosChat,
                    welcomeMessage: {
                      ...(sosChat.welcomeMessage || {}),
                      [code]: e.target.value,
                    },
                  })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 text-xs text-slate-800"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-navy hover:bg-navy-light text-white font-black py-3 px-6 rounded-2xl text-xs uppercase shadow-lg flex items-center space-x-2 transition-all"
        >
          {saved ? <Check className="w-4 h-4 text-teal" /> : <Save className="w-4 h-4 text-teal" />}
          <span>{saved ? 'ĐÃ LƯU DANH BẠ & BẢN ĐỒ SOS!' : 'LƯU DANH BẠ SOS & BẢN ĐỒ HỒI CẢNG'}</span>
        </button>
      </div>

      <AdminImageEditorModal
        isOpen={editorOpen}
        imageSrc={editorSrc}
        mode="photo"
        title="Chỉnh sửa Ảnh Địa điểm Tập kết SOS (Khung 16:9)"
        onCancel={() => {
          setEditorOpen(false);
          setEditorSrc('');
        }}
        onApply={(editedDataUrl) => {
          setSosDest((prev) => ({ ...prev, photoUrl: editedDataUrl }));
          setEditorOpen(false);
          setEditorSrc('');
        }}
      />
    </form>
  );
}
