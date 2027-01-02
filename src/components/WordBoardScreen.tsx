import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Lightbulb,
  Pause,
  RefreshCw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  cancelSpeechSafely,
  playBonusWord,
  playCoinClink,
  playComboMilestone,
  playSecretGoldenWord,
  playStageClearFanfare,
  playTraceStep,
  playUiTap,
  playWhisperChime,
  playWordFound,
  playWrongSwipe,
  speakWordSafely,
} from '../game/audio';
import {
  COMBO_WINDOW_MS,
  computeNextCombo,
  DAILY_BONUS_COINS,
  formatShareCode,
} from '../game/daily';
import {
  computeComboPointsForHit,
  evaluateLevelScore,
  formatDuration,
} from '../game/difficulty';
import { getChapterPaperTheme, TILE_SKINS, TRAIL_STYLES, WHISPER_PEEK_COST } from '../game/shop';
import {
  computeSnappedCells,
  evaluateTracedSelection,
  getMatchingPrefixWords,
  readCellsWord,
  SECRET_GOLDEN_WORD_COINS,
} from '../game/tracing';
import {
  CellCoord,
  DIRECTIONS,
  PlacedWord,
  SaveStateV2,
  ScoreBreakdown,
  SpeedTierId,
} from '../game/types';
import { useLiveWordBoard } from '../hooks/useLiveWordBoard';
import { CompanionStage } from './CompanionStage';
import { ParticleCanvas, ParticleCanvasHandle } from './ParticleCanvas';
import { ThemeCornerMotif } from './ThemeCornerMotif';

export interface StageCompletionPayload {
  levelId: number;
  seed: number;
  elapsedSec: number;
  stars: 1 | 2 | 3;
  speedTier: SpeedTierId;
  speedLabel: string;
  wordsCount: number;
  bonusWords: string[];
  secretGoldenWord: string | null;
  maxCombo: number;
  comboBonusCoins: number;
  dailyBonusCoins: number;
  isDailyChallenge: boolean;
  baseCoins: number;
  speedCoins: number;
  bonusCoins: number;
  firstClearCoins: number;
  totalCoins: number;
  hintsUsed: number;
  streakPoints: number;
  scoreBreakdown: ScoreBreakdown;
  isNewBestScore?: boolean;
  stageRank?: number | null;
}

interface WordBoardScreenProps {
  levelId: number;
  overrideSeed?: number | null;
  isDailyChallenge?: boolean;
  dailyAlreadyCompleted?: boolean;
  save: SaveStateV2;
  isPaused: boolean;
  onPauseToggle: () => void;
  onToggleSound: () => void;
  onBackToMap: () => void;
  onSpendCoins: (amount: number) => boolean;
  onAwardLiveCoins: (amount: number) => void;
  onCompleteStage: (payload: StageCompletionPayload) => void;
  onOpenSeedShare: (seed: number, levelId: number) => void;
  reshuffleNonce: number;
}

interface ActiveSmartHint {
  word: string;
  whisper: string;
  directionLabel: string;
  startCell: CellCoord;
  secondCell: CellCoord | null;
  /** 1 = pulse first letter + whisper; 2 = Direction Peek (also pulse second letter) */
  stage: 1 | 2;
}

interface WrongSwipeFlash {
  id: number;
  start: CellCoord;
  end: CellCoord;
}

interface FlyingOrb {
  id: number;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  color: string;
}

interface FlyingCoin {
  id: number;
  sx: number;
  sy: number;
  mx: number;
  my: number;
  ex: number;
  ey: number;
  delayMs: number;
}

interface RecentPop {
  id: number;
  word: string;
  combo: number;
  cellIndexMap: Map<string, number>;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'word' | 'bonus' | 'golden' | 'whisper' | 'combo' | 'info';
}

