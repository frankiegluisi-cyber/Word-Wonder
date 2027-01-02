import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LEVEL_CHAPTERS, STAR_MILESTONE_CHESTS } from './levels';
import { generateLevelBoard } from './generator';
import { validateGeneratedBoard } from './validator';
import {
  computeSnappedCells,
  evaluateTracedSelection,
  getMatchingPrefixWords,
} from './tracing';
import {
  computeComboPointsForHit,
  computeHintBonus,
  computeSpeedBonus,
  evaluateLevelScore,
  evaluateSpeedAndStars,
} from './difficulty';
import {
  computeNextCombo,
  formatCountdown,
  formatShareCode,
  getDailyChallenge,
  getHourlyChallenge,
  getMsUntilNextHour,
  parseShareCode,
} from './daily';
import {
  getDailyLeaderboard,
  getGlobalLeaderboard,
  getLevelLeaderboard,
} from './leaderboard';
import {
  ACTIVE_SHOP_TABS,
  getAffordableUnownedCount,
  getAffordableUnownedItems,
  getChapterPaperTheme,
  SHOP_ITEMS,
} from './shop';
import {
  claimMilestoneChest,
  createDefaultSaveState,
  equipShopItem,
  getTotalScore,
  getTotalStars,
  isLevelUnlocked,
  normalizeSaveState,
  purchaseShopItem,
  recordLevelCompletion,
  updatePlayerProfile,
  updateSettings,
} from './storage';

test('defines exactly 40 distinct themed levels across 8 chapters with zero duplicate target words', () => {
  assert.equal(LEVELS.length, 40);
  assert.equal(LEVEL_CHAPTERS.length, 8);
  assert.equal(
    LEVEL_CHAPTERS.reduce((sum, ch) => sum + ch.maxStars, 0),
    LEVELS.length * 3
  );
  for (const chestId of ['chest-75', 'chest-95', 'chest-115']) {
    assert.ok(
      STAR_MILESTONE_CHESTS.some((c) => c.id === chestId),
      `Missing milestone chest ${chestId}`
    );
  }

  const ids = new Set<number>();
  const titles = new Set<string>();
  const seenWords = new Map<string, number>();

  for (const level of LEVELS) {
    assert.ok(!ids.has(level.id), `Duplicate level id ${level.id}`);
    ids.add(level.id);

    assert.ok(!titles.has(level.title), `Duplicate level title ${level.title}`);
    titles.add(level.title);

    assert.equal(
      level.words.length,
      level.difficulty.wordCount,
      `Level ${level.id} word count mismatch`
    );

    for (const entry of level.words) {
      assert.match(entry.word, /^[A-Z]{4,11}$/, `Invalid target word ${entry.word}`);
      assert.ok(entry.whisper.trim().length >= 12, `Whisper clue too short for ${entry.word}`);
      assert.ok(
        !seenWords.has(entry.word),
        `Duplicate target word "${entry.word}" in Level ${level.id} (already in Level ${seenWords.get(entry.word)})`
      );
      seenWords.set(entry.word, level.id);
    }

    assert.ok(level.bonusWords.length >= 12, `Level ${level.id} needs rich bonus word coverage`);
  }

  assert.equal(LEVELS[12].id, 13);
  assert.equal(LEVELS[12].title, 'Wild Nature');

  // Verify fixed whisper typos
  assert.equal(
    LEVELS[1].words.find((w) => w.word === 'DINER')?.whisper,
    'Checkered booths, chrome counters, and warm neon glow.'
  );
  assert.equal(
    LEVELS[5].words.find((w) => w.word === 'SNAIL')?.whisper,
    'An unhurried traveler carrying its spiral cottage.'
  );
  assert.equal(
    LEVELS[14].words.find((w) => w.word === 'LOBSTER')?.whisper,
    'An armored reef-crawler peering out from rocky caves.'
  );
});

