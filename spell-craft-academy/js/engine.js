/**
 * 60fps Canvas Action Roguelike Engine for 《魔导拼装：放学后的弹幕无双》
 * High-Juice Anime Combat Edition:
 * - Custom neon ribbon trails & signature anime VFX for all 6 Core Spells + Modifiers + Triggers
 * - Directional knockback, squash recoil, micro-hitstop, diagonal slash sparks, expanding shockwaves
 * - Live kill-streak COMBO badge & full-screen Celestial Magic Circle Ultimate Burst
 */
import { IMG_CACHE } from './art.js';
import { audio } from './audio.js';
import { compileWand, detectSynergies } from './spells.js';

const MAX_PROJECTILES = 230;
const MAX_PARTICLES = 240;
const MAX_EFFECTS = 90;
const MAX_FLOATS = 22;

const DIFF_PROFILES = {
  easy:      { label: '🌱 学院见习', hpMult: 0.72, rateMult: 1.18, spdMult: 0.90, dmgMult: 0.75, scoreMult: 0.8, expMult: 1.0,  waveHeal: 10 },
  normal:    { label: '🔥 魔导实战', hpMult: 1.0,  rateMult: 1.0,  spdMult: 1.0,  dmgMult: 1.0,  scoreMult: 1.0, expMult: 1.0,  waveHeal: 0 },
  nightmare: { label: '💀 深渊噩梦', hpMult: 1.48, rateMult: 0.84, spdMult: 1.08, dmgMult: 1.35, scoreMult: 1.5, expMult: 1.18, waveHeal: 0 }
};

// 15 Fast-Paced Boss-Rush Waves — EVERY SINGLE WAVE features its own unique Codex-art Boss!
// Brief vanguard warm-up (~5-7s) -> Boss drops in -> Slaying Boss clears the wave IMMEDIATELY!
const WAVE_CONFIGS = [
  { name: '第 1 关 · 👑 暗影史莱姆皇', duration: 6, rate: 0.80, types: ['slime', 'slime', 'bat'], boss: { name: '👑 暗影史莱姆皇', sprite: 'boss-slimeking', hp: 2200, style: 'slimeking', aura: '#A855F7', major: false } },
  { name: '第 2 关 · 👑 绯夜伯爵·德古拉喵', duration: 6, rate: 0.72, types: ['slime', 'bat', 'bat'], boss: { name: '👑 绯夜伯爵 · 德古拉喵', sprite: 'boss-vampire', hp: 3800, style: 'vampire', aura: '#E11D48', major: false } },
  { name: '第 3 关 · 👑 红月人偶师·艾莉丝', duration: 7, rate: 0.74, types: ['bat', 'knight', 'caster'], boss: { name: '👑 红月人偶师 · 艾莉丝', sprite: 'boss-alice', hp: 6500, style: 'alice', aura: '#FB7185', major: true } },
  { name: '第 4 关 · 👑 爆焰南瓜魔王·杰克', duration: 6, rate: 0.68, types: ['slime', 'imp', 'knight'], boss: { name: '👑 爆焰南瓜魔王 · 杰克', sprite: 'boss-pumpkin', hp: 9200, style: 'pumpkin', aura: '#FB923C', major: false } },
  { name: '第 5 关 · 👑 符文圣殿魔像·阿特拉斯', duration: 7, rate: 0.66, types: ['knight', 'caster', 'bat'], boss: { name: '👑 符文圣殿魔像 · 阿特拉斯', sprite: 'boss-golem', hp: 12800, style: 'golem', aura: '#38BDF8', major: false } },
  { name: '第 6 关 · 👑 深渊魔导书·虚空之眼', duration: 7, rate: 0.68, types: ['knight', 'caster', 'imp'], boss: { name: '👑 深渊魔导书 · 虚空之眼', sprite: 'boss-void', hp: 17500, style: 'void', aura: '#A855F7', major: true } },
  { name: '第 7 关 · 👑 雷霆女武神·托莉丝', duration: 7, rate: 0.64, types: ['bat', 'knight', 'caster'], boss: { name: '👑 雷霆女武神 · 托莉丝', sprite: 'boss-thunder', hp: 22500, style: 'thunder', aura: '#38BDF8', major: false } },
  { name: '第 8 关 · 👑 冥界镰刀姬·莉莉丝', duration: 7, rate: 0.62, types: ['imp', 'caster', 'bat'], boss: { name: '👑 冥界镰刀姬 · 莉莉丝', sprite: 'boss-reaper', hp: 28000, style: 'reaper', aura: '#C084FC', major: false } },
  { name: '第 9 关 · 👑 绯焰星骑·瓦尔基里', duration: 7, rate: 0.64, types: ['knight', 'imp', 'caster'], boss: { name: '👑 绯焰星骑 · 瓦尔基里', sprite: 'boss-valkyrie', hp: 34500, style: 'valkyrie', aura: '#F59E0B', major: true } },
  { name: '第 10 关 · 👑 极冰女皇·芙蕾雅', duration: 7, rate: 0.60, types: ['caster', 'knight', 'bat'], boss: { name: '👑 极冰女皇 · 芙蕾雅', sprite: 'boss-frostqueen', hp: 41000, style: 'frostqueen', aura: '#67E8F9', major: false } },
  { name: '第 11 关 · 👑 堕天炽天使·梅塔特隆', duration: 7, rate: 0.58, types: ['knight', 'caster', 'imp'], boss: { name: '👑 堕天炽天使 · 梅塔特隆', sprite: 'boss-seraph', hp: 48000, style: 'seraph', aura: '#FDE047', major: false } },
  { name: '第 12 关 · 👑 极霜双子星·露娜与索尔', duration: 7, rate: 0.60, types: ['caster', 'knight', 'imp'], boss: { name: '👑 极霜双子星 · 露娜与索尔', sprite: 'boss-twins', hp: 56000, style: 'twins', aura: '#38BDF8', major: true } },
  { name: '第 13 关 · 👑 星界魔龙·巴哈姆特', duration: 7, rate: 0.56, types: ['knight', 'caster', 'imp', 'bat'], boss: { name: '👑 星界魔龙 · 巴哈姆特', sprite: 'boss-dragon', hp: 64000, style: 'dragon', aura: '#818CF8', major: false } },
  { name: '第 14 关 · 👑 时空齿轮魔女·克洛诺斯', duration: 7, rate: 0.54, types: ['knight', 'caster', 'imp', 'bat'], boss: { name: '👑 时空齿轮魔女 · 克洛诺斯', sprite: 'boss-chronos', hp: 72000, style: 'chronos', aura: '#FBBF24', major: false } },
  { name: '第 15 关 · 👑 终焉暗黑魔女·诺克斯', duration: 8, rate: 0.58, types: ['caster', 'imp', 'knight'], boss: { name: '👑 终焉暗黑魔女 · 诺克斯', sprite: 'boss-witch', hp: 84000, style: 'nox', aura: '#F43F5E', major: true } }
];

