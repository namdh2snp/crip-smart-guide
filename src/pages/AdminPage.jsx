import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AdminTabs, { ADMIN_TABS } from '../components/admin/AdminTabs';
import AdminPinGate from '../components/admin/AdminPinGate';
import Tab1Ship from '../components/admin/Tab1Ship';
import Tab2Logistics from '../components/admin/Tab2Logistics';
import Tab3MapPoi from '../components/admin/Tab3MapPoi';
import Tab4Itinerary from '../components/admin/Tab4Itinerary';
import Tab5Phrases from '../components/admin/Tab5Phrases';
import Tab6Emergency from '../components/admin/Tab6Emergency';
import Tab7Dictionary from '../components/admin/Tab7Dictionary';
import Tab8DataOps from '../components/admin/Tab8DataOps';
import Tab9Chatbot from '../components/admin/Tab9Chatbot';
import {
  ArrowLeft,
  ShieldCheck,
  Cloud,
  CloudOff,
  AlertTriangle,
  Loader2,
  Lock,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import {
  getEffectivePinHash,
  getEffectivePinLength,
  isAdminSessionValid,
  clearAdminSession,
} from '../utils/adminAuth';

export default function AdminPage() {
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const requestedSession = searchParams.get('session') || '';
  const validTabIds = ADMIN_TABS.map((item) => item.id);

  const [activeTab, setActiveTab] = useState(() =>
    requestedTab && validTabIds.includes(requestedTab) ? requestedTab : 'ship'
  );
  const { config, syncStatus, realtimeStatus, syncError } = useConfig();

  useEffect(() => {
    if (requestedTab && validTabIds.includes(requestedTab)) {
      setActiveTab(requestedTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedTab]);

  const expectedPinHash = getEffectivePinHash(config);
  const pinLength = getEffectivePinLength(config);

  const [isUnlocked, setIsUnlocked] = useState(() => isAdminSessionValid(expectedPinHash));

  // Re-validate session when PIN hash updates (e.g., via Supabase Realtime from another device)
  // or when the 8-hour TTL expires while the tab stays open.
  useEffect(() => {
    const checkSession = () => {
      setIsUnlocked(isAdminSessionValid(expectedPinHash));
    };

    checkSession();
    const interval = setInterval(checkSession, 30 * 1000);
    window.addEventListener('focus', checkSession);
    window.addEventListener('storage', checkSession);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', checkSession);
      window.removeEventListener('storage', checkSession);
    };
  }, [expectedPinHash]);

  const handleLock = useCallback(() => {
    clearAdminSession();
    setIsUnlocked(false);
  }, []);

  if (!isUnlocked) {
    return (
      <AdminPinGate
        expectedPinHash={expectedPinHash}
        pinLength={pinLength}
        onUnlock={() => setIsUnlocked(true)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface pb-16">
      {/* Admin Top Header */}
      <header className="bg-navy text-white px-4 py-3 border-b border-navy-light sticky top-0 z-30 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3 min-w-0">
            <Link
              to="/"
              className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all flex items-center space-x-1 shrink-0"
              title="Quay lại Giao diện Hành khách"
            >
              <ArrowLeft className="w-5 h-5 text-teal" />
              <span className="text-xs font-bold hidden sm:inline">Về App Khách</span>
            </Link>
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="bg-white px-2 py-1 rounded-xl shadow-sm shrink-0 hidden xs:flex sm:flex items-center">
                <img
                  src="/images/crip-logo.png"
                  alt="Cam Ranh International Port (CRIP)"
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black tracking-tight text-white leading-tight truncate flex items-center space-x-1">
                  <ShieldCheck className="w-4 h-4 text-teal shrink-0 sm:hidden" />
                  <span className="truncate">TRUNG TÂM QUẢN TRỊ NỘI DUNG CRIP</span>
                </h1>
                <p className="text-[10px] text-teal-light font-medium truncate">
                  Cảng Quốc tế Cam Ranh • 100% CMS-Driven Realtime Control
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <Link
              to="/"
              target="_blank"
              className="text-xs font-black bg-teal hover:bg-teal-dark text-white px-3 py-1.5 rounded-xl shadow transition-all hidden sm:inline-flex items-center"
            >
              Mở Tab Khách (Live Preview)
            </Link>
            <button
              type="button"
              onClick={handleLock}
              className="text-xs font-black bg-white/10 hover:bg-sos text-white px-3 py-1.5 rounded-xl border border-white/15 hover:border-sos transition-all flex items-center space-x-1.5"
              title="Khóa ngay phiên quản trị (yêu cầu nhập lại mã PIN)"
            >
              <Lock className="w-4 h-4 text-teal-light" />
              <span>Khóa nhanh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Content Container */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Supabase Realtime Status Banner */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border text-xs font-bold ${
            syncStatus === 'synced'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : syncStatus === 'connecting'
              ? 'bg-slate-100 border-slate-200 text-slate-700'
              : syncStatus === 'offline'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {syncStatus === 'synced' && <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />}
            {syncStatus === 'connecting' && <Loader2 className="w-4 h-4 text-slate-500 animate-spin shrink-0" />}
            {syncStatus === 'offline' && <CloudOff className="w-4 h-4 text-amber-600 shrink-0" />}
            {syncStatus === 'error' && <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>
              {syncStatus === 'synced' && 'Supabase Cloud: Đã đồng bộ bảng app_config (id = 1)'}
              {syncStatus === 'connecting' && 'Supabase Cloud: Đang tải cấu hình từ app_config...'}
              {syncStatus === 'offline' && 'Chế độ ngoại tuyến: Đang dùng bộ nhớ đệm cục bộ'}
              {syncStatus === 'error' && `Lỗi đồng bộ Supabase: ${syncError || 'Kiểm tra quyền bảng app_config'}`}
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 border border-current/20">
            Realtime: {realtimeStatus === 'SUBSCRIBED' ? 'LIVE' : realtimeStatus}
          </span>
        </div>

        {/* Navigation Tabs Bar */}
        <AdminTabs activeTab={activeTab} onSelectTab={setActiveTab} />

        {/* Dynamic Tab Panes */}
        <div>
          {activeTab === 'ship' && <Tab1Ship />}
          {activeTab === 'logistics' && <Tab2Logistics />}
          {activeTab === 'mappoi' && <Tab3MapPoi />}
          {activeTab === 'itinerary' && <Tab4Itinerary />}
          {activeTab === 'phrases' && <Tab5Phrases />}
          {activeTab === 'emergency' && <Tab6Emergency />}
          {activeTab === 'dictionary' && <Tab7Dictionary />}
          {activeTab === 'dataops' && <Tab8DataOps initialSessionId={requestedSession} />}
          {activeTab === 'chatbot' && <Tab9Chatbot />}
        </div>
      </main>
    </div>
  );
}
