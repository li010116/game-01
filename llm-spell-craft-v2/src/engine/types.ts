import type {
  BattleRunResult,
  BossSpec,
  CombatLoadout,
  CompiledCastNode,
  CompiledWand,
  DifficultyId,
  DifficultyProfile,
  EvolutionFormDef,
  HudSnapshot,
  MobId,
  SkinId,
  SynergyDef,
  WaveConfig,
} from '@/types';

export interface UltimateTheme {
  id: 'thunder' | 'melt' | 'prism' | 'skin';
  skin: SkinId;
  badge: string;
  title: string;
  shortName: string;
  desc: string;
  color: string;
  color2: string;
  tier: number;
  tierRoman: string;
  tierCode: string;
  formColor: string;
  formColor2: string;
  vfxScale: number;
  beats: number;
}

export interface LevelUpEvent {
  reason: string;
  bonusSlot: boolean;
  evolution?: EvolutionFormDef | null;
  nextForm?: EvolutionFormDef | null;
  level?: number;
}

export interface BattleCallbacks {
  onAutoPause?: () => void;
  onWandCompiled?: (compiled: CompiledWand, synergies: SynergyDef[]) => void;
  onUltimateCutin?: (theme: UltimateTheme) => void;
  onWaveBanner?: (sub: string, title: string) => void;
  shouldAutoConvertUpgrade?: (ctx: {
    isChest?: boolean;
    isBossMajor?: boolean;
    evolution?: EvolutionFormDef | null;
  }) => boolean;
  onLevelUp?: (payload: LevelUpEvent) => void;
  onSlotPulse?: (uid: string) => void;
  onDefeatImpact?: () => void;
  onHudUpdate?: (hud: HudSnapshot) => void;
  onRunEnd?: (res: BattleRunResult) => void;
}

export interface PlayerState {
  x: number;
  y: number;
  radius: number;
  speed: number;
  tilt: number;
  iFrames: number;
  castFlash: number;
  castRecoil: number;
  magnetR: number;
  damageMult: number;
  critDmgMult: number;
  ultChargeMult: number;
}

export interface PointerState {
  active: boolean;
  id: number | null;
  isMouse: boolean;
  dragged: boolean;
  lastX: number;
  lastY: number;
}

export interface TapTrackState {
  downTime: number;
  downX: number;
  downY: number;
  maxMove: number;
  lastTapTime: number;
  lastTapX: number;
  lastTapY: number;
}

export interface BattleEntity {
  [key: string]: any;
}

export interface OverflowSupplyResult {
  dmgAdded: boolean;
  stacks: number;
  maxStacks: number;
  hp: number;
  ult: number;
  tokens: number;
}

/**
 * Shared interface passed to modular battle systems and renderers so each subsystem
 * stays focused (~200-500 lines) while keeping zero-allocation 60fps performance.
 */
export interface BattleEngineHost {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cb: BattleCallbacks;

  w: number;
  h: number;
  dpr: number;
  skin: SkinId;

  running: boolean;
  paused: boolean;
  clarityMode: boolean;
  endless: boolean;
  rafId: number;
  lastTs: number;

  keys: Set<string>;
  pointer: PointerState;
  _tapTrack: TapTrackState;
  _hudEl: HTMLElement | null;
  _hudBottomCached: number;
  _hudBottomAt: number;
  _canvasRect: DOMRect | null;
  _bgCache: HTMLCanvasElement | null;
  _bgCacheKey: string;
  _spriteCache: Map<string, HTMLCanvasElement | HTMLImageElement>;

  loadout: CombatLoadout | null;
  diffKey: DifficultyId;
  diff: DifficultyProfile;

  barrierMaxHp: number;
  barrierHp: number;
  barrierY: number;
  player: PlayerState | null;

  level: number;
  formTier: number;
  pendingEvoBurst: number;
  evoFlashTimer: number;
  funnelCastCount: number;
  wingPulseCount: number;
  grazeCounterBurst: number;
  afterimages: BattleEntity[];
  afterimageCooldown: number;
  exp: number;
  expNext: number;
  ultCharge: number;
  cotUltCooldown: number;
  score: number;
  kills: number;
  killPickupCounter: number;
  bossesSlain: number;
  grazeCount: number;
  peakDps: number;
  dpsSamples: Array<{ t: number; dmg: number }>;
  defeatedBossSprites: Set<string>;
  alreadySettledVictory: boolean;
  settledBaseWave: number;
  settledBossesSlain: number;
  settledGrazeCount: number;
  settledDefeatedBosses: Set<string>;

  gachaTicketsFound: number;
  bonusGachaTokens: number;
  assistTimer: number;
  assistShieldReady: boolean;
  assistShieldCd: number;
  assistGrazeCount: number;
  assistCastCount: number;
  assistBark: { text: string; color: string; timer: number; maxTimer: number } | null;
  assistOrbitAngle: number;
  assistPos: { x: number; y: number };
  assistTilt: number;
  assistProcFlash: number;

  shieldCount: number;
  shieldGenLv: number;
  shieldKillProgress: number;
  shieldGrazeProgress: number;
  shieldProcCd: number;
  shieldUnlockAnnounced: boolean;
  lastHealDropAt: number;
  lastShieldDropAt: number;
  overflowDmgStacks: number;

