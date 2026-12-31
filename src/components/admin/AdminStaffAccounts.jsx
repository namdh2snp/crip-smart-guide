import React, { useState } from 'react';
import { useConfig } from '../../context/ConfigContext';
import {
  getStaffAccounts,
  hashStaffPin,
  isValidStaffPin,
} from '../../utils/staffAuth';
import {
  Users,
  Plus,
  KeyRound,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Radio,
  UserCheck,
  Lock,
  Unlock,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';

const ICON_OPTIONS = [
  { value: 'shield', label: '🛡️ An ninh / Bảo vệ' },
  { value: 'radio', label: '📻 Điều hành / Khai thác' },
  { value: 'user', label: '👤 Nhân viên hỗ trợ' },
];

export default function AdminStaffAccounts() {
  const { config, updateConfig } = useConfig();
  const accounts = getStaffAccounts(config);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  // Per-account PIN reset drafts: { [id]: { pin: '', show: false } }
  const [pinDrafts, setPinDrafts] = useState({});

  // New account creation form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newIcon, setNewIcon] = useState('user');
  const [newPin, setNewPin] = useState('');
  const [newCanReports, setNewCanReports] = useState(true);

  const staffPortalUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/staff` : '/staff';

  const notify = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const persistAccounts = async (nextAccounts, successMsg) => {
    setSaving(true);
    try {
      const res = await updateConfig({
        ...config,
        staffAccounts: nextAccounts,
      });
      notify(
        'success',
        res?.ok
          ? successMsg
          : `${successMsg} (đã lưu cục bộ, chưa đồng bộ được Supabase Cloud)`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyStaffUrl = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(staffPortalUrl).catch(() => {});
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  const handleToggleEnabled = async (acc) => {
    const next = accounts.map((a) =>
      a.id === acc.id
        ? { ...a, enabled: !a.enabled, updatedAt: new Date().toISOString() }
        : a
    );
    await persistAccounts(
      next,
      acc.enabled
        ? `Đã khóa tài khoản "${acc.name}" — thiết bị đang đăng nhập sẽ tự thoát ngay.`
        : `Đã mở lại tài khoản "${acc.name}".`
    );
  };

  const handleToggleReports = async (acc) => {
    const next = accounts.map((a) =>
      a.id === acc.id
        ? {
            ...a,
            canHandleSafetyReports: !a.canHandleSafetyReports,
            updatedAt: new Date().toISOString(),
          }
        : a
    );
    await persistAccounts(next, `Đã cập nhật quyền Báo cáo An toàn cho "${acc.name}".`);
  };

  const handleResetPin = async (acc) => {
    const draft = (pinDrafts[acc.id]?.pin || '').trim();
    if (!isValidStaffPin(draft)) {
      notify('error', `Mã PIN cho "${acc.name}" phải gồm đúng 6 chữ số (0–9).`);
      return;
    }
    const nextHash = await hashStaffPin(acc.id, draft);
    const next = accounts.map((a) =>
      a.id === acc.id
        ? { ...a, pinHash: nextHash, updatedAt: new Date().toISOString() }
        : a
    );
    setPinDrafts((prev) => ({ ...prev, [acc.id]: { pin: '', show: false } }));
    await persistAccounts(
      next,
      `Đã đổi mã PIN 6 số cho "${acc.name}"! Các thiết bị cũ sẽ tự yêu cầu nhập PIN mới.`
    );
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      notify('error', 'Vui lòng nhập tên tài khoản ca trực.');
      return;
    }
    if (!isValidStaffPin(newPin)) {
      notify('error', 'Mã PIN tài khoản ca trực phải gồm đúng 6 chữ số (0–9).');
      return;
    }
    const newId = `staff-${Date.now().toString(36)}`;
    const pinHash = await hashStaffPin(newId, newPin);
    const created = {
      id: newId,
      name: newName.trim(),
      role: newRole.trim() || 'Nhân viên Trực ban Hỗ trợ Hành khách',
      icon: newIcon,
      pinHash,
      enabled: true,
      canHandleSafetyReports: newCanReports,
      updatedAt: new Date().toISOString(),
    };
    await persistAccounts(
      [...accounts, created],
      `Đã tạo tài khoản ca trực "${created.name}" thành công!`
    );
    setNewName('');
    setNewRole('');
    setNewPin('');
    setNewIcon('user');
    setNewCanReports(true);
    setShowAddForm(false);
  };

  const handleDeleteAccount = async (acc) => {
    if (accounts.length <= 1) {
      notify('error', 'Cần giữ lại ít nhất 1 tài khoản ca trực (bạn có thể bấm Khóa thay vì xóa).');
      return;
    }
    if (!window.confirm(`Xóa tài khoản ca trực "${acc.name}"?`)) return;
    const next = accounts.filter((a) => a.id !== acc.id);
    await persistAccounts(next, `Đã xóa tài khoản "${acc.name}".`);
  };

  return (
    <div className="bg-white p-5 rounded-3xl border-2 border-indigo-200/80 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black text-sm text-navy uppercase tracking-wider flex items-center space-x-1.5">
            <Users className="w-4 h-4 text-teal" />
            <span>8.2B QUẢN LÝ TÀI KHOẢN CA TRỰC — CỔNG RIÊNG /staff ({accounts.length})</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Các tài khoản này chỉ đăng nhập tại link riêng <strong>/staff</strong> để nhận &amp; trả lời yêu cầu SOS — <strong>không có quyền chỉnh sửa cấu hình website</strong>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="bg-teal hover:bg-teal-dark text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center space-x-1.5 shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm Tài khoản Ca trực</span>
        </button>
      </div>

      {/* Staff Portal Direct Link Share Box */}
      <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-black text-indigo-900 uppercase">
            Đường dẫn đăng nhập riêng gửi cho nhân viên ca trực:
          </p>
          <p className="text-xs font-mono font-bold text-navy truncate">{staffPortalUrl}</p>
        </div>
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyStaffUrl}
            className="bg-white hover:bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Đã sao chép!' : 'Sao chép link /staff'}</span>
          </button>
          <a
            href="/staff"
            target="_blank"
            rel="noreferrer"
            className="bg-navy hover:bg-navy-light text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center space-x-1"
          >
            <span>Mở thử</span>
            <ExternalLink className="w-3.5 h-3.5 text-teal-light" />
          </a>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center space-x-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-sos'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Add New Staff Account Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateAccount}
          className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <p className="text-xs font-black text-navy uppercase">Tạo tài khoản ca trực mới</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Tên tài khoản hiển thị *
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="VD: Y tế Cảng / Ca trực Cổng 2"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Mô tả bộ phận / vai trò
              </label>
              <input
                type="text"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="VD: Bộ phận Y tế & Sơ cấp cứu 24/7"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-navy"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Mã PIN đăng nhập (đúng 6 chữ số) *
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="VD: 202603"
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-black text-navy"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Biểu tượng nhóm
              </label>
              <select
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-navy"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={newCanReports}
              onChange={(e) => setNewCanReports(e.target.checked)}
              className="rounded text-teal"
            />
            <span>Cho phép xem &amp; cập nhật trạng thái Báo cáo An toàn (Ảnh + GPS)</span>
          </label>

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-black text-white bg-navy hover:bg-navy-light shadow disabled:opacity-50"
            >
              Tạo tài khoản
            </button>
          </div>
        </form>
      )}

      {/* Accounts List */}
      <div className="space-y-3">
        {accounts.map((acc) => {
          const Icon =
            acc.icon === 'radio'
              ? Radio
              : acc.icon === 'user'
              ? UserCheck
              : ShieldCheck;
          const draft = pinDrafts[acc.id] || { pin: '', show: false };

          return (
            <div
              key={acc.id}
              className={`p-4 rounded-2xl border space-y-3 ${
                acc.enabled
                  ? 'bg-slate-50 border-slate-200'
                  : 'bg-rose-50/40 border-rose-200 opacity-80'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      acc.enabled ? 'bg-navy text-teal-light' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <p className="text-sm font-black text-navy">{acc.name}</p>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          acc.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-sos'
                        }`}
                      >
                        {acc.enabled ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">{acc.role}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleToggleEnabled(acc)}
                    className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border flex items-center space-x-1 transition-all ${
                      acc.enabled
                        ? 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                    }`}
                  >
                    {acc.enabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    <span>{acc.enabled ? 'Khóa tài khoản' : 'Mở khóa'}</span>
                  </button>

                  {accounts.length > 1 && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteAccount(acc)}
                      className="p-1.5 rounded-xl text-rose-500 hover:bg-rose-100"
                      title="Xóa tài khoản"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Permissions + 6-digit PIN Change Row */}
              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acc.canHandleSafetyReports !== false}
                    onChange={() => handleToggleReports(acc)}
                    className="rounded text-teal"
                  />
                  <span>Xử lý Báo cáo An toàn (Ảnh + GPS)</span>
                </label>

                <div className="flex items-center space-x-1.5">
                  <div className="relative">
                    <input
                      type={draft.show ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      value={draft.pin}
                      onChange={(e) =>
                        setPinDrafts((prev) => ({
                          ...prev,
                          [acc.id]: {
                            ...draft,
                            pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                          },
                        }))
                      }
                      placeholder="PIN 6 số mới"
                      className="w-32 bg-white border border-slate-300 rounded-xl pl-2.5 pr-7 py-1.5 text-xs font-mono font-black text-navy"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPinDrafts((prev) => ({
                          ...prev,
                          [acc.id]: { ...draft, show: !draft.show },
                        }))
                      }
                      className="absolute right-2 top-2 text-slate-400 hover:text-navy"
                    >
                      {draft.show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={saving || draft.pin.length !== 6}
                    onClick={() => handleResetPin(acc)}
                    className="bg-navy hover:bg-navy-light disabled:opacity-40 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl flex items-center space-x-1 shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-teal-light" />
                    <span>Đổi PIN</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
