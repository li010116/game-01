import { DIFF_PROFILES, EVOLUTION_FORMS, getEvolutionForm, getNextEvolutionForm } from '@/data/evolutions';
import { normalizeSkinId } from '@/data/skins';
import { WAVE_CONFIGS } from '@/data/waves';
import { compileWand, detectSynergies } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import type {
  BossSpec,
  CombatLoadout,
  CompiledCastNode,
  CompiledWand,
  DifficultyId,
  DifficultyProfile,
  EvolutionFormDef,
  MobId,
  RelicId,
  SkinId,
  WandSlot,
  WaveConfig,
} from '@/types';
import { MAX_FLOATS } from './constants';
import { bindEngineInputs, clearActiveInputs } from './InputController';
import { renderFrame } from './render/BattleRenderer';
import { ensureBgCache, getBattleSprite } from './render/SpriteAndBgCache';
import { fireAssistHomingBolts, triggerAssistBark, updateAssist } from './systems/AssistSystem';
import {
  collectPickup,
  damageBarrier,
  damageEnemy,
  gainExp,
  spawnBurst,
  spawnPickup,
} from './systems/DamageAndPickupSystem';
import {
  announceWave,
  findNearestEnemy,
  getWaveSpec,
  pointToSegDist,
  spawnBoss,
  spawnEnemy,
  spawnFormation,
  updateBoss,
  updateMob,
} from './systems/EnemyAndBossSystem';
import { getUltimateTheme, triggerUltimate, updateUltimateSequence } from './systems/UltimateSystem';
import { addHitstop, addShake, pushEffect, stepCameraSpring, updateFrame } from './systems/UpdateLoop';
import {
  activateFever,
  fireCastNode,
  fireFunnelBolts,
  fireGrazeCounter,
  fireLaserBeam,
  fireWhaleFallRing,
  fireWingPulse,
  onProjectileHit,
  triggerPayload,
  triggerSingularityStrike,
  triggerSkyThunder,
} from './systems/WeaponSystem';
import type {
  BattleCallbacks,
  BattleEngineHost,
  BattleEntity,
  OverflowSupplyResult,
  PlayerState,
  PointerState,
  TapTrackState,
  UltimateTheme,
} from './types';

export class DeepWhaleBattleEngine implements BattleEngineHost {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cb: BattleCallbacks;

  w = 420;
  h = 760;
  dpr = 1;
  skin: SkinId = 'academy';

  running = false;
  paused = false;
  clarityMode = false;
  endless = false;
  rafId = 0;
  lastTs = 0;

  keys = new Set<string>();
  pointer: PointerState = { active: false, id: null, isMouse: false, dragged: false, lastX: 0, lastY: 0 };
  _tapTrack: TapTrackState = { downTime: 0, downX: 0, downY: 0, maxMove: 0, lastTapTime: 0, lastTapX: 0, lastTapY: 0 };
  _hudEl: HTMLElement | null = null;
  _hudBottomCached = 112;
  _hudBottomAt = 0;
  _canvasRect: DOMRect | null = null;
  _bgCache: HTMLCanvasElement | null = null;
  _bgCacheKey = '';
  _spriteCache = new Map<string, HTMLCanvasElement | HTMLImageElement>();

  loadout: CombatLoadout | null = null;
  diffKey: DifficultyId = 'normal';
  diff: DifficultyProfile = DIFF_PROFILES.normal;

  barrierMaxHp = 100;
  barrierHp = 100;
  barrierY = 660;
  player: PlayerState | null = null;

  level = 1;
  formTier = 1;
  pendingEvoBurst = 0;
  evoFlashTimer = 0;
  funnelCastCount = 0;
  wingPulseCount = 0;
  grazeCounterBurst = 0;
  afterimages: BattleEntity[] = [];
  afterimageCooldown = 0;
  exp = 0;
  expNext = 130;
  ultCharge = 10;
  cotUltCooldown = 0;
  score = 0;
  kills = 0;
  killPickupCounter = 0;
  bossesSlain = 0;
  grazeCount = 0;
  peakDps = 0;
  dpsSamples: Array<{ t: number; dmg: number }> = [];
  defeatedBossSprites = new Set<string>();
  alreadySettledVictory = false;
  settledBaseWave = 0;
  settledBossesSlain = 0;
  settledGrazeCount = 0;
  settledDefeatedBosses = new Set<string>();

