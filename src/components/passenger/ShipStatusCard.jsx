import React, { useState, useEffect, useMemo } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useLanguage } from '../../context/LanguageContext';
import { pickLocalized } from '../../utils/i18n';
import {
  getActiveShips,
  isShipOvernight,
  getStayNights,
  formatShortDate,
  computeAllAboardCountdown,
  SELECTED_SHIP_STORAGE_KEY,
} from '../../utils/ships';
import {
  getCachedLiveWeather,
  fetchLivePortWeather,
} from '../../utils/weather';
import {
  REMINDER_UI,
  formatClockHHMM,
  getNotificationPermissionSafe,
  requestNotificationPermissionSafe,
  showSystemNotification,
  playReminderChime,
  downloadAllAboardCalendar,
} from '../../utils/shipReminder';
import {
  Anchor,
  Clock,
  Bell,
  BellRing,
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudFog,
  AlertCircle,
  Moon,
  Ship,
  CalendarClock,
  CalendarPlus,
  Droplets,
  Wind,
  X,
} from 'lucide-react';

function renderWeatherIcon(iconType) {
  switch (iconType) {
    case 'moon':
      return <Moon className="w-4 h-4 text-amber-200 shrink-0" />;
    case 'partly-cloudy':
      return <CloudSun className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'cloud':
      return <Cloud className="w-4 h-4 text-slate-200 shrink-0" />;
    case 'rain':
      return <CloudRain className="w-4 h-4 text-sky-300 shrink-0" />;
    case 'storm':
      return <CloudLightning className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'fog':
      return <CloudFog className="w-4 h-4 text-slate-300 shrink-0" />;
    case 'sun':
    default:
      return <Sun className="w-4 h-4 text-amber-300 animate-spin-slow shrink-0" />;
  }
}

