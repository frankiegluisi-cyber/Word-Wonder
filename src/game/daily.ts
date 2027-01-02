import { LEVELS } from './levels';
import type { DailyChallengeInfo } from './types';

export type { DailyChallengeInfo } from './types';

export const DAILY_BONUS_COINS = 40;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getHourlySlotKey(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  return `${getLocalDateKey(date)}-${h}`;
}

export function formatHourlySlotLabel(date: Date = new Date()): string {
  const hours = date.getHours();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:00 ${period}`;
}

export function getNextHourResetMs(date: Date = new Date()): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours() + 1,
    0,
    0,
    0
  ).getTime();
}

export function getMsUntilNextHour(date: Date = new Date()): number {
  const raw = getNextHourResetMs(date) - date.getTime();
  if (raw <= 0) return 3600000;
  if (raw > 3600000) return ((raw - 1) % 3600000) + 1;
  return raw;
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * Deterministic rotating challenge derived from the local hourly slot (YYYY-MM-DD-HH).
 */
export function getDailyChallenge(date: Date = new Date()): DailyChallengeInfo {
  const dateKey = getHourlySlotKey(date);
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;

  const positive = h >>> 0;
  const levelId = (positive % LEVELS.length) + 1;
  const seed = (positive % 899999) + 100000;

  return {
    dateKey,
    levelId,
    seed,
    bonusCoins: DAILY_BONUS_COINS,
    shareCode: formatShareCode(levelId, seed),
    nextResetMs: getNextHourResetMs(date),
    slotLabel: formatHourlySlotLabel(date),
  };
}

export const getHourlyChallenge = getDailyChallenge;

export function formatShareCode(levelId: number, seed: number): string {
  return `WW-S${String(levelId).padStart(2, '0')}-${seed}`;
}

export function parseShareCode(
  input: string,
  fallbackLevelId: number
): { levelId: number; seed: number } | null {
  const cleaned = input.trim().toUpperCase();
  if (!cleaned) return null;

  const fullMatch = cleaned.match(/^WW-S(\d{1,2})-(\d{1,9})$/);
  if (fullMatch) {
    const levelId = Number.parseInt(fullMatch[1], 10);
    const seed = Number.parseInt(fullMatch[2], 10);
    if (levelId >= 1 && levelId <= LEVELS.length && seed > 0) {
      return { levelId, seed };
    }
    return null;
  }

  const numeric = cleaned.replace(/^#/, '');
  if (/^\d{1,9}$/.test(numeric)) {
    const seed = Number.parseInt(numeric, 10);
    if (seed > 0) {
      return { levelId: fallbackLevelId, seed };
    }
  }
  return null;
}

/**
 * Pure combo speed streak rule: finding two words within 8 seconds increases streak multiplier (up to x4).
 */
export const COMBO_WINDOW_MS = 8000;

export function computeNextCombo(
  lastFoundAtMs: number | null,
  nowMs: number,
  currentCombo: number
): { nextCombo: number; comboBonusCoins: number } {
  if (lastFoundAtMs !== null && nowMs - lastFoundAtMs <= COMBO_WINDOW_MS) {
    const nextCombo = Math.min(4, Math.max(2, currentCombo + 1));
    return { nextCombo, comboBonusCoins: (nextCombo - 1) * 4 };
  }
  return { nextCombo: 1, comboBonusCoins: 0 };
}