export function WordBoardScreen({
  levelId,
  overrideSeed = null,
  isDailyChallenge = false,
  dailyAlreadyCompleted = false,
  save,
  isPaused,
  onPauseToggle,
  onToggleSound,
  onBackToMap,
  onSpendCoins,
  onAwardLiveCoins,
  onCompleteStage,
  onOpenSeedShare,
  reshuffleNonce,
}: WordBoardScreenProps) {
  const trailSvgId = useId().replace(/:/g, '');
  const { level, board, seed, reshuffle } = useLiveWordBoard(levelId, overrideSeed);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [foundBonusWords, setFoundBonusWords] = useState<string[]>([]);
  const [secretGoldenFound, setSecretGoldenFound] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [freeHintsLeft, setFreeHintsLeft] = useState(1);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [activeHint, setActiveHint] = useState<ActiveSmartHint | null>(null);
  const [recentPop, setRecentPop] = useState<RecentPop | null>(null);
  const [phoneticGlowWord, setPhoneticGlowWord] = useState<string | null>(null);
  const [wrongFlash, setWrongFlash] = useState<WrongSwipeFlash | null>(null);
  const [flyingOrbs, setFlyingOrbs] = useState<FlyingOrb[]>([]);
  const [flyingCoins, setFlyingCoins] = useState<FlyingCoin[]>([]);
  const [coinBounce, setCoinBounce] = useState(false);
  const [isBoardShaking, setIsBoardShaking] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isClearingCascade, setIsClearingCascade] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Decorative companion reactions & playful peek tokens
  const [wordFoundToken, setWordFoundToken] = useState(0);
  const [bonusToken, setBonusToken] = useState(0);
  const [peekToken, setPeekToken] = useState(0);
  const halfwayFiredRef = useRef(false);
  const lastActivityRef = useRef<number>(Date.now());
  const lastPeekMsRef = useRef<number>(0);

  // Combo speed streak (8-second window)
  const [combo, setCombo] = useState(1);
  const [maxCombo, setMaxCombo] = useState(1);
  const [streakPoints, setStreakPoints] = useState(0);
  const [comboCoinsEarned, setComboCoinsEarned] = useState(0);
  const lastFoundMsRef = useRef<number | null>(null);
  const comboExpiryTimerRef = useRef<number | null>(null);

  // Dragging state
  const [dragStart, setDragStart] = useState<CellCoord | null>(null);
  const [dragCells, setDragCells] = useState<CellCoord[]>([]);
  const lastStepLenRef = useRef(0);

  const screenRef = useRef<HTMLDivElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const coinBadgeRef = useRef<HTMLSpanElement | null>(null);
  const particleRef = useRef<ParticleCanvasHandle | null>(null);
  const idCounterRef = useRef(0);
  const prevReshuffleNonceRef = useRef(reshuffleNonce);
  const clearCascadeTimerRef = useRef<number | null>(null);
  const wrongFlashTimerRef = useRef<number | null>(null);
  const phoneticTimerRef = useRef<number | null>(null);
  const recentPopTimerRef = useRef<number | null>(null);
  const coinBounceTimerRef = useRef<number | null>(null);
  const boardShakeTimerRef = useRef<number | null>(null);
  const coinTimersRef = useRef<Set<number>>(new Set());

  const sfxActive = save.settings.soundEnabled && (save.settings.sfxEnabled ?? true);
  const sfxPack = save.equippedSfxPack ?? 'storybook-chime';
  const companionsEnabled = save.settings.companionsEnabled ?? true;
  const companionId = save.equippedCompanion ?? 'penguins-duo';
  const companionStyleId = save.equippedCompanionStyle ?? 'theme-igloo';

  const trailStyle = TRAIL_STYLES[save.equippedTrail] ?? TRAIL_STYLES.sunbeam;
  const chapterPaper = getChapterPaperTheme(level.chapter);
  const tileSkin =
    TILE_SKINS[save.equippedTileSkin ?? 'classic-ink'] ?? TILE_SKINS['classic-ink'];
  const victoryFx = save.equippedVictoryFx ?? 'storybook-confetti';
  const useCustomTileSkin = !save.settings.highContrast && tileSkin.id !== 'classic-ink';

  const foundWordsSet = useMemo(() => new Set(foundWords), [foundWords]);
  const foundBonusSet = useMemo(() => new Set(foundBonusWords), [foundBonusWords]);
  const unfoundWordsList = useMemo(
    () => board.placements.filter((p) => !foundWordsSet.has(p.word)).map((p) => p.word),
    [board.placements, foundWordsSet]
  );

  const projectedScore = useMemo(
    () =>
      evaluateLevelScore({
        wordsFound: foundWords.length,
        totalWords: board.placements.length,
        elapsedSec,
        hintsUsed,
        streakPoints,
        bonusWordsCount: foundBonusWords.length,
        foundSecretGolden: secretGoldenFound,
        thresholds: level.difficulty.speedThresholds,
        starThresholds: level.difficulty.starThresholds,
        projectCompletion: true,
      }),
    [
      board.placements.length,
      elapsedSec,
      foundBonusWords.length,
      foundWords.length,
      hintsUsed,
      level.difficulty.speedThresholds,
      level.difficulty.starThresholds,
      secretGoldenFound,
      streakPoints,
    ]
  );

  const showToast = useCallback((text: string, tone: ToastMessage['tone']) => {
    idCounterRef.current += 1;
    setToast({ id: idCounterRef.current, text, tone });
  }, []);

  const markPlayerActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  // Auto-dismiss toast cleanly
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Clean up all timers & speech on unmount or stage/seed switch
  const cleanupTransientTimers = useCallback(() => {
    if (comboExpiryTimerRef.current !== null) {
      window.clearTimeout(comboExpiryTimerRef.current);
      comboExpiryTimerRef.current = null;
    }
    if (clearCascadeTimerRef.current !== null) {
      window.clearTimeout(clearCascadeTimerRef.current);
      clearCascadeTimerRef.current = null;
    }
    if (wrongFlashTimerRef.current !== null) {
      window.clearTimeout(wrongFlashTimerRef.current);
      wrongFlashTimerRef.current = null;
    }
    if (phoneticTimerRef.current !== null) {
      window.clearTimeout(phoneticTimerRef.current);
      phoneticTimerRef.current = null;
    }
    if (recentPopTimerRef.current !== null) {
      window.clearTimeout(recentPopTimerRef.current);
      recentPopTimerRef.current = null;
    }
    if (coinBounceTimerRef.current !== null) {
      window.clearTimeout(coinBounceTimerRef.current);
      coinBounceTimerRef.current = null;
    }
    if (boardShakeTimerRef.current !== null) {
      window.clearTimeout(boardShakeTimerRef.current);
      boardShakeTimerRef.current = null;
    }
    coinTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    coinTimersRef.current.clear();
    cancelSpeechSafely();
  }, []);

  useEffect(() => {
    return () => cleanupTransientTimers();
  }, [cleanupTransientTimers]);

  // Reset stage state whenever levelId or seed changes
  useEffect(() => {
    cleanupTransientTimers();
    setFoundWords([]);
    setFoundBonusWords([]);
    setSecretGoldenFound(false);
    setElapsedSec(0);
    setFreeHintsLeft(1);
    setHintsUsed(0);
    setActiveHint(null);
    setRecentPop(null);
    setPhoneticGlowWord(null);
    setWrongFlash(null);
    setFlyingOrbs([]);
    setFlyingCoins([]);
    setCoinBounce(false);
    setIsBoardShaking(false);
    setDragStart(null);
    setDragCells([]);
    setCombo(1);
    setMaxCombo(1);
    setStreakPoints(0);
    setComboCoinsEarned(0);
    lastFoundMsRef.current = null;
    setIsClearingCascade(false);
    setIsCompleted(false);
    setWordFoundToken(0);
    setBonusToken(0);
    setPeekToken(0);
    halfwayFiredRef.current = false;
    lastActivityRef.current = Date.now();
    lastPeekMsRef.current = 0;
  }, [levelId, seed, cleanupTransientTimers]);

  // Playful decorative companion peek after 10s of player inactivity (rate-limited cleanly)
  useEffect(() => {
    if (
      isPaused ||
      isCompleted ||
      isClearingCascade ||
      !companionsEnabled ||
      companionId === 'none'
    ) {
      return;
    }
    const id = window.setInterval(() => {
      const now = Date.now();
      if (now - lastActivityRef.current >= 10_000 && now - lastPeekMsRef.current >= 14_000) {
        lastPeekMsRef.current = now;
        setPeekToken((t) => t + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaused, isCompleted, isClearingCascade, companionsEnabled, companionId]);

  // Pause cleanup: cancel active drag & speech so nothing glitches when paused
  useEffect(() => {
    if (isPaused) {
      setDragStart(null);
      setDragCells([]);
      lastStepLenRef.current = 0;
      cancelSpeechSafely();
    }
  }, [isPaused]);

  // External reshuffle trigger from Pause / Victory modal
  useEffect(() => {
    if (prevReshuffleNonceRef.current !== reshuffleNonce) {
      prevReshuffleNonceRef.current = reshuffleNonce;
      reshuffle();
    }
  }, [reshuffleNonce, reshuffle]);

  // Live timer (freezes cleanly on pause, cascade, or completion)
  useEffect(() => {
    if (isPaused || isCompleted || isClearingCascade) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPaused, isCompleted, isClearingCascade]);

  // Clear stuck drag if window blurs
  useEffect(() => {
    const clearDrag = () => {
      setDragStart(null);
      setDragCells([]);
      lastStepLenRef.current = 0;
    };
    window.addEventListener('blur', clearDrag);
    return () => window.removeEventListener('blur', clearDrag);
  }, []);

  // Keyboard shortcuts: Escape/P pauses, M toggles sound
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCompleted || isClearingCascade) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        onPauseToggle();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCompleted, isClearingCascade, onPauseToggle, onToggleSound]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): CellCoord | null => {
      const container = gridContainerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;
      const c = Math.floor(relX * board.gridSize);
      const r = Math.floor(relY * board.gridSize);
      if (r < 0 || r >= board.gridSize || c < 0 || c >= board.gridSize) return null;
      return { r, c };
    },
    [board.gridSize]
  );

  const emitRibbonConfetti = useCallback(
    (cells: readonly CellCoord[], colors: string[], totalCount = 24) => {
      if (cells.length === 0) return;
      const sampleIdx =
        cells.length <= 3
          ? cells.map((_, i) => i)
          : [0, Math.floor(cells.length / 2), cells.length - 1];
      const points = sampleIdx.map((idx) => ({
        x: (cells[idx].c + 0.5) / board.gridSize,
        y: (cells[idx].r + 0.5) / board.gridSize,
      }));
      particleRef.current?.burstAlongPoints(points, colors, totalCount);
    },
    [board.gridSize]
  );

  const launchFlyingOrbToPill = useCallback(
    (cells: readonly CellCoord[], word: string, color: string) => {
      if (save.settings.reducedMotion || cells.length === 0) return;
      const gridEl = gridContainerRef.current;
      const rootEl = screenRef.current;
      if (!gridEl || !rootEl) return;

      // Locate visible word pill button matching `word`
      const pills = rootEl.querySelectorAll<HTMLElement>(`[data-word-pill="${word}"]`);
      let targetRect: DOMRect | null = null;
      pills.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) targetRect = r;
      });
      if (!targetRect) return;

      const gridRect = gridEl.getBoundingClientRect();
      const mid = cells[Math.floor(cells.length / 2)];
      const sx = gridRect.left + ((mid.c + 0.5) / board.gridSize) * gridRect.width;
      const sy = gridRect.top + ((mid.r + 0.5) / board.gridSize) * gridRect.height;
      const ex = (targetRect as DOMRect).left + (targetRect as DOMRect).width / 2;
      const ey = (targetRect as DOMRect).top + (targetRect as DOMRect).height / 2;

      idCounterRef.current += 1;
      const orbId = idCounterRef.current;
      setFlyingOrbs((prev) => [...prev, { id: orbId, sx, sy, ex, ey, color }]);
      const orbTimer = window.setTimeout(() => {
        coinTimersRef.current.delete(orbTimer);
        setFlyingOrbs((prev) => prev.filter((o) => o.id !== orbId));
      }, 500);
      coinTimersRef.current.add(orbTimer);
    },
    [board.gridSize, save.settings.reducedMotion]
  );

  const triggerBoardMicroShake = useCallback(() => {
    if (save.settings.reducedMotion) return;
    setIsBoardShaking(false);
    if (boardShakeTimerRef.current !== null) {
      window.clearTimeout(boardShakeTimerRef.current);
    }
    const startId = window.setTimeout(() => {
      setIsBoardShaking(true);
      boardShakeTimerRef.current = window.setTimeout(() => {
        setIsBoardShaking(false);
        boardShakeTimerRef.current = null;
      }, 240);
    }, 0);
    coinTimersRef.current.add(startId);
  }, [save.settings.reducedMotion]);

  const triggerRecentWordPop = useCallback(
    (word: string, cells: readonly CellCoord[], comboLevel: number) => {
      const cellIndexMap = new Map<string, number>();
      cells.forEach((cell, idx) => {
        cellIndexMap.set(`${cell.r},${cell.c}`, idx);
      });
      idCounterRef.current += 1;
      setRecentPop({ id: idCounterRef.current, word, combo: comboLevel, cellIndexMap });
      if (recentPopTimerRef.current !== null) {
        window.clearTimeout(recentPopTimerRef.current);
      }
      const durationMs = Math.max(680, cells.length * 40 + 480);
      recentPopTimerRef.current = window.setTimeout(() => {
        setRecentPop(null);
        recentPopTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  const launchFlyingCoinsToHud = useCallback(
    (cells: readonly CellCoord[], coinAmount: number) => {
      if (coinAmount <= 0) return;
      if (save.settings.reducedMotion || cells.length === 0) {
        playCoinClink(sfxActive, 0, sfxPack);
        return;
      }

      const gridEl = gridContainerRef.current;
      const badgeEl = coinBadgeRef.current;
      if (!gridEl || !badgeEl) {
        playCoinClink(sfxActive, 0, sfxPack);
        return;
      }

      const gridRect = gridEl.getBoundingClientRect();
      const badgeRect = badgeEl.getBoundingClientRect();
      const mid = cells[Math.floor(cells.length / 2)];
      const baseSx = gridRect.left + ((mid.c + 0.5) / board.gridSize) * gridRect.width;
      const baseSy = gridRect.top + ((mid.r + 0.5) / board.gridSize) * gridRect.height;
      const ex = badgeRect.left + badgeRect.width / 2;
      const ey = badgeRect.top + badgeRect.height / 2;

      const sparkCount = Math.min(5, Math.max(2, Math.round(coinAmount / 4)));
      const newCoins: FlyingCoin[] = [];

      for (let i = 0; i < sparkCount; i++) {
        idCounterRef.current += 1;
        const coinId = idCounterRef.current;
        const offsetX = (i - (sparkCount - 1) / 2) * 18;
        const sx = baseSx + offsetX * 0.6;
        const sy = baseSy + (i % 2 === 0 ? -6 : 6);
        const mx = (sx + ex) / 2 + offsetX * 1.4;
        const my = Math.min(sy, ey) - 48 - (i % 3) * 14;
        const delayMs = i * 58;

        newCoins.push({ id: coinId, sx, sy, mx, my, ex, ey, delayMs });

        const arriveTimer = window.setTimeout(() => {
          coinTimersRef.current.delete(arriveTimer);
          playCoinClink(sfxActive, i, sfxPack);
          setCoinBounce(false);
          if (coinBounceTimerRef.current !== null) {
            window.clearTimeout(coinBounceTimerRef.current);
          }
          const triggerBounce = window.setTimeout(() => {
            coinTimersRef.current.delete(triggerBounce);
            setCoinBounce(true);
            coinBounceTimerRef.current = window.setTimeout(() => {
              setCoinBounce(false);
              coinBounceTimerRef.current = null;
            }, 340);
          }, 0);
          coinTimersRef.current.add(triggerBounce);
        }, delayMs + 500);
        coinTimersRef.current.add(arriveTimer);

        const removeTimer = window.setTimeout(() => {
          coinTimersRef.current.delete(removeTimer);
          setFlyingCoins((prev) => prev.filter((c) => c.id !== coinId));
        }, delayMs + 600);
        coinTimersRef.current.add(removeTimer);
      }

      setFlyingCoins((prev) => [...prev, ...newCoins]);
    },
    [board.gridSize, save.settings.reducedMotion, sfxActive, sfxPack]
  );

  const triggerPhoneticGlow = useCallback(
    (word: string, speak = true) => {
      setPhoneticGlowWord(word);
      if (phoneticTimerRef.current !== null) {
        window.clearTimeout(phoneticTimerRef.current);
      }
      phoneticTimerRef.current = window.setTimeout(() => setPhoneticGlowWord(null), 500);
      if (speak) {
        speakWordSafely(word, save.settings.readAloud);
      }
    },
    [save.settings.readAloud]
  );

  const commitSelection = useCallback(
    (cells: readonly CellCoord[]) => {
      if (cells.length < 2 || isPaused || isCompleted || isClearingCascade) return;

      const outcome = evaluateTracedSelection({
        board,
        cells,
        foundTargetWords: foundWordsSet,
        foundBonusWords: foundBonusSet,
        secretGoldenFound,
        levelBonusWords: level.bonusWords,
      });

      if (outcome.kind === 'target') {
        const now = Date.now();
        markPlayerActivity();
        const { nextCombo, comboBonusCoins } = computeNextCombo(
          lastFoundMsRef.current,
          now,
          combo
        );
        lastFoundMsRef.current = now;
        setCombo(nextCombo);
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        setMaxCombo(nextMaxCombo);
        const hitStreakPts = computeComboPointsForHit(nextCombo);
        const nextStreakPoints = streakPoints + hitStreakPts;
        if (hitStreakPts > 0) {
          setStreakPoints(nextStreakPoints);
        }

        if (comboExpiryTimerRef.current !== null) {
          window.clearTimeout(comboExpiryTimerRef.current);
        }
        comboExpiryTimerRef.current = window.setTimeout(() => {
          setCombo(1);
          lastFoundMsRef.current = null;
        }, COMBO_WINDOW_MS);

        if (comboBonusCoins > 0) {
          setComboCoinsEarned((c) => c + comboBonusCoins);
          onAwardLiveCoins(comboBonusCoins);
          launchFlyingCoinsToHud(outcome.placement.cells, comboBonusCoins);
        }

        playWordFound(sfxActive, nextCombo, sfxPack);
        if (nextCombo >= 3) {
          playComboMilestone(nextCombo, sfxActive, sfxPack);
          triggerBoardMicroShake();
        }
        emitRibbonConfetti(
          outcome.placement.cells,
          [outcome.placement.color, ...trailStyle.particleColors],
          nextCombo >= 2 ? 32 : 24
        );
        launchFlyingOrbToPill(outcome.placement.cells, outcome.word, outcome.placement.color);
        triggerRecentWordPop(outcome.word, outcome.placement.cells, nextCombo);
        setWordFoundToken((t) => t + 1);
        if (save.settings.readAloud) {
          triggerPhoneticGlow(outcome.word, true);
        }
        if (activeHint?.word === outcome.word) {
          setActiveHint(null);
        }

        const nextFound = [...foundWords, outcome.word];
        setFoundWords(nextFound);
        if (
          !halfwayFiredRef.current &&
          nextFound.length >= Math.ceil(board.placements.length / 2) &&
          nextFound.length < board.placements.length
        ) {
          halfwayFiredRef.current = true;
          lastPeekMsRef.current = now;
          setPeekToken((t) => t + 1);
        }

        showToast(
          nextCombo >= 2
            ? `${outcome.word}! x${nextCombo} Combo (+${comboBonusCoins})`
            : `Found ${outcome.word}!`,
          nextCombo >= 2 ? 'combo' : 'word'
        );

        // Final word triggers Celebratory Stage-Clear Cascade before Victory Modal!
        if (nextFound.length === board.placements.length) {
          setIsClearingCascade(true);
          playStageClearFanfare(sfxActive, sfxPack);
          const totalComboCoins = comboCoinsEarned + comboBonusCoins;
          const scoreBreakdown = evaluateLevelScore({
            wordsFound: nextFound.length,
            totalWords: board.placements.length,
            elapsedSec,
            hintsUsed,
            streakPoints: nextStreakPoints,
            bonusWordsCount: foundBonusWords.length,
            foundSecretGolden: secretGoldenFound,
            thresholds: level.difficulty.speedThresholds,
            starThresholds: level.difficulty.starThresholds,
            projectCompletion: false,
          });
          particleRef.current?.celebrateStars(
            scoreBreakdown.stars,
            trailStyle.particleColors
          );

          const finishRun = () => {
            setIsClearingCascade(false);
            setIsCompleted(true);
            const isFirstClear = !save.levels[level.id]?.completed;
            const baseCoins = level.difficulty.baseClearCoins + 6;
            const speedCoins = scoreBreakdown.speedBonusCoins;
            const bonusCoins =
              foundBonusWords.length * 8 +
              (secretGoldenFound ? SECRET_GOLDEN_WORD_COINS : 0);
            const firstClearCoins = isFirstClear ? 25 : 0;
            const dailyBonusCoins =
              isDailyChallenge && !dailyAlreadyCompleted ? DAILY_BONUS_COINS : 0;

            onCompleteStage({
              levelId: level.id,
              seed,
              elapsedSec,
              stars: scoreBreakdown.stars,
              speedTier: scoreBreakdown.speedTier,
              speedLabel: scoreBreakdown.speedLabel,
              wordsCount: nextFound.length,
              bonusWords: foundBonusWords,
              secretGoldenWord:
                secretGoldenFound && board.secretGoldenWord
                  ? board.secretGoldenWord.word
                  : null,
              maxCombo: nextMaxCombo,
              comboBonusCoins: totalComboCoins,
              dailyBonusCoins,
              isDailyChallenge,
              baseCoins,
              speedCoins,
              bonusCoins,
              firstClearCoins,
              totalCoins:
                baseCoins +
                speedCoins +
                bonusCoins +
                totalComboCoins +
                firstClearCoins +
                dailyBonusCoins,
              hintsUsed,
              streakPoints: nextStreakPoints,
              scoreBreakdown,
            });
          };

          if (save.settings.reducedMotion) {
            finishRun();
          } else {
            clearCascadeTimerRef.current = window.setTimeout(finishRun, 700);
          }
        }
      } else if (outcome.kind === 'secret-golden') {
        markPlayerActivity();
        playSecretGoldenWord(sfxActive, sfxPack);
        triggerBoardMicroShake();
        emitRibbonConfetti(
          outcome.placement.cells,
          ['#F59E0B', '#FDE047', '#FEF08A', '#EA580C'],
          34
        );
        setSecretGoldenFound(true);
        setBonusToken((t) => t + 1);
        onAwardLiveCoins(SECRET_GOLDEN_WORD_COINS);
        launchFlyingCoinsToHud(outcome.placement.cells, SECRET_GOLDEN_WORD_COINS);
        showToast(
          `Golden Word "${outcome.word}"! +${SECRET_GOLDEN_WORD_COINS} coins`,
          'golden'
        );
        if (save.settings.readAloud) {
          speakWordSafely(outcome.word, true);
        }
      } else if (outcome.kind === 'bonus') {
        markPlayerActivity();
        playBonusWord(sfxActive, sfxPack);
        emitRibbonConfetti(cells, ['#F59E0B', '#FDE047', '#38BDF8'], 18);
        setFoundBonusWords((prev) => [...prev, outcome.word]);
        setBonusToken((t) => t + 1);
        onAwardLiveCoins(8);
        launchFlyingCoinsToHud(cells, 8);
        showToast(`Bonus "${outcome.word}" · +8 coins`, 'bonus');
      } else if (outcome.kind === 'bonus-already-found') {
        showToast(`"${outcome.word}" already found`, 'info');
      } else if (outcome.kind === 'miss') {
        // Crisp wrong-swipe micro-shake & soft wood tap
        playWrongSwipe(sfxActive, sfxPack);
        idCounterRef.current += 1;
        setWrongFlash({
          id: idCounterRef.current,
          start: cells[0],
          end: cells[cells.length - 1],
        });
        if (wrongFlashTimerRef.current !== null) {
          window.clearTimeout(wrongFlashTimerRef.current);
        }
        wrongFlashTimerRef.current = window.setTimeout(() => setWrongFlash(null), 165);
      }
    },
    [
      activeHint?.word,
      board,
      combo,
      comboCoinsEarned,
      dailyAlreadyCompleted,
      elapsedSec,
      emitRibbonConfetti,
      foundBonusSet,
      foundBonusWords,
      foundWords,
      foundWordsSet,
      hintsUsed,
      isClearingCascade,
      isCompleted,
      isDailyChallenge,
      isPaused,
      launchFlyingCoinsToHud,
      launchFlyingOrbToPill,
      level,
      markPlayerActivity,
      maxCombo,
      onAwardLiveCoins,
      onCompleteStage,
      save.levels,
      save.settings.readAloud,
      save.settings.reducedMotion,
      secretGoldenFound,
      seed,
      sfxActive,
      sfxPack,
      showToast,
      streakPoints,
      trailStyle.particleColors,
      triggerBoardMicroShake,
      triggerPhoneticGlow,
      triggerRecentWordPop,
    ]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPaused || isCompleted || isClearingCascade) return;
    const cell = getCellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    markPlayerActivity();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic mouse events without pointerId capture support
    }
    setDragStart(cell);
    setDragCells([cell]);
    lastStepLenRef.current = 1;
    playTraceStep(0, sfxActive, sfxPack);
    particleRef.current?.trailSparkle(
      (cell.c + 0.5) / board.gridSize,
      (cell.r + 0.5) / board.gridSize,
      trailStyle.particleColors,
      trailStyle.particleShape
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart || isPaused || isCompleted || isClearingCascade) return;
    const cell = getCellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    const snapped = computeSnappedCells(dragStart, cell, board.gridSize);
    setDragCells(snapped);
    if (snapped.length !== lastStepLenRef.current) {
      lastStepLenRef.current = snapped.length;
      markPlayerActivity();
      playTraceStep(snapped.length - 1, sfxActive, sfxPack);
      const tip = snapped[snapped.length - 1];
      particleRef.current?.trailSparkle(
        (tip.c + 0.5) / board.gridSize,
        (tip.r + 0.5) / board.gridSize,
        trailStyle.particleColors,
        trailStyle.particleShape
      );
    }
  };

  const handlePointerUp = () => {
    if (!dragStart) return;
    const selected = dragCells;
    setDragStart(null);
    setDragCells([]);
    lastStepLenRef.current = 0;
    commitSelection(selected);
  };

  /**
   * Smart Hint Pulse + Direction Peek:
   * - Tap 1 on an unfound word: pulses its FIRST letter + shows Whisper clue.
   * - Tap 2 on the SAME word: upgrades FREE to Direction Peek, also pulsing its SECOND letter!
   */
  const triggerSmartHint = (preferredWord?: string) => {
    if (isPaused || isCompleted || isClearingCascade) return;
    markPlayerActivity();
    const unfound = board.placements.filter((p) => !foundWordsSet.has(p.word));
    if (unfound.length === 0) return;

    const target: PlacedWord =
      (preferredWord ? unfound.find((p) => p.word === preferredWord) : undefined) ??
      (activeHint && !foundWordsSet.has(activeHint.word)
        ? unfound.find((p) => p.word === activeHint.word)
        : undefined) ??
      unfound[0];

    // Second tap on same hinted word -> reveal second letter (Direction Peek!)
    if (activeHint && activeHint.word === target.word) {
      if (activeHint.stage === 1 && target.cells.length >= 2) {
        playWhisperChime(sfxActive, sfxPack);
        setActiveHint({
          ...activeHint,
          secondCell: target.cells[1],
          stage: 2,
        });
        showToast(`Direction Peek: ${DIRECTIONS[target.direction].label}`, 'whisper');
      } else {
        showToast(`${target.word} · ${DIRECTIONS[target.direction].label}`, 'whisper');
      }
      return;
    }

    if (freeHintsLeft > 0) {
      setFreeHintsLeft((c) => c - 1);
    } else {
      const paid = onSpendCoins(WHISPER_PEEK_COST);
      if (!paid) {
        showToast(`Need ${WHISPER_PEEK_COST} coins for Hint`, 'info');
        return;
      }
    }

    playWhisperChime(sfxActive, sfxPack);
    setHintsUsed((h) => h + 1);
    setActiveHint({
      word: target.word,
      whisper: target.whisper,
      directionLabel: DIRECTIONS[target.direction].label,
      startCell: target.start,
      secondCell: null,
      stage: 1,
    });
    showToast(`Hint on ${target.word} · tap again for direction`, 'whisper');
  };

  const handleWordChipClick = (word: string, isFound: boolean) => {
    markPlayerActivity();
    if (save.settings.readAloud) {
      triggerPhoneticGlow(word, true);
      if (!isFound && activeHint?.word === word) {
        triggerSmartHint(word);
      }
      return;
    }
    if (!isFound) {
      triggerSmartHint(word);
    }
  };

  const handleReshuffleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    markPlayerActivity();
    playUiTap(sfxActive, sfxPack);
    reshuffle();
    showToast('Fresh live board shuffled!', 'info');
  };

  const livePreviewWord = useMemo(
    () => (dragCells.length > 0 ? readCellsWord(board.grid, dragCells) : ''),
    [board.grid, dragCells]
  );

  // Live First-Letter Highlight Match while dragging
  const prefixMatchedWords = useMemo(() => {
    if (!save.settings.livePrefixAssist || livePreviewWord.length === 0) {
      return new Set<string>();
    }
    return getMatchingPrefixWords(livePreviewWord, unfoundWordsList);
  }, [livePreviewWord, save.settings.livePrefixAssist, unfoundWordsList]);

  const cellCenter = useCallback(
    (cell: CellCoord) => ({
      x: ((cell.c + 0.5) / board.gridSize) * 1000,
      y: ((cell.r + 0.5) / board.gridSize) * 1000,
    }),
    [board.gridSize]
  );

  const ribbonStrokeWidth = Math.round((1000 / board.gridSize) * 0.7);
  const leadingDragCell = dragCells.length > 0 ? dragCells[dragCells.length - 1] : null;
  const activeCellSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of dragCells) s.add(`${c.r},${c.c}`);
    return s;
  }, [dragCells]);

  const boardBgColor = save.settings.highContrast ? '#FFFFFF' : chapterPaper.boardBg;
  const boardBorderColor = save.settings.highContrast ? '#18181B' : chapterPaper.boardBorder;

  // Compact multi-column chip grid tailored for 10, 11, or 12 words with ZERO scroll on 360px phones
  const mobileChipGridCols =
    board.placements.length <= 10 ? 'grid-cols-4 sm:grid-cols-5' : 'grid-cols-4';

  const renderMobileWordsTray = () => (
    <section
      aria-label="Words to find"
      data-testid="mobile-words-tray"
      className="md:hidden shrink-0 px-2.5 pt-1.5 pb-1"
    >
      <div
        className="rounded-2xl border px-2 py-1.5 shadow-xs"
        style={{
          backgroundColor: save.settings.highContrast ? '#FFFFFF' : 'rgba(255,253,249,0.92)',
          borderColor: boardBorderColor,
        }}
      >
        <div className={`grid ${mobileChipGridCols} gap-1`}>
          {board.placements.map((placement) => {
            const isFound = foundWordsSet.has(placement.word);
            const isHinted = activeHint?.word === placement.word;
            const isPrefixMatch = !isFound && prefixMatchedWords.has(placement.word);
            const isPhonetic = phoneticGlowWord === placement.word;

            return (
              <button
                key={placement.word}
                type="button"
                data-word-pill={placement.word}
                onClick={() => handleWordChipClick(placement.word, isFound)}
                style={
                  isFound
                    ? { backgroundColor: `${placement.color}24`, borderColor: `${placement.color}55` }
                    : isPrefixMatch
                    ? { backgroundColor: `${level.theme.accent}18`, borderColor: level.theme.accent }
                    : undefined
                }
                className={`flex min-w-0 items-center justify-center gap-0.5 rounded-lg border px-1 py-1 text-[10px] font-extrabold tracking-tight leading-none transition-transform duration-150 cursor-pointer ${
                  isFound
                    ? 'line-through opacity-65'
                    : isHinted
                    ? 'border-[#f59e0b] bg-[#fef3c7] text-[#78350f]'
                    : isPrefixMatch
                    ? 'scale-[1.03]'
                    : 'border-black/10 bg-white/90 text-current'
                } ${isPhonetic ? 'animate-phonetic-pulse ring-2 ring-[#f59e0b]' : ''}`}
              >
                <span className="truncate">{placement.word}</span>
                {isFound && (
                  <Check
                    className="h-2.5 w-2.5 shrink-0"
                    style={{ color: placement.color }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Ultra-compact Whisper Clue strip when active */}
        {activeHint && (
          <div
            data-testid="whisper-clue-box"
            className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#fffbeb] px-2 py-1 text-[10px] text-[#6b440c] border border-[#f3d48c]"
          >
            <span className="truncate italic">
              <strong className="not-italic">{activeHint.word}:</strong> “{activeHint.whisper}”
            </span>
            <span className="shrink-0 font-bold uppercase text-[#b45309]">
              {activeHint.stage === 2 ? activeHint.directionLabel : 'Tap Hint 2×'}
            </span>
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div
      ref={screenRef}
      data-testid="gameplay-screen"
      className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden overscroll-none select-none"
      style={{
        background: save.settings.highContrast
          ? '#F4F4F5'
          : `radial-gradient(circle at 18% 12%, ${level.theme.canvasAccent}66 0%, ${level.theme.canvasBg} 58%)`,
        color: save.settings.highContrast ? '#09090B' : level.theme.ink,
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Lightweight GPU-only Flying Glowing Orbs Layer */}
      {flyingOrbs.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        >
          {flyingOrbs.map((orb) => (
            <span
              key={orb.id}
              className="animate-flying-orb fixed left-0 top-0 h-5 w-5 -ml-2.5 -mt-2.5 rounded-full"
              style={
                {
                  backgroundColor: orb.color,
                  boxShadow: `0 0 12px ${orb.color}`,
                  '--orb-sx': `${orb.sx}px`,
                  '--orb-sy': `${orb.sy}px`,
                  '--orb-ex': `${orb.ex}px`,
                  '--orb-ey': `${orb.ey}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* GPU-only Flying Golden Coin Arcs Layer */}
      {flyingCoins.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        >
          {flyingCoins.map((coin) => (
            <span
              key={coin.id}
              className="animate-flying-coin fixed left-0 top-0 flex h-5 w-5 -ml-2.5 -mt-2.5 items-center justify-center rounded-full border border-[#fef08a] bg-[#f59e0b] text-[10px] font-extrabold text-[#78350f] shadow-md"
              style={
                {
                  animationDelay: `${coin.delayMs}ms`,
                  boxShadow: '0 0 10px rgba(245, 158, 11, 0.72)',
                  '--coin-sx': `${coin.sx}px`,
                  '--coin-sy': `${coin.sy}px`,
                  '--coin-mx': `${coin.mx}px`,
                  '--coin-my': `${coin.my}px`,
                  '--coin-ex': `${coin.ex}px`,
                  '--coin-ey': `${coin.ey}px`,
                } as React.CSSProperties
              }
            >
              ★
            </span>
          ))}
        </div>
      )}

      {/* 1. COMPACT SINGLE-ROW TOP HUD (~52px, ZERO OVERLAP) */}
      <header
        data-testid="game-top-hud"
        className="ww-glass-panel z-20 flex h-13 shrink-0 items-center justify-between gap-1 border-b px-1.5 sm:gap-2 sm:px-4"
        style={{
          backgroundColor: save.settings.highContrast ? '#FFFFFF' : 'rgba(255,253,249,0.9)',
          borderColor: boardBorderColor,
        }}
      >
        {/* Left: Back + Emoji + Short Stage Title */}
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              playUiTap(sfxActive, sfxPack);
              onBackToMap();
            }}
            aria-label="Back to Stage Map"
            className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl bg-black/5 transition-colors hover:bg-black/10 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <span
            className="hidden sm:flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-base shadow-2xs"
            style={{ backgroundColor: level.theme.canvasAccent }}
            aria-hidden="true"
          >
            {level.icon}
          </span>

          <div className="min-w-0">
            <h1 className="font-display truncate text-xs font-bold leading-tight sm:text-base">
              {level.title}
            </h1>
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-bold opacity-70 leading-none">
              <span className="font-mono-num">STAGE {String(level.id).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{isDailyChallenge ? 'Hourly Challenge' : level.tier}</span>
            </div>
          </div>
        </div>

        {/* Center: Compact Progress, Timer, Combo & Coins */}
        <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold tabular-nums sm:gap-3.5 sm:text-xs">
          <span data-testid="found-counter" className="inline-flex items-center gap-0.5">
            <Check className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
            <span>
              {foundWords.length}/{board.placements.length}
            </span>
          </span>

          {save.settings.showTimer && (
            <span className="font-mono-num opacity-85" data-testid="stage-timer">
              {formatDuration(elapsedSec)}
            </span>
          )}

          {combo >= 2 && (
            <span
              key={combo}
              data-testid="combo-badge"
              className="animate-combo-pulse rounded-md bg-[#f59e0b] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1f1606] shadow-2xs"
            >
              x{combo}
            </span>
          )}

          <span
            ref={coinBadgeRef}
            data-testid="hud-coin-balance"
            className={`inline-flex items-center gap-0.5 rounded-lg px-1 py-0.5 ${
              coinBounce && !save.settings.reducedMotion ? 'animate-coin-bounce' : ''
            }`}
            title="Coin balance"
          >
            <Coins className="h-3.5 w-3.5 text-[#d98a16]" aria-hidden="true" />
            <span>{save.coins}</span>
          </span>
        </div>

        {/* Right: Tight Utility Icons (Hint, Shuffle, Mute, Pause) */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            data-testid="hud-hint-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              triggerSmartHint();
            }}
            title={
              activeHint?.stage === 1
                ? 'Tap again for Direction Peek (2nd letter pulse)'
                : freeHintsLeft > 0
                ? 'Smart Hint (1 Free)'
                : `Smart Hint (${WHISPER_PEEK_COST} coins)`
            }
            aria-label="Smart Hint"
            className="relative inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors cursor-pointer"
            style={{
              backgroundColor: activeHint?.stage === 1 ? '#fef3c7' : `${level.theme.accent}1a`,
              color: activeHint?.stage === 1 ? '#b45309' : level.theme.accent,
            }}
          >
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            {freeHintsLeft > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#16a34a] text-[8px] font-extrabold text-white"
              >
                1
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleReshuffleClick}
            title="Fresh Board Shuffle"
            aria-label="Fresh Board Shuffle"
            className="hidden sm:inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-black/5 transition-colors hover:bg-black/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            aria-label={save.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-black/5 transition-colors hover:bg-black/10 cursor-pointer"
          >
            {save.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 opacity-55" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPauseToggle();
            }}
            aria-label="Pause game"
            className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[#27203d] text-[#fffdf7] transition-colors hover:bg-[#382e57] cursor-pointer"
          >
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Ultra-slim Mobile Live Star Pace Strip (md:hidden) */}
      <div
        data-testid="mobile-star-pace"
        className="flex md:hidden h-6 shrink-0 items-center justify-between gap-2 border-b px-2.5 text-[10px] font-bold tabular-nums"
        style={{
          backgroundColor: save.settings.highContrast ? '#FFFFFF' : 'rgba(255,253,249,0.78)',
          borderColor: boardBorderColor,
        }}
      >
        <div className="flex items-center gap-1">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`h-3 w-3 ${
                s <= projectedScore.stars
                  ? 'fill-[#f59e0b] text-[#d97706]'
                  : 'fill-transparent text-[#c8c0b4]'
              }`}
              aria-hidden="true"
            />
          ))}
          <span className="font-mono-num ml-0.5">{projectedScore.totalScore}</span>
          <span className="opacity-65">
            / {projectedScore.starThresholds.threeStar}
          </span>
        </div>

        <div className="flex-1 max-w-[90px] h-1.5 rounded-full bg-black/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.min(
                100,
                Math.round(
                  (projectedScore.totalScore / projectedScore.starThresholds.threeStar) * 100
                )
              )}%`,
              backgroundColor:
                projectedScore.stars === 3
                  ? '#f59e0b'
                  : projectedScore.stars === 2
                  ? '#0284c7'
                  : '#16a34a',
            }}
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`rounded px-1 py-0.2 ${
              hintsUsed === 0
                ? 'bg-[#dcfce7] text-[#166534]'
                : 'bg-[#fef3c7] text-[#92400e]'
            }`}
          >
            {hintsUsed === 0 ? 'Clean +300' : `${hintsUsed} hint`}
          </span>
        </div>
      </div>

      {/* 2. MAIN ADAPTIVE PLAY AREA (flex-1 min-h-0 overflow-hidden) */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 min-h-0 flex-col overflow-hidden md:grid md:grid-cols-12 md:gap-4 md:px-4 md:py-2.5">
        {/* Phone Portrait: Words Tray on TOP (default) */}
        {save.settings.wordsPosition === 'top' && renderMobileWordsTray()}

        {/* Auto-Fitting Square Letter Grid Zone */}
        <section
          aria-label="Word search grid"
          className="relative flex flex-1 min-h-0 w-full flex-col items-center justify-center px-2.5 py-1 md:col-span-7 md:h-full md:px-0 md:py-0 lg:col-span-8"
        >
          {/* Compact Decorative Companion Strip on Mobile (strictly pointer-events-none, aria-hidden) */}
          {companionsEnabled && companionId !== 'none' && (
            <div
              aria-hidden="true"
              className="pointer-events-none md:hidden mb-0.5 h-11 w-full max-w-[340px] shrink-0 overflow-hidden"
            >
              <CompanionStage
                companionId={companionId}
                styleId={companionStyleId}
                enabled={companionsEnabled}
                reducedMotion={save.settings.reducedMotion}
                wordFoundToken={wordFoundToken}
                combo={combo}
                bonusToken={bonusToken}
                isVictory={isCompleted || isClearingCascade}
                peekToken={peekToken}
                compact
              />
            </div>
          )}

          {/* Floating Live Traced Word / Toast Overlay (zero layout height) */}
          {(livePreviewWord || toast) && (
            <div className="pointer-events-none absolute top-1.5 left-1/2 z-30 -translate-x-1/2">
              {livePreviewWord ? (
                <div
                  data-testid="live-trace-word"
                  className="rounded-xl px-3 py-0.5 text-xs font-extrabold tracking-widest text-white shadow-md whitespace-nowrap"
                  style={{
                    background: `linear-gradient(90deg, ${trailStyle.activeStroke}, ${trailStyle.secondaryStroke})`,
                    textShadow: '0 1px 2px rgba(0,0,0,0.35)',
                  }}
                >
                  {livePreviewWord}
                </div>
              ) : toast ? (
                <div
                  key={toast.id}
                  role="status"
                  aria-live="polite"
                  className={`rounded-xl px-3 py-1 text-[11px] font-bold shadow-md whitespace-nowrap ${
                    toast.tone === 'combo' && !save.settings.reducedMotion
                      ? 'animate-combo-toast-spring'
                      : ''
                  } ${
                    toast.tone === 'golden'
                      ? 'bg-[#f59e0b] text-[#1f1606] ring-2 ring-[#fef08a]'
                      : toast.tone === 'combo'
                      ? 'bg-[#7c3aed] text-white'
                      : toast.tone === 'bonus'
                      ? 'bg-[#f59e0b] text-[#1f1606]'
                      : toast.tone === 'word'
                      ? 'bg-[#15803d] text-white'
                      : toast.tone === 'whisper'
                      ? 'bg-[#4f46e5] text-white'
                      : 'bg-[#27203d] text-white'
                  }`}
                >
                  {toast.text}
                </div>
              ) : null}
            </div>
          )}

          {/* Container-Query Auto-Fitting Square Container */}
          <div className="ww-board-stage flex h-full w-full min-h-0 min-w-0 items-center justify-center">
            <div
              data-testid="word-grid-frame"
              className={`ww-board-square ww-storybook-frame relative overflow-hidden rounded-[22px] border-2 p-1.5 sm:rounded-[28px] sm:p-2.5 ${
                isBoardShaking && !save.settings.reducedMotion
                  ? 'animate-board-micro-shake'
                  : ''
              }`}
              style={{
                backgroundColor: boardBgColor,
                borderColor: boardBorderColor,
              }}
            >
              {/* Subtle Stage-Matched Corner Motif */}
              {!save.settings.highContrast && (
                <ThemeCornerMotif levelId={level.id} color={level.theme.accent} />
              )}

              {/* Interactive Touch-Safe Letter Grid */}
              <div
                ref={gridContainerRef}
                data-testid="word-grid"
                data-grid-size={board.gridSize}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative h-full w-full touch-none select-none overflow-hidden rounded-[16px] sm:rounded-[20px]"
                style={
                  {
                    display: 'grid',
                    gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${board.gridSize}, minmax(0, 1fr))`,
                    WebkitUserSelect: 'none',
                    '--grid-size': board.gridSize,
                  } as React.CSSProperties
                }
              >
                {/* Cosmetic Tile Skin Backdrop Layer (z-[5] strictly below SVG ribbons at z-10) */}
                {useCustomTileSkin && (
                  <div
                    aria-hidden="true"
                    data-testid="tile-skin-layer"
                    className="pointer-events-none absolute inset-0 z-[5] grid gap-[2px] p-[2px]"
                    style={{
                      gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${board.gridSize}, minmax(0, 1fr))`,
                    }}
                  >
                    {board.grid.map((row, r) =>
                      row.map((_, c) => (
                        <div
                          key={`skin-${r}-${c}`}
                          style={{
                            backgroundColor: tileSkin.cellBg,
                            border: `1px solid ${tileSkin.cellBorder}`,
                            borderRadius: tileSkin.cellRadius,
                            boxShadow: tileSkin.shadow,
                          }}
                        />
                      ))
                    )}
                  </div>
                )}

                {/* Pastel Watercolor Crayon Highlighter SVG Layer (isolation + multiply/screen) */}
                <svg
                  viewBox="0 0 1000 1000"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                  style={{ isolation: 'isolate' }}
                >
                  <defs>
                    <filter
                      id={`${trailSvgId}-glow`}
                      x="-25%"
                      y="-25%"
                      width="150%"
                      height="150%"
                    >
                      <feGaussianBlur
                        stdDeviation={Math.max(3, trailStyle.glowBlur * 0.48)}
                        result="blur"
                      />
                    </filter>
                    {dragCells.length >= 2 && (
                      <linearGradient
                        id={`${trailSvgId}-grad`}
                        gradientUnits="userSpaceOnUse"
                        x1={cellCenter(dragCells[0]).x}
                        y1={cellCenter(dragCells[0]).y}
                        x2={cellCenter(dragCells[dragCells.length - 1]).x}
                        y2={cellCenter(dragCells[dragCells.length - 1]).y}
                      >
                        {trailStyle.ribbonMode === 'rainbow' ? (
                          <>
                            <stop offset="0%" stopColor={trailStyle.particleColors[0] ?? trailStyle.activeStroke} />
                            <stop offset="30%" stopColor={trailStyle.particleColors[1] ?? trailStyle.secondaryStroke} />
                            <stop offset="62%" stopColor={trailStyle.particleColors[2] ?? trailStyle.secondaryStroke} />
                            <stop offset="100%" stopColor={trailStyle.particleColors[3] ?? trailStyle.activeStroke} />
                          </>
                        ) : trailStyle.ribbonMode === 'comet' ? (
                          <>
                            <stop offset="0%" stopColor={trailStyle.activeStroke} stopOpacity="0.45" />
                            <stop offset="68%" stopColor={trailStyle.secondaryStroke} stopOpacity="0.9" />
                            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
                          </>
                        ) : trailStyle.ribbonMode === 'neon' ? (
                          <>
                            <stop offset="0%" stopColor={trailStyle.activeStroke} />
                            <stop offset="50%" stopColor={trailStyle.secondaryStroke} />
                            <stop offset="100%" stopColor={trailStyle.activeStroke} />
                          </>
                        ) : (
                          <>
                            <stop offset="0%" stopColor={trailStyle.activeStroke} />
                            <stop offset="100%" stopColor={trailStyle.secondaryStroke} />
                          </>
                        )}
                      </linearGradient>
                    )}
                  </defs>

                  {/* Persistent Found Target Word Watercolor Pills */}
                  {board.placements
                    .filter((p) => foundWordsSet.has(p.word))
                    .map((p, idx) => {
                      const a = cellCenter(p.start);
                      const b = cellCenter(p.end);
                      return (
                        <g
                          key={p.word}
                          className={isClearingCascade ? 'animate-clear-cascade' : undefined}
                          style={
                            isClearingCascade
                              ? { animationDelay: `${idx * 42}ms` }
                              : undefined
                          }
                        >
                          <line
                            x1={a.x}
                            y1={a.y}
                            x2={b.x}
                            y2={b.y}
                            stroke={p.color}
                            strokeOpacity={
                              useCustomTileSkin && tileSkin.isDark
                                ? 0.62
                                : save.settings.highContrast
                                ? 0.32
                                : 0.36
                            }
                            strokeWidth={ribbonStrokeWidth}
                            strokeLinecap="round"
                            style={{
                              mixBlendMode:
                                useCustomTileSkin && tileSkin.isDark ? 'screen' : 'multiply',
                            }}
                          />
                        </g>
                      );
                    })}

                  {/* Secret Golden Word Ribbon (once discovered!) */}
                  {secretGoldenFound && board.secretGoldenWord && (
                    <line
                      x1={cellCenter(board.secretGoldenWord.start).x}
                      y1={cellCenter(board.secretGoldenWord.start).y}
                      x2={cellCenter(board.secretGoldenWord.end).x}
                      y2={cellCenter(board.secretGoldenWord.end).y}
                      stroke="#F59E0B"
                      strokeOpacity={useCustomTileSkin && tileSkin.isDark ? 0.66 : 0.44}
                      strokeWidth={ribbonStrokeWidth}
                      strokeLinecap="round"
                      style={{
                        mixBlendMode:
                          useCustomTileSkin && tileSkin.isDark ? 'screen' : 'multiply',
                      }}
                    />
                  )}

                  {/* Wrong-Swipe Micro-Shake Fade Trail */}
                  {wrongFlash && (
                    <g key={wrongFlash.id} className="animate-wrong-swipe">
                      <line
                        x1={cellCenter(wrongFlash.start).x}
                        y1={cellCenter(wrongFlash.start).y}
                        x2={cellCenter(wrongFlash.end).x}
                        y2={cellCenter(wrongFlash.end).y}
                        stroke="#EF4444"
                        strokeOpacity={0.34}
                        strokeWidth={ribbonStrokeWidth * 0.92}
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* Active Upgraded Layered Drag Ribbon */}
                  {dragCells.length > 0 && (
                    <g>
                      {dragCells.length === 1 ? (
                        <>
                          <circle
                            cx={cellCenter(dragCells[0]).x}
                            cy={cellCenter(dragCells[0]).y}
                            r={ribbonStrokeWidth * 0.62}
                            fill={trailStyle.secondaryStroke}
                            fillOpacity={0.32}
                            filter={`url(#${trailSvgId}-glow)`}
                          />
                          <circle
                            cx={cellCenter(dragCells[0]).x}
                            cy={cellCenter(dragCells[0]).y}
                            r={ribbonStrokeWidth * 0.5}
                            fill={trailStyle.activeStroke}
                            fillOpacity={useCustomTileSkin && tileSkin.isDark ? 0.62 : 0.44}
                          />
                        </>
                      ) : (
                        <>
                          {/* Outer soft glow bloom */}
                          <line
                            x1={cellCenter(dragCells[0]).x}
                            y1={cellCenter(dragCells[0]).y}
                            x2={cellCenter(dragCells[dragCells.length - 1]).x}
                            y2={cellCenter(dragCells[dragCells.length - 1]).y}
                            stroke={trailStyle.secondaryStroke}
                            strokeOpacity={0.42}
                            strokeWidth={ribbonStrokeWidth * 1.32}
                            strokeLinecap="round"
                            filter={`url(#${trailSvgId}-glow)`}
                          />
                          {/* Core gradient/layered ribbon */}
                          <line
                            x1={cellCenter(dragCells[0]).x}
                            y1={cellCenter(dragCells[0]).y}
                            x2={cellCenter(dragCells[dragCells.length - 1]).x}
                            y2={cellCenter(dragCells[dragCells.length - 1]).y}
                            stroke={`url(#${trailSvgId}-grad)`}
                            strokeOpacity={useCustomTileSkin && tileSkin.isDark ? 0.72 : 0.54}
                            strokeWidth={ribbonStrokeWidth}
                            strokeLinecap="round"
                            style={{
                              mixBlendMode:
                                useCustomTileSkin && tileSkin.isDark ? 'screen' : 'multiply',
                            }}
                          />
                          {/* Inner crisp highlight filament */}
                          <line
                            x1={cellCenter(dragCells[0]).x}
                            y1={cellCenter(dragCells[0]).y}
                            x2={cellCenter(dragCells[dragCells.length - 1]).x}
                            y2={cellCenter(dragCells[dragCells.length - 1]).y}
                            stroke="#FFFFFF"
                            strokeOpacity={trailStyle.ribbonMode === 'neon' ? 0.42 : 0.28}
                            strokeWidth={Math.max(8, ribbonStrokeWidth * 0.24)}
                            strokeLinecap="round"
                          />
                          {/* Subtle leading-tip halo */}
                          <circle
                            cx={cellCenter(dragCells[dragCells.length - 1]).x}
                            cy={cellCenter(dragCells[dragCells.length - 1]).y}
                            r={ribbonStrokeWidth * 0.54}
                            fill="none"
                            stroke={trailStyle.secondaryStroke}
                            strokeOpacity={0.78}
                            strokeWidth={Math.max(5, ribbonStrokeWidth * 0.12)}
                          />
                        </>
                      )}
                    </g>
                  )}
                </svg>

                {/* Sparkle Confetti Canvas Layer */}
                <ParticleCanvas
                  ref={particleRef}
                  reducedMotion={save.settings.reducedMotion}
                  victoryFx={victoryFx}
                />

                {/* Crisp High-Legibility Letter Cells (z-20 strictly above watercolor pills) */}
                {board.grid.map((row, r) =>
                  row.map((letter, c) => {
                    const key = `${r},${c}`;
                    const isActive = activeCellSet.has(key);
                    const isLeading =
                      leadingDragCell !== null &&
                      leadingDragCell.r === r &&
                      leadingDragCell.c === c;
                    const isHintStart =
                      activeHint !== null &&
                      activeHint.startCell.r === r &&
                      activeHint.startCell.c === c;
                    const isHintSecond =
                      activeHint !== null &&
                      activeHint.stage === 2 &&
                      activeHint.secondCell !== null &&
                      activeHint.secondCell.r === r &&
                      activeHint.secondCell.c === c;
                    const popIndex = recentPop?.cellIndexMap.get(key);
                    const isRecentPop = recentPop !== null && popIndex !== undefined;
                    const popClass =
                      !recentPop || !isRecentPop || save.settings.reducedMotion
                        ? ''
                        : recentPop.combo >= 3
                        ? 'animate-pop-combo-3'
                        : recentPop.combo === 2
                        ? 'animate-pop-combo-2'
                        : 'animate-pop-found';

                    return (
                      <div
                        key={key}
                        data-cell={`${r}-${c}`}
                        className={`relative z-20 flex min-h-0 min-w-0 items-center justify-center font-extrabold transition-transform duration-100 ${
                          save.settings.highContrast ? 'ww-grid-letter-lg' : 'ww-grid-letter'
                        } ${isLeading ? 'scale-[1.16]' : isActive ? 'scale-[1.06]' : ''} ${popClass}`}
                        style={{
                          animationDelay:
                            isRecentPop && !save.settings.reducedMotion
                              ? `${popIndex * 36}ms`
                              : undefined,
                          color: save.settings.highContrast
                            ? '#09090B'
                            : useCustomTileSkin && tileSkin.letterColor
                            ? isActive
                              ? tileSkin.activeLetterColor
                              : tileSkin.letterColor
                            : isActive
                            ? '#111827'
                            : level.theme.ink,
                        }}
                      >
                        {isHintStart && (
                          <span
                            data-testid="hint-pulse-first"
                            aria-hidden="true"
                            className="animate-hint-beacon pointer-events-none absolute inset-[6%] -z-10 rounded-full border-2 border-[#f59e0b] bg-[#fef3c7]/80"
                          />
                        )}
                        {isHintSecond && (
                          <span
                            data-testid="hint-pulse-second"
                            aria-hidden="true"
                            className="animate-hint-beacon pointer-events-none absolute inset-[12%] -z-10 rounded-full border-2 border-dashed border-[#d97706] bg-[#fde68a]/65"
                          />
                        )}
                        <span>{letter}</span>
                      </div>
                    );
                  })
                )}

                {/* Anti-Cheat Pause Board Veil */}
                {isPaused && !isCompleted && (
                  <div
                    data-testid="pause-board-veil"
                    className="absolute inset-0 z-40 flex flex-col items-center justify-center rounded-[16px] bg-[#fffdf8]/95 text-center p-4"
                  >
                    <Pause className="h-8 w-8 text-[#5b536b]" aria-hidden="true" />
                    <p className="mt-2 font-display text-lg font-bold text-[#1e1a2e]">
                      Board Hidden While Paused
                    </p>
                    <p className="mt-0.5 text-xs text-[#645d54]">
                      Clock is safely frozen until you resume.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Phone Portrait: One-Handed Bottom Mode Words Tray */}
        {save.settings.wordsPosition === 'bottom' && renderMobileWordsTray()}

        {/* Tablet / Landscape Side Companion Panel (md+) — Simultaneous & Scannable */}
        <aside
          aria-label="Puzzle words and tools"
          data-testid="desktop-words-panel"
          className="hidden md:col-span-5 md:flex md:h-full md:min-h-0 md:flex-col md:justify-center md:gap-2.5 md:overflow-y-auto lg:col-span-4"
        >
          {/* Decorative Companion Diorama perched atop the Desktop Side Panel */}
          {companionsEnabled && companionId !== 'none' && (
            <div
              aria-hidden="true"
              className="pointer-events-none ww-parchment-card h-[72px] w-full shrink-0 overflow-hidden rounded-2xl border"
              style={{
                backgroundColor: save.settings.highContrast ? '#FFFFFF' : chapterPaper.cellTint,
                borderColor: boardBorderColor,
              }}
            >
              <CompanionStage
                companionId={companionId}
                styleId={companionStyleId}
                enabled={companionsEnabled}
                reducedMotion={save.settings.reducedMotion}
                wordFoundToken={wordFoundToken}
                combo={combo}
                bonusToken={bonusToken}
                isVictory={isCompleted || isClearingCascade}
                peekToken={peekToken}
              />
            </div>
          )}
          {/* Words to Find Card (all words visible simultaneously, zero scroll) */}
          <div
            className="ww-parchment-card rounded-3xl border p-3.5"
            style={{
              backgroundColor: save.settings.highContrast ? '#FFFFFF' : '#FFFDF9',
              borderColor: boardBorderColor,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold lg:text-lg">Words to Find</h2>
              <span className="text-xs font-bold opacity-70 tabular-nums">
                {board.placements.length - foundWords.length} left
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {board.placements.map((placement) => {
                const isFound = foundWordsSet.has(placement.word);
                const isHinted = activeHint?.word === placement.word;
                const isPrefixMatch = !isFound && prefixMatchedWords.has(placement.word);
                const isPhonetic = phoneticGlowWord === placement.word;

                return (
                  <button
                    key={placement.word}
                    type="button"
                    data-word-pill={placement.word}
                    onClick={() => handleWordChipClick(placement.word, isFound)}
                    style={
                      isFound
                        ? {
                            backgroundColor: `${placement.color}22`,
                            borderColor: `${placement.color}55`,
                          }
                        : isPrefixMatch
                        ? {
                            backgroundColor: `${level.theme.accent}16`,
                            borderColor: level.theme.accent,
                          }
                        : undefined
                    }
                    className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-xs font-extrabold tracking-wide transition-transform duration-150 cursor-pointer ${
                      isFound
                        ? 'line-through opacity-60'
                        : isHinted
                        ? 'border-[#f59e0b] bg-[#fef9e7] text-[#78350f]'
                        : isPrefixMatch
                        ? 'scale-[1.03]'
                        : 'border-black/10 bg-white/90 hover:border-black/25'
                    } ${isPhonetic ? 'animate-phonetic-pulse ring-2 ring-[#f59e0b]' : ''}`}
                  >
                    <span className="truncate">{placement.word}</span>
                    {isFound ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: placement.color }}
                        aria-hidden="true"
                      />
                    ) : isHinted ? (
                      <Lightbulb className="h-3.5 w-3.5 shrink-0 text-[#d97706]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live 3-Star Pace Card */}
          <div
            data-testid="desktop-star-pace"
            className="ww-parchment-card rounded-3xl border p-3.5"
            style={{
              backgroundColor: save.settings.highContrast ? '#FFFFFF' : '#FFFDF9',
              borderColor: boardBorderColor,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= projectedScore.stars
                        ? 'fill-[#f59e0b] text-[#b45309]'
                        : 'fill-[#ece6da] text-[#ccc3b3]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
                <span className="font-mono-num text-sm font-extrabold">
                  {projectedScore.totalScore.toLocaleString()}
                </span>
                <span className="text-[11px] font-semibold opacity-65">pts pace</span>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  projectedScore.stars === 3
                    ? 'bg-[#fef3c7] text-[#92400e]'
                    : 'bg-black/6 text-current opacity-85'
                }`}
              >
                {projectedScore.stars === 3
                  ? '3★ Pace!'
                  : `+${projectedScore.pointsToNextStar} to ${projectedScore.stars + 1}★`}
              </span>
            </div>

            <div className="relative mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      (projectedScore.totalScore / projectedScore.starThresholds.threeStar) * 100
                    )
                  )}%`,
                  background:
                    projectedScore.stars === 3
                      ? 'linear-gradient(90deg, #f59e0b 0%, #eab308 100%)'
                      : projectedScore.stars === 2
                      ? '#0284c7'
                      : '#16a34a',
                }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-semibold opacity-80 tabular-nums">
              <span>Speed +{projectedScore.speedBonus}</span>
              <span>
                {hintsUsed === 0 ? 'Clean +300' : `${hintsUsed} hint (+${projectedScore.hintBonus})`}
              </span>
              <span>3★ ≥ {projectedScore.starThresholds.threeStar}</span>
            </div>
          </div>

          {/* Smart Hint + Direction Peek Card */}
          <div
            className="ww-parchment-card rounded-3xl border p-3.5"
            style={{
              backgroundColor: save.settings.highContrast ? '#FFFFFF' : '#FFFDF9',
              borderColor: boardBorderColor,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold lg:text-base">Smart Hint &amp; Whisper</h2>
              <span className="text-[11px] font-bold opacity-75">
                {activeHint?.stage === 1
                  ? 'Free Direction Peek'
                  : freeHintsLeft > 0
                  ? '1 Free Hint'
                  : `${WHISPER_PEEK_COST} coins`}
              </span>
            </div>

            {activeHint ? (
              <div
                data-testid="whisper-clue-box"
                className="mt-2 rounded-2xl border border-[#f3d48c] bg-[#fffbeb] p-2.5 text-xs text-[#4a3410]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wide text-[#a16207]">
                  <span>{activeHint.word}</span>
                  <span>
                    {activeHint.stage === 2 ? activeHint.directionLabel : '1st Letter Pulsing'}
                  </span>
                </div>
                <p className="mt-1 italic leading-snug">“{activeHint.whisper}”</p>
              </div>
            ) : (
              <p className="mt-1 text-[11px] leading-snug opacity-75">
                Tap to pulse 1st letter + clue (0 hints = +300 Clean-Play pts).
              </p>
            )}

            <button
              type="button"
              onClick={() => triggerSmartHint()}
              data-testid="whisper-peek-btn"
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
              style={{
                backgroundColor: level.theme.accent,
                color: level.theme.accentContrast,
              }}
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {activeHint?.stage === 1
                  ? `Direction Peek (${activeHint.word})`
                  : freeHintsLeft > 0
                  ? 'Use Free Smart Hint'
                  : `Smart Hint (${WHISPER_PEEK_COST} coins)`}
              </span>
            </button>
          </div>

          {/* Secret Golden Word & Bonus Card */}
          <div
            className="ww-parchment-card rounded-3xl border p-3"
            style={{
              backgroundColor: save.settings.highContrast ? '#FFFFFF' : '#FFFDF9',
              borderColor: boardBorderColor,
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 text-[#b45309]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Secret Golden Word</span>
              </span>
              <span className="tabular-nums text-[11px] opacity-80">
                {secretGoldenFound && board.secretGoldenWord
                  ? `★ ${board.secretGoldenWord.word} (+200 pts)`
                  : '1 hidden · +200 pts'}
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] opacity-80">
              <span>Bonus Words (+75 pts ea): {foundBonusWords.length}</span>
              {combo >= 2 && (
                <span className="font-bold text-[#7c3aed]">x{combo} Combo Streak!</span>
              )}
            </div>
            {foundBonusWords.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#8a4b08]">
                {foundBonusWords.slice(0, 8).map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* 3. ULTRA-SLIM FOOTER (~24px) — Pace Targets + Copyable Seed Chip */}
      <footer
        data-testid="game-slim-footer"
        className="flex h-7 shrink-0 items-center justify-between gap-2 px-3 text-[10px] font-semibold tabular-nums sm:px-6 sm:text-[11px]"
      >
        <div className="flex min-w-0 items-center gap-1.5 opacity-80 truncate">
          <span className="inline-flex items-center gap-0.5 shrink-0">
            <Zap className="h-3 w-3 text-[#d98a16]" aria-hidden="true" />
            <span>
              <span className="hidden sm:inline">Lightning </span>≤
              {formatDuration(level.difficulty.speedThresholds.lightningSec)}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">
            Speedy ≤{formatDuration(level.difficulty.speedThresholds.speedySec)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">
            Cozy ≤{formatDuration(level.difficulty.speedThresholds.cozySec)}
          </span>
        </div>

        <button
          type="button"
          data-testid="seed-share-chip"
          onClick={(e) => {
            e.currentTarget.blur();
            playUiTap(save.settings.soundEnabled);
            onOpenSeedShare(seed, level.id);
          }}
          title={`Share or replay seed ${formatShareCode(level.id, seed)}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/6 px-2 py-0.5 font-mono-num text-[10px] font-bold transition-colors hover:bg-black/12 cursor-pointer"
        >
          <span>#{seed}</span>
          <Copy className="h-2.5 w-2.5 opacity-70" aria-hidden="true" />
        </button>
      </footer>
    </div>
  );
}