export class ArcaneBattleEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;

    this.w = 420;
    this.h = 760;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.running = false;
    this.paused = false;
    this.clarityMode = false;
    this.rafId = 0;
    this.lastTs = 0;

    this.keys = new Set();
    this.pointer = { active: false, id: null, lastX: 0, lastY: 0 };

    this._bindInputs();
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent?.getBoundingClientRect();
    const logicalW = parent?.clientWidth || rect?.width || 420;
    const logicalH = parent?.clientHeight || rect?.height || 760;
    const cssScale = rect && logicalW > 0 ? Math.max(1, rect.width / logicalW) : 1;

    this.w = Math.max(320, Math.round(logicalW));
    this.h = Math.max(540, Math.round(logicalH));
    this.dpr = Math.min(2.5, (window.devicePixelRatio || 1) * cssScale);
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.barrierY = this.h - 94;
    if (this.player) {
      this.player.x = this._clampX(this.player.x);
      this.player.y = this._clampY(this.player.y);
    }
  }

  _bindInputs() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        this.keys.add(e.code);
      }
      if (e.code === 'Space' && this.running && !this.paused) {
        e.preventDefault();
        this.triggerUltimate();
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || this.paused) return;
      e.preventDefault();
      const r = this.canvas.getBoundingClientRect();
      this.pointer.active = true;
      this.pointer.id = e.pointerId;
      this.pointer.lastX = (e.clientX - r.left) * (this.w / Math.max(1, r.width));
      this.pointer.lastY = (e.clientY - r.top) * (this.h / Math.max(1, r.height));
      if (this.canvas.setPointerCapture) this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointer.active || e.pointerId !== this.pointer.id || !this.running || this.paused) return;
      const r = this.canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) * (this.w / Math.max(1, r.width));
      const ny = (e.clientY - r.top) * (this.h / Math.max(1, r.height));
      const dx = nx - this.pointer.lastX;
      const dy = ny - this.pointer.lastY;
      this.pointer.lastX = nx;
      this.pointer.lastY = ny;
      if (this.player) {
        this.player.x = this._clampX(this.player.x + dx * 1.15);
        this.player.y = this._clampY(this.player.y + dy * 1.15);
        this.player.tilt = Math.max(-0.24, Math.min(0.24, dx * 0.025));
      }
    });

    const stopPtr = (e) => {
      if (e.pointerId === this.pointer.id) {
        this.pointer.active = false;
        this.pointer.id = null;
      }
    };
    this.canvas.addEventListener('pointerup', stopPtr);
    this.canvas.addEventListener('pointercancel', stopPtr);
  }

  _clampX(x) {
    return Math.max(28, Math.min(this.w - 28, x));
  }

  _clampY(y) {
    return Math.max(Math.round(this.h * 0.28), Math.min(this.h - 118, y));
  }

  startNewRun(initialSlots, difficulty = 'normal') {
    this.resize();
    this.running = true;
    this.paused = false;
    this.endless = false;
    this.diffKey = DIFF_PROFILES[difficulty] ? difficulty : 'normal';
    this.diff = DIFF_PROFILES[this.diffKey];

    this.player = {
      x: this.w / 2,
      y: this.h - 160,
      radius: 20,
      speed: 265,
      tilt: 0,
      iFrames: 0,
      castFlash: 0,
      castRecoil: 0,
      damageMult: 1,
      critDmgMult: 1.85,
      magnetRadius: 155,
      ultChargeMult: 1.25
    };

    this.barrierHp = 100;
    this.barrierMaxHp = 100;
    this.barrierY = this.h - 94;
    this.barrierFlash = 0;

    this.level = 1;
    this.exp = 0;
    this.expNext = 95;
    this.ultCharge = 15;
    this.score = 0;
    this.kills = 0;
    this.bossesSlain = 0;
    this.peakDps = 0;
    this.dmgWindow = [];

    this.combo = 0;
    this.comboTimer = 0;
    this.comboPop = 0;
    this.feverTimer = 0;
    this.feverCooldown = 0;
    this.castCounter = 0;
    this.killPickupCounter = 0;
    this.spawnCounter = 0;
    this.synergies = new Set();

    this.wave = 1;
    this.waveElapsed = 0;
    this.spawnTimer = 0.35;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;

    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.beams = [];
    this.effects = [];
    this.gems = [];
    this.pickups = [];
    this.particles = [];
    this.floats = [];
    this.telegraphs = [];
    this.movingBoost = 0;

    this.shake = 0;
    this.rumble = 0;
    this.shakeCooldown = 0;
    this.camX = 0;
    this.camY = 0;
    this.camVx = 0;
    this.camVy = 0;
    this.camZoom = 1;
    this.hitstop = 0;
    this.hitstopCooldown = 0;
    this.screenFlash = 0;
    this.screenFlashColor = '#FFFFFF';
    this.ultSigilLife = 0;
    this.ultDomain = null;
    this.ultSequence = null;
    this.defeatSeq = null;
    this.victorySeq = null;
    this.lastHitSource = '深渊魔物突破防线';
    this.awakeningTimer = 0;
    this.equippedIds = new Set();
    this.timeScale = 1;
    this.cutinTimer = 0;
    this.hudSyncAccum = 0;
    this.totalTime = 0;

    this.updateWand(initialSlots);
    this._announceWave(1);

    // Immediate opening 5-slime V-formation marching cleanly into upper-mid arena
    this._spawnFormation('slime', 'v');

    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((now) => this._loop(now));
  }

  enterEndlessMode() {
    this.endless = true;
    this.paused = false;
    this.running = true;
    this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 45);
    this.wave = 16;
    this.waveElapsed = 0;
    this.bossSpawnedForWave = false;
    this.activeBoss = null;
    this._announceWave(11);
    this.lastTs = performance.now();
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame((now) => this._loop(now));
  }

  updateWand(slots) {
    this.wandSlots = slots;
    this.equippedIds = new Set((slots || []).filter(Boolean).map((r) => r.id));
    const compiled = compileWand(slots);
    this.castNodes = compiled.casts;
    this.trailingModWarning = compiled.trailingModWarning;
    this.castNodes.forEach((n, i) => { n.timer = i * 0.11; });
    const synList = detectSynergies(slots);
    this.synergies = new Set(synList.map((s) => s.id));
    this.cb.onWandCompiled?.(compiled, synList);
  }

  applyRelic(relicId) {
    if (relicId === 'heal') {
      this.barrierMaxHp += 15;
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 35);
    } else if (relicId === 'magnet') {
      this.player.magnetRadius = Math.min(270, this.player.magnetRadius + 75);
      this.player.critDmgMult += 0.25;
    } else if (relicId === 'haste') {
      this.player.speed = Math.min(400, Math.round(this.player.speed * 1.22));
      this.player.damageMult *= 1.18;
    } else if (relicId === 'ult') {
      this.player.ultChargeMult *= 1.45;
      this.ultCharge = Math.min(100, this.ultCharge + 50);
    }
    this._emitHud();
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
    if (!this.paused && this.running) this.lastTs = performance.now();
  }

  toggleClarityMode() {
    this.clarityMode = !this.clarityMode;
    return this.clarityMode;
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  _getUltimateTheme() {
    const ids = this.equippedIds || new Set();
    if (ids.has('flame_orb') && ids.has('frost_prism')) {
      return {
        id: 'melt',
        badge: 'EX BURST · 冰火融毁',
        title: '🔥❄️ 冰火终焉超新星！！',
        shortName: '冰火终焉超新星',
        desc: '消弹化晶 · 绝对零度冰封 → 赤焰陨星雨 → 双极超新星爆发',
        color: '#FB923C',
        color2: '#E879F9'
      };
    }
    if (ids.has('thunder_lance')) {
      return {
        id: 'thunder',
        badge: 'EX BURST · 苍穹雷狱',
        title: '⚡ 苍穹神罚雷域！！',
        shortName: '苍穹神罚雷域',
        desc: '消弹化晶 · 九道苍穹雷矛锁定 → 连锁电网 → 终焉神罚贯地',
        color: '#38BDF8',
        color2: '#FDE047'
      };
    }
    if (ids.has('sakura_bolt')) {
      return {
        id: 'sakura',
        badge: 'EX BURST · 千本樱流',
        title: '🌸 千本樱极光风暴！！',
        shortName: '千本樱极光风暴',
        desc: '消弹化晶 · 盛放樱阵 → 十字裂空斩 → 万樱归宗终焉一闪',
        color: '#FF6B9C',
        color2: '#FDE047'
      };
    }
    return {
      id: 'prism',
      badge: 'EX BURST · 星穹极光',
      title: '🌈 星穹双星轨道炮！！',
      shortName: '星穹双星轨道炮',
      desc: '消弹化晶 · 双星轨道扫射 → 交叉棱镜炮 → 终极虹光贯天炮',
      color: '#F472B6',
      color2: '#67E8F9'
    };
  }

  triggerUltimate() {
    if (!this.running || this.paused || this.ultCharge < 100) return false;
    this.ultCharge = 0;
    const theme = this._getUltimateTheme();
    audio.ultimate();
    this.cb.onUltimateCutin?.(theme);

    // ACT I (0.0s - 1.40s): Crisp Anime Bullet-Time Showcase so player clearly sees Rin's EX Cut-In & Skill Name!
    this.timeScale = 0.06;
    this.cutinTimer = 1.40;
    this._addShake(9.5, true);
    this.screenFlash = 0.55;
    this.screenFlashColor = theme.color;
    this.ultSigilLife = 4.2;
    this.ultDomain = {
      id: theme.id,
      shortName: theme.shortName,
      color: theme.color,
      color2: theme.color2,
      life: 4.2,
      maxLife: 4.2,
      elapsed: 0
    };
    this.player.iFrames = Math.max(this.player.iFrames, 3.8);
    this.awakeningTimer = 4.6;

    // Immediate Defensive Relief (0.0s): Vaporize ALL enemy bullets & warning zones into EXP gems + shatter shields!
    for (const b of this.enemyBullets) {
      this.gems.push({ x: b.x, y: b.y, val: 2, magnet: true });
      this._spawnBurst(b.x, b.y, '#FDE047', 4, true);
    }
    for (const tg of this.telegraphs) {
      const gx = tg.shape === 'circle' ? tg.x : (tg.x1 + tg.x2) * 0.5;
      const gy = tg.shape === 'circle' ? tg.y : (tg.y1 + tg.y2) * 0.5;
      this.gems.push({ x: gx, y: gy, val: 3, magnet: true });
    }
    this.enemyBullets.length = 0;
    this.telegraphs.length = 0;

    for (const e of this.enemies) {
      if (!e.dead && e.shield > 0) {
        e.shield = 0;
        e.stunTimer = 1.8;
        this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 58, color: '#38BDF8', color2: '#FDE047', life: 0.34, maxLife: 0.34, isUltimate: true });
      }
    }

    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: this.w * 0.95, color: theme.color, color2: theme.color2, life: 0.65, maxLife: 0.65, isUltimate: true });

    // ACT II: Unleashes 3 dramatic escalating signature waves RIGHT AFTER the Cut-In sweeps out!
    const baseDmg = Math.round((190 + this.wave * 82) * this.player.damageMult);
    this.ultSequence = {
      theme: theme.id,
      color: theme.color,
      color2: theme.color2,
      baseDmg,
      elapsed: 0,
      stage: 0
    };
    this._emitHud();
    return true;
  }

  _updateUltimateSequence(rawDt) {
    if (this.ultDomain) {
      this.ultDomain.elapsed += rawDt;
      this.ultDomain.life -= rawDt;
      if (this.ultDomain.life <= 0) this.ultDomain = null;
    }
    if (!this.ultSequence) return;
    const seq = this.ultSequence;
    seq.elapsed += rawDt;
    if (seq.stage === 0 && seq.elapsed >= 1.42) {
      this._fireUltWave(seq, 1);
    } else if (seq.stage === 1 && seq.elapsed >= 2.02) {
      this._fireUltWave(seq, 2);
    } else if (seq.stage === 2 && seq.elapsed >= 2.66) {
      this._fireUltWave(seq, 3);
      this.ultSequence = null;
    }
  }

  _fireUltWave(seq, step) {
    seq.stage = step;
    const isFinisher = step === 3;
    const dmg = Math.round(seq.baseDmg * (isFinisher ? 1.55 : (step === 2 ? 1.05 : 0.95)));
    this._addShake(isFinisher ? 12.0 : 7.5, true);
    this.screenFlash = isFinisher ? 0.6 : 0.28;
    this.screenFlashColor = isFinisher ? seq.color2 : seq.color;
    if (isFinisher) {
      audio.ultimateFinisher();
      this._addHitstop(0.04, true);
    }

    const focus = this.activeBoss && !this.activeBoss.dead
      ? { x: this.activeBoss.x, y: this.activeBoss.y }
      : { x: this.w * 0.5, y: this.h * 0.36 };

    if (seq.theme === 'sakura') {
      if (!isFinisher) audio.cast('sakura_bolt');
      if (step === 1) {
        // Wave 1: Giant Blossoming Sakura Mandala + 14 Homing Sakura Tempest Blades!
        this._pushEffect({ type: 'ult_bloom', x: this.player.x, y: this.player.y - 30, maxR: 230, color: '#FF6B9C', color2: '#FDE047', life: 0.72, maxLife: 0.72, isUltimate: true });
        this._pushEffect({ type: 'ult_rift', x1: 12, y1: focus.y - 75, x2: this.w - 12, y2: focus.y + 65, color: '#FF6B9C', color2: '#FDE047', life: 0.44, maxLife: 0.44, width: 16, isUltimate: true });
        for (let k = 0; k < 14; k++) {
          if (this.projectiles.length >= MAX_PROJECTILES) break;
          const a = (Math.PI * 2 * k) / 14;
          this.projectiles.push({
            kind: 'sakura_bolt', x: this.player.x, y: this.player.y - 14,
            vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 11,
            color: '#FF6B9C', glow: 'rgba(255, 107, 156, 0.85)',
            damage: Math.round(dmg * 0.42), critChance: 0.75, pierce: 2, homing: 9.8,
            split: 0, bounce: 0, chain: 0, explodeRadius: 0, chillSec: 0, boomerang: false,
            spin: a, trail: [], maxTrail: 7, onHit: null, depth: 2, hitSet: new Set(), life: 1.7
          });
        }
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, Math.round(dmg * 0.65), true, '#FF6B9C', 0, -22);
          this._pushEffect({ type: 'slash', x: e.x, y: e.y, ang: -0.65, len: 56, color: '#FF6B9C', life: 0.28, maxLife: 0.28, isUltimate: true });
        }
      } else if (step === 2) {
        // Wave 2: Twin Full-Screen Criss-Cross X-Shaped Anime Sakura Blade Rifts + 12 Gold-Pink Blades!
        this._pushEffect({ type: 'ult_rift', x1: 18, y1: 110, x2: this.w - 18, y2: this.barrierY - 90, color: '#FF6B9C', color2: '#FDE047', life: 0.52, maxLife: 0.52, width: 20, isUltimate: true });
        this._pushEffect({ type: 'ult_rift', x1: this.w - 18, y1: 110, x2: 18, y2: this.barrierY - 90, color: '#F472B6', color2: '#FFFFFF', life: 0.52, maxLife: 0.52, width: 20, isUltimate: true });
        for (let k = 0; k < 12; k++) {
          if (this.projectiles.length >= MAX_PROJECTILES) break;
          const a = (Math.PI * 2 * k) / 12 + 0.25;
          this.projectiles.push({
            kind: 'sakura_bolt', x: focus.x, y: focus.y,
            vx: Math.cos(a) * 580, vy: Math.sin(a) * 580, r: 11.5,
            color: '#FDE047', glow: 'rgba(253, 224, 71, 0.85)',
            damage: Math.round(dmg * 0.45), critChance: 0.85, pierce: 2, homing: 10.5,
            split: 0, bounce: 0, chain: 0, explodeRadius: 0, chillSec: 0, boomerang: false,
            spin: a, trail: [], maxTrail: 7, onHit: null, depth: 2, hitSet: new Set(), life: 1.7
          });
        }
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, Math.round(dmg * 0.78), true, '#F472B6', 0, -24);
          this._pushEffect({ type: 'slash', x: e.x, y: e.y, ang: 0.75, len: 62, color: '#FDE047', life: 0.3, maxLife: 0.3, isUltimate: true });
        }
      } else {
        // Wave 3 Grand Finisher: 「万樱归宗 · 终焉一闪」 — 6-Ray Star Convergence Rifts + Colossal Bloom!
        this._pushEffect({ type: 'ult_bloom', x: focus.x, y: focus.y, maxR: 280, color: '#FF6B9C', color2: '#FDE047', life: 0.88, maxLife: 0.88, isUltimate: true });
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: this.w * 0.9, color: '#FF6B9C', color2: '#FDE047', life: 0.56, maxLife: 0.56, isUltimate: true });
        for (let r = 0; r < 6; r++) {
          const ang = (Math.PI * r) / 6 + 0.18;
          const span = Math.max(this.w, this.h) * 0.62;
          this._pushEffect({
            type: 'ult_rift',
            x1: focus.x - Math.cos(ang) * span, y1: focus.y - Math.sin(ang) * span,
            x2: focus.x + Math.cos(ang) * span, y2: focus.y + Math.sin(ang) * span,
            color: r % 2 === 0 ? '#FF6B9C' : '#FDE047', color2: '#FFFFFF',
            life: 0.62, maxLife: 0.62, width: 22, isUltimate: true
          });
        }
        this._spawnBurst(focus.x, focus.y, '#FF6B9C', 28, true);
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#FDE047', 0, -28, `🌸斩 ${dmg}!!`);
        }
      }
    } else if (seq.theme === 'thunder') {
      if (!isFinisher) audio.skyThunder();
      const sorted = [...this.enemies].filter((e) => !e.dead).sort((a, b) => (b.isBoss ? 1e9 : b.hp) - (a.isBoss ? 1e9 : a.hp));
      if (step === 1) {
        // Wave 1: 3 Forked Sky Judgment Lightning Bolts!
        for (let k = 0; k < 3; k++) {
          const tgt = sorted[k % Math.max(1, sorted.length)];
          const tx = tgt ? tgt.x : this.w * (0.22 + k * 0.28);
          const ty = tgt ? tgt.y : this.h * 0.36;
          this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 40, y1: 0, x2: tx, y2: ty, width: 16, color: '#38BDF8', color2: '#FDE047', life: 0.55, maxLife: 0.55, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: 112, color: '#38BDF8', color2: '#FDE047', life: 0.44, maxLife: 0.44, isUltimate: true });
          this._spawnBurst(tx, ty, '#38BDF8', 16, true);
          for (const e of [...this.enemies]) {
            if (!e.dead && Math.hypot(e.x - tx, e.y - ty) <= 116 + e.r) {
              this._damageEnemy(e, dmg, true, '#38BDF8', 0, -24, `⚡${dmg}!`);
            }
          }
        }
      } else if (step === 2) {
        // Wave 2: 4 Sky Pillars + Full-Arena Interlocking Chain-Lightning Web!
        const nodes = [];
        for (let k = 0; k < 4; k++) {
          const tgt = sorted[k % Math.max(1, sorted.length)];
          const tx = tgt ? tgt.x + (k > sorted.length - 1 ? (k - 1.5) * 48 : 0) : this.w * (0.16 + k * 0.22);
          const ty = tgt ? tgt.y : this.h * (0.26 + (k % 2) * 0.16);
          nodes.push({ x: tx, y: ty });
          this._pushEffect({ type: 'ult_bolt', x1: tx + (Math.random() - 0.5) * 32, y1: 0, x2: tx, y2: ty, width: 18, color: '#67E8F9', color2: '#FFFFFF', life: 0.55, maxLife: 0.55, isUltimate: true });
          this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: 98, color: '#38BDF8', color2: '#FDE047', life: 0.42, maxLife: 0.42, isUltimate: true });
        }
        for (let i = 0; i < nodes.length - 1; i++) {
          this._pushEffect({ type: 'lightning', x1: nodes[i].x, y1: nodes[i].y, x2: nodes[i + 1].x, y2: nodes[i + 1].y, life: 0.48, maxLife: 0.48, isUltimate: true });
        }
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, Math.round(dmg * 0.92), true, '#67E8F9', 0, -22, `⚡${Math.round(dmg * 0.92)}!`);
          if (nodes[0]) this._pushEffect({ type: 'lightning', x1: nodes[0].x, y1: nodes[0].y, x2: e.x, y2: e.y, life: 0.36, maxLife: 0.36, isUltimate: true });
        }
      } else {
        // Wave 3 Grand Finisher: 「神罚天矛 · 苍穹贯地」 — COLOSSAL Central Thunder Spear + 8 Ground Lightning Forks!
        this._pushEffect({ type: 'ult_bolt', x1: focus.x, y1: 0, x2: focus.x, y2: focus.y + 24, width: 38, color: '#38BDF8', color2: '#FDE047', life: 0.78, maxLife: 0.78, isUltimate: true });
        this.beams.push({ x1: focus.x, y1: 0, x2: focus.x, y2: focus.y + 24, width: 54, color: '#38BDF8', life: 0.65, maxLife: 0.65, isUltimate: true });
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: 230, color: '#38BDF8', color2: '#FDE047', life: 0.62, maxLife: 0.62, isUltimate: true });
        this._pushEffect({ type: 'shockwave', x: focus.x, y: focus.y, maxR: 150, color: '#FDE047', color2: '#FFFFFF', life: 0.52, maxLife: 0.52, isUltimate: true });
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          this._pushEffect({ type: 'lightning', x1: focus.x, y1: focus.y, x2: focus.x + Math.cos(a) * 165, y2: focus.y + Math.sin(a) * 165, life: 0.56, maxLife: 0.56, isUltimate: true });
        }
        this._spawnBurst(focus.x, focus.y, '#FDE047', 26, true);
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#FDE047', 0, -28, `⚡天罚 ${dmg}!!`);
        }
      }
    } else if (seq.theme === 'melt') {
      if (!isFinisher) audio.explode();
      if (step === 1) {
        // Wave 1: 「绝对零度 · 苍蓝冰封」 — Full-Screen Giant Rotating Crystal Snowflake freezing ALL enemies!
        this._pushEffect({ type: 'ult_icefield', x: this.w * 0.5, y: this.h * 0.4, maxR: this.w * 0.82, color: '#38BDF8', color2: '#E0F2FE', life: 0.85, maxLife: 0.85, isUltimate: true });
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          e.chill = Math.max(e.chill, 5.5);
          this._damageEnemy(e, Math.round(dmg * 0.8), false, '#38BDF8', 0, -20, `❄️冰封 ${Math.round(dmg * 0.8)}`);
        }
      } else if (step === 2) {
        // Wave 2: 「赤焰陨星雨」 — 5 Blazing Diagonal Comets slamming into targets with Twin Fire-Melt Novas!
        const targets = [...this.enemies].filter((e) => !e.dead).slice(0, 5);
        const pts = targets.length
          ? targets.map((t) => ({ x: t.x, y: t.y }))
          : [{ x: this.w * 0.25, y: this.h * 0.34 }, { x: this.w * 0.5, y: this.h * 0.42 }, { x: this.w * 0.75, y: this.h * 0.32 }];
        for (const pt of pts) {
          this._pushEffect({ type: 'ult_meteor', x1: pt.x + 150, y1: pt.y - 240, x2: pt.x, y2: pt.y, color: '#FB923C', color2: '#FDE047', life: 0.56, maxLife: 0.56, isUltimate: true });
          this._pushEffect({ type: 'firenova', x: pt.x, y: pt.y, maxR: 124, color: '#FB923C', color2: '#E879F9', life: 0.48, maxLife: 0.48, isUltimate: true });
          this._spawnBurst(pt.x, pt.y, '#FB923C', 16, true);
          for (const e of [...this.enemies]) {
            if (!e.dead && Math.hypot(e.x - pt.x, e.y - pt.y) <= 128 + e.r) {
              this._damageEnemy(e, Math.round(dmg * 1.08), true, '#E879F9', 0, -24, `🔥融毁 ${Math.round(dmg * 1.08)}!`);
            }
          }
        }
      } else {
        // Wave 3 Grand Finisher: 「双极坍缩 · 终焉超新星」 — Colossal Frost-Flame Eclipse Supernova!
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: this.w * 0.88, color: '#FB923C', color2: '#E879F9', life: 0.92, maxLife: 0.92, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#E879F9', 30, true);
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#FDE047', 0, -28, `💥超新星 ${dmg}!!`);
        }
      }
    } else {
      // Prism: 「星穹双星轨道炮」 — Twin Orbital Sweep → Giant X-Cross Prism Cannons → Colossal Center Rainbow Cannon!
      if (!isFinisher) audio.cast('prism_beam');
      if (step === 1) {
        const cols = [this.w * 0.2, this.w * 0.8];
        for (const bx of cols) {
          this.beams.push({ x1: bx, y1: 0, x2: bx, y2: this.barrierY, width: 38, color: '#F472B6', life: 0.56, maxLife: 0.56, isUltimate: true, isRainbow: true });
          this._pushEffect({ type: 'shockwave', x: bx, y: focus.y, maxR: 110, color: '#F472B6', color2: '#67E8F9', life: 0.44, maxLife: 0.44, isUltimate: true });
        }
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#F472B6', 0, -22);
        }
      } else if (step === 2) {
        this.beams.push({ x1: 12, y1: 0, x2: this.w - 12, y2: this.barrierY, width: 40, color: '#38BDF8', life: 0.58, maxLife: 0.58, isUltimate: true, isRainbow: true });
        this.beams.push({ x1: this.w - 12, y1: 0, x2: 12, y2: this.barrierY, width: 40, color: '#FDE047', life: 0.58, maxLife: 0.58, isUltimate: true, isRainbow: true });
        this._pushEffect({ type: 'shockwave', x: this.w * 0.5, y: this.h * 0.42, maxR: 155, color: '#67E8F9', color2: '#FDE047', life: 0.5, maxLife: 0.5, isUltimate: true });
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#67E8F9', 0, -24);
        }
      } else {
        // Wave 3 Grand Finisher: 「终极星穹极光炮」 — Full-Power Colossal Rainbow Orbital Cannon!
        this.beams.push({ x1: focus.x, y1: 0, x2: focus.x, y2: this.barrierY, width: 72, color: '#FDE047', life: 0.85, maxLife: 0.85, isUltimate: true, isRainbow: true });
        this._pushEffect({ type: 'ult_supernova', x: focus.x, y: focus.y, maxR: 220, color: '#67E8F9', color2: '#F472B6', life: 0.78, maxLife: 0.78, isUltimate: true });
        this._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
        for (const e of [...this.enemies]) {
          if (e.dead) continue;
          this._damageEnemy(e, dmg, true, '#FDE047', 0, -28, `🌈轨道炮 ${dmg}!!`);
        }
      }
    }
  }

  _getWaveSpec(wNum) {
    if (wNum <= WAVE_CONFIGS.length) return WAVE_CONFIGS[wNum - 1];
    const extra = wNum - WAVE_CONFIGS.length;
    const base = WAVE_CONFIGS[(wNum - 1) % WAVE_CONFIGS.length];
    return {
      name: `无尽第 ${wNum} 关 · ${base.boss.name}`,
      duration: 6,
      rate: Math.max(0.36, 0.54 - extra * 0.015),
      types: ['knight', 'caster', 'imp', 'bat'],
      boss: {
        ...base.boss,
        name: `${base.boss.name} Lv.${wNum}`,
        hp: Math.round(84000 * Math.pow(1.24, extra)),
        major: wNum % 3 === 0
      }
    };
  }

  _announceWave(wNum) {
    const spec = this._getWaveSpec(wNum);
    this.cb.onWaveBanner?.(wNum > WAVE_CONFIGS.length ? `ENDLESS STAGE ${wNum}` : `STAGE ${String(wNum).padStart(2, '0')} / ${WAVE_CONFIGS.length}`, spec.name);
  }

  // Triple-layer AAA impact: crisp single-punch spring recoil + impact zoom + short bounded micro-rumble!
  _addShake(amount, isMajor = false, dirX = null, dirY = 1) {
    if (!isMajor) {
      if (this.shakeCooldown > 0) return;
      this.shakeCooldown = 0.11;
      const mag = Math.min(5.5, amount);
      const dx = dirX !== null ? dirX : (Math.random() - 0.5) * 0.5;
      const len = Math.hypot(dx, dirY) || 1;
      this.camVx = (dx / len) * mag * 26;
      this.camVy = (dirY / len) * mag * 30;
      this.camZoom = Math.min(1.016, Math.max(this.camZoom, 1 + mag * 0.0022));
      this.rumble = Math.min(3.6, Math.max(this.rumble, mag * 0.62));
      return;
    }
    const mag = Math.min(12.5, amount);
    const dx = dirX !== null ? dirX : (Math.random() < 0.5 ? -0.35 : 0.35);
    const len = Math.hypot(dx, dirY) || 1;
    this.camVx = (dx / len) * mag * 34;
    this.camVy = (dirY / len) * mag * 38;
    this.camZoom = Math.min(1.032, Math.max(this.camZoom, 1 + mag * 0.0026));
    this.rumble = Math.min(7.2, Math.max(this.rumble, mag * 0.62));
  }

  _addHitstop(sec, isMajor = false) {
    if (!isMajor) return;
    if (this.hitstopCooldown > 0) return;
    this.hitstopCooldown = 0.45;
    this.hitstop = Math.min(0.04, Math.max(this.hitstop, sec));
  }

  _pushEffect(fx) {
    if (this.effects.length >= MAX_EFFECTS) {
      const idx = this.effects.findIndex((item) => !item.isUltimate);
      this.effects.splice(idx >= 0 ? idx : 0, 1);
    }
    this.effects.push(fx);
  }

  _loop(now) {
    if (!this.running) return;
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    if (!this.paused) {
      // Micro-hitstop freeze-frame for meaty impact crunch!
      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - rawDt);
        this._stepCameraSpring(rawDt);
      } else {
        if (this.cutinTimer > 0 && !this.defeatSeq && !this.victorySeq) {
          this.cutinTimer -= rawDt;
          if (this.cutinTimer <= 0) this.timeScale = 1;
        }
        const dt = rawDt * this.timeScale;
        this._update(dt, rawDt);
      }
    }
    this._render();
    this.rafId = requestAnimationFrame((t) => this._loop(t));
  }

  _stepCameraSpring(rawDt) {
    // Critically-damped single-rebound spring (snaps back cleanly in ~120ms, zero buzzing/ringing!)
    const dt = Math.min(0.033, rawDt);
    const k = 360;
    const c = 38;
    this.camVx += (-k * this.camX - c * this.camVx) * dt;
    this.camVy += (-k * this.camY - c * this.camVy) * dt;
    this.camX = Math.max(-13, Math.min(13, this.camX + this.camVx * dt));
    this.camY = Math.max(-13, Math.min(13, this.camY + this.camVy * dt));
    if (Math.abs(this.camX) < 0.06 && Math.abs(this.camVx) < 1.2) { this.camX = 0; this.camVx = 0; }
    if (Math.abs(this.camY) < 0.06 && Math.abs(this.camVy) < 1.2) { this.camY = 0; this.camVy = 0; }
    this.camZoom += (1 - this.camZoom) * Math.min(1, dt * 18);
    if (Math.abs(this.camZoom - 1) < 0.0005) this.camZoom = 1;
    if (this.rumble > 0) this.rumble = Math.max(0, this.rumble - dt * 44);
  }

  _update(dt, rawDt) {
    this.totalTime += dt;
    this.barrierY = this.h - 94;

    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - rawDt * 2.6);
    if (this.barrierFlash > 0) this.barrierFlash = Math.max(0, this.barrierFlash - rawDt * 3.2);
    if (this.ultSigilLife > 0) this.ultSigilLife = Math.max(0, this.ultSigilLife - rawDt);
    if (this.awakeningTimer > 0) this.awakeningTimer = Math.max(0, this.awakeningTimer - dt);
    this._updateUltimateSequence(rawDt);

    // Handle Dramatic Defeat Shatter Slow-Mo (1.25s) before opening the Defeat / Revive Overlay!
    if (this.defeatSeq) {
      this.defeatSeq.elapsed += rawDt;
      this._stepCameraSpring(rawDt);
      for (let i = this.effects.length - 1; i >= 0; i--) {
        this.effects[i].life -= rawDt * 0.85;
        if (this.effects[i].life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= rawDt * 0.72;
        pt.x += pt.vx * rawDt * 0.45;
        pt.y += pt.vy * rawDt * 0.45;
        pt.vy += 120 * rawDt * 0.45;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      if (this.defeatSeq.elapsed >= 1.25) {
        this.defeatSeq = null;
        this.timeScale = 1;
        this._finishRun(false);
      }
      return;
    }

    // Handle Dramatic Victory Fireworks Slow-Mo (1.0s) before Result Poster!
    if (this.victorySeq) {
      this.victorySeq.elapsed += rawDt;
      this._stepCameraSpring(rawDt);
      for (let i = this.effects.length - 1; i >= 0; i--) {
        this.effects[i].life -= rawDt * 0.85;
        if (this.effects[i].life <= 0) this.effects.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= rawDt * 0.75;
        pt.x += pt.vx * rawDt * 0.6;
        pt.y += pt.vy * rawDt * 0.6;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      if (this.victorySeq.elapsed >= 1.05) {
        this.victorySeq = null;
        this.timeScale = 1;
        this._finishRun(true);
      }
      return;
    }
    if (this.feverTimer > 0) this.feverTimer = Math.max(0, this.feverTimer - dt);
    if (this.feverCooldown > 0) this.feverCooldown = Math.max(0, this.feverCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.comboPop > 0) this.comboPop = Math.max(0, this.comboPop - rawDt * 5);

    // 1. Player keyboard movement + Strafe Haste & Stardust Trail!
    const prevPx = this.player.x;
    const prevPy = this.player.y;
    let mx = 0;
    let my = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) mx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) my -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my += 1;
    if (mx || my) {
      const len = Math.hypot(mx, my);
      this.player.x = this._clampX(this.player.x + (mx / len) * this.player.speed * dt);
      this.player.y = this._clampY(this.player.y + (my / len) * this.player.speed * dt);
      this.player.tilt = mx * 0.16;
    } else if (!this.pointer.active) {
      this.player.tilt *= 0.86;
    }

    const movedDist = Math.hypot(this.player.x - prevPx, this.player.y - prevPy);
    if (movedDist > 1.2 || this.pointer.active) {
      this.movingBoost = Math.min(1, this.movingBoost + dt * 4);
      if (Math.random() < 0.45 && this.particles.length < MAX_PARTICLES) {
        this.particles.push({
          x: this.player.x + (Math.random() - 0.5) * 18,
          y: this.player.y + 12,
          vx: (Math.random() - 0.5) * 24,
          vy: 30 + Math.random() * 25,
          r: 2.8,
          color: this.feverTimer > 0 ? '#FDE047' : '#F472B6',
          shape: 'petal',
          life: 0.28,
          maxLife: 0.28
        });
      }
    } else {
      this.movingBoost = Math.max(0, this.movingBoost - dt * 3);
    }

    if (this.player.iFrames > 0) this.player.iFrames = Math.max(0, this.player.iFrames - dt);
    if (this.player.castFlash > 0) this.player.castFlash = Math.max(0, this.player.castFlash - dt * 5);
    if (this.player.castRecoil > 0) this.player.castRecoil = Math.max(0, this.player.castRecoil - dt * 28);
    this._stepCameraSpring(rawDt);
    if (this.shakeCooldown > 0) this.shakeCooldown = Math.max(0, this.shakeCooldown - rawDt);
    if (this.hitstopCooldown > 0) this.hitstopCooldown = Math.max(0, this.hitstopCooldown - rawDt);

    // 2. Wave & Spawner Logic
    const spec = this._getWaveSpec(this.wave);
    this.waveElapsed += dt;

    // Brief vanguard skirmish (~5-7s) then Stage Boss descends with warning alarm!
    const bossDelay = spec.duration || 6;
    if (spec.boss && !this.bossSpawnedForWave && this.waveElapsed >= bossDelay) {
      this.bossSpawnedForWave = true;
      audio.bossWarn();
      this.cb.onWaveBanner?.('⚠️ BOSS APPROACHING', spec.boss.name);
      this._spawnBoss(spec.boss);
    }

    this.spawnTimer -= dt;
    // Slightly ease mob spawns while Boss is active so the Boss showdown shines!
    const mobCap = this.activeBoss ? 14 : 52;
    if (this.spawnTimer <= 0 && this.enemies.length < mobCap) {
      const type = spec.types[Math.floor(Math.random() * spec.types.length)];
      const formChance = this.activeBoss ? 0.12 : (this.wave === 1 ? 0.25 : 0.34);
      const ramp = Math.min(1, (this.wave - 1) / 4);
      const rawRate = this.diff?.rateMult || 1;
      const effRate = (1 + (rawRate - 1) * (0.35 + 0.65 * ramp)) * (this.activeBoss ? 1.55 : 1);
      if (Math.random() < formChance) {
        const patterns = this.wave === 1 ? ['v', 'row'] : ['v', 'row', 'pincer'];
        this._spawnFormation(type, patterns[Math.floor(Math.random() * patterns.length)]);
        this.spawnTimer = spec.rate * 2.0 * effRate;
      } else {
        this._spawnEnemy(type);
        const dblChance = this.activeBoss ? 0.2 : (this.wave === 1 ? 0.32 : 0.5);
        if (Math.random() < dblChance) this._spawnEnemy(type);
        this.spawnTimer = spec.rate * (0.78 + Math.random() * 0.3) * effRate;
      }
    }

    // Slaying the Stage Boss clears the wave IMMEDIATELY!
    const waveCleared = spec.boss
      ? (this.bossSpawnedForWave && !this.activeBoss)
      : (this.waveElapsed >= spec.duration);
    if (waveCleared) {
      if (this.wave === WAVE_CONFIGS.length && !this.endless) {
        this.victorySeq = { elapsed: 0 };
        this.timeScale = 0.22;
        this.screenFlash = 0.65;
        this.screenFlashColor = '#FDE047';
        this.enemyBullets.length = 0;
        this.telegraphs.length = 0;
        this.cb.onWaveBanner?.('✦ STAGE 15 CLEAR ✦', '👑 终焉魔女讨伐完成 · 防线守卫大成功！');
        this._pushEffect({ type: 'ult_supernova', x: this.w * 0.5, y: this.h * 0.36, maxR: this.w * 0.85, color: '#FDE047', color2: '#F472B6', life: 0.95, maxLife: 0.95, isUltimate: true });
        this._spawnBurst(this.w * 0.3, this.h * 0.32, '#FDE047', 22, true);
        this._spawnBurst(this.w * 0.7, this.h * 0.32, '#67E8F9', 22, true);
        audio.ultimateFinisher();
        return;
      }
      this.wave += 1;
      this.waveElapsed = 0;
      this.bossSpawnedForWave = false;
      this.score += Math.round(600 * this.wave * (this.diff?.scoreMult || 1));
      const isMajor = Boolean(spec.boss?.major);
      const healAmt = isMajor ? (this.diff?.waveHeal ? 22 : 10) : (this.diff?.waveHeal || 0);
      if (healAmt > 0) this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + healAmt);
      this._announceWave(this.wave);
      if (isMajor) {
        this.paused = true;
        audio.levelUp();
        this.cb.onLevelUp?.({ reason: '👑 大魔女讨伐大赏！法杖免费+1槽', bonusSlot: true });
      }
    }

    // 3. Auto-Cast Wand Spell Chain (accelerated by FEVER + Awakening + Strafe Haste, inside Engagement Range Ring!)
    const fireRateMult = (this.feverTimer > 0 ? 1.38 : 1) * (this.awakeningTimer > 0 ? 1.18 : 1) * (1 + this.movingBoost * 0.16);
    const castRange = this.feverTimer > 0 ? 560 : 490;
    if (this.enemies.length > 0) {
      for (const node of this.castNodes) {
        node.timer -= dt * fireRateMult;
        if (node.timer <= 0) {
          const target = this._findNearestEnemy(this.player.x, this.player.y, null, castRange);
          if (target) {
            node.timer = node.cooldown;
            const ang = Math.atan2(target.y - this.player.y, target.x - this.player.x);
            this._fireCastNode(node, this.player.x, this.player.y - 18, ang, 0);
            this.castCounter += 1;

            // SYNERGY 1: 千本樱·无限花海 (Every 6th cast releases an 8-petal radial sakura storm!)
            if (this.synergies.has('sakura_storm') && this.castCounter % 6 === 0) {
              this._fireSakuraStormRing(node);
            }

            this.player.castFlash = 1;
            this.player.castRecoil = 4.5;
            this._pushEffect({
              type: 'muzzle',
              x: this.player.x,
              y: this.player.y - 20,
              ang,
              color: this.feverTimer > 0 ? '#FDE047' : node.def.color,
              r: node.def.isBeam ? 30 : 18,
              life: 0.16,
              maxLife: 0.16
            });
            this.cb.onSlotPulse?.(node.uid);
          } else {
            node.timer = 0.05; // Ready immediately the moment an enemy enters range!
          }
        }
      }
    }

    // 4. Update Player Projectiles + Ribbon Trails
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Record ribbon trail points
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > p.maxTrail) p.trail.shift();

      p.spin += dt * (p.boomerang ? 17 : 10);

      if (p.boomerang) {
        p.vy += 320 * dt;
      } else if (p.homing > 0) {
        const tgt = this._findNearestEnemy(p.x, p.y, p.hitSet);
        if (tgt) {
          const desired = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = p.homing * dt;
          const nextAng = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
          const spd = Math.hypot(p.vx, p.vy);
          p.vx = Math.cos(nextAng) * spd;
          p.vy = Math.sin(nextAng) * spd;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Occasional sparkling flight motes for heavy spells (auto-throttled when busy for locked 60fps!)
      if (this.projectiles.length < 85 && (p.kind === 'flame_orb' || p.kind === 'frost_prism' || p.kind === 'sakura_bolt') && Math.random() < 0.28 && this.particles.length < MAX_PARTICLES - 60) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * p.r,
          y: p.y + (Math.random() - 0.5) * p.r,
          vx: -p.vx * 0.08 + (Math.random() - 0.5) * 28,
          vy: -p.vy * 0.08 + (Math.random() - 0.5) * 28,
          r: p.kind === 'flame_orb' ? 3.2 : 2.4,
          color: p.kind === 'flame_orb' ? '#FDE047' : p.color,
          shape: p.kind === 'sakura_bolt' ? 'petal' : 'dot',
          life: 0.24,
          maxLife: 0.24
        });
      }

      // Wall bounce check with neon ripple VFX
      let bouncedWall = false;
      if (p.x < p.r && p.vx < 0) { p.x = p.r; p.vx = -p.vx; bouncedWall = true; }
      else if (p.x > this.w - p.r && p.vx > 0) { p.x = this.w - p.r; p.vx = -p.vx; bouncedWall = true; }
      if (p.y < p.r + 52 && p.vy < 0) { p.y = p.r + 52; p.vy = -p.vy; bouncedWall = true; }
      else if (p.y > this.barrierY && p.vy > 0) { p.y = this.barrierY; p.vy = -p.vy; bouncedWall = true; }

      if (bouncedWall) {
        if (p.bounce > 0) {
          p.bounce -= 1;
          p.hitSet.clear();
          this._pushEffect({ type: 'shockwave', x: p.x, y: p.y, maxR: 26, color: '#60A5FA', color2: '#FFFFFF', life: 0.18, maxLife: 0.18 });
          this._spawnBurst(p.x, p.y, '#60A5FA', 4);
        } else {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Enemy hit check (skip enemies still emerging from top portal shimmer)
      let consumed = false;
      for (const e of this.enemies) {
        if (e.dead || e.entering || p.hitSet.has(e)) continue;
        const dist = Math.hypot(e.x - p.x, e.y - p.y);
        if (dist <= e.r + p.r + 3) {
          p.hitSet.add(e);
          this._onProjectileHit(p, e);
          if (p.pierce > 0) {
            p.pierce -= 1;
          } else if (p.bounce > 0) {
            p.bounce -= 1;
            const nextTgt = this._findNearestEnemy(e.x, e.y, p.hitSet);
            const spd = Math.hypot(p.vx, p.vy);
            if (nextTgt) {
              const a = Math.atan2(nextTgt.y - p.y, nextTgt.x - p.x);
              p.vx = Math.cos(a) * spd;
              p.vy = Math.sin(a) * spd;
            } else {
              p.vx = -p.vx;
              p.vy = -p.vy;
            }
          } else {
            consumed = true;
            break;
          }
        }
      }
      if (consumed) this.projectiles.splice(i, 1);
    }

    // 5. Update Enemies & Bosses (with smooth directional knockback & recoil decay!)
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 6.5);
      if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - dt * 7);
      if (e.chill > 0) e.chill = Math.max(0, e.chill - dt);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        e.age += dt;
        continue;
      }
      const slow = e.chill > 0 ? 0.48 : 1;
      e.age += dt;

      // Portal Entry Dash: zip cleanly past the top HUD into visible arena before engaging!
      if (e.entering) {
        const dashSpd = Math.max(220, e.speed * 2.8);
        e.y += dashSpd * dt;
        if (e.y >= e.entryTargetY) {
          e.y = e.entryTargetY;
          e.entering = false;
        }
        continue;
      }

      // Apply decaying knockback physics (gentle tactile recoil without ceiling-pinning!)
      if (!e.isBoss && (Math.abs(e.kbX) > 1 || Math.abs(e.kbY) > 1)) {
        e.x += e.kbX * dt;
        e.y = Math.max(66, e.y + e.kbY * dt);
        e.kbX *= Math.pow(0.04, dt);
        e.kbY *= Math.pow(0.04, dt);
      }

      if (e.isBoss) {
        this._updateBoss(e, dt * slow);
      } else {
        if (e.kind === 'slime') {
          // Rhythmic bouncy hop acceleration!
          const hop = Math.sin(e.age * 5.2 + e.seed) > 0.35 ? 1.48 : 0.72;
          e.y += e.speed * hop * dt * slow;
        } else if (e.kind === 'bat') {
          // Crimson Swoop-Dash skill: brief '!' windup then fast dive toward Rin's lane!
          if (e.dashTimer > 0) {
            e.dashTimer -= dt;
            e.x += e.dashVx * dt * slow;
            e.y += e.dashVy * dt * slow;
          } else if (e.windup > 0) {
            e.windup -= dt;
            e.y += e.speed * 0.22 * dt * slow;
            if (e.windup <= 0) {
              const ang = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              const dSpd = e.speed * 2.35;
              e.dashVx = Math.cos(ang) * dSpd;
              e.dashVy = Math.max(145, Math.sin(ang) * dSpd);
              e.dashTimer = 0.45;
            }
          } else {
            e.x += Math.sin(e.age * 4.5 + e.seed) * 85 * dt * slow;
            e.y += e.speed * dt * slow;
            e.skillTimer -= dt * slow;
            if (e.skillTimer <= 0 && e.y > 105 && e.y < this.h * 0.62) {
              e.skillTimer = 2.0;
              e.windup = 0.36;
            }
          }
        } else if (e.kind === 'knight') {
          // Armored Vanguard: marches steadily & launches brisk cyan Crescent Sword-Wave!
          e.y += e.speed * dt * slow;
          e.skillTimer -= dt * slow;
          if (e.skillTimer <= 0 && e.y > 110 && e.y < this.h * 0.68 && this.enemyBullets.length < 36) {
            e.skillTimer = 2.8;
            const ang = Math.atan2(this.player.y - e.y, this.player.x - e.x);
            const bSpd = 175 * (this.diff?.spdMult || 1);
            this.enemyBullets.push({
              x: e.x, y: e.y + 12,
              vx: Math.cos(ang) * bSpd, vy: Math.sin(ang) * bSpd,
              r: 11, color: '#38BDF8', dmg: 14, shape: 'crescent'
            });
          }
        } else if (e.kind === 'caster') {
          if (e.y < this.h * 0.34) e.y += e.speed * dt * slow;
          else e.x += Math.sin(e.age * 2 + e.seed) * 48 * dt * slow;
          e.shootTimer -= dt * slow;
          if (e.shootTimer <= 0) {
            e.shootTimer = 2.25;
            e.skillIdx = (e.skillIdx || 0) + 1;
            if (e.skillIdx % 2 === 0 && this.telegraphs.length < 6) {
              // Skill 2: Summon Purple Void Rune Warning Circle under Rin's feet!
              this.telegraphs.push({
                shape: 'circle',
                x: this.player.x + (Math.random() - 0.5) * 20,
                y: this.player.y + (Math.random() - 0.5) * 16,
                r: 50,
                timer: 1.02,
                maxTimer: 1.02,
                color: '#C084FC',
                dmg: 14
              });
            } else if (this.enemyBullets.length < 36) {
              const ang = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              const bSpd = 180 * (this.diff?.spdMult || 1);
              const spreads = this.wave >= 5 ? [-0.22, 0, 0.22] : [-0.15, 0.15];
              for (const spread of spreads) {
                this.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang + spread) * bSpd, vy: Math.sin(ang + spread) * bSpd, r: 6.5, color: '#E879F9', dmg: 12 });
              }
            }
          }
        } else if (e.kind === 'imp') {
          // Explosive Rusher: steers gently toward Rin's horizontal lane as it charges!
          const dx = this.player.x - e.x;
          e.x += Math.max(-58, Math.min(58, dx * 0.9)) * dt * slow;
          e.y += e.speed * dt * slow;
        } else {
          e.y += e.speed * dt * slow;
        }
        e.x = Math.max(22, Math.min(this.w - 22, e.x));

        const kindNames = {
          slime: '暗影史莱姆',
          bat: '深渊夜蝠',
          knight: '圣盾魔导骑士',
          caster: '虚空咏唱者',
          imp: '烈焰狂躁小鬼'
        };
        const enemyLabel = e.isElite ? `精英·${kindNames[e.kind] || '魔物'}` : (kindNames[e.kind] || '魔物');

        if (e.y + e.r >= this.barrierY) {
          this._damageBarrier(e.barrierDmg, `${enemyLabel} 强行突破结界`);
          this._pushEffect({ type: 'shockwave', x: e.x, y: this.barrierY, maxR: 54, color: '#F43F5E', color2: '#FDE047', life: 0.25, maxLife: 0.25 });
          this._spawnBurst(e.x, this.barrierY, '#F43F5E', 12, true);
          this.enemies.splice(i, 1);
          continue;
        }

        if (this.player.iFrames <= 0 && Math.hypot(e.x - this.player.x, e.y - this.player.y) < e.r + this.player.radius - 4) {
          this._damageBarrier(e.kind === 'imp' ? 14 : 9, e.kind === 'bat' ? '深渊夜蝠 嗜血俯冲撞击' : `${enemyLabel} 近身冲撞`);
          this.player.iFrames = 0.85;
          if (e.kind === 'imp') {
            this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 62, color: '#FB923C', color2: '#FEF08A', life: 0.26, maxLife: 0.26 });
            this._spawnBurst(e.x, e.y, '#FB923C', 16, true);
            this.enemies.splice(i, 1);
          } else {
            e.kbY = -220;
          }
        }
      }
    }

    // 6. Enemy Bullets & Boss Telegraphs
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > this.w + 20 || b.y < 30 || b.y > this.h) {
        this.enemyBullets.splice(i, 1);
        continue;
      }
      if (this.player.iFrames <= 0 && Math.hypot(b.x - this.player.x, b.y - this.player.y) < b.r + this.player.radius - 4) {
        const bSrc = b.shape === 'crescent'
          ? '圣盾魔导骑士 · 破甲剑气斩'
          : (this.activeBoss ? `${this.activeBoss.name} · 弹幕齐射` : '虚空咏唱者 · 追踪魔弹');
        this._damageBarrier(b.dmg || 12, bSrc);
        this.player.iFrames = 0.55;
        this._spawnBurst(b.x, b.y, '#F43F5E', 8, true);
        this.enemyBullets.splice(i, 1);
      }
    }

    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.timer -= dt;
      if (tg.timer <= 0) {
        audio.explode();
        this._addShake(2.4, false);
        if (tg.shape === 'circle') {
          this._pushEffect({ type: 'shockwave', x: tg.x, y: tg.y, maxR: tg.r * 1.12, color: tg.color || '#F43F5E', color2: '#FDE047', life: 0.28, maxLife: 0.28 });
          this._spawnBurst(tg.x, tg.y, tg.color || '#F43F5E', 12, true);
          if (this.player.iFrames <= 0 && Math.hypot(this.player.x - tg.x, this.player.y - tg.y) <= tg.r + this.player.radius * 0.45) {
            const cSrc = tg.color === '#FB923C'
              ? '烈焰小鬼 · 死前自爆引信'
              : (this.activeBoss ? `${this.activeBoss.name} · 禁咒爆破圈` : '虚空咏唱者 · 地面暗影法阵');
            this._damageBarrier(tg.dmg || 13, cSrc);
            this.player.iFrames = 0.85;
          }
        } else {
          const x1 = tg.x1 ?? tg.x;
          const y1 = tg.y1 ?? tg.y;
          const x2 = tg.x2 ?? tg.x;
          const y2 = tg.y2 ?? this.barrierY;
          const w = tg.width || 30;
          this.beams.push({ x1, y1, x2, y2, width: w, color: tg.color || '#F43F5E', life: 0.36, maxLife: 0.36 });
          const dist = this._pointToSegDist(this.player.x, this.player.y, x1, y1, x2, y2);
          if (this.player.iFrames <= 0 && dist < w * 0.55 + this.player.radius * 0.55) {
            this._damageBarrier(tg.dmg || 14, this.activeBoss ? `${this.activeBoss.name} · 终焉射线轰击` : '毁灭射线预警阵');
            this.player.iFrames = 0.9;
          }
        }
        this.telegraphs.splice(i, 1);
      }
    }

    // 7. EXP Gems (Awakening auto-pulls entire screen!)
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i];
      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (this.awakeningTimer > 0 || dist < this.player.magnetRadius || g.magnet) {
        g.magnet = true;
        const spd = 480;
        g.x += (dx / Math.max(1, dist)) * spd * dt;
        g.y += (dy / Math.max(1, dist)) * spd * dt;
      } else {
        g.y += 22 * dt;
      }
      if (dist < 26) {
        this.gems.splice(i, 1);
        audio.gem();
        this._gainExp(g.val);
      } else if (g.y > this.h + 20) {
        this.gems.splice(i, 1);
      }
    }

    // 7b. Field Pickups (Full-Screen Magnet, Fever Orb, Heal, Gold Upgrade Chest!)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.age += dt;
      pk.y += 38 * dt;
      const dist = Math.hypot(this.player.x - pk.x, this.player.y - pk.y);
      if (dist < 115) {
        pk.x += ((this.player.x - pk.x) / Math.max(1, dist)) * 320 * dt;
        pk.y += ((this.player.y - pk.y) / Math.max(1, dist)) * 320 * dt;
      }
      if (dist < 32) {
        this.pickups.splice(i, 1);
        this._collectPickup(pk);
      } else if (pk.y > this.barrierY + 12) {
        this.pickups.splice(i, 1);
      }
    }

    // 8. Lifetimes of Beams, Effects, Particles, Floating Damage Numbers
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= this.beams[i].isUltimate ? rawDt : dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].life -= this.effects[i].isUltimate ? rawDt : dt;
      if (this.effects[i].life <= 0) this.effects.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.92;
      if (f.life <= 0) this.floats.splice(i, 1);
    }

    const cutoff = this.totalTime - 2.0;
    while (this.dmgWindow.length && this.dmgWindow[0].t < cutoff) this.dmgWindow.shift();

    this.hudSyncAccum += rawDt;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this._emitHud();
    }
  }

  _fireCastNode(node, sx, sy, baseAngle, depth) {
    if (depth > 2) return;
    const def = node.def;
    if (depth === 0) audio.cast(def.id);

    const feverBonus = (depth === 0 && this.feverTimer > 0) ? 1 : 0;
    const count = depth === 0 ? Math.min(12, node.shots + feverBonus) : Math.min(4, node.shots);
    const spreadStep = count <= 1 ? 0 : Math.min(0.24, 0.82 / (count - 1));
    const critAdd = this.feverTimer > 0 ? 0.35 : 0;

    for (let s = 0; s < count; s++) {
      const offset = (s - (count - 1) / 2) * spreadStep;
      const ang = baseAngle + offset;

      if (def.isBeam) {
        this._fireLaserBeam(node, sx, sy, ang, depth);
        continue;
      }

      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const spd = def.speed * (depth > 0 ? 0.92 : 1);
      this.projectiles.push({
        kind: def.id,
        x: sx,
        y: sy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: def.radius * node.sizeMult * (depth > 0 ? 0.86 : 1),
        color: def.color,
        glow: def.glow,
        damage: Math.round(node.damage * this.player.damageMult),
        critChance: Math.min(0.95, node.critChance + critAdd),
        pierce: def.pierce || 0,
        homing: node.homing,
        split: depth === 0 ? node.split : 0,
        bounce: node.bounce,
        chain: node.chain,
        explodeRadius: (def.explodeRadius || 0) * node.sizeMult,
        chillSec: def.chillSec || 0,
        boomerang: Boolean(def.boomerang),
        spin: Math.random() * 6.28,
        trail: [],
        maxTrail: def.id === 'thunder_lance' ? 8 : (def.id === 'star_blade' ? 7 : 6),
        onHit: depth < 2 ? node.onHit : null,
        depth,
        hitSet: new Set(),
        life: def.boomerang ? 2.4 : 2.8
      });
    }
  }

  _fireLaserBeam(node, sx, sy, ang, depth) {
    const len = this.h * 1.15;
    const x2 = sx + Math.cos(ang) * len;
    const y2 = sy + Math.sin(ang) * len;
    const width = (15 + node.level * 4) * node.sizeMult;
    this._addShake(4.0, false);
    this.beams.push({ x1: sx, y1: sy, x2, y2, width, color: node.def.color, life: 0.3, maxLife: 0.3 });
    this._pushEffect({ type: 'sigil', x: sx, y: sy, r: 28 * node.sizeMult, color: '#F472B6', life: 0.28, maxLife: 0.28 });

    let triggerBudget = 2;
    for (const e of [...this.enemies]) {
      if (e.dead || e.entering) continue;
      const d = this._pointToSegDist(e.x, e.y, sx, sy, x2, y2);
      if (d <= e.r + width * 0.65) {
        const isCrit = Math.random() < node.critChance;
        const dmg = Math.round(node.damage * this.player.damageMult * (isCrit ? this.player.critDmgMult : 1));
        this._damageEnemy(e, dmg, isCrit, node.def.color, Math.cos(ang) * 32, Math.max(-24, Math.sin(ang) * 24));
        this._pushEffect({ type: 'slash', x: e.x, y: e.y, ang: ang + 0.5, len: 38, color: '#67E8F9', life: 0.18, maxLife: 0.18 });
        if (node.onHit && triggerBudget > 0 && depth < 2) {
          triggerBudget -= 1;
          audio.triggerChain();
          this._pushEffect({ type: 'sigil', x: e.x, y: e.y, r: 24, color: '#E879F9', life: 0.24, maxLife: 0.24 });
          this._fireCastNode(node.onHit, e.x, e.y, ang, depth + 1);
        }
      }
    }
  }

  _onProjectileHit(p, e) {
    const isCrit = Math.random() < p.critChance;
    // SYNERGY 3: 冰火融化核爆 (1.65x MELT damage when Flame Orb hits a chilled enemy!)
    const isMelt = this.synergies.has('elemental_melt') && p.kind === 'flame_orb' && e.chill > 0;
    const meltMult = isMelt ? 1.65 : 1;
    const dmg = Math.round(p.damage * (isCrit ? this.player.critDmgMult : 1) * meltMult);
    const spd = Math.max(1, Math.hypot(p.vx, p.vy));
    const kbPower = p.explodeRadius > 0 ? 52 : (p.kind === 'thunder_lance' ? 42 : 28);
    const kbX = (p.vx / spd) * kbPower;
    const kbY = Math.max(-28, Math.min(-10, (p.vy / spd) * kbPower * 0.55));

    this._damageEnemy(e, dmg, isCrit || isMelt, isMelt ? '#E879F9' : p.color, kbX, kbY, isMelt ? `MELT ${dmg}!!` : null);
    audio.hit(isCrit || isMelt, this.combo);

    if (isMelt) {
      this._addShake(5.6, false);
      this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 86, color: '#E879F9', color2: '#FDE047', life: 0.3, maxLife: 0.3 });
    }

    // SYNERGY 2: 天罚雷域 (25% chance on Thunder Lance / Chain hit to strike from the sky!)
    if (this.synergies.has('sky_thunder') && (p.kind === 'thunder_lance' || p.chain > 0) && Math.random() < 0.25) {
      this._triggerSkyThunder(e.x, e.y, Math.round(p.damage * 1.2));
    }

    // Impact slash & cross-spark!
    const impactAng = Math.atan2(p.vy, p.vx) + (Math.random() - 0.5) * 0.8;
    this._pushEffect({
      type: 'slash',
      x: p.x,
      y: p.y,
      ang: impactAng,
      len: isCrit ? 42 : (p.kind === 'star_blade' ? 38 : 24),
      color: isCrit ? '#FDE047' : p.color,
      life: isCrit ? 0.22 : 0.15,
      maxLife: isCrit ? 0.22 : 0.15
    });

    if (isCrit) {
      this._addShake(3.4, false);
      this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 34, color: '#FDE047', color2: '#FFFFFF', life: 0.18, maxLife: 0.18 });
    }

    if (p.chillSec > 0) e.chill = Math.max(e.chill, p.chillSec);

    // AoE Explosion (Flame Orb = Double Fire Shockwave; Frost Prism = 6-Ray Snowflake Nova!)
    if (p.explodeRadius > 0) {
      audio.explode();
      this._addShake(p.kind === 'flame_orb' ? 5.2 : 3.8, false);
      if (p.kind === 'flame_orb') {
        this._pushEffect({ type: 'firenova', x: p.x, y: p.y, maxR: p.explodeRadius * 1.12, color: '#FB923C', color2: '#FDE047', life: 0.3, maxLife: 0.3 });
        this._spawnBurst(p.x, p.y, '#FB923C', 16, true);
        this._spawnBurst(p.x, p.y, '#FDE047', 8, true);
      } else {
        this._pushEffect({ type: 'frostnova', x: p.x, y: p.y, maxR: p.explodeRadius * 1.08, color: '#67E8F9', life: 0.32, maxLife: 0.32 });
        this._spawnBurst(p.x, p.y, '#67E8F9', 14, true);
      }

      for (const other of [...this.enemies]) {
        if (other === e || other.dead || other.entering) continue;
        const d = Math.hypot(other.x - p.x, other.y - p.y);
        if (d <= p.explodeRadius + other.r) {
          const pushAng = Math.atan2(other.y - p.y, other.x - p.x);
          this._damageEnemy(other, Math.round(dmg * 0.72), false, p.color, Math.cos(pushAng) * 38, Math.max(-22, Math.sin(pushAng) * 24));
          if (p.chillSec > 0) other.chill = Math.max(other.chill, p.chillSec);
        }
      }
    } else {
      this._spawnBurst(p.x, p.y, p.color, isCrit ? 9 : 5, p.kind === 'sakura_bolt');
    }

    // Chain Lightning Modifier (Multi-segment jagged bolt!)
    if (p.chain > 0) {
      audio.zap();
      let cur = e;
      const visited = new Set([e]);
      for (let c = 0; c < p.chain; c++) {
        const nxt = this._findNearestEnemy(cur.x, cur.y, visited, 158);
        if (!nxt) break;
        visited.add(nxt);
        this._pushEffect({ type: 'lightning', x1: cur.x, y1: cur.y, x2: nxt.x, y2: nxt.y, color: '#38BDF8', life: 0.22, maxLife: 0.22 });
        this._damageEnemy(nxt, Math.round(dmg * 0.62), false, '#38BDF8', 0, -45);
        cur = nxt;
      }
    }

    // Split Modifier (spawn glowing golden starlight darts with ribbon trails!)
    if (p.split > 0 && this.projectiles.length < MAX_PROJECTILES - 4) {
      for (let k = 0; k < p.split; k++) {
        const a = (Math.PI * 2 * k) / p.split + Math.random() * 0.35;
        this.projectiles.push({
          kind: 'sakura_bolt',
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          r: 5.5,
          color: '#FDE047',
          glow: 'rgba(253, 224, 71, 0.85)',
          damage: Math.max(8, Math.round(p.damage * 0.5)),
          critChance: 0.15,
          pierce: 0,
          homing: 6.2,
          split: 0,
          bounce: 0,
          chain: 0,
          explodeRadius: 0,
          chillSec: 0,
          boomerang: false,
          spin: 0,
          trail: [],
          maxTrail: 5,
          onHit: null,
          depth: p.depth + 1,
          hitSet: new Set([e]),
          life: 1.15
        });
      }
    }

    // MAGICRAFT ON-HIT TRIGGER!! Smart target re-acquisition (capped once per carrier projectile to keep piercing balanced!)
    if (p.onHit && p.depth < 2 && !p.triggeredOnHit) {
      p.triggeredOnHit = true;
      audio.triggerChain();
      if (this.synergies.has('arcane_engine')) {
        this.ultCharge = Math.min(100, this.ultCharge + 2.0);
      }
      this._pushEffect({ type: 'sigil', x: e.x, y: e.y, r: 30, color: '#E879F9', life: 0.26, maxLife: 0.26 });

      const nextTgt = this._findNearestEnemy(e.x, e.y, e.dead ? new Set([e]) : null, 340);
      let sx = e.x;
      let sy = e.y;
      let nextAng = Math.atan2(p.vy, p.vx);

      if (p.onHit.def.isBeam) {
        // Aim rainbow laser cleanly across nearest alive enemy (or fire from Rin's side through impact point!)
        if (nextTgt && nextTgt !== e) {
          nextAng = Math.atan2(nextTgt.y - e.y, nextTgt.x - e.x);
        } else {
          sx = this.player.x;
          sy = this.player.y - 18;
          nextAng = Math.atan2(e.y - sy, e.x - sx);
        }
        this._fireCastNode(p.onHit, sx, sy, nextAng, p.depth + 1);
      } else if (!e.dead && p.onHit.def.explodeRadius > 0) {
        // Spawn slightly behind target aimed straight into it so Flame Orb / Frost Prism ALWAYS detonates on impact!
        const backAng = Math.atan2(p.vy, p.vx);
        sx = e.x - Math.cos(backAng) * 14;
        sy = e.y - Math.sin(backAng) * 14;
        this._fireCastNode(p.onHit, sx, sy, backAng, p.depth + 1);
      } else if (nextTgt) {
        nextAng = Math.atan2(nextTgt.y - e.y, nextTgt.x - e.x);
        this._fireCastNode(p.onHit, sx, sy, nextAng, p.depth + 1);
      } else if (p.onHit.def.explodeRadius > 0) {
        // Target died and no neighbor in range: still bloom the AoE Fire/Frost Nova visibly at impact!
        const rad = p.onHit.def.explodeRadius * p.onHit.sizeMult;
        audio.explode();
        this._pushEffect({
          type: p.onHit.id === 'flame_orb' ? 'firenova' : 'frostnova',
          x: e.x, y: e.y, maxR: rad,
          color: p.onHit.def.color, color2: '#FDE047', life: 0.3, maxLife: 0.3
        });
        this._spawnBurst(e.x, e.y, p.onHit.def.color, 10, true);
      } else {
        this._fireCastNode(p.onHit, sx, sy, nextAng, p.depth + 1);
      }
    }
  }

  _fireSakuraStormRing(node) {
    this._pushEffect({ type: 'sigil', x: this.player.x, y: this.player.y, r: 44, color: '#FF6B9C', life: 0.32, maxLife: 0.32 });
    for (let k = 0; k < 8; k++) {
      if (this.projectiles.length >= MAX_PROJECTILES) break;
      const a = (Math.PI * 2 * k) / 8 + this.totalTime;
      this.projectiles.push({
        kind: 'sakura_bolt',
        x: this.player.x,
        y: this.player.y - 12,
        vx: Math.cos(a) * 540,
        vy: Math.sin(a) * 540,
        r: 8.5,
        color: '#FF6B9C',
        glow: 'rgba(255, 107, 156, 0.85)',
        damage: Math.max(7, Math.round(node.damage * 0.55 * this.player.damageMult)),
        critChance: 0.22,
        pierce: 0,
        homing: 7.5,
        split: 0,
        bounce: 0,
        chain: 0,
        explodeRadius: 0,
        chillSec: 0,
        boomerang: false,
        spin: a,
        trail: [],
        maxTrail: 6,
        onHit: null,
        depth: 2,
        hitSet: new Set(),
        life: 1.5
      });
    }
  }

  _triggerSkyThunder(tx, ty, dmg) {
    audio.skyThunder();
    this._addShake(4.8, false);
    this.beams.push({ x1: tx + (Math.random() - 0.5) * 18, y1: 0, x2: tx, y2: ty, width: 22, color: '#38BDF8', life: 0.24, maxLife: 0.24 });
    this._pushEffect({ type: 'shockwave', x: tx, y: ty, maxR: 68, color: '#38BDF8', color2: '#FFFFFF', life: 0.24, maxLife: 0.24 });
    this._spawnBurst(tx, ty, '#67E8F9', 10, true);
    for (const foe of [...this.enemies]) {
      if (foe.dead || foe.entering) continue;
      if (Math.hypot(foe.x - tx, foe.y - ty) <= 68 + foe.r) {
        this._damageEnemy(foe, dmg, true, '#38BDF8', 0, -24, `⚡${dmg}!`);
      }
    }
  }

  _activateFever(duration = 5.0, title = '⚡ ARCANE OVERDRIVE · 魔导超频！') {
    this.feverTimer = Math.max(this.feverTimer, duration);
    this.feverCooldown = duration + 18;
    this.screenFlash = 0.25;
    this.screenFlashColor = '#F472B6';
    this._addShake(4.2, true);
    audio.fever();
    this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: this.w * 0.75, color: '#FDE047', color2: '#F472B6', life: 0.42, maxLife: 0.42 });
    this.cb.onWaveBanner?.('🔥 FEVER OVERDRIVE', title);
  }

  _spawnFormation(kind, pattern = 'v') {
    const cx = 74 + Math.random() * Math.max(40, this.w - 148);
    // Keep heavy Knights as a crisp 3-unit spearhead instead of an unfair 6-Knight wall
    if (kind === 'knight') {
      const spear = [[-46, 0], [0, 34], [46, 0]];
      spear.forEach(([ox, oy], idx) => {
        this._spawnEnemy('knight', idx === 1 && this.wave >= 4 && Math.random() < 0.3);
        const e = this.enemies[this.enemies.length - 1];
        if (e) {
          e.x = Math.max(28, Math.min(this.w - 28, cx + ox));
          e.y = 26 + oy * 0.35;
          e.entryTargetY = 92 + oy;
        }
      });
      return;
    }
    if (pattern === 'v') {
      const offsets = [[-64, 0], [-32, 26], [0, 50], [32, 26], [64, 0]];
      offsets.forEach(([ox, oy], idx) => {
        const isLeaderElite = idx === 2 && this.wave >= 2 && Math.random() < 0.45;
        this._spawnEnemy(kind, isLeaderElite);
        const e = this.enemies[this.enemies.length - 1];
        if (e) {
          e.x = Math.max(24, Math.min(this.w - 24, cx + ox));
          e.y = 26 + oy * 0.35;
          e.entryTargetY = 92 + oy;
        }
      });
    } else if (pattern === 'pincer') {
      const coords = [
        [38, 0], [66, 26], [42, 52],
        [this.w - 38, 0], [this.w - 66, 26], [this.w - 42, 52]
      ];
      coords.forEach(([px, oy]) => {
        this._spawnEnemy(kind);
        const e = this.enemies[this.enemies.length - 1];
        if (e) {
          e.x = Math.max(24, Math.min(this.w - 24, px));
          e.y = 28 + oy * 0.3;
          e.entryTargetY = 94 + oy;
        }
      });
    } else {
      const n = 5;
      for (let k = 0; k < n; k++) {
        this._spawnEnemy(kind);
        const e = this.enemies[this.enemies.length - 1];
        if (e) {
          e.x = 44 + ((this.w - 88) / (n - 1)) * k;
          e.y = 28;
          e.entryTargetY = 98 + (k % 2) * 20;
        }
      }
    }
  }

  _spawnPickup(x, y, forceKind = null) {
    if (this.pickups.length >= 2) return;
    const roll = Math.random();
    const allowChest = this.wave >= 3;
    const kind = forceKind || (roll < 0.48 ? 'magnet' : roll < 0.84 ? 'frenzy' : (allowChest && roll > 0.94) ? 'chest' : 'heal');
    const meta = {
      magnet: { icon: 'icon-relic-magnet', color: '#38BDF8', label: '磁铁' },
      frenzy: { icon: 'icon-rapid',        color: '#FDE047', label: '狂暴' },
      heal:   { icon: 'icon-relic-heal',   color: '#F472B6', label: '急救' },
      chest:  { icon: 'icon-trophy',       color: '#F59E0B', label: '宝箱' }
    }[kind];
    this.pickups.push({ x, y, kind, icon: meta.icon, color: meta.color, label: meta.label, age: 0 });
  }

  _collectPickup(pk) {
    audio.pickup();
    this._pushEffect({ type: 'shockwave', x: pk.x, y: pk.y, maxR: 72, color: pk.color, color2: '#FFFFFF', life: 0.3, maxLife: 0.3 });
    if (pk.kind === 'magnet') {
      for (const g of this.gems) g.magnet = true;
      this.cb.onWaveBanner?.('🧲 STARLIGHT VORTEX', '全屏经验旋涡吸附！');
    } else if (pk.kind === 'frenzy') {
      this._activateFever(6.5, '⚡ 拾取狂暴球 · 攻速翻倍！');
    } else if (pk.kind === 'heal') {
      this.barrierHp = Math.min(this.barrierMaxHp, this.barrierHp + 25);
      this.cb.onWaveBanner?.('💖 BARRIER RESTORED', '结界耐久恢复 +25！');
    } else if (pk.kind === 'chest') {
      this.paused = true;
      audio.levelUp();
      this.cb.onLevelUp?.({ reason: '🎁 魔导黄金宝箱！免费自选强力符文' });
    }
  }

  _damageEnemy(e, dmg, isCrit, color, kbX = 0, kbY = 0, customLabel = null) {
    if (e.dead) return;
    let effectiveDmg = dmg;
    let floatLabel = customLabel;
    // Knight Arcane Front-Shield absorption + SHIELD BREAK stun payoff!
    if (e.shield > 0) {
      const absorbed = Math.round(dmg * 0.78);
      e.shield -= absorbed;
      effectiveDmg = Math.max(2, Math.round(dmg * 0.25));
      if (e.shield <= 0) {
        e.shield = 0;
        e.stunTimer = 1.25;
        floatLabel = 'BREAK!!';
        audio.explode();
        this._addShake(4.8, false);
        this._addHitstop(0.025, true);
        this._pushEffect({ type: 'shockwave', x: e.x, y: e.y, maxR: 52, color: '#38BDF8', color2: '#FDE047', life: 0.26, maxLife: 0.26 });
        this._spawnBurst(e.x, e.y, '#38BDF8', 10, true);
      }
    }
    e.hp -= effectiveDmg;
    e.flash = 1;
    e.hitSquash = 1;
    if (!e.isBoss) {
      const kbResist = e.isElite ? 0.38 : (e.shield > 0 ? 0.45 : 1);
      e.kbX = (e.kbX || 0) * 0.3 + kbX * kbResist;
      e.kbY = (e.kbY || 0) * 0.3 + kbY * kbResist;
    }
    this.dmgWindow.push({ t: this.totalTime, dmg });

    // Keep Boss & Enemy artwork 100% unobstructed: push Boss damage numbers out to left/right flanks & trim clutter!
    const showFloat = !this.clarityMode || isCrit || Boolean(floatLabel);
    if (showFloat && this.floats.length < MAX_FLOATS) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const fx = e.isBoss ? (e.x + side * (e.r + 22 + Math.random() * 14)) : (e.x + (Math.random() - 0.5) * 26);
      const fy = e.isBoss ? (e.y - 12 + (Math.random() - 0.5) * 34) : (e.y - e.r - 8);
      this.floats.push({
        x: fx,
        y: fy,
        vy: isCrit ? -66 : -42,
        text: floatLabel || (isCrit ? `${dmg}!` : `${dmg}`),
        color: floatLabel === 'BREAK!!' ? '#38BDF8' : (floatLabel ? '#F0ABFC' : (isCrit ? '#FDE047' : '#E2E8F0')),
        size: floatLabel ? 16.5 : (isCrit ? 14.5 : 11.5),
        crit: isCrit || Boolean(floatLabel),
        life: isCrit ? 0.62 : 0.44,
        maxLife: isCrit ? 0.62 : 0.44
      });
    }

    if (e.hp <= 0) {
      e.dead = true;
      this.kills += 1;
      this.killPickupCounter += 1;
      this.combo += 1;
      this.comboTimer = 3.2;
      this.comboPop = 1;

      // Auto-ignite FEVER Overdrive at 42 COMBO!!
      if (this.combo >= 42 && this.feverTimer <= 0 && this.feverCooldown <= 0) {
        this._activateFever(5.0, '⚡ 42连击达成 · 魔导超频狂热！');
      }

      // Drop battlefield pickups every 34 kills OR from slain Elites (55%)!
      if (e.isElite && Math.random() < 0.55) {
        this._spawnPickup(e.x, e.y);
      } else if (this.killPickupCounter >= 34) {
        this.killPickupCounter = 0;
        this._spawnPickup(e.x, e.y);
      }

      const comboBonus = 1 + Math.min(0.6, Math.floor(this.combo / 10) * 0.1);
      this.score += Math.round(e.scoreVal * comboBonus * (this.diff?.scoreMult || 1));
      this.ultCharge = Math.min(100, this.ultCharge + (e.isBoss ? 22 : e.isElite ? 5 : 1.0) * this.player.ultChargeMult);

      audio.kill(e.isBoss || e.isElite, this.combo);
      this._pushEffect({
        type: 'shockwave',
        x: e.x,
        y: e.y,
        maxR: e.isBoss ? 140 : (e.isElite ? 76 : 38),
        color: (e.isBoss || e.isElite) ? '#FDE047' : (color || '#F472B6'),
        color2: '#FFFFFF',
        life: e.isBoss ? 0.45 : (e.isElite ? 0.32 : 0.2),
        maxLife: e.isBoss ? 0.45 : (e.isElite ? 0.32 : 0.2)
      });
      this._spawnBurst(e.x, e.y, (e.isBoss || e.isElite) ? '#FDE047' : (color || '#F472B6'), e.isBoss ? 36 : (e.isElite ? 22 : 12), true);

      if (e.isBoss) {
        this.bossesSlain += 1;
        this.activeBoss = null;
        this._addShake(12.0, true);
        this._addHitstop(0.04, true);
        this.screenFlash = 0.35;
        this.screenFlashColor = '#FEF08A';
        for (let k = 0; k < 12; k++) {
          this.gems.push({ x: e.x + (Math.random() - 0.5) * 80, y: e.y + (Math.random() - 0.5) * 50, val: 12, magnet: true });
        }
      } else if (e.isElite) {
        this._addShake(4.5, false);
        for (let k = 0; k < 3; k++) {
          this.gems.push({ x: e.x + (Math.random() - 0.5) * 34, y: e.y + (Math.random() - 0.5) * 24, val: Math.round(e.expVal / 3), magnet: false });
        }
        // Elite Slime signature skill: splits into 2 nimble mini-slimes on death!
        if (e.kind === 'slime' && !e.isMini && this.enemies.length < 60) {
          for (const ox of [-22, 22]) {
            this._spawnEnemy('slime', false);
            const child = this.enemies[this.enemies.length - 1];
            if (child) {
              child.isMini = true;
              child.entering = false;
              child.x = Math.max(24, Math.min(this.w - 24, e.x + ox));
              child.y = e.y;
              child.hp = Math.round(child.hp * 0.48);
              child.maxHp = child.hp;
              child.r = 12;
              child.speed *= 1.25;
            }
          }
        }
      } else {
        this.gems.push({ x: e.x, y: e.y, val: e.expVal, magnet: false });
        // Imp signature skill: leaves a 0.65s orange Bomb Fuse circle if slain near Rin!
        if (e.kind === 'imp' && Math.hypot(e.x - this.player.x, e.y - this.player.y) < 190 && this.telegraphs.length < 7) {
          this.telegraphs.push({
            shape: 'circle',
            x: e.x,
            y: e.y,
            r: 58,
            timer: 0.65,
            maxTimer: 0.65,
            color: '#FB923C',
            dmg: 16
          });
        }
      }
    }
  }

  _damageBarrier(amount, source = '魔物突破学园结界') {
    if (this.defeatSeq || this.victorySeq) return;
    const dmg = Math.max(1, Math.round(amount * (this.diff?.dmgMult || 1)));
    this.barrierHp = Math.max(0, this.barrierHp - dmg);
    this.lastHitSource = source;
    this.barrierFlash = 1;
    this._addShake(8.5, true);
    this.screenFlash = 0.24;
    this.screenFlashColor = '#F43F5E';
    audio.damage();
    this._emitHud();
    if (this.barrierHp <= 0) {
      // Launch 1.25s Slow-Mo Glass Barrier Shatter Finale instead of abruptly popping result card!
      this.cutinTimer = 0;
      this.ultSequence = null;
      this.ultDomain = null;
      this.timeScale = 0.14;
      this.defeatSeq = { elapsed: 0, source };
      this._addShake(12.5, true);
      this.screenFlash = 0.78;
      this.screenFlashColor = '#F43F5E';
      audio.defeat();

      // Flying barrier shatter glass shards & 3 crimson shockwaves!
      for (const sx of [this.w * 0.2, this.w * 0.5, this.w * 0.8]) {
        this._pushEffect({ type: 'shockwave', x: sx, y: this.barrierY, maxR: 130, color: '#F43F5E', color2: '#67E8F9', life: 0.9, maxLife: 0.9, isUltimate: true });
      }
      this._pushEffect({ type: 'shockwave', x: this.player.x, y: this.player.y, maxR: this.w * 0.75, color: '#F43F5E', color2: '#FDE047', life: 0.95, maxLife: 0.95, isUltimate: true });
      for (let i = 0; i < 42; i++) {
        const px = (this.w / 42) * i + (Math.random() - 0.5) * 14;
        this.particles.push({
          x: px,
          y: this.barrierY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 240,
          vy: -120 - Math.random() * 230,
          r: 3 + Math.random() * 4,
          color: i % 3 === 0 ? '#67E8F9' : (i % 3 === 1 ? '#F43F5E' : '#FDE047'),
          shape: 'shard',
          life: 1.15,
          maxLife: 1.15
        });
      }
      this._spawnBurst(this.player.x, this.player.y, '#F43F5E', 24, true);
      this.cb.onDefeatImpact?.({ source });
    }
  }

  _gainExp(val) {
    this.exp += Math.round(val * (this.diff?.expMult || 1));
    if (this.exp >= this.expNext) {
      this.exp -= this.expNext;
      this.level += 1;
      this.expNext = Math.round(this.expNext * 1.32 + 55);
      this.paused = true;
      audio.levelUp();
      this.cb.onLevelUp?.({ reason: `✨ 魔导等级提升至 LV.${this.level}！` });
    }
  }

  _spawnEnemy(kind, forceElite = false) {
    this.spawnCounter += 1;
    const isElite = forceElite || (this.wave >= 2 && this.spawnCounter >= 12 && this.spawnCounter % 14 === 0);
    // Smooth 15-wave HP ramp with HARD SPEED CAP (+18% max across all 15 waves — never unplayably fast!)
    const ramp = Math.min(1, (this.wave - 1) / 4);
    const rawHp = this.diff?.hpMult || 1;
    const effHpMult = 1 + (rawHp - 1) * (0.24 + 0.76 * ramp);
    const scale = (1 + (this.wave - 1) * 0.38 + Math.max(0, this.wave - 8) * 0.14) * effHpMult;
    const x = 32 + Math.random() * (this.w - 64);
    const defs = {
      slime:  { hp: 92,  r: 16, speed: 68,  exp: 6,  score: 45,  dmg: 10, color: '#A855F7' },
      bat:    { hp: 70,  r: 14, speed: 94,  exp: 7,  score: 60,  dmg: 9,  color: '#EC4899' },
      knight: { hp: 335, r: 21, speed: 50,  exp: 14, score: 130, dmg: 16, color: '#60A5FA' },
      caster: { hp: 180, r: 17, speed: 58,  exp: 11, score: 105, dmg: 12, color: '#E879F9' },
      imp:    { hp: 125, r: 15, speed: 104, exp: 9,  score: 95,  dmg: 16, color: '#FB923C' }
    };
    const d = defs[kind] || defs.slime;
    const eliteHpMult = isElite ? 3.0 : 1;
    const hp = Math.round(d.hp * scale * eliteHpMult);
    const shieldMax = kind === 'knight' ? Math.round(hp * 0.4) : 0;
    const rawSpd = this.diff?.spdMult || 1;
    const effSpdMult = 1 + (rawSpd - 1) * (0.4 + 0.6 * ramp);
    this.enemies.push({
      kind,
      isElite,
      isMini: false,
      entering: true,
      entryTargetY: 88 + Math.random() * 54,
      x,
      y: 26,
      kbX: 0,
      kbY: 0,
      hitSquash: 0,
      hp,
      maxHp: hp,
      shield: shieldMax,
      maxShield: shieldMax,
      stunTimer: 0,
      windup: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      skillTimer: 1.3 + Math.random() * 1.2,
      skillIdx: 0,
      r: isElite ? Math.round(d.r * 1.28) : d.r,
      speed: d.speed * effSpdMult * (isElite ? 0.92 : 1) * (1 + Math.min(0.18, (this.wave - 1) * 0.014)),
      expVal: isElite ? d.exp * 3 : d.exp,
      scoreVal: isElite ? d.score * 3 : d.score,
      barrierDmg: isElite ? Math.round(d.dmg * 1.35) : d.dmg,
      color: isElite ? '#FDE047' : d.color,
      age: 0,
      seed: Math.random() * 6.28,
      flash: 0,
      chill: 0,
      shootTimer: 1.1 + Math.random() * 1.0,
      dead: false,
      isBoss: false
    });
  }

  _spawnBoss(bossSpec) {
    const ramp = Math.min(1, (this.wave - 1) / 4);
    const rawHp = this.diff?.hpMult || 1;
    const effHpMult = 1 + (rawHp - 1) * (0.28 + 0.72 * ramp);
    const bossHp = Math.round(bossSpec.hp * effHpMult);
    const shieldMax = bossSpec.style === 'golem' ? Math.round(bossHp * 0.25) : 0;
    const boss = {
      kind: 'boss',
      isBoss: true,
      name: bossSpec.name,
      sprite: bossSpec.sprite || 'boss-witch',
      aura: bossSpec.aura || '#F43F5E',
      major: Boolean(bossSpec.major),
      style: bossSpec.style,
      x: this.w / 2,
      y: 78,
      targetY: 168,
      kbX: 0,
      kbY: 0,
      hitSquash: 0,
      hp: bossHp,
      maxHp: bossHp,
      shield: shieldMax,
      maxShield: shieldMax,
      stunTimer: 0,
      enragedAnnounced: false,
      r: bossSpec.major ? 48 : 42,
      scoreVal: bossSpec.major ? 3500 : 1800,
      expVal: bossSpec.major ? 50 : 32,
      barrierDmg: 25,
      color: bossSpec.aura || '#F43F5E',
      age: 0,
      flash: 0,
      chill: 0,
      attackTimer: 1.5,
      attackIdx: 0,
      dead: false
    };
    this.enemies.push(boss);
    this.activeBoss = boss;
  }

  _updateBoss(b, dt) {
    if (b.y < b.targetY) {
      b.y += 78 * dt;
    } else {
      const sway = b.style === 'void' ? 0.22 : 0.28;
      b.x = this.w / 2 + Math.sin(b.age * (b.style === 'nox' ? 1.25 : 1.05)) * (this.w * sway);
    }

    const enraged = b.hp < b.maxHp * 0.5;
    if (enraged && !b.enragedAnnounced) {
      b.enragedAnnounced = true;
      audio.bossWarn();
      this._addShake(4.8, true);
      const rageNames = {
        slimeking: '⚠️ 史莱姆皇狂暴 · 暗影分裂潮！！',
        vampire: '⚠️ 绯夜伯爵觉醒 · 猩红血月！！',
        alice: '⚠️ 艾莉丝暴走 · 红月舞会！！',
        pumpkin: '⚠️ 南瓜魔王狂暴 · 爆焰狂欢！！',
        golem: '⚠️ 圣殿魔像过载 · 符文炮阵！！',
        void: '⚠️ 虚空之眼觉醒 · 次元坍缩！！',
        thunder: '⚠️ 雷霆女武神 · 天穹雷暴！！',
        reaper: '⚠️ 镰刀姬解放 · 冥界斩舞！！',
        valkyrie: '⚠️ 瓦尔基里解放圣焰 · 苍穹剑阵！！',
        frostqueen: '⚠️ 极冰女皇 · 绝对零度！！',
        seraph: '⚠️ 炽天使坠落 · 圣光裁决！！',
        twins: '⚠️ 双子星共鸣 · 日蚀极寒！！',
        dragon: '⚠️ 星界魔龙 · 苍穹吐息！！',
        chronos: '⚠️ 时空魔女 · 齿轮逆转！！',
        nox: '⚠️ 终焉魔女解放真身 · 末日咏唱！！'
      };
      this.cb.onWaveBanner?.('👑 BOSS PHASE 2', rageNames[b.style] || '⚠️ BOSS 狂暴阶段！');
      this._pushEffect({ type: 'shockwave', x: b.x, y: b.y, maxR: 130, color: b.aura || '#F43F5E', color2: '#FDE047', life: 0.42, maxLife: 0.42 });
    }

    b.attackTimer -= dt * (enraged ? 1.24 : 1);
    if (b.attackTimer > 0) return;

    b.attackTimer = enraged ? 1.45 : 1.78;
    b.attackIdx += 1;
    const bSpdMult = Math.min(1.08, this.diff?.spdMult || 1);
    // Map all 15 unique Boss archetypes to tailored signature skills & visual palettes!
    const st = b.style;

    if (st === 'slimeking') {
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const n = enraged ? 9 : 6;
        const spin = b.age;
        for (let i = 0; i < n; i++) {
          const a = spin + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * 145 * bSpdMult, vy: Math.sin(a) * 145 * bSpdMult, r: 7.5, color: '#A855F7', dmg: 11 });
        }
      } else if (phase === 2) {
        this.telegraphs.push({ shape: 'circle', x: this.player.x, y: this.player.y, r: 52, timer: 1.05, maxTimer: 1.05, color: '#A855F7', dmg: 13 });
      } else if (this.enemies.length < 16) {
        for (const ox of [-58, 58]) {
          this._spawnEnemy('slime', false);
          const s = this.enemies[this.enemies.length - 1];
          if (s) { s.entering = false; s.x = Math.max(28, Math.min(this.w - 28, b.x + ox)); s.y = b.y + 20; }
        }
      }
    } else if (st === 'vampire' || st === 'reaper') {
      const col = st === 'reaper' ? '#C084FC' : '#E11D48';
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const fan = enraged ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.24, 0, 0.24];
        for (const sp of fan) {
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(aim + sp) * 185 * bSpdMult, vy: Math.sin(aim + sp) * 185 * bSpdMult, r: 11, color: col, dmg: 14, shape: 'crescent' });
        }
      } else if (phase === 2) {
        const cx = this.player.x;
        const cy = Math.min(this.barrierY - 30, Math.max(b.y + 80, this.player.y));
        this.telegraphs.push(
          { shape: 'line', x1: cx - 180, y1: cy - 180, x2: cx + 180, y2: cy + 180, width: 26, timer: 1.02, maxTimer: 1.02, color: col, dmg: 16 },
          { shape: 'line', x1: cx + 180, y1: cy - 180, x2: cx - 180, y2: cy + 180, width: 26, timer: 1.02, maxTimer: 1.02, color: col, dmg: 16 }
        );
      } else if (this.enemies.length < 18) {
        for (const ox of [-64, 64]) {
          this._spawnEnemy('bat', false);
          const s = this.enemies[this.enemies.length - 1];
          if (s) { s.entering = false; s.x = Math.max(28, Math.min(this.w - 28, b.x + ox)); s.y = b.y + 18; }
        }
      }
    } else if (st === 'pumpkin' || st === 'dragon') {
      const col = st === 'dragon' ? '#818CF8' : '#FB923C';
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const n = enraged ? 5 : 3;
        for (let k = 0; k < n; k++) {
          this.telegraphs.push({
            shape: 'circle',
            x: k === 0 ? this.player.x : 48 + Math.random() * (this.w - 96),
            y: k === 0 ? this.player.y : this.h * 0.42 + Math.random() * (this.h * 0.36),
            r: 54, timer: 1.0 + k * 0.14, maxTimer: 1.0 + k * 0.14, color: col, dmg: 17
          });
        }
      } else if (phase === 2) {
        const n = enraged ? 12 : 9;
        const spin = b.age * 1.1;
        for (let i = 0; i < n; i++) {
          const a = spin + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * 165 * bSpdMult, vy: Math.sin(a) * 165 * bSpdMult, r: 7.5, color: col, dmg: 14 });
        }
      } else {
        const safeX = this.w * (0.28 + Math.random() * 0.44);
        this.telegraphs.push(
          { shape: 'line', x1: Math.max(36, safeX - 94), y1: b.y + 16, x2: Math.max(36, safeX - 94), y2: this.barrierY, width: 34, timer: 1.04, maxTimer: 1.04, color: col, dmg: 18 },
          { shape: 'line', x1: Math.min(this.w - 36, safeX + 94), y1: b.y + 16, x2: Math.min(this.w - 36, safeX + 94), y2: this.barrierY, width: 34, timer: 1.04, maxTimer: 1.04, color: col, dmg: 18 }
        );
      }
    } else if (st === 'golem' || st === 'thunder' || st === 'seraph') {
      const col = st === 'seraph' ? '#FDE047' : '#38BDF8';
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const lanes = [this.w * 0.18, this.w * 0.42, this.w * 0.62, this.w * 0.84];
        const safe = Math.floor(Math.random() * 4);
        lanes.forEach((lx, idx) => {
          if (idx === safe) return;
          this.telegraphs.push({ shape: 'line', x1: lx, y1: b.y + 14, x2: lx, y2: this.barrierY, width: 32, timer: 1.06, maxTimer: 1.06, color: col, dmg: 18 });
        });
      } else if (phase === 2) {
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const fan = enraged ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.24, 0, 0.24];
        for (const sp of fan) {
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(aim + sp) * 190 * bSpdMult, vy: Math.sin(aim + sp) * 190 * bSpdMult, r: 10, color: col, dmg: 14, shape: 'crescent' });
        }
      } else {
        const n = enraged ? 12 : 9;
        const spin = b.age * 0.9;
        for (let i = 0; i < n; i++) {
          const a = spin + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * 162 * bSpdMult, vy: Math.sin(a) * 162 * bSpdMult, r: 7, color: col, dmg: 14 });
        }
      }
    } else if (st === 'frostqueen' || st === 'chronos') {
      const col = st === 'chronos' ? '#FBBF24' : '#67E8F9';
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        // Rotating Clockhand / Snowflake Cross Lasers!
        const cx = this.player.x;
        const cy = Math.min(this.barrierY - 36, Math.max(b.y + 90, this.player.y));
        this.telegraphs.push(
          { shape: 'line', x1: cx, y1: b.y + 14, x2: cx, y2: this.barrierY, width: 30, timer: 1.04, maxTimer: 1.04, color: col, dmg: 18 },
          { shape: 'line', x1: 18, y1: cy, x2: this.w - 18, y2: cy, width: 28, timer: 1.04, maxTimer: 1.04, color: col, dmg: 18 }
        );
      } else if (phase === 2) {
        const n = enraged ? 12 : 8;
        const spin = b.age * 1.15;
        for (let i = 0; i < n; i++) {
          const a = spin + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * 158 * bSpdMult, vy: Math.sin(a) * 158 * bSpdMult, r: 7.5, color: col, dmg: 15 });
        }
      } else {
        const n = enraged ? 4 : 3;
        for (let k = 0; k < n; k++) {
          this.telegraphs.push({
            shape: 'circle',
            x: k === 0 ? this.player.x : 54 + Math.random() * (this.w - 108),
            y: k === 0 ? this.player.y : this.h * 0.44 + Math.random() * (this.h * 0.34),
            r: 52, timer: 1.0 + k * 0.14, maxTimer: 1.0 + k * 0.14, color: col, dmg: 17
          });
        }
      }
    } else if (st === 'alice') {
      // BOSS 1 (W3): 红月人偶师 · 艾莉丝 (X-Cross Crimson Threads + Readable Petal Spiral + Clockwork Bats!)
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const cx = this.player.x;
        const cy = Math.min(this.barrierY - 30, Math.max(b.y + 80, this.player.y));
        const span = 200;
        this.telegraphs.push(
          { shape: 'line', x1: cx - span, y1: cy - span, x2: cx + span, y2: cy + span, width: 26, timer: 1.02, maxTimer: 1.02, color: '#FB7185', dmg: 16 },
          { shape: 'line', x1: cx + span, y1: cy - span, x2: cx - span, y2: cy + span, width: 26, timer: 1.02, maxTimer: 1.02, color: '#FB7185', dmg: 16 }
        );
      } else if (phase === 2) {
        const count = enraged ? 12 : 9;
        const spin = b.age * 1.1;
        const spd = 165 * bSpdMult;
        for (let i = 0; i < count; i++) {
          const a = spin + (Math.PI * 2 * i) / count;
          this.enemyBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7, color: i % 2 === 0 ? '#FB7185' : '#FDE047', dmg: 13 });
        }
      } else {
        if (this.enemies.length < 18) {
          for (const ox of [-68, 68]) {
            this._spawnEnemy('bat', false);
            const sub = this.enemies[this.enemies.length - 1];
            if (sub) { sub.entering = false; sub.x = Math.max(28, Math.min(this.w - 28, b.x + ox)); sub.y = b.y + 18; }
          }
        }
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const spd = 195 * bSpdMult;
        for (const sp of [-0.22, 0, 0.22]) {
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(aim + sp) * spd, vy: Math.sin(aim + sp) * spd, r: 7, color: '#F472B6', dmg: 13 });
        }
      }
    } else if (b.style === 'void') {
      // BOSS 2 (W6): 深渊魔导书 · 虚空之眼 (Gravity Circles + Corridor Twin Beams + Gapped Star Ring!)
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const n = enraged ? 4 : 3;
        for (let k = 0; k < n; k++) {
          const tx = k === 0 ? this.player.x : 50 + Math.random() * (this.w - 100);
          const ty = k === 0 ? this.player.y : this.h * 0.45 + Math.random() * (this.h * 0.34);
          this.telegraphs.push({
            shape: 'circle', x: tx, y: ty, r: 54,
            timer: 1.0 + k * 0.15, maxTimer: 1.0 + k * 0.15,
            color: '#A855F7', dmg: 17
          });
        }
      } else if (phase === 2) {
        const safeX = this.w * (0.28 + Math.random() * 0.44);
        const leftX = Math.max(36, safeX - 92);
        const rightX = Math.min(this.w - 36, safeX + 92);
        this.telegraphs.push(
          { shape: 'line', x1: leftX, y1: b.y + 16, x2: leftX, y2: this.barrierY, width: 34, timer: 1.04, maxTimer: 1.04, color: '#C084FC', dmg: 18 },
          { shape: 'line', x1: rightX, y1: b.y + 16, x2: rightX, y2: this.barrierY, width: 34, timer: 1.04, maxTimer: 1.04, color: '#C084FC', dmg: 18 }
        );
      } else {
        const n = enraged ? 13 : 10;
        const gapIdx = Math.floor(Math.random() * n);
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const spd = 172 * bSpdMult;
        for (let i = 0; i < n; i++) {
          if (i === gapIdx || i === (gapIdx + 1) % n) continue;
          const a = aim + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7.5, color: '#38BDF8', dmg: 14 });
        }
      }
    } else if (b.style === 'valkyrie') {
      // BOSS 3 (W9): 绯焰星骑 · 瓦尔基里 (Fanned Crescent Sword-Waves + Plus Cross Laser + Flame Meteor Charge!)
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const spd = 190 * bSpdMult;
        const fan = enraged ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.28, 0, 0.28];
        for (const sp of fan) {
          this.enemyBullets.push({
            x: b.x, y: b.y + 16, vx: Math.cos(aim + sp) * spd, vy: Math.sin(aim + sp) * spd,
            r: 12, color: '#F59E0B', dmg: 15, shape: 'crescent'
          });
        }
      } else if (phase === 2) {
        // Horizontal + Vertical Plus-Cross Flame Lasers across Rin!
        const cx = this.player.x;
        const cy = Math.min(this.barrierY - 36, Math.max(b.y + 90, this.player.y));
        this.telegraphs.push(
          { shape: 'line', x1: cx, y1: b.y + 14, x2: cx, y2: this.barrierY, width: 32, timer: 1.02, maxTimer: 1.02, color: '#F59E0B', dmg: 18 },
          { shape: 'line', x1: 18, y1: cy, x2: this.w - 18, y2: cy, width: 30, timer: 1.02, maxTimer: 1.02, color: '#FB923C', dmg: 18 }
        );
      } else {
        if (this.enemies.length < 18) this._spawnEnemy('knight', false);
        const n = enraged ? 4 : 3;
        for (let k = 0; k < n; k++) {
          this.telegraphs.push({
            shape: 'circle',
            x: k === 0 ? this.player.x : 54 + Math.random() * (this.w - 108),
            y: k === 0 ? this.player.y : this.h * 0.44 + Math.random() * (this.h * 0.34),
            r: 52, timer: 0.98 + k * 0.14, maxTimer: 0.98 + k * 0.14,
            color: '#F59E0B', dmg: 18
          });
        }
      }
    } else if (b.style === 'twins') {
      // BOSS 4 (W12): 极霜双子星 · 露娜与索尔 (Twin-Gap Frost Ring + Solar Lanes & Orbs + Ice/Fire Dual Spiral!)
      const phase = b.attackIdx % 3;
      if (phase === 1) {
        const n = enraged ? 14 : 11;
        const aim = Math.atan2(this.player.y - b.y, this.player.x - b.x);
        const spd = 165 * bSpdMult;
        for (let i = 0; i < n; i++) {
          if (i % 5 === 0) continue; // Clear rhythmic safe alleys
          const a = aim + (Math.PI * 2 * i) / n;
          this.enemyBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7.5, color: '#38BDF8', dmg: 15 });
        }
      } else if (phase === 2) {
        const leftX = this.w * 0.22;
        const rightX = this.w * 0.78;
        this.telegraphs.push(
          { shape: 'line', x1: leftX, y1: b.y + 16, x2: leftX, y2: this.barrierY, width: 32, timer: 1.04, maxTimer: 1.04, color: '#38BDF8', dmg: 18 },
          { shape: 'line', x1: rightX, y1: b.y + 16, x2: rightX, y2: this.barrierY, width: 32, timer: 1.04, maxTimer: 1.04, color: '#FDE047', dmg: 18 },
          { shape: 'circle', x: this.player.x, y: this.player.y, r: 52, timer: 1.04, maxTimer: 1.04, color: '#FB923C', dmg: 18 }
        );
      } else {
        const spin = b.age * 1.05;
        const spd1 = 152 * bSpdMult;
        const spd2 = 192 * bSpdMult;
        for (let i = 0; i < 8; i++) {
          const a = spin + (Math.PI * 2 * i) / 8;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * spd1, vy: Math.sin(a) * spd1, r: 7, color: '#67E8F9', dmg: 14 });
        }
        for (let i = 0; i < (enraged ? 8 : 6); i++) {
          const a = -spin + (Math.PI * 2 * i) / (enraged ? 8 : 6);
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * spd2, vy: Math.sin(a) * spd2, r: 6.5, color: '#FDE047', dmg: 14 });
        }
      }
    } else {
      // BOSS 5 (W15 Finale): 终焉暗黑魔女 · 诺克斯 (Meteor Rain + 3-Lane Aurora + Touhou Flower + X-Cross!)
      const phase = b.attackIdx % 4;
      if (phase === 1) {
        const n = enraged ? 6 : 4;
        for (let k = 0; k < n; k++) {
          const tx = k === 0 ? this.player.x : 44 + Math.random() * (this.w - 88);
          const ty = k === 0 ? this.player.y : this.h * 0.42 + Math.random() * (this.h * 0.36);
          this.telegraphs.push({
            shape: 'circle', x: tx, y: ty, r: 52,
            timer: 0.98 + k * 0.14, maxTimer: 0.98 + k * 0.14,
            color: '#F43F5E', dmg: 19
          });
        }
      } else if (phase === 2) {
        const lanes = [this.w * 0.16, this.w * 0.39, this.w * 0.61, this.w * 0.84];
        const safeLane = Math.floor(Math.random() * 4);
        lanes.forEach((lx, idx) => {
          if (idx === safeLane) return;
          this.telegraphs.push({
            shape: 'line', x1: lx, y1: b.y + 14, x2: lx, y2: this.barrierY,
            width: 36, timer: 1.08, maxTimer: 1.08, color: '#F43F5E', dmg: 20
          });
        });
      } else if (phase === 3) {
        const spin = b.age * 0.95;
        const spd1 = 155 * bSpdMult;
        const spd2 = 198 * bSpdMult;
        for (let i = 0; i < 11; i++) {
          const a = spin + (Math.PI * 2 * i) / 11;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * spd1, vy: Math.sin(a) * spd1, r: 7, color: '#F472B6', dmg: 15 });
        }
        const inner = enraged ? 9 : 7;
        for (let i = 0; i < inner; i++) {
          const a = -spin + (Math.PI * 2 * i) / inner;
          this.enemyBullets.push({ x: b.x, y: b.y + 14, vx: Math.cos(a) * spd2, vy: Math.sin(a) * spd2, r: 6.5, color: '#FDE047', dmg: 15 });
        }
      } else {
        const cx = this.player.x;
        const cy = Math.min(this.barrierY - 30, Math.max(b.y + 80, this.player.y));
        const span = 215;
        this.telegraphs.push(
          { shape: 'line', x1: cx - span, y1: cy - span, x2: cx + span, y2: cy + span, width: 30, timer: 1.04, maxTimer: 1.04, color: '#F43F5E', dmg: 20 },
          { shape: 'line', x1: cx + span, y1: cy - span, x2: cx - span, y2: cy + span, width: 30, timer: 1.04, maxTimer: 1.04, color: '#F43F5E', dmg: 20 }
        );
        if (this.enemies.length < 18) {
          this._spawnEnemy(enraged ? 'imp' : 'knight', false);
        }
      }
    }
  }

  _findNearestEnemy(x, y, excludeSet = null, maxDist = Infinity) {
    let best = null;
    let bestD = maxDist;
    for (const e of this.enemies) {
      if (e.dead || e.entering || (excludeSet && excludeSet.has(e))) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  _pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  _spawnBurst(x, y, color, count = 6, streaks = false) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const a = Math.random() * Math.PI * 2;
      const spd = streaks ? (95 + Math.random() * 210) : (55 + Math.random() * 140);
      const life = 0.22 + Math.random() * 0.24;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: streaks ? (2.2 + Math.random() * 2.8) : (2 + Math.random() * 3),
        color,
        shape: streaks && i % 2 === 0 ? 'streak' : (color === '#FF6B9C' ? 'petal' : 'dot'),
        life,
        maxLife: life
      });
    }
  }

  _emitHud() {
    const sumDmg = this.dmgWindow.reduce((acc, it) => acc + it.dmg, 0);
    const dps = Math.round(sumDmg / 2);
    if (dps > this.peakDps) this.peakDps = dps;

    this.cb.onHudUpdate?.({
      wave: this.wave,
      endless: this.endless,
      score: this.score,
      hp: Math.ceil(this.barrierHp),
      maxHp: this.barrierMaxHp,
      level: this.level,
      expPct: Math.min(100, Math.round((this.exp / this.expNext) * 100)),
      dps,
      ultPct: Math.min(100, Math.floor(this.ultCharge)),
      boss: this.activeBoss ? {
        name: this.activeBoss.name,
        sprite: this.activeBoss.sprite || 'boss-witch',
        pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100))
      } : null
    });
  }

  _finishRun(victory) {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this._emitHud();
    this.cb.onRunEnd?.({
      victory,
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      peakDps: this.peakDps,
      bossesSlain: this.bossesSlain,
      canEndless: victory && !this.endless,
      source: this.lastHitSource,
      boss: this.activeBoss ? {
        name: this.activeBoss.name,
        sprite: this.activeBoss.sprite || 'boss-witch',
        pct: Math.max(0, Math.round((this.activeBoss.hp / this.activeBoss.maxHp) * 100))
      } : null
    });
  }

  /* =========================================================================
     60FPS HIGH-JUICE ANIME RENDERER (Additive Glow, Zero Heavy Blur Bottlenecks)
     ========================================================================= */
  _render() {
    const ctx = this.ctx;
    const W = this.w;
    const H = this.h;

    ctx.save();
    const rx = this.rumble > 0.25 ? (Math.random() - 0.5) * this.rumble : 0;
    const ry = this.rumble > 0.25 ? (Math.random() - 0.5) * this.rumble : 0;
    if (Math.abs(this.camX + rx) > 0.06 || Math.abs(this.camY + ry) > 0.06 || Math.abs(this.camZoom - 1) > 0.0005) {
      ctx.translate(W / 2 + this.camX + rx, H / 2 + this.camY + ry);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-W / 2, -H / 2);
    }

    // 1. Arena Background
    const arenaImg = IMG_CACHE['bg-arena'];
    if (arenaImg && arenaImg.naturalWidth > 0) {
      const scale = Math.max(W / arenaImg.naturalWidth, H / arenaImg.naturalHeight);
      const dw = arenaImg.naturalWidth * scale;
      const dh = arenaImg.naturalHeight * scale;
      ctx.drawImage(arenaImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.fillStyle = 'rgba(7, 9, 26, 0.48)';
      ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0C0E28');
      g.addColorStop(1, '#1A1642');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // Rotating subtle arcane floor ring (expands into full Astral Domain Expansion during Ultimate!)
    if (this.ultDomain) {
      this._drawUltDomain(ctx, W, H);
    } else {
      ctx.save();
      ctx.translate(W / 2, H * 0.48);
      ctx.rotate(this.totalTime * 0.16);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.16)';
      ctx.lineWidth = 2;
      const baseR = Math.min(W, H) * 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, baseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Glowing Academy Defense Barrier Line
    const barrierHot = this.barrierHp < 35 || this.barrierFlash > 0.1;
    const bGrad = ctx.createLinearGradient(0, this.barrierY - 12, 0, this.barrierY + 14);
    bGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    bGrad.addColorStop(0.5, barrierHot ? 'rgba(244, 63, 94, 0.92)' : 'rgba(56, 189, 248, 0.8)');
    bGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, this.barrierY - 12, W, 26);

    // 3. Multi-Shape Danger Telegraphs (Expanding Circles + Vertical/Diagonal Laser Lines!)
    for (const tg of this.telegraphs) {
      const progress = 1 - Math.max(0, tg.timer / (tg.maxTimer || 1.1));
      const c = tg.color || '#F43F5E';
      ctx.save();
      if (tg.shape === 'circle') {
        // Outer dashed danger boundary
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Smooth inner countdown fill showing exact detonation timing
        ctx.globalAlpha = 0.14 + progress * 0.24;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const x1 = tg.x1 ?? tg.x;
        const y1 = tg.y1 ?? tg.y;
        const x2 = tg.x2 ?? tg.x;
        const y2 = tg.y2 ?? this.barrierY;
        const w = tg.width || 30;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.16 + progress * 0.28;
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#FDA4AF';
        ctx.setLineDash([7, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. EXP Gems (glowing diamond crystals)
    for (const g of this.gems) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
      ctx.restore();
    }

    // 4b. Glowing Field Pickups (Magnet / Frenzy / Heal / Gold Chest!)
    for (const pk of this.pickups) {
      const bob = Math.sin(pk.age * 6) * 4;
      const pulse = 1 + Math.sin(pk.age * 8) * 0.1;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.scale(pulse, pulse);

      ctx.strokeStyle = pk.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();

      const pkImg = IMG_CACHE[pk.icon];
      if (pkImg && pkImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(pkImg, -17, -17, 34, 34);
        ctx.restore();
      } else {
        ctx.fillStyle = pk.color;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 11, 30, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(pk.label, 0, 29);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(pk.label, 0, 29);
      ctx.restore();
    }

    // 5. UNDERLAY PLAYER VFX LAYER (Drawn BEHIND Enemies & Bosses so every monster & Boss artwork shines unobstructed!)
    const clarityScale = this.clarityMode ? 0.42 : 1;

    // 5a. Chromatic & Rainbow Orbital Laser Beams (vivid framing behind Bosses; Ultimate beams shine at full splendor!)
    if (this.beams.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const b of this.beams) {
        const alpha = Math.max(0, b.life / b.maxLife);
        const beamFade = b.isUltimate ? 0.96 : 0.68 * clarityScale;
        ctx.save();
        ctx.globalAlpha = alpha * beamFade;
        ctx.lineCap = 'round';

        if (b.isRainbow) {
          // Prismatic Multi-Band Orbital Cannon!
          const bands = [
            { color: '#F472B6', w: 1.45 },
            { color: '#38BDF8', w: 1.05 },
            { color: '#FDE047', w: 0.62 },
            { color: '#FFFFFF', w: 0.28 }
          ];
          for (const band of bands) {
            ctx.strokeStyle = band.color;
            ctx.lineWidth = Math.max(2, b.width * band.w * (0.45 + alpha * 0.55));
            ctx.beginPath();
            ctx.moveTo(b.x1, b.y1);
            ctx.lineTo(b.x2, b.y2);
            ctx.stroke();
          }
          // Glowing Orbital Reticle at top muzzle!
          ctx.strokeStyle = '#67E8F9';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(b.x1, Math.max(22, b.y1 + 22), b.width * 0.85 * alpha, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.strokeStyle = b.color;
          ctx.lineWidth = b.width * (b.isUltimate ? 1.25 : 1.05) * alpha;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
          ctx.stroke();

          ctx.strokeStyle = b.isUltimate ? '#FDE047' : '#67E8F9';
          ctx.lineWidth = b.width * 0.55 * alpha;
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = Math.max(2, b.width * 0.24 * alpha);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // 5b. AoE Explosion Halos, Snowflakes, Ultimate Blooms/Supernovas (drawn BEHIND monsters as epic anime backdrop!)
    const fxFade = (this.effects.length > 36 ? 0.62 : 0.9) * clarityScale;
    const isTopAccent = (t) => t === 'slash' || t === 'lightning' || t === 'ult_rift' || t === 'ult_bolt' || t === 'ult_meteor';
    for (const fx of this.effects) {
      if (!isTopAccent(fx.type)) {
        this._drawEffect(ctx, fx, fx.isUltimate ? 1 : fxFade);
      }
    }

    // 5c. Player Projectiles + Translucent Ribbon Trails (behind monster silhouettes so faces never get buried!)
    const baseDenseFade = this.projectiles.length > 60 ? 0.54 : (this.projectiles.length > 28 ? 0.72 : 0.94);
    const projAlpha = this.clarityMode ? Math.min(0.38, baseDenseFade * 0.5) : baseDenseFade;
    for (const pr of this.projectiles) {
      this._drawProjectile(ctx, pr, projAlpha);
    }

    // 5d. Spark Streaks & Sakura Petals (underlay)
    const ptAlphaScale = (this.particles.length > 100 ? 0.42 : 0.62) * clarityScale;
    for (const pt of this.particles) {
      const a = Math.max(0, pt.life / (pt.maxLife || 0.3)) * ptAlphaScale;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = pt.color;
      if (pt.shape === 'streak') {
        ctx.lineWidth = Math.max(1.2, pt.r * 0.65);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - pt.vx * 0.036, pt.y - pt.vy * 0.036);
        ctx.stroke();
      } else if (pt.shape === 'petal') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 8);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 1.35, pt.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.shape === 'shard') {
        ctx.globalAlpha = Math.min(1, a * 1.85);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 11);
        ctx.beginPath();
        ctx.moveTo(0, -pt.r * 1.5);
        ctx.lineTo(pt.r * 0.9, pt.r * 0.45);
        ctx.lineTo(-pt.r * 0.85, pt.r * 1.1);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * 0.82, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. HERO ART LAYER: All 5 Enemies & 15 Codex Anime Bosses (100% crisp & unobstructed ON TOP of explosions!)
    for (const e of this.enemies) {
      this._drawEnemy(ctx, e);
    }

    // 7. Player (Shirogane Rin Chibi + Engagement Range Ring + Rotating Star Halo + Cast Recoil)
    if (this.player) {
      const p = this.player;
      // Subtle Rotating Arcane Engagement Range Ring (490px normal / 560px FEVER!)
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-this.totalTime * 0.16);
      ctx.strokeStyle = this.feverTimer > 0 ? 'rgba(253, 224, 71, 0.24)' : 'rgba(167, 139, 250, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, this.feverTimer > 0 ? 560 : 490, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(p.x, p.y + p.castRecoil);
      if (p.iFrames > 0 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.45;

      // Ground glow + rotating celestial circle
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.castFlash > 0.2 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(244, 114, 182, 0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.rotate(this.totalTime * 2.1);
      ctx.strokeStyle = this.awakeningTimer > 0 ? '#FDE047' : (p.castFlash > 0.2 ? '#FDE047' : 'rgba(244, 114, 182, 0.78)');
      ctx.lineWidth = this.awakeningTimer > 0 ? 3 : 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 12, this.awakeningTimer > 0 ? 32 : 27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Golden Starlight Invincibility Shield Dome during Ultimate Awakening!
      if (p.iFrames > 0.85) {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.fillStyle = 'rgba(253, 224, 71, 0.1)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const chibi = IMG_CACHE['rin-chibi'];
      ctx.rotate(p.tilt);
      const bob = Math.sin(this.totalTime * 6) * 2.5;
      if (chibi && chibi.naturalWidth > 0) {
        const ch = 64;
        const cw = ch * (chibi.naturalWidth / chibi.naturalHeight);
        ctx.drawImage(chibi, -cw / 2, -ch * 0.56 + bob, cw, ch);
      } else {
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(0, bob, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7b. Razor-Thin Impact Accents + Crisp Ultimate Rifts/Sky Bolts/Comets (dramatic strikes without burying Boss faces!)
    const accentFade = (this.effects.length > 36 ? 0.52 : 0.72) * clarityScale;
    for (const fx of this.effects) {
      if (isTopAccent(fx.type)) {
        this._drawEffect(ctx, fx, fx.isUltimate ? 1 : accentFade);
      }
    }

    // 8. Enemy Bullets (Crisp Orbs + Knight Crescent Sword-Waves!)
    for (const b of this.enemyBullets) {
      ctx.save();
      if (b.shape === 'crescent') {
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.strokeStyle = b.color || '#38BDF8';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-4, 0, b.r * 1.25, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Bouncy Crit / Damage Numbers
    ctx.textAlign = 'center';
    for (const f of this.floats) {
      const progress = 1 - f.life / (f.maxLife || 0.55);
      const scale = f.crit ? (progress < 0.2 ? 1.45 - progress * 2 : 1.05) : 1;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2.4));
      ctx.font = `900 ${f.size}px monospace`;
      ctx.strokeStyle = 'rgba(9, 11, 30, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    // 10. Live Kill-Streak COMBO Fever Badge (Top-Right Canvas Overlay!)
    if (this.combo >= 3) {
      const popScale = 1 + this.comboPop * 0.26;
      const fever = this.combo >= 25 ? '#FDE047' : (this.combo >= 12 ? '#F472B6' : '#67E8F9');
      const hasUltPill = Boolean(this.ultDomain && this.ultDomain.elapsed > 1.32);
      const comboY = this.activeBoss ? (hasUltPill ? 186 : 152) : (hasUltPill ? 136 : 92);
      ctx.save();
      ctx.translate(W - 18, comboY);
      ctx.scale(popScale, popScale);
      ctx.textAlign = 'right';
      ctx.font = '900 24px monospace';
      ctx.strokeStyle = 'rgba(9, 11, 30, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(`${this.combo} COMBO`, 0, 0);
      ctx.fillStyle = fever;
      ctx.fillText(`${this.combo} COMBO`, 0, 0);
      ctx.font = '900 10px sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(this.combo >= 25 ? '🔥 魔导狂热 +60%积分!' : '✦ 连击加速中', 0, 14);
      ctx.restore();
    }

    // 10b. FEVER OVERDRIVE Screen-Edge Glowing Neon Aura!
    if (this.feverTimer > 0) {
      const pulse = 0.45 + Math.sin(this.totalTime * 14) * 0.25;
      ctx.save();
      ctx.strokeStyle = `rgba(253, 224, 71, ${pulse})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.strokeStyle = `rgba(244, 114, 182, ${pulse * 0.9})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(11, 11, W - 22, H - 22);
      ctx.font = '900 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDE047';
      ctx.fillText(`🔥 OVERDRIVE FEVER · ${this.feverTimer.toFixed(1)}s 🔥`, W / 2, 74);
      ctx.restore();
    }

    // 10c. Ultimate Domain Cinema Framing & Live Active Ultimate Tag (keeps player aware during Act II!)
    if (this.ultDomain && this.ultDomain.elapsed > 1.32) {
      const dom = this.ultDomain;
      const fadeIn = Math.min(1, (dom.elapsed - 1.32) / 0.22);
      const fadeOut = Math.min(1, dom.life / 0.45);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
      ctx.save();
      ctx.globalAlpha = alpha;
      // Sleek Neon Side Vignette Borders
      ctx.strokeStyle = dom.color;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
      ctx.strokeStyle = dom.color2;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      // Floating Glowing Active Ultimate Pill right underneath top HUD / Boss HUD!
      const tagY = this.activeBoss ? 142 : 84;
      const pillW = Math.min(W - 36, 250);
      const pillX = (W - pillW) / 2;
      ctx.fillStyle = 'rgba(10, 8, 30, 0.82)';
      ctx.strokeStyle = dom.color2;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pillX, tagY, pillW, 24, 999);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(`✦ 奥义解放 · ${dom.shortName} ✦`, W / 2, tagY + 16);
      ctx.restore();
    }

    // 10d. Defeat Shatter Cracks & Crimson Edge Pulse!
    if (this.defeatSeq) {
      const t = Math.min(1, this.defeatSeq.elapsed / 0.45);
      ctx.save();
      // Deep crimson crisis vignette
      ctx.fillStyle = `rgba(127, 29, 29, ${0.28 * t})`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.9 * t})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, W - 8, H - 8);

      // Glowing Jagged Barrier Crack Fissures along barrierY
      ctx.strokeStyle = '#FECDD3';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const segs = 12;
      for (let k = 0; k <= segs; k++) {
        const cx = (W / segs) * k;
        const cy = this.barrierY + ((k % 2 === 0 ? -1 : 1) * (8 + (k % 3) * 5)) * t;
        if (k === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Center Slow-Mo Alert Stamp
      ctx.globalAlpha = t;
      ctx.textAlign = 'center';
      ctx.font = '900 28px sans-serif';
      ctx.strokeStyle = 'rgba(15, 5, 18, 0.95)';
      ctx.lineWidth = 5;
      ctx.strokeText('结界崩碎', W / 2, H * 0.46);
      ctx.fillStyle = '#FDA4AF';
      ctx.fillText('结界崩碎', W / 2, H * 0.46);
      ctx.restore();
    }

    // 11. Subtle Screen Flash (Ultimate / Boss Kill / Damage — gentle, never blinding!)
    if (this.screenFlash > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.screenFlash * 0.22;
      ctx.fillStyle = this.screenFlashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawUltDomain(ctx, W, H) {
    const dom = this.ultDomain;
    if (!dom) return;
    const enter = Math.min(1, dom.elapsed / 0.26);
    const exit = Math.min(1, dom.life / 0.55);
    const a = Math.max(0, Math.min(enter, exit));
    const cx = W * 0.5;
    const cy = H * 0.44;
    const baseR = Math.min(W, H) * (0.38 + enter * 0.06);

    ctx.save();
    // 1. Astral Reality-Shift Darkened Backdrop (makes Ultimate colors POP like anime cinema!)
    ctx.globalAlpha = a * 0.62;
    const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, dom.color);
    bgGrad.addColorStop(0.45, 'rgba(18, 10, 44, 0.78)');
    bgGrad.addColorStop(1, 'rgba(4, 4, 18, 0.92)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 2. Twin Counter-Rotating Sacred Magic Circles!
    ctx.globalAlpha = a * 0.85;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(dom.elapsed * 0.65);

    ctx.strokeStyle = dom.color;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.92, 0, Math.PI * 2);
    ctx.stroke();

    // 12 Arcane Clockwork Rune Ticks around outer ring
    for (let k = 0; k < 12; k++) {
      const ang = (Math.PI * 2 * k) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * baseR * 0.86, Math.sin(ang) * baseR * 0.86);
      ctx.lineTo(Math.cos(ang) * baseR * 1.04, Math.sin(ang) * baseR * 1.04);
      ctx.stroke();
    }

    // 6-Point Starlight Hexagram
    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 2.4;
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const ang = t * (Math.PI / 3) + k * ((Math.PI * 2) / 3);
        const px = Math.cos(ang) * baseR * 0.9;
        const py = Math.sin(ang) * baseR * 0.9;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // Counter-Rotating Inner Geometric Mandala
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-dom.elapsed * 1.15);
    ctx.strokeStyle = dom.color;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#FFFFFF';
    ctx.globalAlpha = a * 0.55;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (Math.PI / 4) * k;
      const rr = k % 2 === 0 ? baseR * 0.52 : baseR * 0.24;
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 3. Ambient Theme Starfield / Petal / Storm Motes drifting around periphery!
    ctx.globalAlpha = a * 0.65;
    for (let i = 0; i < 16; i++) {
      const seed = i * 1.618;
      const px = ((seed * 193 + dom.elapsed * (i % 2 ? 32 : -26)) % W + W) % W;
      const py = ((seed * 311 + dom.elapsed * (42 + (i % 4) * 16)) % (H - 80) + (H - 80)) % (H - 80);
      const sz = 2.5 + (i % 3) * 1.6;
      ctx.fillStyle = i % 2 === 0 ? dom.color : dom.color2;
      ctx.beginPath();
      if (dom.id === 'sakura') {
        ctx.ellipse(px, py, sz * 1.6, sz * 0.75, dom.elapsed * 3 + seed, 0, Math.PI * 2);
      } else {
        ctx.arc(px, py, sz, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  _drawProjectile(ctx, pr, alphaScale = 1) {
    // 1. Sleek Translucent Ribbon Trail (clean, low-glare)
    if (pr.trail.length >= 2) {
      for (let i = 1; i < pr.trail.length; i++) {
        const ratio = i / pr.trail.length;
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = ratio * 0.28 * alphaScale;
        ctx.lineWidth = Math.max(1.2, pr.r * 0.82 * ratio);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pr.trail[i - 1].x, pr.trail[i - 1].y);
        ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.globalAlpha = alphaScale;
    ctx.translate(pr.x, pr.y);

    if (pr.kind === 'sakura_bolt') {
      // Crisp Jewel-Pink 5-Petal Anime Sakura Blossom (clear silhouette, zero white washout!)
      ctx.rotate(pr.spin);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      for (let k = 0; k < 5; k++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * k) / 5);
        ctx.fillStyle = pr.color;
        ctx.strokeStyle = 'rgba(131, 24, 67, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, -pr.r * 0.62, pr.r * 0.36, pr.r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#FCE7F3';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'thunder_lance') {
      // Sleek Sharp Plasma Spear!
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 0, pr.r * 2.1, pr.r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0EA5E9';
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pr.r * 2.2, 0);
      ctx.lineTo(-pr.r * 1.45, -pr.r * 0.65);
      ctx.lineTo(-pr.r * 0.7, 0);
      ctx.lineTo(-pr.r * 1.45, pr.r * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(pr.r * 1.65, 0);
      ctx.lineTo(-pr.r * 0.9, -pr.r * 0.22);
      ctx.lineTo(-pr.r * 0.9, pr.r * 0.22);
      ctx.closePath();
      ctx.fill();
    } else if (pr.kind === 'flame_orb') {
      // Crisp 3-Tone Crimson-Amber Fire Meteor!
      const pulse = 1 + Math.sin(pr.spin * 1.5) * 0.08;
      ctx.fillStyle = 'rgba(234, 88, 12, 0.24)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.32 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.98, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'frost_prism') {
      // Faceted 6-Point Sapphire Ice Crystal (sharp lines, zero pale cyan disc blob!)
      ctx.rotate(pr.spin * 0.8);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.05, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k++) {
        const a = (Math.PI / 3) * k;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * pr.r * 1.15, -Math.sin(a) * pr.r * 1.15);
        ctx.lineTo(Math.cos(a) * pr.r * 1.15, Math.sin(a) * pr.r * 1.15);
        ctx.stroke();
      }
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === 'star_blade') {
      // Crisp Violet-Gold Starlight Shuriken!
      ctx.rotate(pr.spin);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 1.15, 0, Math.PI * 1.35);
      ctx.stroke();

      ctx.fillStyle = '#A855F7';
      ctx.strokeStyle = '#F5D0FE';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI / 2) * k;
        ctx.lineTo(Math.cos(a) * pr.r * 1.32, Math.sin(a) * pr.r * 1.32);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * pr.r * 0.38, Math.sin(a + Math.PI / 4) * pr.r * 0.38);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5D0FE';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FCE7F3';
      ctx.beginPath();
      ctx.arc(0, 0, pr.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawEffect(ctx, fx, alphaScale = 1) {
    const t = 1 - Math.max(0, fx.life / fx.maxLife);
    const alpha = Math.max(0, fx.life / fx.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * 0.82 * alphaScale;

    if (fx.type === 'slash') {
      // Razor-sharp Anime Diagonal Impact Slash!
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.ang);
      const len = fx.len * (0.6 + t * 0.5);
      const thick = Math.max(1.2, 4.2 * alpha);

      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.quadraticCurveTo(0, -thick * 1.2, len, 0);
      ctx.quadraticCurveTo(0, thick * 1.2, -len, 0);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-len * 0.65, 0);
      ctx.quadraticCurveTo(0, -thick * 0.4, len * 0.65, 0);
      ctx.quadraticCurveTo(0, thick * 0.4, -len * 0.65, 0);
      ctx.fill();
    } else if (fx.type === 'muzzle') {
      // Subtle 4-point Wand Casting Spark (compact & clean)
      ctx.globalAlpha = alpha * 0.52;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(fx.ang);
      const r = fx.r * (0.45 + t * 0.45);
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI / 2) * k;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.22, Math.sin(a + Math.PI / 4) * r * 0.22);
      }
      ctx.closePath();
      ctx.fill();
    } else if (fx.type === 'shockwave') {
      const r = fx.maxR * (0.28 + t * 0.8);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = Math.max(1.2, 4 * alpha);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#FEF08A';
      ctx.lineWidth = Math.max(0.8, 1.8 * alpha);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'firenova') {
      // Crisp Concentric Fire Shockwave Rings (skips expensive radial gradient during dense storms for silky 60fps!)
      const r = fx.maxR * (0.28 + t * 0.8);
      if (this.effects.length < 26) {
        const grad = ctx.createRadialGradient(fx.x, fx.y, r * 0.2, fx.x, fx.y, r);
        grad.addColorStop(0, `rgba(253, 224, 71, ${alpha * 0.26})`);
        grad.addColorStop(0.65, `rgba(251, 146, 60, ${alpha * 0.24})`);
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = `rgba(251, 146, 60, ${alpha * 0.16})`;
      }
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 3.2 * alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.6 * alpha;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'frostnova') {
      // Geometric 6-Ray Crystalline Snowflake Burst (delicate icy glass sheen)
      const r = fx.maxR * (0.3 + t * 0.75);
      ctx.translate(fx.x, fx.y);
      ctx.rotate(t * 0.6);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.14})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'sigil') {
      // Magicraft On-Hit Trigger Rotating Arcane Rune Circle!
      const r = fx.r * (0.68 + t * 0.55);
      ctx.translate(fx.x, fx.y);
      ctx.rotate(t * 3.4);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI / 2) * k;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (fx.type === 'lightning') {
      // Crisp Jagged Electric Arc!
      const segs = 5;
      const pts = [];
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jx = (s > 0 && s < segs) ? (Math.random() - 0.5) * 24 : 0;
        const jy = (s > 0 && s < segs) ? (Math.random() - 0.5) * 24 : 0;
        pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jx, y: fx.y1 + (fx.y2 - fx.y1) * f + jy });
      }
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 4.2 * alpha;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.6 * alpha;
      ctx.stroke();
    } else if (fx.type === 'ult_bloom') {
      // Colossal 5-Petal Anime Sakura Mandala Bloom!
      const r = fx.maxR * (0.22 + Math.pow(t, 0.55) * 0.85);
      ctx.globalAlpha = alpha * 0.92;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(t * 0.85);
      for (let k = 0; k < 5; k++) {
        ctx.save();
        ctx.rotate((Math.PI * 2 * k) / 5);
        ctx.fillStyle = 'rgba(255, 107, 156, 0.24)';
        ctx.strokeStyle = fx.color || '#FF6B9C';
        ctx.lineWidth = Math.max(1.8, 4.5 * alpha);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.48, r * 0.28, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = fx.color2 || '#FDE047';
        ctx.lineWidth = Math.max(1, 2 * alpha);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.44, r * 0.14, r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = 2.8 * alpha;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fx.type === 'ult_rift') {
      // Full-Screen Razor Anime Sword-Slash Rift!
      const mx = (fx.x1 + fx.x2) * 0.5;
      const my = (fx.y1 + fx.y2) * 0.5;
      const ang = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
      const halfLen = Math.hypot(fx.x2 - fx.x1, fx.y2 - fx.y1) * 0.5 * Math.min(1, 0.35 + t * 2.6);
      const thick = (fx.width || 18) * Math.pow(alpha, 0.7);
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.translate(mx, my);
      ctx.rotate(ang);

      ctx.fillStyle = fx.color || '#FF6B9C';
      ctx.beginPath();
      ctx.moveTo(-halfLen, 0);
      ctx.quadraticCurveTo(0, -thick, halfLen, 0);
      ctx.quadraticCurveTo(0, thick, -halfLen, 0);
      ctx.fill();

      ctx.fillStyle = fx.color2 || '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-halfLen * 0.9, 0);
      ctx.quadraticCurveTo(0, -thick * 0.52, halfLen * 0.9, 0);
      ctx.quadraticCurveTo(0, thick * 0.52, -halfLen * 0.9, 0);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-halfLen * 0.78, 0);
      ctx.quadraticCurveTo(0, -Math.max(1.5, thick * 0.22), halfLen * 0.78, 0);
      ctx.quadraticCurveTo(0, Math.max(1.5, thick * 0.22), -halfLen * 0.78, 0);
      ctx.fill();
    } else if (fx.type === 'ult_bolt') {
      // Colossal Jagged Anime Sky Lightning Pillar + Branching Sub-Forks!
      const segs = 9;
      const pts = [];
      const w = (fx.width || 18) * (0.45 + alpha * 0.55);
      for (let s = 0; s <= segs; s++) {
        const f = s / segs;
        const jitter = (s > 0 && s < segs) ? (Math.sin(s * 17.3 + this.totalTime * 42) * w * 1.25) : 0;
        pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jitter, y: fx.y1 + (fx.y2 - fx.y1) * f });
      }
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.strokeStyle = fx.color || '#38BDF8';
      ctx.lineWidth = w * 1.4;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = w * 0.65;
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2.5, w * 0.28);
      ctx.stroke();

      // 2 Branching Side-Forks for unmistakable thunderbolt silhouette!
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = Math.max(2, w * 0.26);
      for (const idx of [3, 6]) {
        const bp = pts[idx];
        const side = idx === 3 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(bp.x, bp.y);
        ctx.lineTo(bp.x + side * (32 + w), bp.y + 38);
        ctx.lineTo(bp.x + side * (54 + w), bp.y + 76);
        ctx.stroke();
      }
      // Blazing Impact Starburst at strike point
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(fx.x2, fx.y2, w * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'ult_icefield') {
      // Giant Rotating Crystalline 6-Arm Frost Snowflake Mandala!
      const r = fx.maxR * (0.25 + Math.pow(t, 0.5) * 0.82);
      ctx.globalAlpha = alpha * 0.92;
      ctx.translate(fx.x, fx.y);
      ctx.rotate(t * 0.45);
      ctx.fillStyle = `rgba(56, 189, 248, ${alpha * 0.16})`;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(2, 4.5 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((Math.PI / 3) * k);
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = Math.max(1.8, 3.6 * alpha);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r, 0);
        // Crystal barbs along each arm
        ctx.moveTo(r * 0.45, 0);
        ctx.lineTo(r * 0.62, -r * 0.14);
        ctx.moveTo(r * 0.45, 0);
        ctx.lineTo(r * 0.62, r * 0.14);
        ctx.moveTo(r * 0.72, 0);
        ctx.lineTo(r * 0.86, -r * 0.11);
        ctx.moveTo(r * 0.72, 0);
        ctx.lineTo(r * 0.86, r * 0.11);
        ctx.stroke();
        ctx.restore();
      }
    } else if (fx.type === 'ult_meteor') {
      // Blazing Diagonal Crimson-Gold Comet Streak!
      const headT = Math.min(1, t * 2.2);
      const hx = fx.x1 + (fx.x2 - fx.x1) * headT;
      const hy = fx.y1 + (fx.y2 - fx.y1) * headT;
      const tailT = Math.max(0, headT - 0.55);
      const tx = fx.x1 + (fx.x2 - fx.x1) * tailT;
      const ty = fx.y1 + (fx.y2 - fx.y1) * tailT;
      ctx.globalAlpha = Math.min(1, alpha * 1.15);
      ctx.lineCap = 'round';
      ctx.strokeStyle = fx.color || '#FB923C';
      ctx.lineWidth = 18 * alpha;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 8 * alpha;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(hx, hy, 11 * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (fx.type === 'ult_supernova') {
      // Colossal Frost-Flame Eclipse Supernova with Triple Concentric Rings & 8 Starburst Rays!
      const r = fx.maxR * (0.18 + Math.pow(t, 0.52) * 0.88);
      ctx.globalAlpha = alpha * 0.96;
      ctx.translate(fx.x, fx.y);

      const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.45})`);
      grad.addColorStop(0.35, `rgba(232, 121, 249, ${alpha * 0.34})`);
      grad.addColorStop(0.7, `rgba(251, 146, 60, ${alpha * 0.22})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // 8 Radial Starlight Flare Rays
      ctx.save();
      ctx.rotate(t * 0.9);
      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.rotate((Math.PI / 4) * k);
        ctx.fillStyle = k % 2 === 0 ? (fx.color2 || '#E879F9') : '#FDE047';
        ctx.beginPath();
        ctx.moveTo(0, -4 * alpha);
        ctx.lineTo(r * 1.05, 0);
        ctx.lineTo(0, 4 * alpha);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Triple Chromatic Shockwave Rings
      ctx.strokeStyle = fx.color || '#FB923C';
      ctx.lineWidth = Math.max(2, 5.5 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = fx.color2 || '#E879F9';
      ctx.lineWidth = Math.max(1.6, 3.6 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = Math.max(1.2, 2.4 * alpha);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawEnemy(ctx, e) {
    ctx.save();
    // Crisp local hit shudder (subtle on Bosses so their cel-shaded anime face stays razor-sharp!)
    const jMag = e.hitSquash > 0.14 ? e.hitSquash * (e.isBoss ? 3.4 : 4.2) : 0;
    const jx = jMag ? (Math.random() - 0.5) * jMag : 0;
    const jy = jMag ? (Math.random() - 0.5) * jMag : 0;
    ctx.translate(e.x + jx, e.y + jy);
    if (e.entering) {
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, e.r + 6, (e.r + 6) * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (e.isBoss) {
      const hover = Math.sin(e.age * 3) * 5;
      const sqX = 1 + e.hitSquash * 0.14;
      const sqY = 1 - e.hitSquash * 0.1;

      ctx.strokeStyle = e.flash > 0 ? '#FFFFFF' : (e.aura || 'rgba(244, 63, 94, 0.72)');
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, hover, e.r + 12, 0, Math.PI * 2);
      ctx.stroke();

      const bossImg = IMG_CACHE[e.sprite] || IMG_CACHE['boss-witch'];
      if (bossImg && bossImg.naturalWidth > 0) {
        const bh = e.major ? 148 : 136;
        const bw = bh * (bossImg.naturalWidth / bossImg.naturalHeight);
        ctx.save();
        ctx.translate(0, hover);
        ctx.scale(sqX, sqY);
        ctx.drawImage(bossImg, -bw / 2, -bh * 0.52, bw, bh);
        if (e.flash > 0.25) {
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.min(0.24, e.flash * 0.24);
          ctx.drawImage(bossImg, -bw / 2, -bh * 0.52, bw, bh);
        }
        ctx.restore();
      } else {
        ctx.fillStyle = e.flash > 0 ? '#FFF' : (e.aura || '#9F1239');
        ctx.beginPath();
        ctx.arc(0, hover, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (e.shield > 0 && e.maxShield > 0) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, hover, e.r + 18, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const sprite = IMG_CACHE[`enemy-${e.kind}`];
    if (sprite && sprite.naturalWidth > 0) {
      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, e.r * 0.92, e.r * 0.95, e.r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hexagonal Frozen Ice-Cage aura when chilled!
      if (e.chill > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.92)';
        ctx.fillStyle = 'rgba(103, 232, 249, 0.18)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k + e.age;
          const px = Math.cos(a) * (e.r + 8);
          const py = Math.sin(a) * (e.r + 8);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Golden Rotating Elite Vanguard Aura!
      if (e.isElite) {
        ctx.save();
        ctx.rotate(e.age * 2.4);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const sizeMap = { slime: 46, bat: 52, knight: 58, caster: 54, imp: 48 };
      const drawSize = (sizeMap[e.kind] || 48) * (e.isElite ? 1.32 : 1);
      let sx = 1 + e.hitSquash * 0.24;
      let sy = 1 - e.hitSquash * 0.18;
      let bobY = 0;
      let rot = 0;

      if (e.kind === 'slime') {
        const w = Math.sin(e.age * 8.5 + e.seed);
        sx *= 1 + w * 0.09;
        sy *= 1 - w * 0.09;
        bobY = -Math.abs(w) * 3;
      } else if (e.kind === 'bat') {
        bobY = Math.sin(e.age * 14 + e.seed) * 4.5;
        rot = Math.cos(e.age * 4.5 + e.seed) * 0.12;
      } else if (e.kind === 'knight') {
        rot = Math.sin(e.age * 6.5 + e.seed) * 0.07;
        bobY = -Math.abs(Math.sin(e.age * 6.5 + e.seed)) * 2.5;
      } else if (e.kind === 'caster') {
        bobY = Math.sin(e.age * 4.2 + e.seed) * 4;
        rot = Math.sin(e.age * 2.8 + e.seed) * 0.08;
      } else {
        bobY = -Math.abs(Math.sin(e.age * 11 + e.seed)) * 5;
        rot = Math.sin(e.age * 11 + e.seed) * 0.1;
      }

      ctx.save();
      ctx.translate(0, bobY);
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);

      if (e.flash > 0.15) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = Math.min(0.45, e.flash * 0.45);
        ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = e.flash > 0.2 ? '#FFFFFF' : e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Knight Curved Arcane Front-Shield visual!
    if (e.shield > 0) {
      ctx.save();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2, e.r + 7, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Bat Crimson '!' Swoop-Dash Lock-On Telegraph!
    if (e.windup > 0) {
      ctx.save();
      ctx.font = '900 18px monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(9, 11, 30, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.strokeText('!', 0, -e.r - 12);
      ctx.fillStyle = '#F43F5E';
      ctx.fillText('!', 0, -e.r - 12);
      ctx.restore();
    }

    // Shield-Break Stun Stars!
    if (e.stunTimer > 0) {
      ctx.save();
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDE047';
      ctx.fillText('✦ 破防 ✦', 0, -e.r - 20);
      ctx.restore();
    }

    // Crisp HP & Shield Bars
    if (e.isElite || e.hp < e.maxHp || e.shield > 0) {
      const bw = Math.max(e.isElite ? 44 : 32, e.r * 2.15);
      const bh = e.isElite ? 6 : 4.5;
      const barY = -Math.max(26, e.r + 12);
      ctx.fillStyle = 'rgba(0,0,0,0.78)';
      ctx.fillRect(-bw / 2, barY, bw, bh);
      ctx.fillStyle = e.flash > 0.3 ? '#FEF08A' : (e.isElite ? '#F59E0B' : '#F43F5E');
      ctx.fillRect(-bw / 2, barY, bw * Math.max(0, e.hp / e.maxHp), bh);
      if (e.isElite) {
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1;
        ctx.strokeRect(-bw / 2, barY, bw, bh);
      }
      if (e.shield > 0 && e.maxShield > 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(-bw / 2, barY - 4.5, bw, 3.5);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-bw / 2, barY - 4.5, bw * Math.max(0, e.shield / e.maxShield), 3.5);
      }
    }
    ctx.restore();
  }
}
