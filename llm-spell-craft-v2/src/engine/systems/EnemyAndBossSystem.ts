import { WAVE_CONFIGS, MOB_DEFS } from '@/data/waves';
import { audio } from '@/services/audio/AudioEngine';
import type { BossSpec, MobId, WaveConfig } from '@/types';
import type { BattleEngineHost, BattleEntity } from '../types';

export function getWaveSpec(_eng: BattleEngineHost, wNum: number): WaveConfig {
  if (wNum <= WAVE_CONFIGS.length) return WAVE_CONFIGS[wNum - 1];
  const loopIdx = (wNum - 1) % WAVE_CONFIGS.length;
  const cycle = Math.floor((wNum - 1) / WAVE_CONFIGS.length);
  const tpl = WAVE_CONFIGS[loopIdx];
  const extraWaves = wNum - WAVE_CONFIGS.length;
  const finalStageHp = WAVE_CONFIGS[WAVE_CONFIGS.length - 1].boss.hp;
  return {
    name: `无尽 W.${wNum} · ${tpl.boss.short}`,
    duration: 6,
    rate: Math.max(0.28, tpl.rate * Math.pow(0.86, cycle)),
    types: Object.keys(MOB_DEFS) as MobId[],
    cacheRaid: wNum % 3 === 0,
    boss: {
      ...tpl.boss,
      name: `深渊觉醒 · ${tpl.boss.name}`,
      hp: Math.round(finalStageHp * Math.pow(1.22, extraWaves)),
      major: wNum % 3 === 0,
    },
  };
}

export function announceWave(eng: BattleEngineHost, wNum: number): void {
  const spec = eng._getWaveSpec(wNum);
  const sub = eng.endless
    ? `ENDLESS STAGE ${wNum}`
    : `STAGE ${String(wNum).padStart(2, '0')} / ${WAVE_CONFIGS.length}`;
  eng.cb.onWaveBanner?.(sub, spec.name);
}

export function spawnFormation(eng: BattleEngineHost, kind: MobId, pattern = 'v'): void {
  const n = kind === 'ratelimit' || kind === 'quant' ? 3 : 5;
  const baseX = 72 + Math.random() * Math.max(40, eng.w - 144);
  const hudClear = eng._hudBottomY();
  const entryBase = eng.activeBoss ? Math.max(146, hudClear + 22) : Math.max(116, hudClear + 20);
  for (let i = 0; i < n; i++) {
    const eliteChance = eng.wave <= 9 ? 0.48 : 0.45;
    const isLeaderElite =
      pattern === 'v' && i === Math.floor(n / 2) && eng.wave >= 2 && Math.random() < eliteChance;
    const prevLen = eng.enemies.length;
    const ret = eng._spawnEnemy(kind, false, isLeaderElite) as unknown as BattleEntity | undefined;
    const e = ret ?? (eng.enemies.length > prevLen ? eng.enemies[eng.enemies.length - 1] : null);
    if (!e) continue;
    const offset = i - (n - 1) / 2;
    if (pattern === 'v') {
      e.x = Math.max(26, Math.min(eng.w - 26, baseX + offset * 38));
      e.y = 22 + Math.abs(offset) * 10;
      e.entryTargetY = entryBase + (2 - Math.abs(offset)) * 22;
    } else if (pattern === 'row') {
      e.x = Math.max(28, Math.min(eng.w - 28, ((i + 0.5) / n) * eng.w));
      e.y = 22;
      e.entryTargetY = entryBase + (i % 2) * 18;
    } else {
      e.x = i % 2 === 0 ? 38 + i * 12 : eng.w - 38 - i * 12;
      e.y = 22 + i * 8;
      e.entryTargetY = entryBase + i * 16;
    }
  }
}

