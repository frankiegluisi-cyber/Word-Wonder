import {
  ActiveShopTabKind,
  BoardPaperId,
  CompanionId,
  CompanionStyleId,
  MusicTrackId,
  SaveStateV2,
  SfxPackId,
  ShopItem,
  StickerDefinition,
  TileSkinId,
  TrailParticleShape,
  TrailRibbonMode,
  TrailStyleId,
  VictoryEffectId,
} from './types';

export interface ChapterPaperTheme {
  chapter: number;
  name: string;
  boardBg: string;
  boardBorder: string;
  cellTint: string;
}

export const CHAPTER_PAPER_THEMES: Record<number, ChapterPaperTheme> = {
  1: {
    chapter: 1,
    name: 'Sunlit Ivory Linen',
    boardBg: '#FFFBF0',
    boardBorder: '#E6D3A3',
    cellTint: 'rgba(255, 251, 240, 0.86)',
  },
  2: {
    chapter: 2,
    name: 'Morning Sky Vellum',
    boardBg: '#F4F9FD',
    boardBorder: '#BDD7EC',
    cellTint: 'rgba(244, 249, 253, 0.86)',
  },
  3: {
    chapter: 3,
    name: 'Botanical Sage Press',
    boardBg: '#F2FAF5',
    boardBorder: '#B6D9C2',
    cellTint: 'rgba(242, 250, 245, 0.86)',
  },
  4: {
    chapter: 4,
    name: 'Dusk Lavender Cotton',
    boardBg: '#F7F4FD',
    boardBorder: '#CFC3EC',
    cellTint: 'rgba(247, 244, 253, 0.86)',
  },
  5: {
    chapter: 5,
    name: 'Golden Papyrus',
    boardBg: '#FBF5E6',
    boardBorder: '#DEC390',
    cellTint: 'rgba(251, 245, 230, 0.86)',
  },
  6: {
    chapter: 6,
    name: 'Studio Blueprint Paper',
    boardBg: '#F2F8FA',
    boardBorder: '#B4D3DC',
    cellTint: 'rgba(242, 248, 250, 0.86)',
  },
  7: {
    chapter: 7,
    name: 'Warm Rose Postcard',
    boardBg: '#FCF4F2',
    boardBorder: '#E4C3BC',
    cellTint: 'rgba(252, 244, 242, 0.86)',
  },
  8: {
    chapter: 8,
    name: 'Starlight Archival Cream',
    boardBg: '#F5F4FB',
    boardBorder: '#C7C4E3',
    cellTint: 'rgba(245, 244, 251, 0.86)',
  },
};

export function getChapterPaperTheme(chapter: number): ChapterPaperTheme {
  return CHAPTER_PAPER_THEMES[chapter] ?? CHAPTER_PAPER_THEMES[1];
}

export interface TrailStyleConfig {
  id: TrailStyleId;
  name: string;
  activeStroke: string;
  secondaryStroke: string;
  activeGlow: string;
  glowBlur: number;
  particleColors: string[];
  particleShape: TrailParticleShape;
  ribbonMode: TrailRibbonMode;
}

