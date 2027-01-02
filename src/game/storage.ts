import { LEVELS, STAR_MILESTONE_CHESTS } from './levels';
import { SHOP_ITEMS, TILE_SKINS, VICTORY_EFFECTS } from './shop';
import {
  BoardPaperId,
  DailyRunRecord,
  GameSettings,
  LevelBestRun,
  LevelProgress,
  PlayerProfile,
  SaveStateV2,
  SpeedTierId,
  TileSkinId,
  TrailStyleId,
  VictoryEffectId,
  WordsPosition,
} from './types';

export const SAVE_STORAGE_KEY = 'word-wonder:save:v2';

export function createEmptyLevelProgress(): LevelProgress {
  return {
    completed: false,
    stars: 0,
    bestTimeSec: null,
    bestScore: 0,
    bestRun: null,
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
    ownedItems: [
      'trail-sunbeam',
      'paper-ivory-linen',
      'tile-classic-ink',
      'fx-storybook-confetti',
    ],
    equippedTrail: 'sunbeam',
    equippedPaper: 'ivory-linen',
    equippedTileSkin: 'classic-ink',
    equippedVictoryFx: 'storybook-confetti',
    unlockedStickers: [],
    pinnedStickerId: null,
    playerProfile: {
      displayName: 'Word Explorer',
      avatarEmoji: '🧭',
    },
    claimedMilestoneChests: [],
    dailyRuns: {},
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

function sanitizeDisplayName(name: unknown): string {
  if (typeof name !== 'string') return 'Word Explorer';
  const trimmed = name.trim().slice(0, 20);
  return trimmed.length > 0 ? trimmed : 'Word Explorer';
}

function normalizeBestRun(
  raw: unknown,
  fallbackStars: 0 | 1 | 2 | 3,
  fallbackTime: number | null,
  fallbackScore: number,
  fallbackBonus: number
): LevelBestRun | null {
  if (raw && typeof raw === 'object') {
    const r = raw as Partial<LevelBestRun>;
    const stars = r.stars === 1 || r.stars === 2 || r.stars === 3 ? r.stars : (fallbackStars || 1);
    const score =
      typeof r.score === 'number' && Number.isFinite(r.score)
        ? Math.max(0, Math.round(r.score))
        : fallbackScore;
    const elapsedSec =
      typeof r.elapsedSec === 'number' && Number.isFinite(r.elapsedSec)
        ? Math.max(0, Math.round(r.elapsedSec))
        : fallbackTime ?? 60;
    return {
      score,
      stars,
      elapsedSec,
      hintsUsed:
        typeof r.hintsUsed === 'number' && Number.isFinite(r.hintsUsed)
          ? Math.max(0, Math.round(r.hintsUsed))
          : 0,
      bonusCount:
        typeof r.bonusCount === 'number' && Number.isFinite(r.bonusCount)
          ? Math.max(0, Math.round(r.bonusCount))
          : fallbackBonus,
      maxCombo:
        typeof r.maxCombo === 'number' && Number.isFinite(r.maxCombo)
          ? Math.max(1, Math.round(r.maxCombo))
          : 1,
      completedAt:
        typeof r.completedAt === 'string' ? r.completedAt : new Date().toISOString(),
    };
  }
  if (fallbackStars > 0 && fallbackScore > 0) {
    return {
      score: fallbackScore,
      stars: fallbackStars === 1 || fallbackStars === 2 || fallbackStars === 3 ? fallbackStars : 1,
      elapsedSec: fallbackTime ?? 60,
      hintsUsed: 0,
      bonusCount: fallbackBonus,
      maxCombo: 1,
      completedAt: new Date().toISOString(),
    };
  }
  return null;
}

export function normalizeSaveState(raw: unknown): SaveStateV2 {
  const base = createDefaultSaveState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<SaveStateV2>;

  const mergedLevels: Record<number, LevelProgress> = {};
  for (const level of LEVELS) {
    const prev = obj.levels?.[level.id];
    const completed = Boolean(prev?.completed);
    const stars: 0 | 1 | 2 | 3 =
      prev?.stars === 1 || prev?.stars === 2 || prev?.stars === 3 ? prev.stars : 0;
    const bestTimeSec =
      typeof prev?.bestTimeSec === 'number' && Number.isFinite(prev.bestTimeSec)
        ? prev.bestTimeSec
        : null;
    const bestBonusCount =
      typeof prev?.bestBonusCount === 'number' ? Math.max(0, prev.bestBonusCount) : 0;

    let bestScore =
      typeof prev?.bestScore === 'number' && Number.isFinite(prev.bestScore)
        ? Math.max(0, Math.round(prev.bestScore))
        : 0;

    if (completed && bestScore === 0) {
      const t = level.difficulty.starThresholds;
      bestScore =
        stars === 3
          ? t.threeStar + 40
          : stars === 2
          ? t.twoStar + 40
          : t.oneStar + 40;
    }

    const bestRun = completed
      ? normalizeBestRun(prev?.bestRun, stars, bestTimeSec, bestScore, bestBonusCount)
      : null;

    mergedLevels[level.id] = {
      completed,
      stars,
      bestTimeSec,
      bestScore,
      bestRun,
      bestBonusCount,
      totalBonusFound:
        typeof prev?.totalBonusFound === 'number' ? Math.max(0, prev.totalBonusFound) : 0,
      plays: typeof prev?.plays === 'number' ? Math.max(0, prev.plays) : 0,
    };
  }

  const owned = Array.isArray(obj.ownedItems)
    ? Array.from(
        new Set([
          'trail-sunbeam',
          'paper-ivory-linen',
          'tile-classic-ink',
          'fx-storybook-confetti',
          ...obj.ownedItems,
        ])
      )
    : base.ownedItems;

  const equippedTileSkin: TileSkinId =
    obj.equippedTileSkin && obj.equippedTileSkin in TILE_SKINS
      ? obj.equippedTileSkin
      : 'classic-ink';

  const equippedVictoryFx: VictoryEffectId =
    obj.equippedVictoryFx && obj.equippedVictoryFx in VICTORY_EFFECTS
      ? obj.equippedVictoryFx
      : 'storybook-confetti';

  const rawPos = obj.settings?.wordsPosition;
  const wordsPosition: WordsPosition = rawPos === 'bottom' ? 'bottom' : 'top';

  const normalizedDailyRuns: Record<string, DailyRunRecord> = {};
  if (obj.dailyRuns && typeof obj.dailyRuns === 'object') {
    for (const [dateKey, rec] of Object.entries(obj.dailyRuns)) {
      if (!rec || typeof rec !== 'object') continue;
      const run = normalizeBestRun(
        rec,
        rec.stars === 1 || rec.stars === 2 || rec.stars === 3 ? rec.stars : 1,
        typeof rec.elapsedSec === 'number' ? rec.elapsedSec : 60,
        typeof rec.score === 'number' ? rec.score : 1000,
        typeof rec.bonusCount === 'number' ? rec.bonusCount : 0
      );
      if (run) {
        normalizedDailyRuns[dateKey] = {
          ...run,
          dateKey,
          levelId: typeof rec.levelId === 'number' ? rec.levelId : 1,
          seed: typeof rec.seed === 'number' ? rec.seed : 100000,
        };
      }
    }
  }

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
    equippedTileSkin,
    equippedVictoryFx,
    unlockedStickers: Array.isArray(obj.unlockedStickers)
      ? Array.from(new Set(obj.unlockedStickers))
      : [],
    pinnedStickerId: typeof obj.pinnedStickerId === 'string' ? obj.pinnedStickerId : null,
    playerProfile: {
      displayName: sanitizeDisplayName(obj.playerProfile?.displayName),
      avatarEmoji:
        typeof obj.playerProfile?.avatarEmoji === 'string' &&
        obj.playerProfile.avatarEmoji.trim().length > 0
          ? obj.playerProfile.avatarEmoji
          : '🧭',
    },
    claimedMilestoneChests: Array.isArray(obj.claimedMilestoneChests)
      ? Array.from(new Set(obj.claimedMilestoneChests.filter((c) => typeof c === 'string')))
      : [],
    dailyRuns: normalizedDailyRuns,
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

export function getTotalScore(state: SaveStateV2): number {
  return Object.values(state.levels).reduce((acc, p) => acc + (p.bestScore || 0), 0);
}

export function getThreeStarCount(state: SaveStateV2): number {
  return Object.values(state.levels).filter((p) => p.stars === 3).length;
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
    score?: number;
    hintsUsed?: number;
    maxCombo?: number;
    seed?: number;
  }
): {
  nextState: SaveStateV2;
  newlyUnlockedStickers: string[];
  isFirstClear: boolean;
  isNewBestScore: boolean;
} {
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
    score,
    hintsUsed = 0,
    maxCombo = 1,
    seed = 100000,
  } = params;
  const prev = state.levels[levelId] ?? createEmptyLevelProgress();
  const isFirstClear = !prev.completed;

  const fallbackScore =
    wordsCount * 100 +
    (stars === 3 ? 800 : stars === 2 ? 450 : 120) +
    bonusCount * 75 +
    (foundSecretGolden ? 200 : 0);
  const runScore =
    typeof score === 'number' && Number.isFinite(score)
      ? Math.max(0, Math.round(score))
      : fallbackScore;

  const isNewBestScore = runScore > prev.bestScore;
  const shouldReplaceRun =
    !prev.bestRun ||
    runScore > prev.bestRun.score ||
    (runScore === prev.bestRun.score && elapsedSec < prev.bestRun.elapsedSec);

  const nowIso = new Date().toISOString();
  const candidateRun: LevelBestRun = {
    score: runScore,
    stars,
    elapsedSec,
    hintsUsed,
    bonusCount,
    maxCombo,
    completedAt: nowIso,
  };

  const updatedProgress: LevelProgress = {
    completed: true,
    stars: Math.max(prev.stars, stars) as 0 | 1 | 2 | 3,
    bestTimeSec:
      prev.bestTimeSec === null ? elapsedSec : Math.min(prev.bestTimeSec, elapsedSec),
    bestScore: Math.max(prev.bestScore, runScore),
    bestRun: shouldReplaceRun ? candidateRun : prev.bestRun,
    bestBonusCount: Math.max(prev.bestBonusCount, bonusCount),
    totalBonusFound: prev.totalBonusFound + bonusCount,
    plays: prev.plays + 1,
  };

  const nextLevels = {
    ...state.levels,
    [levelId]: updatedProgress,
  };

  const nextDailyRuns = { ...state.dailyRuns };
  if (dailyDateKey) {
    const existingDaily = nextDailyRuns[dailyDateKey];
    if (
      !existingDaily ||
      runScore > existingDaily.score ||
      (runScore === existingDaily.score && elapsedSec < existingDaily.elapsedSec)
    ) {
      nextDailyRuns[dailyDateKey] = {
        ...candidateRun,
        dateKey: dailyDateKey,
        levelId,
        seed,
      };
    }
  }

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
  maybeAward('lexicon-crown', levelId === 40);

  const nextState: SaveStateV2 = {
    ...state,
    coins: state.coins + coinsEarned,
    unlockedUpTo: nextUnlockedUpTo,
    totalWordsFound: state.totalWordsFound + wordsCount,
    totalBonusWords: nextTotalBonus,
    secretWordsFound: state.secretWordsFound + (foundSecretGolden ? 1 : 0),
    dailyCompletedDate: dailyDateKey ?? state.dailyCompletedDate,
    levels: nextLevels,
    dailyRuns: nextDailyRuns,
    unlockedStickers: Array.from(stickerSet),
    pinnedStickerId: state.pinnedStickerId ?? newlyUnlockedStickers[0] ?? null,
  };

  return { nextState, newlyUnlockedStickers, isFirstClear, isNewBestScore };
}

export function updatePlayerProfile(
  state: SaveStateV2,
  patch: Partial<PlayerProfile>
): SaveStateV2 {
  return {
    ...state,
    playerProfile: {
      displayName:
        patch.displayName !== undefined
          ? sanitizeDisplayName(patch.displayName)
          : state.playerProfile.displayName,
      avatarEmoji:
        patch.avatarEmoji !== undefined && patch.avatarEmoji.trim().length > 0
          ? patch.avatarEmoji
          : state.playerProfile.avatarEmoji,
    },
  };
}

export function claimMilestoneChest(
  state: SaveStateV2,
  chestId: string
): { ok: boolean; nextState: SaveStateV2; coinsAwarded: number } {
  const chest = STAR_MILESTONE_CHESTS.find((c) => c.id === chestId);
  if (!chest) return { ok: false, nextState: state, coinsAwarded: 0 };
  if (state.claimedMilestoneChests.includes(chestId)) {
    return { ok: false, nextState: state, coinsAwarded: 0 };
  }
  const totalStars = getTotalStars(state);
  if (totalStars < chest.starsRequired) {
    return { ok: false, nextState: state, coinsAwarded: 0 };
  }

  return {
    ok: true,
    coinsAwarded: chest.coinsReward,
    nextState: {
      ...state,
      coins: state.coins + chest.coinsReward,
      claimedMilestoneChests: [...state.claimedMilestoneChests, chestId],
    },
  };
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
  if (item.kind === 'tile' && item.styleId) {
    return { ...state, equippedTileSkin: item.styleId as TileSkinId };
  }
  if (item.kind === 'fx' && item.styleId) {
    return { ...state, equippedVictoryFx: item.styleId as VictoryEffectId };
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
