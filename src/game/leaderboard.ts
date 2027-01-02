import { DailyChallengeInfo } from './daily';
import { getLevelById } from './levels';
import {
  getCompletedCount,
  getThreeStarCount,
  getTotalScore,
  getTotalStars,
} from './storage';
import {
  GlobalLeaderboardEntry,
  LevelLeaderboardEntry,
  SaveStateV2,
} from './types';

export const PLAYER_AVATAR_OPTIONS = [
  '🧭',
  '🦉',
  '🦊',
  '🌟',
  '🦋',
  '🐝',
  '🐱',
  '🦄',
  '🐳',
  '🌻',
] as const;

export interface LeaderboardResult<T> {
  entries: T[];
  playerRank: number | null;
  nextRivalToBeat: T | null;
  totalEntries: number;
}

export interface LeaderboardProvider {
  getGlobalLeaderboard(save: SaveStateV2): LeaderboardResult<GlobalLeaderboardEntry>;
  getLevelLeaderboard(save: SaveStateV2, levelId: number): LeaderboardResult<LevelLeaderboardEntry>;
  getDailyLeaderboard(
    save: SaveStateV2,
    daily: DailyChallengeInfo
  ): LeaderboardResult<LevelLeaderboardEntry>;
}

interface SeededRivalSpec {
  id: string;
  displayName: string;
  avatarEmoji: string;
  totalStars: number;
  totalScore: number;
  levelsCompleted: number;
  threeStarCount: number;
  badge?: string;
}

