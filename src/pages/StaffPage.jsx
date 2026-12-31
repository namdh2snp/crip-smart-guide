import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useConfig } from '../context/ConfigContext';
import { updateSafetyReportStatus } from '../utils/storage';
import {
  getStaffAccounts,
  getValidatedStaffAccount,
  clearStaffSession,
} from '../utils/staffAuth';
import StaffPinGate from '../components/staff/StaffPinGate';
import AdminSosChatInbox from '../components/admin/AdminSosChatInbox';
import {
  ShieldCheck,
  Radio,
  UserCheck,
  LogOut,
  MessageCircle,
  ShieldAlert,
  Cloud,
  CloudOff,
  AlertTriangle,
  Loader2,
  MapPin,
  ExternalLink,
  X,
  ArrowLeft,
} from 'lucide-react';

const CATEGORY_LABELS = {
  hazard: 'Nguy cơ mất an toàn',
  security: 'An ninh / Taxi dù',
  medical: 'Hỗ trợ Y tế',
  lost: 'Thất lạc đồ / người',
  other: 'Sự cố khác',
};

const STATUS_META = {
  new: { label: 'Mới tiếp nhận', cls: 'bg-rose-100 text-sos border-rose-200' },
  processing: { label: 'Đang xử lý', cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  resolved: { label: 'Đã xử lý', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

export default function StaffPage() {
  const [searchParams] = useSearchParams();
  const requestedSession = searchParams.get('session') || '';

  const { config, syncStatus, realtimeStatus, syncError } = useConfig();
  const staffAccounts = getStaffAccounts(config);

  const [activeStaff, setActiveStaff] = useState(() => getValidatedStaffAccount(config));
  const [activeSection, setActiveSection] = useState('chat'); // 'chat' | 'reports'
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Re-validate session in real time (if Admin disables account or changes PIN -> immediate logout)
  useEffect(() => {
    const revalidate = () => {
      setActiveStaff(getValidatedStaffAccount(config));
    };

    revalidate();
    const interval = setInterval(revalidate, 30 * 1000);
    window.addEventListener('focus', revalidate);
    window.addEventListener('storage', revalidate);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', revalidate);
      window.removeEventListener('storage', revalidate);
    };
  }, [config]);

  const handleLogout = useCallback(() => {
    clearStaffSession();
    setActiveStaff(null);
  }, []);

  if (!activeStaff) {
    return (
      <StaffPinGate
        accounts={staffAccounts}
        onUnlock={(acc) => setActiveStaff(acc)}
      />
    );
  }

  const safetyReports = config.safetyReports || [];
  const newReportsCount = safetyReports.filter((r) => r.status === 'new').length;
  const canSeeReports = activeStaff.canHandleSafetyReports !== false;
  const RoleIcon =
    activeStaff.icon === 'radio'
      ? Radio
      : activeStaff.icon === 'user'
      ? UserCheck
      : ShieldCheck;

  return (
    <div className="min-h-screen bg-surface pb-16">
      {/* Staff Duty Header */}
      <header className="bg-navy text-white px-4 py-3 border-b border-navy-light sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 min-w-0">
            <Link
              to="/"
              className="p-1.5 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-all shrink-0"
              title="Về Giao diện Hành khách"
            >
              <ArrowLeft className="w-4 h-4 text-teal-light" />
            </Link>
            <div className="bg-white px-2 py-1 rounded-xl shadow-sm shrink-0 hidden sm:flex items-center">
              <img
                src="/images/crip-logo.png"
                alt="Cam Ranh International Port (CRIP)"
                className="h-6 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-black tracking-tight text-white truncate flex items-center space-x-1.5">
                <RoleIcon className="w-4 h-4 text-teal-light shrink-0" />
                <span className="truncate">TRỰC BAN: {activeStaff.name.toUpperCase()}</span>
              </h1>
              <p className="text-[10px] text-teal-light font-medium truncate">
                {activeStaff.role} • Chế độ tiếp nhận &amp; trả lời hành khách
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-black bg-white/10 hover:bg-sos text-white px-3 py-1.5 rounded-xl border border-white/15 hover:border-sos transition-all flex items-center space-x-1.5 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 text-teal-light" />
            <span>Đổi ca / Đăng xuất</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-5">
        {/* Sync & Role Scope Status Banner */}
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
              Đang đăng nhập: <strong>{activeStaff.name}</strong> • Hộp thư chung ca trực: Tất cả Staff đều xem &amp; cùng trả lời yêu cầu khách hàng
              {syncError ? ` (${syncError})` : ''}
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 border border-current/20">
            Realtime: {realtimeStatus === 'SUBSCRIBED' ? 'LIVE' : realtimeStatus}
          </span>
        </div>

        {/* 2 Scoped Staff Tabs (NO website config tabs ever loaded here) */}
        {canSeeReports && (
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => setActiveSection('chat')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center space-x-2 transition-all ${
                activeSection === 'chat'
                  ? 'bg-navy text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <MessageCircle className={`w-4 h-4 ${activeSection === 'chat' ? 'text-teal' : 'text-slate-400'}`} />
              <span>Chat Trực Tiếp SOS</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('reports')}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center space-x-2 transition-all ${
                activeSection === 'reports'
                  ? 'bg-navy text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <ShieldAlert className={`w-4 h-4 ${activeSection === 'reports' ? 'text-teal' : 'text-slate-400'}`} />
              <span>Báo cáo An toàn (Ảnh + GPS)</span>
              {newReportsCount > 0 && (
                <span className="bg-sos text-white text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none animate-pulse">
                  {newReportsCount}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Section 1: Role-Scoped SOS Live Chat Inbox */}
        {activeSection === 'chat' && (
          <AdminSosChatInbox
            initialSessionId={requestedSession}
            lockedStaffName={activeStaff.name}
            allowDelete={false}
          />
        )}

        {/* Section 2: Scoped Safety Reports (View + Update Status ONLY, NO Delete) */}
        {canSeeReports && activeSection === 'reports' && (
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
                <ShieldAlert className="w-4 h-4 text-sos" />
                <span>BÁO CÁO AN TOÀN HIỆN TRƯỜNG — ẢNH + GPS ({safetyReports.length})</span>
              </h2>
              <span className="text-[11px] font-bold text-slate-500">
                Chế độ trực ban: Xem &amp; cập nhật trạng thái xử lý
              </span>
            </div>

            {safetyReports.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-6 text-center">
                Chưa có báo cáo an toàn nào từ hành khách.
              </p>
            ) : (
              <div className="space-y-3">
                {safetyReports.map((report) => {
                  const statusInfo = STATUS_META[report.status] || STATUS_META.new;
                  return (
                    <div
                      key={report.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        report.severity === 'urgent'
                          ? 'bg-rose-50/60 border-rose-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <span className="text-xs font-black text-navy">
                            {CATEGORY_LABELS[report.category] || report.category}
                          </span>
                          {report.severity === 'urgent' && (
                            <span className="text-[10px] font-black uppercase bg-sos text-white px-2 py-0.5 rounded-full">
                              KHẨN CẤP
                            </span>
                          )}
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-medium">
                          {new Date(report.timestamp).toLocaleString('vi-VN')}
                        </span>
                      </div>

                      {report.description && (
                        <p className="text-xs text-slate-800 font-medium leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                          {report.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                        {report.shipName && (
                          <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-bold text-navy">
                            🚢 {report.shipName}
                          </span>
                        )}
                        {report.locationNote && (
                          <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-semibold">
                            📍 {report.locationNote}
                          </span>
                        )}
                        {report.reporterContact && (
                          <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg font-semibold">
                            👤 {report.reporterContact}
                          </span>
                        )}
                        {report.gps && (
                          <a
                            href={`https://www.google.com/maps?q=${report.gps.lat},${report.gps.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-teal/10 hover:bg-teal/20 text-teal-dark border border-teal/30 px-2.5 py-1 rounded-lg font-bold inline-flex items-center space-x-1"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>
                              GPS: {report.gps.lat}, {report.gps.lng}
                            </span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      {report.photoDataUrl && (
                        <div>
                          <img
                            src={report.photoDataUrl}
                            alt="Ảnh hiện trường"
                            onClick={() => setPreviewPhoto(report.photoDataUrl)}
                            className="max-h-48 rounded-xl border border-slate-200 cursor-zoom-in hover:opacity-95 transition-opacity object-cover"
                          />
                        </div>
                      )}

                      {/* Status Update Only (NO delete button for staff) */}
                      <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                        {['new', 'processing', 'resolved'].map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateSafetyReportStatus(report.id, st)}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                              report.status === st
                                ? 'bg-navy text-white border-navy'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {STATUS_META[st].label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Fullscreen Photo Preview */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setPreviewPhoto(null)}
            className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={previewPhoto}
            alt="Phóng to ảnh hiện trường"
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