export const TRAIL_STYLES: Record<TrailStyleId, TrailStyleConfig> = {
  sunbeam: {
    id: 'sunbeam',
    name: 'Sunbeam Ribbon',
    activeStroke: '#F59E0B',
    secondaryStroke: '#FDE047',
    activeGlow: 'rgba(245, 158, 11, 0.45)',
    glowBlur: 12,
    particleColors: ['#F59E0B', '#FBBF24', '#FEF08A', '#FB923C'],
    particleShape: 'sparkle',
    ribbonMode: 'layered',
  },
  'cotton-candy': {
    id: 'cotton-candy',
    name: 'Cotton Candy Glow',
    activeStroke: '#EC4899',
    secondaryStroke: '#C084FC',
    activeGlow: 'rgba(236, 72, 153, 0.42)',
    glowBlur: 14,
    particleColors: ['#F472B6', '#C084FC', '#38BDF8', '#FBCFE8'],
    particleShape: 'petal',
    ribbonMode: 'layered',
  },
  starlight: {
    id: 'starlight',
    name: 'Starlight Comet',
    activeStroke: '#6366F1',
    secondaryStroke: '#38BDF8',
    activeGlow: 'rgba(99, 102, 241, 0.45)',
    glowBlur: 16,
    particleColors: ['#818CF8', '#38BDF8', '#FDE047', '#C4B5FD'],
    particleShape: 'star',
    ribbonMode: 'comet',
  },
  'emerald-firefly': {
    id: 'emerald-firefly',
    name: 'Emerald Firefly',
    activeStroke: '#10B981',
    secondaryStroke: '#A3E635',
    activeGlow: 'rgba(16, 185, 129, 0.45)',
    glowBlur: 14,
    particleColors: ['#34D399', '#A3E635', '#FDE047', '#2DD4BF'],
    particleShape: 'ember',
    ribbonMode: 'layered',
  },
  'retro-neon': {
    id: 'retro-neon',
    name: 'Retro Diner Pop',
    activeStroke: '#E11D48',
    secondaryStroke: '#38BDF8',
    activeGlow: 'rgba(225, 29, 72, 0.42)',
    glowBlur: 16,
    particleColors: ['#FB7185', '#38BDF8', '#FBBF24', '#F43F5E'],
    particleShape: 'star',
    ribbonMode: 'neon',
  },
  'aurora-prism': {
    id: 'aurora-prism',
    name: 'Aurora Prism',
    activeStroke: '#7C3AED',
    secondaryStroke: '#06B6D4',
    activeGlow: 'rgba(124, 58, 237, 0.48)',
    glowBlur: 18,
    particleColors: ['#8B5CF6', '#EC4899', '#06B6D4', '#34D399', '#FBBF24'],
    particleShape: 'prism',
    ribbonMode: 'rainbow',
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
    cellBg: 'rgba(254, 243, 199, 0.9)',
    cellBorder: 'rgba(217, 119, 6, 0.48)',
    cellRadius: '10px',
    letterColor: '#5C3006',
    activeLetterColor: '#2E1602',
    shadow:
      'inset 0 1px 0 rgba(255, 251, 235, 0.92), inset 0 -2px 0 rgba(180, 83, 9, 0.22), 0 1px 2px rgba(120, 53, 15, 0.1)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'sea-glass': {
    id: 'sea-glass',
    name: 'Sea Glass',
    cellBg: 'rgba(204, 251, 241, 0.8)',
    cellBorder: 'rgba(13, 148, 136, 0.4)',
    cellRadius: '11px',
    letterColor: '#114B47',
    activeLetterColor: '#062D2A',
    shadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.9), inset 0 -2px 0 rgba(15, 118, 110, 0.18), 0 1px 2px rgba(17, 75, 71, 0.1)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'lavender-press': {
    id: 'lavender-press',
    name: 'Lavender Press',
    cellBg: 'rgba(243, 232, 255, 0.88)',
    cellBorder: 'rgba(147, 51, 234, 0.36)',
    cellRadius: '9px',
    letterColor: '#4A1D6E',
    activeLetterColor: '#280A42',
    shadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.88), inset 0 -2px 0 rgba(126, 34, 206, 0.2), 0 1px 2px rgba(74, 29, 110, 0.1)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'starlight-gold': {
    id: 'starlight-gold',
    name: 'Starlight Gold',
    cellBg: '#1E1B3A',
    cellBorder: 'rgba(245, 198, 92, 0.78)',
    cellRadius: '10px',
    letterColor: '#FDE68A',
    activeLetterColor: '#FFFBEB',
    shadow:
      'inset 0 1px 0 rgba(254, 243, 199, 0.32), inset 0 -2px 0 rgba(10, 8, 26, 0.55), 0 2px 4px rgba(15, 23, 42, 0.24)',
    isDark: true,
    previewLetters: ['A', 'B', 'C'],
  },
  'berry-enamel': {
    id: 'berry-enamel',
    name: 'Berry Enamel',
    cellBg: 'rgba(255, 241, 242, 0.92)',
    cellBorder: 'rgba(190, 24, 93, 0.44)',
    cellRadius: '11px',
    letterColor: '#6B1237',
    activeLetterColor: '#3B081E',
    shadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -2px 0 rgba(159, 18, 57, 0.22), 0 1px 2px rgba(107, 18, 55, 0.12)',
    isDark: false,
    previewLetters: ['A', 'B', 'C'],
  },
  'arctic-slate': {
    id: 'arctic-slate',
    name: 'Arctic Slate',
    cellBg: '#162638',
    cellBorder: 'rgba(125, 211, 252, 0.68)',
    cellRadius: '10px',
    letterColor: '#E0F2FE',
    activeLetterColor: '#FFFFFF',
    shadow:
      'inset 0 1px 0 rgba(224, 242, 254, 0.28), inset 0 -2px 0 rgba(8, 17, 29, 0.6), 0 2px 4px rgba(8, 17, 29, 0.26)',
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

export interface CompanionConfig {
  id: CompanionId;
  name: string;
  description: string;
  previewColor: string;
  secondaryColor: string;
}

export const COMPANIONS: Record<CompanionId, CompanionConfig> = {
  none: {
    id: 'none',
    name: 'No Companions',
    description: 'Keep the board edge quiet and minimalist.',
    previewColor: '#E2E8F0',
    secondaryColor: '#94A3B8',
  },
  'penguins-duo': {
    id: 'penguins-duo',
    name: 'Penguin Duo',
    description: 'Two playful penguins cheering gently beside the grid.',
    previewColor: '#334155',
    secondaryColor: '#FDE68A',
  },
  'zookeeper-t': {
    id: 'zookeeper-t',
    name: 'Zookeeper T',
    description: 'Friendly caretaker T waving and celebrating every word.',
    previewColor: '#0F766E',
    secondaryColor: '#F59E0B',
  },
  'zookeeper-e': {
    id: 'zookeeper-e',
    name: 'Zookeeper E',
    description: 'Cheerful caretaker E rooting for your streak discoveries.',
    previewColor: '#BE185D',
    secondaryColor: '#FBCFE8',
  },
  't-and-e-couple': {
    id: 't-and-e-couple',
    name: 'T & E Together',
    description: 'Caretakers T and E cheering side by side as a pair.',
    previewColor: '#0F766E',
    secondaryColor: '#EC4899',
  },
  'full-crew': {
    id: 'full-crew',
    name: 'Full Sanctuary Crew',
    description: 'Caretakers T and E together with the lively penguin duo.',
    previewColor: '#1E293B',
    secondaryColor: '#38BDF8',
  },
};

export interface CompanionStyleConfig {
  id: CompanionStyleId;
  name: string;
  category: 'scarf' | 'biome';
  accentColor: string;
  secondaryColor: string;
  description: string;
}

export const COMPANION_STYLES: Record<CompanionStyleId, CompanionStyleConfig> = {
  'theme-igloo': {
    id: 'theme-igloo',
    name: 'Frost Igloo',
    category: 'biome',
    accentColor: '#38BDF8',
    secondaryColor: '#E0F2FE',
    description: 'Crisp snowbanks and a cozy ice-block nook.',
  },
  'theme-pine': {
    id: 'theme-pine',
    name: 'Alpine Pine',
    category: 'biome',
    accentColor: '#16A34A',
    secondaryColor: '#DCFCE7',
    description: 'Evergreen boughs framing a mossy timber ledge.',
  },
  'theme-lantern': {
    id: 'theme-lantern',
    name: 'Lantern Courtyard',
    category: 'biome',
    accentColor: '#EA580C',
    secondaryColor: '#FFEDD5',
    description: 'Warm hanging lanterns glowing above twilight stone.',
  },
  'scarf-berry': {
    id: 'scarf-berry',
    name: 'Berry Scarf',
    category: 'scarf',
    accentColor: '#BE185D',
    secondaryColor: '#FBCFE8',
    description: 'Plush cranberry-knit scarves for your companions.',
  },
  'scarf-sky': {
    id: 'scarf-sky',
    name: 'Sky Scarf',
    category: 'scarf',
    accentColor: '#0284C7',
    secondaryColor: '#BAE6FD',
    description: 'Breezy glacier-blue scarves woven with silver thread.',
  },
  'scarf-gold': {
    id: 'scarf-gold',
    name: 'Sunlit Gold Scarf',
    category: 'scarf',
    accentColor: '#D97706',
    secondaryColor: '#FDE68A',
    description: 'Warm honey-gold scarves with bright tasseled ends.',
  },
};

export interface MusicTrackConfig {
  id: MusicTrackId;
  name: string;
  description: string;
  previewColor: string;
  secondaryColor: string;
}

export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrackConfig> = {
  none: {
    id: 'none',
    name: 'Silence',
    description: 'Play with ambient music muted.',
    previewColor: '#E2E8F0',
    secondaryColor: '#94A3B8',
  },
  'cozy-acoustic': {
    id: 'cozy-acoustic',
    name: 'Cozy Acoustic',
    description: 'Gentle plucked strings in a sunny afternoon groove.',
    previewColor: '#D97706',
    secondaryColor: '#FEF3C7',
  },
  'music-box-lullaby': {
    id: 'music-box-lullaby',
    name: 'Music Box Lullaby',
    description: 'Delicate winding chimes spinning a calm bedtime waltz.',
    previewColor: '#EC4899',
    secondaryColor: '#FCE7F3',
  },
  'starlight-lofi': {
    id: 'starlight-lofi',
    name: 'Starlight Lo-Fi',
    description: 'Warm electric keys over a soft midnight pulse.',
    previewColor: '#6366F1',
    secondaryColor: '#E0E7FF',
  },
  'forest-harp': {
    id: 'forest-harp',
    name: 'Forest Harp',
    description: 'Airy woodland arpeggios drifting through sunlit ferns.',
    previewColor: '#10B981',
    secondaryColor: '#D1FAE5',
  },
  'synthwave-drift': {
    id: 'synthwave-drift',
    name: 'Synthwave Drift',
    description: 'Silky twilight synth pads gliding across neon horizons.',
    previewColor: '#7C3AED',
    secondaryColor: '#DDD6FE',
  },
};

export interface SfxPackConfig {
  id: SfxPackId;
  name: string;
  description: string;
  previewColor: string;
  secondaryColor: string;
}

export const SFX_PACKS: Record<SfxPackId, SfxPackConfig> = {
  'storybook-chime': {
    id: 'storybook-chime',
    name: 'Storybook Chime',
    description: 'Warm bell plucks and sparkling victory arpeggios.',
    previewColor: '#F59E0B',
    secondaryColor: '#FEF3C7',
  },
  'soft-marimba': {
    id: 'soft-marimba',
    name: 'Soft Marimba',
    description: 'Rounded wooden mallet notes with mellow resonance.',
    previewColor: '#EA580C',
    secondaryColor: '#FFEDD5',
  },
  'cozy-woodblock': {
    id: 'cozy-woodblock',
    name: 'Cozy Woodblock',
    description: 'Crisp tactile taps echoing a classic tabletop game.',
    previewColor: '#92400E',
    secondaryColor: '#FDE68A',
  },
  'crystal-harp': {
    id: 'crystal-harp',
    name: 'Crystal Harp',
    description: 'Shimmering glass-string harmonics for every word found.',
    previewColor: '#0284C7',
    secondaryColor: '#E0F2FE',
  },
  'retro-arcade': {
    id: 'retro-arcade',
    name: 'Retro Arcade',
    description: 'Playful vintage synth bleeps and upbeat combo fanfares.',
    previewColor: '#DB2777',
    secondaryColor: '#FCE7F3',
  },
};

export const ACTIVE_SHOP_TABS: readonly ActiveShopTabKind[] = [
  'trail',
  'tile',
  'fx',
  'companion',
  'music',
  'sfx',
];

export const ACTIVE_SHOP_ITEM_KINDS: ReadonlySet<ShopItem['kind']> = new Set([
  'trail',
  'tile',
  'fx',
  'companion',
  'companion-style',
  'music',
  'sfx',
]);

/**
 * Calibrated Coin Shop pricing curve across Levels 1-40:
 * Players earn steady coins per stage clear (+bonus words & milestone chests),
 * unlocking trails, tile skins, victory FX, companions, music, and SFX purely cosmetically.
 */
export const SHOP_ITEMS: readonly ShopItem[] = [
  // Trails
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
    id: 'tile-berry-enamel',
    kind: 'tile',
    name: 'Berry Enamel',
    description: 'Rose-cream porcelain tiles framed in crisp berry enamel.',
    price: 200,
    previewColor: '#FFF1F2',
    secondaryColor: '#BE185D',
    styleId: 'berry-enamel',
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
    id: 'tile-arctic-slate',
    kind: 'tile',
    name: 'Arctic Slate',
    description: 'Deep glacier-slate collector tiles with frosted ice rims.',
    price: 290,
    previewColor: '#162638',
    secondaryColor: '#7DD3FC',
    styleId: 'arctic-slate',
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
  // Companions
  {
    id: 'companion-penguins-duo',
    kind: 'companion',
    name: 'Penguin Duo',
    description: 'Two playful penguins cheering gently beside the grid.',
    price: 0,
    previewColor: '#334155',
    secondaryColor: '#FDE68A',
    styleId: 'penguins-duo',
  },
  {
    id: 'companion-zookeeper-t',
    kind: 'companion',
    name: 'Zookeeper T',
    description: 'Friendly caretaker T waving and celebrating every word.',
    price: 95,
    previewColor: '#0F766E',
    secondaryColor: '#F59E0B',
    styleId: 'zookeeper-t',
  },
  {
    id: 'companion-zookeeper-e',
    kind: 'companion',
    name: 'Zookeeper E',
    description: 'Cheerful caretaker E rooting for your streak discoveries.',
    price: 95,
    previewColor: '#BE185D',
    secondaryColor: '#FBCFE8',
    styleId: 'zookeeper-e',
  },
  {
    id: 'companion-t-and-e-couple',
    kind: 'companion',
    name: 'T & E Together',
    description: 'Caretakers T and E cheering side by side as a pair.',
    price: 175,
    previewColor: '#0F766E',
    secondaryColor: '#EC4899',
    styleId: 't-and-e-couple',
  },
  {
    id: 'companion-full-crew',
    kind: 'companion',
    name: 'Full Sanctuary Crew',
    description: 'Caretakers T and E together with the lively penguin duo.',
    price: 260,
    previewColor: '#1E293B',
    secondaryColor: '#38BDF8',
    styleId: 'full-crew',
  },
  // Companion Styles (Biomes & Scarves)
  {
    id: 'companion-style-theme-igloo',
    kind: 'companion-style',
    name: 'Frost Igloo',
    description: 'Crisp snowbanks and a cozy ice-block nook.',
    price: 0,
    previewColor: '#E0F2FE',
    secondaryColor: '#38BDF8',
    styleId: 'theme-igloo',
  },
  {
    id: 'companion-style-theme-pine',
    kind: 'companion-style',
    name: 'Alpine Pine',
    description: 'Evergreen boughs framing a mossy timber ledge.',
    price: 85,
    previewColor: '#DCFCE7',
    secondaryColor: '#16A34A',
    styleId: 'theme-pine',
  },
  {
    id: 'companion-style-theme-lantern',
    kind: 'companion-style',
    name: 'Lantern Courtyard',
    description: 'Warm hanging lanterns glowing above twilight stone.',
    price: 115,
    previewColor: '#FFEDD5',
    secondaryColor: '#EA580C',
    styleId: 'theme-lantern',
  },
  {
    id: 'companion-style-scarf-berry',
    kind: 'companion-style',
    name: 'Berry Scarf',
    description: 'Plush cranberry-knit scarves for your companions.',
    price: 70,
    previewColor: '#FBCFE8',
    secondaryColor: '#BE185D',
    styleId: 'scarf-berry',
  },
  {
    id: 'companion-style-scarf-sky',
    kind: 'companion-style',
    name: 'Sky Scarf',
    description: 'Breezy glacier-blue scarves woven with silver thread.',
    price: 70,
    previewColor: '#BAE6FD',
    secondaryColor: '#0284C7',
    styleId: 'scarf-sky',
  },
  {
    id: 'companion-style-scarf-gold',
    kind: 'companion-style',
    name: 'Sunlit Gold Scarf',
    description: 'Warm honey-gold scarves with bright tasseled ends.',
    price: 95,
    previewColor: '#FDE68A',
    secondaryColor: '#D97706',
    styleId: 'scarf-gold',
  },
  // Music Tracks
  {
    id: 'music-cozy-acoustic',
    kind: 'music',
    name: 'Cozy Acoustic',
    description: 'Gentle plucked strings in a sunny afternoon groove.',
    price: 0,
    previewColor: '#FEF3C7',
    secondaryColor: '#D97706',
    styleId: 'cozy-acoustic',
  },
  {
    id: 'music-music-box-lullaby',
    kind: 'music',
    name: 'Music Box Lullaby',
    description: 'Delicate winding chimes spinning a calm bedtime waltz.',
    price: 90,
    previewColor: '#FCE7F3',
    secondaryColor: '#EC4899',
    styleId: 'music-box-lullaby',
  },
  {
    id: 'music-starlight-lofi',
    kind: 'music',
    name: 'Starlight Lo-Fi',
    description: 'Warm electric keys over a soft midnight pulse.',
    price: 140,
    previewColor: '#E0E7FF',
    secondaryColor: '#6366F1',
    styleId: 'starlight-lofi',
  },
  {
    id: 'music-forest-harp',
    kind: 'music',
    name: 'Forest Harp',
    description: 'Airy woodland arpeggios drifting through sunlit ferns.',
    price: 185,
    previewColor: '#D1FAE5',
    secondaryColor: '#10B981',
    styleId: 'forest-harp',
  },
  {
    id: 'music-synthwave-drift',
    kind: 'music',
    name: 'Synthwave Drift',
    description: 'Silky twilight synth pads gliding across neon horizons.',
    price: 225,
    previewColor: '#DDD6FE',
    secondaryColor: '#7C3AED',
    styleId: 'synthwave-drift',
  },
  // SFX Packs
  {
    id: 'sfx-storybook-chime',
    kind: 'sfx',
    name: 'Storybook Chime',
    description: 'Warm bell plucks and sparkling victory arpeggios.',
    price: 0,
    previewColor: '#FEF3C7',
    secondaryColor: '#F59E0B',
    styleId: 'storybook-chime',
  },
  {
    id: 'sfx-soft-marimba',
    kind: 'sfx',
    name: 'Soft Marimba',
    description: 'Rounded wooden mallet notes with mellow resonance.',
    price: 80,
    previewColor: '#FFEDD5',
    secondaryColor: '#EA580C',
    styleId: 'soft-marimba',
  },
  {
    id: 'sfx-cozy-woodblock',
    kind: 'sfx',
    name: 'Cozy Woodblock',
    description: 'Crisp tactile taps echoing a classic tabletop game.',
    price: 110,
    previewColor: '#FDE68A',
    secondaryColor: '#92400E',
    styleId: 'cozy-woodblock',
  },
  {
    id: 'sfx-crystal-harp',
    kind: 'sfx',
    name: 'Crystal Harp',
    description: 'Shimmering glass-string harmonics for every word found.',
    price: 145,
    previewColor: '#E0F2FE',
    secondaryColor: '#0284C7',
    styleId: 'crystal-harp',
  },
  {
    id: 'sfx-retro-arcade',
    kind: 'sfx',
    name: 'Retro Arcade',
    description: 'Playful vintage synth bleeps and upbeat combo fanfares.',
    price: 175,
    previewColor: '#FCE7F3',
    secondaryColor: '#DB2777',
    styleId: 'retro-arcade',
  },
];

export const WHISPER_PEEK_COST = 15;

export function getAffordableUnownedItems(save: SaveStateV2): ShopItem[] {
  return SHOP_ITEMS.filter(
    (item) =>
      ACTIVE_SHOP_ITEM_KINDS.has(item.kind) &&
      item.price > 0 &&
      !save.ownedItems.includes(item.id) &&
      save.coins >= item.price
  );
}

export function getAffordableUnownedCount(save: SaveStateV2): number {
  return getAffordableUnownedItems(save).length;
}
