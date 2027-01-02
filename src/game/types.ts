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

export type DifficultyTier = 'Easy-Medium' | 'Medium' | 'Medium-Hard' | 'Hard' | 'Expert' | 'Master';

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

export interface StarThresholds {
  oneStar: number;
  twoStar: number;
  threeStar: number;
}

export interface ScoreBreakdown {
  wordScore: number;
  speedBonus: number;
  hintBonus: number;
  streakBonus: number;
  bonusWordScore: number;
  goldenWordScore: number;
  totalScore: number;
  stars: 1 | 2 | 3;
  nextStarScore: number | null;
  pointsToNextStar: number;
  starThresholds: StarThresholds;
  speedTier: SpeedTierId;
  speedLabel: string;
  speedBonusCoins: number;
}

export interface LevelBestRun {
  score: number;
  stars: 1 | 2 | 3;
  elapsedSec: number;
  hintsUsed: number;
  bonusCount: number;
  maxCombo: number;
  completedAt: string;
}

export interface DailyRunRecord extends LevelBestRun {
  dateKey: string;
  levelId: number;
  seed: number;
}

export interface PlayerProfile {
  displayName: string;
  avatarEmoji: string;
}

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
  starThresholds: StarThresholds;
  baseClearCoins: number;
}

export interface LevelDefinition {
  id: number;
  slug: string;
  title: string;
  atmosphere: string;
  chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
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
  bestScore: number;
  bestRun: LevelBestRun | null;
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
  musicEnabled?: boolean;
  sfxEnabled?: boolean;
  companionsEnabled?: boolean;
}

export type TrailStyleId =
  | 'sunbeam'
  | 'cotton-candy'
  | 'starlight'
  | 'emerald-firefly'
  | 'aurora-prism'
  | 'retro-neon';

export type BoardPaperId = 'ivory-linen' | 'warm-parchment' | 'moonlit-vellum' | 'mint-botanical';

export type TileSkinId =
  | 'classic-ink'
  | 'honey-stamp'
  | 'sea-glass'
  | 'lavender-press'
  | 'starlight-gold'
  | 'berry-enamel'
  | 'arctic-slate';

export type VictoryEffectId =
  | 'storybook-confetti'
  | 'lantern-glow'
  | 'petal-shower'
  | 'prism-fireworks'
  | 'comet-rain';

export type MusicTrackId =
  | 'none'
  | 'cozy-acoustic'
  | 'music-box-lullaby'
  | 'starlight-lofi'
  | 'synthwave-drift'
  | 'forest-harp';

export type SfxPackId =
  | 'storybook-chime'
  | 'soft-marimba'
  | 'crystal-harp'
  | 'retro-arcade'
  | 'cozy-woodblock';

export type CompanionId =
  | 'none'
  | 'penguins-duo'
  | 'zookeeper-t'
  | 'zookeeper-e'
  | 't-and-e-couple'
  | 'full-crew';

export type CompanionStyleId =
  | 'scarf-berry'
  | 'scarf-sky'
  | 'scarf-gold'
  | 'theme-igloo'
  | 'theme-pine'
  | 'theme-lantern';

export type TrailParticleShape = 'sparkle' | 'ember' | 'petal' | 'prism' | 'star';
export type TrailRibbonMode = 'layered' | 'rainbow' | 'comet' | 'neon';
export type ActiveShopTabKind = 'trail' | 'tile' | 'fx' | 'companion' | 'music' | 'sfx';

export interface DailyChallengeInfo {
  dateKey: string;
  levelId: number;
  seed: number;
  bonusCoins: number;
  shareCode: string;
  nextResetMs?: number;
  slotLabel?: string;
}

export interface ShopItem {
  id: string;
  kind:
    | 'trail'
    | 'paper'
    | 'tile'
    | 'fx'
    | 'sticker'
    | 'companion'
    | 'companion-style'
    | 'music'
    | 'sfx';
  name: string;
  description: string;
  price: number;
  previewColor: string;
  secondaryColor: string;
  styleId?:
    | TrailStyleId
    | BoardPaperId
    | TileSkinId
    | VictoryEffectId
    | CompanionId
    | CompanionStyleId
    | MusicTrackId
    | SfxPackId;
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

export interface StarMilestoneChest {
  id: string;
  starsRequired: number;
  name: string;
  emoji: string;
  coinsReward: number;
  subtitle: string;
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
  equippedTileSkin?: TileSkinId;
  equippedVictoryFx?: VictoryEffectId;
  equippedMusic?: MusicTrackId;
  equippedSfxPack?: SfxPackId;
  equippedCompanion?: CompanionId;
  equippedCompanionStyle?: CompanionStyleId;
  hourlyCompletedSlots?: string[];
  unlockedStickers: string[];
  pinnedStickerId: string | null;
  playerProfile: PlayerProfile;
  claimedMilestoneChests: string[];
  dailyRuns: Record<string, DailyRunRecord>;
  settings: GameSettings;
}

export interface GlobalLeaderboardEntry {
  id: string;
  displayName: string;
  avatarEmoji: string;
  totalStars: number;
  totalScore: number;
  levelsCompleted: number;
  threeStarCount: number;
  isPlayer: boolean;
  badge?: string;
}

export interface LevelLeaderboardEntry {
  id: string;
  displayName: string;
  avatarEmoji: string;
  score: number;
  stars: 1 | 2 | 3;
  elapsedSec: number;
  hintsUsed: number;
  bonusCount: number;
  maxCombo: number;
  isPlayer: boolean;
  completedAt?: string;
}

export type LeaderboardTab = 'global' | 'level' | 'daily';

export type AppScreen = 'title' | 'map' | 'playing';
