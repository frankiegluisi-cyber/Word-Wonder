import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Coins,
  Copy,
  Map,
  Music,
  Pin,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  ShoppingBag,
  Sparkles,
  Square,
  Star,
  Trophy,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import {
  playStarPop,
  playThreeStarTriumph,
  previewMusicTrack,
  previewSfxPack,
  stopMusicPreview,
} from '../game/audio';
import { formatShareCode, parseShareCode } from '../game/daily';
import { formatDuration } from '../game/difficulty';
import { LEVELS, getLevelById } from '../game/levels';
import {
  ACTIVE_SHOP_TABS,
  getAffordableUnownedItems,
  SHOP_ITEMS,
  STICKERS,
  TILE_SKINS,
  TRAIL_STYLES,
  VICTORY_EFFECTS,
} from '../game/shop';
import {
  ActiveShopTabKind,
  CompanionId,
  CompanionStyleId,
  GameSettings,
  MusicTrackId,
  SaveStateV2,
  SfxPackId,
  ShopItem,
  TileSkinId,
  TrailStyleId,
  VictoryEffectId,
} from '../game/types';
import { CompanionMiniPreview } from './CompanionStage';
import { StageCompletionPayload } from './WordBoardScreen';

export function ModalFrame({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const maxWidthPx =
    maxWidth === 'max-w-sm'
      ? '24rem'
      : maxWidth === 'max-w-md'
      ? '28rem'
      : maxWidth === 'max-w-2xl'
      ? '42rem'
      : '32rem';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        // Ignore if already open
      }
    }

    const handleCancel = (e: Event) => {
      if (!onClose) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onClose();
    };

    const handleClose = () => {
      dialog.returnValue = '';
    };

    // Progressive fallback for browsers lacking <dialog closedby="any">
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!onClose) return;
      pressedOutside = isOutside(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!onClose) return;
      if (pressedOutside && isOutside(e)) {
        onClose();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
    }

    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: onClose ? 'any' : 'none' } as Record<string, string>)}
      style={{ '--dialog-max-w': maxWidthPx } as React.CSSProperties}
      className="ww-dialog"
    >
      <div className="relative w-full max-h-[88dvh] overflow-y-auto rounded-3xl border border-[#dfd7c8] bg-[#fffdf8] p-5 sm:p-6 text-[#1e1a2e] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 id={titleId} className="font-display text-2xl font-bold leading-tight">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-[#615a52]">{subtitle}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/5 text-[#383247] hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}

export function PauseModal({
  levelId,
  settings,
  onChangeSetting,
  onResume,
  onFreshShuffle,
  onBackToMap,
}: {
  levelId: number;
  settings: GameSettings;
  onChangeSetting: (patch: Partial<GameSettings>) => void;
  onResume: () => void;
  onFreshShuffle: () => void;
  onBackToMap: () => void;
}) {
  const level = getLevelById(levelId);
  const musicOn = settings.soundEnabled && (settings.musicEnabled ?? true);
  const sfxOn = settings.soundEnabled && (settings.sfxEnabled ?? true);
  const companionsOn = settings.companionsEnabled ?? true;

  return (
    <ModalFrame
      title="Paused"
      subtitle={`Stage ${level.id}: ${level.title} · Timer frozen`}
      onClose={onResume}
      maxWidth="max-w-sm"
    >
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#27203d] px-5 py-3 text-sm font-bold text-[#fffdf7] hover:bg-[#382e57] cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>Resume Stage</span>
        </button>

        {/* Quick In-Game Comfort Toggles */}
        <div className="rounded-2xl border border-[#e7dfd1] bg-white p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3b344c]">Words Position (Phone)</span>
            <div className="inline-flex rounded-lg bg-[#efeae0] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onChangeSetting({ wordsPosition: 'top' })}
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  settings.wordsPosition === 'top'
                    ? 'bg-white text-[#1e1a2e] shadow-xs'
                    : 'text-[#676057]'
                }`}
              >
                Top
              </button>
              <button
                type="button"
                onClick={() => onChangeSetting({ wordsPosition: 'bottom' })}
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  settings.wordsPosition === 'bottom'
                    ? 'bg-white text-[#1e1a2e] shadow-xs'
                    : 'text-[#676057]'
                }`}
              >
                Bottom
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#3b344c] cursor-pointer">
            <span className="inline-flex items-center gap-1.5">
              <Music className="h-3.5 w-3.5 text-[#0284c7]" aria-hidden="true" />
              <span>Background Music</span>
            </span>
            <input
              type="checkbox"
              checked={musicOn}
              onChange={(e) =>
                onChangeSetting(
                  e.target.checked
                    ? { soundEnabled: true, musicEnabled: true }
                    : { musicEnabled: false }
                )
              }
              className="h-4 w-4 accent-[#27203d] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#3b344c] cursor-pointer">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-[#d97706]" aria-hidden="true" />
              <span>Sound Effects</span>
            </span>
            <input
              type="checkbox"
              checked={sfxOn}
              onChange={(e) =>
                onChangeSetting(
                  e.target.checked
                    ? { soundEnabled: true, sfxEnabled: true }
                    : { sfxEnabled: false }
                )
              }
              className="h-4 w-4 accent-[#27203d] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#3b344c] cursor-pointer">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#ec4899]" aria-hidden="true" />
              <span>Board Companions</span>
            </span>
            <input
              type="checkbox"
              checked={companionsOn}
              onChange={(e) => onChangeSetting({ companionsEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#27203d] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#3b344c] cursor-pointer">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-[#6d48c7]" aria-hidden="true" />
              <span>Read-Aloud Words</span>
            </span>
            <input
              type="checkbox"
              checked={settings.readAloud}
              onChange={(e) => onChangeSetting({ readAloud: e.target.checked })}
              className="h-4 w-4 accent-[#27203d] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#3b344c] cursor-pointer">
            <span>High-Contrast Large Letters</span>
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={(e) => onChangeSetting({ highContrast: e.target.checked })}
              className="h-4 w-4 accent-[#27203d] cursor-pointer"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={onFreshShuffle}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#f3eee3] px-5 py-2.5 text-sm font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Fresh Board Shuffle</span>
        </button>
        <button
          type="button"
          onClick={onBackToMap}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#ded6c6] bg-white px-5 py-2.5 text-sm font-bold text-[#3f384f] hover:bg-[#f7f4ec] cursor-pointer"
        >
          <Map className="h-4 w-4" aria-hidden="true" />
          <span>Return to Stage Map</span>
        </button>
      </div>
    </ModalFrame>
  );
}

export function SeedShareModal({
  levelId,
  seed,
  onApplySeed,
  onFreshShuffle,
  onClose,
}: {
  levelId: number;
  seed: number;
  onApplySeed: (targetLevelId: number, targetSeed: number) => void;
  onFreshShuffle: () => void;
  onClose: () => void;
}) {
  const shareCode = formatShareCode(levelId, seed);
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareCode);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseShareCode(inputCode, levelId);
    if (!parsed) {
      setErrorMsg('Enter a seed like #316213 or share code like WW-S03-316213.');
      return;
    }
    setErrorMsg(null);
    onApplySeed(parsed.levelId, parsed.seed);
    onClose();
  };

  return (
    <ModalFrame
      title="Seed & Friend Share Code"
      subtitle="Share this exact puzzle layout with a friend or replay any seed code."
      onClose={onClose}
      maxWidth="max-w-sm"
    >
      <div className="space-y-4">
        {/* Current Share Code Box */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e4dcd0] bg-[#f8f4ec] px-3.5 py-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#746b60]">
              Current Board Code
            </div>
            <div className="font-mono-num text-base font-extrabold text-[#1e1a2e]">
              {shareCode}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#27203d] px-3 py-2 text-xs font-bold text-white hover:bg-[#382e57] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        {/* Replay Friend Seed Form */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="custom-seed-input" className="block text-xs font-bold text-[#3b344c]">
            Play a Friend’s Share Code or Seed
          </label>
          <div className="flex gap-2">
            <input
              id="custom-seed-input"
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="e.g. WW-S03-316213 or 316213"
              className="w-full rounded-xl border border-[#d9d0c1] bg-white px-3 py-2 font-mono-num text-xs font-semibold text-[#1e1a2e] focus:border-[#27203d] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-[#d98a16] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#bd750f] cursor-pointer"
            >
              Load
            </button>
          </div>
          {errorMsg && <p className="text-xs font-semibold text-[#b91c1c]">{errorMsg}</p>}
        </form>

        <button
          type="button"
          onClick={() => {
            onFreshShuffle();
            onClose();
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[#f3eee3] px-4 py-2.5 text-xs font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Generate Fresh Random Seed</span>
        </button>
      </div>
    </ModalFrame>
  );
}

function getShopItemKindLabel(kind: ShopItem['kind']): string {
  switch (kind) {
    case 'trail':
      return 'Trail';
    case 'paper':
      return 'Board Paper';
    case 'tile':
      return 'Tile Skin';
    case 'fx':
      return 'Victory FX';
    case 'sticker':
      return 'Sticker';
    case 'companion':
      return 'Companion';
    case 'companion-style':
      return 'Companion Style';
    case 'music':
      return 'Music';
    case 'sfx':
      return 'SFX Pack';
  }
}

export function VictoryModal({
  save,
  result,
  newlyUnlockedStickers,
  soundEnabled,
  sfxPack = 'storybook-chime',
  reducedMotion,
  onNextStage,
  onReplayFresh,
  onBackToMap,
  onOpenLeaderboard,
  onOpenShop,
}: {
  save: SaveStateV2;
  result: StageCompletionPayload;
  newlyUnlockedStickers: string[];
  soundEnabled: boolean;
  sfxPack?: SfxPackId;
  reducedMotion: boolean;
  onNextStage: () => void;
  onReplayFresh: () => void;
  onBackToMap: () => void;
  onOpenLeaderboard: () => void;
  onOpenShop: () => void;
}) {
  const level = getLevelById(result.levelId);
  const hasNext = result.levelId < LEVELS.length;
  const unlockedStickerObjs = STICKERS.filter((s) => newlyUnlockedStickers.includes(s.id));
  const [copiedCode, setCopiedCode] = useState(false);

  const shareCode = formatShareCode(result.levelId, result.seed);
  const sb = result.scoreBreakdown;
  const affordableItems = getAffordableUnownedItems(save);
  const spotlightItem =
    affordableItems.length > 0
      ? affordableItems.reduce((best, item) => (item.price > best.price ? item : best))
      : null;

  // Staggered star-pop audio reveal
  useEffect(() => {
    if (!soundEnabled) return;
    const timers: number[] = [];
    for (let s = 1 as 1 | 2 | 3; s <= result.stars; s = (s + 1) as 1 | 2 | 3) {
      const starIdx = s;
      const delay = reducedMotion ? (starIdx - 1) * 40 : 110 + (starIdx - 1) * 165;
      timers.push(window.setTimeout(() => playStarPop(starIdx, soundEnabled, sfxPack), delay));
      if (starIdx === 3) break;
    }
    if (result.stars === 3) {
      timers.push(
        window.setTimeout(
          () => playThreeStarTriumph(soundEnabled, sfxPack),
          reducedMotion ? 160 : 540
        )
      );
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [result.stars, soundEnabled, sfxPack, reducedMotion]);

  const medalStyles: Record<
    StageCompletionPayload['speedTier'],
    { bg: string; border: string; text: string }
  > = {
    lightning: { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
    speedy: { bg: '#E0F2FE', border: '#0284C7', text: '#075985' },
    cozy: { bg: '#DCFCE7', border: '#16A34A', text: '#166534' },
    relaxed: { bg: '#F3E8FF', border: '#9333EA', text: '#6B21A8' },
  };
  const medal = medalStyles[result.speedTier];

  const handleCopyWinCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          `Word Wonder ${shareCode} · ${sb.totalScore} pts (${result.stars}★ · ${formatDuration(
            result.elapsedSec
          )})`
        );
      }
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const starAnimClasses = ['animate-star-pop-1', 'animate-star-pop-2', 'animate-star-pop-3'];
  const barPercent = Math.min(
    100,
    Math.round((sb.totalScore / sb.starThresholds.threeStar) * 100)
  );
  const twoStarMarkerPct = Math.round(
    (sb.starThresholds.twoStar / sb.starThresholds.threeStar) * 100
  );

  return (
    <ModalFrame
      title={`Stage ${level.id} Complete!`}
      subtitle={`${level.icon} ${level.title}${result.isDailyChallenge ? ' · Hourly Challenge' : ''}`}
      maxWidth="max-w-md"
    >
      {/* Stars + Animated Medal Stamp */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-1.5" data-testid="victory-stars-row">
          {[1, 2, 3].map((idx) => {
            const earned = idx <= result.stars;
            return (
              <Star
                key={idx}
                className={`h-10 w-10 ${
                  earned
                    ? `${starAnimClasses[idx - 1]} fill-[#f59e0b] text-[#b45309] drop-shadow-[0_2px_4px_rgba(217,119,6,0.35)]`
                    : 'fill-[#f0ebe1] text-[#d4ccc0]'
                }`}
                aria-hidden="true"
              />
            );
          })}
        </div>

        <div className="flex flex-col items-end gap-1">
          <div
            data-testid="victory-medal-stamp"
            className="animate-medal-stamp inline-flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1 text-xs font-extrabold uppercase tracking-wider shadow-xs"
            style={{
              backgroundColor: medal.bg,
              borderColor: medal.border,
              color: medal.text,
            }}
          >
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{result.speedLabel}</span>
          </div>
          {result.stageRank && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-extrabold text-[#92400e] tabular-nums">
              <Trophy className="h-3 w-3 text-[#d97706]" aria-hidden="true" />
              <span>
                Stage Rank #{result.stageRank}
                {result.isNewBestScore ? ' · New Best!' : ''}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Headline Score + Threshold Progress Bar */}
      <div className="mt-3 rounded-2xl border border-[#ebe4d6] bg-[#faf6ed] p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#746b60]">
              Final Score
            </div>
            <div
              data-testid="victory-total-score"
              className="font-mono-num text-2xl font-extrabold text-[#1e1a2e] tabular-nums"
            >
              {sb.totalScore.toLocaleString()} <span className="text-xs font-bold">pts</span>
            </div>
          </div>
          <div className="text-right text-[11px] font-bold tabular-nums text-[#645d54]">
            <div>2★ {sb.starThresholds.twoStar}</div>
            <div className="text-[#b45309]">3★ {sb.starThresholds.threeStar}</div>
          </div>
        </div>

        {/* Visual Threshold Bar */}
        <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#e6dfd2]">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${barPercent}%`,
              background:
                result.stars === 3
                  ? 'linear-gradient(90deg, #f59e0b 0%, #eab308 100%)'
                  : result.stars === 2
                  ? '#0284c7'
                  : '#16a34a',
            }}
          />
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-0.5 bg-white/90"
            style={{ left: `${twoStarMarkerPct}%` }}
            title={`2★ threshold: ${sb.starThresholds.twoStar}`}
          />
        </div>

        {/* Exact 3-Star Coaching Callout */}
        <p className="mt-2 text-xs font-semibold leading-snug text-[#4d463e]">
          {result.stars === 3 ? (
            <span className="text-[#15803d]">
              ★ Three-Star Mastery! You cleared the {sb.starThresholds.threeStar}-pt 3★ mark.
            </span>
          ) : (
            <span>
              Need{' '}
              <strong className="font-mono-num text-[#b45309]">
                +{sb.pointsToNextStar} pts
              </strong>{' '}
              for {result.stars + 1}★ — finish faster (≤
              {formatDuration(level.difficulty.speedThresholds.lightningSec)} for +500–600), keep 0
              hints (+300), or chain combos!
            </span>
          )}
        </p>
      </div>

      {/* Exact Score Breakdown */}
      <div className="mt-3 space-y-1 rounded-2xl border border-[#ebe4d6] bg-white p-3 text-xs font-semibold text-[#5a534b] tabular-nums">
        <div className="flex justify-between">
          <span>Word Mastery ({result.wordsCount} × 100)</span>
          <span className="font-mono-num">+{sb.wordScore}</span>
        </div>
        <div className="flex justify-between">
          <span>Speed Bonus ({formatDuration(result.elapsedSec)})</span>
          <span className="font-mono-num">+{sb.speedBonus}</span>
        </div>
        <div className="flex justify-between">
          <span>
            Clean-Play ({result.hintsUsed === 0 ? '0 hints!' : `${result.hintsUsed} hint`})
          </span>
          <span className="font-mono-num">+{sb.hintBonus}</span>
        </div>
        {sb.streakBonus > 0 && (
          <div className="flex justify-between text-[#7c3aed]">
            <span>Combo Streak (max x{result.maxCombo})</span>
            <span className="font-mono-num">+{sb.streakBonus}</span>
          </div>
        )}
        {sb.bonusWordScore > 0 && (
          <div className="flex justify-between">
            <span>Bonus Words ({result.bonusWords.length} × 75)</span>
            <span className="font-mono-num">+{sb.bonusWordScore}</span>
          </div>
        )}
        {sb.goldenWordScore > 0 && (
          <div className="flex justify-between text-[#b45309]">
            <span>Secret Golden Word ({result.secretGoldenWord})</span>
            <span className="font-mono-num">+{sb.goldenWordScore}</span>
          </div>
        )}
        <div className="mt-1 flex justify-between border-t border-[#f0eae0] pt-1.5 font-extrabold text-[#1e1a2e]">
          <span>Coins Earned This Run</span>
          <span className="font-mono-num text-[#b45309]">+{result.totalCoins} coins</span>
        </div>
      </div>

      {/* Shop Spotlight Card */}
      <div
        data-testid="victory-shop-spotlight"
        className={`mt-3 flex items-center justify-between gap-3 rounded-2xl border p-3 ${
          spotlightItem
            ? `border-[#f59e0b]/60 bg-[#fffbeb] ${!reducedMotion ? 'ww-shop-glow' : ''}`
            : 'border-[#ebe4d6] bg-[#faf6ed]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-[#f59e0b]/40">
            {spotlightItem ? (
              <Sparkles
                className="animate-shop-sparkle h-5 w-5 text-[#d97706]"
                aria-hidden="true"
              />
            ) : (
              <Coins className="h-5 w-5 text-[#d98a16]" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold text-[#92400e] tabular-nums">
              <span>+{result.totalCoins} earned</span>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <span>{save.coins} coin balance</span>
            </div>
            {spotlightItem ? (
              <div className="truncate text-xs font-bold text-[#1e1a2e]">
                Ready to unlock:{' '}
                <span className="text-[#b45309]">{spotlightItem.name}</span>{' '}
                <span className="text-[11px] font-semibold text-[#6b5c49]">
                  ({getShopItemKindLabel(spotlightItem.kind)} · {spotlightItem.price} coins)
                </span>
              </div>
            ) : (
              <div className="truncate text-xs font-semibold text-[#615a52]">
                Keep earning coins for trails, tile skins, victory FX, companions, music &amp; SFX!
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          data-testid="victory-visit-shop-btn"
          onClick={onOpenShop}
          className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
            spotlightItem
              ? 'bg-[#d98a16] text-white hover:bg-[#bd750f]'
              : 'bg-[#27203d] text-white hover:bg-[#382e57]'
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{spotlightItem ? 'Visit Shop' : 'Shop'}</span>
        </button>
      </div>

      {/* Newly Unlocked Milestone Sticker */}
      {unlockedStickerObjs.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[#f2d08b] bg-[#fffbeb] p-3">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#92400e]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>New Sticker Unlocked!</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {unlockedStickerObjs.map((st) => (
              <div key={st.id} className="flex items-center gap-1.5 text-sm font-bold">
                <span className="text-lg">{st.emoji}</span>
                <span>{st.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 flex flex-col gap-2">
        {hasNext && (
          <button
            type="button"
            data-start="true"
            onClick={onNextStage}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[#27203d] px-5 py-3 text-sm font-bold text-[#fffdf7] hover:bg-[#382e57] cursor-pointer"
          >
            <span>Next Stage (Stage {result.levelId + 1})</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            data-testid="victory-leaderboard-btn"
            onClick={onOpenLeaderboard}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-[#fef3c7] px-2 py-2.5 text-xs font-bold text-[#92400e] hover:bg-[#fde68a] cursor-pointer"
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ranks</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWinCode}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-[#f3eee3] px-2 py-2.5 text-xs font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copiedCode ? 'Copied!' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={onReplayFresh}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl bg-[#f3eee3] px-2 py-2.5 text-xs font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-2xl border border-[#ded6c6] bg-white px-2 py-2.5 text-xs font-bold text-[#3f384f] hover:bg-[#f7f4ec] cursor-pointer"
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Map</span>
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

const SHOP_TAB_LABELS: Record<ActiveShopTabKind, string> = {
  trail: 'Trails',
  tile: 'Tile Skins',
  fx: 'Victory FX',
  companion: 'Companions',
  music: 'Music',
  sfx: 'SFX',
};

export function CoinShopModal({
  save,
  onBuyOrEquip,
  onClose,
}: {
  save: SaveStateV2;
  onBuyOrEquip: (itemId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<ActiveShopTabKind>('trail');
  const [previewingTrack, setPreviewingTrack] = useState<MusicTrackId | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  const clearPreviewTimer = () => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearPreviewTimer();
      stopMusicPreview();
    };
  }, []);

  const handleCloseShop = () => {
    clearPreviewTimer();
    stopMusicPreview();
    setPreviewingTrack(null);
    onClose();
  };

  const handleToggleMusicPreview = (trackId: MusicTrackId) => {
    clearPreviewTimer();
    if (previewingTrack === trackId) {
      stopMusicPreview();
      setPreviewingTrack(null);
      return;
    }
    previewMusicTrack(trackId);
    setPreviewingTrack(trackId);
    previewTimerRef.current = window.setTimeout(() => {
      previewTimerRef.current = null;
      setPreviewingTrack(null);
    }, 4600);
  };

  const primaryItems = SHOP_ITEMS.filter((i) => i.kind === tab);
  const companionStyleItems = SHOP_ITEMS.filter((i) => i.kind === 'companion-style');

  const renderSwatch = (item: ShopItem) => {
    if (item.kind === 'trail' && item.styleId && item.styleId in TRAIL_STYLES) {
      const style = TRAIL_STYLES[item.styleId as TrailStyleId];
      const gradBg =
        style.ribbonMode === 'rainbow'
          ? `linear-gradient(90deg, ${style.particleColors.slice(0, 4).join(', ')})`
          : style.ribbonMode === 'comet'
          ? `linear-gradient(90deg, ${style.activeStroke}, ${style.secondaryStroke}, #FFFFFF)`
          : `linear-gradient(90deg, ${style.activeStroke}, ${style.secondaryStroke})`;
      return (
        <div
          className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
          style={{
            backgroundColor: style.ribbonMode === 'comet' ? '#171B3A' : `${item.previewColor}18`,
            borderColor: item.secondaryColor,
          }}
          aria-hidden="true"
        >
          <span
            className="ww-preview-trail-drift h-3.5 w-11 rounded-full"
            style={{
              background: gradBg,
              boxShadow: `0 0 ${Math.round(style.glowBlur * 0.8)}px ${style.secondaryStroke}`,
            }}
          />
          <span
            className="ww-preview-trail-sparkle absolute top-2 left-3 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: style.particleColors[0] ?? style.secondaryStroke }}
          />
          <span
            className="ww-preview-trail-sparkle absolute bottom-2 right-3 h-1.5 w-1.5 rounded-full"
            style={{
              animationDelay: '0.45s',
              backgroundColor: style.particleColors[2] ?? '#FFFFFF',
            }}
          />
          <span
            className="ww-preview-trail-sparkle absolute top-2.5 right-4 h-1 w-1 rounded-full"
            style={{
              animationDelay: '0.85s',
              backgroundColor: style.particleColors[1] ?? style.activeStroke,
            }}
          />
        </div>
      );
    }

    if (item.kind === 'tile' && item.styleId && item.styleId in TILE_SKINS) {
      const skin = TILE_SKINS[item.styleId as TileSkinId];
      return (
        <div
          className="flex h-14 w-16 shrink-0 items-center justify-center gap-0.5 rounded-xl border px-1"
          style={{
            backgroundColor: skin.isDark ? '#121024' : '#FAF6ED',
            borderColor: item.secondaryColor,
          }}
          aria-hidden="true"
        >
          {skin.previewLetters.map((ch) => (
            <span
              key={ch}
              className="flex h-6 w-4 items-center justify-center text-[10px] font-extrabold"
              style={{
                backgroundColor: skin.cellBg === 'transparent' ? '#FFFFFF' : skin.cellBg,
                border: `1px solid ${
                  skin.cellBorder === 'transparent' ? '#D6CFC0' : skin.cellBorder
                }`,
                borderRadius: '4px',
                color: skin.letterColor ?? '#242031',
                boxShadow: skin.shadow,
              }}
            >
              {ch}
            </span>
          ))}
        </div>
      );
    }

    if (item.kind === 'fx' && item.styleId && item.styleId in VICTORY_EFFECTS) {
      const fx = VICTORY_EFFECTS[item.styleId as VictoryEffectId];
      const animClass =
        fx.id === 'lantern-glow'
          ? 'ww-preview-fx-float'
          : fx.id === 'petal-shower'
          ? 'ww-preview-fx-petal'
          : fx.id === 'prism-fireworks'
          ? 'ww-preview-fx-burst'
          : fx.id === 'comet-rain'
          ? 'ww-preview-fx-comet'
          : 'ww-preview-fx-petal';
      return (
        <div
          className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border"
          style={{
            backgroundColor: fx.id === 'comet-rain' ? '#171C3A' : item.previewColor,
            borderColor: item.secondaryColor,
          }}
          aria-hidden="true"
        >
          {fx.id === 'prism-fireworks' ? (
            <span
              className={`${animClass} h-6 w-6 rounded-full border-2`}
              style={{ borderColor: fx.palette[0] }}
            />
          ) : fx.id === 'comet-rain' ? (
            <>
              <span
                className={`${animClass} h-1 w-8 rounded-full`}
                style={{
                  background: `linear-gradient(90deg, transparent, ${fx.palette[0]}, #FFFFFF)`,
                }}
              />
              <span
                className={`${animClass} absolute top-2.5 left-2 h-1 w-5 rounded-full`}
                style={{
                  animationDelay: '0.6s',
                  background: `linear-gradient(90deg, transparent, ${fx.palette[2]}, #FFFFFF)`,
                }}
              />
            </>
          ) : fx.id === 'lantern-glow' ? (
            <div className="flex items-end gap-1.5">
              <span
                className={`${animClass} h-4 w-3 rounded-sm`}
                style={{
                  backgroundColor: fx.palette[0],
                  boxShadow: `0 0 8px ${fx.palette[1]}`,
                }}
              />
              <span
                className={`${animClass} h-3 w-2.5 rounded-sm`}
                style={{
                  animationDelay: '0.55s',
                  backgroundColor: fx.palette[3],
                  boxShadow: `0 0 6px ${fx.palette[2]}`,
                }}
              />
            </div>
          ) : fx.id === 'petal-shower' ? (
            <div className="flex items-center gap-1.5">
              <span
                className={`${animClass} h-3 w-2 rounded-full`}
                style={{ backgroundColor: fx.palette[0] }}
              />
              <span
                className={`${animClass} h-2.5 w-2 rounded-full`}
                style={{ animationDelay: '0.5s', backgroundColor: fx.palette[2] }}
              />
              <span
                className={`${animClass} h-2.5 w-1.5 rounded-full`}
                style={{ animationDelay: '1s', backgroundColor: fx.palette[1] }}
              />
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <span
                className={`${animClass} h-2.5 w-1.5 rounded-[2px]`}
                style={{ backgroundColor: fx.palette[0] }}
              />
              <span
                className={`${animClass} h-2 w-2 rounded-full`}
                style={{ animationDelay: '0.45s', backgroundColor: fx.palette[3] }}
              />
              <span
                className={`${animClass} h-2.5 w-1.5 rounded-[2px]`}
                style={{ animationDelay: '0.9s', backgroundColor: fx.palette[4] }}
              />
            </div>
          )}
        </div>
      );
    }

    if (item.kind === 'companion' && item.styleId) {
      return (
        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl" aria-hidden="true">
          <CompanionMiniPreview
            companionId={item.styleId as CompanionId}
            styleId={save.equippedCompanionStyle ?? 'theme-igloo'}
          />
        </div>
      );
    }

    if (item.kind === 'companion-style' && item.styleId) {
      const previewCompanion =
        save.equippedCompanion && save.equippedCompanion !== 'none'
          ? save.equippedCompanion
          : 'penguins-duo';
      return (
        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl" aria-hidden="true">
          <CompanionMiniPreview
            companionId={previewCompanion}
            styleId={item.styleId as CompanionStyleId}
          />
        </div>
      );
    }

    if (item.kind === 'music') {
      const isPlaying = previewingTrack === item.styleId;
      return (
        <div
          className="flex h-14 w-16 shrink-0 items-end justify-center gap-1 rounded-xl border pb-3"
          style={{
            backgroundColor: `${item.previewColor}28`,
            borderColor: item.secondaryColor,
          }}
          aria-hidden="true"
        >
          {[0, 0.18, 0.34, 0.12].map((delay, i) => (
            <span
              key={i}
              className={`w-2 rounded-t-sm ${isPlaying ? 'ww-preview-eq-bar' : ''}`}
              style={{
                height: `${14 + ((i * 7) % 14)}px`,
                backgroundColor: i % 2 === 0 ? item.previewColor : item.secondaryColor,
                animationDelay: `${delay}s`,
              }}
            />
          ))}
        </div>
      );
    }

    if (item.kind === 'sfx') {
      return (
        <div
          className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border"
          style={{
            backgroundColor: `${item.previewColor}24`,
            borderColor: item.secondaryColor,
          }}
          aria-hidden="true"
        >
          <Volume2 className="h-6 w-6" style={{ color: item.previewColor }} />
        </div>
      );
    }

    return (
      <div
        className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border text-2xl"
        style={{
          backgroundColor: item.previewColor,
          borderColor: item.secondaryColor,
        }}
        aria-hidden="true"
      >
        <span className="font-display text-base font-bold text-[#2b2538]">Aa</span>
      </div>
    );
  };

  const renderShopCard = (item: ShopItem) => {
    const owned = save.ownedItems.includes(item.id);
    const equipped =
      (item.kind === 'trail' && save.equippedTrail === item.styleId) ||
      (item.kind === 'tile' && (save.equippedTileSkin ?? 'classic-ink') === item.styleId) ||
      (item.kind === 'fx' &&
        (save.equippedVictoryFx ?? 'storybook-confetti') === item.styleId) ||
      (item.kind === 'companion' &&
        (save.equippedCompanion ?? 'penguins-duo') === item.styleId) ||
      (item.kind === 'companion-style' &&
        (save.equippedCompanionStyle ?? 'theme-igloo') === item.styleId) ||
      (item.kind === 'music' && (save.equippedMusic ?? 'cozy-acoustic') === item.styleId) ||
      (item.kind === 'sfx' && (save.equippedSfxPack ?? 'storybook-chime') === item.styleId);
    const canAfford = save.coins >= item.price;
    const isMusicPreviewing = item.kind === 'music' && previewingTrack === item.styleId;

    return (
      <div
        key={item.id}
        data-testid={`shop-item-${item.id}`}
        className="flex flex-col justify-between rounded-2xl border border-[#e6dfd2] bg-white p-4"
      >
        <div className="flex items-start gap-3">
          {renderSwatch(item)}
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-[#1e1a2e]">{item.name}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-[#655e55]">
              {item.description}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#7c6a52] tabular-nums">
            {owned ? 'Owned' : `${item.price} coins`}
          </span>

          <div className="flex items-center gap-1.5">
            {item.kind === 'music' && item.styleId && (
              <button
                type="button"
                data-testid={`preview-music-${item.styleId}`}
                onClick={() => handleToggleMusicPreview(item.styleId as MusicTrackId)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ring-1 transition-colors cursor-pointer ${
                  isMusicPreviewing
                    ? 'bg-[#e0f2fe] text-[#0369a1] ring-[#7dd3fc]'
                    : 'bg-[#f7f4ec] text-[#27203d] ring-[#ded6c6] hover:bg-[#efeae0]'
                }`}
              >
                {isMusicPreviewing ? (
                  <>
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Preview</span>
                  </>
                )}
              </button>
            )}

            {item.kind === 'sfx' && item.styleId && (
              <button
                type="button"
                data-testid={`preview-sfx-${item.styleId}`}
                onClick={() => previewSfxPack(item.styleId as SfxPackId)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#f7f4ec] px-3 py-2 text-xs font-bold text-[#27203d] ring-1 ring-[#ded6c6] hover:bg-[#efeae0] cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preview</span>
              </button>
            )}

            <button
              type="button"
              disabled={!owned && !canAfford}
              onClick={() => onBuyOrEquip(item.id)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                equipped
                  ? 'bg-[#dcfce7] text-[#166534] cursor-default'
                  : owned
                  ? 'bg-[#27203d] text-white hover:bg-[#382e57] cursor-pointer'
                  : canAfford
                  ? 'bg-[#d98a16] text-white hover:bg-[#bd750f] cursor-pointer'
                  : 'bg-[#ebe6dc] text-[#8d857b] cursor-not-allowed'
              }`}
            >
              {equipped ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Equipped</span>
                </>
              ) : owned ? (
                <span>Equip</span>
              ) : (
                <span>Unlock · {item.price}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <ModalFrame
      title="Wonder Coin Shop"
      subtitle={`Spend coins earned across all ${LEVELS.length} stages on trails, tile skins, victory FX, companions, music & SFX.`}
      onClose={handleCloseShop}
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Shop categories"
          className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl bg-[#efeae0] p-1"
        >
          {ACTIVE_SHOP_TABS.map((tabId) => {
            const selected = tab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`shop-tab-${tabId}`}
                onClick={(e) => {
                  setTab(tabId);
                  if (tabId !== 'music') {
                    clearPreviewTimer();
                    stopMusicPreview();
                    setPreviewingTrack(null);
                  }
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                className={`relative min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-white text-[#1e1a2e] shadow-xs after:absolute after:inset-x-2.5 after:bottom-1 after:border-b-2 after:border-[#d98a16]'
                    : 'text-[#625b52] hover:text-[#1e1a2e]'
                }`}
              >
                {SHOP_TAB_LABELS[tabId]}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#fef6e4] px-3.5 py-2 text-sm font-bold text-[#9a5508] tabular-nums">
          <Coins className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
          <span>{save.coins} coins</span>
        </div>
      </div>

      {tab === 'companion' ? (
        <div className="mt-4 space-y-5">
          <section aria-label="Companion Roster">
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#6f6659]">
              Companion Roster
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {primaryItems.map(renderShopCard)}
            </div>
          </section>

          <section aria-label="Companion Style and Biome">
            <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#6f6659]">
              Companion Style &amp; Biome
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {companionStyleItems.map(renderShopCard)}
            </div>
          </section>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {primaryItems.map(renderShopCard)}
        </div>
      )}
    </ModalFrame>
  );
}

export function StickerBookModal({
  save,
  onPinSticker,
  onClose,
}: {
  save: SaveStateV2;
  onPinSticker: (stickerId: string) => void;
  onClose: () => void;
}) {
  return (
    <ModalFrame
      title="Storybook Sticker Collection"
      subtitle={`${save.unlockedStickers.length} of ${STICKERS.length} stickers collected · Pin your favorite to the Stage Map.`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {STICKERS.map((sticker) => {
          const unlocked = save.unlockedStickers.includes(sticker.id);
          const pinned = save.pinnedStickerId === sticker.id;
          return (
            <div
              key={sticker.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                unlocked
                  ? 'border-[#e4dcd0] bg-white'
                  : 'border-[#ebe5da] bg-[#f7f4ee] opacity-75'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-2xl ring-2"
                  style={{
                    backgroundColor: unlocked ? sticker.bg : '#e8e3d9',
                    borderColor: unlocked ? sticker.ring : '#cfc7b9',
                  }}
                  aria-hidden="true"
                >
                  {unlocked ? sticker.emoji : '❔'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#1e1a2e] truncate">{sticker.name}</div>
                  <div className="mt-0.5 text-xs text-[#645d54]">
                    {unlocked ? sticker.caption : sticker.unlockHint}
                  </div>
                </div>
              </div>

              {unlocked && (
                <button
                  type="button"
                  onClick={() => onPinSticker(sticker.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    pinned
                      ? 'bg-[#dcfce7] text-[#166534]'
                      : 'bg-[#f2ece0] text-[#27203d] hover:bg-[#e7decb]'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pinned ? 'Pinned' : 'Pin'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function SettingsModal({
  settings,
  onChangeSetting,
  onResetSave,
  onClose,
}: {
  settings: GameSettings;
  onChangeSetting: (patch: Partial<GameSettings>) => void;
  onResetSave: () => void;
  onClose: () => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleRow = (
    id: Exclude<keyof GameSettings, 'wordsPosition'>,
    label: string,
    description: string,
    accentIcon?: React.ReactNode
  ) => {
    const checked = settings[id];
    return (
      <label
        key={id}
        htmlFor={`setting-${id}`}
        className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#e7e0d3] bg-white p-3.5"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-bold text-[#1e1a2e]">
            {accentIcon}
            <span>{label}</span>
          </div>
          <p className="mt-0.5 text-xs text-[#665f56]">{description}</p>
        </div>
        <input
          id={`setting-${id}`}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChangeSetting({ [id]: e.target.checked })}
          className="h-5 w-5 shrink-0 accent-[#27203d] cursor-pointer"
        />
      </label>
    );
  };

  return (
    <ModalFrame
      title="Settings"
      subtitle="Personalize sound, layout, read-aloud, readability, and stage testing options."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-2.5">
        {/* One-Handed Phone Layout: Words Position Top / Bottom */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e7e0d3] bg-white p-3.5">
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#1e1a2e]">Words Position (Phone)</div>
            <p className="mt-0.5 text-xs text-[#665f56]">
              Place the always-visible Words tray above or right below the grid.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Words tray position on phones"
            className="inline-flex shrink-0 rounded-xl bg-[#efeae0] p-1 text-xs font-bold"
          >
            <button
              type="button"
              role="radio"
              aria-checked={settings.wordsPosition === 'top'}
              onClick={() => onChangeSetting({ wordsPosition: 'top' })}
              className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                settings.wordsPosition === 'top'
                  ? 'bg-white text-[#1e1a2e] shadow-xs'
                  : 'text-[#625b52]'
              }`}
            >
              Top
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={settings.wordsPosition === 'bottom'}
              onClick={() => onChangeSetting({ wordsPosition: 'bottom' })}
              className={`rounded-lg px-2.5 py-1 cursor-pointer ${
                settings.wordsPosition === 'bottom'
                  ? 'bg-white text-[#1e1a2e] shadow-xs'
                  : 'text-[#625b52]'
              }`}
            >
              Bottom
            </button>
          </div>
        </div>

        <label
          htmlFor="setting-musicEnabled"
          className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#e7e0d3] bg-white p-3.5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1e1a2e]">
              <Music className="h-4 w-4 text-[#0284c7]" aria-hidden="true" />
              <span>Background Music</span>
            </div>
            <p className="mt-0.5 text-xs text-[#665f56]">
              Gentle looping cozy melodies behind gameplay.
            </p>
          </div>
          <input
            id="setting-musicEnabled"
            type="checkbox"
            checked={settings.soundEnabled && (settings.musicEnabled ?? true)}
            onChange={(e) =>
              onChangeSetting(
                e.target.checked
                  ? { soundEnabled: true, musicEnabled: true }
                  : { musicEnabled: false }
              )
            }
            className="h-5 w-5 shrink-0 accent-[#27203d] cursor-pointer"
          />
        </label>

        <label
          htmlFor="setting-sfxEnabled"
          className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#e7e0d3] bg-white p-3.5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1e1a2e]">
              <Volume2 className="h-4 w-4 text-[#d97706]" aria-hidden="true" />
              <span>Sound Effects</span>
            </div>
            <p className="mt-0.5 text-xs text-[#665f56]">
              Escalating harmonic notes when tracing letters and chords on word finds.
            </p>
          </div>
          <input
            id="setting-sfxEnabled"
            type="checkbox"
            checked={settings.soundEnabled && (settings.sfxEnabled ?? true)}
            onChange={(e) =>
              onChangeSetting(
                e.target.checked
                  ? { soundEnabled: true, sfxEnabled: true }
                  : { sfxEnabled: false }
              )
            }
            className="h-5 w-5 shrink-0 accent-[#27203d] cursor-pointer"
          />
        </label>

        <label
          htmlFor="setting-companionsEnabled"
          className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#e7e0d3] bg-white p-3.5"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1e1a2e]">
              <Sparkles className="h-4 w-4 text-[#ec4899]" aria-hidden="true" />
              <span>Board Companions</span>
            </div>
            <p className="mt-0.5 text-xs text-[#665f56]">
              Show animated penguin &amp; zookeeper friends beside the puzzle board.
            </p>
          </div>
          <input
            id="setting-companionsEnabled"
            type="checkbox"
            checked={settings.companionsEnabled ?? true}
            onChange={(e) => onChangeSetting({ companionsEnabled: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#27203d] cursor-pointer"
          />
        </label>

        {toggleRow(
          'readAloud',
          'Read-Aloud Words (Tap-to-Hear)',
          'Softly speak found or tapped words with a tiny phonetic glow on the pill.'
        )}
        {toggleRow(
          'livePrefixAssist',
          'Live First-Letter Highlight Match',
          'Gently highlight unfound word pills matching your first 1–2 dragged letters.'
        )}
        {toggleRow(
          'highContrast',
          'High-Contrast Large Letters',
          'Pure white board paper with extra-bold larger dark letters for effortless scanning.'
        )}
        {toggleRow(
          'showTimer',
          'Show Speed Timer',
          'Display live clear timer and Lightning / Speedy / Cozy pace targets.'
        )}
        {toggleRow(
          'reducedMotion',
          'Reduced Motion',
          'Disable sparkle bursts, flying orbs, and pulsing animations.'
        )}

        {/* Subtle Testing Section */}
        <div className="pt-2">
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7c7469]">
            Testing & Sandbox
          </div>
          {toggleRow(
            'unlockAllTestMode',
            'Unlock All Levels (Test Mode)',
            `Instantly open all ${LEVELS.length} stages on the Stage Map for effortless PC testing.`,
            <Unlock className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
          )}
        </div>

        {/* Two-step Reset Progress */}
        <div className="pt-3 border-t border-[#ebe4d6]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b91c1c] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Saved Progress</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#fef2f2] p-3">
              <span className="text-xs font-bold text-[#991b1b]">
                Clear all stars, coins, and unlocks?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#444] ring-1 ring-black/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-[#dc2626] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalFrame>
  );
}
