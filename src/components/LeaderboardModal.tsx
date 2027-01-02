import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Crown,
  Edit3,
  Globe,
  Play,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { getDailyChallenge } from '../game/daily';
import { formatDuration } from '../game/difficulty';
import {
  getDailyLeaderboard,
  getGlobalLeaderboard,
  getLevelLeaderboard,
  PLAYER_AVATAR_OPTIONS,
} from '../game/leaderboard';
import { getLevelById, LEVELS } from '../game/levels';
import { isLevelUnlocked } from '../game/storage';
import { LeaderboardTab, PlayerProfile, SaveStateV2 } from '../game/types';
import { ModalFrame } from './Modals';

interface LeaderboardModalProps {
  save: SaveStateV2;
  initialTab?: LeaderboardTab;
  initialLevelId?: number;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onPlayLevel: (levelId: number) => void;
  onPlayDaily: (levelId: number, seed: number, slotKey?: string) => void;
  onClose: () => void;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#fef3c7] text-xs font-extrabold text-[#b45309] ring-1 ring-[#f59e0b]/40">
        🥇
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#f1f5f9] text-xs font-extrabold text-[#475569] ring-1 ring-[#cbd5e1]">
        🥈
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#ffedd5] text-xs font-extrabold text-[#c2410c] ring-1 ring-[#fb923c]/40">
        🥉
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/5 font-mono-num text-xs font-bold text-[#5a534b]">
      {rank}
    </span>
  );
}