  gachaTicketsFound = 0;
  bonusGachaTokens = 0;
  assistTimer = 2.0;
  assistShieldReady = false;
  assistShieldCd = 0;
  assistGrazeCount = 0;
  assistCastCount = 0;
  assistBark: { text: string; color: string; timer: number; maxTimer: number } | null = null;
  assistOrbitAngle = 0;
  assistPos = { x: 164, y: 596 };
  assistTilt = 0;
  assistProcFlash = 0;

  shieldCount = 0;
  shieldGenLv = 0;
  shieldKillProgress = 0;
  shieldGrazeProgress = 0;
  shieldProcCd = 0;
  shieldUnlockAnnounced = false;
  lastHealDropAt = -99;
  lastShieldDropAt = -99;
  overflowDmgStacks = 0;

  wave = 1;
  waveElapsed = 0;
  totalTime = 0;
  spawnTimer = 0.25;
  cacheRaidSpawned = false;
  castCount = 0;
  movingBoost = 0;
  synergies = new Set<string>();
  compiled: CompiledWand = compileWand([]);

  feverTimer = 0;
  feverCooldown = 0;
  awakeningTimer = 0;
  cutinTimer = 0;
  resumeGraceTimer = 0;
  bossSpawnedForWave = false;
  activeBoss: BattleEntity | null = null;

  enemies: BattleEntity[] = [];
  projectiles: BattleEntity[] = [];
  enemyBullets: BattleEntity[] = [];
  gems: BattleEntity[] = [];
  pickups: BattleEntity[] = [];
  particles: BattleEntity[] = [];
  effects: BattleEntity[] = [];
  beams: BattleEntity[] = [];
  telegraphs: BattleEntity[] = [];
  floats: BattleEntity[] = [];

  camX = 0;
  camY = 0;
  camVx = 0;
  camVy = 0;
  camZoom = 1;
  camZoomTarget = 1;
  rumble = 0;
  shakeCooldown = 0;
  hitstop = 0;
  hitstopCooldown = 0;
  timeScale = 1;
  defeatSeq: BattleEntity | null = null;
  victorySeq: BattleEntity | null = null;
  lastHitSource = '敌方弹幕突破防线';
  screenFlash = 0;
  screenFlashColor = '#38BDF8';
  barrierFlash = 0;
  ultDomain: BattleEntity | null = null;
  ultSequence: BattleEntity | null = null;
  combo = 0;
  comboTimer = 0;
  comboPop = 0;
  hudTick = 0;

