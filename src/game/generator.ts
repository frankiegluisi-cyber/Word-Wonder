import {
  CellCoord,
  DIRECTIONS,
  DirectionKey,
  GeneratedBoard,
  LevelDefinition,
  PlacedWord,
  SecretGoldenWordPlacement,
} from './types';

/**
 * Deterministic Mulberry32 PRNG so any (levelId, seed) produces an identical board.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const FILLER_ALPHABET =
  'EEEEEEEEEEEEAAAAAAAARRRRRRRIIIIIIIOOOOOOOTTTTTTTNNNNNNSSSSSSLLLLCCCUUUDDDPPPMMMHHHGGBBFFYYWWKVXZJQ';

function pickWeightedLetter(rng: () => number): string {
  return FILLER_ALPHABET[Math.floor(rng() * FILLER_ALPHABET.length)];
}

function canPlaceWord(
  grid: (string | null)[][],
  word: string,
  startR: number,
  startC: number,
  dir: DirectionKey
): { ok: boolean; overlaps: number } {
  const n = grid.length;
  const { dr, dc } = DIRECTIONS[dir];
  const endR = startR + dr * (word.length - 1);
  const endC = startC + dc * (word.length - 1);
  if (endR < 0 || endR >= n || endC < 0 || endC >= n) {
    return { ok: false, overlaps: 0 };
  }

  let overlaps = 0;
  for (let i = 0; i < word.length; i++) {
    const r = startR + dr * i;
    const c = startC + dc * i;
    const existing = grid[r][c];
    if (existing !== null) {
      if (existing !== word[i]) {
        return { ok: false, overlaps: 0 };
      }
      overlaps++;
    }
  }
  return { ok: true, overlaps };
}

function buildDirectionPlan(level: LevelDefinition, rng: () => number): DirectionKey[][] {
  const {
    wordCount,
    minForwardDiagonals,
    maxForwardDiagonals,
    exactReversedCount,
    exactReversedDiagonals,
  } = level.difficulty;

  const forwardDiagPool: DirectionKey[] = ['SE', 'NE'];
  const reversedDiagPool: DirectionKey[] = ['NW', 'SW'];
  const reversedOrthoPool: DirectionKey[] = ['W', 'N'];

  const slots: DirectionKey[][] = [];

  for (let i = 0; i < exactReversedDiagonals; i++) {
    slots.push(shuffle(reversedDiagPool, rng));
  }

  const reversedOrthoCount = Math.max(0, exactReversedCount - exactReversedDiagonals);
  for (let i = 0; i < reversedOrthoCount; i++) {
    slots.push(shuffle(reversedOrthoPool, rng));
  }

  const remainingAfterReversed = wordCount - slots.length;
  const diagRange = Math.max(0, maxForwardDiagonals - minForwardDiagonals);
  const targetForwardDiags = Math.min(
    remainingAfterReversed,
    minForwardDiagonals + (diagRange > 0 ? Math.floor(rng() * (diagRange + 1)) : 0)
  );
  for (let i = 0; i < targetForwardDiags; i++) {
    slots.push(shuffle(forwardDiagPool, rng));
  }

  const remaining = wordCount - slots.length;
  for (let i = 0; i < remaining; i++) {
    const preferred: DirectionKey = i % 2 === 0 ? 'E' : 'S';
    const alt: DirectionKey = preferred === 'E' ? 'S' : 'E';
    slots.push([preferred, alt]);
  }

  return shuffle(slots, rng);
}

/**
 * Hides 1 optional theme-matched Secret Golden Word inside remaining open cells
 * without altering any placed target word.
 */
function tryPlaceSecretGoldenWord(
  grid: (string | null)[][],
  level: LevelDefinition,
  rng: () => number
): SecretGoldenWordPlacement | null {
  const targetSet = new Set(level.words.map((w) => w.word));
  const candidates = shuffle(
    level.bonusWords.filter((w) => w.length >= 4 && w.length <= 6 && !targetSet.has(w)),
    rng
  );
  const n = grid.length;
  const dirs = shuffle(level.difficulty.allowedDirections, rng);

  for (const word of candidates) {
    const spots: Array<{ r: number; c: number; dir: DirectionKey; score: number }> = [];
    for (const dir of dirs) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const check = canPlaceWord(grid, word, r, c, dir);
          if (check.ok && check.overlaps <= 1) {
            spots.push({
              r,
              c,
              dir,
              score: (check.overlaps === 0 ? 2 : 0.8) + rng(),
            });
          }
        }
      }
    }
    if (spots.length > 0) {
      spots.sort((a, b) => b.score - a.score);
      const chosen = spots[0];
      const { dr, dc } = DIRECTIONS[chosen.dir];
      const cells: CellCoord[] = [];
      for (let i = 0; i < word.length; i++) {
        const r = chosen.r + dr * i;
        const c = chosen.c + dc * i;
        grid[r][c] = word[i];
        cells.push({ r, c });
      }
      return {
        word,
        start: cells[0],
        end: cells[cells.length - 1],
        direction: chosen.dir,
        cells,
      };
    }
  }
  return null;
}

