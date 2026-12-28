import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import AdminImageEditorModal from './AdminImageEditorModal';
import {
  Save,
  Check,
  Plus,
  Trash2,
  MapPin,
  Upload,
  Camera,
  Crop,
  Image as ImageIcon,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const clone = (val) => JSON.parse(JSON.stringify(val || []));

const LANGS = [
  { code: 'vi', label: '🇻🇳 VI' },
  { code: 'en', label: '🇬🇧 EN' },
  { code: 'zh', label: '🇨🇳 ZH' },
  { code: 'kr', label: '🇰🇷 KR' },
];

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Không thể đọc ảnh'));
    reader.readAsDataURL(file);
  });
}

export default function Tab4Itinerary() {
  const { config, updateConfig } = useConfig();
  const [itineraries, setItineraries] = useState(() => clone(config.itineraries));
  const [activeItIdx, setActiveItIdx] = useState(0);
  const [expandedStopKey, setExpandedStopKey] = useState(null);
  const [newImgUrls, setNewImgUrls] = useState({});
  const [saved, setSaved] = useState(false);
  const [editorState, setEditorState] = useState({
    open: false,
    src: '',
    stopIdx: null,
    imgIdx: null,
    title: '',
  });

  useEffect(() => {
    setItineraries(clone(config.itineraries));
  }, [config]);

  const currentIt = itineraries[activeItIdx];

  const updateCurrentIt = (updater) => {
    setItineraries((prev) =>
      prev.map((item, idx) => (idx === activeItIdx ? updater(item) : item))
    );
  };

  const updateStop = (stopIdx, updater) => {
    updateCurrentIt((it) => ({
      ...it,
      stops: (it.stops || []).map((s, idx) => (idx === stopIdx ? updater(s) : s)),
    }));
  };

  const handleAddStop = () => {
    const newStop = {
      id: 'stop_' + Date.now(),
      name: {
        vi: 'Địa điểm tham quan mới',
        en: 'New Sightseeing Stop',
        zh: '新推荐景点',
        kr: '새 추천 명소',
      },
      time: '1.0h',
      distanceFromPort: '~20 km',
      address: {
        vi: 'TP. Cam Ranh / TP. Nha Trang, Khánh Hòa',
        en: 'Cam Ranh / Nha Trang City, Khanh Hoa',
        zh: '越南庆和省金兰 / 芽庄市',
        kr: '베트남 카인호아성 깜라인 / 냐짱시',
      },
      lat: 12.2388,
      lng: 109.1967,
      mapUrl: '',
      images: [],
      desc: {
        vi: 'Mô tả ngắn gọn điểm tham quan.',
        en: 'Short description of the attraction.',
        zh: '景点简短介绍。',
        kr: '명소 간단 설명.',
      },
      summary: {
        vi: 'Tóm tắt sơ lược chi tiết về địa điểm, điểm nổi bật và lưu ý khi tham quan.',
        en: 'Detailed overview of the landmark, highlights, and visitor tips.',
        zh: '景点历史背景、亮点及游览贴士简介。',
        kr: '장소의 주요 특징과 방문 팁에 대한 상세 요약 안내.',
      },
    };
    const nextIdx = (currentIt?.stops || []).length;
    updateCurrentIt((it) => ({
      ...it,
      stops: [...(it.stops || []), newStop],
    }));
    setExpandedStopKey(`${activeItIdx}-${nextIdx}`);
  };

  const handleRemoveStop = (stopIdx) => {
    updateCurrentIt((it) => ({
      ...it,
      stops: (it.stops || []).filter((_, idx) => idx !== stopIdx),
    }));
    setExpandedStopKey(null);
  };

  const handleAddStopImageUrl = (stopIdx) => {
    const key = `${activeItIdx}-${stopIdx}`;
    const url = (newImgUrls[key] || '').trim();
    if (!url) return;
    updateStop(stopIdx, (s) => ({
      ...s,
      images: [...(Array.isArray(s.images) ? s.images : []), url],
    }));
    setNewImgUrls((prev) => ({ ...prev, [key]: '' }));
  };

  const handleUploadStopImage = async (e, stopIdx) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      setEditorState({
        open: true,
        src: rawDataUrl,
        stopIdx,
        imgIdx: null,
        title: 'Cắt & Chỉnh sửa Ảnh Địa điểm Tham quan (Khung 16:9)',
      });
    } catch (err) {
      console.error('Failed to read stop image:', err);
    }
  };

  const handleApplyStopImage = (editedDataUrl) => {
    const { stopIdx, imgIdx } = editorState;
    if (typeof stopIdx === 'number') {
      updateStop(stopIdx, (s) => {
        const imgs = Array.isArray(s.images) ? [...s.images] : [];
        if (typeof imgIdx === 'number' && imgIdx >= 0 && imgIdx < imgs.length) {
          imgs[imgIdx] = editedDataUrl;
        } else {
          imgs.push(editedDataUrl);
        }
        return { ...s, images: imgs };
      });
    }
    setEditorState({ open: false, src: '', stopIdx: null, imgIdx: null, title: '' });
  };

  const handleRemoveStopImage = (stopIdx, imgIdx) => {
    updateStop(stopIdx, (s) => ({
      ...s,
      images: (s.images || []).filter((_, i) => i !== imgIdx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateConfig({
      ...config,
      itineraries,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider">
            4. LỊCH TRÌNH KHÁM PHÁ (4H / 6H / 8H), ĐỊA CHỈ, BẢN ĐỒ &amp; ẢNH ĐIỂM ĐẾN
          </h3>
        </div>

        {/* Itinerary Selector Pills */}
        <div className="flex space-x-2 overflow-x-auto pb-1 no-scrollbar">
          {itineraries.map((it, idx) => (
            <button
              key={it.id || it.duration}
              type="button"
              onClick={() => {
                setActiveItIdx(idx);
                setExpandedStopKey(null);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-black uppercase transition-all border shrink-0 ${
                activeItIdx === idx
                  ? 'bg-navy text-white border-navy shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Lịch trình {it.duration?.toUpperCase()} ({(it.stops || []).length} điểm)
            </button>
          ))}
        </div>

        {currentIt && (
          <div className="space-y-5">
            {/* Itinerary Title & Safe Return Notice */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANGS.map(({ code, label }) => (
                  <div key={`title-${code}`}>
                    <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                      Tiêu đề lịch trình ({label}):
                    </label>
                    <input
                      type="text"
                      value={currentIt.title?.[code] || ''}
                      onChange={(e) =>
                        updateCurrentIt((it) => ({
                          ...it,
                          title: { ...(it.title || {}), [code]: e.target.value },
                        }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LANGS.map(({ code, label }) => (
                  <div key={`notice-${code}`}>
                    <label className="block text-[11px] font-bold text-amber-700 mb-0.5">
                      Cảnh báo giờ về cảng ({label}):
                    </label>
                    <input
                      type="text"
                      value={currentIt.safeReturnNotice?.[code] || ''}
                      onChange={(e) =>
                        updateCurrentIt((it) => ({
                          ...it,
                          safeReturnNotice: {
                            ...(it.safeReturnNotice || {}),
                            [code]: e.target.value,
                          },
                        }))
                      }
                      className="w-full bg-amber-50 border border-amber-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-900"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Stops Management */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-black text-xs text-navy uppercase tracking-wider flex items-center space-x-1.5">
                  <MapPin className="w-4 h-4 text-teal" />
                  <span>DANH SÁCH CÁC ĐIỂM THAM QUAN ({(currentIt.stops || []).length})</span>
                </h4>
                <button
                  type="button"
                  onClick={handleAddStop}
                  className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Địa Điểm</span>
                </button>
              </div>

              {(currentIt.stops || []).map((stop, stopIdx) => {
                const stopKey = `${activeItIdx}-${stopIdx}`;
                const isOpen = expandedStopKey === stopKey;
                const images = Array.isArray(stop.images) ? stop.images : [];

                return (
                  <div
                    key={stop.id || stopIdx}
                    className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden"
                  >
                    {/* Accordion Header */}
                    <div
                      onClick={() => setExpandedStopKey(isOpen ? null : stopKey)}
                      className="px-4 py-3 bg-white flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-navy text-white text-xs font-black flex items-center justify-center shrink-0">
                          {stopIdx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-navy truncate">
                            {stop.name?.vi || 'Địa điểm chưa đặt tên'}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {(typeof stop.address === 'object'
                              ? stop.address?.vi || stop.address?.en
                              : stop.address) || 'Chưa nhập địa chỉ'}{' '}
                            • {images.length} ảnh
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveStop(stopIdx);
                          }}
                          className="text-rose-500 hover:text-rose-700 p-1"
                          title="Xóa điểm này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500" />
                        )}
                      </div>
                    </div>

                    {/* Accordion Body */}
                    {isOpen && (
                      <div className="p-4 border-t border-slate-200 space-y-4">
                        {/* Name 4 languages */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {LANGS.map(({ code, label }) => (
                            <div key={`sname-${code}`}>
                              <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                                Tên địa điểm ({label}):
                              </label>
                              <input
                                type="text"
                                value={stop.name?.[code] || ''}
                                onChange={(e) =>
                                  updateStop(stopIdx, (s) => ({
                                    ...s,
                                    name: { ...(s.name || {}), [code]: e.target.value },
                                  }))
                                }
                                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Address 4 languages */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {LANGS.map(({ code, label }) => {
                            const addrVal =
                              typeof stop.address === 'object' && stop.address !== null
                                ? stop.address[code] || ''
                                : code === 'vi'
                                ? stop.address || ''
                                : '';
                            return (
                              <div key={`saddr-${code}`}>
                                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                                  Địa chỉ cụ thể ({label}):
                                </label>
                                <input
                                  type="text"
                                  value={addrVal}
                                  onChange={(e) =>
                                    updateStop(stopIdx, (s) => {
                                      const base =
                                        typeof s.address === 'object' && s.address !== null
                                          ? { ...s.address }
                                          : { vi: s.address || '', en: '', zh: '', kr: '' };
                                      base[code] = e.target.value;
                                      return { ...s, address: base };
                                    })
                                  }
                                  placeholder={
                                    code === 'vi'
                                      ? 'VD: 61 Hai Tháng Tư, Vĩnh Phước, Nha Trang, Khánh Hòa'
                                      : 'Address in ' + code.toUpperCase()
                                  }
                                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                                />
                              </div>
                            );
                          })}
                        </div>

                        {/* Time & Distance */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                              Thời gian tham quan:
                            </label>
                            <input
                              type="text"
                              value={stop.time || ''}
                              onChange={(e) =>
                                updateStop(stopIdx, (s) => ({ ...s, time: e.target.value }))
                              }
                              placeholder="1.5h"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                              Khoảng cách từ cảng:
                            </label>
                            <input
                              type="text"
                              value={stop.distanceFromPort || ''}
                              onChange={(e) =>
                                updateStop(stopIdx, (s) => ({
                                  ...s,
                                  distanceFromPort: e.target.value,
                                }))
                              }
                              placeholder="~26 km"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-teal-dark"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                              Vĩ độ GPS (Latitude):
                            </label>
                            <input
                              type="number"
                              step="any"
                              value={stop.lat ?? ''}
                              onChange={(e) =>
                                updateStop(stopIdx, (s) => ({
                                  ...s,
                                  lat: e.target.value === '' ? '' : Number(e.target.value),
                                }))
                              }
                              placeholder="12.2654"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono text-navy"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                              Kinh độ GPS (Longitude):
                            </label>
                            <input
                              type="number"
                              step="any"
                              value={stop.lng ?? ''}
                              onChange={(e) =>
                                updateStop(stopIdx, (s) => ({
                                  ...s,
                                  lng: e.target.value === '' ? '' : Number(e.target.value),
                                }))
                              }
                              placeholder="109.1954"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-mono text-navy"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                              Link Google Maps (tùy chọn):
                            </label>
                            <input
                              type="text"
                              value={stop.mapUrl || ''}
                              onChange={(e) =>
                                updateStop(stopIdx, (s) => ({ ...s, mapUrl: e.target.value }))
                              }
                              placeholder="Để trống để tự tạo từ GPS"
                              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                            />
                          </div>
                        </div>

                        {/* Photo Gallery Manager */}
                        <div className="bg-white p-3 rounded-2xl border border-slate-200 space-y-2.5">
                          <label className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                            <ImageIcon className="w-4 h-4 text-teal" />
                            <span>Thư viện Hình ảnh Địa điểm ({images.length})</span>
                          </label>

                          {images.length > 0 && (
                            <div className="flex flex-wrap gap-2.5">
                              {images.map((imgUrl, imgIdx) => (
                                <div
                                  key={imgIdx}
                                  className="relative w-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                                >
                                  <div className="relative h-20">
                                    <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveStopImage(stopIdx, imgIdx)}
                                      className="absolute top-1 right-1 bg-black/70 hover:bg-sos text-white p-1 rounded-full"
                                      title="Xóa ảnh"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditorState({
                                        open: true,
                                        src: imgUrl,
                                        stopIdx,
                                        imgIdx,
                                        title: `Chỉnh sửa Ảnh #${imgIdx + 1} (Cắt / Zoom / Xoay)`,
                                      })
                                    }
                                    className="w-full bg-white hover:bg-teal hover:text-white text-navy text-[10px] font-bold py-1 flex items-center justify-center space-x-1 border-t border-slate-200 transition-all"
                                  >
                                    <Crop className="w-3 h-3" />
                                    <span>Cắt / Sửa ảnh</span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-2">
                            <label className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center justify-center space-x-1 cursor-pointer shrink-0">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Tải ảnh &amp; Cắt sửa</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleUploadStopImage(e, stopIdx)}
                                className="hidden"
                              />
                            </label>
                            <label className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center justify-center space-x-1 cursor-pointer shrink-0">
                              <Camera className="w-3.5 h-3.5 text-teal-light" />
                              <span>Chụp Camera</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={(e) => handleUploadStopImage(e, stopIdx)}
                                className="hidden"
                              />
                            </label>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newImgUrls[stopKey] || ''}
                              onChange={(e) =>
                                setNewImgUrls((prev) => ({ ...prev, [stopKey]: e.target.value }))
                              }
                              placeholder="Hoặc dán URL ảnh (/images/places/... hoặc https://...)"
                              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddStopImageUrl(stopIdx)}
                              className="bg-slate-200 hover:bg-slate-300 text-navy font-bold text-xs px-3 py-1.5 rounded-xl shrink-0"
                            >
                              + Thêm URL
                            </button>
                          </div>
                        </div>

                        {/* Detailed Summary (4 languages) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {LANGS.map(({ code, label }) => (
                            <div key={`summary-${code}`}>
                              <label className="block text-[11px] font-bold text-teal-dark mb-0.5">
                                Tóm tắt sơ lược địa điểm ({label}):
                              </label>
                              <textarea
                                rows="3"
                                value={stop.summary?.[code] || ''}
                                onChange={(e) =>
                                  updateStop(stopIdx, (s) => ({
                                    ...s,
                                    summary: { ...(s.summary || {}), [code]: e.target.value },
                                  }))
                                }
                                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 leading-relaxed"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-navy hover:bg-navy-light text-white font-black py-3 px-6 rounded-2xl text-xs uppercase shadow-lg flex items-center space-x-2 transition-all"
        >
          {saved ? <Check className="w-4 h-4 text-teal" /> : <Save className="w-4 h-4 text-teal" />}
          <span>{saved ? 'ĐÃ LƯU LỊCH TRÌNH & ĐIỂM ĐẾN!' : 'LƯU LỊCH TRÌNH DU LỊCH'}</span>
        </button>
      </div>

      <AdminImageEditorModal
        isOpen={editorState.open}
        imageSrc={editorState.src}
        mode="photo"
        title={editorState.title}
        onCancel={() =>
          setEditorState({ open: false, src: '', stopIdx: null, imgIdx: null, title: '' })
        }
        onApply={handleApplyStopImage}
      />
    </form>
  );
}
