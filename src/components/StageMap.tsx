import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Coins,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Unlock,
} from 'lucide-react';
import { getDailyChallenge } from '../game/daily';
import { formatDuration } from '../game/difficulty';
import { getLevelById, LEVEL_CHAPTERS, LEVELS } from '../game/levels';
import { STICKERS } from '../game/shop';
import { getCompletedCount, getTotalStars, isLevelUnlocked } from '../game/storage';
import { DifficultyTier, LevelDefinition, SaveStateV2 } from '../game/types';

interface StageMapProps {
  save: SaveStateV2;
  onSelectLevel: (levelId: number) => void;
  onPlayDailyChallenge: (levelId: number, seed: number) => void;
  onOpenShop: () => void;
  onOpenStickers: () => void;
  onOpenSettings: () => void;
  onBackToTitle: () => void;
}

type FilterOption = 'ALL' | DifficultyTier;

const FILTER_OPTIONS: ReadonlyArray<{ value: FilterOption; label: string }> = [
  { value: 'ALL', label: 'All (20)' },
  { value: 'Easy-Medium', label: 'Easy-Medium' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Medium-Hard', label: 'Medium-Hard' },
  { value: 'Hard', label: 'Hard' },
];

function StarRow({ stars }: { stars: 0 | 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${stars} out of 3 stars`}>
      {[1, 2, 3].map((idx) => (
        <Star
          key={idx}
          className={`h-4 w-4 ${
            idx <= stars
              ? 'fill-[#f59e0b] text-[#d97706]'
              : 'fill-transparent text-[#c8c0b4]'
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
  onSelect,
}: {
  level: LevelDefinition;
  save: SaveStateV2;
  onSelect: (levelId: number) => void;
}) {
  const unlocked = isLevelUnlocked(save, level.id);
  const progress = save.levels[level.id];
  const stars = progress?.stars ?? 0;
  const bestTime = progress?.bestTimeSec;
  const bonusCount = progress?.bestBonusCount ?? 0;
  const completed = progress?.completed ?? false;

  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={() => onSelect(level.id)}
      data-testid={`stage-card-${level.id}`}
      aria-label={`Stage ${level.id}: ${level.title}, ${level.tier}, ${
        unlocked
          ? completed
            ? `${stars} stars, best time ${bestTime !== null ? formatDuration(bestTime) : 'none'}`
            : 'Unlocked, ready to play'
          : `Locked, complete Stage ${level.id - 1} to unlock`
      }`}
      style={{
        backgroundColor: unlocked ? level.theme.cardBg : '#f2efe9',
        borderColor: unlocked ? level.theme.boardBorder : '#ddd7cc',
      }}
      className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27203d] ${
        unlocked
          ? 'cursor-pointer shadow-sm hover:-translate-y-1 hover:shadow-md'
          : 'cursor-not-allowed opacity-75'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl shadow-inner"
              style={{
                backgroundColor: unlocked ? level.theme.canvasAccent : '#e6e1d7',
              }}
              aria-hidden="true"
            >
              {unlocked ? level.icon : <Lock className="h-5 w-5 text-[#7a7368]" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#6b655c]">
                <span className="font-mono-num">STAGE {String(level.id).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {level.difficulty.gridSize}×{level.difficulty.gridSize}
                </span>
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

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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

      <div className="mt-4 border-t border-black/8 pt-3">
        <div className="flex items-center justify-between gap-2">
          <StarRow stars={stars} />
          <div className="flex items-center gap-2.5 text-xs font-semibold text-[#5a544d] tabular-nums">
            <span className="inline-flex items-center gap-1" title="Best clear time">
              <Clock className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
              {bestTime !== null ? formatDuration(bestTime) : '—'}
            </span>
            <span className="inline-flex items-center gap-1" title="Best bonus words found">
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
  );
}

export function StageMap({
  save,
  onSelectLevel,
  onPlayDailyChallenge,
  onOpenShop,
  onOpenStickers,
  onOpenSettings,
  onBackToTitle,
}: StageMapProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');

  const totalStars = getTotalStars(save);
  const completedCount = getCompletedCount(save);
  const pinnedSticker = useMemo(
    () => STICKERS.find((s) => s.id === save.pinnedStickerId) ?? null,
    [save.pinnedStickerId]
  );

  const daily = useMemo(() => getDailyChallenge(), []);
  const dailyLevel = useMemo(() => getLevelById(daily.levelId), [daily.levelId]);
  const dailyDoneToday = save.dailyCompletedDate === daily.dateKey;

  const visibleChapters = useMemo(() => {
    return LEVEL_CHAPTERS.map((chap) => ({
      ...chap,
      stages: LEVELS.filter(
        (lvl) => lvl.chapter === chap.chapter && (filter === 'ALL' || lvl.tier === filter)
      ),
    })).filter((c) => c.stages.length > 0);
  }, [filter]);

  return (
    <div className="min-h-screen bg-[#f7f4ec] text-[#1f2430]">
      {/* Storybook Game Shell Dock */}
      <div className="sticky top-0 z-30 border-b border-[#e4ddd0] bg-[#fbf9f3]/95 shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToTitle}
              className="font-display text-xl font-bold tracking-tight text-[#1e1a2e] hover:text-[#5257b8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Word Wonder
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

          <div className="flex items-center gap-4 text-sm font-bold text-[#3b3648] tabular-nums">
            <span className="inline-flex items-center gap-1.5" title="Total stars earned">
              <Star className="h-4 w-4 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
              <span>{totalStars} / 60</span>
            </span>
            <span aria-hidden="true" className="text-[#c8c0b4]">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5" title="Coin balance">
              <Coins className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
              <span data-testid="coin-balance">{save.coins}</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#c8c0b4]">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[#645d54]">
              {completedCount} / 20 cleared
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#fffdf7] px-3.5 py-2 text-xs font-bold text-[#27203d] ring-1 ring-[#ddd4c5] transition-colors hover:bg-[#f2ece0] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4 text-[#c83e2b]" aria-hidden="true" />
              <span>Shop</span>
            </button>
            <button
              type="button"
              onClick={onOpenStickers}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#fffdf7] px-3.5 py-2 text-xs font-bold text-[#27203d] ring-1 ring-[#ddd4c5] transition-colors hover:bg-[#f2ece0] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <BookOpen className="h-4 w-4 text-[#6d48c7]" aria-hidden="true" />
              <span>Stickers ({save.unlockedStickers.length}/{STICKERS.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#27203d] px-3.5 py-2 text-xs font-bold text-[#fffdf7] transition-colors hover:bg-[#372e54] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Scrollable Stage Map Content */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 pb-6 border-b border-[#e5dfd3] lg:flex-row lg:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#1e1a2e] sm:text-4xl">
              Whimsical Stage Map
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#5c564e] sm:text-base">
              Journey through twenty handcrafted worlds — from sunlit meadows to the aurora finale.
              Stages 1–3 are open right away; clear each board to unlock the next realm.
            </p>
            {save.settings.unlockAllTestMode && (
              <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e]">
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Test Mode active — all 20 stages unlocked for instant play</span>
              </div>
            )}
          </div>

          {/* Interactive Difficulty Filter Tabs (single clean row) */}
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

        {/* Daily Seed Challenge Banner */}
        <section
          aria-label="Daily Seed Challenge"
          className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:px-5"
          style={{
            backgroundColor: dailyLevel.theme.cardBg,
            borderColor: dailyLevel.theme.boardBorder,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl shadow-inner"
              style={{ backgroundColor: dailyLevel.theme.canvasAccent }}
              aria-hidden="true"
            >
              {dailyLevel.icon}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#74695d]">
                <span className="inline-flex items-center gap-1 text-[#b45309]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Daily Seed Challenge</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{daily.shareCode}</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#1e1a2e] truncate">
                {dailyLevel.title}
              </h2>
              <p className="text-xs text-[#615a52]">
                {dailyDoneToday
                  ? 'Daily bonus claimed! Replay anytime or share the code with friends.'
                  : `Clear today’s rotating puzzle for a +${daily.bonusCoins} bonus coin payout.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="daily-challenge-btn"
            onClick={() => onPlayDailyChallenge(daily.levelId, daily.seed)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer sm:text-sm"
            style={{
              backgroundColor: dailyDoneToday ? '#dcfce7' : dailyLevel.theme.accent,
              color: dailyDoneToday ? '#166534' : dailyLevel.theme.accentContrast,
            }}
          >
            {dailyDoneToday ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Replay Daily</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Play Daily (+{daily.bonusCoins})</span>
              </>
            )}
          </button>
        </section>

        {/* Chapters & Stage Path Grid */}
        <div className="mt-8 space-y-12">
          {visibleChapters.map((chapter, chapIdx) => (
            <section key={chapter.chapter} aria-labelledby={`chapter-heading-${chapter.chapter}`}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2
                    id={`chapter-heading-${chapter.chapter}`}
                    className="font-display text-2xl font-bold text-[#1e1a2e]"
                  >
                    {chapter.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-[#615a52]">{chapter.subtitle}</p>
                </div>
                <span className="text-xs font-bold text-[#756d63] font-mono-num">
                  {chapter.range}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {chapter.stages.map((level) => (
                  <StageCard
                    key={level.id}
                    level={level}
                    save={save}
                    onSelect={onSelectLevel}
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
          ))}
        </div>
      </main>
    </div>
  );
}
