import React, { useEffect, useRef } from 'react';
import {
  installGlobalImageGuard,
  preloadBootArt,
  startBackgroundArtPreload,
} from '@/services/art/ArtManager';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { fitCabinetViewport } from '@/services/viewport';
import { useGameStore } from '@/store/gameStore';
import { CopyTextModal, PosterSaveOverlay, Toast } from '@/ui/common/CommonOverlays';
import { BootLoader } from '@/ui/screens/BootLoader';
import { TitleScreen } from '@/ui/screens/TitleScreen';
import { BattleScreen } from '@/ui/screens/BattleScreen';
import { ResultScreen } from '@/ui/screens/ResultScreen';
import { UpgradeModal } from '@/ui/modals/UpgradeModal';
import { WorkshopModal } from '@/ui/modals/WorkshopModal';
import { DefeatModal } from '@/ui/modals/DefeatModal';
import { VictoryModal } from '@/ui/modals/VictoryModal';
import { PauseModal } from '@/ui/modals/PauseModal';
import { CodexModal } from '@/ui/modals/CodexModal';
import { GuideModal } from '@/ui/modals/GuideModal';
import { RankModal } from '@/ui/modals/RankModal';
import { ImportCodeModal } from '@/ui/modals/ImportCodeModal';
import { CustomStarterModal } from '@/ui/modals/CustomStarterModal';
import { SkinRevealModal } from '@/ui/modals/SkinRevealModal';
import { RewardThanksModal } from '@/ui/modals/RewardThanksModal';
import { GachaModal } from '@/ui/modals/GachaModal';
import { GachaRitualModal } from '@/ui/modals/GachaRitualModal';
import { GachaPosterModal } from '@/ui/modals/GachaPosterModal';

export const App: React.FC = () => {
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    installGlobalImageGuard();

    const onResize = () => fitCabinetViewport(shellRef.current);
    onResize();
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);

    const store = useGameStore.getState();
    store.syncFromSdk();

    const unsubHydrate = toySDK.onHydrated(() => {
      if (cancelled) return;
      useGameStore.getState().syncFromSdk();
    });

    // Boot sequence: hydrate cloud save + P0 boot art in parallel, never block > 3.2s
    let finished = false;
    const doneBoot = () => {
      if (cancelled || finished) return;
      finished = true;
      const curSkin = useGameStore.getState().skin;
      useGameStore.getState().finishBoot();
      audio.setBgmMode('title');
      startBackgroundArtPreload(curSkin);
    };

    const safetyTimer = setTimeout(doneBoot, 3200);

    (async () => {
      if (cancelled) return;
      const s = useGameStore.getState();
      s.setBootProgress(16, '正在同步云端算力档案…');
      toySDK.init().catch(() => {});

      await preloadBootArt(s.skin, (loaded, total) => {
        if (cancelled) return;
        const pct = total > 0 ? 18 + Math.round((loaded / total) * 78) : 96;
        useGameStore.getState().setBootProgress(pct, '正在预热深海算力资源…');
      });

      if (cancelled) return;
      clearTimeout(safetyTimer);
      doneBoot();
    })();

    return () => {
      cancelled = true;
      finished = true;
      clearTimeout(safetyTimer);
      unsubHydrate();
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="cabinet-shell" id="cabinetShell" ref={shellRef}>
      <BootLoader />

      {/* Core 3 Screens */}
      <TitleScreen />
      <BattleScreen />
      <ResultScreen />

      {/* Battle Modals */}
      <UpgradeModal />
      <WorkshopModal />
      <DefeatModal />
      <VictoryModal />
      <PauseModal />

      {/* Meta & Creator Modals */}
      <CodexModal />
      <GuideModal />
      <RankModal />
      <ImportCodeModal />
      <CustomStarterModal />
      <SkinRevealModal />
      <RewardThanksModal />

      {/* Cyber Alchemy Gacha Modals */}
      <GachaModal />
      <GachaRitualModal />
      <GachaPosterModal />

      {/* Shared Utility Overlays */}
      <PosterSaveOverlay />
      <CopyTextModal />
      <Toast />
    </div>
  );
};