const SEEDED_RIVALS: readonly SeededRivalSpec[] = [
  {
    id: 'rival-clockwork',
    displayName: 'Chrono Sage',
    avatarEmoji: '🧭',
    totalStars: 116,
    totalScore: 86420,
    levelsCompleted: 40,
    threeStarCount: 36,
    badge: 'Lexicon Lord',
  },
  {
    id: 'rival-kyoto',
    displayName: 'Sora Lantern',
    avatarEmoji: '🦋',
    totalStars: 104,
    totalScore: 76980,
    levelsCompleted: 36,
    threeStarCount: 32,
    badge: 'Master',
  },
  {
    id: 'rival-celeste',
    displayName: 'Celeste Atlas',
    avatarEmoji: '🌟',
    totalStars: 89,
    totalScore: 64850,
    levelsCompleted: 32,
    threeStarCount: 25,
    badge: 'Expert',
  },
  {
    id: 'rival-chronicle',
    displayName: 'Vesper Quill',
    avatarEmoji: '🦉',
    totalStars: 73,
    totalScore: 52190,
    levelsCompleted: 27,
    threeStarCount: 19,
    badge: 'Scholar',
  },
  {
    id: 'rival-aurora',
    displayName: 'Aurora Quill',
    avatarEmoji: '🦉',
    totalStars: 58,
    totalScore: 39420,
    levelsCompleted: 20,
    threeStarCount: 18,
    badge: 'Grandmaster',
  },
  {
    id: 'rival-solstice',
    displayName: 'Solstice Finch',
    avatarEmoji: '🌟',
    totalStars: 54,
    totalScore: 36850,
    levelsCompleted: 20,
    threeStarCount: 15,
    badge: 'Star Chaser',
  },
  {
    id: 'rival-cedar',
    displayName: 'Cedar Fox',
    avatarEmoji: '🦊',
    totalStars: 49,
    totalScore: 33190,
    levelsCompleted: 18,
    threeStarCount: 13,
    badge: 'Speedrunner',
  },
  {
    id: 'rival-marigold',
    displayName: 'Marigold Wren',
    avatarEmoji: '🌻',
    totalStars: 44,
    totalScore: 29840,
    levelsCompleted: 17,
    threeStarCount: 11,
  },
  {
    id: 'rival-prism',
    displayName: 'Prism Lyra',
    avatarEmoji: '🦄',
    totalStars: 39,
    totalScore: 26410,
    levelsCompleted: 15,
    threeStarCount: 9,
  },
  {
    id: 'rival-lagoon',
    displayName: 'Lagoon Kai',
    avatarEmoji: '🐳',
    totalStars: 34,
    totalScore: 22960,
    levelsCompleted: 14,
    threeStarCount: 7,
  },
  {
    id: 'rival-clover',
    displayName: 'Clover Pip',
    avatarEmoji: '🦋',
    totalStars: 29,
    totalScore: 19450,
    levelsCompleted: 12,
    threeStarCount: 6,
  },
  {
    id: 'rival-honey',
    displayName: 'Honeycomb Bea',
    avatarEmoji: '🐝',
    totalStars: 24,
    totalScore: 16210,
    levelsCompleted: 10,
    threeStarCount: 4,
  },
  {
    id: 'rival-miso',
    displayName: 'Miso Tabby',
    avatarEmoji: '🐱',
    totalStars: 19,
    totalScore: 12880,
    levelsCompleted: 8,
    threeStarCount: 3,
  },
  {
    id: 'rival-fern',
    displayName: 'Fern Sprout',
    avatarEmoji: '🌱',
    totalStars: 15,
    totalScore: 10120,
    levelsCompleted: 7,
    threeStarCount: 2,
  },
  {
    id: 'rival-pebble',
    displayName: 'Pebble Reed',
    avatarEmoji: '🐚',
    totalStars: 11,
    totalScore: 7640,
    levelsCompleted: 5,
    threeStarCount: 1,
  },
  {
    id: 'rival-breeze',
    displayName: 'Breeze Milo',
    avatarEmoji: '🪁',
    totalStars: 8,
    totalScore: 5490,
    levelsCompleted: 4,
    threeStarCount: 1,
  },
  {
    id: 'rival-acorn',
    displayName: 'Acorn Pippin',
    avatarEmoji: '🍄',
    totalStars: 5,
    totalScore: 3620,
    levelsCompleted: 3,
    threeStarCount: 0,
  },
  {
    id: 'rival-dew',
    displayName: 'Dewdrop Juni',
    avatarEmoji: '🌙',
    totalStars: 2,
    totalScore: 1380,
    levelsCompleted: 1,
    threeStarCount: 0,
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateCalibratedRivalRuns(
  levelId: number,
  seedNum: number,
  count: number
): LevelLeaderboardEntry[] {
  const level = getLevelById(levelId);
  const { starThresholds, speedThresholds } = level.difficulty;
  const rng = mulberry32(seedNum);

  // Pick a deterministic slice of rivals
  const pool = [...SEEDED_RIVALS].sort(() => rng() - 0.5).slice(0, count);

  return pool.map((rival, idx) => {
    // Calibrate 3 tiers across rivals: top ~33% 3★, middle ~44% 2★, bottom ~23% 1★
    let stars: 1 | 2 | 3;
    let score: number;
    let elapsedSec: number;
    let hintsUsed: number;
    let bonusCount: number;
    let maxCombo: number;

    if (idx < Math.ceil(count * 0.34)) {
      stars = 3;
      const spread = 240;
      score = starThresholds.threeStar + 35 + Math.floor(rng() * spread);
      elapsedSec = Math.max(
        18,
        Math.round(speedThresholds.lightningSec * (0.68 + rng() * 0.34))
      );
      hintsUsed = 0;
      bonusCount = 1 + Math.floor(rng() * 3);
      maxCombo = 2 + Math.floor(rng() * 3);
    } else if (idx < Math.ceil(count * 0.78)) {
      stars = 2;
      const span = Math.max(60, starThresholds.threeStar - starThresholds.twoStar - 30);
      score = starThresholds.twoStar + 20 + Math.floor(rng() * span);
      elapsedSec = Math.round(
        speedThresholds.speedySec + rng() * (speedThresholds.cozySec - speedThresholds.speedySec)
      );
      hintsUsed = rng() < 0.5 ? 1 : 0;
      bonusCount = Math.floor(rng() * 2);
      maxCombo = 1 + Math.floor(rng() * 2);
    } else {
      stars = 1;
      const span = Math.max(50, starThresholds.twoStar - starThresholds.oneStar - 30);
      score = starThresholds.oneStar + 25 + Math.floor(rng() * span);
      elapsedSec = Math.round(speedThresholds.cozySec + 10 + rng() * 65);
      hintsUsed = 1 + Math.floor(rng() * 2);
      bonusCount = 0;
      maxCombo = 1;
    }

    return {
      id: `${rival.id}-s${levelId}`,
      displayName: rival.displayName,
      avatarEmoji: rival.avatarEmoji,
      score,
      stars,
      elapsedSec,
      hintsUsed,
      bonusCount,
      maxCombo,
      isPlayer: false,
    };
  });
}

function sortLevelEntries(entries: LevelLeaderboardEntry[]): LevelLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.stars !== a.stars) return b.stars - a.stars;
    if (a.elapsedSec !== b.elapsedSec) return a.elapsedSec - b.elapsedSec;
    if (a.hintsUsed !== b.hintsUsed) return a.hintsUsed - b.hintsUsed;
    return a.displayName.localeCompare(b.displayName);
  });
}

