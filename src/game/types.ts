export type DirectionKey = 'E' | 'S' | 'SE' | 'NE' | 'W' | 'N' | 'NW' | 'SW';

export interface DirectionVector {
  key: DirectionKey;
  dr: number;
  dc: number;
  isForward: boolean;
  isDiagonal: boolean;
  label: string;
}

export const DIRECTIONS: Record<DirectionKey, DirectionVector> = {
  E: { key: 'E', dr: 0, dc: 1, isForward: true, isDiagonal: false, label: 'Across (Right)' },
  S: { key: 'S', dr: 1, dc: 0, isForward: true, isDiagonal: false, label: 'Down' },
  SE: { key: 'SE', dr: 1, dc: 1, isForward: true, isDiagonal: true, label: 'Diagonal Down-Right' },
  NE: { key: 'NE', dr: -1, dc: 1, isForward: true, isDiagonal: true, label: 'Diagonal Up-Right' },
  W: { key: 'W', dr: 0, dc: -1, isForward: false, isDiagonal: false, label: 'Reversed Left' },
  N: { key: 'N', dr: -1, dc: 0, isForward: false, isDiagonal: false, label: 'Reversed Up' },
  NW: { key: 'NW', dr: -1, dc: -1, isForward: false, isDiagonal: true, label: 'Reversed Up-Left' },
  SW: { key: 'SW', dr: 1, dc: -1, isForward: false, isDiagonal: true, label: 'Reversed Down-Left' },
};

export const ALL_DIRECTION_KEYS: DirectionKey[] = ['E', 'S', 'SE', 'NE', 'W', 'N', 'NW', 'SW'];

export type DifficultyTier = 'Easy-Medium' | 'Medium' | 'Medium-Hard' | 'Hard';

export interface CellCoord {
  r: number;
  c: number;
}

export interface WordEntry {
  word: string;
  whisper: string;
}

export interface LevelThemeTokens {
  /** Subtle ambient page background */
  canvasBg: string;
  /** Decorative accent wash / gradient stop */
  canvasAccent: string;
  /** Board paper surface */
  boardBg: string;
  /** Board hairline border */
  boardBorder: string;
  /** Primary deep text */
  ink: string;
  /** Secondary muted text */
  mutedInk: string;
  /** Signature accent color */
  accent: string;
  /** Accessible foreground on accent */
  accentContrast: string;
  /** Difficulty pill tint */
  pillBg: string;
  /** Difficulty pill text */
  pillText: string;
  /** Soft map card surface */
  cardBg: string;
  /** Palette of found-word highlighter ribbons */
  trailPalette: string[];
}

export interface SpeedThresholds {
  lightningSec: number;
  speedySec: number;
  cozySec: number;
}

export type SpeedTierId = 'lightning' | 'speedy' | 'cozy' | 'relaxed';

export interface LevelDifficultySpec {
  levelId: number;
  tier: DifficultyTier;
  gridSize: number;
  wordCount: number;
  minForwardDiagonals: number;
  maxForwardDiagonals: number;
  exactReversedCount: number;
  exactReversedDiagonals: number;
  allowedDirections: DirectionKey[];
  decoyRate: number;
  avgWordLength: number;
  speedThresholds: SpeedThresholds;
  baseClearCoins: number;
}

export interface LevelDefinition {
  id: number;
  slug: string;
  title: string;
  atmosphere: string;
  chapter: 1 | 2 | 3 | 4;
  tier: DifficultyTier;
  icon: string;
  iconLabel: string;
  theme: LevelThemeTokens;
  words: WordEntry[];
  bonusWords: string[];
  difficulty: LevelDifficultySpec;
}

export interface PlacedWord {
  word: string;
  whisper: string;
  start: CellCoord;
  end: CellCoord;
  direction: DirectionKey;
  cells: CellCoord[];
  color: string;
}

export interface SecretGoldenWordPlacement {
  word: string;
  start: CellCoord;
  end: CellCoord;
  direction: DirectionKey;
  cells: CellCoord[];
}

export interface GeneratedBoard {
  levelId: number;
  seed: number;
  gridSize: number;
  grid: string[][];
  placements: PlacedWord[];
  secretGoldenWord: SecretGoldenWordPlacement | null;
  decoyCellsCount: number;
}

export interface LevelProgress {
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestTimeSec: number | null;
  bestBonusCount: number;
  totalBonusFound: number;
  plays: number;
}

export type WordsPosition = 'top' | 'bottom';

export interface GameSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  highContrast: boolean;
  showTimer: boolean;
  unlockAllTestMode: boolean;
  readAloud: boolean;
  livePrefixAssist: boolean;
  wordsPosition: WordsPosition;
}

export type TrailStyleId =
  | 'sunbeam'
  | 'cotton-candy'
  | 'starlight'
  | 'emerald-firefly'
  | 'aurora-prism'
  | 'retro-neon';

export type BoardPaperId = 'ivory-linen' | 'warm-parchment' | 'moonlit-vellum' | 'mint-botanical';

export interface ShopItem {
  id: string;
  kind: 'trail' | 'paper' | 'sticker';
  name: string;
  description: string;
  price: number;
  previewColor: string;
  secondaryColor: string;
  styleId?: TrailStyleId | BoardPaperId;
  stickerId?: string;
}

export interface StickerDefinition {
  id: string;
  name: string;
  caption: string;
  emoji: string;
  bg: string;
  ring: string;
  source: 'milestone' | 'shop';
  unlockHint: string;
}

export interface SaveStateV2 {
  version: 2;
  coins: number;
  unlockedUpTo: number;
  totalWordsFound: number;
  totalBonusWords: number;
  secretWordsFound: number;
  dailyCompletedDate: string | null;
  levels: Record<number, LevelProgress>;
  ownedItems: string[];
  equippedTrail: TrailStyleId;
  equippedPaper: BoardPaperId;
  unlockedStickers: string[];
  pinnedStickerId: string | null;
  settings: GameSettings;
}

export type AppScreen = 'title' | 'map' | 'playing';
