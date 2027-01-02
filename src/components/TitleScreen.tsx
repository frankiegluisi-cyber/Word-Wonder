import { useEffect, useMemo, useState } from 'react';
import { Compass, Play, ShoppingBag, Sparkles, Star, Trophy } from 'lucide-react';
import titleArtSrc from '../assets/images/word_wonder_title_bg_1798126624464.jpg';
import { getGlobalLeaderboard } from '../game/leaderboard';
import { LEVELS } from '../game/levels';
import { getAffordableUnownedCount } from '../game/shop';
import { getCompletedCount, getTotalScore, getTotalStars } from '../game/storage';
import { SaveStateV2 } from '../game/types';
import { ParticleCanvas } from './ParticleCanvas';

interface TitleScreenProps {
  save: SaveStateV2;
  onEnterMap: () => void;
  onQuickPlayNext: () => void;
  onOpenLeaderboard: () => void;
  onOpenShop: () => void;
  isModalOpen?: boolean;
}

export function TitleScreen({
  save,
  onEnterMap,
  onQuickPlayNext,
  onOpenLeaderboard,
  onOpenShop,
  isModalOpen = false,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const completed = getCompletedCount(save);
  const totalStars = getTotalStars(save);
  const totalScore = getTotalScore(save);
  const totalStages = LEVELS.length;
  const maxStars = totalStages * 3;
  const nextStageId = Math.min(totalStages, Math.max(1, save.unlockedUpTo));
  const affordableCount = useMemo(() => getAffordableUnownedCount(save), [save]);
  const globalBoard = useMemo(() => getGlobalLeaderboard(save), [save]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON' ||
          target.closest('dialog'))
      ) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onEnterMap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnterMap, isModalOpen]);

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden bg-[#ece6f2] text-[#221f33] select-none flex flex-col justify-between">
      {/* Illustrated Storybook Key-Art Backdrop */}
      <div className="absolute inset-0 z-0">
        {!imgFailed ? (
          <img
            src={titleArtSrc}
            alt="Sunlit storybook valley of floating lanterns and rolling emerald hills"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background:
                'linear-gradient(155deg, #e5dcf2 0%, #f6e7d8 48%, #c9e2c3 100%)',
            }}
          />
        )}
        {/* Measured scrim strictly over upper-left negative space for high contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(108deg, rgba(250,247,253,0.92) 0%, rgba(250,247,253,0.78) 40%, rgba(250,247,253,0.16) 72%, rgba(28,36,28,0.24) 100%)',
          }}
        />
        {/* Ambient drifting sunlit motes */}
        <ParticleCanvas
          reducedMotion={save.settings.reducedMotion}
          ambientMode
          ambientColors={['#F59E0B', '#FDE68A', '#FFFDF7', '#C4B5FD']}
        />
      </div>

      {/* Main Title Composition anchored in upper-left calm negative space */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 py-10 sm:px-12 lg:px-16">
        <div className="max-w-xl">
          {/* Bespoke inline SVG Title Crest & Lockup */}
          <div className="mb-5 inline-flex items-center gap-3.5">
            <div className="animate-float-slow">
              <svg
                width="54"
                height="54"
                viewBox="0 0 56 56"
                fill="none"
                aria-hidden="true"
                className="shrink-0 drop-shadow-md"
              >
                <circle cx="28" cy="28" r="26" fill="#FFFDF7" stroke="#D98A16" strokeWidth="2.5" />
                <circle
                  cx="28"
                  cy="28"
                  r="21"
                  stroke="#E9D6A9"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <path
                  d="M15 20L20.5 36L28 24L35.5 36L41 20"
                  stroke="#2B2440"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M28 10L29.6 14.4L34 16L29.6 17.6L28 22L26.4 17.6L22 16L26.4 14.4L28 10Z"
                  fill="#F59E0B"
                />
              </svg>
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#8a5a10]">
                {totalStages} Handcrafted Realms
              </div>
              <div className="text-xs font-medium text-[#5a4e6e]">
                3-Star Mastery · Hourly Seeds · Global Ranks
              </div>
            </div>
          </div>

          <h1
            className="font-display text-5xl font-bold tracking-tight text-[#1e1a2e] sm:text-6xl lg:text-7xl leading-[1.02]"
            style={{ textWrap: 'balance' }}
          >
            Word Wonder
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-[#38314b] sm:text-lg">
            Trace glowing word trails across {totalStages} storybook stages, chase 3-star speed
            &amp; clean-play perfection, and climb the leaderboard.
          </p>

          {/* Elevated Glass-Parchment Explorer Card */}
          <div className="ww-glass-panel mt-5 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-[#dfd7c8] px-4 py-2.5 text-xs font-bold text-[#2b2440] sm:gap-4 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-base" aria-hidden="true">
                {save.playerProfile.avatarEmoji}
              </span>
              <span className="max-w-[130px] truncate">{save.playerProfile.displayName}</span>
            </span>
            <span aria-hidden="true" className="text-[#c5bcb0]">
              ·
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-4 w-4 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
              <span>
                {totalStars} / {maxStars}
              </span>
            </span>
            <span aria-hidden="true" className="text-[#c5bcb0]">
              ·
            </span>
            <span className="font-mono-num tabular-nums text-[#5b46d6]">
              {totalScore.toLocaleString()} pts
            </span>
            {globalBoard.playerRank && (
              <>
                <span aria-hidden="true" className="text-[#c5bcb0]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#fef3c7] px-2 py-0.5 text-xs font-extrabold text-[#92400e] tabular-nums">
                  <Trophy className="h-3 w-3 text-[#d97706]" aria-hidden="true" />
                  <span>Rank #{globalBoard.playerRank}</span>
                </span>
              </>
            )}
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onEnterMap}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-[#27203d] px-7 py-4 text-base font-bold text-[#fffdf7] shadow-lg shadow-[#27203d]/25 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#352c52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d98a16] active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="h-5 w-5 text-[#f6c453]" aria-hidden="true" />
              <span>Explore {totalStages} Stages</span>
            </button>

            <button
              type="button"
              onClick={onQuickPlayNext}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#fffdf7]/95 px-6 py-4 text-base font-bold text-[#27203d] shadow-sm ring-1 ring-[#27203d]/15 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27203d] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current text-[#d98a16]" aria-hidden="true" />
              <span>{completed > 0 ? `Play Stage ${nextStageId}` : 'Quick Play Stage 1'}</span>
            </button>

            <button
              type="button"
              data-testid="title-shop-btn"
              onClick={onOpenShop}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-4 text-sm font-bold text-[#27203d] transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d98a16] whitespace-nowrap shrink-0 cursor-pointer ${
                affordableCount > 0
                  ? 'ww-shop-glow bg-[#fffbeb] ring-1 ring-[#f59e0b]/70 hover:bg-[#fef3c7]'
                  : 'bg-[#fffdf7]/88 shadow-sm ring-1 ring-[#27203d]/15 hover:bg-white'
              }`}
            >
              <ShoppingBag className="h-4 w-4 text-[#c83e2b]" aria-hidden="true" />
              <span>Shop</span>
              {affordableCount > 0 && (
                <span
                  data-testid="title-shop-badge"
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#d98a16] px-1.5 text-[11px] font-extrabold text-white tabular-nums"
                >
                  {affordableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="title-leaderboard-btn"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#fffdf7]/88 px-4 py-4 text-sm font-bold text-[#27203d] shadow-sm ring-1 ring-[#d98a16]/35 transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#fffbeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d98a16] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          </div>

          {affordableCount > 0 && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#fffdf7]/82 px-3 py-1.5 text-xs font-semibold text-[#78350f] ring-1 ring-[#f59e0b]/30">
              <Sparkles
                className="animate-shop-sparkle h-3.5 w-3.5 shrink-0 text-[#d97706]"
                aria-hidden="true"
              />
              <span>Spend your coins on glowing trails, tile skins, companions, music &amp; SFX!</span>
            </p>
          )}
        </div>
      </div>

      {/* Bottom Safe Margin Control Hint */}
      <footer className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-5 sm:px-12 lg:px-16">
        <p
          className="inline-flex flex-wrap items-center gap-2 text-xs font-semibold text-[#fffdf7] sm:text-sm"
          style={{ textShadow: '0 1px 4px rgba(20, 26, 20, 0.72)' }}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" aria-hidden="true" />
          <span>Drag letters in 8 directions to trace</span>
          <span aria-hidden="true">·</span>
          <span>Enter or Space opens Stage Map</span>
          <span aria-hidden="true">·</span>
          <span>Stages 1–3 unlocked immediately</span>
        </p>
      </footer>
    </main>
  );
}
