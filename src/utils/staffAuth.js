/**
 * CRIP Smart Guide - Duty Staff Authentication & Role-Scoped Session Utilities (/staff)
 *
 * - Per-account salted SHA-256 hashing (never stores plaintext PINs)
 * - Strictly 6-digit PINs per duty account (e.g., "An ninh Cảng", "Trực điều hành")
 * - 8-hour persistent session in LocalStorage bound to accountId + pinHash
 *   (automatically revoked across all devices via Supabase Realtime if Admin changes PIN or locks account)
 * - 5-attempt 30-second lockout per account
 */

import { sha256Hex } from './adminAuth';

const STAFF_PIN_SALT = 'CRIP_STAFF_PIN_V1::';
const STAFF_SESSION_KEY = 'CRIP_STAFF_SESSION_V1';
const STAFF_LOCKOUT_KEY = 'CRIP_STAFF_LOCKOUT_V1';

export const STAFF_PIN_LENGTH = 6;
export const STAFF_SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours
export const STAFF_MAX_FAILED_ATTEMPTS = 5;
export const STAFF_LOCKOUT_DURATION_MS = 30 * 1000; // 30 seconds

/**
 * Default seeded duty staff accounts (6-digit PINs stored strictly as salted SHA-256 hashes)
 * - An ninh Cảng   (staff-security): initial PIN 202601
 * - Trực điều hành (staff-ops):      initial PIN 202602
 */
export const DEFAULT_STAFF_ACCOUNTS = [
  {
    id: 'staff-security',
    name: 'An ninh Cảng',
    role: 'An ninh & Trực ban Cổng Cảng 24/7',
    icon: 'shield',
    pinHash: '356c9f64946fa2bd9d5758bee8b01d2ea9951e34ad3d036ae176c68018d6c29c',
    enabled: true,
    canHandleSafetyReports: true,
    updatedAt: null,
  },
  {
    id: 'staff-ops',
    name: 'Trực điều hành',
    role: 'Điều hành Khai thác & Phối hợp Chuyến tàu',
    icon: 'radio',
    pinHash: 'b0170e7d5e55391d6a668a478a8e6aae4ee4b5a0a613fa148f01f95335b3db1b',
    enabled: true,
    canHandleSafetyReports: true,
    updatedAt: null,
  },
];

export function isValidStaffPin(pin) {
  return /^\d{6}$/.test(String(pin || '').trim());
}

export async function hashStaffPin(accountId, pin) {
  const cleanId = String(accountId || '').trim();
  const cleanPin = String(pin || '').trim();
  return sha256Hex(`${STAFF_PIN_SALT}${cleanId}::${cleanPin}`);
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStaffPin(account, inputPin) {
  if (!account || !account.id || !account.pinHash) return false;
  const candidate = await hashStaffPin(account.id, inputPin);
  return timingSafeEqual(candidate, account.pinHash);
}

/**
 * Return normalized staff accounts list from config (backward-compatible with legacy Supabase rows)
 */
export function getStaffAccounts(config) {
  const raw = Array.isArray(config?.staffAccounts) && config.staffAccounts.length > 0
    ? config.staffAccounts
    : DEFAULT_STAFF_ACCOUNTS;

  return raw
    .filter((acc) => acc && acc.id && acc.name)
    .map((acc) => ({
      id: acc.id,
      name: acc.name,
      role: acc.role || 'Nhân viên Trực ban Cảng CRIP',
      icon: acc.icon || 'shield',
      pinHash: acc.pinHash || '',
      enabled: acc.enabled !== false,
      canHandleSafetyReports: acc.canHandleSafetyReports !== false,
      updatedAt: acc.updatedAt || null,
    }));
}

/**
 * 8-hour Staff Session Persistence (LocalStorage)
 */
export function getStaffSession() {
  try {
    const raw = localStorage.getItem(STAFF_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStaffSession(account) {
  if (!account?.id || !account?.pinHash) return;
  const now = Date.now();
  const session = {
    accountId: account.id,
    pinHash: account.pinHash,
    unlockedAt: now,
    expiresAt: now + STAFF_SESSION_DURATION_MS,
  };
  try {
    localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function clearStaffSession() {
  try {
    localStorage.removeItem(STAFF_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Validate active staff session against the latest live config.
 * Automatically revokes session if account is disabled, deleted, or its PIN was changed by Admin.
 * Returns the live Staff Account object if valid, or null otherwise.
 */
export function getValidatedStaffAccount(config) {
  const session = getStaffSession();
  if (!session || !session.accountId || !session.pinHash) return null;
  if (typeof session.expiresAt !== 'number' || Date.now() >= session.expiresAt) {
    clearStaffSession();
    return null;
  }

  const accounts = getStaffAccounts(config);
  const liveAcc = accounts.find((a) => a.id === session.accountId);
  if (!liveAcc || !liveAcc.enabled || !timingSafeEqual(session.pinHash, liveAcc.pinHash)) {
    clearStaffSession();
    return null;
  }

  return liveAcc;
}

/**
 * Failed-attempt lockout helpers (5 wrong tries -> 30s cooldown)
 */
function readLockoutMap() {
  try {
    const raw = localStorage.getItem(STAFF_LOCKOUT_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLockoutMap(map) {
  try {
    localStorage.setItem(STAFF_LOCKOUT_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function getStaffLockoutState(accountId = 'default') {
  const map = readLockoutMap();
  const entry = map[accountId] || { attempts: 0, lockedUntil: 0 };
  const now = Date.now();
  if (entry.lockedUntil && now < entry.lockedUntil) {
    return {
      attempts: entry.attempts || STAFF_MAX_FAILED_ATTEMPTS,
      locked: true,
      remainingSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
    };
  }
  return {
    attempts: entry.lockedUntil && now >= entry.lockedUntil ? 0 : entry.attempts || 0,
    locked: false,
    remainingSeconds: 0,
  };
}

export function recordStaffFailedAttempt(accountId = 'default') {
  const map = readLockoutMap();
  const current = getStaffLockoutState(accountId);
  const nextAttempts = current.attempts + 1;

  if (nextAttempts >= STAFF_MAX_FAILED_ATTEMPTS) {
    const lockedUntil = Date.now() + STAFF_LOCKOUT_DURATION_MS;
    map[accountId] = { attempts: 0, lockedUntil };
    writeLockoutMap(map);
    return {
      locked: true,
      attemptsLeft: 0,
      remainingSeconds: Math.ceil(STAFF_LOCKOUT_DURATION_MS / 1000),
    };
  }

  map[accountId] = { attempts: nextAttempts, lockedUntil: 0 };
  writeLockoutMap(map);
  return {
    locked: false,
    attemptsLeft: STAFF_MAX_FAILED_ATTEMPTS - nextAttempts,
    remainingSeconds: 0,
  };
}

export function clearStaffLockoutState(accountId = 'default') {
  const map = readLockoutMap();
  if (map[accountId]) {
    delete map[accountId];
    writeLockoutMap(map);
  }
}
