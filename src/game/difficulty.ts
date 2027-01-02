import {
  ALL_DIRECTION_KEYS,
  DifficultyTier,
  DirectionKey,
  LevelDifficultySpec,
  ScoreBreakdown,
  SpeedThresholds,
  SpeedTierId,
  StarThresholds,
} from './types';

export function getTierForLevel(levelId: number): DifficultyTier {
  if (levelId <= 6) return 'Easy-Medium';
  if (levelId <= 12) return 'Medium';
  if (levelId <= 16) return 'Medium-Hard';
  if (levelId <= 25) return 'Hard';
  if (levelId <= 35) return 'Expert';
  return 'Master';
}

export function getGridSizeForLevel(levelId: number): number {
  if (levelId <= 6) return 10;
  if (levelId <= 12) return 11;
  if (levelId <= 16) return 12;
  if (levelId <= 25) return 13;
  return 14;
}

export function getWordCountForLevel(levelId: number): number {
  if (levelId <= 6) return 10;
  if (levelId <= 12) return 11;
  if (levelId <= 25) return 12;
  if (levelId <= 35) return 13;
  return 14;
}

/**
 * Smooth continuous decoy rate curve:
 * - Levels 1-8: 0%
 * - Level 9 -> 20: smoothly ramps from 5% to 20%
 * - Levels 21-25 (Ch 5): 21% -> 23%
 * - Levels 26-30 (Ch 6): 23.4% -> 25%
 * - Levels 31-35 (Ch 7): 25.4% -> 27%
 * - Levels 36-40 (Ch 8): 27.6% -> 30%
 */
