import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  getActiveShips,
  toLocalDateString,
  addDaysToDateString,
  getStayNights,
  formatShortDate,
  DEFAULT_OVERNIGHT_NOTE,
} from '../../utils/ships';
import {
  getCachedLiveWeather,
  fetchLivePortWeather,
  CRIP_COORDS,
} from '../../utils/weather';
import { translateSosText } from '../../utils/sosChat';
import {
  Save,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  Ship,
  Moon,
  Sun,
  Star,
  CalendarClock,
  RefreshCw,
  Droplets,
  Wind,
  Cloud,
  Languages,
  Loader2,
} from 'lucide-react';

const clone = (val) => JSON.parse(JSON.stringify(val ?? {}));

const LANGS = [
  { code: 'vi', label: '🇻🇳 Tiếng Việt (VI)' },
  { code: 'en', label: '🇬🇧 English (EN)' },
  { code: 'zh', label: '🇨🇳 中文 (ZH)' },
  { code: 'kr', label: '🇰🇷 한국어 (KR)' },
];

export default function Tab1Ship() {
  const { config, updateConfig } = useConfig();

  const [ships, setShips] = useState(() => clone(getActiveShips(config)));
  const [activeShipIdx, setActiveShipIdx] = useState(0);
  const [liveWeather, setLiveWeather] = useState(() =>
    getCachedLiveWeather({ allowStale: true })
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [wifi, setWifi] = useState(() => clone(config.wifi));
  const [alertConfig, setAlertConfig] = useState(() => clone(config.emergencyAlert));
  const [translatingAlert, setTranslatingAlert] = useState(false);
  const [saved, setSaved] = useState(false);

  const refreshLiveWeather = async (force = false) => {
    setWeatherLoading(true);
    try {
      const data = await fetchLivePortWeather({ force });
      if (data) setLiveWeather(data);
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    refreshLiveWeather(false);
  }, []);

  useEffect(() => {
    const nextShips = clone(getActiveShips(config));
    setShips(nextShips);
    setActiveShipIdx((prev) => (prev < nextShips.length ? prev : 0));
    setWifi(clone(config.wifi));
    setAlertConfig(clone(config.emergencyAlert));
  }, [config]);

  const currentShip = ships[activeShipIdx] || ships[0];

  const updateCurrentShip = (updater) => {
    setShips((prev) =>
      prev.map((item, idx) => (idx === activeShipIdx ? updater(item) : item))
    );
  };

  const handleAddShip = () => {
    const nextNum = ships.length + 1;
    const newShip = {
      id: `ship-${Date.now()}`,
      name: `Tàu Du Lịch #${nextNum}`,
      arrivalDate: '',
      arrivalTime: '08:00',
      allAboardDate: '',
      allAboardTime: '17:30',
      departureDate: '',
      departureTime: '18:00',
      isOvernight: false,
      overnightNote: { ...DEFAULT_OVERNIGHT_NOTE },
    };
    const nextIndex = ships.length;
    setShips((prev) => [...prev, newShip]);
    setActiveShipIdx(nextIndex);
  };

  const handleRemoveShip = (idxToRemove) => {
    if (ships.length <= 1) return;
    setShips((prev) => prev.filter((_, idx) => idx !== idxToRemove));
    setActiveShipIdx((prev) => {
      if (prev === idxToRemove) return Math.max(0, idxToRemove - 1);
      if (prev > idxToRemove) return prev - 1;
      return prev;
    });
  };

  const handleMakePrimary = (idxToPromote) => {
    if (idxToPromote === 0 || idxToPromote >= ships.length) return;
    setShips((prev) => {
      const target = prev[idxToPromote];
      const rest = prev.filter((_, idx) => idx !== idxToPromote);
      return [target, ...rest];
    });
    setActiveShipIdx(0);
  };

  const handleToggleOvernight = (checked) => {
    const today = toLocalDateString(new Date());
    const tomorrow = addDaysToDateString(today, 1);

    updateCurrentShip((s) => {
      if (checked) {
        const nextArrDate = s.arrivalDate || today;
        const nextDepDate =
          s.departureDate && s.departureDate > nextArrDate
            ? s.departureDate
            : addDaysToDateString(nextArrDate, 1);
        const nextAllAboardDate =
          s.allAboardDate && s.allAboardDate >= nextArrDate
            ? s.allAboardDate
            : nextDepDate;
        return {
          ...s,
          isOvernight: true,
          arrivalDate: nextArrDate,
          allAboardDate: nextAllAboardDate,
          departureDate: nextDepDate,
          overnightNote: {
            ...DEFAULT_OVERNIGHT_NOTE,
            ...(s.overnightNote || {}),
          },
        };
      }
      return {
        ...s,
        isOvernight: false,
        allAboardDate: '',
        departureDate: '',
      };
    });
  };

  const handleAutoTranslateAlert = async () => {
    const viText = String(alertConfig?.message?.vi || '').trim();
    if (!viText || translatingAlert) return;
    setTranslatingAlert(true);
    try {
      const [enTr, zhTr, krTr] = await Promise.all([
        translateSosText(viText, 'en', 'vi'),
        translateSosText(viText, 'zh', 'vi'),
        translateSosText(viText, 'kr', 'vi'),
      ]);
      setAlertConfig((prev) => ({
        ...prev,
        message: {
          ...(prev.message || {}),
          vi: viText,
          en: enTr || prev.message?.en || '',
          zh: zhTr || prev.message?.zh || '',
          kr: krTr || prev.message?.kr || '',
        },
      }));
    } finally {
      setTranslatingAlert(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanedShips = ships.map((s, idx) => ({
      ...s,
      id: s.id || `ship-${idx + 1}`,
      name: (s.name || '').trim() || `Cruise Ship ${idx + 1}`,
    }));

    const primaryShip = {
      ...cleanedShips[0],
      weather: liveWeather
        ? {
            temp: liveWeather.temp,
            condition: liveWeather.condition,
            icon: liveWeather.icon,
          }
        : config.ship?.weather,
    };

    let finalAlert = alertConfig;
    const viAlert = String(alertConfig?.message?.vi || '').trim();
    if (alertConfig?.enabled && viAlert) {
      const prevVi = String(config.emergencyAlert?.message?.vi || '').trim();
      const viChanged = viAlert !== prevVi;
      const nextMsg = { ...(alertConfig.message || {}) };
      const langsToFill = ['en', 'zh', 'kr'].filter((code) => {
        const cur = String(nextMsg[code] || '').trim();
        const prevVal = String(config.emergencyAlert?.message?.[code] || '').trim();
        return !cur || cur === viAlert || (viChanged && cur === prevVal);
      });

      if (langsToFill.length > 0) {
        setTranslatingAlert(true);
        try {
          const results = await Promise.all(
            langsToFill.map((code) => translateSosText(viAlert, code, 'vi'))
          );
          langsToFill.forEach((code, idx) => {
            if (results[idx]) nextMsg[code] = results[idx];
          });
          finalAlert = { ...alertConfig, message: nextMsg };
          setAlertConfig(finalAlert);
        } finally {
          setTranslatingAlert(false);
        }
      }
    }

    await updateConfig({
      ...config,
      ship: primaryShip,
      ships: cleanedShips,
      wifi,
      emergencyAlert: finalAlert,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const stayNights = currentShip ? getStayNights(currentShip) : 0;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Top Quick Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy/5 border border-navy/15 rounded-2xl px-4 py-3">
        <div className="flex items-center space-x-2 text-xs font-bold text-navy">
          <Ship className="w-4 h-4 text-teal shrink-0" />
          <span>
            Đang quản lý <strong className="text-teal-dark">{ships.length} tàu</strong> cập Cảng
            Quốc tế Cam Ranh (hỗ trợ nhiều tàu cùng lúc &amp; cập cảng qua đêm)
          </span>
        </div>
        <button
          type="submit"
          className="bg-navy hover:bg-navy-light text-white font-black py-2 px-4 rounded-xl text-xs uppercase shadow flex items-center space-x-1.5 transition-all shrink-0"
        >
          {saved ? <Check className="w-3.5 h-3.5 text-teal" /> : <Save className="w-3.5 h-3.5 text-teal" />}
          <span>{saved ? 'ĐÃ LƯU!' : 'Lưu Tab 1'}</span>
        </button>
      </div>

      {/* 1.1 Multi-Ship Management & Overnight Schedule */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <Ship className="w-4 h-4 text-teal" />
            <span>1.1 DANH SÁCH TÀU CẬP CẢNG &amp; GIỜ ALL ABOARD ({ships.length})</span>
          </h3>

          <button
            type="button"
            onClick={handleAddShip}
            className="bg-teal hover:bg-teal-dark text-white font-bold text-xs py-2 px-3.5 rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm Tàu Cập Cùng Lúc</span>
          </button>
        </div>

        {/* Ship Switcher List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ships.map((s, idx) => {
            const isActive = idx === activeShipIdx;
            const nights = getStayNights(s);
            return (
              <div
                key={s.id || idx}
                onClick={() => setActiveShipIdx(idx)}
                className={`p-3 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between gap-2 ${
                  isActive
                    ? 'border-navy bg-navy/5 shadow-sm'
                    : 'border-slate-200 bg-slate-50 hover:border-teal/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-navy text-white">
                      #{idx + 1}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-teal/15 text-teal-dark">
                        Tàu chính
                      </span>
                    )}
                    {s.isOvernight && (
                      <span className="inline-flex items-center space-x-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700">
                        <Moon className="w-3 h-3" />
                        <span>Qua đêm{nights > 0 ? ` (${nights}Đ)` : ''}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-black text-navy truncate mt-1">
                    {s.name || `Tàu #${idx + 1}`}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    Cập: <strong>{s.arrivalTime || '--:--'}</strong> • All Aboard:{' '}
                    <strong className="text-amber-700">
                      {s.isOvernight && s.allAboardDate
                        ? `${formatShortDate(s.allAboardDate, 'vi')} `
                        : ''}
                      {s.allAboardTime || '--:--'}
                    </strong>{' '}
                    • Rời: <strong>{s.departureTime || '--:--'}</strong>
                  </p>
                </div>

                <div className="flex items-center space-x-1 shrink-0">
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMakePrimary(idx);
                      }}
                      title="Đặt làm tàu hiển thị mặc định đầu tiên"
                      className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-100 transition-all"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  {ships.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveShip(idx);
                      }}
                      title="Xóa tàu này"
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Ship Editor Card */}
        {currentShip && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="text-xs font-black text-navy uppercase">
                Đang chỉnh sửa: Tàu #{activeShipIdx + 1} — {currentShip.name}
              </div>

              {/* Overnight Stay Toggle */}
              <label className="inline-flex items-center cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-indigo-200 shadow-sm">
                <input
                  type="checkbox"
                  checked={Boolean(currentShip.isOvernight)}
                  onChange={(e) => handleToggleOvernight(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all relative peer-checked:bg-indigo-600" />
                <span className="ml-2 text-xs font-extrabold text-indigo-900 flex items-center space-x-1">
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Cập cảng qua đêm (Overnight)</span>
                </span>
              </label>
            </div>

            {/* Ship Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tên Tàu Du Lịch:
              </label>
              <input
                type="text"
                value={currentShip.name || ''}
                onChange={(e) =>
                  updateCurrentShip((s) => ({ ...s, name: e.target.value }))
                }
                placeholder="VD: Spectrum of the Seas"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy"
              />
            </div>

            {/* Schedule: Same-day vs Overnight */}
            {currentShip.isOvernight ? (
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5 text-xs font-black text-indigo-900">
                    <CalendarClock className="w-4 h-4 text-indigo-600" />
                    <span>LỊCH TRÌNH CẬP CẢNG QUA ĐÊM (ĐẾM NGƯỢC THEO NGÀY + GIỜ)</span>
                  </div>
                  <span className="text-[11px] font-black bg-indigo-600 text-white px-2.5 py-0.5 rounded-full">
                    🌙 Lưu trú {stayNights} đêm
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Arrival Date + Time */}
                  <div className="bg-white p-3 rounded-xl border border-indigo-200 space-y-2">
                    <label className="block text-[11px] font-black text-slate-700 uppercase">
                      Ngày &amp; Giờ Cập Cảng
                    </label>
                    <input
                      type="date"
                      value={currentShip.arrivalDate || ''}
                      onChange={(e) => {
                        const newArr = e.target.value;
                        updateCurrentShip((s) => {
                          const nextDep =
                            s.departureDate && s.departureDate > newArr
                              ? s.departureDate
                              : addDaysToDateString(newArr, 1);
                          const nextAll =
                            s.allAboardDate && s.allAboardDate >= newArr
                              ? s.allAboardDate
                              : nextDep;
                          return {
                            ...s,
                            arrivalDate: newArr,
                            departureDate: nextDep,
                            allAboardDate: nextAll,
                          };
                        });
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-navy"
                    />
                    <input
                      type="time"
                      value={currentShip.arrivalTime || '07:00'}
                      onChange={(e) =>
                        updateCurrentShip((s) => ({ ...s, arrivalTime: e.target.value }))
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-navy"
                    />
                  </div>

                  {/* All Aboard Date + Time */}
                  <div className="bg-amber-50 p-3 rounded-xl border-2 border-amber-400 space-y-2">
                    <label className="block text-[11px] font-black text-amber-800 uppercase">
                      Ngày &amp; Giờ All Aboard
                    </label>
                    <input
                      type="date"
                      value={currentShip.allAboardDate || ''}
                      onChange={(e) =>
                        updateCurrentShip((s) => ({ ...s, allAboardDate: e.target.value }))
                      }
                      className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs font-black text-navy"
                    />
                    <input
                      type="time"
                      value={currentShip.allAboardTime || '17:30'}
                      onChange={(e) =>
                        updateCurrentShip((s) => ({ ...s, allAboardTime: e.target.value }))
                      }
                      className="w-full bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs font-black text-navy"
                    />
                  </div>

                  {/* Departure Date + Time */}
                  <div className="bg-white p-3 rounded-xl border border-indigo-200 space-y-2">
                    <label className="block text-[11px] font-black text-teal-dark uppercase">
                      Ngày &amp; Giờ Rời Cảng
                    </label>
                    <input
                      type="date"
                      value={currentShip.departureDate || ''}
                      onChange={(e) =>
                        updateCurrentShip((s) => ({ ...s, departureDate: e.target.value }))
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-navy"
                    />
                    <input
                      type="time"
                      value={currentShip.departureTime || '18:00'}
                      onChange={(e) =>
                        updateCurrentShip((s) => ({ ...s, departureTime: e.target.value }))
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-navy"
                    />
                  </div>
                </div>

                {/* 4-language Overnight Notice */}
                <div className="space-y-2 pt-1">
                  <label className="block text-xs font-extrabold text-indigo-900">
                    Lưu ý dành cho hành khách khi tàu cập cảng qua đêm (4 ngôn ngữ):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {LANGS.map(({ code, label }) => (
                      <div key={`overnight-note-${code}`}>
                        <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                          {label}:
                        </label>
                        <textarea
                          rows="2"
                          value={currentShip.overnightNote?.[code] || ''}
                          onChange={(e) =>
                            updateCurrentShip((s) => ({
                              ...s,
                              overnightNote: {
                                ...(s.overnightNote || {}),
                                [code]: e.target.value,
                              },
                            }))
                          }
                          className="w-full bg-white border border-indigo-200 rounded-xl p-2 text-xs font-medium text-slate-800"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Giờ Cập Cảng (HH:mm):
                  </label>
                  <input
                    type="time"
                    value={currentShip.arrivalTime || '07:00'}
                    onChange={(e) =>
                      updateCurrentShip((s) => ({ ...s, arrivalTime: e.target.value }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-amber-700 mb-1">
                    Giờ All Aboard (HH:mm):
                  </label>
                  <input
                    type="time"
                    value={currentShip.allAboardTime || '17:30'}
                    onChange={(e) =>
                      updateCurrentShip((s) => ({ ...s, allAboardTime: e.target.value }))
                    }
                    className="w-full bg-amber-50 border-2 border-amber-400 rounded-xl px-3 py-2 text-sm font-black text-navy"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-teal-dark mb-1">
                    Giờ Rời Cảng (HH:mm):
                  </label>
                  <input
                    type="time"
                    value={currentShip.departureTime || '18:00'}
                    onChange={(e) =>
                      updateCurrentShip((s) => ({ ...s, departureTime: e.target.value }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1.2 Automatic Live Port Weather (No manual configuration needed) */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
              <Sun className="w-4 h-4 text-amber-500" />
              <span>1.2 THỜI TIẾT TẠI CẢNG QUỐC TẾ CAM RANH (TỰ ĐỘNG TỪ INTERNET)</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1">
              <Cloud className="w-3.5 h-3.5 text-teal shrink-0" />
              <span>
                Tự động lấy nhiệt độ &amp; thời tiết thực tế mỗi 15 phút theo tọa độ Cảng (
                {CRIP_COORDS.label}) — không cần nhập tay.
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => refreshLiveWeather(true)}
            disabled={weatherLoading}
            className="text-xs font-bold bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-navy px-3 py-1.5 rounded-xl flex items-center space-x-1.5 transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal ${weatherLoading ? 'animate-spin' : ''}`} />
            <span>{weatherLoading ? 'Đang lấy...' : 'Làm mới ngay'}</span>
          </button>
        </div>

        {liveWeather ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <span className="text-2xl font-black text-navy">{liveWeather.temp}</span>
                <div className="text-xs">
                  <p className="font-bold text-navy">{liveWeather.condition?.vi}</p>
                  <p className="text-[11px] text-slate-500">
                    Nguồn: <strong>{liveWeather.source}</strong> • Cập nhật lúc{' '}
                    {new Date(liveWeather.fetchedAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
                {liveWeather.humidity != null && (
                  <span className="inline-flex items-center space-x-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    <Droplets className="w-3.5 h-3.5 text-sky-500" />
                    <span>Độ ẩm {liveWeather.humidity}%</span>
                  </span>
                )}
                {liveWeather.windKmh != null && (
                  <span className="inline-flex items-center space-x-1 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    <Wind className="w-3.5 h-3.5 text-teal" />
                    <span>Gió {liveWeather.windKmh} km/h</span>
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 text-[11px]">
              {LANGS.map(({ code, label }) => (
                <div
                  key={`live-w-${code}`}
                  className="bg-white rounded-xl px-2.5 py-1.5 border border-slate-200"
                >
                  <span className="block text-[10px] font-bold text-slate-400">{label}</span>
                  <span className="font-bold text-navy">
                    {liveWeather.condition?.[code] || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl px-4 py-3 text-xs font-medium">
            Đang chờ kết nối Internet để tải thời tiết trực tiếp tại Cảng Quốc tế Cam Ranh (hệ thống tự dùng dữ liệu gần nhất khi offline).
          </div>
        )}
      </div>

      {/* 1.3 Wi-Fi Config */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-black text-sm text-navy uppercase tracking-wider">
          1.3 THÔNG TIN WI-FI NHÀ GA CẢNG
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Tên Mạng Wi-Fi (SSID):
            </label>
            <input
              type="text"
              value={wifi.ssid || ''}
              onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mật khẩu Wi-Fi:
            </label>
            <input
              type="text"
              value={wifi.password || ''}
              onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-navy font-mono"
            />
          </div>
        </div>
      </div>

      {/* 1.4 Emergency Alert Broadcast */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <AlertCircle className="w-4 h-4 text-sos" />
            <span>1.4 PHÁT BIỂU NGỮ CẢNH BÁO KHẨN CẤP</span>
          </h3>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={alertConfig.enabled || false}
              onChange={(e) =>
                setAlertConfig({ ...alertConfig, enabled: e.target.checked })
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sos" />
            <span className="ml-2 text-xs font-bold text-slate-700">
              {alertConfig.enabled ? 'Đang bật' : 'Đang tắt'}
            </span>
          </label>
        </div>

        {alertConfig.enabled && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="text-[11px] font-semibold text-slate-600">
                Chỉ cần nhập <strong>Tiếng Việt</strong> rồi bấm dịch tự động (hoặc bấm Lưu, hệ thống cũng tự dịch sang EN/ZH/KR).
              </span>
              <button
                type="button"
                onClick={handleAutoTranslateAlert}
                disabled={translatingAlert || !String(alertConfig?.message?.vi || '').trim()}
                className="text-[11px] font-black bg-teal hover:bg-teal-dark disabled:opacity-50 text-white px-3 py-1.5 rounded-xl inline-flex items-center space-x-1.5 shadow-sm transition-all shrink-0"
              >
                {translatingAlert ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Languages className="w-3.5 h-3.5" />
                )}
                <span>{translatingAlert ? 'Đang dịch...' : 'Tự động dịch EN / ZH / KR'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LANGS.map(({ code, label }) => (
                <div key={`alert-${code}`}>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {label}:
                  </label>
                  <textarea
                    value={alertConfig.message?.[code] || ''}
                    onChange={(e) =>
                      setAlertConfig({
                        ...alertConfig,
                        message: {
                          ...(alertConfig.message || {}),
                          [code]: e.target.value,
                        },
                      })
                    }
                    rows="2"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-medium"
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
          <span>{saved ? 'ĐÃ LƯU THÀNH CÔNG!' : 'LƯU THÔNG TIN CÁC CHUYẾN TÀU'}</span>
        </button>
      </div>
    </form>
  );
}
