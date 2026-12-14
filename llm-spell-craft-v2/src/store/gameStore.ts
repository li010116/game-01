import { create } from 'zustand';
import { STARTER_LOADOUTS, RUNE_DEFS } from '@/data/runes';
import { normalizeSkinId } from '@/data/skins';
import { LEGACY_STARTER_KEY } from '@/data/promo';
import { compileWand, detectSynergies } from '@/domain/spells';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { audio } from '@/services/audio/AudioEngine';
import type {
  BattleEvaluation,
  BattleRunResult,
  CompiledWand,
  DifficultyId,
  GachaPullOutcome,
  HudSnapshot,
  MyRankInfo,
  RuneId,
  RuneInstance,
  RunGachaReward,
  SkinId,
  SynergyDef,
  UpgradeChoice,
  WandSlot,
} from '@/types';
import type { LevelUpEvent, UltimateTheme } from '@/engine';

export type ScreenId = 'title' | 'battle' | 'result';

export interface RewardThanksPayload {
  title: string;
  desc: string;
  kicker?: string;
  amountText?: string;
  tokenText?: string;
  goGacha?: boolean;
}

export interface PosterSavePayload {
  src: string;
  tip?: string;
}

export interface CopyTextPayload {
  title: string;
  text: string;
  bdCode?: string;
}

export interface WaveBannerState {
  visible: boolean;
  sub: string;
  title: string;
}

export interface UltimateCutinState {
  visible: boolean;
  exiting: boolean;
  theme: UltimateTheme | null;
}

function normalizeStarterId(id: string): string {
  return id === 'custom_diy' ? 'custom' : id;
}