function tryBuildGrid(level: LevelDefinition, attemptSeed: number): GeneratedBoard | null {
  const rng = createRng(attemptSeed);
  const n = level.difficulty.gridSize;
  const grid: (string | null)[][] = Array.from({ length: n }, () =>
    Array<string | null>(n).fill(null)
  );

  const plan = buildDirectionPlan(level, rng);
  const paired = level.words.map((entry, idx) => ({
    entry,
    color: level.theme.trailPalette[idx % level.theme.trailPalette.length],
    preferredDirs: plan[idx] ?? (['E', 'S'] as DirectionKey[]),
    tiebreak: rng(),
  }));

  paired.sort((a, b) => {
    const aRev = !DIRECTIONS[a.preferredDirs[0]].isForward ? 1 : 0;
    const bRev = !DIRECTIONS[b.preferredDirs[0]].isForward ? 1 : 0;
    if (b.entry.word.length !== a.entry.word.length) {
      return b.entry.word.length - a.entry.word.length;
    }
    if (bRev !== aRev) return bRev - aRev;
    return a.tiebreak - b.tiebreak;
  });

  const placements: PlacedWord[] = [];

  for (const item of paired) {
    const { word, whisper } = item.entry;
    const candidates: Array<{ r: number; c: number; dir: DirectionKey; score: number }> = [];

    for (const dir of item.preferredDirs) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const check = canPlaceWord(grid, word, r, c, dir);
          if (check.ok) {
            const overlapBonus = check.overlaps > 0 ? Math.min(2, check.overlaps) * 1.8 : 0;
            candidates.push({ r, c, dir, score: overlapBonus + rng() * 1.4 });
          }
        }
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    candidates.sort((a, b) => b.score - a.score);
    const chosen = candidates[0];
    const { dr, dc } = DIRECTIONS[chosen.dir];
    const cells: CellCoord[] = [];
    for (let i = 0; i < word.length; i++) {
      const r = chosen.r + dr * i;
      const c = chosen.c + dc * i;
      grid[r][c] = word[i];
      cells.push({ r, c });
    }

    placements.push({
      word,
      whisper,
      start: cells[0],
      end: cells[cells.length - 1],
      direction: chosen.dir,
      cells,
      color: item.color,
    });
  }

  // Embed 1 optional theme-matched Secret Golden Word per board
  const secretGoldenWord = tryPlaceSecretGoldenWord(grid, level, rng);

  // Collect empty cells for smart decoy filler placement (2-letter look-alike prefixes)
  const emptyCoords: CellCoord[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] === null) emptyCoords.push({ r, c });
    }
  }

  let decoyCellsCount = 0;
  const decoyRate = level.difficulty.decoyRate;

  if (decoyRate > 0 && emptyCoords.length >= 2) {
    const targetDecoyCells = Math.round(emptyCoords.length * decoyRate);
    const targetPrefixes = level.words.map((w) => w.word.slice(0, 2));
    const shuffledEmpties = shuffle(emptyCoords, rng);
    const dirs = shuffle(level.difficulty.allowedDirections, rng);

    for (const startCell of shuffledEmpties) {
      if (decoyCellsCount >= targetDecoyCells) break;
      if (grid[startCell.r][startCell.c] !== null) continue;

      const prefix = targetPrefixes[Math.floor(rng() * targetPrefixes.length)];
      for (const dir of dirs) {
        const { dr, dc } = DIRECTIONS[dir];
        const r2 = startCell.r + dr;
        const c2 = startCell.c + dc;
        if (r2 >= 0 && r2 < n && c2 >= 0 && c2 < n && grid[r2][c2] === null) {
          grid[startCell.r][startCell.c] = prefix[0];
          grid[r2][c2] = prefix[1];
          decoyCellsCount += 2;
          break;
        }
      }
    }
  }

  const finalGrid: string[][] = grid.map((row) =>
    row.map((cell) => (cell !== null ? cell : pickWeightedLetter(rng)))
  );

  const orderedPlacements = level.words.map((entry) => {
    const found = placements.find((p) => p.word === entry.word);
    if (!found) {
      throw new Error(`Placement missing for ${entry.word}`);
    }
    return found;
  });

  return {
    levelId: level.id,
    seed: attemptSeed,
    gridSize: n,
    grid: finalGrid,
    placements: orderedPlacements,
    secretGoldenWord,
    decoyCellsCount,
  };
}

/**
 * Generates a guaranteed-solvable board for any of the 40 levels.
 * Keeps `seed` deterministic so replay/live-generator seeds work reproducibly.
 */
export function generateLevelBoard(level: LevelDefinition, seed: number): GeneratedBoard {
  const baseSeed = (Math.abs(Math.floor(seed)) || 1) * 2654435761 + level.id * 97;
  let firstValidWithoutGolden: GeneratedBoard | null = null;
  for (let attempt = 0; attempt < 160; attempt++) {
    const candidate = tryBuildGrid(level, (baseSeed + attempt * 7919) >>> 0);
    if (candidate) {
      if (candidate.secretGoldenWord !== null || attempt >= 120) {
        return {
          ...candidate,
          seed,
        };
      }
      if (!firstValidWithoutGolden) {
        firstValidWithoutGolden = {
          ...candidate,
          seed,
        };
      }
    }
  }
  if (firstValidWithoutGolden) {
    return firstValidWithoutGolden;
  }
  throw new Error(`Unable to pack board for Level ${level.id} (${level.title}) with seed ${seed}`);
}
