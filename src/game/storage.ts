import { LEVELS } from './levels';
import { SHOP_ITEMS } from './shop';
import {
  BoardPaperId,
  GameSettings,
  LevelProgress,
  SaveStateV2,
  SpeedTierId,
  TrailStyleId,
  WordsPosition,
} from './types';

export const SAVE_STORAGE_KEY = 'word-wonder:save:v2';

export function createEmptyLevelProgress(): LevelProgress {
  return {
    completed: false,
    stars: 0,
    bestTimeSec: null,
    bestBonusCount: 0,
    totalBonusFound: 0,
    plays: 0,
  };
}

export function createDefaultSaveState(): SaveStateV2 {
  const levels: Record<number, LevelProgress> = {};
  for (const level of LEVELS) {
    levels[level.id] = createEmptyLevelProgress();
  }
  return {
    version: 2,
    coins: 60,
    unlockedUpTo: 3,
    totalWordsFound: 0,
    totalBonusWords: 0,
    secretWordsFound: 0,
    dailyCompletedDate: null,
    levels,
    ownedItems: ['trail-sunbeam', 'paper-ivory-linen'],
    equippedTrail: 'sunbeam',
    equippedPaper: 'ivory-linen',
    unlockedStickers: [],
    pinnedStickerId: null,
    settings: {
      soundEnabled: true,
      reducedMotion: false,
      highContrast: false,
      showTimer: true,
      unlockAllTestMode: false,
      readAloud: false,
      livePrefixAssist: true,
      wordsPosition: 'top',
    },
  };
}

export function normalizeSaveState(raw: unknown): SaveStateV2 {
  const base = createDefaultSaveState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SaveStateV2>;

  const mergedLevels: Record<number, LevelProgress> = {};
  for (const level of LEVELS) {
    const prev = obj.levels?.[level.id];
    mergedLevels[level.id] = {
      completed: Boolean(prev?.completed),
      stars:
        prev?.stars === 1 || prev?.stars === 2 || prev?.stars === 3 ? prev.stars : 0,
      bestTimeSec:
        typeof prev?.bestTimeSec === 'number' && Number.isFinite(prev.bestTimeSec)
          ? prev.bestTimeSec
          : null,
      bestBonusCount:
        typeof prev?.bestBonusCount === 'number' ? Math.max(0, prev.bestBonusCount) : 0,
      totalBonusFound:
        typeof prev?.totalBonusFound === 'number' ? Math.max(0, prev.totalBonusFound) : 0,
      plays: typeof prev?.plays === 'number' ? Math.max(0, prev.plays) : 0,
    };
  }

  const owned = Array.isArray(obj.ownedItems)
    ? Array.from(new Set(['trail-sunbeam', 'paper-ivory-linen', ...obj.ownedItems]))
    : base.ownedItems;

  const rawPos = obj.settings?.wordsPosition;
  const wordsPosition: WordsPosition = rawPos === 'bottom' ? 'bottom' : 'top';

  return {
    version: 2,
    coins:
      typeof obj.coins === 'number' && Number.isFinite(obj.coins)
        ? Math.max(0, obj.coins)
        : base.coins,
    unlockedUpTo:
      typeof obj.unlockedUpTo === 'number'
        ? Math.min(LEVELS.length, Math.max(3, Math.floor(obj.unlockedUpTo)))
        : 3,
    totalWordsFound:
      typeof obj.totalWordsFound === 'number' ? Math.max(0, obj.totalWordsFound) : 0,
    totalBonusWords:
      typeof obj.totalBonusWords === 'number' ? Math.max(0, obj.totalBonusWords) : 0,
    secretWordsFound:
      typeof obj.secretWordsFound === 'number' ? Math.max(0, obj.secretWordsFound) : 0,
    dailyCompletedDate:
      typeof obj.dailyCompletedDate === 'string' ? obj.dailyCompletedDate : null,
    levels: mergedLevels,
    ownedItems: owned,
    equippedTrail: (obj.equippedTrail as TrailStyleId) || 'sunbeam',
    equippedPaper: (obj.equippedPaper as BoardPaperId) || 'ivory-linen',
    unlockedStickers: Array.isArray(obj.unlockedStickers)
      ? Array.from(new Set(obj.unlockedStickers))
      : [],
    pinnedStickerId: typeof obj.pinnedStickerId === 'string' ? obj.pinnedStickerId : null,
    settings: {
      soundEnabled: obj.settings?.soundEnabled ?? true,
      reducedMotion: obj.settings?.reducedMotion ?? false,
      highContrast: obj.settings?.highContrast ?? false,
      showTimer: obj.settings?.showTimer ?? true,
      unlockAllTestMode: obj.settings?.unlockAllTestMode ?? false,
      readAloud: obj.settings?.readAloud ?? false,
      livePrefixAssist: obj.settings?.livePrefixAssist ?? true,
      wordsPosition,
    },
  };
}

export function loadSaveState(): SaveStateV2 {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultSaveState();
  }
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    return normalizeSaveState(JSON.parse(raw));
  } catch {
    return createDefaultSaveState();
  }
}