  wave: number;
  waveElapsed: number;
  totalTime: number;
  spawnTimer: number;
  cacheRaidSpawned: boolean;
  castCount: number;
  movingBoost: number;
  synergies: Set<string>;
  compiled: CompiledWand;

  feverTimer: number;
  feverCooldown: number;
  awakeningTimer: number;
  cutinTimer: number;
  resumeGraceTimer: number;
  bossSpawnedForWave: boolean;
  activeBoss: BattleEntity | null;

  enemies: BattleEntity[];
  projectiles: BattleEntity[];
  enemyBullets: BattleEntity[];
  gems: BattleEntity[];
  pickups: BattleEntity[];
  particles: BattleEntity[];
  effects: BattleEntity[];
  beams: BattleEntity[];
  telegraphs: BattleEntity[];
  floats: BattleEntity[];

  camX: number;
  camY: number;
  camVx: number;
  camVy: number;
  camZoom: number;
  camZoomTarget: number;
  rumble: number;
  shakeCooldown: number;
  hitstop: number;
  hitstopCooldown: number;
  timeScale: number;
  defeatSeq: BattleEntity | null;
  victorySeq: BattleEntity | null;
  lastHitSource: string;
  screenFlash: number;
  screenFlashColor: string;
  barrierFlash: number;
  ultDomain: BattleEntity | null;
  ultSequence: BattleEntity | null;
  combo: number;
  comboTimer: number;
  comboPop: number;
  hudTick: number;

  // Core helper methods exposed across subsystems
  resize(): void;
  _refreshLayoutCache(): void;
  _computeBarrierY(): number;
  _hudBottomY(): number;
  _bossVisualScale(): number;
  _bossSafeTargetY(): number;
  _getCastRange(): number;
  _clearActiveInputs(): void;
  _clampX(x: number): number;
  _clampY(y: number): number;
  _getMaxShields(): number;
  _getShieldKillReq(): number;
  _getShieldGrazeReq(): number;
  _grantShield(amount?: number, label?: string, color?: string): boolean;
  getForm(): EvolutionFormDef;
  _triggerEvolutionBurst(tier: number): void;
  _addUltCharge(baseAmount: number, ignoreAwakening?: boolean): void;
  _getUltimateTheme(): UltimateTheme;
  triggerUltimate(): boolean;
  _updateUltimateSequence(rawDt: number): void;
  _getWaveSpec(wNum: number): WaveConfig;
  _announceWave(wNum: number): void;
  _addShake(amount: number, isMajor?: boolean, dirX?: number | null, dirY?: number): void;
  _addHitstop(sec: number, isMajor?: boolean): void;
  _pushEffect(fx: BattleEntity): void;
  _stepCameraSpring(rawDt: number): void;
  _updateMob(e: BattleEntity, dt: number, speedScale: number): void;
  _fireCastNode(node: CompiledCastNode, sx: number, sy: number, baseAngle: number, depth: number): void;
  _fireLaserBeam(node: CompiledCastNode, sx: number, sy: number, ang: number, depth: number): void;
  _triggerPayload(payloadNode: CompiledCastNode, e: BattleEntity, fallbackAng: number, depth: number, isCritTrigger?: boolean): void;
  _onProjectileHit(p: BattleEntity, e: BattleEntity): void;
  _fireWhaleFallRing(node: CompiledCastNode): void;
  _fireFunnelBolts(form: EvolutionFormDef, node: CompiledCastNode, primaryTarget: BattleEntity | null): void;
  _fireWingPulse(form: EvolutionFormDef, node: CompiledCastNode, baseAng: number): void;
  _fireGrazeCounter(form: EvolutionFormDef): void;
  _triggerSingularityStrike(form: EvolutionFormDef, node: CompiledCastNode): void;
  _triggerSkyThunder(tx: number, ty: number, dmg: number): void;
  _activateFever(duration?: number, bannerTitle?: string): void;
  _spawnFormation(kind: MobId, pattern?: string): void;
  _spawnPickup(x: number, y: number, forceKind?: string | null): void;
  _collectPickup(pk: BattleEntity): void;
  _damageEnemy(e: BattleEntity, dmg: number, isCrit: boolean, color: string, kbX?: number, kbY?: number, customLabel?: string | null, ignoreShield?: boolean): void;
  _damageBarrier(amount: number, source?: string, baseIFrames?: number): void;
  _gainExp(val: number): void;
  _spawnEnemy(kind: MobId, skipHpRamp?: boolean, isElite?: boolean): BattleEntity;
  _spawnBoss(spec: WaveConfig | BossSpec): void;
  applyOverflowSupply(label?: string): OverflowSupplyResult;
  _updateBoss(b: BattleEntity, dt: number): void;
  _findNearestEnemy(x: number, y: number, excludeSet?: Set<BattleEntity> | null, maxDist?: number): BattleEntity | null;
  _pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number;
  _spawnBurst(x: number, y: number, color: string, count?: number, streaks?: boolean): void;
  _emitHud(): void;
  _triggerAssistBark(text: string, color?: string): void;
  _fireAssistHomingBolts(count: number, color: string, dmg: number): void;
  _updateAssist(dt: number): void;
  _finishRun(victory: boolean): void;
  _getBattleSprite(key: string, img: HTMLImageElement | undefined, maxDim: number): HTMLCanvasElement | HTMLImageElement | null;
  _ensureBgCache(W: number, H: number): HTMLCanvasElement | null;
}
