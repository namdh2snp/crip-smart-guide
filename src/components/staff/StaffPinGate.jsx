import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Radio,
  UserCheck,
  Lock,
  Delete,
  ArrowLeft,
  AlertTriangle,
  Clock,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import {
  STAFF_PIN_LENGTH,
  STAFF_MAX_FAILED_ATTEMPTS,
  verifyStaffPin,
  saveStaffSession,
  getStaffLockoutState,
  recordStaffFailedAttempt,
  clearStaffLockoutState,
} from '../../utils/staffAuth';

function getAccountIcon(iconKey) {
  if (iconKey === 'radio') return Radio;
  if (iconKey === 'user') return UserCheck;
  return ShieldCheck;
}

export default function StaffPinGate({ accounts = [], onUnlock }) {
  const enabledAccounts = accounts.filter((a) => a.enabled !== false);
  const [selectedAccountId, setSelectedAccountId] = useState(
    () => enabledAccounts[0]?.id || ''
  );
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [shaking, setShaking] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const verifyingRef = useRef(false);

  const selectedAccount =
    enabledAccounts.find((a) => a.id === selectedAccountId) || enabledAccounts[0] || null;

  const [lockSeconds, setLockSeconds] = useState(() =>
    selectedAccount ? getStaffLockoutState(selectedAccount.id).remainingSeconds : 0
  );

  useEffect(() => {
    if (selectedAccount) {
      setLockSeconds(getStaffLockoutState(selectedAccount.id).remainingSeconds);
      setPin('');
      setErrorMsg('');
    }
  }, [selectedAccount?.id]);

  const isLocked = lockSeconds > 0;

  useEffect(() => {
    if (lockSeconds <= 0 || !selectedAccount) return undefined;
    const timer = setInterval(() => {
      const state = getStaffLockoutState(selectedAccount.id);
      setLockSeconds(state.remainingSeconds);
      if (state.remainingSeconds <= 0) {
        setErrorMsg('');
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds, selectedAccount]);

  const triggerShake = () => {
    setShaking(false);
    requestAnimationFrame(() => {
      setShaking(true);
      setTimeout(() => setShaking(false), 380);
    });
  };

  const submitPin = useCallback(
    async (candidatePin) => {
      if (!selectedAccount || verifyingRef.current) return;
      const lockState = getStaffLockoutState(selectedAccount.id);
      if (lockState.remainingSeconds > 0) {
        setLockSeconds(lockState.remainingSeconds);
        return;
      }

      verifyingRef.current = true;
      setVerifying(true);
      try {
        const isValid = await verifyStaffPin(selectedAccount, candidatePin);
        if (isValid) {
          clearStaffLockoutState(selectedAccount.id);
          saveStaffSession(selectedAccount);
          setErrorMsg('');
          setPin('');
          onUnlock(selectedAccount);
          return;
        }

        const attemptResult = recordStaffFailedAttempt(selectedAccount.id);
        triggerShake();

        if (attemptResult.locked) {
          setLockSeconds(attemptResult.remainingSeconds);
          setErrorMsg(
            `Nhập sai ${STAFF_MAX_FAILED_ATTEMPTS} lần liên tiếp. Tài khoản tạm khóa trong ${attemptResult.remainingSeconds} giây.`
          );
        } else {
          setErrorMsg(
            `Mã PIN 6 số cho "${selectedAccount.name}" không chính xác. Còn ${attemptResult.attemptsLeft}/${STAFF_MAX_FAILED_ATTEMPTS} lần thử.`
          );
        }

        setTimeout(() => setPin(''), 220);
      } finally {
        verifyingRef.current = false;
        setVerifying(false);
      }
    },
    [selectedAccount, onUnlock]
  );

  const handleDigit = useCallback(
    (digit) => {
      if (isLocked || !selectedAccount || verifyingRef.current) return;
      setPin((prev) => {
        if (prev.length >= STAFF_PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === STAFF_PIN_LENGTH) {
          setTimeout(() => submitPin(next), 60);
        }
        return next;
      });
    },
    [isLocked, selectedAccount, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (isLocked || verifyingRef.current) return;
    setPin((prev) => prev.slice(0, -1));
  }, [isLocked]);

  const handleClear = useCallback(() => {
    if (isLocked || verifyingRef.current) return;
    setPin('');
    setErrorMsg('');
  }, [isLocked]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isLocked || !selectedAccount) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' && pin.length === STAFF_PIN_LENGTH) {
        e.preventDefault();
        submitPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleClear, submitPin, pin, isLocked, selectedAccount]);

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy via-navy-dark to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface rounded-3xl shadow-2xl border border-white/10 overflow-hidden">
        {/* Top Brand Header */}
        <div className="bg-navy px-6 py-5 text-center border-b border-navy-light">
          <div className="inline-flex items-center justify-center bg-white px-3.5 py-2 rounded-2xl shadow-md mb-3">
            <img
              src="/images/crip-logo.png"
              alt="Cam Ranh International Port (CRIP)"
              className="h-9 w-auto object-contain"
            />
          </div>
          <h1 className="text-base font-black text-white tracking-tight flex items-center justify-center space-x-1.5">
            <UserCheck className="w-4 h-4 text-teal-light shrink-0" />
            <span>CỔNG TRỰC BAN HỖ TRỢ HÀNH KHÁCH</span>
          </h1>
          <p className="text-xs text-teal-light/90 font-medium mt-1">
            Chỉ dành cho Ca trực tiếp nhận &amp; trả lời yêu cầu SOS (không sửa cấu hình web)
          </p>
        </div>

        <div className="p-5 space-y-4">
          {enabledAccounts.length === 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center space-y-2">
              <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" />
              <p className="text-xs font-bold text-amber-900">
                Hiện chưa có tài khoản ca trực nào đang hoạt động. Vui lòng liên hệ Quản trị viên Cảng (`/admin`).
              </p>
            </div>
          ) : (
            <>
              {/* Step 1: Select Duty Staff Account */}
              <div className="space-y-2">
                <p className="text-xs font-black text-navy uppercase tracking-wider">
                  1. Chọn loại tài khoản ca trực:
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {enabledAccounts.map((acc) => {
                    const active = selectedAccount?.id === acc.id;
                    const Icon = getAccountIcon(acc.icon);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={`w-full text-left p-3 rounded-2xl border-2 flex items-center justify-between gap-3 transition-all ${
                          active
                            ? 'bg-teal/10 border-teal shadow-sm'
                            : 'bg-white border-slate-200 hover:border-teal/50'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? 'bg-teal text-white shadow' : 'bg-navy/10 text-navy'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-black text-navy truncate">{acc.name}</p>
                            <p className="text-[11px] text-slate-500 font-medium truncate">
                              {acc.role}
                            </p>
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-teal' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: 6-digit PIN Entry */}
              <div className="pt-2 border-t border-slate-200 space-y-3">
                <div className="text-center space-y-0.5">
                  <p className="text-xs font-black text-navy flex items-center justify-center space-x-1.5">
                    <Lock className="w-3.5 h-3.5 text-teal" />
                    <span>
                      2. Nhập mã PIN 6 số cho{' '}
                      <strong className="text-teal-dark">{selectedAccount?.name}</strong>
                    </span>
                  </p>
                </div>

                {/* 6 PIN Dots */}
                <div
                  className={`flex items-center justify-center gap-3 py-1 ${
                    shaking ? 'animate-shake' : ''
                  }`}
                  aria-label={`Đã nhập ${pin.length} trên 6 chữ số`}
                >
                  {Array.from({ length: STAFF_PIN_LENGTH }).map((_, idx) => {
                    const filled = idx < pin.length;
                    return (
                      <div
                        key={idx}
                        className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                          isLocked
                            ? 'border-rose-300 bg-rose-100'
                            : filled
                            ? 'border-teal bg-teal scale-110 shadow-sm shadow-teal/40'
                            : 'border-slate-300 bg-white'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* Error / Lockout / Hint */}
                {isLocked ? (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2.5 flex items-start space-x-2 text-xs text-sos font-bold">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
                    <span>
                      Tạm khóa do nhập sai {STAFF_MAX_FAILED_ATTEMPTS} lần. Thử lại sau{' '}
                      <strong className="font-mono">{lockSeconds}s</strong>.
                    </span>
                  </div>
                ) : errorMsg ? (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl px-3.5 py-2 flex items-center space-x-2 text-xs text-sos font-bold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-slate-400 font-medium">
                    Phiên trực ban duy trì 8 giờ • Tự khóa ngay nếu Quản trị viên đổi PIN
                  </p>
                )}

                {/* Numeric Keypad */}
                <div className="grid grid-cols-3 gap-2">
                  {keypadDigits.map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      disabled={isLocked || verifying}
                      onClick={() => handleDigit(digit)}
                      className="h-12 rounded-2xl bg-white hover:bg-slate-100 active:scale-95 active:bg-teal/10 border border-slate-200 text-lg font-black text-navy shadow-sm transition-all disabled:opacity-40"
                    >
                      {digit}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={isLocked || verifying || pin.length === 0}
                    onClick={handleClear}
                    className="h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-xs font-bold text-slate-600 flex items-center justify-center space-x-1 transition-all disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </button>

                  <button
                    type="button"
                    disabled={isLocked || verifying}
                    onClick={() => handleDigit('0')}
                    className="h-12 rounded-2xl bg-white hover:bg-slate-100 active:scale-95 active:bg-teal/10 border border-slate-200 text-lg font-black text-navy shadow-sm transition-all disabled:opacity-40"
                  >
                    0
                  </button>

                  <button
                    type="button"
                    disabled={isLocked || verifying || pin.length === 0}
                    onClick={handleBackspace}
                    aria-label="Xóa một chữ số"
                    className="h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 text-navy flex items-center justify-center transition-all disabled:opacity-40"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Back to Passenger App */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
            <Link
              to="/"
              className="inline-flex items-center space-x-1 text-slate-500 hover:text-navy font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal" />
              <span>Về App Hành khách</span>
            </Link>
            <Link
              to="/admin"
              className="text-slate-400 hover:text-navy font-bold"
            >
              Cổng Quản trị (/admin)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
