import {
  BoardPaperId,
  SaveStateV2,
  ShopItem,
  StickerDefinition,
  TileSkinId,
  TrailStyleId,
  VictoryEffectId,
} from './types';

export interface TrailStyleConfig {
  id: TrailStyleId;
  name: string;
  activeStroke: string;
  activeGlow: string;
  particleColors: string[];
}

export const TRAIL_STYLES: Record<TrailStyleId, TrailStyleConfig> = {
  sunbeam: {
    id: 'sunbeam',
    name: 'Sunbeam Ribbon',
    activeStroke: '#F59E0B',
    activeGlow: 'rgba(245, 158, 11, 0.45)',
    particleColors: ['#F59E0B', '#FBBF24', '#FEF08A', '#FB923C'],
  },
  'cotton-candy': {
    id: 'cotton-candy',
    name: 'Cotton Candy Glow',
    activeStroke: '#EC4899',
    activeGlow: 'rgba(236, 72, 153, 0.42)',
    particleColors: ['#F472B6', '#C084FC', '#38BDF8', '#FBCFE8'],
  },
  starlight: {
    id: 'starlight',
    name: 'Starlight Comet',
    activeStroke: '#6366F1',
    activeGlow: 'rgba(99, 102, 241, 0.45)',
    particleColors: ['#818CF8', '#38BDF8', '#FDE047', '#C4B5FD'],
  },
  'emerald-firefly': {
    id: 'emerald-firefly',
    name: 'Emerald Firefly',
    activeStroke: '#10B981',
    activeGlow: 'rgba(16, 185, 129, 0.45)',
    particleColors: ['#34D399', '#A3E635', '#FDE047', '#2DD4BF'],
  },
  'retro-neon': {
    id: 'retro-neon',
    name: 'Retro Diner Pop',
    activeStroke: '#E11D48',
    activeGlow: 'rgba(225, 29, 72, 0.42)',
    particleColors: ['#FB7185', '#38BDF8', '#FBBF24', '#F43F5E'],
  },
  'aurora-prism': {
    id: 'aurora-prism',
    name: 'Aurora Prism',
    activeStroke: '#7C3AED',
    activeGlow: 'rgba(124, 58, 237, 0.48)',
    particleColors: ['#8B5CF6', '#EC4899', '#06B6D4', '#34D399', '#FBBF24'],
  },
};

export interface BoardPaperConfig {
  id: BoardPaperId;
  name: string;
  bgOverride: string | null;
  borderOverride: string | null;
  cellTint: string;
}

export const BOARD_PAPERS: Record<BoardPaperId, BoardPaperConfig> = {
  'ivory-linen': {
    id: 'ivory-linen',
    name: 'Theme Default Paper',
    bgOverride: null,
    borderOverride: null,
    cellTint: 'rgba(255,255,255,0.65)',
  },
  'warm-parchment': {
    id: 'warm-parchment',
    name: 'Warm Storybook Parchment',
    bgOverride: '#FDF8EC',
    borderOverride: '#DFC99B',
    cellTint: 'rgba(253, 248, 236, 0.85)',
  },
  'moonlit-vellum': {
    id: 'moonlit-vellum',
    name: 'Moonlit Lavender Vellum',
    bgOverride: '#F6F4FD',
    borderOverride: '#CBC2EA',
    cellTint: 'rgba(246, 244, 253, 0.88)',
  },
  'mint-botanical': {
    id: 'mint-botanical',
    name: 'Botanical Sage Press',
    bgOverride: '#F3FAF5',
    borderOverride: '#B6D9C2',
    cellTint: 'rgba(243, 250, 245, 0.88)',
  },
};

export interface TileSkinConfig {
  id: TileSkinId;
  name: string;
  cellBg: string;
  cellBorder: string;
  cellRadius: string;
  letterColor: string | null;
  activeLetterColor: string;
  shadow: string;
  isDark: boolean;
  previewLetters: readonly [string, string, string];
}

