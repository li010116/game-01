import { RUNE_DEFS, STARTER_LOADOUTS } from '@/data/runes';
import { getSkinDef } from '@/data/skins';
import { evaluateBattleRun } from '@/domain/evaluation/battle-evaluator';
import { buildCombatLoadout } from '@/domain/gacha/engine';
import {
  autoOptimizeSlots,
  createRune,
  describeWandChain,
  encodeBuildCode,
  getUpgradePoolState,
  rollUpgradeChoices,
} from '@/domain/spells';
import { renderBDPosterDataURL } from '@/canvas/BattlePosterRenderer';
import { ConfettiController } from '@/canvas/ConfettiOverlay';
import { DeepWhaleBattleEngine, type LevelUpEvent, type UltimateTheme } from '@/engine';
import { loadArtImage, preloadSkinArt } from '@/services/art/ArtManager';
import { audio } from '@/services/audio/AudioEngine';
import { copyTextToClipboard } from '@/services/clipboard';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import type { BattleRunResult, MyRankInfo, RuneInstance, RunGachaReward, UpgradeChoice, WandSlot } from '@/types';
import { useGameStore } from './gameStore';

let engine: DeepWhaleBattleEngine | null = null;
let confetti: ConfettiController | null = null;
let pendingStartRaf: number | null = null;
let pendingRecordRunPromise: Promise<unknown> | null = null;
let pendingNeedsRankRefresh = false;
let waveBannerTimer: ReturnType<typeof setTimeout> | null = null;
let cutinTimer: ReturnType<typeof setTimeout> | null = null;
let cutinExitTimer: ReturnType<typeof setTimeout> | null = null;
let pulseTimer: ReturnType<typeof setTimeout> | null = null;
let bdPosterSeq = 0;

function clearCutinTimers(): void {
  if (cutinTimer) {
    clearTimeout(cutinTimer);
    cutinTimer = null;
  }
  if (cutinExitTimer) {
    clearTimeout(cutinExitTimer);
    cutinExitTimer = null;
  }
}

function clearRuntimeTimers(): void {
  if (pendingStartRaf !== null) {
    cancelAnimationFrame(pendingStartRaf);
    pendingStartRaf = null;
  }
  if (waveBannerTimer) {
    clearTimeout(waveBannerTimer);
    waveBannerTimer = null;
  }
  clearCutinTimers();
  if (pulseTimer) {
    clearTimeout(pulseTimer);
    pulseTimer = null;
  }
}