export function spawnEnemy(
  eng: BattleEngineHost,
  kind: MobId,
  skipHpRamp = false,
  isElite = false,
): BattleEntity {
  const def = MOB_DEFS[kind] || MOB_DEFS.hallucination;
  const ramp = Math.min(1, (eng.wave - 1) / 4);
  const rawHp = eng.diff?.hpMult || 1;
  const effHpMult = 1 + (rawHp - 1) * (0.38 + 0.62 * ramp);
  // W.01-W.06 brisk & accessible hook; W.07-W.16 smooth progressive escalation!
  const earlyHpBoost = eng.wave <= 6 ? 1.14 - (eng.wave - 1) * 0.02 : 1;
  const lateTier = Math.max(0, eng.wave - 6);
  const lateBandHpBoost = lateTier > 0 ? Math.pow(1.055, lateTier) : 1;
  const earlySpdBoost = eng.wave <= 6 ? 1.0 : 1 + Math.min(0.15, lateTier * 0.015);
  const midPower = eng.wave > 3 ? Math.pow(1.33, Math.min(7, eng.wave - 3)) : 1;
  const lateTaper = eng.wave > 10 ? Math.pow(1.25, eng.wave - 10) : 1;
  const waveScale = skipHpRamp
    ? 1
    : (1 + Math.min(2, eng.wave - 1) * 0.36) *
      midPower *
      lateTaper *
      earlyHpBoost *
      lateBandHpBoost *
      effHpMult;
  const eliteMult = isElite ? (eng.wave >= 11 ? 3.25 : 3.0) : 1;
  const rawSpd = eng.diff?.spdMult || 1;
  const effSpdMult = 1 + (rawSpd - 1) * (0.45 + 0.55 * ramp);
  const spdScale = (1 + Math.min(0.26, (eng.wave - 1) * 0.018)) * earlySpdBoost * effSpdMult;
  const side = Math.random() < 0.5 ? -1 : 1;
  const maxHp = Math.round(def.hp * waveScale * eliteMult);
  const maxShield = def.shieldFront ? Math.round(maxHp * (eng.wave >= 11 ? 0.56 : 0.5)) : 0;
  const lateDmgScale = 1 + Math.max(0, eng.wave - 5) * 0.075;
  const hudClear = eng._hudBottomY();
  const entryBase = eng.activeBoss ? Math.max(146, hudClear + 22) : Math.max(116, hudClear + 20);

  const e: BattleEntity = {
    id: Math.random(),
    kind,
    isBoss: false,
    isElite,
    sprite: def.sprite,
    color: def.color,
    r: Math.round(def.r * (isElite ? 1.24 : 1)),
    hp: maxHp,
    maxHp,
    shield: maxShield,
    maxShield,
    stunTimer: 0,
    spd: def.spd * spdScale * (isElite ? 0.92 : 1),
    exp: Math.round(def.exp * (isElite ? 2.0 : 1)),
    score: Math.round(def.score * (isElite ? 2.6 : 1)),
    barrierDmg: Math.round((def.barrierDmg || 10) * lateDmgScale),
    shieldFront: Boolean(def.shieldFront),
    x: kind === 'cache' ? (side < 0 ? -20 : eng.w + 20) : 28 + Math.random() * (eng.w - 56),
    y:
      kind === 'cache'
        ? Math.max(132, hudClear + 26) + Math.random() * 110
        : Math.max(36, hudClear + 2),
    entering: kind !== 'cache' && !skipHpRamp,
    spawnArmorTimer: !skipHpRamp ? (eng.wave >= 4 ? 0.75 : eng.wave >= 3 ? 0.35 : 0) : 0,
    entryTargetY: entryBase + Math.random() * 22,
    dirX: side < 0 ? 1 : -1,
    side,
    phase: Math.random() * Math.PI * 2,
    age: 0,
    hitFlash: 0,
    hitSquash: 0,
    chillTimer: 0,
    shieldTimer: 0,
    phased: false,
    skillTimer: eng.wave <= 9 ? 0.95 + Math.random() * 1.15 : 1.2 + Math.random() * 1.4,
    kbVx: 0,
    kbVy: 0,
    dead: false,
  };
  eng.enemies.push(e);
  return e;
}

