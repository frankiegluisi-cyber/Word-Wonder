import { DIRECTIONS, GeneratedBoard, LevelDefinition } from './types';

export interface BoardValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    wordCount: number;
    forwardHorizontalVertical: number;
    forwardDiagonals: number;
    reversedHorizontalVertical: number;
    reversedDiagonals: number;
    decoyCellsCount: number;
  };
}

/**
 * Full solvability & integrity validator for any generated board.
 * Verifies bounds, 8-way straight-line tracing, exact character match (zero illegal overlaps),
 * allowed direction rules, and continuous difficulty curve quotas.
 */
export function validateGeneratedBoard(
  board: GeneratedBoard,
  level: LevelDefinition
): BoardValidationResult {
  const errors: string[] = [];
  const n = level.difficulty.gridSize;

  if (board.gridSize !== n || board.grid.length !== n) {
    errors.push(`Expected gridSize ${n}, got ${board.gridSize} (rows=${board.grid.length})`);
  }

  for (let r = 0; r < board.grid.length; r++) {
    if (board.grid[r].length !== n) {
      errors.push(`Row ${r} has length ${board.grid[r].length}, expected ${n}`);
    }
    for (let c = 0; c < board.grid[r].length; c++) {
      const ch = board.grid[r][c];
      if (!/^[A-Z]$/.test(ch)) {
        errors.push(`Invalid cell letter "${ch}" at (${r}, ${c})`);
      }
    }
  }

  if (board.placements.length !== level.words.length) {
    errors.push(
      `Expected ${level.words.length} placed words, found ${board.placements.length}`
    );
  }

  const allowedSet = new Set(level.difficulty.allowedDirections);
  const placedWordsSet = new Set<string>();
  let forwardHorizontalVertical = 0;
  let forwardDiagonals = 0;
  let reversedHorizontalVertical = 0;
  let reversedDiagonals = 0;

  for (const placement of board.placements) {
    placedWordsSet.add(placement.word);

    if (!allowedSet.has(placement.direction)) {
      errors.push(
        `Word "${placement.word}" used disallowed direction ${placement.direction} on level ${level.id}`
      );
    }

    const vec = DIRECTIONS[placement.direction];
    if (!vec) {
      errors.push(`Word "${placement.word}" has invalid direction ${placement.direction}`);
      continue;
    }

    if (vec.isForward && !vec.isDiagonal) forwardHorizontalVertical++;
    if (vec.isForward && vec.isDiagonal) forwardDiagonals++;
    if (!vec.isForward && !vec.isDiagonal) reversedHorizontalVertical++;
    if (!vec.isForward && vec.isDiagonal) reversedDiagonals++;

    if (placement.cells.length !== placement.word.length) {
      errors.push(
        `Word "${placement.word}" cell count ${placement.cells.length} !== length ${placement.word.length}`
      );
      continue;
    }

    // Trace cell-by-cell from start along vector and confirm exact grid character match
    for (let i = 0; i < placement.word.length; i++) {
      const expectedR = placement.start.r + vec.dr * i;
      const expectedC = placement.start.c + vec.dc * i;
      const cell = placement.cells[i];

      if (cell.r !== expectedR || cell.c !== expectedC) {
        errors.push(
          `Word "${placement.word}" cell[${i}] (${cell.r},${cell.c}) does not lie along ${placement.direction} ray (${expectedR},${expectedC})`
        );
      }
      if (expectedR < 0 || expectedR >= n || expectedC < 0 || expectedC >= n) {
        errors.push(
          `Word "${placement.word}" overflows grid bounds at (${expectedR},${expectedC})`
        );
        continue;
      }
      const gridChar = board.grid[expectedR][expectedC];
      if (gridChar !== placement.word[i]) {
        errors.push(
          `Illegal overlap on "${placement.word}" at (${expectedR},${expectedC}): grid has "${gridChar}", expected "${placement.word[i]}"`
        );
      }
    }

    const lastCell = placement.cells[placement.cells.length - 1];
    if (lastCell.r !== placement.end.r || lastCell.c !== placement.end.c) {
      errors.push(`Word "${placement.word}" end coordinate mismatch`);
    }
  }

  for (const entry of level.words) {
    if (!placedWordsSet.has(entry.word)) {
      errors.push(`Target word "${entry.word}" is missing from placements`);
    }
  }

  const totalReversed = reversedHorizontalVertical + reversedDiagonals;
  if (totalReversed !== level.difficulty.exactReversedCount) {
    errors.push(
      `Expected ${level.difficulty.exactReversedCount} reversed words on level ${level.id}, got ${totalReversed}`
    );
  }
  if (reversedDiagonals !== level.difficulty.exactReversedDiagonals) {
    errors.push(
      `Expected ${level.difficulty.exactReversedDiagonals} reversed diagonals on level ${level.id}, got ${reversedDiagonals}`
    );
  }
  if (
    forwardDiagonals < level.difficulty.minForwardDiagonals ||
    forwardDiagonals > level.difficulty.maxForwardDiagonals
  ) {
    errors.push(
      `Forward diagonals ${forwardDiagonals} outside [${level.difficulty.minForwardDiagonals}, ${level.difficulty.maxForwardDiagonals}] on level ${level.id}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      wordCount: board.placements.length,
      forwardHorizontalVertical,
      forwardDiagonals,
      reversedHorizontalVertical,
      reversedDiagonals,
      decoyCellsCount: board.decoyCellsCount,
    },
  };
}