export default function ShipStatusCard({ hideAlert = false }) {
  const { config, t } = useConfig();
  const { currentLang } = useLanguage();

  const ships = useMemo(() => getActiveShips(config), [config]);
  const [liveWeather, setLiveWeather] = useState(() =>
    getCachedLiveWeather({ allowStale: true })
  );

  // Automatically fetch live Cam Ranh International Port weather from the internet
  useEffect(() => {
    let active = true;
    const loadWeather = (force = false) => {
      fetchLivePortWeather({ force }).then((data) => {
        if (active && data) setLiveWeather(data);
      });
    };

    loadWeather(false);
    const interval = setInterval(() => loadWeather(true), 15 * 60 * 1000);
    const onOnline = () => loadWeather(true);
    window.addEventListener('online', onOnline);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const weather = liveWeather || config.ship?.weather || {};

  const [selectedShipId, setSelectedShipId] = useState(() => {
    try {
      return localStorage.getItem(SELECTED_SHIP_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Ensure selectedShipId always points to an active ship
  const activeShip = useMemo(() => {
    const found = ships.find((s) => s.id === selectedShipId);
    return found || ships[0];
  }, [ships, selectedShipId]);

  useEffect(() => {
    if (activeShip?.id && activeShip.id !== selectedShipId) {
      setSelectedShipId(activeShip.id);
    }
  }, [activeShip?.id, selectedShipId]);

  const handleSelectShip = (shipId) => {
    setSelectedShipId(shipId);
    try {
      localStorage.setItem(SELECTED_SHIP_STORAGE_KEY, shipId);
    } catch {
      // Ignore storage restrictions
    }
  };

  const reminderKey = `CRIP_REMINDER_60_${activeShip?.id || 'ship-1'}`;
  const [reminded, setReminded] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermissionSafe());
  const [activeReminderBanner, setActiveReminderBanner] = useState(null);

  useEffect(() => {
    try {
      setReminded(localStorage.getItem(reminderKey) === 'true');
    } catch {
      setReminded(false);
    }
    setActiveReminderBanner(null);
  }, [reminderKey]);

  const [timeLeft, setTimeLeft] = useState(() =>
    computeAllAboardCountdown(activeShip, new Date())
  );

  // Live countdown to All Aboard (supports both same-day and multi-day overnight stays)
  useEffect(() => {
    function calculate() {
      setTimeLeft(computeAllAboardCountdown(activeShip, new Date()));
    }

    calculate();
    const timer = setInterval(calculate, 1000);
    return () => clearInterval(timer);
  }, [activeShip]);

  const pickRem = (obj) => obj?.[currentLang] || obj?.en || obj?.vi || '';

  const reminderTimeDate = useMemo(() => {
    if (!timeLeft.targetDate) return null;
    return new Date(timeLeft.targetDate.getTime() - 60 * 60 * 1000);
  }, [timeLeft.targetDate]);

  // Real-time 60-minute & 30-minute All Aboard reminder trigger
  useEffect(() => {
    if (!reminded || !timeLeft.targetDate || timeLeft.expired || !activeShip) return;

    const targetMs = timeLeft.targetDate.getTime();
    const diffMs = targetMs - Date.now();
    if (diffMs <= 0) return;

    const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
    const shipName = activeShip.name || 'Cruise Ship';
    const allAboardClock = formatClockHHMM(timeLeft.targetDate);
    const bodyFn = REMINDER_UI.alertBody[currentLang] || REMINDER_UI.alertBody.en;

    const fireMilestone = (tier) => {
      const firedKey = `CRIP_REMINDER_FIRED_${tier}_${activeShip.id}_${targetMs}`;
      try {
        if (localStorage.getItem(firedKey) === 'true') return;
        localStorage.setItem(firedKey, 'true');
      } catch {
        // Proceed even if storage unavailable
      }

      const urgent = tier === '30';
      const title = urgent ? pickRem(REMINDER_UI.alert30Title) : pickRem(REMINDER_UI.alert60Title);
      const body = bodyFn(shipName, minsLeft, allAboardClock);

      setActiveReminderBanner({ tier, urgent });
      playReminderChime(urgent);
      showSystemNotification(title, body, `crip-all-aboard-${activeShip.id}-${tier}`);
    };

    if (diffMs <= 30 * 60 * 1000) {
      fireMilestone('30');
    } else if (diffMs <= 60 * 60 * 1000) {
      fireMilestone('60');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminded, timeLeft.days, timeLeft.hours, timeLeft.minutes, timeLeft.expired, activeShip?.id, currentLang]);

  const toggleReminder = async () => {
    const nextState = !reminded;
    setReminded(nextState);
    try {
      localStorage.setItem(reminderKey, String(nextState));
    } catch {
      // Ignore storage restrictions
    }

    if (!nextState) {
      setActiveReminderBanner(null);
      return;
    }

    const perm = await requestNotificationPermissionSafe();
    setNotifPerm(perm);
    playReminderChime(false);

    if (timeLeft.targetDate && !timeLeft.expired && activeShip) {
      const targetMs = timeLeft.targetDate.getTime();
      const diffMs = targetMs - Date.now();
      const shipName = activeShip.name || 'Cruise Ship';
      const allAboardClock = formatClockHHMM(timeLeft.targetDate);
      const remClock = formatClockHHMM(new Date(targetMs - 60 * 60 * 1000));

      if (diffMs <= 60 * 60 * 1000) {
        const urgent = diffMs <= 30 * 60 * 1000;
        const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
        const title = urgent ? pickRem(REMINDER_UI.alert30Title) : pickRem(REMINDER_UI.alert60Title);
        const bodyFn = REMINDER_UI.alertBody[currentLang] || REMINDER_UI.alertBody.en;
        const body = bodyFn(shipName, minsLeft, allAboardClock);
        setActiveReminderBanner({ tier: urgent ? '30' : '60', urgent });
        if (perm === 'granted') {
          showSystemNotification(title, body, `crip-all-aboard-${activeShip.id}-now`);
        }
      } else if (perm === 'granted') {
        const confirmTitle = pickRem(REMINDER_UI.confirmedTitle);
        const confirmBodyFn = REMINDER_UI.confirmedBody[currentLang] || REMINDER_UI.confirmedBody.en;
        showSystemNotification(
          confirmTitle,
          confirmBodyFn(shipName, remClock, allAboardClock),
          `crip-all-aboard-${activeShip.id}-confirm`
        );
      }
    }
  };

  // Recompute active reminder banner text dynamically whenever currentLang or countdown changes
  const resolvedReminderBanner = useMemo(() => {
    if (!activeReminderBanner || timeLeft.expired || !timeLeft.targetDate || !activeShip) {
      return null;
    }
    const diffMs = Math.max(60000, timeLeft.targetDate.getTime() - Date.now());
    const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
    const urgent = activeReminderBanner.urgent || diffMs <= 30 * 60 * 1000;
    const shipName = activeShip.name || 'Cruise Ship';
    const allAboardClock = formatClockHHMM(timeLeft.targetDate);
    const title = urgent ? pickRem(REMINDER_UI.alert30Title) : pickRem(REMINDER_UI.alert60Title);
    const bodyFn = REMINDER_UI.alertBody[currentLang] || REMINDER_UI.alertBody.en;
    return {
      urgent,
      title,
      body: bodyFn(shipName, minsLeft, allAboardClock),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeReminderBanner, currentLang, timeLeft.days, timeLeft.hours, timeLeft.minutes, timeLeft.expired, timeLeft.targetDate, activeShip]);

  const alertMsg =
    !hideAlert && config.emergencyAlert?.enabled
      ? pickLocalized(config.emergencyAlert.message, currentLang)
      : null;

  const weatherCond = pickLocalized(weather.condition, currentLang);
  const overnight = isShipOvernight(activeShip);
  const stayNights = getStayNights(activeShip);
  const overnightNoteText = overnight
    ? pickLocalized(activeShip?.overnightNote, currentLang)
    : '';

  const arrivalDateLabel = formatShortDate(activeShip?.arrivalDate, currentLang);
  const allAboardDateLabel = formatShortDate(
    activeShip?.allAboardDate || (overnight ? activeShip?.departureDate : ''),
    currentLang
  );
  const departureDateLabel = formatShortDate(
    activeShip?.departureDate || (overnight ? activeShip?.allAboardDate : ''),
    currentLang
  );

  const showDaysBox = !timeLeft.expired && timeLeft.days > 0;

  return (
    <div className="space-y-3">
      {/* Emergency Notice Broadcast (if enabled in Admin) */}
      {alertMsg && (
        <div className="bg-sos text-white p-3.5 rounded-2xl shadow-lg flex items-start space-x-2.5 animate-pulse">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-xs font-bold leading-relaxed">{alertMsg}</p>
        </div>
      )}

      {/* Main Ship Card */}
      <div className="bg-gradient-to-br from-navy via-navy-dark to-slate-900 text-white rounded-3xl p-5 shadow-xl border border-navy-light/40 relative overflow-hidden space-y-3.5">
        {/* Subtle background glow */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-teal/15 rounded-full blur-2xl pointer-events-none" />

        {/* Multi-Ship Switcher (shown whenever 2 or more ships berth simultaneously) */}
        {ships.length > 1 && (
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-2.5 border border-white/15 space-y-2 relative z-10">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-teal-light flex items-center space-x-1.5">
                <Ship className="w-3.5 h-3.5 text-teal shrink-0" />
                <span>
                  {ships.length} {t('shipsInPortLabel', currentLang)}
                </span>
              </span>
              <span className="text-[11px] text-slate-300 font-semibold">
                {t('selectYourShipLabel', currentLang)}
              </span>
            </div>

            <div className="flex space-x-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {ships.map((s) => {
                const isSelected = s.id === activeShip?.id;
                const shipOvernight = isShipOvernight(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectShip(s.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all shrink-0 flex items-center space-x-1.5 border ${
                      isSelected
                        ? 'bg-teal text-white border-teal shadow-md'
                        : 'bg-navy-dark/70 text-slate-200 border-white/15 hover:bg-white/15'
                    }`}
                  >
                    <span className="truncate max-w-[170px]">{s.name}</span>
                    {shipOvernight && (
                      <Moon className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Top bar: Ship Name, Berth, Overnight Badge & Weather */}
        <div className="flex items-start justify-between gap-2 border-b border-navy-light/50 pb-3 relative z-10">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex items-center space-x-1 text-teal text-xs font-black uppercase tracking-wider">
                <Anchor className="w-3.5 h-3.5 shrink-0" />
                <span>{t('shipStatusTitle', currentLang)}</span>
              </span>

              {overnight && (
                <span className="inline-flex items-center space-x-1 bg-indigo-500/30 border border-indigo-300/40 text-amber-200 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                  <Moon className="w-3 h-3 text-amber-300 shrink-0" />
                  <span>
                    {t('overnightBadge', currentLang)}
                    {stayNights > 0
                      ? ` • ${stayNights} ${t('overnightNightsUnit', currentLang)}`
                      : ''}
                  </span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white break-words">
              {activeShip?.name}
            </h1>
          </div>

          {/* Live Auto-Fetched Weather Tag (Cam Ranh International Port) */}
          <div
            className="bg-white/10 backdrop-blur-md rounded-2xl px-3 py-1.5 text-right border border-white/10 shrink-0"
            title={
              liveWeather
                ? `Cam Ranh Port (${liveWeather.source})`
                : 'Cam Ranh International Port'
            }
          >
            <div className="flex items-center space-x-1.5 justify-end text-amber-300 font-black text-sm">
              {renderWeatherIcon(weather.icon)}
              <span>{weather.temp || '--°C'}</span>
            </div>
            <p className="text-[11px] text-slate-200 font-medium truncate max-w-[125px]">
              {weatherCond}
            </p>
            {(liveWeather?.humidity != null || liveWeather?.windKmh != null) && (
              <div className="flex items-center justify-end space-x-2 text-[9px] text-slate-300/90 font-semibold mt-0.5">
                {liveWeather.humidity != null && (
                  <span className="inline-flex items-center space-x-0.5">
                    <Droplets className="w-2.5 h-2.5 text-sky-300" />
                    <span>{liveWeather.humidity}%</span>
                  </span>
                )}
                {liveWeather.windKmh != null && (
                  <span className="inline-flex items-center space-x-0.5">
                    <Wind className="w-2.5 h-2.5 text-teal-light" />
                    <span>{liveWeather.windKmh} km/h</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Arrival / Departure Compact Schedule Row */}
        {(activeShip?.arrivalTime || activeShip?.departureTime) && (
          <div className="grid grid-cols-2 gap-2 text-xs relative z-10">
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {t('shipArrivalLabel', currentLang)}
              </span>
              <span className="font-extrabold text-white text-xs text-right">
                {overnight && arrivalDateLabel ? `${arrivalDateLabel} · ` : ''}
                {activeShip?.arrivalTime || '--:--'}
              </span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between gap-1">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                {t('shipDepartureLabel', currentLang)}
              </span>
              <span className="font-extrabold text-teal-light text-xs text-right">
                {overnight && departureDateLabel ? `${departureDateLabel} · ` : ''}
                {activeShip?.departureTime || '--:--'}
              </span>
            </div>
          </div>
        )}

        {/* ALL ABOARD COUNTDOWN */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10 relative z-10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase text-amber-300 flex items-center space-x-1.5 flex-wrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {t('allAboard', currentLang)}:{' '}
                <strong className="text-white text-sm">
                  {allAboardDateLabel ? `${allAboardDateLabel} · ` : ''}
                  {activeShip?.allAboardTime}
                </strong>
              </span>
            </span>

            {/* 60m reminder button */}
            {!timeLeft.expired && (
              <button
                type="button"
                onClick={toggleReminder}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1 transition-all shrink-0 ${
                  reminded
                    ? 'bg-teal text-white shadow-sm'
                    : 'bg-white/20 text-slate-200 hover:bg-white/30'
                }`}
              >
                {reminded ? <BellRing className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
                <span>
                  {reminded ? t('remindedText', currentLang) : t('remind60Min', currentLang)}
                </span>
              </button>
            )}
          </div>

          {/* Live Triggered 60m / 30m In-App Alert Banner */}
          {resolvedReminderBanner && !timeLeft.expired && (
            <div
              className={`rounded-xl p-3 border flex items-start justify-between gap-2 shadow-lg ${
                resolvedReminderBanner.urgent
                  ? 'bg-sos text-white border-rose-300/60 animate-pulse'
                  : 'bg-amber-500/95 text-slate-950 border-amber-200'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-black leading-snug">{resolvedReminderBanner.title}</p>
                <p className="text-[11px] font-semibold leading-relaxed opacity-95">
                  {resolvedReminderBanner.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveReminderBanner(null)}
                className="p-1 rounded-lg bg-black/15 hover:bg-black/25 shrink-0"
                title={pickRem(REMINDER_UI.dismissLabel)}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Countdown Clock Digit Boxes */}
          {timeLeft.expired ? (
            <div className="bg-sos/90 text-white text-center py-2.5 px-3 rounded-xl font-black text-xs sm:text-sm animate-bounce">
              {t('allAboardPassed', currentLang)}
            </div>
          ) : (
            <div
              className={`grid ${
                showDaysBox ? 'grid-cols-4' : 'grid-cols-3'
              } gap-2 text-center`}
            >
              {showDaysBox && (
                <div className="bg-indigo-950/90 rounded-xl py-2 px-1 border border-indigo-400/40">
                  <span className="block text-2xl font-black text-amber-300 font-mono">
                    {String(timeLeft.days).padStart(2, '0')}
                  </span>
                  <span className="text-[10px] uppercase text-indigo-200 font-bold">
                    {t('countdownDays', currentLang)}
                  </span>
                </div>
              )}
              <div className="bg-navy-dark/80 rounded-xl py-2 px-1 border border-navy-light">
                <span className="block text-2xl font-black text-teal font-mono">
                  {String(timeLeft.hours).padStart(2, '0')}
                </span>
                <span className="text-[10px] uppercase text-slate-400 font-bold">
                  {t('countdownHours', currentLang)}
                </span>
              </div>
              <div className="bg-navy-dark/80 rounded-xl py-2 px-1 border border-navy-light">
                <span className="block text-2xl font-black text-teal font-mono">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </span>
                <span className="text-[10px] uppercase text-slate-400 font-bold">
                  {t('countdownMins', currentLang)}
                </span>
              </div>
              <div className="bg-navy-dark/80 rounded-xl py-2 px-1 border border-navy-light">
                <span className="block text-2xl font-black text-amber-300 font-mono">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
                <span className="text-[10px] uppercase text-slate-400 font-bold">
                  {t('countdownSecs', currentLang)}
                </span>
              </div>
            </div>
          )}

          {/* Active Reminder Confirmation + 1-Tap Phone Calendar Alarm (.ics) */}
          {reminded && !timeLeft.expired && reminderTimeDate && (
            <div className="bg-teal/15 border border-teal/35 rounded-xl px-3 py-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold text-teal-light leading-snug">
                  ⏰ {pickRem(REMINDER_UI.scheduledPrefix)}{' '}
                  <strong className="text-white">{formatClockHHMM(reminderTimeDate)}</strong>{' '}
                  {pickRem(REMINDER_UI.scheduledSuffix)}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    downloadAllAboardCalendar({
                      shipName: activeShip?.name || 'Cruise Ship',
                      targetDate: timeLeft.targetDate,
                      lang: currentLang,
                    })
                  }
                  className="text-[10px] font-black bg-white/15 hover:bg-teal text-white border border-white/25 hover:border-teal px-2.5 py-1 rounded-lg inline-flex items-center space-x-1 transition-all shrink-0"
                  title={pickRem(REMINDER_UI.calendarHint)}
                >
                  <CalendarPlus className="w-3 h-3" />
                  <span>{pickRem(REMINDER_UI.addToCalendar)}</span>
                </button>
              </div>

              <p className="text-[10px] text-slate-300 leading-snug">
                {notifPerm === 'denied'
                  ? pickRem(REMINDER_UI.notifBlockedHint)
                  : pickRem(REMINDER_UI.calendarHint)}
              </p>
            </div>
          )}
        </div>

        {/* Overnight Gangway & Stay Info Box */}
        {overnight && overnightNoteText && (
          <div className="bg-indigo-950/60 border border-indigo-400/35 rounded-2xl p-3 flex items-start space-x-2.5 relative z-10">
            <CalendarClock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-[11px] font-black uppercase text-amber-200 tracking-wide">
                {t('overnightGangwayTitle', currentLang)}
              </p>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                {overnightNoteText}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
