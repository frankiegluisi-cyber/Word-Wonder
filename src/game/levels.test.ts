import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import { generateLevelBoard } from './generator';
import { validateGeneratedBoard } from './validator';
import {
  computeSnappedCells,
  evaluateTracedSelection,
  getMatchingPrefixWords,
} from './tracing';
import { evaluateSpeedAndStars } from './difficulty';
import {
  computeNextCombo,
  formatShareCode,
  getDailyChallenge,
  parseShareCode,
} from './daily';
import {
  createDefaultSaveState,
  isLevelUnlocked,
  normalizeSaveState,
  purchaseShopItem,
  recordLevelCompletion,
  updateSettings,
} from './storage';

test('defines exactly 20 distinct themed levels with zero duplicate target words across all levels', () => {
  assert.equal(LEVELS.length, 20);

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

    assert.ok(level.bonusWords.length >= 10, `Level ${level.id} needs rich bonus word coverage`);
  }

  const level13 = LEVELS[12];
  assert.equal(level13.id, 13);
  assert.equal(level13.title, 'Wild Nature');
});

test('continuous difficulty curve ramps smoothly across Levels 1–20 without sudden jumps', () => {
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
    } else {
      assert.equal(d.gridSize, 13);
      assert.equal(d.wordCount, 12);
      assert.equal(d.tier, 'Hard');
      assert.ok(d.exactReversedCount === 4 || d.exactReversedCount === 5);
      assert.equal(d.exactReversedDiagonals, 2);
    }

    if (level.id <= 8) {
      assert.equal(d.decoyRate, 0);
    } else if (level.id === 9) {
      assert.equal(d.decoyRate, 0.05);
    } else if (level.id === 20) {
      assert.equal(d.decoyRate, 0.2);
    } else {
      assert.ok(d.decoyRate > 0.05 && d.decoyRate < 0.2);
    }

    assert.ok(d.speedThresholds.lightningSec < d.speedThresholds.speedySec);
    assert.ok(d.speedThresholds.speedySec < d.speedThresholds.cozySec);
    assert.ok(d.speedThresholds.lightningSec >= prevAvgLightning - 3);
    prevAvgLightning = d.speedThresholds.lightningSec;
  }
});

test('SOLVABILITY VALIDATOR: all 20 levels generate 100% solvable 8-way boards + valid Secret Golden Words', () => {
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

test('Daily seed challenge, share code parsing, combo streaks, and live prefix match work accurately', () => {
  const d1 = getDailyChallenge(new Date('2026-12-27T12:00:00'));
  const d2 = getDailyChallenge(new Date('2026-12-27T18:30:00'));
  assert.deepEqual(d1, d2);
  assert.ok(d1.levelId >= 1 && d1.levelId <= 20);
  assert.equal(formatShareCode(3, 316213), 'WW-S03-316213');

  assert.deepEqual(parseShareCode('WW-S03-316213', 1), { levelId: 3, seed: 316213 });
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

test('progression unlocking, backward-compatible save migration, Test Mode, and Coin Shop work cleanly', () => {
  // Simulate an older v2 save missing the newly added settings/fields
  const legacyV2 = {
    version: 2,
    coins: 135,
    unlockedUpTo: 5,
    totalWordsFound: 20,
    totalBonusWords: 4,
    levels: { 1: { completed: true, stars: 3, bestTimeSec: 44, bestBonusCount: 1, totalBonusFound: 1, plays: 2 } },
    ownedItems: ['trail-sunbeam', 'trail-cotton-candy'],
    equippedTrail: 'cotton-candy',
    equippedPaper: 'ivory-linen',
    unlockedStickers: ['sunny-sprout'],
    pinnedStickerId: 'sunny-sprout',
    settings: { soundEnabled: true, reducedMotion: false, highContrast: false, showTimer: true, unlockAllTestMode: false },
  };
  const migrated = normalizeSaveState(legacyV2);
  assert.equal(migrated.coins, 135);
  assert.equal(migrated.unlockedUpTo, 5);
  assert.equal(migrated.equippedTrail, 'cotton-candy');
  assert.equal(migrated.settings.wordsPosition, 'top');
  assert.equal(migrated.settings.readAloud, false);
  assert.equal(migrated.settings.livePrefixAssist, true);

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
    dailyDateKey: '2026-12-27',
  });
  save = completion.nextState;

  assert.equal(isLevelUnlocked(save, 4), true);
  assert.equal(save.secretWordsFound, 1);
  assert.equal(save.dailyCompletedDate, '2026-12-27');

  save = updateSettings(save, { unlockAllTestMode: true, wordsPosition: 'bottom' });
  assert.equal(isLevelUnlocked(save, 20), true);
  assert.equal(save.settings.wordsPosition, 'bottom');

  const buy = purchaseShopItem(save, 'trail-cotton-candy');
  assert.equal(buy.ok, true);
  assert.equal(buy.nextState.equippedTrail, 'cotton-candy');
});
