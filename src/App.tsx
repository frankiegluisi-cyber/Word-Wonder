/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  CoinShopModal,
  PauseModal,
  SeedShareModal,
  SettingsModal,
  StickerBookModal,
  VictoryModal,
} from './components/Modals';
import { StageMap } from './components/StageMap';
import { TitleScreen } from './components/TitleScreen';
import { StageCompletionPayload, WordBoardScreen } from './components/WordBoardScreen';
import {
  playMilestoneChestOpen,
  playUiTap,
  setBackgroundMusic,
  stopBackgroundMusic,
  stopMusicPreview,
} from './game/audio';
import {
  DAILY_BONUS_COINS,
  formatShareCode,
  getHourlyChallenge,
  getHourlySlotKey,
} from './game/daily';
import { getDailyLeaderboard, getLevelLeaderboard } from './game/leaderboard';
import { LEVELS } from './game/levels';
import {
  claimMilestoneChest,
  createDefaultSaveState,
  isLevelUnlocked,
  loadSaveState,
  persistSaveState,
  purchaseShopItem,
  recordLevelCompletion,
  updatePlayerProfile,
  updateSettings,
} from './game/storage';
import {
  AppScreen,
  DailyChallengeInfo,
  GameSettings,
  LeaderboardTab,
  PlayerProfile,
  SaveStateV2,
} from './game/types';