  private _unbindInputs: (() => void) | null = null;
  private _lastLoopErrAt = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: BattleCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D canvas context');
    this.ctx = ctx;
    this.cb = callbacks;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this._unbindInputs = bindEngineInputs(this);
    this.resize();
  }

  setSkin(skin: string): void {
    this.skin = normalizeSkinId(skin);
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    const shell = parent?.parentElement;
    const layoutW =
      parent && parent.clientWidth > 0
        ? parent.clientWidth
        : shell && shell.clientWidth > 0
          ? shell.clientWidth
          : window.innerWidth;
    const layoutH =
      parent && parent.clientHeight > 0
        ? parent.clientHeight
        : shell && shell.clientHeight > 0
          ? shell.clientHeight
          : window.innerHeight;

    this.w = Math.max(320, Math.round(layoutW));
    this.h = Math.max(540, Math.round(layoutH));

    const visualRect = parent && parent.clientWidth > 0 ? parent.getBoundingClientRect() : null;
    const cssScale = visualRect && visualRect.width > 0 ? visualRect.width / this.w : 1;
    this.dpr = Math.min(2, Math.max(1, (window.devicePixelRatio || 1) * cssScale));

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this._bgCacheKey = '';
    this._refreshLayoutCache();
    this.barrierY = this._computeBarrierY();
    if (this.player) {
      this.player.x = this._clampX(this.player.x);
      this.player.y = this._clampY(this.player.y);
    }
    if (this.activeBoss && !this.activeBoss.dead) {
      this.activeBoss.targetY = this._bossSafeTargetY();
    }
  }

  _refreshLayoutCache(): void {
    this._hudEl = this._hudEl || (this.canvas.parentElement?.querySelector('.battle-hud') as HTMLElement | null) || null;
    if (this._hudEl && this._hudEl.offsetHeight > 0) {
      this._hudBottomCached = this._hudEl.offsetTop + this._hudEl.offsetHeight;
    } else if (!this._hudBottomCached) {
      this._hudBottomCached = 112;
    }
    this._hudBottomAt = performance.now();
    const r = this.canvas.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) this._canvasRect = r;
  }

  _computeBarrierY(): number {
    const dockEl = this.canvas.parentElement?.querySelector('.battle-dock') as HTMLElement | null;
    const dockH = dockEl && dockEl.offsetHeight > 0 ? dockEl.offsetHeight : 98;
    const reserve = Math.max(92, Math.min(110, dockH + 6));
    return Math.max(Math.round(this.h * 0.68), this.h - reserve);
  }

  _hudBottomY(): number {
    const now = performance.now();
    if (!this._hudBottomCached || now - (this._hudBottomAt || 0) > 250) {
      this._hudEl = this._hudEl || (this.canvas.parentElement?.querySelector('.battle-hud') as HTMLElement | null) || null;
      if (this._hudEl && this._hudEl.offsetHeight > 0) {
        this._hudBottomCached = this._hudEl.offsetTop + this._hudEl.offsetHeight;
      } else if (!this._hudBottomCached) {
        this._hudBottomCached = 112;
      }
      this._hudBottomAt = now;
    }
    return this._hudBottomCached;
  }

  _bossVisualScale(): number {
    const arenaH = Math.max(320, (this.barrierY || this.h - 106) - this._hudBottomY());
    return Math.max(0.84, Math.min(1, arenaH / 540));
  }

  _bossSafeTargetY(): number {
    const hudB = this._hudBottomY();
    const bScale = this._bossVisualScale();
    const clearance = Math.round(54 * bScale) + 4;
    const minSafe = Math.max(150, hudB + clearance);
    const ideal = Math.min(Math.round(this.h * 0.255), Math.round(this.h * 0.32));
    return Math.max(minSafe, ideal);
  }

  _getCastRange(): number {
    const base = Math.max(540, Math.round(this.h * 0.8));
    return this.feverTimer > 0 ? Math.round(base * 1.15) : base;
  }

  _clearActiveInputs(): void {
    clearActiveInputs(this);
  }

  _clampX(x: number): number {
    return Math.max(26, Math.min(this.w - 26, x));
  }

  _clampY(y: number): number {
    const minTop = Math.max(Math.round(this.h * 0.34), this._hudBottomY() + 36);
    return Math.max(minTop, Math.min(this.barrierY - 26, y));
  }

  startNewRun(
    initialSlots: WandSlot[],
    difficulty: DifficultyId = 'normal',
    skin: string = this.skin,
    combatLoadout: CombatLoadout | null = null
  ): void {
    this.resize();
    this.skin = normalizeSkinId(skin);
    this.loadout = combatLoadout || null;
    const L = this.loadout;
    this.running = true;
    this.paused = false;
    this.endless = false;
    this._clearActiveInputs();
    this.diffKey = DIFF_PROFILES[difficulty] ? difficulty : 'normal';
    this.diff = DIFF_PROFILES[this.diffKey];

    this.barrierMaxHp = 100 + (L?.maxHpAdd || 0);
    this.barrierHp = this.barrierMaxHp;
    this.barrierY = this._computeBarrierY();

    this.player = {
      x: this.w / 2,
      y: this.barrierY - 56,
      radius: 13,
      speed: Math.round(292 * (1 + (L?.speedAdd || 0))),
      tilt: 0,
      iFrames: 0,
      castFlash: 0,
      castRecoil: 0,
      magnetR: Math.round(134 * (1 + (L?.magnetAdd || 0))),
      damageMult: 1 + (L?.dmgAdd || 0),
      critDmgMult: 1.85 + (L?.critDmgAdd || 0),
      ultChargeMult: 1.0 + (L?.ultChargeAdd || 0),
    };

    this.level = 1;
    this.formTier = 1;
    this.pendingEvoBurst = 0;
    this.evoFlashTimer = 0;
    this.funnelCastCount = 0;
    this.wingPulseCount = 0;
    this.grazeCounterBurst = 0;
    this.afterimages = [];
    this.afterimageCooldown = 0;
    this.exp = 0;
    this.expNext = 130;
    this.ultCharge = Math.min(95, 10 + (L?.startUltAdd || 0));
    this.cotUltCooldown = 0;
    this.score = 0;
    this.kills = 0;
    this.killPickupCounter = 0;
    this.bossesSlain = 0;
    this.grazeCount = 0;
    this.peakDps = 0;
    this.dpsSamples = [];
    this.defeatedBossSprites = new Set();
    this.alreadySettledVictory = false;
    this.settledBaseWave = 0;
    this.settledBossesSlain = 0;
    this.settledGrazeCount = 0;
    this.settledDefeatedBosses = new Set();

    this.gachaTicketsFound = 0;
    this.bonusGachaTokens = 0;
    this.assistTimer = 2.0;
    this.assistShieldReady = L?.assist?.id === 'assist_claude';
    this.assistShieldCd = 0;
    this.assistGrazeCount = 0;
    this.assistCastCount = 0;
    this.assistBark = null;
    this.assistOrbitAngle = 0;
    this.assistPos = { x: this.player.x - 46, y: this.player.y - 8 };
    this.assistTilt = 0;
    this.assistProcFlash = 0;

    this.shieldCount = 0;
    this.shieldGenLv = 0;
    this.shieldKillProgress = 0;
    this.shieldGrazeProgress = 0;
    this.shieldProcCd = 0;
    this.shieldUnlockAnnounced = false;
    this.lastHealDropAt = -99;
    this.lastShieldDropAt = -99;
    this.overflowDmgStacks = 0;

    this.wave = 1;
    this.waveElapsed = 0;
    this.totalTime = 0;
    this.spawnTimer = 0.25;
    this.cacheRaidSpawned = false;
    this.castCount = 0;
    this.movingBoost = 0;
    this.synergies = new Set();

    this.feverTimer = 0;
    this.feverCooldown = 0;
    this.awakeningTimer = 0;
    this.cutinTimer = 0;
    this.resumeGraceTimer = 0;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;

    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.gems = [];
    this.pickups = [];
    this.particles = [];
    this.effects = [];
    this.beams = [];
    this.telegraphs = [];
    this.floats = [];

    this.camX = 0;
    this.camY = 0;
    this.camVx = 0;
    this.camVy = 0;
    this.camZoom = 1;
    this.camZoomTarget = 1;
    this.rumble = 0;
    this.shakeCooldown = 0;
    this.hitstop = 0;
    this.hitstopCooldown = 0;
    this.timeScale = 1;
    this.defeatSeq = null;
    this.victorySeq = null;
    this.lastHitSource = '敌方弹幕突破防线';
    this.screenFlash = 0;
    this.screenFlashColor = '#38BDF8';
    this.barrierFlash = 0;
    this.ultDomain = null;
    this.ultSequence = null;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboPop = 0;
    this.hudTick = 0;

    this.updateWand(initialSlots);
    this._announceWave(1);
    audio.setBgmMuffled(false);
    audio.setBgmMode('battle');

    this._spawnFormation('hallucination', 'v');
    this._spawnEnemy('tokenbat');

    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  enterEndlessMode(): void {
    this.alreadySettledVictory = true;
    this.settledBaseWave = this.wave;
    this.settledBossesSlain = this.bossesSlain;
    this.settledGrazeCount = this.grazeCount;
    this.settledDefeatedBosses = new Set(this.defeatedBossSprites);
    this.gachaTicketsFound = 0;
    this.bonusGachaTokens = 0;
    this.victorySeq = null;
    this.defeatSeq = null;
    this.cutinTimer = 0;
    this.resumeGraceTimer = 0;
    this.timeScale = 1;
    this.hitstop = 0;
    this.ultSequence = null;
    this.ultDomain = null;
    this.endless = true;
    this.running = true;
    this.paused = false;
    this._clearActiveInputs();
    this.wave = WAVE_CONFIGS.length + 1;
    this.waveElapsed = 0;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;
    this.cacheRaidSpawned = false;
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 40);
    if (this.player) this.player.iFrames = Math.max(this.player.iFrames || 0, 1.2);
    this._announceWave(this.wave);
    audio.setBgmMuffled(false);
    audio.setBgmMode('battle');
    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  updateWand(slots: WandSlot[]): void {
    this.compiled = compileWand(slots);
    const synList = detectSynergies(slots);
    this.synergies = new Set(synList.map((s) => s.id));
    this.cb.onWandCompiled?.(this.compiled, synList);
  }

  applyRelic(relicId: RelicId): void {
    if (!this.player) return;
    if (relicId === 'heal') {
      this.barrierMaxHp += 15;
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 35);
    } else if (relicId === 'magnet') {
      this.player.magnetR = Math.min(340, this.player.magnetR * 1.75);
      this.player.critDmgMult += 0.25;
    } else if (relicId === 'haste') {
      this.player.speed = Math.min(430, this.player.speed * 1.22);
      const overflowBonus = (this.overflowDmgStacks || 0) * 0.03;
      this.player.damageMult = Math.min(1.85 + overflowBonus, this.player.damageMult * 1.18);
    } else if (relicId === 'ult') {
      this.player.ultChargeMult = Math.min(1.85, this.player.ultChargeMult * 1.25);
      this.ultCharge = Math.min(100, this.ultCharge + 30);
    } else if (relicId === 'shield_gen') {
      this.shieldGenLv = Math.min(3, (this.shieldGenLv || 0) + 1);
      this._grantShield(2, `防火墙 Lv.${this.shieldGenLv} · 护盾`, '#22D3EE');
    }
  }

  applyOverflowSupply(label = '满星算力补给'): OverflowSupplyResult {
    if (!this.player) return { dmgAdded: false, stacks: 0, maxStacks: 10, hp: 0, ult: 0, tokens: 0 };
    const maxStacks = 10;
    let dmgAdded = false;
    if ((this.overflowDmgStacks || 0) < maxStacks) {
      this.overflowDmgStacks = (this.overflowDmgStacks || 0) + 1;
      this.player.damageMult += 0.03;
      dmgAdded = true;
    }
    const overflowHeal = this.diffKey === 'nightmare' ? 5 : 7;
    const overflowUlt = this.diffKey === 'nightmare' ? 16 : 20;
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + overflowHeal);
    this._addUltCharge(overflowUlt, true);
    this.bonusGachaTokens = (this.bonusGachaTokens || 0) + 50;
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 88, color: '#FDE047', color2: '#38BDF8', life: 0.36, maxLife: 0.36 });
    this._spawnBurst(this.player.x, this.player.y, '#FDE047', 14, true);
    audio.pickup();
    if (this.floats.length < MAX_FLOATS) {
      const txt = dmgAdded
        ? `${label} · 全伤+3% 奥义+${overflowUlt}% +50算力`
        : `${label} · 回血+${overflowHeal} 奥义+${overflowUlt}% +50算力`;
      this.floats.push({ x: this.player.x, y: this.player.y - 38, text: txt, color: '#FDE047', size: 12.5, crit: true, life: 1.05, maxLife: 1.05 });
    }
    return { dmgAdded, stacks: this.overflowDmgStacks, maxStacks, hp: overflowHeal, ult: overflowUlt, tokens: 50 };
  }

  _getMaxShields(): number {
    if (this.wave < 9 && (this.shieldGenLv || 0) <= 0 && (this.shieldCount || 0) <= 0) return 0;
    if (this.diffKey === 'nightmare') return (this.shieldGenLv || 0) > 0 ? 2 : 1;
    return (this.shieldGenLv || 0) > 0 ? 3 : 2;
  }

  _getShieldKillReq(): number {
    const lv = Math.max(1, Math.min(3, this.shieldGenLv || 1));
    const base = [38, 28, 22][lv - 1];
    return this.diffKey === 'nightmare' ? Math.round(base * 1.3) : base;
  }

  _getShieldGrazeReq(): number {
    return this.diffKey === 'nightmare' ? 32 : 24;
  }

  _grantShield(amount = 1, label = '算力护盾 +1', color = '#22D3EE'): boolean {
    const maxS = this._getMaxShields();
    if (maxS <= 0 || !this.player) return false;
    const prev = this.shieldCount || 0;
    this.shieldCount = Math.min(maxS, prev + Math.max(1, amount));
    const added = this.shieldCount - prev;
    if (added > 0) {
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: 72, color, color2: '#E0F2FE', life: 0.34, maxLife: 0.34 });
      if (this.floats.length < MAX_FLOATS) {
        this.floats.push({ x: this.player.x, y: this.player.y - 36, text: `${label} (${this.shieldCount}/${maxS})`, color, size: 13, crit: true, life: 0.85, maxLife: 0.85 });
      }
      audio.pickup();
      return true;
    }
    const shieldOvHeal = this.diffKey === 'nightmare' ? 5 : 8;
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + shieldOvHeal);
    const clearR = 72;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
        this._spawnBurst(b.x, b.y, '#34D399', 2, false);
        this.enemyBullets.splice(i, 1);
      }
    }
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: clearR, color: '#34D399', color2: '#A7F3D0', life: 0.3, maxLife: 0.3 });
    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({ x: this.player.x, y: this.player.y - 36, text: `满盾转换 +${shieldOvHeal} HP`, color: '#34D399', size: 12.5, crit: false, life: 0.78, maxLife: 0.78 });
    }
    audio.pickup();
    return false;
  }

  getForm(): EvolutionFormDef {
    return getEvolutionForm(this.level || 1);
  }

  _triggerEvolutionBurst(tier: number): void {
    if (!this.player) return;
    const form = EVOLUTION_FORMS[Math.max(0, Math.min(EVOLUTION_FORMS.length - 1, tier - 1))];
    this.evoFlashTimer = 1.65;
    this.screenFlash = 0.36;
    this.screenFlashColor = form.color;
    this._addShake(6.5 + tier * 1.1, true, 0, -1);
    this._addHitstop(0.032, true);
    audio.evolve(tier);
    this.player.iFrames = Math.max(this.player.iFrames, 1.5);

    const clearR = 140 + tier * 35;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= clearR) {
        this._spawnBurst(b.x, b.y, form.color2, 3, true);
        this.enemyBullets.splice(i, 1);
      }
    }

    this._pushEffect({
      type: 'evo_ascend',
      x: this.player.x,
      y: this.player.y,
      maxR: 130 + tier * 24,
      tier,
      color: form.color,
      color2: form.color2,
      life: 0.92,
      maxLife: 0.92,
      isUltimate: true,
    });
    this._pushEffect({
      type: 'shockwave',
      x: this.player.x,
      y: this.player.y,
      maxR: 165 + tier * 28,
      color: form.color,
      color2: form.color2,
      life: 0.52,
      maxLife: 0.52,
      isUltimate: true,
    });
    this._spawnBurst(this.player.x, this.player.y, form.color, 18 + tier * 4, true);
    this._spawnBurst(this.player.x, this.player.y, form.color2, 10 + tier * 2, true);

    if (this.floats.length < MAX_FLOATS) {
      this.floats.push({
        x: this.player.x,
        y: this.player.y - 46,
        vy: -34,
        text: `✦ ${form.title} ✦`,
        color: form.color2,
        size: 16,
        crit: true,
        life: 1.15,
        maxLife: 1.15,
      });
    }
  }

  _addUltCharge(baseAmount: number, ignoreAwakening = false): void {
    if (!this.player || this.ultSequence) return;
    const form = this.getForm();
    const awakeDamp = !ignoreAwakening && this.awakeningTimer > 2.5 ? 0.35 : 1;
    const gain = baseAmount * this.player.ultChargeMult * form.ultChargeMult * awakeDamp;
    this.ultCharge = Math.min(100, this.ultCharge + gain);
  }

  setPaused(flag: boolean): void {
    const nextPaused = Boolean(flag);
    if (nextPaused && (this.defeatSeq || this.victorySeq)) return;
    const resuming = this.paused && !nextPaused;
    this.paused = nextPaused;
    if (this.paused) this._clearActiveInputs();
    audio.setBgmMuffled(this.paused);
    if (!this.paused) {
      this.lastTs = performance.now();
      if (resuming && this.running && this.player && !this.defeatSeq && !this.victorySeq) {
        this.player.iFrames = Math.max(this.player.iFrames, 0.75);
        this.resumeGraceTimer = 0.45;
        if (this.cutinTimer <= 0) this.timeScale = 0.25;
        const px = this.player.x;
        const py = this.player.y;
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
          const b = this.enemyBullets[i];
          if (Math.hypot(b.x - px, b.y - py) <= 110) {
            this._spawnBurst(b.x, b.y, '#38BDF8', 3, false);
            this.enemyBullets.splice(i, 1);
          }
        }
        this._pushEffect({ type: 'shockwave', x: px, y: py, maxR: 110, color: '#38BDF8', color2: '#FDE047', life: 0.36, maxLife: 0.36 });
        if (this.pendingEvoBurst > 0) {
          const evoTier = this.pendingEvoBurst;
          this.pendingEvoBurst = 0;
          this._triggerEvolutionBurst(evoTier);
        }
      }
    }
  }

  toggleClarityMode(): boolean {
    this.clarityMode = !this.clarityMode;
    return this.clarityMode;
  }

  stop(): void {
    this.running = false;
    this.paused = false;
    this._clearActiveInputs();
    cancelAnimationFrame(this.rafId);
    audio.setBgmMuffled(false);
  }

  destroy(): void {
    this.stop();
    if (this._unbindInputs) {
      this._unbindInputs();
      this._unbindInputs = null;
    }
  }

  private _loop(now: number): void {
    if (!this.running) return;
    const rawDt = Math.min(0.045, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    // Never allow defeat/victory cinematics to freeze under a stale paused flag
    if ((this.defeatSeq || this.victorySeq) && this.paused) {
      this.paused = false;
    }

    try {
      if (!this.paused) {
        if (this.hitstop > 0) {
          this.hitstop = Math.max(0, this.hitstop - rawDt);
          this._stepCameraSpring(rawDt);
        } else {
          if (this.cutinTimer > 0 && !this.defeatSeq && !this.victorySeq) {
            this.cutinTimer -= rawDt;
            if (this.cutinTimer <= 0) {
              this.cutinTimer = 0;
              this.timeScale = 1;
            } else {
              this.timeScale = 0.18;
            }
          } else if (this.resumeGraceTimer > 0 && !this.defeatSeq && !this.victorySeq) {
            this.resumeGraceTimer = Math.max(0, this.resumeGraceTimer - rawDt);
            this.timeScale = this.resumeGraceTimer > 0 ? 0.35 + 0.65 * (1 - this.resumeGraceTimer / 0.45) : 1;
          }
          updateFrame(this, rawDt * this.timeScale, rawDt);
        }
      }
      renderFrame(this);
    } catch (err) {
      if (!this._lastLoopErrAt || now - this._lastLoopErrAt > 2000) {
        this._lastLoopErrAt = now;
        console.error('[DeepWhaleBattleEngine]', err);
      }
    }

    if (this.running) {
      this.rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  _emitHud(): void {
    let sumDmg = 0;
    for (const s of this.dpsSamples) sumDmg += s.dmg;
    const dps = Math.round(sumDmg / 2);
    if (dps > this.peakDps) this.peakDps = dps;

    const form = this.getForm();
    const nextForm = getNextEvolutionForm(this.level);
    const waveSpec = this._getWaveSpec(this.wave);
    this.cb.onHudUpdate?.({
      wave: this.wave,
      stageShort: waveSpec?.boss?.short || `第${this.wave}关`,
      diffKey: this.diffKey || 'normal',
      endless: this.endless,
      score: this.score,
      hp: Math.ceil(this.barrierHp),
      maxHp: this.barrierMaxHp,
      shields: this.shieldCount || 0,
      maxShields: this._getMaxShields(),
      shieldCd: this.shieldProcCd || 0,
      shieldGenLv: this.shieldGenLv || 0,
      level: this.level,
      formTier: form.tier,
      formRoman: form.roman,
      formShort: form.short,
      formColor: form.color,
      nextFormLevel: nextForm ? nextForm.minLevel : null,
      nextFormRoman: nextForm ? nextForm.roman : null,
      expPct: Math.min(100, Math.round((this.exp / this.expNext) * 100)),
      dps,
      graze: this.grazeCount,
      ultPct: Math.min(100, Math.floor(this.ultCharge)),
      boss: this.activeBoss
        ? {
            name: this.activeBoss.name,
            sprite: this.activeBoss.sprite,
            pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100)),
          }
        : null,
    });
  }

  _finishRun(victory: boolean): void {
    this.running = false;
    this._clearActiveInputs();
    cancelAnimationFrame(this.rafId);
    audio.setBgmMuffled(false);
    audio.setBgmMode('title');
    this._emitHud();
    const form = this.getForm();
    this.cb.onRunEnd?.({
      victory,
      score: this.score,
      wave: this.wave,
      level: this.level,
      formTier: form.tier,
      formTitle: form.title,
      formColor: form.color,
      kills: this.kills,
      peakDps: this.peakDps,
      bossesSlain: this.bossesSlain,
      grazeCount: this.grazeCount,
      durationSec: Math.max(1, Math.round(this.totalTime)),
      difficulty: this.diffKey,
      endless: this.endless,
      skin: this.skin,
      canEndless: victory && !this.endless,
      source: this.lastHitSource,
      defeatedBossSprites: [...this.defeatedBossSprites],
      newDefeatedBossSprites: [...this.defeatedBossSprites].filter((sp) => !this.settledDefeatedBosses?.has(sp)),
      incrementalOnly: Boolean(this.alreadySettledVictory),
      deltaWaves: Math.max(0, this.wave - (this.settledBaseWave || 0)),
      deltaBossesSlain: Math.max(0, this.bossesSlain - (this.settledBossesSlain || 0)),
      deltaGraze: Math.max(0, this.grazeCount - (this.settledGrazeCount || 0)),
      synergyIds: [...this.synergies],
      gachaTicketsFound: this.gachaTicketsFound || 0,
      bonusGachaTokens: this.bonusGachaTokens || 0,
      assistId: this.loadout?.assist?.id || null,
      assistStar: this.loadout?.assist?.star || 0,
      boss: this.activeBoss
        ? {
            name: this.activeBoss.name,
            sprite: this.activeBoss.sprite,
            pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100)),
          }
        : null,
    });
  }

  // ===== Subsystem Delegates =====
  _getUltimateTheme(): UltimateTheme { return getUltimateTheme(this); }
  triggerUltimate(): boolean { return triggerUltimate(this); }
  _updateUltimateSequence(rawDt: number): void { updateUltimateSequence(this, rawDt); }
  _getWaveSpec(wNum: number): WaveConfig { return getWaveSpec(this, wNum); }
  _announceWave(wNum: number): void { announceWave(this, wNum); }
  _addShake(amount: number, isMajor = false, dirX: number | null = null, dirY = 1): void { addShake(this, amount, isMajor, dirX, dirY); }
  _addHitstop(sec: number, isMajor = false): void { addHitstop(this, sec, isMajor); }
  _pushEffect(fx: BattleEntity): void { pushEffect(this, fx); }
  _stepCameraSpring(rawDt: number): void { stepCameraSpring(this, rawDt); }
  _updateMob(e: BattleEntity, dt: number, speedScale: number): void { updateMob(this, e, dt, speedScale); }
  _fireCastNode(node: CompiledCastNode, sx: number, sy: number, baseAngle: number, depth: number): void { fireCastNode(this, node, sx, sy, baseAngle, depth); }
  _fireLaserBeam(node: CompiledCastNode, sx: number, sy: number, ang: number, depth: number): void { fireLaserBeam(this, node, sx, sy, ang, depth); }
  _triggerPayload(payloadNode: CompiledCastNode, e: BattleEntity, fallbackAng: number, depth: number, isCritTrigger = false): void { triggerPayload(this, payloadNode, e, fallbackAng, depth, isCritTrigger); }
  _onProjectileHit(p: BattleEntity, e: BattleEntity): void { onProjectileHit(this, p, e); }
  _fireWhaleFallRing(node: CompiledCastNode): void { fireWhaleFallRing(this, node); }
  _fireFunnelBolts(form: EvolutionFormDef, node: CompiledCastNode, primaryTarget: BattleEntity | null): void { fireFunnelBolts(this, form, node, primaryTarget); }
  _fireWingPulse(form: EvolutionFormDef, node: CompiledCastNode, baseAng: number): void { fireWingPulse(this, form, node, baseAng); }
  _fireGrazeCounter(form: EvolutionFormDef): void { fireGrazeCounter(this, form); }
  _triggerSingularityStrike(form: EvolutionFormDef, node: CompiledCastNode): void { triggerSingularityStrike(this, form, node); }
  _triggerSkyThunder(tx: number, ty: number, dmg: number): void { triggerSkyThunder(this, tx, ty, dmg); }
  _activateFever(duration = 5.2, bannerTitle = '手搓 PTX 汇编 · 齐射 +1 & 暴击率 +35%'): void { activateFever(this, duration, bannerTitle); }
  _spawnFormation(kind: MobId, pattern = 'v'): void { spawnFormation(this, kind, pattern); }
  _spawnPickup(x: number, y: number, forceKind: string | null = null): void { spawnPickup(this, x, y, forceKind); }
  _collectPickup(pk: BattleEntity): void { collectPickup(this, pk); }
  _damageEnemy(e: BattleEntity, dmg: number, isCrit: boolean, color: string, kbX = 0, kbY = 0, customLabel: string | null = null, ignoreShield = false): void { damageEnemy(this, e, dmg, isCrit, color, kbX, kbY, customLabel, ignoreShield); }
  _damageBarrier(amount: number, source = '敌方突破算力防线', baseIFrames = 0): void { damageBarrier(this, amount, source, baseIFrames); }
  _gainExp(val: number): void { gainExp(this, val); }
  _spawnEnemy(kind: MobId, skipHpRamp = false, isElite = false): BattleEntity { return spawnEnemy(this, kind, skipHpRamp, isElite); }
  _spawnBoss(spec: WaveConfig | BossSpec): void { spawnBoss(this, spec); }
  _updateBoss(b: BattleEntity, dt: number): void { updateBoss(this, b, dt); }
  _findNearestEnemy(x: number, y: number, excludeSet: Set<BattleEntity> | null = null, maxDist = Infinity): BattleEntity | null { return findNearestEnemy(this, x, y, excludeSet, maxDist); }
  _pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number { return pointToSegDist(px, py, x1, y1, x2, y2); }
  _spawnBurst(x: number, y: number, color: string, count = 6, streaks = false): void { spawnBurst(this, x, y, color, count, streaks); }
  _triggerAssistBark(text: string, color = '#38BDF8'): void { triggerAssistBark(this, text, color); }
  _fireAssistHomingBolts(count: number, color: string, dmg: number): void { fireAssistHomingBolts(this, count, color, dmg); }
  _updateAssist(dt: number): void { updateAssist(this, dt); }
  _getBattleSprite(key: string, img: HTMLImageElement | undefined, maxDim: number): HTMLCanvasElement | HTMLImageElement | null { return getBattleSprite(this, key, img, maxDim); }
  _ensureBgCache(W: number, H: number): HTMLCanvasElement | null { return ensureBgCache(this, W, H); }
}