function cascadeAutoFuseOnWand(
  targetRune: RuneInstance,
  slots: WandSlot[],
  backpack: RuneInstance[]
): boolean {
  let fused = false;
  while (targetRune && targetRune.level < 3) {
    const wIdx = slots.findIndex(
      (r) => r && r !== targetRune && r.id === targetRune.id && r.level === targetRune.level
    );
    if (wIdx !== -1) {
      targetRune.level += 1;
      slots[wIdx] = null;
      fused = true;
      continue;
    }
    const bIdx = backpack.findIndex(
      (r) => r && r !== targetRune && r.id === targetRune.id && r.level === targetRune.level
    );
    if (bIdx !== -1) {
      targetRune.level += 1;
      backpack.splice(bIdx, 1);
      fused = true;
      continue;
    }
    break;
  }
  return fused;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return Promise.race([
    Promise.resolve(promise).catch(() => fallback),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function getConfetti(): ConfettiController {
  if (!confetti) {
    confetti = new ConfettiController();
  }
  return confetti;
}

export const battleController = {
  getEngine(): DeepWhaleBattleEngine | null {
    return engine;
  },

  fireConfetti(intensity: 'normal' | 'big' | 'mega' = 'normal'): void {
    getConfetti().burst(intensity);
  },

  mountCanvas(canvas: HTMLCanvasElement): () => void {
    if (engine) {
      engine.destroy();
      engine = null;
    }
    engine = new DeepWhaleBattleEngine(canvas, {
      onAutoPause: () => {
        const s = useGameStore.getState();
        if (s.screen === 'battle' && !s.upgradeOpen && !s.workshopOpen && !s.defeatOpen && !s.victoryOpen && !s.pauseOpen) {
          engine?.setPaused(true);
          s.openModal('pause');
        }
      },
      onWandCompiled: (compiled, synergies) => {
        useGameStore.getState().setCompiledState(compiled, synergies);
      },
      onHudUpdate: (hud) => {
        useGameStore.getState().setHud(hud);
      },
      onWaveBanner: (sub, title) => {
        if (waveBannerTimer) clearTimeout(waveBannerTimer);
        useGameStore.getState().setWaveBanner({ visible: true, sub, title });
        waveBannerTimer = setTimeout(() => {
          useGameStore.getState().setWaveBanner({ visible: false, sub: '', title: '' });
          waveBannerTimer = null;
        }, 1850);
      },
      onUltimateCutin: (theme: UltimateTheme) => {
        if (cutinTimer) clearTimeout(cutinTimer);
        if (cutinExitTimer) clearTimeout(cutinExitTimer);
        useGameStore.getState().setUltimateCutin({ visible: true, exiting: false, theme });
        cutinExitTimer = setTimeout(() => {
          useGameStore.getState().setUltimateCutin({ visible: true, exiting: true, theme });
          cutinExitTimer = null;
        }, 760);
        cutinTimer = setTimeout(() => {
          useGameStore.getState().setUltimateCutin({ visible: false, exiting: false, theme: null });
          cutinTimer = null;
        }, 1050);
      },
      onSlotPulse: (uid) => {
        if (pulseTimer) clearTimeout(pulseTimer);
        useGameStore.getState().setPulsingSlotUid(uid);
        pulseTimer = setTimeout(() => {
          useGameStore.getState().setPulsingSlotUid(null);
          pulseTimer = null;
        }, 180);
      },
      shouldAutoConvertUpgrade: ({ isBossMajor }) => {
        const s = useGameStore.getState();
        if (isBossMajor && s.maxSlots < 10) return false;
        const pool = getUpgradePoolState({
          wave: engine?.wave ?? 1,
          maxSlots: s.maxSlots,
          currentSlots: s.wandSlots,
          backpack: s.backpack,
          shieldGenLv: engine?.shieldGenLv ?? 0,
        });
        if (pool.fullyExhausted) return true;
        if (s.autoConvertUpgrades && pool.wandAllMaxed) return true;
        return false;
      },
      onLevelUp: (payload: LevelUpEvent) => {
        this.handleLevelUp(payload);
      },
      onDefeatImpact: () => {
        clearCutinTimers();
        useGameStore.setState({
          upgradeOpen: false,
          workshopOpen: false,
          pauseOpen: false,
          codexOpen: false,
          guideOpen: false,
          returnToUpgradeAfterWorkshop: false,
          ultimateCutin: { visible: false, exiting: false, theme: null },
        });
      },
      onRunEnd: (res: BattleRunResult) => {
        this.handleRunEnd(res);
      },
    });

    return () => {
      clearRuntimeTimers();
      if (engine) {
        engine.destroy();
        engine = null;
      }
    };
  },

  startBattle(customStartRunes: RuneInstance[] | null = null): void {
    engine?.stop();
    clearRuntimeTimers();
    pendingRecordRunPromise = null;
    pendingNeedsRankRefresh = false;
    bdPosterSeq += 1;
    const s = useGameStore.getState();
    const activeSkin = toySDK.isSkinUnlocked(s.skin) ? s.skin : s.equippedSkin || 'academy';
    preloadSkinArt(activeSkin);

    const gachaState = toySDK.getGacha();
    const loadout = buildCombatLoadout(gachaState);
    if (loadout.assist) {
      void loadArtImage(loadout.assist.card.thumb || loadout.assist.card.art);
    }
    const maxSlots = Math.min(10, 6 + (loadout.bonusStartSlot || 0));

    let runes: RuneInstance[];
    if (customStartRunes && customStartRunes.length > 0) {
      runes = customStartRunes.slice(0, 3).map((r) => createRune(r.id, 1));
    } else if (s.starterId === 'custom' || s.starterId === 'custom_diy') {
      runes = s.customStarterRunes.map((id) => createRune(id, 1));
    } else {
      const preset = STARTER_LOADOUTS.find((p) => p.id === s.starterId) ?? STARTER_LOADOUTS[0];
      runes = preset.runes.map((id) => createRune(id, 1));
    }

    const wandSlots: WandSlot[] = new Array<WandSlot>(maxSlots).fill(null);
    runes.forEach((r, i) => {
      if (i < maxSlots) wandSlots[i] = r;
    });

    useGameStore.setState({
      screen: 'battle',
      maxSlots,
      wandSlots,
      backpack: [],
      hud: null,
      autoConvertUpgrades: false,
      pulsingSlotUid: null,
      waveBanner: { visible: false, sub: '', title: '' },
      ultimateCutin: { visible: false, exiting: false, theme: null },
      upgradeEvent: null,
      upgradeChoices: [],
      upgradeRerollsLeft: 0,
      upgradeOpen: false,
      workshopOpen: false,
      defeatOpen: false,
      victoryOpen: false,
      pauseOpen: false,
      codexOpen: false,
      guideOpen: false,
      rankOpen: false,
      importOpen: false,
      customStarterOpen: false,
      gachaOpen: false,
      gachaRitualOpen: false,
      gachaPosterOpen: false,
      skinRevealOpen: false,
      returnToUpgradeAfterWorkshop: false,
      lastRunResult: null,
      lastRunEval: null,
      lastRunRankInfo: null,
      lastRunGachaReward: null,
      lastPosterUrl: '',
      posterLoading: false,
    });

    pendingStartRaf = requestAnimationFrame(() => {
      pendingStartRaf = null;
      if (!engine || useGameStore.getState().screen !== 'battle') return;
      engine.setSkin(activeSkin);
      engine.startNewRun(wandSlots, s.difficulty, activeSkin, loadout);
    });
  },

  handleLevelUp(payload: LevelUpEvent): void {
    const s = useGameStore.getState();
    let nextSlots = [...s.wandSlots];
    let nextMax = s.maxSlots;
    if (payload.bonusSlot && nextMax < 10) {
      nextMax += 1;
      nextSlots.push(null);
    }

    const pool = getUpgradePoolState({
      wave: engine?.wave ?? 1,
      maxSlots: nextMax,
      currentSlots: nextSlots,
      backpack: s.backpack,
      shieldGenLv: engine?.shieldGenLv ?? 0,
    });

    if (pool.fullyExhausted && !payload.evolution && !payload.bonusSlot) {
      engine?.applyOverflowSupply('全满星自动补给');
      engine?.setPaused(false);
      return;
    }

    const choices = rollUpgradeChoices({
      wave: engine?.wave ?? 1,
      maxSlots: nextMax,
      currentSlots: nextSlots,
      backpack: s.backpack,
      shieldGenLv: engine?.shieldGenLv ?? 0,
    });

    const loadout = engine?.loadout;
    engine?.setPaused(true);

    useGameStore.setState({
      maxSlots: nextMax,
      wandSlots: nextSlots,
      upgradeEvent: payload,
      upgradeChoices: choices,
      upgradeRerollsLeft: loadout?.rerolls ?? 0,
      upgradeOpen: true,
    });
  },

  rerollUpgradeChoices(): void {
    const s = useGameStore.getState();
    if (s.upgradeRerollsLeft <= 0) return;
    const choices = rollUpgradeChoices({
      wave: engine?.wave ?? 1,
      maxSlots: s.maxSlots,
      currentSlots: s.wandSlots,
      backpack: s.backpack,
      shieldGenLv: engine?.shieldGenLv ?? 0,
    });
    audio.uiClick();
    useGameStore.setState({
      upgradeChoices: choices,
      upgradeRerollsLeft: s.upgradeRerollsLeft - 1,
    });
    s.showToast('Cursor Tab 自动补全：词条已重随！');
  },

  selectUpgradeChoice(choice: UpgradeChoice): void {
    const s = useGameStore.getState();
    let slots: WandSlot[] = s.wandSlots.map((r) => (r ? { ...r } : null));
    const backpack: RuneInstance[] = s.backpack.map((r) => ({ ...r }));
    let maxSlots = s.maxSlots;
    let didFuse = false;

    if (choice.type === 'relic') {
      if (choice.relic.id === 'slot' && maxSlots < 10) {
        maxSlots += 1;
        slots.push(null);
        s.showToast(`推理链已扩容至 ${maxSlots} 槽位！`);
      } else {
        engine?.applyRelic(choice.relic.id);
        s.showToast(`已装备圣遗物：${choice.relic.name}`);
      }
    } else {
      const def = RUNE_DEFS[choice.id];
      const wandMatch = slots.find(
        (r) => r && r.id === choice.id && r.level === choice.level && r.level < 3
      );
      if (wandMatch) {
        wandMatch.level += 1;
        cascadeAutoFuseOnWand(wandMatch, slots, backpack);
        didFuse = true;
        s.showToast(`自动升星：${def.name} ★Lv.${wandMatch.level}`);
      } else {
        const bagMatchIdx = backpack.findIndex(
          (r) => r && r.id === choice.id && r.level === choice.level && r.level < 3
        );
        if (bagMatchIdx !== -1) {
          const upgraded = backpack[bagMatchIdx];
          upgraded.level += 1;
          didFuse = true;
          const wandCascade =
            upgraded.level < 3
              ? slots.find((r) => r && r.id === upgraded.id && r.level === upgraded.level)
              : null;
          if (wandCascade) {
            backpack.splice(bagMatchIdx, 1);
            wandCascade.level += 1;
            cascadeAutoFuseOnWand(wandCascade, slots, backpack);
            s.showToast(`连环升星：${def.name} ★Lv.${wandCascade.level}`);
          } else {
            const emptyIdx = slots.findIndex((r) => !r);
            if (emptyIdx !== -1) {
              backpack.splice(bagMatchIdx, 1);
              slots[emptyIdx] = upgraded;
              cascadeAutoFuseOnWand(upgraded, slots, backpack);
              if (def.kind !== 'core') {
                slots = autoOptimizeSlots(slots);
              }
            }
            s.showToast(`自动升星：${def.name} ★Lv.${upgraded.level}`);
          }
        } else {
          const newRune = createRune(choice.id, choice.level);
          const emptyIdx = slots.findIndex((r) => !r);
          if (emptyIdx !== -1) {
            slots[emptyIdx] = newRune;
            if (def.kind !== 'core') {
              slots = autoOptimizeSlots(slots);
            }
            s.showToast(`已装入推理链：${def.name}`);
          } else {
            const lowerIdx = slots.findIndex(
              (r) => r && r.id === choice.id && r.level < newRune.level
            );
            if (lowerIdx !== -1) {
              const old = slots[lowerIdx]!;
              slots[lowerIdx] = newRune;
              backpack.push(old);
              s.showToast(`已替换为高星 ${def.name} ★Lv.${newRune.level}`);
            } else {
              backpack.push(newRune);
              s.showToast(`槽位已满，${def.name} 已静默存入背包（点右上工坊随时换装）`, 2400);
            }
          }
        }
      }
    }

    if (didFuse) {
      audio.levelUp();
    } else {
      audio.pickup();
    }
    useGameStore.setState({
      maxSlots,
      wandSlots: slots,
      backpack,
      upgradeOpen: false,
      upgradeEvent: null,
      returnToUpgradeAfterWorkshop: false,
    });
    engine?.updateWand(slots);
    engine?.setPaused(false);
  },

  applyOverflowAndCloseUpgrade(): void {
    engine?.applyOverflowSupply('全满星算力补给');
    useGameStore.setState({ upgradeOpen: false, upgradeEvent: null });
    engine?.setPaused(false);
  },

  triggerUltimate(): void {
    engine?.triggerUltimate();
  },

  togglePause(force?: boolean): void {
    const s = useGameStore.getState();
    if (!engine || !engine.running || engine.defeatSeq || engine.victorySeq) return;
    if (s.screen !== 'battle' || s.upgradeOpen || s.workshopOpen || s.defeatOpen || s.victoryOpen) return;
    const next = typeof force === 'boolean' ? force : !s.pauseOpen;
    engine.setPaused(next);
    useGameStore.setState({ pauseOpen: next });
  },

  toggleClarity(): void {
    if (!engine) return;
    const next = engine.toggleClarityMode();
    useGameStore.getState().setClarityMode(next);
    useGameStore.getState().showToast(next ? '已开启清屏省眼模式（弹幕柔光降噪）' : '已恢复全效华丽弹幕');
  },

  openWorkshop(fromUpgrade = false): void {
    const s = useGameStore.getState();
    if (s.screen !== 'battle') return;
    if (!fromUpgrade && (!engine || !engine.running || engine.defeatSeq || engine.victorySeq)) return;
    engine?.setPaused(true);
    useGameStore.setState({
      workshopOpen: true,
      pauseOpen: false,
      upgradeOpen: false,
      returnToUpgradeAfterWorkshop: fromUpgrade,
    });
  },

  closeWorkshop(): void {
    const s = useGameStore.getState();
    const goBackUpgrade = s.returnToUpgradeAfterWorkshop && Boolean(s.upgradeEvent);
    useGameStore.setState({
      workshopOpen: false,
      upgradeOpen: goBackUpgrade,
      returnToUpgradeAfterWorkshop: false,
    });
    if (!goBackUpgrade) {
      engine?.setPaused(false);
    }
  },

  applyWandChange(slots: WandSlot[], backpack: RuneInstance[]): void {
    useGameStore.getState().setWandState(slots, backpack);
    engine?.updateWand(slots);
  },

  optimizeWand(): void {
    const s = useGameStore.getState();
    const next = autoOptimizeSlots(s.wandSlots);
    this.applyWandChange(next, s.backpack);
    audio.uiClick();
    s.showToast('已按最优「增幅 → 核心 → 触发 → 负载」排阵！');
  },

  handleRunEnd(res: BattleRunResult): void {
    clearCutinTimers();
    const s = useGameStore.getState();
    const ev = evaluateBattleRun(res);

    const needsRankRefresh =
      ev.score > (toySDK.saveData.bestScore || 0) ||
      Math.max(ev.score, toySDK.saveData.bestScore || 0) > (toySDK.saveData.submittedBestScore || 0);
    pendingNeedsRankRefresh = needsRankRefresh;

    // Record run & grant gacha rewards
    const buildDesc = describeWandChain(s.wandSlots);
    const gachaReward: RunGachaReward = toySDK.grantRunGachaReward(res);
    pendingRecordRunPromise = toySDK
      .recordRun({
        score: res.score,
        wave: res.wave,
        build: buildDesc,
        defeatedBossSprites: res.incrementalOnly ? (res.newDefeatedBossSprites ?? []) : res.defeatedBossSprites,
        nemesisBossSprite: !res.victory ? res.boss?.sprite ?? null : null,
        synergyIds: res.synergyIds ?? [],
        incrementalOnly: Boolean(res.incrementalOnly),
      })
      .catch(() => null);
    s.bumpSaveRev();

    useGameStore.setState({
      lastRunResult: res,
      lastRunEval: ev,
      lastRunGachaReward: gachaReward,
      upgradeOpen: false,
      workshopOpen: false,
      pauseOpen: false,
      codexOpen: false,
      guideOpen: false,
      returnToUpgradeAfterWorkshop: false,
      ultimateCutin: { visible: false, exiting: false, theme: null },
    });

    if (res.canEndless) {
      useGameStore.setState({ victoryOpen: true });
      this.fireConfetti('mega');
      audio.ultimateFinisher();
    } else if (!res.victory) {
      useGameStore.setState({ defeatOpen: true });
    } else {
      void this.goToResultScreen();
      this.fireConfetti('big');
      audio.ultimateFinisher();
    }
  },

  enterEndlessMode(): void {
    if (pendingStartRaf !== null) {
      cancelAnimationFrame(pendingStartRaf);
      pendingStartRaf = null;
    }
    bdPosterSeq += 1;
    useGameStore.setState({
      screen: 'battle',
      victoryOpen: false,
      defeatOpen: false,
      pauseOpen: false,
      posterLoading: false,
    });
    pendingStartRaf = requestAnimationFrame(() => {
      pendingStartRaf = null;
      if (!engine || useGameStore.getState().screen !== 'battle') return;
      engine.resize();
      engine.enterEndlessMode();
    });
    useGameStore.getState().showToast('已踏入无尽深渊 · 挑战极限算力！');
  },

  async goToResultScreen(): Promise<void> {
    const s = useGameStore.getState();
    const ev = s.lastRunEval;
    if (!ev) return;

    useGameStore.setState({
      defeatOpen: false,
      victoryOpen: false,
      pauseOpen: false,
      screen: 'result',
      posterLoading: true,
    });

    const seq = ++bdPosterSeq;
    const recordPromise = pendingRecordRunPromise;
    const forceRankRefresh = pendingNeedsRankRefresh;
    pendingNeedsRankRefresh = false;

    try {
      if (recordPromise) {
        await withTimeout(recordPromise, 2200, null);
        if (pendingRecordRunPromise === recordPromise) {
          pendingRecordRunPromise = null;
        }
      }
      if (seq !== bdPosterSeq || useGameStore.getState().screen !== 'result') return;

      const rankRes = await withTimeout(
        toySDK.fetchMyRank({ force: forceRankRefresh }),
        1800,
        { isReal: false as const }
      );
      const rankInfo: MyRankInfo | null = rankRes && rankRes.isReal ? rankRes : null;
      if (seq !== bdPosterSeq || useGameStore.getState().screen !== 'result') return;
      useGameStore.setState({ lastRunRankInfo: rankInfo });

      if (!toySDK.getUserProfile().isReal) {
        await withTimeout(toySDK.fetchUserProfile(), 1800, null);
        if (seq !== bdPosterSeq || useGameStore.getState().screen !== 'result') return;
      }

      const profile = toySDK.getUserProfile();
      const cur = useGameStore.getState();
      const dataUrl = await withTimeout(
        renderBDPosterDataURL(ev, cur.wandSlots, profile, cur.maxSlots, rankInfo),
        8000,
        ''
      );
      if (seq !== bdPosterSeq || useGameStore.getState().screen !== 'result') return;
      if (dataUrl) {
        useGameStore.setState({ lastPosterUrl: dataUrl });
      } else {
        useGameStore.getState().showToast('战报海报生成超时，可点击改署名重试');
      }
    } catch {
      if (seq === bdPosterSeq && useGameStore.getState().screen === 'result') {
        useGameStore.getState().showToast('战报海报生成失败，请稍后重试');
      }
    } finally {
      if (seq === bdPosterSeq) {
        useGameStore.setState({ posterLoading: false });
      }
    }
  },

  async regenerateBattlePoster(): Promise<void> {
    const s = useGameStore.getState();
    const ev = s.lastRunEval;
    if (s.screen !== 'result' || !ev) return;

    const seq = ++bdPosterSeq;
    useGameStore.setState({ posterLoading: true });
    try {
      const profile = toySDK.getUserProfile();
      const dataUrl = await withTimeout(
        renderBDPosterDataURL(ev, s.wandSlots, profile, s.maxSlots, s.lastRunRankInfo),
        8000,
        ''
      );
      if (seq !== bdPosterSeq || useGameStore.getState().screen !== 'result') return;
      if (dataUrl) {
        useGameStore.setState({ lastPosterUrl: dataUrl });
      } else {
        throw new Error('Poster render timed out or failed');
      }
    } finally {
      if (seq === bdPosterSeq) {
        useGameStore.setState({ posterLoading: false });
      }
    }
  },

  returnToTitle(): void {
    bdPosterSeq += 1;
    clearRuntimeTimers();
    engine?.stop();
    audio.setBgmMode('title');
    useGameStore.setState({
      screen: 'title',
      hud: null,
      waveBanner: { visible: false, sub: '', title: '' },
      ultimateCutin: { visible: false, exiting: false, theme: null },
      pulsingSlotUid: null,
      upgradeEvent: null,
      upgradeChoices: [],
      upgradeRerollsLeft: 0,
      upgradeOpen: false,
      workshopOpen: false,
      defeatOpen: false,
      victoryOpen: false,
      pauseOpen: false,
      returnToUpgradeAfterWorkshop: false,
      posterLoading: false,
    });
  },

  async copyBattleShareText(): Promise<void> {
    const s = useGameStore.getState();
    const ev = s.lastRunEval;
    if (!ev) return;
    const code = encodeBuildCode(s.wandSlots);
    const sk = getSkinDef(ev.skin);
    const status = ev.victory ? `单通第 ${ev.wave} 关` : `止步第 ${ev.wave} 关`;
    const text = `【梁圣驭鲸：大肥鱼狂轰大模型】${sk.short} ${status}！评级 ${ev.grade}（${ev.title}）· 算力分 ${ev.score.toLocaleString()} · 击败全球 ${ev.beatPct}% 玩家！我的神装 BD 码：${code}（复制进游戏「导入 BD 码」抄作业）`;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      s.showToast(`已复制战绩与 BD 码 ${code}！`);
    } else {
      s.openCopyText({ title: '复制战绩与 BD 码', text, bdCode: code });
    }
  },
};
