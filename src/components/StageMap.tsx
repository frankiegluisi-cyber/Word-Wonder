import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Coins,
  Crown,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  Unlock,
} from 'lucide-react';
import {
  formatCountdown,
  getHourlyChallenge,
  getHourlySlotKey,
  getMsUntilNextHour,
} from '../game/daily';
import { formatDuration } from '../game/difficulty';
import { getGlobalLeaderboard } from '../game/leaderboard';
import {
  getLevelById,
  LEVEL_CHAPTERS,
  LEVELS,
  STAR_MILESTONE_CHESTS,
} from '../game/levels';
import { getAffordableUnownedCount, STICKERS } from '../game/shop';
import {
  getCompletedCount,
  getTotalScore,
  getTotalStars,
  isLevelUnlocked,
} from '../game/storage';
import {
  DifficultyTier,
  LeaderboardTab,
  LevelDefinition,
  SaveStateV2,
} from '../game/types';

interface StageMapProps {
  save: SaveStateV2;
  onSelectLevel: (levelId: number) => void;
  onPlayDailyChallenge: (levelId: number, seed: number, slotKey?: string) => void;
  onOpenShop: () => void;
  onOpenStickers: () => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: (tab?: LeaderboardTab, levelId?: number) => void;
  onClaimMilestoneChest: (chestId: string) => boolean;
  onBackToTitle: () => void;
}

type FilterOption = 'ALL' | DifficultyTier;