test('continuous difficulty curve ramps smoothly across Levels 1–40 without sudden jumps', () => {
  let prevAvgLightning = 0;

  for (const level of LEVELS) {
    const d = level.difficulty;
    if (level.id <= 6) {
      assert.equal(d.gridSize, 10);
      assert.equal(d.wordCount, 10);
      assert.equal(d.exactReversedCount, 0);
      assert.equal(d.tier, 'Easy-Medium');
    } else if (level.id <= 12) {
      assert.equal(d.gridSize, 11);
      assert.equal(d.wordCount, 11);
      assert.equal(d.tier, 'Medium');
      if (level.id <= 10) {
        assert.equal(d.exactReversedCount, 0);
      } else {
        assert.equal(d.exactReversedCount, 1);
        assert.equal(d.exactReversedDiagonals, 0);
      }
    } else if (level.id <= 16) {
      assert.equal(d.gridSize, 12);
      assert.equal(d.wordCount, 12);
      assert.equal(d.tier, 'Medium-Hard');
      assert.ok(d.exactReversedCount === 2 || d.exactReversedCount === 3);
      assert.equal(d.exactReversedDiagonals, 1);
    } else if (level.id <= 20) {
      assert.equal(d.gridSize, 13);
      assert.equal(d.wordCount, 12);
      assert.equal(d.tier, 'Hard');
      assert.ok(d.exactReversedCount === 4 || d.exactReversedCount === 5);
      assert.equal(d.exactReversedDiagonals, 2);
    } else if (level.id <= 25) {
      assert.equal(d.gridSize, 13);
      assert.equal(d.wordCount, 12);
      assert.equal(d.tier, 'Hard');
      assert.equal(d.exactReversedCount, 5);
      assert.equal(d.exactReversedDiagonals, 2);
      assert.ok(d.decoyRate >= 0.21 && d.decoyRate <= 0.23);
    } else if (level.id <= 30) {
      assert.equal(d.gridSize, 14);
      assert.equal(d.wordCount, 13);
      assert.equal(d.tier, 'Expert');
      assert.ok(d.exactReversedCount === 5 || d.exactReversedCount === 6);
      assert.equal(d.exactReversedDiagonals, 2);
      assert.ok(d.decoyRate > 0.23 && d.decoyRate <= 0.25);
    } else if (level.id <= 35) {
      assert.equal(d.gridSize, 14);
      assert.equal(d.wordCount, 13);
      assert.equal(d.tier, 'Expert');
      assert.equal(d.exactReversedCount, 6);
      assert.equal(d.exactReversedDiagonals, 3);
      assert.ok(d.decoyRate > 0.25 && d.decoyRate <= 0.27);
    } else {
      assert.equal(d.gridSize, 14);
      assert.equal(d.wordCount, 14);
      assert.equal(d.tier, 'Master');
      assert.ok(d.exactReversedCount === 6 || d.exactReversedCount === 7);
      assert.equal(d.exactReversedDiagonals, 3);
      assert.ok(d.decoyRate > 0.27 && d.decoyRate <= 0.3);
    }

    if (level.id <= 8) {
      assert.equal(d.decoyRate, 0);
    } else if (level.id === 9) {
      assert.equal(d.decoyRate, 0.05);
    } else if (level.id === 20) {
      assert.equal(d.decoyRate, 0.2);
    } else if (level.id < 20) {
      assert.ok(d.decoyRate > 0.05 && d.decoyRate < 0.2);
    }

    assert.ok(d.speedThresholds.lightningSec < d.speedThresholds.speedySec);
    assert.ok(d.speedThresholds.speedySec < d.speedThresholds.cozySec);
    assert.ok(
      d.speedThresholds.lightningSec >= prevAvgLightning - 3,
      `Level ${level.id} lightningSec ${d.speedThresholds.lightningSec} dropped below ${prevAvgLightning - 3}`
    );
    prevAvgLightning = d.speedThresholds.lightningSec;
  }
});