export function spawnBoss(eng: BattleEngineHost, spec: WaveConfig | BossSpec): void {
  const bossSpec: BossSpec = 'boss' in spec ? spec.boss : spec;
  eng._hudBottomAt = 0;
  const hp = Math.round(bossSpec.hp * (eng.diff?.hpMult || 1));
  const safeY = eng._bossSafeTargetY();
  const b: BattleEntity = {
    id: Math.random(),
    kind: 'boss',
    isBoss: true,
    major: Boolean(bossSpec.major),
    name: bossSpec.name,
    short: bossSpec.short,
    sprite: bossSpec.sprite,
    style: bossSpec.style,
    aura: bossSpec.aura,
    color: bossSpec.aura,
    r: 46,
    hp,
    maxHp: hp,
    score: 1800 + eng.wave * 320,
    x: eng.w / 2,
    y: Math.max(138, safeY - 76),
    targetY: safeY,
    enterAlpha: 0.08,
    age: 0,
    atkTimer: eng.wave <= 9 ? 1.1 : 1.4,
    specialTimer: eng.wave <= 9 ? 2.8 : 3.6,
    hitFlash: 0,
    chillTimer: 0,
    shieldTimer: 0,
    kbVx: 0,
    kbVy: 0,
    dead: false,
  };
  eng._pushEffect({
    type: 'sigil',
    x: b.x,
    y: safeY,
    r: 74,
    color: bossSpec.aura || '#38BDF8',
    life: 0.65,
    maxLife: 0.65,
    isUltimate: true,
  });
  eng.activeBoss = b;
  eng.enemies.push(b);
}

