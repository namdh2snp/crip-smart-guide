import React, { useState, useRef, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  POI_ICON_OPTIONS,
  POI_COLOR_OPTIONS,
  POI_SIZE_OPTIONS,
  BUILTIN_PLACE_PHOTOS,
  CATEGORY_DEFAULT_ICON,
  getPoiIconComponent,
  getPoiSizeSpec,
} from '../../utils/poiIcons';
import AdminImageEditorModal from './AdminImageEditorModal';
import {
  Save,
  Check,
  Plus,
  Trash2,
  Crosshair,
  Upload,
  Camera,
  Image as ImageIcon,
  X,
  Sparkles,
  Crop,
  Palette,
  Star,
  Eye,
  FolderOpen,
} from 'lucide-react';

const clone = (val) => JSON.parse(JSON.stringify(val || []));

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.readAsDataURL(file);
  });
}

export default function Tab3MapPoi() {
  const { config, updateConfig } = useConfig();
  const [pois, setPois] = useState(() => clone(config.mapPois));
  const [selectedPoiIndex, setSelectedPoiIndex] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);

  // Interactive Canvas Image Editor state
  const [editorState, setEditorState] = useState({
    open: false,
    src: '',
    mode: 'photo', // 'icon' | 'photo'
    title: '',
    targetPhotoIdx: null, // null = append new photo, number = replace existing photo at index
  });

  const mapContainerRef = useRef(null);
  const iconFileRef = useRef(null);
  const iconCameraRef = useRef(null);
  const photoFileRef = useRef(null);
  const photoCameraRef = useRef(null);

  useEffect(() => {
    if (!dirty) {
      setPois(clone(config.mapPois));
    }
  }, [config, dirty]);

  const updateCurrentPoi = (updater) => {
    setDirty(true);
    setPois((prev) =>
      prev.map((poi, idx) => (idx === selectedPoiIndex ? updater(poi) : poi))
    );
  };

  const getPoiPhotos = (poi) => {
    if (!poi) return [];
    if (Array.isArray(poi.photos) && poi.photos.length > 0) return poi.photos.filter(Boolean);
    return poi.photoUrl ? [poi.photoUrl] : [];
  };

  const setPoiPhotos = (nextPhotos) => {
    const clean = nextPhotos.filter(Boolean);
    updateCurrentPoi((poi) => ({
      ...poi,
      photos: clean,
      photoUrl: clean[0] || '',
    }));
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
      iconColor: '#0A2540',
      iconSize: 'md',
      iconImageUrl: '',
      photoUrl: '',
      photos: [],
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
    setDirty(true);
    setPois(nextPois);
    setSelectedPoiIndex(nextPois.length - 1);
  };

  const handleRemovePoi = (index) => {
    const filtered = pois.filter((_, i) => i !== index);
    setDirty(true);
    setPois(filtered);
    setSelectedPoiIndex(Math.max(0, index - 1));
  };

  // Open direct crop/zoom/rotate editor when uploading or capturing an Icon or Real Photo
  const handleSelectImageFile = async (e, mode) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      setEditorState({
        open: true,
        src: rawDataUrl,
        mode,
        title:
          mode === 'icon'
            ? 'Cắt & Chỉnh sửa Ảnh Icon trên Sơ đồ (Khung tròn 1:1)'
            : 'Cắt & Chỉnh sửa Ảnh Thực tế Địa điểm (Khung 16:9)',
        targetPhotoIdx: null,
      });
    } catch (err) {
      console.error('Failed to read image file:', err);
    }
  };

  const handleApplyEditedImage = (editedDataUrl) => {
    if (editorState.mode === 'icon') {
      updateCurrentPoi((poi) => ({ ...poi, iconImageUrl: editedDataUrl }));
    } else {
      const currentPhotos = getPoiPhotos(pois[selectedPoiIndex]);
      if (
        typeof editorState.targetPhotoIdx === 'number' &&
        editorState.targetPhotoIdx >= 0 &&
        editorState.targetPhotoIdx < currentPhotos.length
      ) {
        const next = [...currentPhotos];
        next[editorState.targetPhotoIdx] = editedDataUrl;
        setPoiPhotos(next);
      } else {
        setPoiPhotos([...currentPhotos, editedDataUrl]);
      }
    }
    setEditorState((prev) => ({ ...prev, open: false, src: '' }));
  };

  const handleAddPhotoByUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    const currentPhotos = getPoiPhotos(currentPoi);
    if (!currentPhotos.includes(url)) {
      setPoiPhotos([...currentPhotos, url]);
    }
    setPhotoUrlInput('');
  };

  const handleSetPrimaryPhoto = (idx) => {
    const currentPhotos = getPoiPhotos(currentPoi);
    if (idx <= 0 || idx >= currentPhotos.length) return;
    const picked = currentPhotos[idx];
    const reordered = [picked, ...currentPhotos.filter((_, i) => i !== idx)];
    setPoiPhotos(reordered);
  };

  const handleDeletePhoto = (idx) => {
    const currentPhotos = getPoiPhotos(currentPoi);
    setPoiPhotos(currentPhotos.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    await updateConfig({
      ...config,
      mapPois: pois,
    });
    setDirty(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  const currentPoi = pois[selectedPoiIndex];
  const currentPhotos = getPoiPhotos(currentPoi);

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        {/* Header & Quick Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm text-navy uppercase tracking-wider">
              3. SƠ ĐỒ NHÀ GA — CHỈNH SỬA TRỰC TIẾP ICON &amp; ẢNH THỰC TẾ POI
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              💡 Chọn điểm POI, <strong>nhấp trực tiếp lên ảnh sơ đồ</strong> để đặt vị trí, tùy chỉnh màu/kích thước/ảnh Icon và cắt sửa Ảnh thực tế ngay tại đây.
            </p>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={handleAddPoi}
              className="bg-teal hover:bg-teal-dark text-white font-bold text-xs py-2 px-3 rounded-xl flex items-center space-x-1"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Điểm Mới</span>
            </button>
            <button
              type="submit"
              className={`font-black text-xs py-2 px-3.5 rounded-xl flex items-center space-x-1.5 shadow transition-all ${
                dirty
                  ? 'bg-sos hover:bg-sos-dark text-white animate-pulse'
                  : 'bg-navy hover:bg-navy-light text-white'
              }`}
            >
              {saved ? <Check className="w-4 h-4 text-teal-light" /> : <Save className="w-4 h-4 text-teal-light" />}
              <span>{saved ? 'Đã lưu!' : dirty ? 'Lưu thay đổi' : 'Lưu'}</span>
            </button>
          </div>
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

          {/* Render All POI Pins matching exact live passenger style */}
          {pois.map((poi, idx) => {
            const isSelected = selectedPoiIndex === idx;
            const IconComp = getPoiIconComponent(poi.icon);
            const sizeSpec = getPoiSizeSpec(poi.iconSize);
            const pinColor = poi.iconColor || '#0A2540';
            const hasImgIcon = Boolean(poi.iconImageUrl);

            return (
              <div
                key={poi.id || idx}
                style={{
                  left: `${poi.x}%`,
                  top: `${poi.y}%`,
                  backgroundColor: hasImgIcon ? '#ffffff' : isSelected ? '#E63946' : pinColor,
                  borderColor: hasImgIcon ? (isSelected ? '#E63946' : pinColor) : '#ffffff',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPoiIndex(idx);
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full cursor-pointer transition-transform z-30 flex items-center justify-center border-2 ${
                  hasImgIcon ? `${sizeSpec.imgClass} p-0.5` : `${sizeSpec.btnPad} text-white`
                } ${isSelected ? 'ring-4 ring-sos/40 scale-125 z-40' : 'scale-100 hover:scale-110'}`}
                title={`#${idx + 1}: ${poi.name?.vi} (${poi.x}%, ${poi.y}%)`}
              >
                {hasImgIcon ? (
                  <img
                    src={poi.iconImageUrl}
                    alt=""
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <IconComp className={sizeSpec.iconClass} />
                )}
                <span className="absolute -bottom-5 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap">
                  {idx + 1}
                </span>
              </div>
            );
          })}
        </div>

        {/* POI Selection Pills */}
        <div className="flex space-x-2 overflow-x-auto pb-2 no-scrollbar">
          {pois.map((poi, idx) => {
            const IconComp = getPoiIconComponent(poi.icon);
            return (
              <button
                key={poi.id || idx}
                type="button"
                onClick={() => setSelectedPoiIndex(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center space-x-1.5 ${
                  selectedPoiIndex === idx
                    ? 'bg-navy text-white border-navy shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {poi.iconImageUrl ? (
                  <img
                    src={poi.iconImageUrl}
                    alt=""
                    className="w-4 h-4 rounded-full object-cover bg-white"
                  />
                ) : (
                  <IconComp className="w-3.5 h-3.5 text-teal" />
                )}
                <span>
                  #{idx + 1}: {poi.name?.vi || 'Điểm ' + (idx + 1)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Edit Form for Selected POI */}
        {currentPoi && (
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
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

            {/* Live Passenger Popup Preview */}
            <div className="bg-slate-900 text-white rounded-2xl border border-teal/40 overflow-hidden shadow-md">
              <div className="px-3.5 py-2 bg-black/40 border-b border-white/10 flex items-center justify-between text-[11px] font-bold text-teal-light">
                <span className="flex items-center space-x-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  <span>XEM TRƯỚC TRỰC TIẾP THẺ HIỂN THỊ CHO HÀNH KHÁCH</span>
                </span>
                <span className="text-slate-400">
                  {currentPhotos.length} ảnh thực tế
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5">
                {currentPhotos[0] ? (
                  <div className="sm:col-span-2 h-32 sm:h-auto bg-slate-800 relative">
                    <img
                      src={currentPhotos[0]}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditorState({
                          open: true,
                          src: currentPhotos[0],
                          mode: 'photo',
                          title: 'Chỉnh sửa ảnh chính địa điểm (Khung 16:9)',
                          targetPhotoIdx: 0,
                        })
                      }
                      className="absolute bottom-2 right-2 bg-black/75 hover:bg-teal text-white text-[10px] font-bold px-2 py-1 rounded-lg flex items-center space-x-1"
                    >
                      <Crop className="w-3 h-3" />
                      <span>Cắt / Sửa ảnh</span>
                    </button>
                  </div>
                ) : (
                  <div className="sm:col-span-2 h-28 sm:h-auto bg-slate-800/80 flex flex-col items-center justify-center text-slate-400 text-[11px] p-3 text-center">
                    <ImageIcon className="w-6 h-6 mb-1 opacity-60" />
                    <span>Chưa có ảnh thực tế</span>
                  </div>
                )}

                <div className="sm:col-span-3 p-3.5 flex items-start space-x-3">
                  <div
                    style={{
                      backgroundColor: currentPoi.iconImageUrl
                        ? '#ffffff'
                        : currentPoi.iconColor || '#00A896',
                    }}
                    className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 overflow-hidden shadow"
                  >
                    {currentPoi.iconImageUrl ? (
                      <img
                        src={currentPoi.iconImageUrl}
                        alt=""
                        className="w-full h-full object-cover p-0.5 rounded-xl"
                      />
                    ) : (
                      React.createElement(getPoiIconComponent(currentPoi.icon), {
                        className: 'w-5 h-5',
                      })
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-teal-light leading-snug">
                      {currentPoi.name?.vi || 'Chưa đặt tên'}
                    </p>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      {currentPoi.description?.vi || 'Chưa có mô tả'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Category, Icon Color & Icon Size */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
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

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center space-x-1">
                  <Palette className="w-3.5 h-3.5 text-teal" />
                  <span>Màu nền / Viền Icon:</span>
                </label>
                <div className="flex items-center flex-wrap gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5">
                  {POI_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => updateCurrentPoi((poi) => ({ ...poi, iconColor: c.hex }))}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        (currentPoi.iconColor || '#0A2540') === c.hex
                          ? 'ring-2 ring-offset-1 ring-navy scale-110'
                          : 'hover:scale-105'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={currentPoi.iconColor || '#0A2540'}
                    onChange={(e) =>
                      updateCurrentPoi((poi) => ({ ...poi, iconColor: e.target.value }))
                    }
                    title="Chọn màu tùy ý"
                    className="w-6 h-6 rounded-full cursor-pointer border-0 bg-transparent p-0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Kích thước Icon trên Bản đồ:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {POI_SIZE_OPTIONS.map((sz) => (
                    <button
                      key={sz.key}
                      type="button"
                      onClick={() => updateCurrentPoi((poi) => ({ ...poi, iconSize: sz.key }))}
                      className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${
                        (currentPoi.iconSize || 'md') === sz.key
                          ? 'bg-navy text-white border-navy shadow-sm'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Direct Icon Picker + Custom Icon Image Studio */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-teal" />
                  <span>Chỉnh sửa trực tiếp Biểu tượng / Ảnh Icon hiển thị</span>
                </label>
                <span className="text-[11px] text-slate-500 font-semibold">
                  Đang dùng:{' '}
                  <strong className="text-navy">
                    {currentPoi.iconImageUrl ? 'Ảnh Icon riêng' : currentPoi.icon}
                  </strong>
                </span>
              </div>

              {/* 18 Preset Vector Icons */}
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

              {/* Custom Icon Image Controls (Camera / Upload + Crop / URL) */}
              <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                <label className="block text-[11px] font-bold text-slate-600">
                  Hoặc dùng Hình ảnh Icon riêng (tự động mở công cụ cắt tròn 1:1 / zoom / xoay):
                </label>

                <input
                  ref={iconFileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleSelectImageFile(e, 'icon')}
                  className="hidden"
                />
                <input
                  ref={iconCameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleSelectImageFile(e, 'icon')}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => iconFileRef.current?.click()}
                    className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-2 rounded-xl flex items-center space-x-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải ảnh Icon &amp; Cắt tròn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => iconCameraRef.current?.click()}
                    className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-2 rounded-xl flex items-center space-x-1.5"
                  >
                    <Camera className="w-3.5 h-3.5 text-teal-light" />
                    <span>Chụp ảnh Icon</span>
                  </button>
                  {currentPoi.iconImageUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState({
                            open: true,
                            src: currentPoi.iconImageUrl,
                            mode: 'icon',
                            title: 'Chỉnh sửa ảnh Icon hiện tại (Cắt tròn / Zoom / Xoay)',
                            targetPhotoIdx: null,
                          })
                        }
                        className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs px-3 py-2 rounded-xl flex items-center space-x-1"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Cắt / Zoom lại Icon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCurrentPoi((poi) => ({ ...poi, iconImageUrl: '' }))}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs px-2.5 py-2 rounded-xl flex items-center space-x-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Xóa ảnh Icon</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {currentPoi.iconImageUrl && (
                    <img
                      src={currentPoi.iconImageUrl}
                      alt="Icon preview"
                      className="w-9 h-9 rounded-full object-cover border-2 border-teal shrink-0 bg-white"
                    />
                  )}
                  <input
                    type="text"
                    value={currentPoi.iconImageUrl || ''}
                    onChange={(e) =>
                      updateCurrentPoi((poi) => ({ ...poi, iconImageUrl: e.target.value }))
                    }
                    placeholder="Hoặc dán trực tiếp URL ảnh icon (/images/... hoặc https://...)"
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                  />
                </div>
              </div>
            </div>

            {/* Direct Real Location Photo Gallery Editor */}
            <div className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                  <ImageIcon className="w-4 h-4 text-teal" />
                  <span>Chỉnh sửa trực tiếp Ảnh Thực tế Địa điểm ({currentPhotos.length})</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowGalleryPicker((v) => !v)}
                  className="text-[11px] font-bold text-teal-dark hover:text-navy bg-teal/10 px-2.5 py-1 rounded-lg flex items-center space-x-1"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>{showGalleryPicker ? 'Ẩn kho ảnh có sẵn' : 'Chọn từ kho ảnh Cảng'}</span>
                </button>
              </div>

              {/* Hidden File & Camera Inputs for Real Photos */}
              <input
                ref={photoFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleSelectImageFile(e, 'photo')}
                className="hidden"
              />
              <input
                ref={photoCameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleSelectImageFile(e, 'photo')}
                className="hidden"
              />

              {/* Direct Upload / Camera / URL Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => photoFileRef.current?.click()}
                  className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-2 rounded-xl flex items-center space-x-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-light" />
                  <span>Tải ảnh từ máy &amp; Chỉnh sửa</span>
                </button>
                <button
                  type="button"
                  onClick={() => photoCameraRef.current?.click()}
                  className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3 py-2 rounded-xl flex items-center space-x-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Chụp trực tiếp bằng Camera</span>
                </button>
              </div>

              {/* Paste URL */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoByUrl();
                    }
                  }}
                  placeholder="Hoặc dán URL ảnh (/images/places/... hoặc https://...)"
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-navy"
                />
                <button
                  type="button"
                  onClick={handleAddPhotoByUrl}
                  className="bg-slate-200 hover:bg-slate-300 text-navy font-bold text-xs px-3 py-1.5 rounded-xl shrink-0"
                >
                  + Thêm URL
                </button>
              </div>

              {/* Quick Built-in Gallery Picker */}
              {showGalleryPicker && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2">
                  <p className="text-[11px] font-bold text-slate-600">
                    Chạm vào ảnh bên dưới để thêm ngay vào địa điểm này:
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {BUILTIN_PLACE_PHOTOS.map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        onClick={() => {
                          if (!currentPhotos.includes(item.url)) {
                            setPoiPhotos([...currentPhotos, item.url]);
                          }
                        }}
                        className="group relative rounded-xl overflow-hidden border border-slate-300 hover:border-teal text-left bg-white"
                      >
                        <img src={item.url} alt={item.label} className="w-full h-14 object-cover" />
                        <span className="block text-[9px] font-bold text-navy px-1 py-0.5 truncate">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Current Real Photos Grid with Direct Crop/Primary/Delete actions */}
              {currentPhotos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {currentPhotos.map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl.slice(0, 32)}-${idx}`}
                      className={`rounded-2xl overflow-hidden border-2 bg-slate-100 ${
                        idx === 0 ? 'border-teal shadow-sm' : 'border-slate-200'
                      }`}
                    >
                      <div className="relative h-32 bg-slate-900">
                        <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        {idx === 0 && (
                          <span className="absolute top-2 left-2 bg-teal text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center space-x-1 shadow">
                            <Star className="w-3 h-3 fill-current" />
                            <span>Ảnh chính</span>
                          </span>
                        )}
                      </div>
                      <div className="p-2 bg-white flex flex-wrap items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditorState({
                              open: true,
                              src: imgUrl,
                              mode: 'photo',
                              title: `Chỉnh sửa Ảnh #${idx + 1} (Cắt / Zoom / Xoay)`,
                              targetPhotoIdx: idx,
                            })
                          }
                          className="text-[11px] font-bold text-navy bg-slate-100 hover:bg-teal hover:text-white px-2.5 py-1 rounded-lg flex items-center space-x-1 transition-all"
                        >
                          <Crop className="w-3 h-3" />
                          <span>Cắt / Xoay</span>
                        </button>
                        <div className="flex items-center space-x-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryPhoto(idx)}
                              className="text-[11px] font-bold text-teal-dark bg-teal/10 hover:bg-teal hover:text-white px-2 py-1 rounded-lg transition-all"
                            >
                              Đặt ảnh chính
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(idx)}
                            className="text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white px-2 py-1 rounded-lg transition-all"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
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

      {/* Bottom Save Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          className="bg-navy hover:bg-navy-light text-white font-black py-3 px-6 rounded-2xl text-xs uppercase shadow-lg flex items-center space-x-2 transition-all"
        >
          {saved ? <Check className="w-4 h-4 text-teal" /> : <Save className="w-4 h-4 text-teal" />}
          <span>{saved ? 'ĐÃ LƯU TỌA ĐỘ, ICON & ẢNH POI!' : 'LƯU SƠ ĐỒ & ĐIỂM TIỆN ÍCH'}</span>
        </button>
      </div>

      {/* Interactive Crop / Zoom / Rotate Modal */}
      <AdminImageEditorModal
        isOpen={editorState.open}
        imageSrc={editorState.src}
        mode={editorState.mode}
        title={editorState.title}
        onCancel={() => setEditorState((prev) => ({ ...prev, open: false, src: '' }))}
        onApply={handleApplyEditedImage}
      />
    </form>
  );
}