test('SOLVABILITY VALIDATOR: all 40 levels generate 100% solvable 8-way boards + valid Secret Golden Words', () => {
  const testSeeds = [101, 2026, 7777];

  for (const level of LEVELS) {
    for (const seed of testSeeds) {
      const board = generateLevelBoard(level, seed);
      const report = validateGeneratedBoard(board, level);

      assert.equal(
        report.valid,
        true,
        `Level ${level.id} (${level.title}) failed validation on seed ${seed}: ${report.errors.join('; ')}`
      );

      if (seed === 101) {
        const repeat = generateLevelBoard(level, seed);
        assert.deepEqual(repeat.grid, board.grid);
      }

      for (const placement of board.placements) {
        const snapped = computeSnappedCells(placement.start, placement.end, board.gridSize);
        assert.deepEqual(
          snapped,
          placement.cells,
          `Tracing snap mismatch for "${placement.word}" (${placement.direction}) on Level ${level.id}`
        );

        const outcome = evaluateTracedSelection({
          board,
          cells: snapped,
          foundTargetWords: new Set(),
          foundBonusWords: new Set(),
          levelBonusWords: level.bonusWords,
        });
        assert.equal(outcome.kind, 'target');
        if (outcome.kind === 'target') {
          assert.equal(outcome.word, placement.word);
        }
      }

      // Secret Golden Word must be embedded cleanly and detectable
      assert.ok(
        board.secretGoldenWord !== null,
        `Expected a Secret Golden Word on Level ${level.id} seed ${seed}`
      );
      if (board.secretGoldenWord) {
        const sgSnapped = computeSnappedCells(
          board.secretGoldenWord.start,
          board.secretGoldenWord.end,
          board.gridSize
        );
        assert.deepEqual(sgSnapped, board.secretGoldenWord.cells);
        const sgOutcome = evaluateTracedSelection({
          board,
          cells: sgSnapped,
          foundTargetWords: new Set(),
          foundBonusWords: new Set(),
          secretGoldenFound: false,
          levelBonusWords: level.bonusWords,
        });
        assert.equal(sgOutcome.kind, 'secret-golden');
      }
    }
  }
});

test('Hourly seed challenge, countdown bounds, share code parsing, combo streaks, and live prefix match work accurately', () => {
  const h1 = getDailyChallenge(new Date('2026-12-27T12:05:00'));
  const h2 = getDailyChallenge(new Date('2026-12-27T12:45:00'));
  const hNext = getDailyChallenge(new Date('2026-12-27T13:05:00'));
  assert.deepEqual(h1, h2);
  assert.deepEqual(getHourlyChallenge(new Date('2026-12-27T12:20:00')), h1);
  assert.equal(h1.dateKey, '2026-12-27-12');
  assert.equal(hNext.dateKey, '2026-12-27-13');
  assert.notEqual(h1.seed, hNext.seed);
  assert.ok(h1.levelId >= 1 && h1.levelId <= LEVELS.length);
  assert.ok(hNext.levelId >= 1 && hNext.levelId <= LEVELS.length);

  for (const ts of [
    '2026-12-27T12:00:00',
    '2026-12-27T12:30:15',
    '2026-12-27T12:59:59',
    '2026-12-27T23:59:59.500',
  ]) {
    const ms = getMsUntilNextHour(new Date(ts));
    assert.ok(ms > 0 && ms <= 3_600_000, `Expected (0, 3600000] for ${ts}, got ${ms}`);
  }
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(65_000), '01:05');
  assert.equal(formatCountdown(3_599_000), '59:59');

  assert.equal(formatShareCode(3, 316213), 'WW-S03-316213');

  assert.deepEqual(parseShareCode('WW-S03-316213', 1), { levelId: 3, seed: 316213 });
  assert.deepEqual(parseShareCode('WW-S40-316213', 1), { levelId: 40, seed: 316213 });
  assert.deepEqual(parseShareCode('#316213', 5), { levelId: 5, seed: 316213 });
  assert.equal(parseShareCode('not-a-seed', 1), null);

  // Combo streak within 8s window
  const c1 = computeNextCombo(null, 1000, 1);
  assert.equal(c1.nextCombo, 1);
  const c2 = computeNextCombo(1000, 6500, 1);
  assert.equal(c2.nextCombo, 2);
  assert.equal(c2.comboBonusCoins, 4);
  const c3 = computeNextCombo(6500, 11000, 2);
  assert.equal(c3.nextCombo, 3);
  assert.equal(c3.comboBonusCoins, 8);
  const cExpired = computeNextCombo(11000, 22000, 3);
  assert.equal(cExpired.nextCombo, 1);

  // Live first-letter highlight match
  const matched = getMatchingPrefixWords('CA', ['CAKE', 'CALM', 'TART', 'COOKIE']);
  assert.equal(matched.has('CAKE'), true);
  assert.equal(matched.has('CALM'), true);
  assert.equal(matched.has('COOKIE'), false);
});