export function persistSaveState(state: SaveStateV2): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function isLevelUnlocked(state: SaveStateV2, levelId: number): boolean {
  if (state.settings.unlockAllTestMode) return true;
  if (levelId <= 3) return true;
  return levelId <= state.unlockedUpTo;
}

export function getTotalStars(state: SaveStateV2): number {
  return Object.values(state.levels).reduce((acc, p) => acc + p.stars, 0);
}

export function getCompletedCount(state: SaveStateV2): number {
  return Object.values(state.levels).filter((p) => p.completed).length;
}

export function recordLevelCompletion(
  state: SaveStateV2,
  params: {
    levelId: number;
    elapsedSec: number;
    stars: 1 | 2 | 3;
    speedTier: SpeedTierId;
    wordsCount: number;
    bonusCount: number;
    coinsEarned: number;
    foundSecretGolden?: boolean;
    dailyDateKey?: string | null;
  }
): { nextState: SaveStateV2; newlyUnlockedStickers: string[]; isFirstClear: boolean } {
  const {
    levelId,
    elapsedSec,
    stars,
    speedTier,
    wordsCount,
    bonusCount,
    coinsEarned,
    foundSecretGolden = false,
    dailyDateKey = null,
  } = params;
  const prev = state.levels[levelId] ?? createEmptyLevelProgress();
  const isFirstClear = !prev.completed;

  const updatedProgress: LevelProgress = {
    completed: true,
    stars: Math.max(prev.stars, stars) as 0 | 1 | 2 | 3,
    bestTimeSec:
      prev.bestTimeSec === null ? elapsedSec : Math.min(prev.bestTimeSec, elapsedSec),
    bestBonusCount: Math.max(prev.bestBonusCount, bonusCount),
    totalBonusFound: prev.totalBonusFound + bonusCount,
    plays: prev.plays + 1,
  };

  const nextLevels = {
    ...state.levels,
    [levelId]: updatedProgress,
  };

  const nextUnlockedUpTo = Math.min(
    LEVELS.length,
    Math.max(state.unlockedUpTo, levelId + 1)
  );

  const nextTotalBonus = state.totalBonusWords + bonusCount;
  const completedCount = Object.values(nextLevels).filter((l) => l.completed).length;
  const totalStars = Object.values(nextLevels).reduce((sum, l) => sum + l.stars, 0);

  const stickerSet = new Set(state.unlockedStickers);
  const newlyUnlockedStickers: string[] = [];

  const maybeAward = (id: string, condition: boolean) => {
    if (condition && !stickerSet.has(id)) {
      stickerSet.add(id);
      newlyUnlockedStickers.push(id);
    }
  };

  maybeAward('sunny-sprout', completedCount >= 1);
  maybeAward('lightning-quill', speedTier === 'lightning');
  maybeAward('bonus-bee', nextTotalBonus >= 5);
  maybeAward('chapter-explorer', completedCount >= 6);
  maybeAward('star-collector', totalStars >= 30);
  maybeAward('aurora-owl', levelId === 20);

  const nextState: SaveStateV2 = {
    ...state,
    coins: state.coins + coinsEarned,
    unlockedUpTo: nextUnlockedUpTo,
    totalWordsFound: state.totalWordsFound + wordsCount,
    totalBonusWords: nextTotalBonus,
    secretWordsFound: state.secretWordsFound + (foundSecretGolden ? 1 : 0),
    dailyCompletedDate: dailyDateKey ?? state.dailyCompletedDate,
    levels: nextLevels,
    unlockedStickers: Array.from(stickerSet),
    pinnedStickerId: state.pinnedStickerId ?? newlyUnlockedStickers[0] ?? null,
  };

  return { nextState, newlyUnlockedStickers, isFirstClear };
}

export function purchaseShopItem(
  state: SaveStateV2,
  itemId: string
): { ok: boolean; nextState: SaveStateV2; reason?: string } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, nextState: state, reason: 'Item not found' };
  if (state.ownedItems.includes(item.id)) {
    return { ok: true, nextState: equipShopItem(state, item.id) };
  }
  if (state.coins < item.price) {
    return { ok: false, nextState: state, reason: 'Not enough coins' };
  }

  let next: SaveStateV2 = {
    ...state,
    coins: state.coins - item.price,
    ownedItems: [...state.ownedItems, item.id],
    unlockedStickers: item.stickerId
      ? Array.from(new Set([...state.unlockedStickers, item.stickerId]))
      : state.unlockedStickers,
  };

  next = equipShopItem(next, item.id);
  return { ok: true, nextState: next };
}

export function equipShopItem(state: SaveStateV2, itemId: string): SaveStateV2 {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || !state.ownedItems.includes(item.id)) return state;
  if (item.kind === 'trail' && item.styleId) {
    return { ...state, equippedTrail: item.styleId as TrailStyleId };
  }
  if (item.kind === 'paper' && item.styleId) {
    return { ...state, equippedPaper: item.styleId as BoardPaperId };
  }
  if (item.kind === 'sticker' && item.stickerId) {
    return { ...state, pinnedStickerId: item.stickerId };
  }
  return state;
}

export function updateSettings(
  state: SaveStateV2,
  patch: Partial<GameSettings>
): SaveStateV2 {
  return {
    ...state,
    settings: {
      ...state.settings,
      ...patch,
    },
  };
}
