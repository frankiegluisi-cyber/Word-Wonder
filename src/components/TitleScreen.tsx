import { useEffect, useState } from 'react';
import { Compass, Play, Sparkles } from 'lucide-react';
import { getCompletedCount, getTotalStars } from '../game/storage';
import { SaveStateV2 } from '../game/types';

interface TitleScreenProps {
  save: SaveStateV2;
  onEnterMap: () => void;
  onQuickPlayNext: () => void;
}

const TITLE_ART_SRC = '/src/assets/images/word_wonder_title_bg_1798126624464.jpg';

export function TitleScreen({ save, onEnterMap, onQuickPlayNext }: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const completed = getCompletedCount(save);
  const totalStars = getTotalStars(save);
  const nextStageId = Math.min(20, Math.max(1, save.unlockedUpTo));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onEnterMap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onEnterMap]);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#ece6f2] text-[#221f33] select-none flex flex-col justify-between">
      {/* Illustrated Storybook Key-Art Backdrop */}
      <div className="absolute inset-0 z-0">
        {!imgFailed ? (
          <img
            src={TITLE_ART_SRC}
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
              'linear-gradient(108deg, rgba(248,244,252,0.88) 0%, rgba(248,244,252,0.72) 38%, rgba(248,244,252,0.12) 70%, rgba(28,36,28,0.22) 100%)',
          }}
        />
      </div>

      {/* Main Title Composition anchored in upper-left calm negative space */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="max-w-xl">
          {/* Bespoke inline SVG Title Crest & Lockup */}
          <div className="mb-5 inline-flex items-center gap-3">
            <svg
              width="52"
              height="52"
              viewBox="0 0 56 56"
              fill="none"
              aria-hidden="true"
              className="shrink-0 drop-shadow-sm"
            >
              <circle cx="28" cy="28" r="26" fill="#FFFDF7" stroke="#D98A16" strokeWidth="2.5" />
              <circle cx="28" cy="28" r="21" stroke="#E9D6A9" strokeWidth="1.2" strokeDasharray="3 3" />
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
            <div className="text-sm font-semibold tracking-wide text-[#5a4e6e]">
              20 Whimsical Word Realms
            </div>
          </div>

          <h1
            className="font-display text-5xl font-bold tracking-tight text-[#1e1a2e] sm:text-6xl lg:text-7xl leading-[1.03]"
            style={{ textWrap: 'balance' }}
          >
            Word Wonder
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-[#3b344d] sm:text-lg">
            Trace glowing word trails across twenty handcrafted storybook stages, uncover whispered
            clues, collect bonus coins, and fill your sticker book.
          </p>

          {/* Compact progress readout if returning player */}
          {completed > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm font-medium text-[#3b344d]">
              <span className="tabular-nums">{completed} / 20 stages cleared</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalStars} / 60 stars</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{save.coins} coins</span>
            </div>
          )}

          {/* Primary & Secondary CTAs (<= 2 actions) */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-start="true"
              onClick={onEnterMap}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-[#27203d] px-7 py-4 text-base font-bold text-[#fffdf7] shadow-lg shadow-[#27203d]/20 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#352c52] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d98a16] active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="h-5 w-5 text-[#f6c453]" aria-hidden="true" />
              <span>Explore 20 Stages</span>
            </button>

            <button
              type="button"
              onClick={onQuickPlayNext}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#fffdf7]/95 px-6 py-4 text-base font-bold text-[#27203d] shadow-sm ring-1 ring-[#27203d]/15 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27203d] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current text-[#d98a16]" aria-hidden="true" />
              <span>{completed > 0 ? `Play Stage ${nextStageId}` : 'Quick Play Stage 1'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin Control Hint */}
      <footer className="relative z-10 mx-auto w-full max-w-7xl px-6 pb-5 sm:px-12 lg:px-16">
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