const FILTER_OPTIONS: ReadonlyArray<{ value: FilterOption; label: string }> = [
  { value: 'ALL', label: `All (${LEVELS.length})` },
  { value: 'Easy-Medium', label: 'Easy-Medium' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Medium-Hard', label: 'Medium-Hard' },
  { value: 'Hard', label: 'Hard' },
  { value: 'Expert', label: 'Expert' },
  { value: 'Master', label: 'Master' },
];

function StarRow({ stars }: { stars: 0 | 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${stars} out of 3 stars`}>
      {[1, 2, 3].map((idx) => (
        <Star
          key={idx}
          className={`h-4 w-4 transition-transform duration-150 ${
            idx <= stars
              ? 'fill-[#f59e0b] text-[#b45309] drop-shadow-[0_1px_1px_rgba(217,119,6,0.35)]'
              : 'fill-[#ece6da] text-[#ccc3b3]'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function StageCard({
  level,
  save,
  isFrontier,
  onSelect,
  onOpenStageLeaderboard,
}: {
  level: LevelDefinition;
  save: SaveStateV2;
  isFrontier: boolean;
  onSelect: (levelId: number) => void;
  onOpenStageLeaderboard: (levelId: number) => void;
}) {
  const unlocked = isLevelUnlocked(save, level.id);
  const progress = save.levels[level.id];
  const stars = progress?.stars ?? 0;
  const bestTime = progress?.bestTimeSec;
  const bestScore = progress?.bestScore ?? 0;
  const bonusCount = progress?.bestBonusCount ?? 0;
  const completed = progress?.completed ?? false;
  const isMastered = stars === 3;

  return (
    <div
      style={{
        backgroundColor: unlocked ? level.theme.cardBg : '#f2efe9',
        borderColor: isMastered
          ? '#eab308'
          : isFrontier
          ? level.theme.accent
          : unlocked
          ? level.theme.boardBorder
          : '#ddd7cc',
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-150 ${
        isMastered
          ? 'ww-gold-mastery-card'
          : unlocked
          ? 'ww-parchment-card hover:-translate-y-1 hover:shadow-lg'
          : 'opacity-75'
      } ${isFrontier && unlocked ? 'ring-2 ring-offset-2 ring-[#d98a16]/50' : ''}`}
    >
      {/* Top theme accent bar */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{
          background: unlocked
            ? isMastered
              ? 'linear-gradient(90deg, #f59e0b 0%, #fde047 50%, #d97706 100%)'
              : level.theme.accent
            : '#d6d0c4',
        }}
      />

      <button
        type="button"
        disabled={!unlocked}
        onClick={() => onSelect(level.id)}
        data-testid={`stage-card-${level.id}`}
        aria-label={`Stage ${level.id}: ${level.title}, ${level.tier}, ${
          unlocked
            ? completed
              ? `${stars} stars, best score ${bestScore}, best time ${
                  bestTime !== null ? formatDuration(bestTime) : 'none'
                }`
              : 'Unlocked, ready to play'
            : `Locked, complete Stage ${level.id - 1} to unlock`
        }`}
        className={`flex flex-1 flex-col justify-between p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27203d] ${
          unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl shadow-inner ring-1 ring-black/5"
                style={{
                  backgroundColor: unlocked ? level.theme.canvasAccent : '#e6e1d7',
                }}
                aria-hidden="true"
              >
                {unlocked ? level.icon : <Lock className="h-5 w-5 text-[#7a7368]" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#6b655c]">
                  <span className="font-mono-num">STAGE {String(level.id).padStart(2, '0')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {level.difficulty.gridSize}×{level.difficulty.gridSize}
                  </span>
                  {isFrontier && !completed && unlocked && (
                    <span className="rounded-full bg-[#fef3c7] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#b45309]">
                      Next
                    </span>
                  )}
                </div>
                <h3
                  className="font-display text-lg font-bold leading-snug truncate"
                  style={{ color: unlocked ? level.theme.ink : '#5e5850' }}
                >
                  {level.title}
                </h3>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span
              className="text-xs font-medium truncate"
              style={{ color: unlocked ? level.theme.mutedInk : '#777066' }}
            >
              {level.atmosphere}
            </span>
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap shrink-0"
              style={{
                backgroundColor: unlocked ? level.theme.pillBg : '#e5e0d6',
                color: unlocked ? level.theme.pillText : '#686158',
              }}
            >
              {level.tier}
            </span>
          </div>
        </div>

        <div className="mt-3.5 border-t border-black/8 pt-3">
          <div className="flex items-center justify-between gap-2">
            <StarRow stars={stars} />
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5a544d] tabular-nums">
              {bestScore > 0 && (
                <span
                  className="rounded-md bg-[#f4efe4] px-1.5 py-0.5 font-mono-num text-[11px] font-extrabold text-[#3d354d]"
                  title="Best score"
                >
                  {bestScore.toLocaleString()}
                </span>
              )}
              <span className="inline-flex items-center gap-0.5" title="Best clear time">
                <Clock className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                {bestTime !== null ? formatDuration(bestTime) : '—'}
              </span>
              <span className="inline-flex items-center gap-0.5" title="Best bonus words found">
                <Sparkles className="h-3.5 w-3.5 text-[#d98a16]" aria-hidden="true" />
                {bonusCount}
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs font-bold">
            {unlocked ? (
              <>
                <span style={{ color: level.theme.mutedInk }} className="tabular-nums">
                  {level.difficulty.wordCount} words
                  {level.difficulty.exactReversedCount > 0
                    ? ` · ${level.difficulty.exactReversedCount} rev`
                    : ''}
                  {!isMastered && (
                    <span className="opacity-70">
                      {' '}
                      · 3★ {level.difficulty.starThresholds.threeStar}
                    </span>
                  )}
                </span>
                <span
                  className="inline-flex items-center gap-1 transition-transform duration-150 group-hover:translate-x-0.5"
                  style={{ color: level.theme.accent }}
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {completed ? 'Replay' : 'Play'}
                </span>
              </>
            ) : (
              <span className="text-[#787166]">Complete Stage {level.id - 1} to unlock</span>
            )}
          </div>
        </div>
      </button>

      {/* Per-Stage Leaderboard Quick Button */}
      {unlocked && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenStageLeaderboard(level.id);
          }}
          title={`View Stage ${level.id} Leaderboard`}
          aria-label={`View Stage ${level.id} Leaderboard`}
          className="absolute right-3 top-3.5 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/85 text-[#8a6116] ring-1 ring-black/10 transition-colors hover:bg-[#fef3c7] cursor-pointer"
        >
          <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function StageMap({
  save,
  onSelectLevel,
  onPlayDailyChallenge,
  onOpenShop,
  onOpenStickers,
  onOpenSettings,
  onOpenLeaderboard,
  onClaimMilestoneChest,
  onBackToTitle,
}: StageMapProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [chestToast, setChestToast] = useState<string | null>(null);
  const chestToastTimerRef = useRef<number | null>(null);

  const totalStars = getTotalStars(save);
  const totalScore = getTotalScore(save);
  const completedCount = getCompletedCount(save);
  const totalStages = LEVELS.length;
  const maxStars = totalStages * 3;
  const affordableCount = useMemo(() => getAffordableUnownedCount(save), [save]);
  const pinnedSticker = useMemo(
    () => STICKERS.find((s) => s.id === save.pinnedStickerId) ?? null,
    [save.pinnedStickerId]
  );

  const [slotKey, setSlotKey] = useState<string>(() => getHourlySlotKey());
  const [countdownMs, setCountdownMs] = useState<number>(() => getMsUntilNextHour());

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const nextSlot = getHourlySlotKey(now);
      setSlotKey((prev) => (prev === nextSlot ? prev : nextSlot));
      setCountdownMs(getMsUntilNextHour(now));
    };
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hourly = useMemo(() => {
    const [datePart, hourPart] = slotKey.split('-H').length === 2 ? slotKey.split('-H') : [slotKey.slice(0, 10), slotKey.slice(11, 13)];
    const [y, m, d] = datePart.split('-').map((n) => Number.parseInt(n, 10));
    const h = Number.parseInt(hourPart, 10);
    const slotDate =
      Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d) && Number.isFinite(h)
        ? new Date(y, m - 1, d, h, 0, 0, 0)
        : new Date();
    return getHourlyChallenge(slotDate);
  }, [slotKey]);
  const hourlyLevel = useMemo(() => getLevelById(hourly.levelId), [hourly.levelId]);
  const hourlyDoneNow =
    Boolean(save.hourlyCompletedSlots?.includes(hourly.dateKey)) ||
    save.dailyCompletedDate === hourly.dateKey ||
    Boolean(save.dailyRuns[hourly.dateKey]);
  const hourlyBestNow = save.dailyRuns[hourly.dateKey];
  const globalBoard = useMemo(() => getGlobalLeaderboard(save), [save]);

  const visibleChapters = useMemo(() => {
    return LEVEL_CHAPTERS.map((chap) => ({
      ...chap,
      stages: LEVELS.filter(
        (lvl) => lvl.chapter === chap.chapter && (filter === 'ALL' || lvl.tier === filter)
      ),
    })).filter((c) => c.stages.length > 0);
  }, [filter]);

  const handleChestClick = (
    chestId: string,
    name: string,
    coins: number,
    starsRequired: number
  ) => {
    if (save.claimedMilestoneChests.includes(chestId) || totalStars < starsRequired) {
      return;
    }
    const ok = onClaimMilestoneChest(chestId);
    if (!ok) return;
    setChestToast(`Opened ${name}! +${coins} coins`);
    if (chestToastTimerRef.current !== null) {
      window.clearTimeout(chestToastTimerRef.current);
    }
    chestToastTimerRef.current = window.setTimeout(() => {
      setChestToast(null);
      chestToastTimerRef.current = null;
    }, 2600);
  };

  return (
    <div className="min-h-screen bg-[#f6f2e8] text-[#1f2430]">
      {/* Storybook Glass Shell Dock */}
      <div className="ww-glass-panel sticky top-0 z-30 border-b border-[#e2dacb]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackToTitle}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1e1a2e] hover:text-[#5257b8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Word Wonder
            </button>

            <button
              type="button"
              onClick={() => onOpenLeaderboard('global')}
              title="Edit Player Profile & View Global Ranks"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-[#2b2440] ring-1 ring-[#dfd7c8] hover:bg-[#fffbeb] cursor-pointer"
            >
              <span aria-hidden="true">{save.playerProfile.avatarEmoji}</span>
              <span className="max-w-[110px] truncate">{save.playerProfile.displayName}</span>
              {globalBoard.playerRank && (
                <span className="rounded-full bg-[#fef3c7] px-1.5 py-0.5 text-[10px] font-extrabold text-[#92400e] tabular-nums">
                  #{globalBoard.playerRank}
                </span>
              )}
            </button>

            {pinnedSticker && (
              <button
                type="button"
                onClick={onOpenStickers}
                title={`Pinned sticker: ${pinnedSticker.name}`}
                aria-label={`Pinned sticker: ${pinnedSticker.name}. Open Sticker Book`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-base shadow-xs ring-2 cursor-pointer"
                style={{
                  backgroundColor: pinnedSticker.bg,
                  borderColor: pinnedSticker.ring,
                }}
              >
                {pinnedSticker.emoji}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm font-bold text-[#3b3648] tabular-nums">
            <span className="inline-flex items-center gap-1" title="Total stars earned">
              <Star className="h-4 w-4 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
              <span>
                {totalStars}/{maxStars}
              </span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 font-mono-num text-[#5b46d6]" title="Total Best Score">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{totalScore.toLocaleString()}</span>
            </span>
            <span className="inline-flex items-center gap-1" title="Coin balance">
              <Coins className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
              <span data-testid="coin-balance">{save.coins}</span>
            </span>
            <span className="hidden lg:inline text-xs font-semibold text-[#645d54]">
              {completedCount}/{totalStages} cleared
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="map-leaderboard-btn"
              onClick={() => onOpenLeaderboard('global')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#fef6e4] px-3 py-2 text-xs font-bold text-[#8a4b08] ring-1 ring-[#f3d48c] transition-colors hover:bg-[#fdecc8] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <Trophy className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
              <span className="hidden sm:inline">Ranks</span>
            </button>
            <button
              type="button"
              data-testid="map-shop-btn"
              onClick={onOpenShop}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#27203d] transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-sm ${
                affordableCount > 0
                  ? 'ww-shop-glow bg-[#fffbeb] ring-1 ring-[#f59e0b]/70 hover:bg-[#fef3c7]'
                  : 'bg-[#fffdf7] ring-1 ring-[#ddd4c5] hover:bg-[#f2ece0]'
              }`}
            >
              <ShoppingBag className="h-4 w-4 text-[#c83e2b]" aria-hidden="true" />
              <span>Shop</span>
              {affordableCount > 0 && (
                <span
                  data-testid="map-shop-badge"
                  className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d98a16] px-1 text-[10px] font-extrabold text-white tabular-nums"
                >
                  {affordableCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenStickers}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#fffdf7] px-3 py-2 text-xs font-bold text-[#27203d] ring-1 ring-[#ddd4c5] transition-colors hover:bg-[#f2ece0] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <BookOpen className="h-4 w-4 text-[#6d48c7]" aria-hidden="true" />
              <span className="hidden sm:inline">
                Stickers ({save.unlockedStickers.length}/{STICKERS.length})
              </span>
              <span className="sm:hidden">{save.unlockedStickers.length}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#27203d] px-3 py-2 text-xs font-bold text-[#fffdf7] transition-colors hover:bg-[#372e54] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Scrollable Stage Map Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 pb-5 border-b border-[#e5dfd3] lg:flex-row lg:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#1e1a2e] sm:text-4xl">
              Whimsical Stage Map
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#5c564e] sm:text-base">
              Journey through {totalStages} handcrafted worlds — chase 3-star speed &amp;
              clean-play mastery to unlock Star Milestone Chests and climb the leaderboard.
            </p>
            {save.settings.unlockAllTestMode && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e]">
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Test Mode active — all {totalStages} stages unlocked for instant play</span>
              </div>
            )}
          </div>

          {/* Interactive Difficulty Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter stages by difficulty"
            className="flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl bg-[#ede8dd] p-1 shrink-0"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(opt.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#1e1a2e] shadow-xs'
                      : 'text-[#5b554c] hover:text-[#1e1a2e]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* World Star Mastery & Milestone Chests Strip */}
        <section
          aria-label="World Star Mastery and Milestone Chests"
          className="ww-parchment-card mt-5 rounded-2xl border border-[#e3dac8] bg-[#fffdf8] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
              <span className="text-sm font-bold text-[#1e1a2e]">
                World Star Mastery:{' '}
                <span className="font-mono-num text-[#b45309]">
                  {totalStars} / {maxStars} ★
                </span>
              </span>
            </div>
            {chestToast ? (
              <span className="rounded-full bg-[#dcfce7] px-3 py-0.5 text-xs font-bold text-[#166534]">
                {chestToast}
              </span>
            ) : (
              <span className="text-xs font-semibold text-[#676057]">
                Earn stars to open milestone coin chests
              </span>
            )}
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#ede6d8]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((totalStars / maxStars) * 100))}%`,
                background: 'linear-gradient(90deg, #f59e0b 0%, #eab308 60%, #d97706 100%)',
              }}
            />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {STAR_MILESTONE_CHESTS.map((chest) => {
              const claimed = save.claimedMilestoneChests.includes(chest.id);
              const unlockedChest = totalStars >= chest.starsRequired;
              const ready = unlockedChest && !claimed;

              return (
                <button
                  key={chest.id}
                  type="button"
                  disabled={!ready}
                  onClick={() =>
                    handleChestClick(
                      chest.id,
                      chest.name,
                      chest.coinsReward,
                      chest.starsRequired
                    )
                  }
                  data-testid={`milestone-chest-${chest.id}`}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all ${
                    claimed
                      ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
                      : ready
                      ? 'animate-chest-ready cursor-pointer border-[#f59e0b] bg-[#fffbeb] text-[#78350f] shadow-sm hover:bg-[#fef3c7]'
                      : 'border-[#e8e1d4] bg-[#f8f5ee] text-[#6d665d] opacity-80'
                  }`}
                >
                  <span className="text-xl shrink-0" aria-hidden="true">
                    {chest.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-extrabold">
                      <span className="truncate">{chest.name}</span>
                      <span className="font-mono-num shrink-0">{chest.starsRequired}★</span>
                    </div>
                    <div className="text-[11px] font-semibold">
                      {claimed
                        ? 'Claimed ✓'
                        : ready
                        ? `Claim +${chest.coinsReward} coins!`
                        : `+${chest.coinsReward} coins`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Hourly Seed Challenge Banner */}
        <section
          aria-label="Hourly Seed Challenge"
          className="ww-parchment-card mt-5 flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:px-5"
          style={{
            backgroundColor: hourlyLevel.theme.cardBg,
            borderColor: hourlyLevel.theme.boardBorder,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl shadow-inner"
              style={{ backgroundColor: hourlyLevel.theme.canvasAccent }}
              aria-hidden="true"
            >
              {hourlyLevel.icon}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#74695d]">
                <span className="inline-flex items-center gap-1 text-[#b45309]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hourly Seed Challenge</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num tabular-nums text-[#4f46e5]">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <span data-testid="hourly-countdown">{formatCountdown(countdownMs)}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{hourly.shareCode}</span>
                {hourlyBestNow && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#15803d]">
                      Best: {hourlyBestNow.score.toLocaleString()} ({hourlyBestNow.stars}★)
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-display text-lg font-bold text-[#1e1a2e] truncate">
                {hourlyLevel.title}
              </h2>
              <p className="text-xs text-[#615a52]">
                {hourlyDoneNow
                  ? `Bonus claimed for ${hourly.slotLabel ?? 'this hour'}! Replay for a higher rank before the next puzzle.`
                  : `Fresh puzzle every hour — clear for a +${hourly.bonusCoins} bonus coin payout.`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenLeaderboard('daily')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/90 px-3.5 py-2.5 text-xs font-bold text-[#27203d] ring-1 ring-black/10 hover:bg-[#fffbeb] cursor-pointer sm:text-sm"
            >
              <Trophy className="h-3.5 w-3.5 text-[#d98a16]" aria-hidden="true" />
              <span>Hourly Ranks</span>
            </button>

            <button
              type="button"
              data-testid="daily-challenge-btn"
              onClick={() => onPlayDailyChallenge(hourly.levelId, hourly.seed, hourly.dateKey)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer sm:text-sm"
              style={{
                backgroundColor: hourlyDoneNow ? '#dcfce7' : hourlyLevel.theme.accent,
                color: hourlyDoneNow ? '#166534' : hourlyLevel.theme.accentContrast,
              }}
            >
              {hourlyDoneNow ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Replay Hourly</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Play Hourly (+{hourly.bonusCoins})</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Chapters & Stage Path Grid */}
        <div className="mt-8 space-y-12">
          {visibleChapters.map((chapter, chapIdx) => {
            const chapterStars = chapter.stages.reduce(
              (acc, lvl) => acc + (save.levels[lvl.id]?.stars ?? 0),
              0
            );
            const chapterMaxStars = chapter.stages.length * 3;
            return (
              <section key={chapter.chapter} aria-labelledby={`chapter-heading-${chapter.chapter}`}>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id={`chapter-heading-${chapter.chapter}`}
                      className="font-display text-2xl font-bold text-[#1e1a2e]"
                    >
                      {chapter.title}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#615a52]">{chapter.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#3b344c] ring-1 ring-[#e4ddd0] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
                      <span>
                        {chapterStars}/{chapterMaxStars}
                      </span>
                    </span>
                    <span className="text-xs font-bold text-[#756d63] font-mono-num">
                      {chapter.range}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chapter.stages.map((level) => (
                    <StageCard
                      key={level.id}
                      level={level}
                      save={save}
                      isFrontier={level.id === save.unlockedUpTo}
                      onSelect={onSelectLevel}
                      onOpenStageLeaderboard={(id) => onOpenLeaderboard('level', id)}
                    />
                  ))}
                </div>

                {chapIdx < visibleChapters.length - 1 && (
                  <div className="mt-10 flex justify-center" aria-hidden="true">
                    <svg width="240" height="24" viewBox="0 0 240 24" fill="none">
                      <path
                        d="M12 12C54 2 86 22 120 12C154 2 186 22 228 12"
                        stroke="#D5CCB9"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray="6 8"
                      />
                      <circle cx="120" cy="12" r="4" fill="#D98A16" />
                    </svg>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
