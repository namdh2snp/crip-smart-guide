import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/common/Header';
import BottomBar from '../components/common/BottomBar';
import EmergencyModal from '../components/common/EmergencyModal';
import PassengerTabs from '../components/passenger/PassengerTabs';
import ShipStatusCard from '../components/passenger/ShipStatusCard';
import LogisticsFlow from '../components/passenger/LogisticsFlow';
import TerminalMap from '../components/passenger/TerminalMap';
import ItineraryList from '../components/passenger/ItineraryList';
import PhraseCards from '../components/passenger/PhraseCards';
import CurrencyCalc from '../components/passenger/CurrencyCalc';
import WifiBanner from '../components/passenger/WifiBanner';
import PortAiChatbot from '../components/passenger/PortAiChatbot';
import SafetySosPanel from '../components/passenger/SafetySosPanel';
import FeedbackForm from '../components/passenger/FeedbackForm';
import { useLanguage } from '../context/LanguageContext';
import { useConfig } from '../context/ConfigContext';
import { translateSosText } from '../utils/sosChat';
import { Settings, AlertCircle } from 'lucide-react';

const VI_DIACRITICS_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function isAlertTextMatchingLang(text, viText, lang) {
  const clean = String(text || '').trim();
  if (!clean) return false;
  if (lang === 'vi') return true;
  if (viText && clean.toLowerCase() === String(viText).trim().toLowerCase()) return false;
  if (lang === 'zh') return /[\u4E00-\u9FFF]/.test(clean);
  if (lang === 'kr') return /[\uAC00-\uD7AF]/.test(clean);
  if (lang === 'en') return !VI_DIACRITICS_RE.test(clean);
  return true;
}

export default function PassengerPage() {
  const [activeTab, setActiveTab] = useState('ship');
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [translatedAlerts, setTranslatedAlerts] = useState({});
  const { currentLang } = useLanguage();
  const { config, t } = useConfig();

  useEffect(() => {
    const appTitle = t('appTitle', currentLang);
    if (appTitle && appTitle !== 'appTitle') {
      document.title = appTitle;
    }
  }, [currentLang, t]);

  const rawAlertEnabled = Boolean(config.emergencyAlert?.enabled);
  const rawAlertObj =
    config.emergencyAlert?.message && typeof config.emergencyAlert.message === 'object'
      ? config.emergencyAlert.message
      : { vi: String(config.emergencyAlert?.message || '') };
  const rawAlertVi = String(rawAlertObj.vi || '').trim();
  const rawAlertForLang = String(rawAlertObj[currentLang] || '').trim();
  const alertCacheKey = `${currentLang}::${rawAlertVi}`;

  // If Admin wrote Vietnamese alert without translating EN/ZH/KR, auto-translate seamlessly
  useEffect(() => {
    if (!rawAlertEnabled || !rawAlertVi || currentLang === 'vi') return undefined;
    if (isAlertTextMatchingLang(rawAlertForLang, rawAlertVi, currentLang)) return undefined;
    if (translatedAlerts[alertCacheKey]) return undefined;

    let cancelled = false;
    translateSosText(rawAlertVi, currentLang, 'vi').then((tr) => {
      if (!cancelled && tr) {
        setTranslatedAlerts((prev) => ({ ...prev, [alertCacheKey]: tr }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [rawAlertEnabled, rawAlertVi, rawAlertForLang, currentLang, alertCacheKey, translatedAlerts]);

  const alertMsg = rawAlertEnabled
    ? currentLang === 'vi'
      ? rawAlertVi || rawAlertObj.en || ''
      : isAlertTextMatchingLang(rawAlertForLang, rawAlertVi, currentLang)
      ? rawAlertForLang
      : translatedAlerts[alertCacheKey] || rawAlertForLang || rawAlertObj.en || rawAlertVi
    : null;

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStaffChat = () => {
    setActiveTab('safety');
    setTimeout(() => {
      const target = document.getElementById('crip-sos-live-chat');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const inputEl = target.querySelector('input[type="text"], textarea');
        if (inputEl && typeof inputEl.focus === 'function') {
          setTimeout(() => inputEl.focus({ preventScroll: true }), 450);
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 120);
  };

  return (
    <div className="min-h-screen bg-surface pb-24">
      {/* Fixed Sticky Header */}
      <Header onOpenEmergency={() => setEmergencyOpen(true)} />

      {/* Sticky Feature Tabs Navigation */}
      <PassengerTabs activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Main Passenger Active Tab Content */}
      <main className="max-w-xl mx-auto px-4 py-4 space-y-4">
        {/* Global Emergency Alert Banner (always visible across all tabs if enabled) */}
        {alertMsg && (
          <div className="bg-sos text-white p-3.5 rounded-2xl shadow-lg flex items-start space-x-2.5 animate-pulse">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-xs font-bold leading-relaxed">{alertMsg}</p>
          </div>
        )}

        {/* Active Feature Tab Panel */}
        <section role="tabpanel" className="space-y-4">
          {activeTab === 'ship' && (
            <>
              <ShipStatusCard hideAlert />
              <WifiBanner />
              <PortAiChatbot onOpenStaffChat={handleOpenStaffChat} />
            </>
          )}
          {activeTab === 'logistics' && <LogisticsFlow />}
          {activeTab === 'map' && <TerminalMap />}
          {activeTab === 'itinerary' && <ItineraryList />}
          {activeTab === 'phrases' && <PhraseCards />}
          {activeTab === 'currency' && <CurrencyCalc />}
          {activeTab === 'safety' && (
            <SafetySosPanel onOpenEmergency={() => setEmergencyOpen(true)} />
          )}
          {activeTab === 'feedback' && <FeedbackForm />}
        </section>

        {/* Footer Admin Link */}
        <footer className="text-center pt-4 pb-8 space-y-2">
          <p className="text-[11px] text-slate-400 font-medium">
            {t('footerCopyright', currentLang)}
          </p>
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center space-x-1 text-xs font-bold text-slate-500 hover:text-navy bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm transition-all"
            >
              <Settings className="w-3.5 h-3.5 text-teal" />
              <span>{t('adminLink', currentLang)}</span>
            </Link>
          </div>
        </footer>
      </main>

      {/* Floating Bottom Bar: Big "Take me back to Port" & SOS */}
      <BottomBar onOpenEmergency={() => setEmergencyOpen(true)} />

      {/* Full-screen Emergency SOS & Driver Card Modal */}
      <EmergencyModal
        isOpen={emergencyOpen}
        onClose={() => setEmergencyOpen(false)}
      />
    </div>
  );
}
