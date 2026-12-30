import { useCallback, useEffect, useMemo, useState } from 'react';
import { generateLevelBoard } from '../game/generator';
import { getLevelById } from '../game/levels';
import { GeneratedBoard, LevelDefinition } from '../game/types';

export interface LiveWordBoardResult {
  level: LevelDefinition;
  board: GeneratedBoard;
  seed: number;
  reshuffle: () => void;
  setSeed: (nextSeed: number) => void;
}

/**
 * Live procedural board-generator hook.
 * Deterministic for any (levelId, seed) pair, supports Daily/custom seeds and instant reshuffling.
 */
export function useLiveWordBoard(levelId: number, overrideSeed?: number | null): LiveWordBoardResult {
  const [seedMap, setSeedMap] = useState<Record<number, number>>(() =>
    overrideSeed != null ? { [levelId]: overrideSeed } : {}
  );

  // Sync when an explicit overrideSeed (e.g., Daily Challenge or Friend Share Code) arrives
  useEffect(() => {
    if (overrideSeed != null) {
      setSeedMap((prev) => ({ ...prev, [levelId]: overrideSeed }));
    }
  }, [levelId, overrideSeed]);

  const level = useMemo(() => getLevelById(levelId), [levelId]);
  const seed = seedMap[levelId] ?? levelId * 104729 + 2026;

  const board = useMemo(() => generateLevelBoard(level, seed), [level, seed]);

  const reshuffle = useCallback(() => {
    setSeedMap((prev) => {
      const current = prev[levelId] ?? levelId * 104729 + 2026;
      const next = (((current * 1664525 + 1013904223) >>> 0) % 899999) + 100000;
      return { ...prev, [levelId]: next };
    });
  }, [levelId]);

  const setSeed = useCallback(
    (nextSeed: number) => {
      const safe = Math.max(1, Math.floor(Math.abs(nextSeed)) || 1);
      setSeedMap((prev) => ({ ...prev, [levelId]: safe }));
    },
    [levelId]
  );

  return { level, board, seed, reshuffle, setSeed };
}
