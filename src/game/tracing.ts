import { isValidBonusWord } from './dictionary';
import { CellCoord, GeneratedBoard, PlacedWord, SecretGoldenWordPlacement } from './types';

export const SECRET_GOLDEN_WORD_COINS = 25;

/**
 * Snaps an arbitrary drag from `start` to `current` cleanly onto the nearest
 * of the 8 legal straight-line compass rays (H, V, or 45-degree diagonals).
 */
export function computeSnappedCells(
  start: CellCoord,
  current: CellCoord,
  gridSize: number
): CellCoord[] {
  const dr = current.r - start.r;
  const dc = current.c - start.c;

  if (dr === 0 && dc === 0) {
    return [{ r: start.r, c: start.c }];
  }

  const angle = Math.atan2(dr, dc);
  const sector = Math.round(angle / (Math.PI / 4));
  const normalized = ((sector % 8) + 8) % 8;

  const sectorVectors: ReadonlyArray<[number, number]> = [
    [0, 1],   // 0: E
    [1, 1],   // 1: SE
    [1, 0],   // 2: S
    [1, -1],  // 3: SW
    [0, -1],  // 4: W
    [-1, -1], // 5: NW
    [-1, 0],  // 6: N
    [-1, 1],  // 7: NE
  ];

  const [stepR, stepC] = sectorVectors[normalized];
  const isDiagonal = stepR !== 0 && stepC !== 0;

  const rawSteps = isDiagonal
    ? Math.round((dr * stepR + dc * stepC) / 2)
    : Math.max(Math.abs(dr * stepR), Math.abs(dc * stepC));

  const clampedSteps = Math.max(0, rawSteps);
  const cells: CellCoord[] = [];
  for (let i = 0; i <= clampedSteps; i++) {
    const r = start.r + stepR * i;
    const c = start.c + stepC * i;
    if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) break;
    cells.push({ r, c });
  }
  return cells;
}

export function readCellsWord(grid: string[][], cells: readonly CellCoord[]): string {
  return cells.map((cell) => grid[cell.r]?.[cell.c] ?? '').join('');
}

export type SelectionOutcome =
  | { kind: 'target'; placement: PlacedWord; word: string }
  | { kind: 'already-found'; word: string }
  | { kind: 'secret-golden'; placement: SecretGoldenWordPlacement; word: string }
  | { kind: 'bonus'; word: string }
  | { kind: 'bonus-already-found'; word: string }
  | { kind: 'miss'; word: string };

function cellsMatchPath(a: readonly CellCoord[], b: readonly CellCoord[]): boolean {
  if (a.length !== b.length) return false;
  const forwardMatch = a.every((cell, idx) => cell.r === b[idx].r && cell.c === b[idx].c);
  if (forwardMatch) return true;
  const reverseMatch = a.every(
    (cell, idx) =>
      cell.r === b[b.length - 1 - idx].r && cell.c === b[b.length - 1 - idx].c
  );
  return reverseMatch;
}

/**
 * Evaluates a traced cell sequence against target words, the stage's Secret Golden Word,
 * and the bonus dictionary.
 */
export function evaluateTracedSelection(params: {
  board: GeneratedBoard;
  cells: readonly CellCoord[];
  foundTargetWords: ReadonlySet<string>;
  foundBonusWords: ReadonlySet<string>;
  secretGoldenFound?: boolean;
  levelBonusWords: readonly string[];
}): SelectionOutcome {
  const {
    board,
    cells,
    foundTargetWords,
    foundBonusWords,
    secretGoldenFound = false,
    levelBonusWords,
  } = params;

  const forwardStr = readCellsWord(board.grid, cells);
  if (cells.length < 2) {
    return { kind: 'miss', word: forwardStr };
  }

  // 1. Exact path match against target placements
  for (const placement of board.placements) {
    if (cellsMatchPath(cells, placement.cells)) {
      if (foundTargetWords.has(placement.word)) {
        return { kind: 'already-found', word: placement.word };
      }
      return { kind: 'target', placement, word: placement.word };
    }
  }

  const reversedStr = forwardStr.split('').reverse().join('');

  // Verbatim target match along ray
  for (const placement of board.placements) {
    if (placement.word === forwardStr || placement.word === reversedStr) {
      if (foundTargetWords.has(placement.word)) {
        return { kind: 'already-found', word: placement.word };
      }
      return { kind: 'target', placement, word: placement.word };
    }
  }

  // 2. Secret Golden Word check (+25 coins!)
  if (board.secretGoldenWord) {
    const sg = board.secretGoldenWord;
    if (
      cellsMatchPath(cells, sg.cells) ||
      sg.word === forwardStr ||
      sg.word === reversedStr
    ) {
      if (secretGoldenFound || foundBonusWords.has(sg.word)) {
        return { kind: 'bonus-already-found', word: sg.word };
      }
      return { kind: 'secret-golden', placement: sg, word: sg.word };
    }
  }

  // 3. Regular bonus word dictionary (minimum 3 letters)
  if (cells.length >= 3) {
    const candidates = [forwardStr, reversedStr];
    for (const candidate of candidates) {
      if (isValidBonusWord(candidate, levelBonusWords)) {
        if (foundBonusWords.has(candidate)) {
          return { kind: 'bonus-already-found', word: candidate };
        }
        return { kind: 'bonus', word: candidate };
      }
    }
  }

  return { kind: 'miss', word: forwardStr };
}

/**
 * Returns unfound target words matching a 1-or-2 letter dragged prefix for Live Prefix Assist.
 */
export function getMatchingPrefixWords(
  prefix: string,
  unfoundWords: readonly string[]
): Set<string> {
  const result = new Set<string>();
  const clean = prefix.trim().toUpperCase();
  if (clean.length < 1 || clean.length > 3) return result;
  for (const w of unfoundWords) {
    if (w.startsWith(clean)) {
      result.add(w);
    }
  }
  return result;
}
