import {
  DifficultyTier,
  DirectionKey,
  LevelDifficultySpec,
  SpeedThresholds,
  SpeedTierId,
} from './types';

export function getTierForLevel(levelId: number): DifficultyTier {
  if (levelId <= 6) return 'Easy-Medium';
  if (levelId <= 12) return 'Medium';
  if (levelId <= 16) return 'Medium-Hard';
  return 'Hard';
}

export function getGridSizeForLevel(levelId: number): number {
  if (levelId <= 6) return 10;
  if (levelId <= 12) return 11;
  if (levelId <= 16) return 12;
  return 13;
}

export function getWordCountForLevel(levelId: number): number {
  if (levelId <= 6) return 10;
  if (levelId <= 12) return 11;
  return 12;
}

/**
 * Smooth continuous decoy rate curve:
 * - Levels 1-8: 0%
 * - Level 9 -> 20: smoothly ramps from 5% to 20%
 */
export function getDecoyRateForLevel(levelId: number): number {
  if (levelId <= 8) return 0;
  const t = Math.min(1, Math.max(0, (levelId - 9) / 11));
  return Number((0.05 + t * 0.15).toFixed(4));
}

export function getDirectionRulesForLevel(levelId: number): {
  minForwardDiagonals: number;
  maxForwardDiagonals: number;
  exactReversedCount: number;
  exactReversedDiagonals: number;
  allowedDirections: DirectionKey[];
} {
  // Levels 1-3: Horizontal + Vertical, max 1-2 forward diagonals (no reversed)
  if (levelId <= 3) {
    return {
      minForwardDiagonals: 1,
      maxForwardDiagonals: 2,
      exactReversedCount: 0,
      exactReversedDiagonals: 0,
      allowedDirections: ['E', 'S', 'SE', 'NE'],
    };
  }
  // Levels 4-6: Horizontal + Vertical, 2-3 forward diagonals (no reversed)
  if (levelId <= 6) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 3,
      exactReversedCount: 0,
      exactReversedDiagonals: 0,
      allowedDirections: ['E', 'S', 'SE', 'NE'],
    };
  }
  // Levels 7-10: Balanced forward H/V/D (no reversed words yet)
  if (levelId <= 10) {
    return {
      minForwardDiagonals: 3,
      maxForwardDiagonals: 4,
      exactReversedCount: 0,
      exactReversedDiagonals: 0,
      allowedDirections: ['E', 'S', 'SE', 'NE'],
    };
  }
  // Levels 11-12: Introduce exactly 1 gentle reversed H/V word
  if (levelId <= 12) {
    return {
      minForwardDiagonals: 3,
      maxForwardDiagonals: 4,
      exactReversedCount: 1,
      exactReversedDiagonals: 0,
      allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N'],
    };
  }
  // Levels 13-16: Gradually scale from 2 to 3 reversed words (including 1 reversed diagonal)
  if (levelId <= 14) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 2,
      exactReversedDiagonals: 1,
      allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
    };
  }
  if (levelId <= 16) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 3,
      exactReversedDiagonals: 1,
      allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
    };
  }
  // Levels 17-20: Full 8-way mix with 4 to 5 reversed words
  if (levelId <= 18) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 4,
      exactReversedDiagonals: 2,
      allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
    };
  }
  return {
    minForwardDiagonals: 2,
    maxForwardDiagonals: 4,
    exactReversedCount: 5,
    exactReversedDiagonals: 2,
    allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
  };
}

/**
 * Computes proportional Speed Bonus thresholds (Lightning / Speedy / Cozy)
 * from grid area, word count, average word length, reversed words, and decoy density.
 */
export function computeSpeedThresholds(params: {
  gridSize: number;
  wordCount: number;
  avgWordLength: number;
  exactReversedCount: number;
  decoyRate: number;
}): SpeedThresholds {
  const { gridSize, wordCount, avgWordLength, exactReversedCount, decoyRate } = params;
  const gridFactor = gridSize * gridSize * 0.25;
  const wordFactor = wordCount * avgWordLength * 0.48;
  const reversalFactor = exactReversedCount * 6.5;
  const decoyFactor = decoyRate * 45;
  const difficultyScore = gridFactor + wordFactor + reversalFactor + decoyFactor;

  return {
    lightningSec: Math.round(difficultyScore * 1.15),
    speedySec: Math.round(difficultyScore * 1.9),
    cozySec: Math.round(difficultyScore * 3.1),
  };
}

export function buildLevelDifficultySpec(levelId: number, words: string[]): LevelDifficultySpec {
  const gridSize = getGridSizeForLevel(levelId);
  const wordCount = getWordCountForLevel(levelId);
  const tier = getTierForLevel(levelId);
  const decoyRate = getDecoyRateForLevel(levelId);
  const dirRules = getDirectionRulesForLevel(levelId);
  const avgWordLength =
    words.length > 0
      ? Number((words.reduce((acc, w) => acc + w.length, 0) / words.length).toFixed(2))
      : 5;

  const speedThresholds = computeSpeedThresholds({
    gridSize,
    wordCount,
    avgWordLength,
    exactReversedCount: dirRules.exactReversedCount,
    decoyRate,
  });

  return {
    levelId,
    tier,
    gridSize,
    wordCount,
    ...dirRules,
    decoyRate,
    avgWordLength,
    speedThresholds,
    baseClearCoins: 30 + levelId * 4,
  };
}

export interface SpeedEvaluation {
  tier: SpeedTierId;
  label: string;
  stars: 1 | 2 | 3;
  speedBonusCoins: number;
}

export function evaluateSpeedAndStars(
  elapsedSec: number,
  thresholds: SpeedThresholds
): SpeedEvaluation {
  if (elapsedSec <= thresholds.lightningSec) {
    return { tier: 'lightning', label: 'Lightning', stars: 3, speedBonusCoins: 30 };
  }
  if (elapsedSec <= thresholds.speedySec) {
    return { tier: 'speedy', label: 'Speedy', stars: 3, speedBonusCoins: 18 };
  }
  if (elapsedSec <= thresholds.cozySec) {
    return { tier: 'cozy', label: 'Cozy', stars: 2, speedBonusCoins: 10 };
  }
  return { tier: 'relaxed', label: 'Relaxed', stars: 1, speedBonusCoins: 4 };
}

export function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