test('progression unlocking, backward-compatible save migration, Test Mode, and expanded Coin Shop work cleanly', () => {
  // Simulate an older v2 save preserving legacy owned items, paper, stickers, and dailyRuns
  const legacyV2 = {
    version: 2,
    coins: 135,
    unlockedUpTo: 5,
    totalWordsFound: 20,
    totalBonusWords: 4,
    levels: { 1: { completed: true, stars: 3, bestTimeSec: 44, bestBonusCount: 1, totalBonusFound: 1, plays: 2 } },
    ownedItems: ['trail-sunbeam', 'trail-cotton-candy', 'paper-warm-parchment', 'sticker-teacup-cat'],
    equippedTrail: 'cotton-candy',
    equippedPaper: 'warm-parchment',
    unlockedStickers: ['sunny-sprout', 'teacup-cat'],
    pinnedStickerId: 'teacup-cat',
    dailyRuns: {
      '2026-12-20': {
        dateKey: '2026-12-20',
        levelId: 2,
        seed: 222222,
        score: 1850,
        stars: 3,
        elapsedSec: 50,
        hintsUsed: 0,
        bonusCount: 1,
        maxCombo: 2,
        completedAt: '2026-12-20T12:00:00.000Z',
      },
    },
    settings: { soundEnabled: true, reducedMotion: false, highContrast: false, showTimer: true, unlockAllTestMode: false },
  };
  const migrated = normalizeSaveState(legacyV2);
  assert.equal(migrated.coins, 135);
  assert.equal(migrated.unlockedUpTo, 5);
  assert.equal(migrated.equippedTrail, 'cotton-candy');
  assert.equal(migrated.equippedPaper, 'warm-parchment');
  assert.equal(migrated.equippedTileSkin, 'classic-ink');
  assert.equal(migrated.equippedVictoryFx, 'storybook-confetti');
  assert.equal(migrated.equippedMusic, 'cozy-acoustic');
  assert.equal(migrated.equippedSfxPack, 'storybook-chime');
  assert.equal(migrated.equippedCompanion, 'penguins-duo');
  assert.equal(migrated.equippedCompanionStyle, 'theme-igloo');
  assert.equal(migrated.ownedItems.includes('paper-warm-parchment'), true);
  assert.equal(migrated.ownedItems.includes('sticker-teacup-cat'), true);
  assert.equal(migrated.ownedItems.includes('tile-classic-ink'), true);
  assert.equal(migrated.ownedItems.includes('fx-storybook-confetti'), true);
  assert.equal(migrated.ownedItems.includes('companion-penguins-duo'), true);
  assert.equal(migrated.ownedItems.includes('companion-style-theme-igloo'), true);
  assert.equal(migrated.ownedItems.includes('music-cozy-acoustic'), true);
  assert.equal(migrated.ownedItems.includes('sfx-storybook-chime'), true);
  assert.equal(migrated.unlockedStickers.includes('teacup-cat'), true);
  assert.equal(migrated.pinnedStickerId, 'teacup-cat');
  assert.equal(migrated.dailyRuns['2026-12-20']?.score, 1850);
  assert.equal(migrated.settings.wordsPosition, 'top');
  assert.equal(migrated.settings.readAloud, false);
  assert.equal(migrated.settings.livePrefixAssist, true);
  assert.equal(migrated.settings.musicEnabled, true);
  assert.equal(migrated.settings.sfxEnabled, true);
  assert.equal(migrated.settings.companionsEnabled, true);

  // Corrupted cosmetic IDs fall back cleanly to valid defaults
  const sanitized = normalizeSaveState({
    ...legacyV2,
    equippedTrail: 'bogus-trail',
    equippedPaper: 'bogus-paper',
    equippedMusic: 'bogus-track',
    equippedSfxPack: 'bogus-sfx',
    equippedCompanion: 'bogus-companion',
    equippedCompanionStyle: 'bogus-style',
  });
  assert.equal(sanitized.equippedTrail, 'sunbeam');
  assert.equal(sanitized.equippedPaper, 'ivory-linen');
  assert.equal(sanitized.equippedMusic, 'cozy-acoustic');
  assert.equal(sanitized.equippedSfxPack, 'storybook-chime');
  assert.equal(sanitized.equippedCompanion, 'penguins-duo');
  assert.equal(sanitized.equippedCompanionStyle, 'theme-igloo');

  // All 8 chapters return distinct high-readability paper themes
  const paperBgs = new Set<string>();
  for (let ch = 1; ch <= 8; ch++) {
    const theme = getChapterPaperTheme(ch);
    assert.ok(theme.boardBg.startsWith('#'));
    assert.ok(theme.boardBorder.startsWith('#'));
    paperBgs.add(theme.boardBg);
  }
  assert.equal(paperBgs.size, 8);

  let save = createDefaultSaveState();
  assert.equal(isLevelUnlocked(save, 3), true);
  assert.equal(isLevelUnlocked(save, 4), false);

  const speedEval = evaluateSpeedAndStars(42, LEVELS[2].difficulty.speedThresholds);
  const completion = recordLevelCompletion(save, {
    levelId: 3,
    elapsedSec: 42,
    stars: speedEval.stars,
    speedTier: speedEval.tier,
    wordsCount: 10,
    bonusCount: 2,
    coinsEarned: 80,
    foundSecretGolden: true,
    dailyDateKey: '2026-12-27-12',
  });
  save = completion.nextState;

  assert.equal(isLevelUnlocked(save, 4), true);
  assert.equal(save.secretWordsFound, 1);
  assert.equal(save.dailyCompletedDate, '2026-12-27-12');
  assert.equal(save.hourlyCompletedSlots?.includes('2026-12-27-12'), true);

  // Level 20 awards aurora-owl and unlocks 21; Level 40 awards lexicon-crown and caps at 40
  const clear20 = recordLevelCompletion(save, {
    levelId: 20,
    elapsedSec: 80,
    stars: 3,
    speedTier: 'lightning',
    wordsCount: 12,
    bonusCount: 0,
    coinsEarned: 120,
  });
  assert.equal(clear20.nextState.unlockedUpTo, 21);
  assert.equal(clear20.nextState.unlockedStickers.includes('aurora-owl'), true);

  const clear40 = recordLevelCompletion(clear20.nextState, {
    levelId: 40,
    elapsedSec: 120,
    stars: 3,
    speedTier: 'speedy',
    wordsCount: 14,
    bonusCount: 0,
    coinsEarned: 200,
  });
  assert.equal(clear40.nextState.unlockedUpTo, 40);
  assert.equal(clear40.nextState.unlockedStickers.includes('lexicon-crown'), true);

  save = updateSettings(save, { unlockAllTestMode: true, wordsPosition: 'bottom' });
  assert.equal(isLevelUnlocked(save, 40), true);
  assert.equal(save.settings.wordsPosition, 'bottom');

  const buy = purchaseShopItem(save, 'trail-cotton-candy');
  assert.equal(buy.ok, true);
  assert.equal(buy.nextState.equippedTrail, 'cotton-candy');

  // Zero % symbols and zero 'paper'/'sticker' items anywhere in active shop
  assert.equal((ACTIVE_SHOP_TABS as readonly string[]).includes('paper'), false);
  assert.equal((ACTIVE_SHOP_TABS as readonly string[]).includes('sticker'), false);
  for (const item of SHOP_ITEMS) {
    assert.ok(item.kind !== 'paper' && item.kind !== 'sticker', `Legacy item in SHOP_ITEMS: ${item.id}`);
    assert.ok(!item.name.includes('%'), `Unexpected % in shop item name: ${item.name}`);
    assert.ok(
      !item.description.includes('%'),
      `Unexpected % in shop item description: ${item.description}`
    );
  }

  // Affordable unowned count & purchasing/equipping tile, fx, companion, style, music, and sfx cosmetics
  const richSave: typeof save = { ...createDefaultSaveState(), coins: 600 };
  const initialAffordableItems = getAffordableUnownedItems(richSave);
  assert.ok(initialAffordableItems.length > 0);
  assert.equal(
    initialAffordableItems.every((i) => i.kind !== 'paper' && i.kind !== 'sticker'),
    true
  );
  const initialAffordable = getAffordableUnownedCount(richSave);

  const poorSave: typeof save = { ...createDefaultSaveState(), coins: 0 };
  assert.equal(getAffordableUnownedCount(poorSave), 0);

  const buyTile = purchaseShopItem(richSave, 'tile-honey-stamp');
  assert.equal(buyTile.ok, true);
  assert.equal(buyTile.nextState.equippedTileSkin, 'honey-stamp');
  assert.ok(buyTile.nextState.ownedItems.includes('tile-honey-stamp'));
  assert.equal(buyTile.nextState.coins, 490);

  const buyFx = purchaseShopItem(buyTile.nextState, 'fx-lantern-glow');
  assert.equal(buyFx.ok, true);
  assert.equal(buyFx.nextState.equippedVictoryFx, 'lantern-glow');
  assert.ok(buyFx.nextState.ownedItems.includes('fx-lantern-glow'));
  assert.ok(getAffordableUnownedCount(buyFx.nextState) < initialAffordable);

  const buyCompanion = purchaseShopItem(buyFx.nextState, 'companion-zookeeper-t');
  assert.equal(buyCompanion.ok, true);
  assert.equal(buyCompanion.nextState.equippedCompanion, 'zookeeper-t');

  const buyStyle = purchaseShopItem(buyCompanion.nextState, 'companion-style-scarf-berry');
  assert.equal(buyStyle.ok, true);
  assert.equal(buyStyle.nextState.equippedCompanionStyle, 'scarf-berry');

  const buyMusic = purchaseShopItem(buyStyle.nextState, 'music-starlight-lofi');
  assert.equal(buyMusic.ok, true);
  assert.equal(buyMusic.nextState.equippedMusic, 'starlight-lofi');

  const buySfx = purchaseShopItem({ ...buyMusic.nextState, coins: 200 }, 'sfx-crystal-harp');
  assert.equal(buySfx.ok, true);
  assert.equal(buySfx.nextState.equippedSfxPack, 'crystal-harp');

  const switchedBack = equipShopItem(buySfx.nextState, 'tile-classic-ink');
  assert.equal(switchedBack.equippedTileSkin, 'classic-ink');
  const switchedFxBack = equipShopItem(switchedBack, 'fx-storybook-confetti');
  assert.equal(switchedFxBack.equippedVictoryFx, 'storybook-confetti');
});