export class LocalLeaderboardProvider implements LeaderboardProvider {
  getGlobalLeaderboard(save: SaveStateV2): LeaderboardResult<GlobalLeaderboardEntry> {
    const playerEntry: GlobalLeaderboardEntry = {
      id: 'local-player',
      displayName: save.playerProfile.displayName,
      avatarEmoji: save.playerProfile.avatarEmoji,
      totalStars: getTotalStars(save),
      totalScore: getTotalScore(save),
      levelsCompleted: getCompletedCount(save),
      threeStarCount: getThreeStarCount(save),
      isPlayer: true,
      badge: 'You',
    };

    const all: GlobalLeaderboardEntry[] = [
      ...SEEDED_RIVALS.map((r) => ({ ...r, isPlayer: false })),
      playerEntry,
    ].sort((a, b) => {
      if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.levelsCompleted !== a.levelsCompleted) {
        return b.levelsCompleted - a.levelsCompleted;
      }
      if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });

    const idx = all.findIndex((e) => e.isPlayer);
    const playerRank = idx >= 0 ? idx + 1 : null;
    const nextRivalToBeat = idx > 0 ? all[idx - 1] : null;

    return {
      entries: all,
      playerRank,
      nextRivalToBeat,
      totalEntries: all.length,
    };
  }

  getLevelLeaderboard(
    save: SaveStateV2,
    levelId: number
  ): LeaderboardResult<LevelLeaderboardEntry> {
    const rivals = generateCalibratedRivalRuns(levelId, levelId * 9187 + 4242, 9);
    const progress = save.levels[levelId];
    const entries = [...rivals];

    if (progress?.completed && progress.bestRun) {
      entries.push({
        id: 'local-player',
        displayName: save.playerProfile.displayName,
        avatarEmoji: save.playerProfile.avatarEmoji,
        score: progress.bestRun.score,
        stars: progress.bestRun.stars,
        elapsedSec: progress.bestRun.elapsedSec,
        hintsUsed: progress.bestRun.hintsUsed,
        bonusCount: progress.bestRun.bonusCount,
        maxCombo: progress.bestRun.maxCombo,
        isPlayer: true,
        completedAt: progress.bestRun.completedAt,
      });
    }

    const sorted = sortLevelEntries(entries);
    const idx = sorted.findIndex((e) => e.isPlayer);

    return {
      entries: sorted,
      playerRank: idx >= 0 ? idx + 1 : null,
      nextRivalToBeat: idx > 0 ? sorted[idx - 1] : null,
      totalEntries: sorted.length,
    };
  }

  getDailyLeaderboard(
    save: SaveStateV2,
    daily: DailyChallengeInfo
  ): LeaderboardResult<LevelLeaderboardEntry> {
    const seedNum = hashString(`${daily.dateKey}:${daily.seed}`);
    const rivals = generateCalibratedRivalRuns(daily.levelId, seedNum, 8);
    const entries = [...rivals];

    const playerDaily = save.dailyRuns[daily.dateKey];
    if (playerDaily) {
      entries.push({
        id: 'local-player',
        displayName: save.playerProfile.displayName,
        avatarEmoji: save.playerProfile.avatarEmoji,
        score: playerDaily.score,
        stars: playerDaily.stars,
        elapsedSec: playerDaily.elapsedSec,
        hintsUsed: playerDaily.hintsUsed,
        bonusCount: playerDaily.bonusCount,
        maxCombo: playerDaily.maxCombo,
        isPlayer: true,
        completedAt: playerDaily.completedAt,
      });
    }

    const sorted = sortLevelEntries(entries);
    const idx = sorted.findIndex((e) => e.isPlayer);

    return {
      entries: sorted,
      playerRank: idx >= 0 ? idx + 1 : null,
      nextRivalToBeat: idx > 0 ? sorted[idx - 1] : null,
      totalEntries: sorted.length,
    };
  }
}

export const leaderboardService: LeaderboardProvider = new LocalLeaderboardProvider();

export function getGlobalLeaderboard(save: SaveStateV2) {
  return leaderboardService.getGlobalLeaderboard(save);
}

export function getLevelLeaderboard(save: SaveStateV2, levelId: number) {
  return leaderboardService.getLevelLeaderboard(save, levelId);
}

export function getDailyLeaderboard(save: SaveStateV2, daily: DailyChallengeInfo) {
  return leaderboardService.getDailyLeaderboard(save, daily);
}

export const getHourlyLeaderboard = getDailyLeaderboard;
