import { LEVELS } from './levels';

export interface DailyChallengeInfo {
  dateKey: string;
  levelId: number;
  seed: number;
  bonusCoins: number;
  shareCode: string;
}

export const DAILY_BONUS_COINS = 40;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministic rotating daily challenge derived from calendar date.
 */
export function getDailyChallenge(date: Date = new Date()): DailyChallengeInfo {
  const dateKey = getLocalDateKey(date);
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = hash >>> 0;
  const levelId = (positive % LEVELS.length) + 1;
  const seed = (positive % 899999) + 100000;

  return {
    dateKey,
    levelId,
    seed,
    bonusCoins: DAILY_BONUS_COINS,
    shareCode: formatShareCode(levelId, seed),
  };
}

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