export function getDecoyRateForLevel(levelId: number): number {
  if (levelId <= 8) return 0;
  if (levelId <= 20) {
    const t = Math.min(1, Math.max(0, (levelId - 9) / 11));
    return Number((0.05 + t * 0.15).toFixed(4));
  }
  if (levelId <= 25) {
    return Number((0.21 + ((levelId - 21) / 4) * 0.02).toFixed(4));
  }
  if (levelId <= 30) {
    return Number((0.23 + ((levelId - 25) / 5) * 0.02).toFixed(4));
  }
  if (levelId <= 35) {
    return Number((0.25 + ((levelId - 30) / 5) * 0.02).toFixed(4));
  }
  return Number((0.27 + Math.min(1, (levelId - 35) / 5) * 0.03).toFixed(4));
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
  if (levelId <= 20) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 5,
      exactReversedDiagonals: 2,
      allowedDirections: ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'],
    };
  }
  // Chapter 5 (Levels 21-25, Hard, 13x13, 12 words): 5 reversed (2 rev diagonals)
  if (levelId <= 25) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 5,
      exactReversedDiagonals: 2,
      allowedDirections: ALL_DIRECTION_KEYS,
    };
  }
  // Chapter 6 (Levels 26-30, Expert, 14x14, 13 words): 5-6 reversed (2 rev diagonals)
  if (levelId <= 27) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 5,
      exactReversedDiagonals: 2,
      allowedDirections: ALL_DIRECTION_KEYS,
    };
  }
  if (levelId <= 30) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 6,
      exactReversedDiagonals: 2,
      allowedDirections: ALL_DIRECTION_KEYS,
    };
  }
  // Chapter 7 (Levels 31-35, Expert, 14x14, 13 words): 6 reversed (3 rev diagonals)
  if (levelId <= 35) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 6,
      exactReversedDiagonals: 3,
      allowedDirections: ALL_DIRECTION_KEYS,
    };
  }
  // Chapter 8 (Levels 36-40, Master, 14x14, 14 words): 6-7 reversed (3 rev diagonals)
  if (levelId <= 37) {
    return {
      minForwardDiagonals: 2,
      maxForwardDiagonals: 4,
      exactReversedCount: 6,
      exactReversedDiagonals: 3,
      allowedDirections: ALL_DIRECTION_KEYS,
    };
  }
  return {
    minForwardDiagonals: 2,
    maxForwardDiagonals: 4,
    exactReversedCount: 7,
    exactReversedDiagonals: 3,
    allowedDirections: ALL_DIRECTION_KEYS,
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

export const SCORE_CONSTANTS = {
  POINTS_PER_WORD: 100,
  MAX_SPEED_BONUS: 600,
  HINT_BONUSES: [300, 150, 50, 0] as readonly number[],
  COMBO_STEP_POINTS: 50,
  MAX_STREAK_BONUS: 450,
  POINTS_PER_BONUS_WORD: 75,
  GOLDEN_WORD_POINTS: 200,
} as const;

export function computeStarThresholds(wordCount: number): StarThresholds {
  const base = wordCount * SCORE_CONSTANTS.POINTS_PER_WORD;
  return {
    oneStar: base,
    twoStar: base + 420,
    threeStar: base + 780,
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
    starThresholds: computeStarThresholds(wordCount),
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

export function computeSpeedBonus(elapsedSec: number, thresholds: SpeedThresholds): number {
  const safeSec = Math.max(0, elapsedSec);
  if (safeSec <= thresholds.lightningSec) {
    const ratio = (thresholds.lightningSec - safeSec) / Math.max(1, thresholds.lightningSec);
    return Math.min(600, Math.max(500, 500 + Math.round(ratio * 100)));
  }
  if (safeSec <= thresholds.speedySec) {
    const span = Math.max(1, thresholds.speedySec - thresholds.lightningSec);
    const ratio = (safeSec - thresholds.lightningSec) / span;
    return Math.round(500 - ratio * 180);
  }
  if (safeSec <= thresholds.cozySec) {
    const span = Math.max(1, thresholds.cozySec - thresholds.speedySec);
    const ratio = (safeSec - thresholds.speedySec) / span;
    return Math.round(320 - ratio * 200);
  }
  const decay = (safeSec - thresholds.cozySec) / Math.max(1, thresholds.cozySec);
  return Math.max(0, Math.round(120 * (1 - decay)));
}

export function computeHintBonus(hintsUsed: number): number {
  const idx = Math.min(SCORE_CONSTANTS.HINT_BONUSES.length - 1, Math.max(0, Math.floor(hintsUsed)));
  return SCORE_CONSTANTS.HINT_BONUSES[idx];
}

export function computeComboPointsForHit(nextCombo: number): number {
  return nextCombo >= 2 ? (nextCombo - 1) * SCORE_CONSTANTS.COMBO_STEP_POINTS : 0;
}

export function evaluateLevelScore(params: {
  wordsFound: number;
  totalWords: number;
  elapsedSec: number;
  hintsUsed: number;
  streakPoints: number;
  bonusWordsCount: number;
  foundSecretGolden: boolean;
  thresholds: SpeedThresholds;
  starThresholds: StarThresholds;
  projectCompletion?: boolean;
}): ScoreBreakdown {
  const {
    wordsFound,
    totalWords,
    elapsedSec,
    hintsUsed,
    streakPoints,
    bonusWordsCount,
    foundSecretGolden,
    thresholds,
    starThresholds,
    projectCompletion = false,
  } = params;

  const effectiveWords = projectCompletion ? totalWords : Math.max(0, wordsFound);
  const wordScore = effectiveWords * SCORE_CONSTANTS.POINTS_PER_WORD;
  const speedBonus = computeSpeedBonus(elapsedSec, thresholds);
  const hintBonus = computeHintBonus(hintsUsed);
  const streakBonus = Math.min(SCORE_CONSTANTS.MAX_STREAK_BONUS, Math.max(0, Math.round(streakPoints)));
  const bonusWordScore = Math.max(0, bonusWordsCount) * SCORE_CONSTANTS.POINTS_PER_BONUS_WORD;
  const goldenWordScore = foundSecretGolden ? SCORE_CONSTANTS.GOLDEN_WORD_POINTS : 0;
  const totalScore =
    wordScore + speedBonus + hintBonus + streakBonus + bonusWordScore + goldenWordScore;

  let stars: 1 | 2 | 3 = 1;
  if (totalScore >= starThresholds.threeStar) {
    stars = 3;
  } else if (totalScore >= starThresholds.twoStar) {
    stars = 2;
  }

  const nextStarScore =
    stars === 1 ? starThresholds.twoStar : stars === 2 ? starThresholds.threeStar : null;
  const pointsToNextStar =
    nextStarScore !== null ? Math.max(0, nextStarScore - totalScore) : 0;

  const speedEval = evaluateSpeedAndStars(elapsedSec, thresholds);

  return {
    wordScore,
    speedBonus,
    hintBonus,
    streakBonus,
    bonusWordScore,
    goldenWordScore,
    totalScore,
    stars,
    nextStarScore,
    pointsToNextStar,
    starThresholds,
    speedTier: speedEval.tier,
    speedLabel: speedEval.label,
    speedBonusCoins: speedEval.speedBonusCoins,
  };
}

export function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