test('3-star scoring formula: hint tiers, monotonic speed bonus, combo cap, and 1/2/3 star thresholds', () => {
  const lvl1 = LEVELS[0];
  const { speedThresholds, starThresholds, wordCount } = lvl1.difficulty;

  assert.equal(starThresholds.oneStar, 1000);
  assert.equal(starThresholds.twoStar, 1420);
  assert.equal(starThresholds.threeStar, 1780);

  // Hint bonus tiers: 0 -> 300, 1 -> 150, 2 -> 50, 3+ -> 0
  assert.equal(computeHintBonus(0), 300);
  assert.equal(computeHintBonus(1), 150);
  assert.equal(computeHintBonus(2), 50);
  assert.equal(computeHintBonus(3), 0);
  assert.equal(computeHintBonus(7), 0);

  // Speed bonus is monotonic decreasing with elapsedSec
  const fastSpeed = computeSpeedBonus(15, speedThresholds);
  const midSpeed = computeSpeedBonus(speedThresholds.speedySec, speedThresholds);
  const slowSpeed = computeSpeedBonus(speedThresholds.cozySec * 3, speedThresholds);
  assert.ok(fastSpeed >= 500 && fastSpeed <= 600);
  assert.ok(midSpeed < fastSpeed && midSpeed >= 300);
  assert.equal(slowSpeed, 0);

  // Slow + 3 hints -> 1 star floor
  const oneStarRun = evaluateLevelScore({
    wordsFound: wordCount,
    totalWords: wordCount,
    elapsedSec: speedThresholds.cozySec * 3,
    hintsUsed: 3,
    streakPoints: 0,
    bonusWordsCount: 0,
    foundSecretGolden: false,
    thresholds: speedThresholds,
    starThresholds,
  });
  assert.equal(oneStarRun.stars, 1);
  assert.equal(oneStarRun.totalScore, 1000);
  assert.equal(oneStarRun.nextStarScore, 1420);
  assert.equal(oneStarRun.pointsToNextStar, 420);

  // Speedy + 1 hint + 2x combo -> 2 stars
  const twoStarRun = evaluateLevelScore({
    wordsFound: wordCount,
    totalWords: wordCount,
    elapsedSec: speedThresholds.speedySec,
    hintsUsed: 1,
    streakPoints: computeComboPointsForHit(2),
    bonusWordsCount: 0,
    foundSecretGolden: false,
    thresholds: speedThresholds,
    starThresholds,
  });
  assert.equal(twoStarRun.stars, 2);

  // Lightning + 0 hints -> 3 stars (>= 1780)
  const threeStarRun = evaluateLevelScore({
    wordsFound: wordCount,
    totalWords: wordCount,
    elapsedSec: Math.max(10, speedThresholds.lightningSec - 5),
    hintsUsed: 0,
    streakPoints: 150,
    bonusWordsCount: 1,
    foundSecretGolden: true,
    thresholds: speedThresholds,
    starThresholds,
  });
  assert.equal(threeStarRun.stars, 3);
  assert.equal(threeStarRun.nextStarScore, null);
  assert.equal(threeStarRun.pointsToNextStar, 0);
});

