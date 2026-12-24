import React, { useState, useRef, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  POI_ICON_OPTIONS,
  CATEGORY_DEFAULT_ICON,
  getPoiIconComponent,
} from '../../utils/poiIcons';
import { compressImageToDataUrl } from '../../utils/imageUpload';
import {
  Save,
  Check,
  Plus,
  Trash2,
  Crosshair,
  Upload,
  Image as ImageIcon,
  X,
  Sparkles,
} from 'lucide-react';

const clone = (val) => JSON.parse(JSON.stringify(val || []));

export default function Tab3MapPoi() {
  const { config, updateConfig } = useConfig();
  const [pois, setPois] = useState(() => clone(config.mapPois));
  const [selectedPoiIndex, setSelectedPoiIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);
  const mapContainerRef = useRef(null);
  const iconFileRef = useRef(null);
  const photoFileRef = useRef(null);

  useEffect(() => {
    setPois(clone(config.mapPois));
  }, [config]);

  const updateCurrentPoi = (updater) => {
    setPois((prev) =>
      prev.map((poi, idx) => (idx === selectedPoiIndex ? updater(poi) : poi))
    );
  };

  const handleMapClick = (e) => {
    if (!mapContainerRef.current) return;
    const rect = mapContainerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const xPercent = Math.min(100, Math.max(0, Math.round((clickX / rect.width) * 100)));
    const yPercent = Math.min(100, Math.max(0, Math.round((clickY / rect.height) * 100)));

    if (pois[selectedPoiIndex]) {
      updateCurrentPoi((poi) => ({ ...poi, x: xPercent, y: yPercent }));
    }
  };

  const handleAddPoi = () => {
    const newPoi = {
      id: 'poi_' + Date.now(),
      category: 'currency',
      icon: 'BadgeDollarSign',
      iconImageUrl: '',
      photoUrl: '',
      x: 50,
      y: 50,
      name: {
        vi: 'Điểm Tiện Ích Mới',
        en: 'New Facility',
        zh: '新设施',
        kr: '새 편의시설',
      },
      description: {
        vi: 'Mô tả vị trí và dịch vụ.',
        en: 'Facility description.',
        zh: '设施位置与服务说明。',
        kr: '시설 위치 및 서비스 안내.',
      },
    };
    const nextPois = [...pois, newPoi];
    setPois(nextPois);
    setSelectedPoiIndex(nextPois.length - 1);
  };

  const handleRemovePoi = (index) => {
    const filtered = pois.filter((_, i) => i !== index);
    setPois(filtered);
    setSelectedPoiIndex(Math.max(0, index - 1));
  };

  const handleFileUpload = async (e, field) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingField(field);
    try {
      const isIcon = field === 'iconImageUrl';
      const compressed = await compressImageToDataUrl(file, {
        maxWidth: isIcon ? 128 : 800,
        maxHeight: isIcon ? 128 : 600,
        quality: isIcon ? 0.85 : 0.76,
      });
      updateCurrentPoi((poi) => ({ ...poi, [field]: compressed.dataUrl }));
    } catch (err) {
      console.error('Failed to process POI image:', err);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    await updateConfig({
      ...config,
      mapPois: pois,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const currentPoi = pois[selectedPoiIndex];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm text-navy uppercase tracking-wider">
              3. SƠ ĐỒ NHÀ GA, ICON HIỂN THỊ &amp; ẢNH THỰC TẾ ĐIỂM TIỆN ÍCH (POI)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              💡 <strong>Hướng dẫn:</strong> Chọn điểm POI ở danh sách bên dưới, <strong>nhấp trực tiếp lên ảnh sơ đồ</strong> để chấm tọa độ X%, Y%, chọn icon hoặc ảnh icon riêng và tải ảnh thực tế địa điểm.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddPoi}
            className="bg-teal hover:bg-teal-dark text-white font-bold text-xs py-2 px-3 rounded-xl flex items-center space-x-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Điểm Mới</span>
          </button>
        </div>

        {/* Interactive Click-to-Pin Canvas */}
        <div
          ref={mapContainerRef}
          onClick={handleMapClick}
          className="relative w-full rounded-2xl overflow-hidden border-2 border-teal cursor-crosshair bg-slate-100 select-none shadow-md group"
          title="Nhấp chuột vào đây để đặt tọa độ cho điểm POI đang chọn"
        >
          <img
            src="/crip-map.png"
            alt="CRIP Terminal Plan"
            className="w-full h-auto block pointer-events-none"
          />

          {/* Render All POI Pins with exact icon or custom icon image */}
          {pois.map((poi, idx) => {
            const isSelected = selectedPoiIndex === idx;
            const IconComp = getPoiIconComponent(poi.icon);
            return (
              <div
                key={poi.id || idx}
                style={{ left: `${poi.x}%`, top: `${poi.y}%` }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPoiIndex(idx);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-transform z-30 flex items-center justify-center ${
                  poi.iconImageUrl ? 'w-9 h-9 p-0.5 bg-white' : 'p-2'
                } ${
                  isSelected
                    ? poi.iconImageUrl
                      ? 'ring-4 ring-sos scale-125 z-40'
                      : 'bg-sos text-white ring-4 ring-sos/40 scale-125 z-40'
                    : poi.iconImageUrl
                    ? 'ring-2 ring-navy scale-100'
                    : 'bg-navy text-white hover:bg-teal ring-2 ring-white scale-100'
                }`}
                title={`#${idx + 1}: ${poi.name?.vi} (${poi.x}%, ${poi.y}%)`}
              >
                {poi.iconImageUrl ? (
                  <img
                    src={poi.iconImageUrl}
                    alt=""
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <IconComp className="w-4 h-4" />
                )}
                <span className="absolute -bottom-5 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                  {idx + 1}
                </span>
              </div>
            );
          })}
        </div>

        {/* POI Selection Tabs */}
        <div className="flex space-x-2 overflow-x-auto pb-2 no-scrollbar">
          {pois.map((poi, idx) => (
            <button
              key={poi.id || idx}
              type="button"
              onClick={() => setSelectedPoiIndex(idx)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                selectedPoiIndex === idx
                  ? 'bg-navy text-white border-navy shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              #{idx + 1}: {poi.name?.vi || 'Điểm ' + (idx + 1)}
            </button>
          ))}
        </div>

        {/* Edit Form for Selected POI */}
        {currentPoi && (
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-extrabold text-xs text-navy uppercase flex items-center space-x-1">
                <Crosshair className="w-4 h-4 text-teal" />
                <span>
                  CHỈNH SỬA ĐIỂM #{selectedPoiIndex + 1} (TỌA ĐỘ: X={currentPoi.x}%, Y={currentPoi.y}%)
                </span>
              </span>
              {pois.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemovePoi(selectedPoiIndex)}
                  className="text-rose-500 hover:text-rose-700 text-xs font-bold flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa Điểm Này</span>
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                  Nhóm Bộ Lọc trên Bản đồ:
                </label>
                <select
                  value={currentPoi.category}
                  onChange={(e) => {
                    const cat = e.target.value;
                    updateCurrentPoi((poi) => ({
                      ...poi,
                      category: cat,
                      icon: poi.icon || CATEGORY_DEFAULT_ICON[cat] || 'MapPin',
                    }));
                  }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy"
                >
                  <option value="currency">ATM / Đổi tiền</option>
                  <option value="sim">SIM 4G &amp; Viễn thông</option>
                  <option value="medical">Y tế &amp; Sơ cứu</option>
                  <option value="dutyfree">Miễn thuế &amp; Quà lưu niệm</option>
                  <option value="wc">Nhà vệ sinh (WC)</option>
                  <option value="shuttle">Trạm Shuttle Bus</option>
                </select>
              </div>
            </div>

            {/* Visual Icon Picker + Custom Icon Image Upload */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-teal" />
                  <span>Tùy chọn Biểu tượng Icon hiển thị trên Sơ đồ</span>
                </label>
                <span className="text-[11px] text-slate-500 font-semibold">
                  Đang chọn: <strong className="text-navy">{currentPoi.iconImageUrl ? 'Ảnh Icon riêng' : currentPoi.icon}</strong>
                </span>
              </div>

              {/* 18 Preset Icon Buttons */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {POI_ICON_OPTIONS.map((opt) => {
                  const IconComp = getPoiIconComponent(opt.key);
                  const active = !currentPoi.iconImageUrl && currentPoi.icon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        updateCurrentPoi((poi) => ({
                          ...poi,
                          icon: opt.key,
                          iconImageUrl: '',
                        }))
                      }
                      className={`p-2 rounded-xl border text-[10px] font-bold flex flex-col items-center justify-center space-y-1 transition-all ${
                        active
                          ? 'bg-navy text-white border-navy shadow-sm ring-2 ring-teal/40'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-teal/10 hover:border-teal/40'
                      }`}
                      title={opt.label}
                    >
                      <IconComp className={`w-4 h-4 ${active ? 'text-teal-light' : 'text-navy'}`} />
                      <span className="truncate max-w-full">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Icon Image URL / Upload */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="block text-[11px] font-bold text-slate-600">
                  Hoặc dùng Hình ảnh Icon tùy chỉnh (URL hoặc tải ảnh từ máy — tự động bo tròn trên bản đồ):
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={currentPoi.iconImageUrl || ''}
                    onChange={(e) =>
                      updateCurrentPoi((poi) => ({ ...poi, iconImageUrl: e.target.value }))
                    }
                    placeholder="Dán đường dẫn ảnh icon (/images/... hoặc https://...)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                  />
                  <input
                    ref={iconFileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'iconImageUrl')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => iconFileRef.current?.click()}
                    disabled={uploadingField === 'iconImageUrl'}
                    className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center justify-center space-x-1 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingField === 'iconImageUrl' ? 'Đang nén...' : 'Tải ảnh Icon'}</span>
                  </button>
                  {currentPoi.iconImageUrl && (
                    <button
                      type="button"
                      onClick={() => updateCurrentPoi((poi) => ({ ...poi, iconImageUrl: '' }))}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs px-2.5 py-1.5 rounded-xl flex items-center justify-center space-x-1 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Dùng Icon mặc định</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Real Location Photo Upload / URL */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
              <label className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                <ImageIcon className="w-4 h-4 text-teal" />
                <span>Hình ảnh Thực tế Địa điểm (hiển thị khi hành khách chạm vào icon)</span>
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={currentPoi.photoUrl || ''}
                  onChange={(e) =>
                    updateCurrentPoi((poi) => ({ ...poi, photoUrl: e.target.value }))
                  }
                  placeholder="Dán đường dẫn ảnh (/images/places/... hoặc https://...)"
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                />
                <input
                  ref={photoFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'photoUrl')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoFileRef.current?.click()}
                  disabled={uploadingField === 'photoUrl'}
                  className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center justify-center space-x-1 shrink-0"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-light" />
                  <span>{uploadingField === 'photoUrl' ? 'Đang nén...' : 'Tải ảnh thực tế'}</span>
                </button>
                {currentPoi.photoUrl && (
                  <button
                    type="button"
                    onClick={() => updateCurrentPoi((poi) => ({ ...poi, photoUrl: '' }))}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs px-2.5 py-1.5 rounded-xl shrink-0"
                  >
                    Xóa ảnh
                  </button>
                )}
              </div>

              {currentPoi.photoUrl && (
                <div className="relative rounded-xl overflow-hidden border border-slate-200 max-w-sm h-36 bg-slate-100">
                  <img
                    src={currentPoi.photoUrl}
                    alt={currentPoi.name?.vi || 'POI preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* 4-Language Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { code: 'vi', label: '🇻🇳 Tên (VI)' },
                { code: 'en', label: '🇬🇧 Name (EN)' },
                { code: 'zh', label: '🇨🇳 名称 (ZH)' },
                { code: 'kr', label: '🇰🇷 이름 (KR)' },
              ].map(({ code, label }) => (
                <div key={code}>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">{label}:</label>
                  <input
                    type="text"
                    value={currentPoi.name?.[code] || ''}
                    onChange={(e) =>
                      updateCurrentPoi((poi) => ({
                        ...poi,
                        name: { ...(poi.name || {}), [code]: e.target.value },
                      }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-navy"
                  />
                </div>
              ))}
            </div>

            {/* 4-Language Descriptions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { code: 'vi', label: '🇻🇳 Mô tả chi tiết (VI)' },
                { code: 'en', label: '🇬🇧 Description (EN)' },
                { code: 'zh', label: '🇨🇳 详细说明 (ZH)' },
                { code: 'kr', label: '🇰🇷 상세 안내 (KR)' },
              ].map(({ code, label }) => (
                <div key={code}>
                  <label className="block text-[11px] font-bold text-slate-600 mb-0.5">{label}:</label>
                  <textarea
                    value={currentPoi.description?.[code] || ''}
                    onChange={(e) =>
                      updateCurrentPoi((poi) => ({
                        ...poi,
                        description: { ...(poi.description || {}), [code]: e.target.value },
                      }))
                    }
                    rows="2"
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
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
          <span>{saved ? 'ĐÃ LƯU TỌA ĐỘ, ICON & ẢNH POI!' : 'LƯU SƠ ĐỒ & ĐIỂM TIỆN ÍCH'}</span>
        </button>
      </div>
    </form>
  );
}
