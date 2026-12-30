import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Coins,
  Copy,
  Map,
  Pin,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { formatShareCode, parseShareCode } from '../game/daily';
import { formatDuration } from '../game/difficulty';
import { getLevelById } from '../game/levels';
import { SHOP_ITEMS, STICKERS } from '../game/shop';
import { GameSettings, SaveStateV2 } from '../game/types';
import { StageCompletionPayload } from './WordBoardScreen';

function ModalFrame({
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
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181426]/55 p-4"
    >
      <div
        className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl border border-[#dfd7c8] bg-[#fffdf8] p-5 sm:p-6 text-[#1e1a2e] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-[#615a52]">{subtitle}</p>}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/5 text-[#383247] hover:bg-black/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#27203d] px-5 py-3 text-sm font-bold text-[#fffdf7] hover:bg-[#382e57] cursor-pointer"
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f3eee3] px-5 py-2.5 text-sm font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Fresh Board Shuffle</span>
        </button>
        <button
          type="button"
          onClick={onBackToMap}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-[#ded6c6] bg-white px-5 py-2.5 text-sm font-bold text-[#3f384f] hover:bg-[#f7f4ec] cursor-pointer"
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

export function VictoryModal({
  result,
  newlyUnlockedStickers,
  onNextStage,
  onReplayFresh,
  onBackToMap,
}: {
  result: StageCompletionPayload;
  newlyUnlockedStickers: string[];
  onNextStage: () => void;
  onReplayFresh: () => void;
  onBackToMap: () => void;
}) {
  const level = getLevelById(result.levelId);
  const hasNext = result.levelId < 20;
  const unlockedStickerObjs = STICKERS.filter((s) => newlyUnlockedStickers.includes(s.id));
  const [copiedCode, setCopiedCode] = useState(false);

  const shareCode = formatShareCode(result.levelId, result.seed);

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
          `Word Wonder ${shareCode} · ${result.speedLabel} (${formatDuration(result.elapsedSec)})`
        );
      }
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  return (
    <ModalFrame
      title={`Stage ${level.id} Complete!`}
      subtitle={`${level.icon} ${level.title}${result.isDailyChallenge ? ' · Daily Challenge' : ''}`}
      maxWidth="max-w-md"
    >
      {/* Stars + Animated Medal Stamp */}
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`h-9 w-9 ${
                idx <= result.stars
                  ? 'fill-[#f59e0b] text-[#d97706]'
                  : 'fill-transparent text-[#d4ccc0]'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>

        <div
          data-testid="victory-medal-stamp"
          className="animate-medal-stamp inline-flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-xs"
          style={{
            backgroundColor: medal.bg,
            borderColor: medal.border,
            color: medal.text,
          }}
        >
          <Award className="h-4 w-4" aria-hidden="true" />
          <span>{result.speedLabel} Medal</span>
        </div>
      </div>

      {/* Mastery Metrics */}
      <div className="mt-3.5 grid grid-cols-3 gap-2 text-center tabular-nums">
        <div className="rounded-2xl bg-[#f7f3ea] p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b645c]">Time</div>
          <div className="mt-0.5 font-mono-num text-base font-bold">
            {formatDuration(result.elapsedSec)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#f7f3ea] p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#6b645c]">
            Best Combo
          </div>
          <div className="mt-0.5 font-mono-num text-base font-bold">x{result.maxCombo}</div>
        </div>
        <div className="rounded-2xl bg-[#fef6e4] p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#92580a]">
            Coins Won
          </div>
          <div className="mt-0.5 font-mono-num text-base font-bold text-[#b45309]">
            +{result.totalCoins}
          </div>
        </div>
      </div>

      {/* Itemized Coin Breakdown */}
      <div className="mt-3.5 space-y-1 rounded-2xl border border-[#ebe4d6] bg-white p-3 text-xs font-semibold text-[#5a534b] tabular-nums">
        <div className="flex justify-between">
          <span>Stage Clear Reward</span>
          <span>+{result.baseCoins}</span>
        </div>
        <div className="flex justify-between">
          <span>Speed Tier ({result.speedLabel})</span>
          <span>+{result.speedCoins}</span>
        </div>
        {result.comboBonusCoins > 0 && (
          <div className="flex justify-between text-[#7c3aed]">
            <span>Speed Combo Streak (x{result.maxCombo})</span>
            <span>+{result.comboBonusCoins}</span>
          </div>
        )}
        {result.secretGoldenWord && (
          <div className="flex justify-between text-[#b45309]">
            <span>Secret Golden Word ({result.secretGoldenWord})</span>
            <span>+25</span>
          </div>
        )}
        {result.bonusWords.length > 0 && (
          <div className="flex justify-between">
            <span>Extra Bonus Words ({result.bonusWords.length})</span>
            <span>+{result.bonusWords.length * 5}</span>
          </div>
        )}
        {result.dailyBonusCoins > 0 && (
          <div className="flex justify-between text-[#0f766e]">
            <span>Daily Challenge Reward</span>
            <span>+{result.dailyBonusCoins}</span>
          </div>
        )}
        {result.firstClearCoins > 0 && (
          <div className="flex justify-between text-[#15803d]">
            <span>First-Time Discovery Bonus</span>
            <span>+{result.firstClearCoins}</span>
          </div>
        )}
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#27203d] px-5 py-3 text-sm font-bold text-[#fffdf7] hover:bg-[#382e57] cursor-pointer"
          >
            <span>Next Stage (Stage {result.levelId + 1})</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopyWinCode}
            className="inline-flex items-center justify-center gap-1 rounded-2xl bg-[#f3eee3] px-3 py-2.5 text-xs font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copiedCode ? 'Copied!' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={onReplayFresh}
            className="inline-flex items-center justify-center gap-1 rounded-2xl bg-[#f3eee3] px-3 py-2.5 text-xs font-bold text-[#27203d] hover:bg-[#e8e0d0] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center justify-center gap-1 rounded-2xl border border-[#ded6c6] bg-white px-3 py-2.5 text-xs font-bold text-[#3f384f] hover:bg-[#f7f4ec] cursor-pointer"
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Map</span>
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function CoinShopModal({
  save,
  onBuyOrEquip,
  onClose,
}: {
  save: SaveStateV2;
  onBuyOrEquip: (itemId: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'trail' | 'paper' | 'sticker'>('trail');
  const items = SHOP_ITEMS.filter((i) => i.kind === tab);

  return (
    <ModalFrame
      title="Wonder Coin Shop"
      subtitle="Spend coins earned across all 20 stages on glowing trails, stationery papers & stickers."
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="inline-flex gap-1 rounded-xl bg-[#efeae0] p-1">
          {[
            { id: 'trail' as const, label: 'Glowing Trails' },
            { id: 'paper' as const, label: 'Board Papers' },
            { id: 'sticker' as const, label: 'Stickers' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-white text-[#1e1a2e] shadow-xs' : 'text-[#625b52]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#fef6e4] px-3.5 py-1.5 text-sm font-bold text-[#9a5508] tabular-nums">
          <Coins className="h-4 w-4 text-[#d98a16]" aria-hidden="true" />
          <span>{save.coins} coins</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const owned = save.ownedItems.includes(item.id);
          const equipped =
            (item.kind === 'trail' && save.equippedTrail === item.styleId) ||
            (item.kind === 'paper' && save.equippedPaper === item.styleId) ||
            (item.kind === 'sticker' && save.pinnedStickerId === item.stickerId);
          const canAfford = save.coins >= item.price;
          const stickerObj = item.stickerId
            ? STICKERS.find((s) => s.id === item.stickerId)
            : null;

          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#e6dfd2] bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-2xl"
                  style={{
                    backgroundColor: item.previewColor,
                    borderColor: item.secondaryColor,
                  }}
                  aria-hidden="true"
                >
                  {stickerObj ? (
                    stickerObj.emoji
                  ) : item.kind === 'trail' ? (
                    <span
                      className="h-3 w-8 rounded-full"
                      style={{ backgroundColor: item.secondaryColor }}
                    />
                  ) : (
                    <span className="font-display text-base font-bold text-[#2b2538]">Aa</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-[#1e1a2e]">{item.name}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#655e55]">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#7c6a52] tabular-nums">
                  {owned ? 'Owned' : `${item.price} coins`}
                </span>
                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquip(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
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
                      <span>{item.kind === 'sticker' ? 'Pinned' : 'Equipped'}</span>
                    </>
                  ) : owned ? (
                    <span>{item.kind === 'sticker' ? 'Pin to Map' : 'Equip'}</span>
                  ) : (
                    <span>Unlock · {item.price}</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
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

        {toggleRow(
          'soundEnabled',
          'Sound Effects',
          'Escalating harmonic marimba notes when tracing letters and chords on word finds.'
        )}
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
            'Instantly open all 20 stages on the Stage Map for effortless PC testing.',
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
