import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { fetchAllSosSessions, subscribeAdminSosChat } from '../../utils/sosChat';
import {
  Anchor,
  Bus,
  MapPin,
  Compass,
  MessageSquareQuote,
  ShieldAlert,
  BookA,
  Database,
  Bot
} from 'lucide-react';

export const ADMIN_TABS = [
  { id: 'ship', label: '1. Chuyến tàu & Wi-Fi', icon: Anchor },
  { id: 'logistics', label: '2. Phân luồng & Taxi', icon: Bus },
  { id: 'mappoi', label: '3. Sơ đồ & Điểm POI', icon: MapPin },
  { id: 'itinerary', label: '4. Lịch trình 4h/6h/8h', icon: Compass },
  { id: 'phrases', label: '5. Thẻ nói & Tỷ giá', icon: MessageSquareQuote },
  { id: 'emergency', label: '6. Danh bạ SOS', icon: ShieldAlert },
  { id: 'dictionary', label: '7. Từ điển đa ngữ', icon: BookA },
  { id: 'dataops', label: '8. Chat SOS, Báo cáo & Dữ liệu', icon: Database },
  { id: 'chatbot', label: '9. Chatbot AI', icon: Bot },
];

export default function AdminTabs({ activeTab, onSelectTab }) {
  const { config } = useConfig();
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const unreadSafetyCount = (config.safetyReports || []).filter((r) => r.status === 'new').length;

  useEffect(() => {
    let mounted = true;
    const refreshUnread = async () => {
      const sessions = await fetchAllSosSessions(config);
      if (!mounted) return;
      const sum = sessions.reduce((acc, s) => acc + (Number(s.unread_admin) || 0), 0);
      setUnreadChatCount(sum);
    };
    refreshUnread();
    const unsub = subscribeAdminSosChat(refreshUnread);
    return () => {
      mounted = false;
      unsub();
    };
  }, [config]);

  const totalAlerts = unreadSafetyCount + unreadChatCount;

  return (
    <div className="flex space-x-2 overflow-x-auto pb-2 border-b border-slate-200 no-scrollbar">
      {ADMIN_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`px-3.5 py-2.5 rounded-2xl text-xs font-black shrink-0 flex items-center space-x-2 transition-all ${
              active
                ? 'bg-navy text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Icon className={`w-4 h-4 ${active ? 'text-teal' : 'text-slate-400'}`} />
            <span>{tab.label}</span>
            {tab.id === 'dataops' && totalAlerts > 0 && (
              <span className="bg-sos text-white text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none animate-pulse">
                {totalAlerts}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