function loadInitialCustomStarter(): [RuneId, RuneId, RuneId] {
  try {
    const raw = JSON.parse(localStorage.getItem(LEGACY_STARTER_KEY) || 'null');
    if (
      Array.isArray(raw) &&
      raw.length === 3 &&
      raw.every((id) => typeof id === 'string' && id in RUNE_DEFS) &&
      raw.some((id) => RUNE_DEFS[id as RuneId]?.kind === 'core')
    ) {
      return raw as [RuneId, RuneId, RuneId];
    }
  } catch {
    // ignore
  }
  const saved = toySDK.getCustomStarter();
  if (saved.length === 3 && saved.every((id) => id in RUNE_DEFS)) {
    return saved as [RuneId, RuneId, RuneId];
  }
  return ['batch_multi', 'rag_homing', 'whale_tide'];
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export interface GameStoreState {
  // Boot loader
  bootVisible: boolean;
  bootFading: boolean;
  bootPct: number;
  bootStatus: string;

  // Navigation & Sync counter
  screen: ScreenId;
  saveRev: number;

  // Preferences & Loadout
  skin: SkinId;
  equippedSkin: SkinId;
  starterId: string;
  customStarterRunes: [RuneId, RuneId, RuneId];
  difficulty: DifficultyId;
  muted: boolean;

  // Battle runtime UI state
  maxSlots: number;
  wandSlots: WandSlot[];
  backpack: RuneInstance[];
  compiledWand: CompiledWand;
  activeSynergies: SynergyDef[];
  hud: HudSnapshot | null;
  clarityMode: boolean;
  autoConvertUpgrades: boolean;
  pulsingSlotUid: string | null;
  waveBanner: WaveBannerState;
  ultimateCutin: UltimateCutinState;
  returnToUpgradeAfterWorkshop: boolean;
  upgradeEvent: LevelUpEvent | null;
  upgradeChoices: UpgradeChoice[];
  upgradeRerollsLeft: number;

  // Result state
  lastRunResult: BattleRunResult | null;
  lastRunEval: BattleEvaluation | null;
  lastRunRankInfo: MyRankInfo | null;
  lastRunGachaReward: RunGachaReward | null;
  lastPosterUrl: string;
  posterLoading: boolean;

  // Modals
  upgradeOpen: boolean;
  workshopOpen: boolean;
  defeatOpen: boolean;
  victoryOpen: boolean;
  pauseOpen: boolean;
  codexOpen: boolean;
  guideOpen: boolean;
  rankOpen: boolean;
  importOpen: boolean;
  customStarterOpen: boolean;
  customStarterInitialSlot: number;
  skinRevealOpen: boolean;
  skinRevealTarget: SkinId;
  rewardThanks: RewardThanksPayload | null;
  gachaOpen: boolean;
  gachaTab: 'pull' | 'vault' | 'shop';
  gachaBannerId: string;
  gachaRitualOpen: boolean;
  lastGachaOutcome: Extract<GachaPullOutcome, { ok: true }> | null;
  selectedRevealIdx: number;
  gachaPosterOpen: boolean;
  lastGachaPosterUrl: string;
  posterSave: PosterSavePayload | null;
  copyText: CopyTextPayload | null;

  // Toast
  toastMsg: string;
  toastVisible: boolean;

  // Actions
  setBootProgress: (pct: number, status?: string) => void;
  finishBoot: () => void;
  bumpSaveRev: () => void;
  syncFromSdk: () => void;
  setScreen: (screen: ScreenId) => void;
  selectSkin: (skinId: SkinId) => void;
  setStarterId: (id: string) => void;
  setCustomStarterRunes: (runes: [RuneId, RuneId, RuneId]) => void;
  setDifficulty: (diff: DifficultyId) => void;
  toggleMute: () => void;
  showToast: (msg: string, ms?: number) => void;
  setHud: (hud: HudSnapshot | null) => void;
  setWandState: (slots: WandSlot[], backpack: RuneInstance[], maxSlots?: number) => void;
  setCompiledState: (compiled: CompiledWand, synergies: SynergyDef[]) => void;
  setClarityMode: (flag: boolean) => void;
  setAutoConvertUpgrades: (flag: boolean) => void;
  setPulsingSlotUid: (uid: string | null) => void;
  setWaveBanner: (banner: WaveBannerState) => void;
  setUltimateCutin: (cutin: UltimateCutinState) => void;

  // Modal controls
  openModal: (name: 'codex' | 'guide' | 'rank' | 'import' | 'pause' | 'defeat' | 'victory') => void;
  closeModal: (name: 'codex' | 'guide' | 'rank' | 'import' | 'pause' | 'defeat' | 'victory' | 'upgrade' | 'workshop' | 'customStarter' | 'skinReveal' | 'gacha' | 'gachaRitual' | 'gachaPoster') => void;
  openCustomStarter: (slotIdx?: number) => void;
  openSkinReveal: (skinId?: SkinId) => void;
  setSkinRevealTarget: (skinId: SkinId) => void;
  openRewardThanks: (payload: RewardThanksPayload) => void;
  closeRewardThanks: () => void;
  openGacha: (tab?: 'pull' | 'vault' | 'shop', bannerId?: string) => void;
  setGachaTab: (tab: 'pull' | 'vault' | 'shop') => void;
  setGachaBannerId: (bannerId: string) => void;
  openGachaRitual: (outcome: Extract<GachaPullOutcome, { ok: true }>) => void;
  setSelectedRevealIdx: (idx: number) => void;
  openGachaPoster: (url?: string) => void;
  setLastGachaPosterUrl: (url: string) => void;
  openPosterSave: (payload: PosterSavePayload) => void;
  closePosterSave: () => void;
  openCopyText: (payload: CopyTextPayload) => void;
  closeCopyText: () => void;
  closeAllBattleModals: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  bootVisible: true,
  bootFading: false,
  bootPct: 8,
  bootStatus: '正在预热深海算力资源…',

  screen: 'title',
  saveRev: 0,

  skin: normalizeSkinId(toySDK.getSkin()),
  equippedSkin: normalizeSkinId(toySDK.getSkin()),
  starterId: normalizeStarterId(toySDK.getStarterId(STARTER_LOADOUTS[0].id)),
  customStarterRunes: loadInitialCustomStarter(),
  difficulty: toySDK.getDifficulty(),
  muted: toySDK.getMuted(),

  maxSlots: 6,
  wandSlots: [],
  backpack: [],
  compiledWand: compileWand([]),
  activeSynergies: [],
  hud: null,
  clarityMode: false,
  autoConvertUpgrades: false,
  pulsingSlotUid: null,
  waveBanner: { visible: false, sub: '', title: '' },
  ultimateCutin: { visible: false, exiting: false, theme: null },
  returnToUpgradeAfterWorkshop: false,
  upgradeEvent: null,
  upgradeChoices: [],
  upgradeRerollsLeft: 0,

  lastRunResult: null,
  lastRunEval: null,
  lastRunRankInfo: null,
  lastRunGachaReward: null,
  lastPosterUrl: '',
  posterLoading: false,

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
  customStarterInitialSlot: 0,
  skinRevealOpen: false,
  skinRevealTarget: 'ascend',
  rewardThanks: null,
  gachaOpen: false,
  gachaTab: 'pull',
  gachaBannerId: 'closed_temple',
  gachaRitualOpen: false,
  lastGachaOutcome: null,
  selectedRevealIdx: 0,
  gachaPosterOpen: false,
  lastGachaPosterUrl: '',
  posterSave: null,
  copyText: null,

  toastMsg: '',
  toastVisible: false,

  setBootProgress: (pct, status) =>
    set((s) => ({
      bootPct: Math.max(s.bootPct, Math.min(100, Math.round(pct))),
      bootStatus: status ?? s.bootStatus,
    })),

  finishBoot: () => {
    set({ bootPct: 100, bootStatus: '深海算力已就绪', bootFading: true });
    setTimeout(() => set({ bootVisible: false }), 380);
  },

  bumpSaveRev: () => set((s) => ({ saveRev: s.saveRev + 1 })),

  syncFromSdk: () => {
    const skin = normalizeSkinId(toySDK.getSkin());
    const diff = toySDK.getDifficulty();
    const muted = toySDK.getMuted();
    const starterId = normalizeStarterId(toySDK.getStarterId(STARTER_LOADOUTS[0].id));
    const savedCustom = toySDK.getCustomStarter();
    const customStarterRunes =
      savedCustom.length === 3 && savedCustom.every((id) => id in RUNE_DEFS)
        ? (savedCustom as [RuneId, RuneId, RuneId])
        : get().customStarterRunes;
    audio.setMuted(muted);
    set((s) => ({
      skin,
      equippedSkin: toySDK.isSkinUnlocked(skin) ? skin : 'academy',
      difficulty: diff,
      muted,
      starterId,
      customStarterRunes,
      saveRev: s.saveRev + 1,
    }));
  },

  setScreen: (screen) => set({ screen }),

  selectSkin: (skinId) => {
    const norm = normalizeSkinId(skinId);
    const unlocked = toySDK.isSkinUnlocked(norm);
    if (unlocked) {
      toySDK.setSkin(norm);
      set((s) => ({ skin: norm, equippedSkin: norm, saveRev: s.saveRev + 1 }));
    } else {
      set({ skin: norm });
    }
  },

  setStarterId: (id) => {
    const norm = normalizeStarterId(id);
    toySDK.setStarterId(norm);
    set((s) => ({ starterId: norm, saveRev: s.saveRev + 1 }));
  },

  setCustomStarterRunes: (runes) => {
    const starterId = normalizeStarterId('custom');
    toySDK.setCustomStarter(runes);
    toySDK.setStarterId(starterId);
    try {
      localStorage.setItem(LEGACY_STARTER_KEY, JSON.stringify(runes));
    } catch {
      // ignore
    }
    set((s) => ({ customStarterRunes: runes, starterId, saveRev: s.saveRev + 1 }));
  },

  setDifficulty: (diff) => {
    toySDK.setDifficulty(diff);
    set((s) => ({ difficulty: diff, saveRev: s.saveRev + 1 }));
  },

  toggleMute: () => {
    const next = audio.toggleMute();
    toySDK.setMuted(next);
    set((s) => ({ muted: next, saveRev: s.saveRev + 1 }));
  },

  showToast: (msg, ms = 2200) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMsg: msg, toastVisible: true });
    toastTimer = setTimeout(() => {
      set({ toastVisible: false });
      toastTimer = null;
    }, ms);
  },

  setHud: (hud) => set({ hud }),

  setWandState: (slots, backpack, maxSlots) =>
    set((s) => ({
      wandSlots: slots,
      backpack,
      maxSlots: maxSlots ?? s.maxSlots,
      compiledWand: compileWand(slots),
      activeSynergies: detectSynergies(slots),
    })),

  setCompiledState: (compiledWand, activeSynergies) => set({ compiledWand, activeSynergies }),
  setClarityMode: (clarityMode) => set({ clarityMode }),
  setAutoConvertUpgrades: (autoConvertUpgrades) => set({ autoConvertUpgrades }),
  setPulsingSlotUid: (pulsingSlotUid) => set({ pulsingSlotUid }),
  setWaveBanner: (waveBanner) => set({ waveBanner }),
  setUltimateCutin: (ultimateCutin) => set({ ultimateCutin }),

  openModal: (name) => {
    const map: Record<string, Partial<GameStoreState>> = {
      codex: { codexOpen: true },
      guide: { guideOpen: true },
      rank: { rankOpen: true },
      import: { importOpen: true },
      pause: { pauseOpen: true },
      defeat: { defeatOpen: true },
      victory: { victoryOpen: true },
    };
    set(map[name] ?? {});
  },

  closeModal: (name) => {
    const map: Record<string, Partial<GameStoreState>> = {
      codex: { codexOpen: false },
      guide: { guideOpen: false },
      rank: { rankOpen: false },
      import: { importOpen: false },
      pause: { pauseOpen: false },
      defeat: { defeatOpen: false },
      victory: { victoryOpen: false },
      upgrade: { upgradeOpen: false },
      workshop: { workshopOpen: false },
      customStarter: { customStarterOpen: false },
      skinReveal: { skinRevealOpen: false },
      gacha: { gachaOpen: false },
      gachaRitual: { gachaRitualOpen: false },
      gachaPoster: { gachaPosterOpen: false },
    };
    set(map[name] ?? {});
  },

  openCustomStarter: (slotIdx = 0) => set({ customStarterOpen: true, customStarterInitialSlot: slotIdx }),
  openSkinReveal: (skinId = 'ascend') => set({ skinRevealOpen: true, skinRevealTarget: normalizeSkinId(skinId) }),
  setSkinRevealTarget: (skinId) => set({ skinRevealTarget: normalizeSkinId(skinId) }),
  openRewardThanks: (payload) => set({ rewardThanks: payload }),
  closeRewardThanks: () => set({ rewardThanks: null }),
  openGacha: (tab = 'pull', bannerId) =>
    set((s) => ({
      gachaOpen: true,
      gachaTab: tab,
      gachaBannerId: bannerId ?? s.gachaBannerId,
    })),
  setGachaTab: (gachaTab) => set({ gachaTab }),
  setGachaBannerId: (gachaBannerId) => set({ gachaBannerId }),
  openGachaRitual: (outcome) => set({ gachaRitualOpen: true, lastGachaOutcome: outcome, selectedRevealIdx: 0 }),
  setSelectedRevealIdx: (selectedRevealIdx) => set({ selectedRevealIdx }),
  openGachaPoster: (url) => set((s) => ({ gachaPosterOpen: true, lastGachaPosterUrl: url ?? s.lastGachaPosterUrl })),
  setLastGachaPosterUrl: (lastGachaPosterUrl) => set({ lastGachaPosterUrl }),
  openPosterSave: (posterSave) => set({ posterSave }),
  closePosterSave: () => set({ posterSave: null }),
  openCopyText: (copyText) => set({ copyText }),
  closeCopyText: () => set({ copyText: null }),

  closeAllBattleModals: () =>
    set({
      upgradeOpen: false,
      workshopOpen: false,
      defeatOpen: false,
      victoryOpen: false,
      pauseOpen: false,
      returnToUpgradeAfterWorkshop: false,
    }),
}));
