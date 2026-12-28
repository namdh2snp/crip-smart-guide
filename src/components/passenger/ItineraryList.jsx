import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { formatDurationLabel, pickLocalized, localizeAddress } from '../../utils/i18n';
import {
  buildGoogleMapsEmbedUrl,
  buildDirectionsUrl,
  buildItineraryRouteUrl,
  buildReturnToPortViaRouteUrl,
  buildInboundToPortUrl,
} from '../../utils/maps';
import {
  Compass,
  Clock,
  AlertTriangle,
  MapPin,
  Navigation,
  ExternalLink,
  Copy,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Info,
  Anchor,
} from 'lucide-react';

export default function ItineraryList() {
  const { config, t } = useConfig();
  const { currentLang } = useLanguage();
  const [selectedDuration, setSelectedDuration] = useState('4h');
  const [mapFocusStopIdx, setMapFocusStopIdx] = useState(0);
  const [selectedStop, setSelectedStop] = useState(null);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const itineraries = config.itineraries || [];
  const currentItinerary =
    itineraries.find((i) => i.duration === selectedDuration) || itineraries[0];

  useEffect(() => {
    setMapFocusStopIdx(0);
    setSelectedStop(null);
  }, [selectedDuration]);

  const stops = currentItinerary?.stops || [];
  const focusedStop = stops[mapFocusStopIdx] || stops[0] || null;
  const fullRouteUrl = buildItineraryRouteUrl(stops, config.sosDestination);
  const officialInboundPortUrl = buildInboundToPortUrl(config.sosDestination);

  const openStopModal = (stop) => {
    setSelectedStop(stop);
    setGalleryIdx(0);
    setCopiedAddr(false);
  };

  const handleCopyAddress = (address) => {
    if (!address || !navigator.clipboard) return;
    navigator.clipboard.writeText(address);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  const selectedImages = Array.isArray(selectedStop?.images)
    ? selectedStop.images.filter(Boolean)
    : [];

  const selectedStopAddress = selectedStop ? localizeAddress(selectedStop.address, currentLang) : '';

  return (
    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-black uppercase text-navy tracking-wider flex items-center space-x-1.5">
          <Compass className="w-4 h-4 text-teal shrink-0" />
          <span>{t('itinerariesTitle', currentLang)}</span>
        </h2>
        <span className="text-[11px] font-bold text-teal bg-teal/10 px-2.5 py-0.5 rounded-full shrink-0">
          {t('itineraryFreeExplore', currentLang)}
        </span>
      </div>

      {/* 3 Duration Buttons (4h / 6h / 8h) */}
      <div className="grid grid-cols-3 gap-2">
        {itineraries.map((item) => {
          const active = selectedDuration === item.duration;
          return (
            <button
              key={item.duration}
              type="button"
              onClick={() => setSelectedDuration(item.duration)}
              className={`py-2.5 px-3 rounded-2xl font-black text-xs transition-all border min-h-[44px] ${
                active
                  ? 'bg-navy text-white border-navy shadow-md scale-[1.02]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {formatDurationLabel(item.duration, currentLang)}
            </button>
          );
        })}
      </div>

      {/* Itinerary Details */}
      {currentItinerary && (
        <div className="space-y-4 animate-fadeIn">
          <h3 className="font-extrabold text-sm sm:text-base text-navy leading-snug">
            {pickLocalized(currentItinerary.title, currentLang)}
          </h3>

          {/* Safe Return Notice Warning */}
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-start space-x-2 text-amber-900 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="font-bold">
              {pickLocalized(currentItinerary.safeReturnNotice, currentLang)}
            </p>
          </div>

          {/* Guided Route Map Section */}
          {stops.length > 0 && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-white">
                <span className="text-xs font-black text-navy uppercase flex items-center space-x-1.5">
                  <Navigation className="w-3.5 h-3.5 text-teal shrink-0" />
                  <span>{t('itineraryRouteMapTitle', currentLang)}</span>
                </span>
                <a
                  href={fullRouteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-extrabold text-teal-dark hover:text-navy inline-flex items-center space-x-1 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Google Maps</span>
                </a>
              </div>

              {/* Stop Focus Pills on Map */}
              <div className="px-3 py-2 flex items-center space-x-1.5 overflow-x-auto no-scrollbar border-b border-slate-200/80 bg-slate-50">
                {stops.map((stop, idx) => {
                  const active = idx === mapFocusStopIdx;
                  return (
                    <button
                      key={stop.id || idx}
                      type="button"
                      onClick={() => setMapFocusStopIdx(idx)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center space-x-1 transition-all ${
                        active
                          ? 'bg-navy text-white shadow-sm'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-teal text-white text-[10px] font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="max-w-[160px] truncate">
                        {pickLocalized(stop.name, currentLang)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive Embedded Map (localized via &hl) */}
              {focusedStop && (
                <div className="relative w-full h-48 sm:h-56 bg-slate-200">
                  <iframe
                    key={`${currentItinerary.id}-${mapFocusStopIdx}-${currentLang}`}
                    title={pickLocalized(focusedStop.name, currentLang)}
                    src={buildGoogleMapsEmbedUrl({
                      lat: focusedStop.lat,
                      lng: focusedStop.lng,
                      address: localizeAddress(focusedStop.address, currentLang),
                      label: pickLocalized(focusedStop.name, currentLang),
                      zoom: 13,
                      lang: currentLang,
                    })}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full border-0"
                  />
                </div>
              )}

              {/* Open Full Route & Official Return-to-Port Route Buttons */}
              <div className="p-2.5 bg-white border-t border-slate-200 space-y-2">
                <a
                  href={fullRouteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-navy hover:bg-navy-light active:scale-[0.99] text-white font-extrabold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center space-x-1.5 shadow-sm transition-all min-h-[44px]"
                >
                  <Navigation className="w-4 h-4 text-teal-light shrink-0" />
                  <span>{t('itineraryOpenFullRoute', currentLang)}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                </a>

                <a
                  href={officialInboundPortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-teal/10 hover:bg-teal/20 text-navy border border-teal/40 font-extrabold text-xs py-2 px-3 rounded-xl flex items-center justify-center space-x-1.5 transition-all min-h-[40px]"
                >
                  <Anchor className="w-3.5 h-3.5 text-teal shrink-0" />
                  <span>{t('itineraryReturnPortBtn', currentLang)}</span>
                  <ExternalLink className="w-3 h-3 text-teal-dark shrink-0" />
                </a>
              </div>
            </div>
          )}

          {/* Clickable Stops List */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold text-slate-500 flex items-center space-x-1">
              <Info className="w-3.5 h-3.5 text-teal shrink-0" />
              <span>{t('itineraryTapStopHint', currentLang)}</span>
            </p>

            {stops.map((stop, idx) => {
              const stopName = pickLocalized(stop.name, currentLang);
              const stopDesc = pickLocalized(stop.desc, currentLang);
              const stopAddress = localizeAddress(stop.address, currentLang);
              const thumb = Array.isArray(stop.images) && stop.images[0] ? stop.images[0] : null;
              const imgCount = Array.isArray(stop.images) ? stop.images.filter(Boolean).length : 0;

              return (
                <div
                  key={stop.id || idx}
                  onClick={() => openStopModal(stop)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openStopModal(stop);
                    }
                  }}
                  className="group bg-slate-50 hover:bg-white rounded-2xl border border-slate-200 hover:border-teal/60 hover:shadow-md transition-all overflow-hidden cursor-pointer"
                >
                  <div className="flex flex-col sm:flex-row">
                    {/* Stop Thumbnail */}
                    {thumb && (
                      <div className="relative w-full sm:w-32 h-36 sm:h-auto shrink-0 bg-slate-200 overflow-hidden">
                        <img
                          src={thumb}
                          alt={stopName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-navy/90 text-white font-black text-xs flex items-center justify-center shadow">
                          {idx + 1}
                        </span>
                        {imgCount > 1 && (
                          <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                            <ImageIcon className="w-3 h-3 text-teal-light" />
                            <span>{imgCount}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Stop Info */}
                    <div className="p-3.5 flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center space-x-2 min-w-0">
                          {!thumb && (
                            <span className="w-6 h-6 rounded-full bg-teal text-white font-black text-xs flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <h4 className="font-extrabold text-sm text-navy leading-snug">
                            {stopName}
                          </h4>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          {stop.distanceFromPort && (
                            <span className="text-[10px] font-bold text-teal-dark bg-teal/10 px-2 py-0.5 rounded-md">
                              {stop.distanceFromPort}
                            </span>
                          )}
                          <span className="text-[10px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 flex items-center space-x-0.5">
                            <Clock className="w-2.5 h-2.5 text-teal" />
                            <span>~{stop.time}</span>
                          </span>
                        </div>
                      </div>

                      {/* Localized Exact Address */}
                      {stopAddress && (
                        <p className="text-[11px] font-semibold text-slate-600 flex items-start space-x-1 leading-snug">
                          <MapPin className="w-3.5 h-3.5 text-sos shrink-0 mt-0.5" />
                          <span>{stopAddress}</span>
                        </p>
                      )}

                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {stopDesc}
                      </p>

                      {/* Action Footer Row */}
                      <div className="pt-1.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-teal-dark group-hover:text-navy inline-flex items-center space-x-1">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{t('itineraryViewDetails', currentLang)}</span>
                        </span>
                        <a
                          href={buildDirectionsUrl(stop)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-extrabold bg-navy hover:bg-navy-light text-white px-2.5 py-1.5 rounded-xl inline-flex items-center space-x-1 shadow-sm"
                        >
                          <Navigation className="w-3 h-3 text-teal-light" />
                          <span>{t('itineraryDirectionsBtn', currentLang)}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stop Detail Modal (Photo Gallery + Summary + Localized Address + Map + Official Return Route) */}
      {selectedStop && (
        <div
          onClick={() => setSelectedStop(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fadeIn overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col"
          >
            {/* Modal Header */}
            <div className="bg-navy text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20">
              <div className="min-w-0 pr-2">
                <h3 className="text-sm sm:text-base font-black leading-tight truncate">
                  {pickLocalized(selectedStop.name, currentLang)}
                </h3>
                <div className="flex items-center space-x-2 text-[11px] text-teal-light font-semibold mt-0.5">
                  {selectedStop.time && <span>⏱ ~{selectedStop.time}</span>}
                  {selectedStop.distanceFromPort && <span>• 📍 {selectedStop.distanceFromPort}</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStop(null)}
                aria-label={t('closeModal', currentLang)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-sos text-white transition-all shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Photo Gallery Carousel */}
              {selectedImages.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase text-navy tracking-wide flex items-center space-x-1">
                      <ImageIcon className="w-3.5 h-3.5 text-teal" />
                      <span>
                        {t('itineraryGalleryTitle', currentLang)} ({galleryIdx + 1}/
                        {selectedImages.length})
                      </span>
                    </span>
                  </div>

                  <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video shadow-md">
                    <img
                      src={selectedImages[galleryIdx]}
                      alt={pickLocalized(selectedStop.name, currentLang)}
                      className="w-full h-full object-cover"
                    />
                    {selectedImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryIdx((prev) =>
                              prev === 0 ? selectedImages.length - 1 : prev - 1
                            )
                          }
                          aria-label="Previous photo"
                          className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-navy text-white transition-all"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryIdx((prev) =>
                              prev === selectedImages.length - 1 ? 0 : prev + 1
                            )
                          }
                          aria-label="Next photo"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-navy text-white transition-all"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Thumbnails */}
                  {selectedImages.length > 1 && (
                    <div className="flex space-x-2 overflow-x-auto pb-1 no-scrollbar">
                      {selectedImages.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setGalleryIdx(idx)}
                          className={`w-16 h-11 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                            idx === galleryIdx
                              ? 'border-teal scale-105 shadow-sm'
                              : 'border-slate-200 opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Place Overview / Summary */}
              <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 space-y-1.5">
                <h4 className="text-xs font-black uppercase text-navy flex items-center space-x-1.5">
                  <Info className="w-3.5 h-3.5 text-teal" />
                  <span>{t('itineraryOverviewTitle', currentLang)}</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {pickLocalized(selectedStop.summary, currentLang) ||
                    pickLocalized(selectedStop.desc, currentLang)}
                </p>
              </div>

              {/* Localized Exact Address + Copy + Directions + Return to Port */}
              {selectedStopAddress && (
                <div className="bg-teal/5 rounded-2xl p-3.5 border border-teal/30 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start space-x-2 min-w-0">
                      <MapPin className="w-4 h-4 text-sos shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase text-teal-dark block">
                          {t('itineraryAddressLabel', currentLang)}
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-navy leading-snug mt-0.5">
                          {selectedStopAddress}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAddress(selectedStopAddress)}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-teal text-[11px] font-bold text-navy flex items-center space-x-1 shrink-0"
                    >
                      {copiedAddr ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-teal" />
                          <span>{t('itineraryCopiedAddress', currentLang)}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-teal" />
                          <span>{t('itineraryCopyAddress', currentLang)}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Mini Embedded Map of this Stop (localized via &hl) */}
                  <div className="w-full h-40 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                    <iframe
                      title={`Map-${pickLocalized(selectedStop.name, currentLang)}`}
                      src={buildGoogleMapsEmbedUrl({
                        lat: selectedStop.lat,
                        lng: selectedStop.lng,
                        address: selectedStopAddress,
                        label: pickLocalized(selectedStop.name, currentLang),
                        zoom: 15,
                        lang: currentLang,
                      })}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
                  </div>

                  <div className="space-y-2">
                    <a
                      href={buildDirectionsUrl(selectedStop)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full bg-navy hover:bg-navy-light text-white font-black text-xs py-3 px-4 rounded-xl flex items-center justify-center space-x-2 shadow transition-all min-h-[44px]"
                    >
                      <Navigation className="w-4 h-4 text-teal-light" />
                      <span>{t('itineraryDirectionsBtn', currentLang)}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-300" />
                    </a>

                    <a
                      href={buildReturnToPortViaRouteUrl({
                        fromLat: selectedStop.lat,
                        fromLng: selectedStop.lng,
                        sosDest: config.sosDestination,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full bg-teal hover:bg-teal-dark text-white font-black text-xs py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 shadow transition-all min-h-[44px]"
                    >
                      <Anchor className="w-4 h-4" />
                      <span>{t('itineraryReturnPortBtn', currentLang)}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Close */}
            <div className="p-3 bg-slate-100 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSelectedStop(null)}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2.5 px-4 rounded-xl text-xs uppercase min-h-[44px]"
              >
                {t('closeModal', currentLang)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
