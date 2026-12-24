import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { pickLocalized } from '../../utils/i18n';
import { getPoiIconComponent, getPoiSizeSpec } from '../../utils/poiIcons';
import { Navigation, X, Camera, ZoomIn, ChevronLeft, ChevronRight } from 'lucide-react';

export default function TerminalMap() {
  const { config, t } = useConfig();
  const { currentLang } = useLanguage();

  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedPoiId, setSelectedPoiId] = useState(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [zoomedPhoto, setZoomedPhoto] = useState(null);
  const [brokenIcons, setBrokenIcons] = useState({});
  const [brokenPhotos, setBrokenPhotos] = useState({});

  const pois = config.mapPois || [];
  const selectedPoi = pois.find((p) => p.id === selectedPoiId) || null;

  useEffect(() => {
    setPhotoIdx(0);
  }, [selectedPoiId]);

  const categories = [
    { key: 'all', label: t('filterAll', currentLang) },
    { key: 'currency', label: t('filterCurrency', currentLang) },
    { key: 'sim', label: t('filterSim', currentLang) },
    { key: 'medical', label: t('filterMedical', currentLang) },
    { key: 'dutyfree', label: t('filterDutyfree', currentLang) },
    { key: 'wc', label: t('filterWc', currentLang) },
    { key: 'shuttle', label: t('filterShuttle', currentLang) },
  ];

  const filteredPois =
    activeCategory === 'all' ? pois : pois.filter((p) => p.category === activeCategory);

  const selectedPhotos = selectedPoi
    ? (Array.isArray(selectedPoi.photos) && selectedPoi.photos.length > 0
        ? selectedPoi.photos
        : selectedPoi.photoUrl
        ? [selectedPoi.photoUrl]
        : []
      ).filter((url) => url && !brokenPhotos[url])
    : [];

  const activePhotoUrl = selectedPhotos[photoIdx] || selectedPhotos[0] || null;

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
      {/* Title */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase text-navy tracking-wider flex items-center space-x-1.5">
          <Navigation className="w-4 h-4 text-teal shrink-0" />
          <span>{t('terminalMapTitle', currentLang)}</span>
        </h2>
        <span className="text-[11px] text-slate-500 font-medium shrink-0">
          {t('mapTapHint', currentLang)}
        </span>
      </div>

      {/* Filter Horizontal Scrolling Pills */}
      <div className="flex space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const active = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => {
                setActiveCategory(cat.key);
                setSelectedPoiId(null);
              }}
              className={`px-3 py-1.5 text-xs font-extrabold rounded-full shrink-0 transition-all ${
                active
                  ? 'bg-navy text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Map Graphic Canvas */}
      <div className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-300 bg-slate-100 select-none shadow-inner">
        <img
          src="/crip-map.png"
          alt="CRIP Terminal Map"
          className="w-full h-auto block pointer-events-none"
        />

        {/* POI Relative Markers (supports custom icon image OR selectable Lucide icon with custom color & size) */}
        {filteredPois.map((poi) => {
          const IconComp = getPoiIconComponent(poi.icon);
          const sizeSpec = getPoiSizeSpec(poi.iconSize);
          const isSelected = selectedPoi?.id === poi.id;
          const useCustomIconImg = Boolean(poi.iconImageUrl) && !brokenIcons[poi.id];
          const pinColor = poi.iconColor || '#0A2540';

          return (
            <button
              key={poi.id}
              type="button"
              onClick={() => setSelectedPoiId(poi.id)}
              style={{
                left: `${poi.x}%`,
                top: `${poi.y}%`,
                backgroundColor: useCustomIconImg
                  ? '#ffffff'
                  : isSelected
                  ? '#E63946'
                  : pinColor,
                borderColor: useCustomIconImg
                  ? isSelected
                    ? '#E63946'
                    : pinColor
                  : '#ffffff',
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full shadow-xl transition-all z-20 flex items-center justify-center border-2 ${
                useCustomIconImg ? `${sizeSpec.imgClass} p-0.5` : `${sizeSpec.btnPad} text-white`
              } ${
                isSelected
                  ? 'scale-125 ring-4 ring-sos/40 z-30'
                  : 'hover:scale-110'
              }`}
              title={pickLocalized(poi.name, currentLang)}
            >
              {useCustomIconImg ? (
                <img
                  src={poi.iconImageUrl}
                  alt={pickLocalized(poi.name, currentLang)}
                  onError={() => setBrokenIcons((prev) => ({ ...prev, [poi.id]: true }))}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <IconComp className={sizeSpec.iconClass} />
              )}
            </button>
          );
        })}
      </div>

      {/* POI Selected Popup Card with Real Photo Gallery */}
      {selectedPoi && (
        <div className="bg-slate-900 text-white rounded-2xl shadow-xl border border-teal/40 animate-fadeIn overflow-hidden relative">
          <button
            type="button"
            onClick={() => setSelectedPoiId(null)}
            aria-label={t('closeModal', currentLang)}
            className="absolute top-3 right-3 z-20 p-1.5 rounded-full bg-black/60 hover:bg-sos text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Real Location Photo(s) */}
          {activePhotoUrl && (
            <div className="relative w-full h-44 sm:h-52 bg-slate-800 group overflow-hidden">
              <img
                src={activePhotoUrl}
                alt={pickLocalized(selectedPoi.name, currentLang)}
                onClick={() =>
                  setZoomedPhoto({
                    url: activePhotoUrl,
                    title: pickLocalized(selectedPoi.name, currentLang),
                  })
                }
                onError={() =>
                  setBrokenPhotos((prev) => ({ ...prev, [activePhotoUrl]: true }))
                }
                className="w-full h-full object-cover cursor-zoom-in group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-black/25 pointer-events-none" />
              <span className="absolute top-3 left-3 bg-black/65 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1">
                <Camera className="w-3 h-3 text-teal-light" />
                <span>
                  {t('poiRealPhotoLabel', currentLang)}
                  {selectedPhotos.length > 1 ? ` (${photoIdx + 1}/${selectedPhotos.length})` : ''}
                </span>
              </span>
              <button
                type="button"
                onClick={() =>
                  setZoomedPhoto({
                    url: activePhotoUrl,
                    title: pickLocalized(selectedPoi.name, currentLang),
                  })
                }
                className="absolute bottom-2.5 right-3 bg-black/65 hover:bg-teal backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1 transition-all"
              >
                <ZoomIn className="w-3 h-3 text-teal-light" />
                <span>{t('poiZoomPhoto', currentLang)}</span>
              </button>

              {selectedPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIdx((prev) =>
                        prev === 0 ? selectedPhotos.length - 1 : prev - 1
                      )
                    }
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-navy text-white transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIdx((prev) =>
                        prev === selectedPhotos.length - 1 ? 0 : prev + 1
                      )
                    }
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-navy text-white transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          )}

          {/* POI Details */}
          <div className="p-4 flex items-start space-x-3">
            <div
              style={{
                backgroundColor:
                  selectedPoi.iconImageUrl && !brokenIcons[selectedPoi.id]
                    ? '#ffffff'
                    : selectedPoi.iconColor || '#00A896',
              }}
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center shrink-0 mt-0.5 overflow-hidden shadow"
            >
              {selectedPoi.iconImageUrl && !brokenIcons[selectedPoi.id] ? (
                <img
                  src={selectedPoi.iconImageUrl}
                  alt=""
                  className="w-full h-full object-cover p-0.5 rounded-xl"
                />
              ) : (
                React.createElement(getPoiIconComponent(selectedPoi.icon), {
                  className: 'w-5 h-5',
                })
              )}
            </div>
            <div className="min-w-0 flex-1 pr-4">
              <h3 className="font-extrabold text-sm sm:text-base text-teal-light leading-snug">
                {pickLocalized(selectedPoi.name, currentLang)}
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-relaxed">
                {pickLocalized(selectedPoi.description, currentLang)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Lightbox */}
      {zoomedPhoto && (
        <div
          onClick={() => setZoomedPhoto(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full bg-slate-900 rounded-3xl overflow-hidden border border-white/15 shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <p className="text-xs sm:text-sm font-bold text-white truncate pr-2">
                {zoomedPhoto.title}
              </p>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                aria-label={t('closeModal', currentLang)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-sos text-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={zoomedPhoto.url}
              alt={zoomedPhoto.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