export function updateMob(
  eng: BattleEngineHost,
  e: BattleEntity,
  dt: number,
  speedScale: number,
): void {
  const def = MOB_DEFS[e.kind as MobId] || MOB_DEFS.hallucination;
  const player = eng.player;
  e.x += (e.kbVx || 0) * dt;
  e.y += (e.kbVy || 0) * dt;
  e.kbVx = (e.kbVx || 0) * 0.86;
  e.kbVy = (e.kbVy || 0) * 0.86;

  if (e.kind === 'cache') {
    // Treasure Mimic runs horizontally across upper-mid battlefield!
    e.x += e.dirX * e.spd * speedScale * dt;
    e.y += Math.sin(e.age * 7) * 28 * dt;
    if (e.x < -40 || e.x > eng.w + 40) {
      e.dead = true;
    }
    return;
  }

  if (e.kind === 'crawler') {
    // Hugs left or right edge and fires diagonal lane bolts
    const targetX = e.side < 0 ? 34 : eng.w - 34;
    e.x += (targetX - e.x) * Math.min(1, dt * 4);
    e.y += e.spd * speedScale * 0.58 * dt;
    e.skillTimer -= dt;
    if (
      player &&
      e.skillTimer <= 0 &&
      e.y > 95 &&
      e.y < eng.barrierY - 90 &&
      eng.enemyBullets.length < 40
    ) {
      e.skillTimer = 2.4;
      const ang = Math.atan2(player.y - e.y, player.x - e.x);
      eng.enemyBullets.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(ang) * 195,
        vy: Math.sin(ang) * 195,
        r: 5.5,
        color: '#22D3EE',
        dmg: 10,
        life: 4.5,
        source: '爬虫机械蛛 封路激光',
      });
    }
  } else if (e.kind === 'paywall') {
    // Hovers in upper-mid zone, fires golden 3-way volley & buffs nearby mobs
    if (e.y < eng.h * 0.34) e.y += e.spd * speedScale * dt;
    e.x = Math.max(36, Math.min(eng.w - 36, e.x + Math.sin(e.age * 1.8 + e.phase) * 32 * dt));
    e.skillTimer -= dt;
    if (player && e.skillTimer <= 0 && eng.enemyBullets.length < 42) {
      e.skillTimer = 2.6;
      const base = Math.atan2(player.y - e.y, player.x - e.x);
      [-0.24, 0, 0.24].forEach((off) => {
        eng.enemyBullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(base + off) * 182,
          vy: Math.sin(base + off) * 182,
          r: 6,
          color: '#F59E0B',
          dmg: 12,
          life: 4.5,
          source: '付费墙浮游炮 扇形弹幕',
        });
      });
    }
  } else if (e.kind === 'censor') {
    // Phases invisible briefly, blinks sideways, shoots aimed sniper shot
    e.y += e.spd * speedScale * 0.65 * dt;
    e.skillTimer -= dt;
    if (e.skillTimer <= 0.6 && e.skillTimer > 0) {
      e.phased = true;
    } else if (e.skillTimer <= 0) {
      e.phased = false;
      e.skillTimer = 3.1;
      e.x = Math.max(36, Math.min(eng.w - 36, e.x + (Math.random() < 0.5 ? -58 : 58)));
      if (player && eng.enemyBullets.length < 40) {
        const ang = Math.atan2(player.y - e.y, player.x - e.x);
        eng.enemyBullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 235,
          vy: Math.sin(ang) * 235,
          r: 6,
          color: '#F43F5E',
          dmg: 13,
          life: 4.2,
          source: '审查幽灵 自机狙',
        });
      }
    }
  } else if (e.kind === 'busy') {
    if (e.y < eng.h * 0.44) e.y += e.spd * speedScale * dt;
    e.x = Math.max(30, Math.min(eng.w - 30, e.x + Math.sin(e.age * 2 + e.phase) * 24 * dt));
    e.skillTimer -= dt;
    if (player && e.skillTimer <= 0 && eng.telegraphs.length < 5) {
      e.skillTimer = 3.2;
      eng.telegraphs.push({
        shape: 'circle',
        x: player.x,
        y: player.y,
        r: 42,
        timer: 1.05,
        maxTimer: 1.05,
        dmg: 12,
        color: '#60A5FA',
        source: '“服务器繁忙”延迟轰炸',
      });
    }
  } else if (e.kind === 'worm') {
    e.y += e.spd * speedScale * dt;
    e.x = Math.max(28, Math.min(eng.w - 28, e.x + Math.sin(e.age * 3.6 + e.phase) * 34 * dt));
    e.skillTimer -= dt;
    if (e.skillTimer <= 0 && e.y > 110 && eng.enemyBullets.length < 42) {
      e.skillTimer = 3.1;
      eng.enemyBullets.push({
        x: e.x,
        y: e.y - 12,
        vx: 0,
        vy: 28,
        r: 7.5,
        color: '#38BDF8',
        dmg: 11,
        life: 5.5,
        source: '上下文截断遗留数据球',
      });
    }
  } else if (e.kind === 'tokenbat') {
    e.y += e.spd * speedScale * dt;
    e.x = Math.max(24, Math.min(eng.w - 24, e.x + Math.sin(e.age * 5.2 + e.phase) * 95 * dt));
  } else if (e.kind === 'cuda') {
    // High-speed zigzag charge + twin emerald CUDA bolts
    e.y += e.spd * speedScale * 0.78 * dt;
    e.x = Math.max(26, Math.min(eng.w - 26, e.x + Math.sin(e.age * 4.4 + e.phase) * 78 * dt));
    e.skillTimer -= dt;
    if (
      player &&
      e.skillTimer <= 0 &&
      e.y > 95 &&
      e.y < eng.barrierY - 90 &&
      eng.enemyBullets.length < 44
    ) {
      e.skillTimer = 2.5;
      const base = Math.atan2(player.y - e.y, player.x - e.x);
      [-0.16, 0.16].forEach((off) => {
        eng.enemyBullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(base + off) * 205,
          vy: Math.sin(base + off) * 205,
          r: 5.8,
          color: '#76B900',
          shape: 'diamond',
          dmg: 13,
          life: 4.2,
          source: 'CUDA 显卡小鬼 绿光飞刃',
        });
      });
    }
  } else if (e.kind === 'vram') {
    // Armored HBM cooler turret hovering upper-mid + 4-way emerald fan burst
    if (e.y < eng.h * 0.36) e.y += e.spd * speedScale * dt;
    e.x = Math.max(36, Math.min(eng.w - 36, e.x + Math.sin(e.age * 1.6 + e.phase) * 28 * dt));
    e.skillTimer -= dt;
    if (player && e.skillTimer <= 0 && eng.enemyBullets.length < 46) {
      e.skillTimer = 2.55;
      const base = Math.atan2(player.y - e.y, player.x - e.x);
      [-0.36, -0.12, 0.12, 0.36].forEach((off) => {
        eng.enemyBullets.push({
          x: e.x,
          y: e.y + 10,
          vx: Math.cos(base + off) * 185,
          vy: Math.sin(base + off) * 185,
          r: 6.2,
          color: '#84CC16',
          shape: 'crescent',
          dmg: 14,
          life: 4.5,
          source: 'HBM 显存炮台 翡翠扇弹',
        });
      });
    }
  } else if (e.kind === 'oom' && player) {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * e.spd * speedScale * 0.45 * dt;
    e.y += Math.max(e.spd * 0.72, (dy / d) * e.spd) * speedScale * dt;
  } else {
    e.y += e.spd * speedScale * dt;
    e.x = Math.max(24, Math.min(eng.w - 24, e.x + Math.sin(e.age * 2.2 + e.phase) * 18 * dt));
  }

  // Reached barrier line
  if (e.y + e.r >= eng.barrierY) {
    eng._damageBarrier(e.barrierDmg || def.barrierDmg || 10, `${def.label} 突破算力防线`);
    eng._pushEffect({
      type: 'shockwave',
      x: e.x,
      y: eng.barrierY,
      maxR: 52,
      color: '#F43F5E',
      color2: '#FDE047',
      life: 0.25,
      maxLife: 0.25,
    });
    eng._spawnBurst(e.x, eng.barrierY, '#F43F5E', 10, true);
    e.dead = true;
    return;
  }

  // Direct body collision with player
  if (
    player &&
    player.iFrames <= 0 &&
    Math.hypot(e.x - player.x, e.y - player.y) < e.r + player.radius - 4
  ) {
    eng._damageBarrier(e.kind === 'oom' ? 14 : 9, `${def.label} 近身冲撞`, 0.58);
    player.iFrames = Math.max(player.iFrames, 0.58);
    if (e.kind === 'oom') e.dead = true;
  }
}