function readInitialQueryParams(): {
  autostart: boolean;
  stageId: number | null;
  seed: number | null;
} {
  if (typeof window === 'undefined') return { autostart: false, stageId: null, seed: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawStage = params.get('stage');
  const parsedStage = rawStage ? Number.parseInt(rawStage, 10) : NaN;
  const stageId =
    Number.isFinite(parsedStage) && parsedStage >= 1 && parsedStage <= LEVELS.length
      ? parsedStage
      : null;
  const rawSeed = params.get('seed');
  const parsedSeed = rawSeed ? Number.parseInt(rawSeed, 10) : NaN;
  const seed = Number.isFinite(parsedSeed) && parsedSeed > 0 ? parsedSeed : null;
  return { autostart, stageId, seed };
}

export default function App() {
  const [save, setSave] = useState<SaveStateV2>(() => loadSaveState());
  const [screen, setScreen] = useState<AppScreen>(() => {
    const { autostart, stageId } = readInitialQueryParams();
    if (stageId !== null) return 'playing';
    return autostart ? 'map' : 'title';
  });
  const [activeLevelId, setActiveLevelId] = useState<number>(() => {
    const { stageId } = readInitialQueryParams();
    return stageId ?? 1;
  });
  const [overrideSeed, setOverrideSeed] = useState<number | null>(
    () => readInitialQueryParams().seed
  );
  const [isDailyRun, setIsDailyRun] = useState(false);
  const [activeDailySlotKey, setActiveDailySlotKey] = useState<string | null>(null);
  const [dailyTodayKey, setDailyTodayKey] = useState<string>(() => getHourlySlotKey());
  const [isPaused, setIsPaused] = useState(false);
  const [victoryData, setVictoryData] = useState<{
    result: StageCompletionPayload;
    newlyUnlockedStickers: string[];
  } | null>(null);
  const [reshuffleNonce, setReshuffleNonce] = useState(0);

  // Utility modals
  const [openModal, setOpenModal] = useState<
    'none' | 'shop' | 'stickers' | 'settings' | 'leaderboard'
  >('none');
  const [leaderboardContext, setLeaderboardContext] = useState<{
    tab: LeaderboardTab;
    levelId: number;
  }>({ tab: 'global', levelId: 1 });
  const [seedShareModal, setSeedShareModal] = useState<{
    levelId: number;
    seed: number;
  } | null>(null);

  const sfxActive = save.settings.soundEnabled && (save.settings.sfxEnabled ?? true);
  const musicActive = save.settings.soundEnabled && (save.settings.musicEnabled ?? true);
  const sfxPack = save.equippedSfxPack ?? 'storybook-chime';
  const equippedMusic = save.equippedMusic ?? 'cozy-acoustic';

  // Persist save state cleanly to versioned localStorage on every update
  useEffect(() => {
    persistSaveState(save);
  }, [save]);

  // Keep hourly slot key current if the clock crosses an hour boundary
  useEffect(() => {
    const syncSlot = () => {
      const next = getHourlySlotKey();
      setDailyTodayKey((prev) => (prev === next ? prev : next));
    };
    const id = window.setInterval(syncSlot, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Wire procedural background music track & toggle cleanly across screens
  useEffect(() => {
    setBackgroundMusic(equippedMusic, musicActive);
  }, [equippedMusic, musicActive]);

  useEffect(() => {
    return () => {
      stopBackgroundMusic();
    };
  }, []);

  // Mirror game state to document.body.dataset.state & reduced-motion class
  useEffect(() => {
    if (victoryData) {
      document.body.dataset.state = 'gameover';
    } else if (screen === 'playing' && isPaused) {
      document.body.dataset.state = 'paused';
    } else if (screen === 'playing') {
      document.body.dataset.state = 'playing';
    } else if (screen === 'map') {
      document.body.dataset.state = 'map';
    } else {
      document.body.dataset.state = 'title';
    }
  }, [screen, isPaused, victoryData]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', save.settings.reducedMotion);
  }, [save.settings.reducedMotion]);

  const handleOpenLeaderboard = useCallback(
    (tab: LeaderboardTab = 'global', levelId = activeLevelId) => {
      playUiTap(sfxActive, sfxPack);
      setLeaderboardContext({ tab, levelId });
      setOpenModal('leaderboard');
    },
    [activeLevelId, sfxActive, sfxPack]
  );

  const handleEnterMap = useCallback(() => {
    playUiTap(sfxActive, sfxPack);
    setVictoryData(null);
    setIsPaused(false);
    setSeedShareModal(null);
    setIsDailyRun(false);
    setActiveDailySlotKey(null);
    setOverrideSeed(null);
    setScreen('map');
  }, [sfxActive, sfxPack]);

  const handleSelectLevel = useCallback(
    (levelId: number) => {
      if (!isLevelUnlocked(save, levelId)) return;
      playUiTap(sfxActive, sfxPack);
      setActiveLevelId(levelId);
      setOverrideSeed(null);
      setIsDailyRun(false);
      setActiveDailySlotKey(null);
      setVictoryData(null);
      setIsPaused(false);
      setOpenModal('none');
      setSeedShareModal(null);
      setScreen('playing');
    },
    [save, sfxActive, sfxPack]
  );

  const handlePlayDailyChallenge = useCallback(
    (levelId: number, seed: number, slotKey?: string) => {
      playUiTap(sfxActive, sfxPack);
      setActiveLevelId(levelId);
      setOverrideSeed(seed);
      setIsDailyRun(true);
      setActiveDailySlotKey(slotKey ?? getHourlyChallenge().dateKey);
      setVictoryData(null);
      setIsPaused(false);
      setOpenModal('none');
      setSeedShareModal(null);
      setScreen('playing');
    },
    [sfxActive, sfxPack]
  );

  const handleApplySharedSeed = useCallback(
    (targetLevelId: number, targetSeed: number) => {
      playUiTap(sfxActive, sfxPack);
      setActiveLevelId(targetLevelId);
      setOverrideSeed(targetSeed);
      setIsDailyRun(false);
      setActiveDailySlotKey(null);
      setVictoryData(null);
      setIsPaused(false);
      setScreen('playing');
    },
    [sfxActive, sfxPack]
  );

  const handleQuickPlayNext = useCallback(() => {
    const targetId = Math.min(LEVELS.length, Math.max(1, save.unlockedUpTo));
    handleSelectLevel(targetId);
  }, [handleSelectLevel, save.unlockedUpTo]);

  const handleSpendCoins = useCallback((amount: number): boolean => {
    let spent = false;
    setSave((prev) => {
      if (prev.coins < amount) return prev;
      spent = true;
      return { ...prev, coins: prev.coins - amount };
    });
    return spent;
  }, []);

  const handleAwardLiveCoins = useCallback((amount: number) => {
    setSave((prev) => ({
      ...prev,
      coins: prev.coins + amount,
    }));
  }, []);

  const handleCompleteStage = useCallback(
    (payload: StageCompletionPayload) => {
      const slotKey = payload.isDailyChallenge ? activeDailySlotKey ?? dailyTodayKey : null;
      const hourlyInfo: DailyChallengeInfo | null = slotKey
        ? {
            dateKey: slotKey,
            levelId: payload.levelId,
            seed: payload.seed,
            bonusCoins: DAILY_BONUS_COINS,
            shareCode: formatShareCode(payload.levelId, payload.seed),
          }
        : null;

      setSave((prev) => {
        const { nextState, newlyUnlockedStickers, isNewBestScore } = recordLevelCompletion(prev, {
          levelId: payload.levelId,
          elapsedSec: payload.elapsedSec,
          stars: payload.stars,
          speedTier: payload.speedTier,
          wordsCount: payload.wordsCount,
          bonusCount: payload.bonusWords.length + (payload.secretGoldenWord ? 1 : 0),
          // Live bonus words, golden word, and combo coins were already credited during play;
          // credit clear + speed + first-clear + hourly bonus now.
          coinsEarned:
            payload.baseCoins +
            payload.speedCoins +
            payload.firstClearCoins +
            payload.dailyBonusCoins,
          foundSecretGolden: Boolean(payload.secretGoldenWord),
          dailyDateKey: slotKey,
          score: payload.scoreBreakdown.totalScore,
          hintsUsed: payload.hintsUsed,
          maxCombo: payload.maxCombo,
          seed: payload.seed,
        });

        const rankInfo = hourlyInfo
          ? getDailyLeaderboard(nextState, hourlyInfo)
          : getLevelLeaderboard(nextState, payload.levelId);

        setVictoryData({
          result: {
            ...payload,
            isNewBestScore,
            stageRank: rankInfo.playerRank,
          },
          newlyUnlockedStickers,
        });
        return nextState;
      });
    },
    [activeDailySlotKey, dailyTodayKey]
  );

  const handleBuyOrEquip = useCallback(
    (itemId: string) => {
      stopMusicPreview();
      playUiTap(sfxActive, sfxPack);
      setSave((prev) => purchaseShopItem(prev, itemId).nextState);
    },
    [sfxActive, sfxPack]
  );

  const handlePinSticker = useCallback(
    (stickerId: string) => {
      playUiTap(sfxActive, sfxPack);
      setSave((prev) => ({ ...prev, pinnedStickerId: stickerId }));
    },
    [sfxActive, sfxPack]
  );

  const handleUpdatePlayerProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setSave((prev) => updatePlayerProfile(prev, patch));
  }, []);

  const handleClaimMilestoneChest = useCallback(
    (chestId: string): boolean => {
      const check = claimMilestoneChest(save, chestId);
      if (!check.ok) return false;
      playMilestoneChestOpen(sfxActive, sfxPack);
      setSave((prev) => {
        const res = claimMilestoneChest(prev, chestId);
        return res.ok ? res.nextState : prev;
      });
      return true;
    },
    [save, sfxActive, sfxPack]
  );

  const handleChangeSetting = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => updateSettings(prev, patch));
  }, []);

  const handleResetSave = useCallback(() => {
    stopMusicPreview();
    const fresh = createDefaultSaveState();
    setSave(fresh);
    setVictoryData(null);
    setIsPaused(false);
    setActiveDailySlotKey(null);
    setOpenModal('none');
  }, []);

  const effectiveDailySlot = activeDailySlotKey ?? dailyTodayKey;
  const isDailySlotDone =
    Boolean(save.hourlyCompletedSlots?.includes(effectiveDailySlot)) ||
    save.dailyCompletedDate === effectiveDailySlot ||
    Boolean(save.dailyRuns[effectiveDailySlot]);

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          save={save}
          onEnterMap={handleEnterMap}
          onQuickPlayNext={handleQuickPlayNext}
          onOpenLeaderboard={() => handleOpenLeaderboard('global')}
          onOpenShop={() => {
            playUiTap(sfxActive, sfxPack);
            setOpenModal('shop');
          }}
          isModalOpen={openModal !== 'none'}
        />
      )}

      {screen === 'map' && (
        <StageMap
          save={save}
          onSelectLevel={handleSelectLevel}
          onPlayDailyChallenge={handlePlayDailyChallenge}
          onOpenShop={() => {
            playUiTap(sfxActive, sfxPack);
            setOpenModal('shop');
          }}
          onOpenStickers={() => {
            playUiTap(sfxActive, sfxPack);
            setOpenModal('stickers');
          }}
          onOpenSettings={() => {
            playUiTap(sfxActive, sfxPack);
            setOpenModal('settings');
          }}
          onOpenLeaderboard={handleOpenLeaderboard}
          onClaimMilestoneChest={handleClaimMilestoneChest}
          onBackToTitle={() => {
            playUiTap(sfxActive, sfxPack);
            setScreen('title');
          }}
        />
      )}

      {screen === 'playing' && (
        <WordBoardScreen
          levelId={activeLevelId}
          overrideSeed={overrideSeed}
          isDailyChallenge={isDailyRun}
          dailyAlreadyCompleted={isDailySlotDone}
          save={save}
          isPaused={
            isPaused ||
            victoryData !== null ||
            seedShareModal !== null ||
            openModal !== 'none'
          }
          onPauseToggle={() => setIsPaused((p) => !p)}
          onToggleSound={() =>
            handleChangeSetting({ soundEnabled: !save.settings.soundEnabled })
          }
          onBackToMap={handleEnterMap}
          onSpendCoins={handleSpendCoins}
          onAwardLiveCoins={handleAwardLiveCoins}
          onCompleteStage={handleCompleteStage}
          onOpenSeedShare={(seed, levelId) => setSeedShareModal({ seed, levelId })}
          reshuffleNonce={reshuffleNonce}
        />
      )}

      {/* In-Game Pause Modal */}
      {screen === 'playing' && isPaused && !victoryData && (
        <PauseModal
          levelId={activeLevelId}
          settings={save.settings}
          onChangeSetting={handleChangeSetting}
          onResume={() => setIsPaused(false)}
          onFreshShuffle={() => {
            setIsPaused(false);
            setIsDailyRun(false);
            setActiveDailySlotKey(null);
            setOverrideSeed(null);
            setReshuffleNonce((n) => n + 1);
          }}
          onBackToMap={handleEnterMap}
        />
      )}

      {/* Seed & Share Code Modal */}
      {screen === 'playing' && seedShareModal && !victoryData && (
        <SeedShareModal
          levelId={seedShareModal.levelId}
          seed={seedShareModal.seed}
          onApplySeed={handleApplySharedSeed}
          onFreshShuffle={() => {
            setIsDailyRun(false);
            setActiveDailySlotKey(null);
            setOverrideSeed(null);
            setReshuffleNonce((n) => n + 1);
          }}
          onClose={() => setSeedShareModal(null)}
        />
      )}

      {/* Stage Clear Victory Modal */}
      {screen === 'playing' &&
        victoryData &&
        openModal !== 'leaderboard' &&
        openModal !== 'shop' && (
          <VictoryModal
            save={save}
            result={victoryData.result}
            newlyUnlockedStickers={victoryData.newlyUnlockedStickers}
            soundEnabled={sfxActive}
            sfxPack={sfxPack}
            reducedMotion={save.settings.reducedMotion}
            onNextStage={() =>
              handleSelectLevel(Math.min(LEVELS.length, victoryData.result.levelId + 1))
            }
            onReplayFresh={() => {
              setVictoryData(null);
              setIsDailyRun(false);
              setActiveDailySlotKey(null);
              setOverrideSeed(null);
              setReshuffleNonce((n) => n + 1);
            }}
            onBackToMap={handleEnterMap}
            onOpenLeaderboard={() =>
              handleOpenLeaderboard(
                victoryData.result.isDailyChallenge ? 'daily' : 'level',
                victoryData.result.levelId
              )
            }
            onOpenShop={() => {
              playUiTap(sfxActive, sfxPack);
              setOpenModal('shop');
            }}
          />
        )}

      {/* Stage Map Modals */}
      {openModal === 'shop' && (
        <CoinShopModal
          save={save}
          onBuyOrEquip={handleBuyOrEquip}
          onClose={() => {
            stopMusicPreview();
            setOpenModal('none');
          }}
        />
      )}

      {openModal === 'stickers' && (
        <StickerBookModal
          save={save}
          onPinSticker={handlePinSticker}
          onClose={() => setOpenModal('none')}
        />
      )}

      {openModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onChangeSetting={handleChangeSetting}
          onResetSave={handleResetSave}
          onClose={() => setOpenModal('none')}
        />
      )}

      {openModal === 'leaderboard' && (
        <LeaderboardModal
          save={save}
          initialTab={leaderboardContext.tab}
          initialLevelId={leaderboardContext.levelId}
          onUpdateProfile={handleUpdatePlayerProfile}
          onPlayLevel={handleSelectLevel}
          onPlayDaily={handlePlayDailyChallenge}
          onClose={() => setOpenModal('none')}
        />
      )}
    </>
  );
}
