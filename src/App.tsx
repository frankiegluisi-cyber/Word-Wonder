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
import { playMilestoneChestOpen, playUiTap } from './game/audio';
import { getDailyChallenge } from './game/daily';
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

  // Persist save state cleanly to versioned localStorage on every update
  useEffect(() => {
    persistSaveState(save);
  }, [save]);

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
      playUiTap(save.settings.soundEnabled);
      setLeaderboardContext({ tab, levelId });
      setOpenModal('leaderboard');
    },
    [activeLevelId, save.settings.soundEnabled]
  );

  const handleEnterMap = useCallback(() => {
    playUiTap(save.settings.soundEnabled);
    setVictoryData(null);
    setIsPaused(false);
    setSeedShareModal(null);
    setIsDailyRun(false);
    setOverrideSeed(null);
    setScreen('map');
  }, [save.settings.soundEnabled]);

  const handleSelectLevel = useCallback(
    (levelId: number) => {
      if (!isLevelUnlocked(save, levelId)) return;
      playUiTap(save.settings.soundEnabled);
      setActiveLevelId(levelId);
      setOverrideSeed(null);
      setIsDailyRun(false);
      setVictoryData(null);
      setIsPaused(false);
      setOpenModal('none');
      setSeedShareModal(null);
      setScreen('playing');
    },
    [save]
  );

  const handlePlayDailyChallenge = useCallback(
    (levelId: number, seed: number) => {
      playUiTap(save.settings.soundEnabled);
      setActiveLevelId(levelId);
      setOverrideSeed(seed);
      setIsDailyRun(true);
      setVictoryData(null);
      setIsPaused(false);
      setOpenModal('none');
      setSeedShareModal(null);
      setScreen('playing');
    },
    [save.settings.soundEnabled]
  );

  const handleApplySharedSeed = useCallback(
    (targetLevelId: number, targetSeed: number) => {
      playUiTap(save.settings.soundEnabled);
      setActiveLevelId(targetLevelId);
      setOverrideSeed(targetSeed);
      setIsDailyRun(false);
      setVictoryData(null);
      setIsPaused(false);
      setScreen('playing');
    },
    [save.settings.soundEnabled]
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

  const handleCompleteStage = useCallback((payload: StageCompletionPayload) => {
    const dailyInfo = payload.isDailyChallenge ? getDailyChallenge() : null;
    setSave((prev) => {
      const { nextState, newlyUnlockedStickers, isNewBestScore } = recordLevelCompletion(prev, {
        levelId: payload.levelId,
        elapsedSec: payload.elapsedSec,
        stars: payload.stars,
        speedTier: payload.speedTier,
        wordsCount: payload.wordsCount,
        bonusCount: payload.bonusWords.length + (payload.secretGoldenWord ? 1 : 0),
        // Live bonus words, golden word, and combo coins were already credited during play;
        // credit clear + speed + first-clear + daily bonus now.
        coinsEarned:
          payload.baseCoins +
          payload.speedCoins +
          payload.firstClearCoins +
          payload.dailyBonusCoins,
        foundSecretGolden: Boolean(payload.secretGoldenWord),
        dailyDateKey: dailyInfo ? dailyInfo.dateKey : null,
        score: payload.scoreBreakdown.totalScore,
        hintsUsed: payload.hintsUsed,
        maxCombo: payload.maxCombo,
        seed: payload.seed,
      });

      const rankInfo = dailyInfo
        ? getDailyLeaderboard(nextState, dailyInfo)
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
  }, []);

  const handleBuyOrEquip = useCallback(
    (itemId: string) => {
      playUiTap(save.settings.soundEnabled);
      setSave((prev) => purchaseShopItem(prev, itemId).nextState);
    },
    [save.settings.soundEnabled]
  );

  const handlePinSticker = useCallback(
    (stickerId: string) => {
      playUiTap(save.settings.soundEnabled);
      setSave((prev) => ({ ...prev, pinnedStickerId: stickerId }));
    },
    [save.settings.soundEnabled]
  );

  const handleUpdatePlayerProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setSave((prev) => updatePlayerProfile(prev, patch));
  }, []);

  const handleClaimMilestoneChest = useCallback(
    (chestId: string): boolean => {
      const check = claimMilestoneChest(save, chestId);
      if (!check.ok) return false;
      playMilestoneChestOpen(save.settings.soundEnabled);
      setSave((prev) => {
        const res = claimMilestoneChest(prev, chestId);
        return res.ok ? res.nextState : prev;
      });
      return true;
    },
    [save]
  );

  const handleChangeSetting = useCallback((patch: Partial<GameSettings>) => {
    setSave((prev) => updateSettings(prev, patch));
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = createDefaultSaveState();
    setSave(fresh);
    setVictoryData(null);
    setIsPaused(false);
    setOpenModal('none');
  }, []);

  const dailyTodayKey = getDailyChallenge().dateKey;

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          save={save}
          onEnterMap={handleEnterMap}
          onQuickPlayNext={handleQuickPlayNext}
          onOpenLeaderboard={() => handleOpenLeaderboard('global')}
          onOpenShop={() => {
            playUiTap(save.settings.soundEnabled);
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
            playUiTap(save.settings.soundEnabled);
            setOpenModal('shop');
          }}
          onOpenStickers={() => {
            playUiTap(save.settings.soundEnabled);
            setOpenModal('stickers');
          }}
          onOpenSettings={() => {
            playUiTap(save.settings.soundEnabled);
            setOpenModal('settings');
          }}
          onOpenLeaderboard={handleOpenLeaderboard}
          onClaimMilestoneChest={handleClaimMilestoneChest}
          onBackToTitle={() => {
            playUiTap(save.settings.soundEnabled);
            setScreen('title');
          }}
        />
      )}

      {screen === 'playing' && (
        <WordBoardScreen
          levelId={activeLevelId}
          overrideSeed={overrideSeed}
          isDailyChallenge={isDailyRun}
          dailyAlreadyCompleted={save.dailyCompletedDate === dailyTodayKey}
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
            soundEnabled={save.settings.soundEnabled}
            reducedMotion={save.settings.reducedMotion}
            onNextStage={() =>
              handleSelectLevel(Math.min(LEVELS.length, victoryData.result.levelId + 1))
            }
            onReplayFresh={() => {
              setVictoryData(null);
              setIsDailyRun(false);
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
              playUiTap(save.settings.soundEnabled);
              setOpenModal('shop');
            }}
          />
        )}

      {/* Stage Map Modals */}
      {openModal === 'shop' && (
        <CoinShopModal
          save={save}
          onBuyOrEquip={handleBuyOrEquip}
          onClose={() => setOpenModal('none')}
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