export function updateBoss(eng: BattleEngineHost, b: BattleEntity, dt: number): void {
  const player = eng.player;
  b.targetY = eng._bossSafeTargetY();
  b.y += (b.targetY - b.y) * Math.min(1, dt * 5.6);
  if (b.enterAlpha < 1) b.enterAlpha = Math.min(1, b.enterAlpha + dt * 2.8);
  const swaySpd = b.style === 'mistral' || b.style === 'grok' ? 1.85 : 1.05;
  const amp = Math.min(eng.w * 0.34, 145);
  b.x = eng.w / 2 + Math.sin(b.age * swaySpd) * amp;

  if (!player) return;

  b.atkTimer -= dt;
  b.specialTimer -= dt;
  const hpPct = b.hp / Math.max(1, b.maxHp);
  const lateTier = Math.max(0, eng.wave - 6);
  const isNightmare = eng.diffKey === 'nightmare';
  const isEnraged = hpPct < 0.45;
  const diffSpd = eng.diff?.bulletSpdMult || 1;
  const bulletSpdScale =
    (1 + Math.min(0.22, lateTier * 0.02)) * diffSpd * (isEnraged && eng.wave >= 12 ? 1.04 : 1);
  const waveTempo = Math.max(0.72, 1 - lateTier * 0.024) * (isNightmare ? 0.91 : 1);
  const enrage = (isEnraged ? (eng.wave >= 11 ? 0.72 : 0.77) : 1) * waveTempo;
  const bossBulletCap = Math.min(76, 48 + lateTier * 3 + (isNightmare ? 12 : 0));
  const bossDmgBonus = Math.max(0, Math.floor((eng.wave - 5) * 0.85));
  if (isEnraged && !b.enraged) {
    b.enraged = true;
    eng._pushEffect({
      type: 'shockwave',
      x: b.x,
      y: b.y,
      maxR: 130,
      color: '#F43F5E',
      color2: '#FDE047',
      life: 0.42,
      maxLife: 0.42,
    });
    eng._addShake(4.8, false);
    const bossMemes = [
      `${b.short} · 进入 <think> 精神内耗狂暴`,
      `${b.short} · 服务器繁忙，狂暴重试中！`,
      `${b.short} · 等等…9.9 和 9.11 到底谁大？`,
    ];
    eng.cb.onWaveBanner?.('BOSS OVERCLOCK', bossMemes[Math.floor(Math.random() * bossMemes.length)]);
  }

  if (b.atkTimer <= 0 && eng.enemyBullets.length < bossBulletCap) {
    b.atkTimer =
      (b.style === 'gpt' || b.style === 'gemini' || b.style === 'nvidia' ? 1.36 : 1.62) * enrage;
    const base = Math.atan2(player.y - b.y, player.x - b.x);
    const extraCount = isNightmare && eng.wave >= 8 ? 2 : 0;

    if (b.style === 'kimi' || b.style === 'qwen' || b.style === 'cursor') {
      const n =
        (b.style === 'qwen'
          ? isEnraged
            ? 6
            : 5
          : b.style === 'cursor'
            ? isEnraged
              ? 6
              : 5
            : isEnraged
              ? 5
              : 4) + extraCount;
      const bSpd = Math.round(184 * bulletSpdScale);
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 0.21;
        eng.enemyBullets.push({
          x: b.x,
          y: b.y + 18,
          vx: Math.cos(base + off) * bSpd,
          vy: Math.sin(base + off) * bSpd,
          r: 6.8,
          color: b.aura,
          shape: 'diamond',
          dmg: 12 + bossDmgBonus,
          life: 5,
          source: `${b.short} 矩阵弹幕`,
        });
      }
    } else if (b.style === 'gemini') {
      // Hajimi Twin-Star double-color sparkling 4-point star ring (Phase 2 adds crisp 2-way aim dart!)
      const n = (isEnraged ? 12 : 10) + extraCount;
      const bSpd = Math.round(156 * bulletSpdScale);
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + b.age * 1.12;
        const col = i % 2 === 0 ? '#38BDF8' : '#E879F9';
        eng.enemyBullets.push({
          x: b.x,
          y: b.y,
          vx: Math.cos(a) * bSpd,
          vy: Math.sin(a) * bSpd,
          r: 7.2,
          color: col,
          shape: 'star',
          dmg: 12 + bossDmgBonus,
          life: 5.5,
          source: '哈吉咪 双子星螺旋弹环',
        });
      }
      if (isEnraged) {
        const aimSpd = Math.round(196 * bulletSpdScale);
        for (const off of [-0.18, 0.18]) {
          eng.enemyBullets.push({
            x: b.x,
            y: b.y + 16,
            vx: Math.cos(base + off) * aimSpd,
            vy: Math.sin(base + off) * aimSpd,
            r: 6.8,
            color: '#E879F9',
            shape: 'diamond',
            dmg: 13 + bossDmgBonus,
            life: 4.8,
            source: '哈吉咪 狂暴狙击星矢',
          });
        }
      }
    } else if (b.style === 'nvidia') {
      // NVIDIA B200 GPU Sovereign: alternates neon-green crescent blade ring + CUDA diamond fan (+ Phase 2 sniper pair!)
      b.nvPhase = (b.nvPhase || 0) + 1;
      if (b.nvPhase % 2 === 1) {
        const n = (isEnraged ? 14 : 10) + extraCount;
        const bSpd = Math.round(162 * bulletSpdScale);
        for (let i = 0; i < n; i++) {
          const a = (Math.PI * 2 * i) / n + b.age * 1.15;
          eng.enemyBullets.push({
            x: b.x,
            y: b.y,
            vx: Math.cos(a) * bSpd,
            vy: Math.sin(a) * bSpd,
            r: 7.2,
            color: i % 2 === 0 ? '#76B900' : '#BEF264',
            shape: 'crescent',
            dmg: 14 + bossDmgBonus,
            life: 5.5,
            source: '英伟达 绿厂刀法旋刃',
          });
        }
      } else {
        const n = (isEnraged ? 7 : 5) + extraCount;
        const bSpd = Math.round(204 * bulletSpdScale);
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 0.19;
          eng.enemyBullets.push({
            x: b.x,
            y: b.y + 18,
            vx: Math.cos(base + off) * bSpd,
            vy: Math.sin(base + off) * bSpd,
            r: 7.0,
            color: '#84CC16',
            shape: 'diamond',
            dmg: 14 + bossDmgBonus,
            life: 5.0,
            source: '英伟达 CUDA 矩阵齐射',
          });
        }
      }
      if (isEnraged && b.nvPhase % 2 === 1) {
        const dartSpd = Math.round(208 * bulletSpdScale);
        for (const off of [-0.16, 0.16]) {
          eng.enemyBullets.push({
            x: b.x,
            y: b.y + 20,
            vx: Math.cos(base + off) * dartSpd,
            vy: Math.sin(base + off) * dartSpd,
            r: 6.8,
            color: '#BEF264',
            shape: 'crescent',
            dmg: 14 + bossDmgBonus,
            life: 4.5,
            source: '英伟达 B200 追命刀刃',
          });
        }
      }
    } else if (b.style === 'gpt') {
      // Final Empress golden sacred halo rings (+ Phase 2 aimed judgment lances!)
      const n = (isEnraged ? 14 : 9) + extraCount;
      const bSpd = Math.round(154 * bulletSpdScale);
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + b.age * 0.88;
        eng.enemyBullets.push({
          x: b.x,
          y: b.y,
          vx: Math.cos(a) * bSpd,
          vy: Math.sin(a) * bSpd,
          r: 7.2,
          color: i % 2 === 0 ? '#FDE047' : '#F8FAFC',
          shape: 'ring',
          dmg: 13 + bossDmgBonus,
          life: 5.5,
          source: 'ChatGPT 终焉光环',
        });
      }
      if (isEnraged) {
        const aimSpd = Math.round(198 * bulletSpdScale);
        for (const off of [-0.18, 0.18]) {
          eng.enemyBullets.push({
            x: b.x,
            y: b.y + 18,
            vx: Math.cos(base + off) * aimSpd,
            vy: Math.sin(base + off) * aimSpd,
            r: 6.8,
            color: '#FDE047',
            shape: 'diamond',
            dmg: 13 + bossDmgBonus,
            life: 4.8,
            source: 'ChatGPT 终焉裁决枪',
          });
        }
      }
    } else {
      const n = (isEnraged ? (eng.wave >= 11 ? 7 : 6) : 5) + extraCount;
      const bSpd = Math.round(170 * bulletSpdScale);
      const shp =
        b.style === 'mistral' || b.style === 'grok' || b.style === 'llama'
          ? 'crescent'
          : b.style === 'claude' || b.style === 'glm'
            ? 'diamond'
            : 'orb';
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 0.22;
        eng.enemyBullets.push({
          x: b.x,
          y: b.y + 14,
          vx: Math.cos(base + off) * bSpd,
          vy: Math.sin(base + off) * bSpd,
          r: 6.5,
          color: b.aura,
          shape: shp,
          dmg: 11 + bossDmgBonus,
          life: 5,
          source: `${b.short} 专属弹幕`,
        });
      }
      // Wave 9+ Enraged pressure: add crisp 2-way aimed dart so players stay mobile without overcrowding
      if (isEnraged && eng.wave >= 9) {
        const dartSpd = Math.round(192 * bulletSpdScale);
        for (const off of [-0.16, 0.16]) {
          eng.enemyBullets.push({
            x: b.x,
            y: b.y + 18,
            vx: Math.cos(base + off) * dartSpd,
            vy: Math.sin(base + off) * dartSpd,
            r: 6.4,
            color: '#FDE047',
            shape: 'diamond',
            dmg: 12 + bossDmgBonus,
            life: 4.5,
            source: `${b.short} 狂暴追击弹`,
          });
        }
      }
    }
  }

  if (b.specialTimer <= 0) {
    b.specialTimer = (b.style === 'gpt' || b.style === 'nvidia' ? 3.2 : 4.1) * enrage;
    const tgBase = Math.max(0.92, 1.14 - lateTier * 0.018 - (isNightmare ? 0.06 : 0));
    if (b.style === 'nvidia') {
      // NVLink Cross-Grid Laser Beams (Phase 2 adds 3rd diagonal intercept with fair stagger!)
      eng.telegraphs.push({
        shape: 'beam',
        x1: player.x,
        y1: b.y + 18,
        x2: player.x,
        y2: eng.barrierY,
        width: 32,
        timer: tgBase,
        maxTimer: tgBase,
        dmg: 16 + bossDmgBonus,
        color: '#76B900',
        source: '英伟达 NVLink 纵向算力光柱',
      });
      eng.telegraphs.push({
        shape: 'beam',
        x1: 12,
        y1: player.y,
        x2: eng.w - 12,
        y2: player.y,
        width: 26,
        timer: tgBase + 0.18,
        maxTimer: tgBase + 0.18,
        dmg: 15 + bossDmgBonus,
        color: '#A3E635',
        source: '英伟达 NVLink 横向互联光束',
      });
      if (isEnraged) {
        const diagLeft = player.x > eng.w * 0.5;
        eng.telegraphs.push({
          shape: 'beam',
          x1: diagLeft ? 20 : eng.w - 20,
          y1: b.y + 16,
          x2: diagLeft ? eng.w - 20 : 20,
          y2: eng.barrierY,
          width: 26,
          timer: tgBase + 0.34,
          maxTimer: tgBase + 0.34,
          dmg: 16 + bossDmgBonus,
          color: '#BEF264',
          source: '英伟达 NVLink 狂暴斜切激光',
        });
      }
    } else if (b.style === 'claude') {
      // Polite Refusal Shield + precise geometric circles (Phase 2 expands to 4-point diamond!)
      b.shieldTimer = isEnraged ? 1.8 : 1.5;
      const pts = isEnraged
        ? [
            { ox: -70, oy: 0 },
            { ox: 0, oy: 0 },
            { ox: 70, oy: 0 },
            { ox: 0, oy: -62 },
          ]
        : [
            { ox: -66, oy: 0 },
            { ox: 0, oy: 0 },
            { ox: 66, oy: 0 },
          ];
      for (const pt of pts) {
        eng.telegraphs.push({
          shape: 'circle',
          x: Math.max(40, Math.min(eng.w - 40, player.x + pt.ox)),
          y: Math.max(150, Math.min(eng.barrierY - 30, player.y + pt.oy)),
          r: 42,
          timer: tgBase + 0.1,
          maxTimer: tgBase + 0.1,
          dmg: 14 + bossDmgBonus,
          color: '#EA580C',
          source: 'Claude 几何星芒裁决',
        });
      }
    } else if (
      b.style === 'glm' ||
      b.style === 'cursor' ||
      b.style === 'gemini' ||
      b.style === 'gpt'
    ) {
      // High-energy vertical / crossing warning beams (Phase 2 adds staggered flank beam on W14+!)
      eng.telegraphs.push({
        shape: 'beam',
        x1: player.x,
        y1: b.y + 20,
        x2: player.x,
        y2: eng.barrierY,
        width: b.style === 'gpt' ? 38 : 30,
        timer: tgBase,
        maxTimer: tgBase,
        dmg: 16 + bossDmgBonus,
        color: b.aura,
        source: `${b.short} 高能贯穿光柱`,
      });
      if (isEnraged && eng.wave >= 14) {
        const flankX = Math.max(
          36,
          Math.min(eng.w - 36, player.x + (player.x > eng.w * 0.5 ? -88 : 88)),
        );
        eng.telegraphs.push({
          shape: 'beam',
          x1: flankX,
          y1: b.y + 20,
          x2: flankX,
          y2: eng.barrierY,
          width: 28,
          timer: tgBase + 0.24,
          maxTimer: tgBase + 0.24,
          dmg: 15 + bossDmgBonus,
          color: '#FDE047',
          source: `${b.short} 狂暴封位审判柱`,
        });
      }
    } else {
      eng.telegraphs.push({
        shape: 'circle',
        x: player.x,
        y: player.y,
        r: 50,
        timer: tgBase,
        maxTimer: tgBase,
        dmg: 13 + bossDmgBonus,
        color: b.aura,
        source: `${b.short} 领域轰炸`,
      });
      if (eng.wave >= 9 && isEnraged) {
        const sideOff = player.x > eng.w * 0.5 ? -78 : 78;
        eng.telegraphs.push({
          shape: 'circle',
          x: Math.max(44, Math.min(eng.w - 44, player.x + sideOff)),
          y: Math.max(140, Math.min(eng.barrierY - 36, player.y - 24)),
          r: 44,
          timer: tgBase + 0.16,
          maxTimer: tgBase + 0.16,
          dmg: 12 + bossDmgBonus,
          color: b.aura,
          source: `${b.short} 狂暴封位轰炸`,
        });
      }
    }
  }
}

export function findNearestEnemy(
  eng: BattleEngineHost,
  x: number,
  y: number,
  excludeSet: Set<BattleEntity> | null = null,
  maxDist = Infinity,
): BattleEntity | null {
  let best: BattleEntity | null = null;
  let bestD = maxDist;
  for (const e of eng.enemies) {
    if (!e || e.dead || e.entering || (excludeSet && excludeSet.has(e))) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

export function pointToSegDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Re-reference audio import to avoid accidental tree-shaking surprises if needed
void audio;