export const TILE_SKINS: Record<TileSkinId, TileSkinConfig> = {
  'classic-ink': {
    id: 'classic-ink',
    name: 'Classic Ink',
    cellBg: 'transparent',
    cellBorder: 'transparent',
    cellRadius: '8px',
    letterColor: null,
    activeLetterColor: '#111827',
    shadow: 'none',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'honey-stamp': {
    id: 'honey-stamp',
    name: 'Honey Stamp',
    cellBg: 'rgba(254, 243, 199, 0.86)',
    cellBorder: 'rgba(217, 119, 6, 0.42)',
    cellRadius: '10px',
    letterColor: '#5C3006',
    activeLetterColor: '#2E1602',
    shadow: 'inset 0 -2px 0 rgba(180, 83, 9, 0.16)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'sea-glass': {
    id: 'sea-glass',
    name: 'Sea Glass',
    cellBg: 'rgba(204, 251, 241, 0.72)',
    cellBorder: 'rgba(13, 148, 136, 0.34)',
    cellRadius: '11px',
    letterColor: '#114B47',
    activeLetterColor: '#062D2A',
    shadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.8)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'lavender-press': {
    id: 'lavender-press',
    name: 'Lavender Press',
    cellBg: 'rgba(243, 232, 255, 0.82)',
    cellBorder: 'rgba(147, 51, 234, 0.3)',
    cellRadius: '9px',
    letterColor: '#4A1D6E',
    activeLetterColor: '#280A42',
    shadow: 'inset 0 -2px 0 rgba(180, 145, 58, 0.24)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'starlight-gold': {
    id: 'starlight-gold',
    name: 'Starlight Gold',
    cellBg: '#1E1B3A',
    cellBorder: 'rgba(245, 198, 92, 0.7)',
    cellRadius: '10px',
    letterColor: '#FDE68A',
    activeLetterColor: '#FFFBEB',
    shadow: 'inset 0 1px 0 rgba(253, 230, 138, 0.25)',
    isDark: true,
    previewLetters: ['A', 'B', 'C'],
  },
};

export interface VictoryEffectConfig {
  id: VictoryEffectId;
  name: string;
  palette: string[];
  description: string;
}

export const VICTORY_EFFECTS: Record<VictoryEffectId, VictoryEffectConfig> = {
  'storybook-confetti': {
    id: 'storybook-confetti',
    name: 'Storybook Confetti',
    palette: ['#F59E0B', '#FDE047', '#FB923C', '#EC4899', '#38BDF8'],
    description: 'Cheerful tumbling confetti ribbons and golden sparks.',
  },
  'lantern-glow': {
    id: 'lantern-glow',
    name: 'Lantern Glow',
    palette: ['#F59E0B', '#FBBF24', '#FEF08A', '#F97316'],
    description: 'Warm floating sky-lantern orbs rising softly with amber sparks.',
  },
  'petal-shower': {
    id: 'petal-shower',
    name: 'Petal Shower',
    palette: ['#F9A8D4', '#FBCFE8', '#DDD6FE', '#FEF3C7'],
    description: 'Soft pastel blossom petals fluttering gently across the page.',
  },
  'prism-fireworks': {
    id: 'prism-fireworks',
    name: 'Prism Fireworks',
    palette: ['#8B5CF6', '#EC4899', '#06B6D4', '#10B981', '#FBBF24'],
    description: 'Vibrant starburst rings and sparkling rainbow fountains.',
  },
  'comet-rain': {
    id: 'comet-rain',
    name: 'Comet Rain',
    palette: ['#38BDF8', '#818CF8', '#FDE047', '#FFFFFF'],
    description: 'Glittering stardust comets streaking diagonally across the grid.',
  },
};

export const STICKERS: readonly StickerDefinition[] = [
  {
    id: 'sunny-sprout',
    name: 'Sunny Sprout',
    caption: 'Your very first chapter step in Word Wonder.',
    emoji: '🌱',
    bg: '#FEF3C7',
    ring: '#F59E0B',
    source: 'milestone',
    unlockHint: 'Complete any 1 level',
  },
  {
    id: 'lightning-quill',
    name: 'Lightning Quill',
    caption: 'Swift eyes and nimble fingers!',
    emoji: '⚡',
    bg: '#E0F2FE',
    ring: '#0284C7',
    source: 'milestone',
    unlockHint: 'Earn a Lightning speed clear',
  },
  {
    id: 'bonus-bee',
    name: 'Bonus Honeybee',
    caption: 'Collector of hidden side-path treasures.',
    emoji: '🐝',
    bg: '#FEF9C3',
    ring: '#CA8A04',
    source: 'milestone',
    unlockHint: 'Discover 5 bonus words total',
  },
  {
    id: 'chapter-explorer',
    name: 'Horizon Compass',
    caption: 'Master of the first storybook chapter.',
    emoji: '🧭',
    bg: '#DCFCE7',
    ring: '#16A34A',
    source: 'milestone',
    unlockHint: 'Complete 6 levels',
  },
  {
    id: 'star-collector',
    name: 'Constellation Crown',
    caption: 'Shining brightly across thirty earned stars!',
    emoji: '👑',
    bg: '#EDE9FE',
    ring: '#7C3AED',
    source: 'milestone',
    unlockHint: 'Earn 30 total stars',
  },
  {
    id: 'aurora-owl',
    name: 'Aurora Dream Owl',
    caption: 'Grand finisher of Dreamland & Imagination.',
    emoji: '🦉',
    bg: '#FCE7F3',
    ring: '#DB2777',
    source: 'milestone',
    unlockHint: 'Complete Level 20',
  },
  {
    id: 'lexicon-crown',
    name: 'Grand Lexicon Crown',
    caption: 'Supreme champion of all forty Word Wonder realms.',
    emoji: '👑',
    bg: '#FEF3C7',
    ring: '#B45309',
    source: 'milestone',
    unlockHint: 'Complete Level 40',
  },
  {
    id: 'teacup-cat',
    name: 'Teacup Kitten',
    caption: 'Purrs quietly beside rainy-day puzzles.',
    emoji: '🐱',
    bg: '#FFEDD5',
    ring: '#EA580C',
    source: 'shop',
    unlockHint: 'Available in Coin Shop',
  },
  {
    id: 'astro-fox',
    name: 'Starlight Fox',
    caption: 'Leaps lightly from comet tail to comet tail.',
    emoji: '🦊',
    bg: '#E0E7FF',
    ring: '#4F46E5',
    source: 'shop',
    unlockHint: 'Available in Coin Shop',
  },
  {
    id: 'coral-whale',
    name: 'Lagoon Whale',
    caption: 'Hums soft melodies beneath turquoise reefs.',
    emoji: '🐳',
    bg: '#CCFBF1',
    ring: '#0D9488',
    source: 'shop',
    unlockHint: 'Available in Coin Shop',
  },
  {
    id: 'rainbow-unicorn',
    name: 'Prism Unicorn',
    caption: 'Leaves iridescent sparkles on every word.',
    emoji: '🦄',
    bg: '#FAE8FF',
    ring: '#C026D3',
    source: 'shop',
    unlockHint: 'Available in Coin Shop',
  },
];

/**
 * Calibrated Coin Shop pricing curve across Levels 1-40:
 * Players earn steady coins per stage clear (+bonus words & milestone chests),
 * unlocking trails, papers, tile skins, victory FX, and stickers purely cosmetically.
 */
export const SHOP_ITEMS: readonly ShopItem[] = [
  {
    id: 'trail-sunbeam',
    kind: 'trail',
    name: 'Sunbeam Ribbon',
    description: 'Warm golden trail with honey-gold sparks.',
    price: 0,
    previewColor: '#F59E0B',
    secondaryColor: '#FDE68A',
    styleId: 'sunbeam',
  },
  {
    id: 'trail-cotton-candy',
    kind: 'trail',
    name: 'Cotton Candy Glow',
    description: 'Pastel rose-lilac watercolor ribbon & sparkles.',
    price: 75,
    previewColor: '#EC4899',
    secondaryColor: '#FBCFE8',
    styleId: 'cotton-candy',
  },
  {
    id: 'trail-emerald-firefly',
    kind: 'trail',
    name: 'Emerald Firefly',
    description: 'Woodland jade glow trailing twinkling fireflies.',
    price: 120,
    previewColor: '#10B981',
    secondaryColor: '#A7F3D0',
    styleId: 'emerald-firefly',
  },
  {
    id: 'trail-starlight',
    kind: 'trail',
    name: 'Starlight Comet',
    description: 'Cosmic indigo trail dusted with stardust sparks.',
    price: 165,
    previewColor: '#6366F1',
    secondaryColor: '#C7D2FE',
    styleId: 'starlight',
  },
  {
    id: 'trail-retro-neon',
    kind: 'trail',
    name: 'Retro Diner Pop',
    description: 'Cherry-red & sky-blue jukebox shimmer ribbon.',
    price: 210,
    previewColor: '#E11D48',
    secondaryColor: '#FDA4AF',
    styleId: 'retro-neon',
  },
  {
    id: 'trail-aurora-prism',
    kind: 'trail',
    name: 'Aurora Prism',
    description: 'Iridescent finale trail bursting with rainbow flecks.',
    price: 280,
    previewColor: '#7C3AED',
    secondaryColor: '#DDD6FE',
    styleId: 'aurora-prism',
  },
  {
    id: 'paper-ivory-linen',
    kind: 'paper',
    name: 'Theme Default Paper',
    description: 'Adapts naturally to each stage’s storybook palette.',
    price: 0,
    previewColor: '#FFFDF7',
    secondaryColor: '#E4D8AF',
    styleId: 'ivory-linen',
  },
  {
    id: 'paper-warm-parchment',
    kind: 'paper',
    name: 'Warm Parchment',
    description: 'Sun-warmed cream linen board for cozy reading.',
    price: 95,
    previewColor: '#FDF8EC',
    secondaryColor: '#DFC99B',
    styleId: 'warm-parchment',
  },
  {
    id: 'paper-mint-botanical',
    kind: 'paper',
    name: 'Botanical Sage Press',
    description: 'Crisp mint-tinted botanical stationery texture.',
    price: 145,
    previewColor: '#F3FAF5',
    secondaryColor: '#B6D9C2',
    styleId: 'mint-botanical',
  },
  {
    id: 'paper-moonlit-vellum',
    kind: 'paper',
    name: 'Moonlit Vellum',
    description: 'Soft lavender twilight stationery with deep ink.',
    price: 195,
    previewColor: '#F6F4FD',
    secondaryColor: '#CBC2EA',
    styleId: 'moonlit-vellum',
  },
  {
    id: 'sticker-teacup-cat',
    kind: 'sticker',
    name: 'Teacup Kitten Sticker',
    description: 'Pin this cozy café companion to your Stage Map.',
    price: 60,
    previewColor: '#FFEDD5',
    secondaryColor: '#EA580C',
    stickerId: 'teacup-cat',
  },
  {
    id: 'sticker-astro-fox',
    kind: 'sticker',
    name: 'Starlight Fox Sticker',
    description: 'A playful cosmic explorer for your Sticker Book.',
    price: 110,
    previewColor: '#E0E7FF',
    secondaryColor: '#4F46E5',
    stickerId: 'astro-fox',
  },
  {
    id: 'sticker-coral-whale',
    kind: 'sticker',
    name: 'Lagoon Whale Sticker',
    description: 'Gentle ocean friend for your scrapbook badge.',
    price: 160,
    previewColor: '#CCFBF1',
    secondaryColor: '#0D9488',
    stickerId: 'coral-whale',
  },
  {
    id: 'sticker-rainbow-unicorn',
    kind: 'sticker',
    name: 'Prism Unicorn Sticker',
    description: 'Legendary shimmering crest for grand masters.',
    price: 240,
    previewColor: '#FAE8FF',
    secondaryColor: '#C026D3',
    stickerId: 'rainbow-unicorn',
  },
  // Tile Skins (purely visual letter-tile appearance)
  {
    id: 'tile-classic-ink',
    kind: 'tile',
    name: 'Classic Ink',
    description: 'Open storybook lettering resting directly on the page.',
    price: 0,
    previewColor: '#FFFDF7',
    secondaryColor: '#D6CFC0',
    styleId: 'classic-ink',
  },
  {
    id: 'tile-honey-stamp',
    kind: 'tile',
    name: 'Honey Stamp',
    description: 'Warm amber rounded letter stamps with toasted rims.',
    price: 110,
    previewColor: '#FEF3C7',
    secondaryColor: '#D97706',
    styleId: 'honey-stamp',
  },
  {
    id: 'tile-sea-glass',
    kind: 'tile',
    name: 'Sea Glass',
    description: 'Frosted teal translucent tiles brushed by ocean breeze.',
    price: 165,
    previewColor: '#CCFBF1',
    secondaryColor: '#0D9488',
    styleId: 'sea-glass',
  },
  {
    id: 'tile-lavender-press',
    kind: 'tile',
    name: 'Lavender Press',
    description: 'Soft embossed plum lettering framed with warm gold trim.',
    price: 230,
    previewColor: '#F3E8FF',
    secondaryColor: '#9333EA',
    styleId: 'lavender-press',
  },
  {
    id: 'tile-starlight-gold',
    kind: 'tile',
    name: 'Starlight Gold',
    description: 'Midnight-ink collector tiles etched with gleaming gold rims.',
    price: 340,
    previewColor: '#1E1B3A',
    secondaryColor: '#F5C65C',
    styleId: 'starlight-gold',
  },
  // Victory Effects (celebratory particle burst styles)
  {
    id: 'fx-storybook-confetti',
    kind: 'fx',
    name: 'Storybook Confetti',
    description: 'Cheerful tumbling confetti ribbons and golden sparks.',
    price: 0,
    previewColor: '#FEF3C7',
    secondaryColor: '#F59E0B',
    styleId: 'storybook-confetti',
  },
  {
    id: 'fx-lantern-glow',
    kind: 'fx',
    name: 'Lantern Glow',
    description: 'Warm floating lantern orbs rising softly with golden sparks.',
    price: 125,
    previewColor: '#FFEDD5',
    secondaryColor: '#F97316',
    styleId: 'lantern-glow',
  },
  {
    id: 'fx-petal-shower',
    kind: 'fx',
    name: 'Petal Shower',
    description: 'Soft pastel blossom ribbons drifting gracefully downward.',
    price: 185,
    previewColor: '#FCE7F3',
    secondaryColor: '#EC4899',
    styleId: 'petal-shower',
  },
  {
    id: 'fx-prism-fireworks',
    kind: 'fx',
    name: 'Prism Fireworks',
    description: 'Vibrant starburst rings and sparkling rainbow fountains.',
    price: 275,
    previewColor: '#EDE9FE',
    secondaryColor: '#8B5CF6',
    styleId: 'prism-fireworks',
  },
  {
    id: 'fx-comet-rain',
    kind: 'fx',
    name: 'Comet Rain',
    description: 'Diagonal glittering stardust streaks across the sky.',
    price: 360,
    previewColor: '#E0F2FE',
    secondaryColor: '#0284C7',
    styleId: 'comet-rain',
  },
];

export const WHISPER_PEEK_COST = 15;

export function getAffordableUnownedItems(save: SaveStateV2): ShopItem[] {
  return SHOP_ITEMS.filter(
    (item) =>
      item.price > 0 &&
      !save.ownedItems.includes(item.id) &&
      save.coins >= item.price
  );
}

export function getAffordableUnownedCount(save: SaveStateV2): number {
  return getAffordableUnownedItems(save).length;
}