test('Milestone chests and Leaderboard ranking/persistence (Global, Per-Stage, Daily, Profile)', () => {
  let save = createDefaultSaveState();

  // Locked chest cannot be claimed
  const lockedClaim = claimMilestoneChest(save, 'chest-12');
  assert.equal(lockedClaim.ok, false);

  // Update player profile
  save = updatePlayerProfile(save, { displayName: 'Nova Wordsmith', avatarEmoji: '🦉' });
  assert.equal(save.playerProfile.displayName, 'Nova Wordsmith');
  assert.equal(save.playerProfile.avatarEmoji, '🦉');

  // Record high-score 3-star runs across 4 levels (12 stars)
  for (let id = 1; id <= 4; id++) {
    const res = recordLevelCompletion(save, {
      levelId: id,
      elapsedSec: 25,
      stars: 3,
      speedTier: 'lightning',
      wordsCount: 10,
      bonusCount: 2,
      coinsEarned: 75,
      score: 2150,
      hintsUsed: 0,
      maxCombo: 4,
      seed: 123456,
    });
    save = res.nextState;
  }

  assert.equal(getTotalStars(save), 12);
  assert.equal(getTotalScore(save), 8600);

  // Now chest-12 is unlockable once
  const firstClaim = claimMilestoneChest(save, 'chest-12');
  assert.equal(firstClaim.ok, true);
  assert.equal(firstClaim.coinsAwarded, 75);
  save = firstClaim.nextState;
  const dupClaim = claimMilestoneChest(save, 'chest-12');
  assert.equal(dupClaim.ok, false);

  // Global leaderboard includes player with updated name & rank
  const globalLb = getGlobalLeaderboard(save);
  const playerGlobal = globalLb.entries.find((e) => e.isPlayer);
  assert.ok(playerGlobal);
  assert.equal(playerGlobal.displayName, 'Nova Wordsmith');
  assert.equal(playerGlobal.totalStars, 12);
  assert.ok(globalLb.playerRank !== null && globalLb.playerRank < globalLb.totalEntries);

  // Per-stage leaderboard ranks player near the top with 2150 pts
  const stageLb = getLevelLeaderboard(save, 1);
  assert.ok(stageLb.playerRank !== null);
  assert.equal(stageLb.entries[stageLb.playerRank - 1].isPlayer, true);

  // Daily challenge persistence & leaderboard
  const daily = getDailyChallenge(new Date('2026-12-30T10:00:00'));
  const dailyCompletion = recordLevelCompletion(save, {
    levelId: daily.levelId,
    elapsedSec: 32,
    stars: 3,
    speedTier: 'lightning',
    wordsCount: 10,
    bonusCount: 1,
    coinsEarned: 100,
    dailyDateKey: daily.dateKey,
    score: 2040,
    hintsUsed: 0,
    maxCombo: 3,
    seed: daily.seed,
  });
  save = dailyCompletion.nextState;
  assert.ok(save.dailyRuns[daily.dateKey]);
  const dailyLb = getDailyLeaderboard(save, daily);
  assert.ok(dailyLb.playerRank !== null);

  // Round-trip normalizeSaveState preserves new fields cleanly
  const roundTrip = normalizeSaveState(JSON.parse(JSON.stringify(save)));
  assert.equal(roundTrip.playerProfile.displayName, 'Nova Wordsmith');
  assert.equal(roundTrip.claimedMilestoneChests.includes('chest-12'), true);
  assert.equal(roundTrip.dailyRuns[daily.dateKey].score, 2040);
});