export function LeaderboardModal({
  save,
  initialTab = 'global',
  initialLevelId = 1,
  onUpdateProfile,
  onPlayLevel,
  onPlayDaily,
  onClose,
}: LeaderboardModalProps) {
  const [tab, setTab] = useState<LeaderboardTab>(initialTab);
  const [selectedLevelId, setSelectedLevelId] = useState<number>(initialLevelId);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(save.playerProfile.displayName);

  const daily = useMemo(() => getDailyChallenge(), []);
  const dailyLevel = useMemo(() => getLevelById(daily.levelId), [daily.levelId]);
  const selectedLevel = useMemo(() => getLevelById(selectedLevelId), [selectedLevelId]);

  const globalData = useMemo(() => getGlobalLeaderboard(save), [save]);
  const levelData = useMemo(
    () => getLevelLeaderboard(save, selectedLevelId),
    [save, selectedLevelId]
  );
  const dailyData = useMemo(() => getDailyLeaderboard(save, daily), [save, daily]);

  const handleSaveName = () => {
    onUpdateProfile({ displayName: draftName });
    setIsEditingProfile(false);
  };

  return (
    <ModalFrame
      title="Wonder Leaderboard"
      subtitle={`Compete for 3-star perfection across all ${LEVELS.length} stages and this hour’s seed.`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      {/* Player Profile Card */}
      <div className="rounded-2xl border border-[#e6dfd2] bg-[#faf6ed] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-2xs ring-1 ring-black/8"
              aria-hidden="true"
            >
              {save.playerProfile.avatarEmoji}
            </span>
            {isEditingProfile ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftName}
                  maxLength={20}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveName();
                  }}
                  aria-label="Explorer Display Name"
                  className="w-40 rounded-lg border border-[#cfc6b6] bg-white px-2.5 py-1 text-xs font-bold text-[#1e1a2e] focus:border-[#27203d] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#27203d] px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
            ) : (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    data-testid="leaderboard-player-name"
                    className="truncate text-sm font-extrabold text-[#1e1a2e]"
                  >
                    {save.playerProfile.displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(save.playerProfile.displayName);
                      setIsEditingProfile(true);
                    }}
                    aria-label="Edit display name"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-black/5 text-[#5a534b] hover:bg-black/10 cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <div className="text-[11px] font-semibold text-[#645d54]">
                  Global Rank #{globalData.playerRank ?? '—'}
                  {globalData.nextRivalToBeat
                    ? ` · Next rival: ${globalData.nextRivalToBeat.displayName} (${globalData.nextRivalToBeat.totalStars}★)`
                    : ' · #1 Grand Champion!'}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsEditingProfile((v) => !v)}
            className="rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#27203d] ring-1 ring-black/10 hover:bg-[#f3eee3] cursor-pointer"
          >
            {isEditingProfile ? 'Done' : 'Customize Profile'}
          </button>
        </div>

        {isEditingProfile && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-black/8 pt-2.5">
            <span className="text-[11px] font-bold text-[#645d54] mr-1">Avatar:</span>
            {PLAYER_AVATAR_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onUpdateProfile({ avatarEmoji: emoji })}
                aria-label={`Choose avatar ${emoji}`}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition-transform cursor-pointer ${
                  save.playerProfile.avatarEmoji === emoji
                    ? 'bg-[#fef3c7] ring-2 ring-[#d98a16] scale-110'
                    : 'bg-white/80 hover:bg-white'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Leaderboard categories"
        className="mt-3.5 inline-flex w-full gap-1 rounded-xl bg-[#efeae0] p-1"
      >
        {[
          { id: 'global' as const, label: 'Global', icon: Globe },
          { id: 'level' as const, label: 'By Stage', icon: Trophy },
          { id: 'daily' as const, label: 'Hourly Challenge', icon: Calendar },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`leaderboard-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                active ? 'bg-white text-[#1e1a2e] shadow-xs' : 'text-[#625b52] hover:text-[#1e1a2e]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GLOBAL */}
      {tab === 'global' && (
        <div className="mt-3 space-y-1.5 max-h-[46dvh] overflow-y-auto pr-1">
          {globalData.entries.map((entry, idx) => (
            <div
              key={entry.id}
              data-testid={entry.isPlayer ? 'leaderboard-player-row' : undefined}
              className={`flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-xs ${
                entry.isPlayer
                  ? 'border-[#f59e0b] bg-[#fffbeb] ring-1 ring-[#f59e0b]/40'
                  : 'border-[#ebe4d6] bg-white'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <RankBadge rank={idx + 1} />
                <span className="text-lg shrink-0" aria-hidden="true">
                  {entry.avatarEmoji}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-extrabold text-[#1e1a2e]">
                      {entry.displayName}
                    </span>
                    {entry.badge && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                          entry.isPlayer
                            ? 'bg-[#f59e0b] text-[#1f1606]'
                            : 'bg-[#ede9fe] text-[#5b21b6]'
                        }`}
                      >
                        {entry.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-[#686158] tabular-nums">
                    {entry.levelsCompleted}/{LEVELS.length} stages · {entry.threeStarCount}× 3★
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="inline-flex items-center gap-1 font-extrabold text-[#b45309]">
                  <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" aria-hidden="true" />
                  <span>{entry.totalStars}</span>
                </span>
                <span className="font-mono-num font-extrabold text-[#1e1a2e] w-16 text-right">
                  {entry.totalScore.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: PER-STAGE */}
      {tab === 'level' && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e6dfd2] bg-white p-3">
            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="stage-lb-select" className="text-xs font-bold text-[#5a534b]">
                Stage:
              </label>
              <select
                id="stage-lb-select"
                value={selectedLevelId}
                onChange={(e) => setSelectedLevelId(Number(e.target.value))}
                className="rounded-xl border border-[#d9d0c1] bg-[#faf6ed] px-2.5 py-1.5 text-xs font-bold text-[#1e1a2e] focus:border-[#27203d] focus:outline-none cursor-pointer"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl.id} value={lvl.id}>
                    {String(lvl.id).padStart(2, '0')}. {lvl.icon} {lvl.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-bold tabular-nums text-[#645d54]">
              <span>2★ {selectedLevel.difficulty.starThresholds.twoStar}</span>
              <span className="text-[#b45309]">
                3★ {selectedLevel.difficulty.starThresholds.threeStar}
              </span>
              {isLevelUnlocked(save, selectedLevelId) && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayLevel(selectedLevelId);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#27203d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#382e57] cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>Play</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5 max-h-[39dvh] overflow-y-auto pr-1">
            {levelData.entries.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs ${
                  entry.isPlayer
                    ? 'border-[#f59e0b] bg-[#fffbeb] ring-1 ring-[#f59e0b]/40'
                    : 'border-[#ebe4d6] bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <RankBadge rank={idx + 1} />
                  <span className="text-base shrink-0" aria-hidden="true">
                    {entry.avatarEmoji}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#1e1a2e]">
                      {entry.displayName} {entry.isPlayer && '(You)'}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#686158] tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3 opacity-70" aria-hidden="true" />
                        {formatDuration(entry.elapsedSec)}
                      </span>
                      <span>· {entry.hintsUsed} hint</span>
                      {entry.bonusCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[#b45309]">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {entry.bonusCount}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= entry.stars
                            ? 'fill-[#f59e0b] text-[#d97706]'
                            : 'fill-transparent text-[#d4ccc0]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span className="font-mono-num font-extrabold text-[#1e1a2e] w-14 text-right">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: HOURLY CHALLENGE */}
      {tab === 'daily' && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e6dfd2] bg-white p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl" aria-hidden="true">
                {dailyLevel.icon}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1e1a2e] truncate">
                  {daily.slotLabel ?? daily.dateKey} · {dailyLevel.title}
                </div>
                <div className="font-mono-num text-[11px] font-semibold text-[#645d54]">
                  {daily.shareCode} · 3★ ≥ {dailyLevel.difficulty.starThresholds.threeStar}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayDaily(daily.levelId, daily.seed, daily.dateKey);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d98a16] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#bd750f] cursor-pointer"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{save.dailyRuns[daily.dateKey] ? 'Beat Your Run' : 'Play Hourly'}</span>
            </button>
          </div>

          <div className="space-y-1.5 max-h-[39dvh] overflow-y-auto pr-1">
            {dailyData.entries.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs ${
                  entry.isPlayer
                    ? 'border-[#f59e0b] bg-[#fffbeb] ring-1 ring-[#f59e0b]/40'
                    : 'border-[#ebe4d6] bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <RankBadge rank={idx + 1} />
                  <span className="text-base shrink-0" aria-hidden="true">
                    {entry.avatarEmoji}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#1e1a2e]">
                      {entry.displayName} {entry.isPlayer && '(You)'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#686158] tabular-nums">
                      {formatDuration(entry.elapsedSec)} · {entry.hintsUsed} hint · x
                      {entry.maxCombo} combo
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= entry.stars
                            ? 'fill-[#f59e0b] text-[#d97706]'
                            : 'fill-transparent text-[#d4ccc0]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </span>
                  <span className="font-mono-num font-extrabold text-[#1e1a2e] w-14 text-right">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
