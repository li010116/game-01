import { SKIN_ATK_FX } from '@/data/skins';
import { MOB_DEFS } from '@/data/waves';
import { audio } from '@/services/audio/AudioEngine';
import type { CompiledCastNode, EvolutionFormDef, MobId } from '@/types';
import { MAX_FLOATS, MAX_PARTICLES, MAX_PROJECTILES } from '../constants';
import type { BattleEngineHost, BattleEntity } from '../types';

function computeCastModifiers(
  eng: BattleEngineHost,
  form: EvolutionFormDef,
): { critAdd: number; extraDmgMult: number } {
  const critAdd = (eng.feverTimer > 0 ? 0.35 : 0) + form.critAdd + (eng.loadout?.critAdd || 0);
  const lowHpRatio = Math.max(0, 1 - eng.barrierHp / Math.max(1, eng.barrierMaxHp));
  const grokBoost =
    eng.loadout?.assist?.id === 'assist_grok'
      ? lowHpRatio * (eng.loadout.assist.params?.maxLowHpDmg || 0.25)
      : 0;
  const spikeChance = eng.loadout?.spikeChance ?? 0;
  const hallucSpike = spikeChance > 0 && Math.random() < spikeChance ? 1.35 : 1.0;
  return { critAdd, extraDmgMult: (1 + grokBoost) * hallucSpike };
}

export function fireCastNode(
  eng: BattleEngineHost,
  node: CompiledCastNode,
  sx: number,
  sy: number,
  baseAngle: number,
  depth: number,
): void {
  if (depth > 2 || !eng.player) return;
  const player = eng.player;
  const def = node.def;
  const form = eng.getForm();
  if (depth === 0) {
    audio.cast(node.id);
    eng._pushEffect({
      type: 'muzzle',
      x: sx,
      y: sy,
      ang: baseAngle,
      r: 15,
      color: eng.feverTimer > 0 ? '#FDE047' : def.color,
      life: 0.13,
      maxLife: 0.13,
    });
  }

  const feverBonus = depth === 0 && eng.feverTimer > 0 ? 1 : 0;
  const count = depth === 0 ? Math.min(12, (node.shots || 1) + feverBonus) : Math.min(4, node.shots || 1);
  const spread = count > 1 ? Math.min(0.82, 0.15 * (count - 1)) : 0;
  // Assist: Hunyuan Yin-Yang Twin Bolts every N root casts
  if (depth === 0 && eng.loadout?.assist?.id === 'assist_hunyuan') {
    eng.assistCastCount += 1;
    const hp = eng.loadout.assist.params || {};
    if (eng.assistCastCount >= (hp.everyCast || 6)) {
      eng.assistCastCount = 0;
      eng._fireAssistHomingBolts(2, '#E2E8F0', Math.round((28 + eng.wave * 9) * (hp.dmgScale || 1)));
    }
  }

  if (def.isBeam) {
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
      eng._fireLaserBeam(node, sx, sy, baseAngle + off, depth);
    }
    return;
  }

  const { critAdd, extraDmgMult } = computeCastModifiers(eng, form);

  const baseSpeed = def.speed ?? 0;
  const baseRadius = def.radius ?? 0;
  for (let i = 0; i < count; i++) {
    if (eng.projectiles.length >= MAX_PROJECTILES) break;
    const off = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
    const ang = baseAngle + off;
    const spd = baseSpeed * (def.boomerang ? 1 : depth > 0 ? 0.94 : 0.95 + Math.random() * 0.1);
    eng.projectiles.push({
      x: sx,
      y: sy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (def.boomerang && depth > 0 ? 110 : 0),
      r: baseRadius * (node.sizeMult || 1) * (depth > 0 ? 0.88 : 1),
      id: node.id,
      color: def.color,
      glow: def.glow,
      damage: Math.round(node.damage * player.damageMult * form.dmgMult * extraDmgMult),
      pierce: (def.pierce || 0) + form.bonusPierce + (eng.loadout?.bonusPierce || 0),
      armorPierce: Boolean(def.armorPierce),
      homing: def.boomerang && depth > 0 ? Math.max(node.homing || 0, 2.8) : (node.homing || 0),
      split: depth === 0 ? (node.split || 0) : 0,
      bounce: node.bounce || 0,
      chain: node.chain || 0,
      critChance: Math.min(0.95, (node.critChance || 0.14) + critAdd),
      explodeRadius: def.explodeRadius ? def.explodeRadius * Math.min(1.5, node.sizeMult || 1) : 0,
      chillSec: def.chillSec || 0,
      boomerang: Boolean(def.boomerang),
      onHit: depth < 2 ? node.onHit : null,
      onCrit: depth < 2 ? node.onCrit : null,
      depth,
      age: 0,
      spin: Math.random() * 6.28,
      life: def.boomerang ? 1.85 : (node.bounce || 0) > 0 ? 1.38 : 2.0,
      hitSet: new Set(),
      trail: [{ x: sx, y: sy }],
    });
  }
}

export function fireLaserBeam(
  eng: BattleEngineHost,
  node: CompiledCastNode,
  sx: number,
  sy: number,
  ang: number,
  depth: number,
): void {
  if (!eng.player) return;
  const player = eng.player;
  const form = eng.getForm();
  const len = 760;
  const x2 = sx + Math.cos(ang) * len;
  const y2 = sy + Math.sin(ang) * len;
  const width = 18 * (node.sizeMult || 1) * (1 + (form.tier - 1) * 0.06);
  eng.beams.push({
    x1: sx,
    y1: sy,
    x2,
    y2,
    width,
    color: node.def.color,
    life: 0.24,
    maxLife: 0.24,
    isRainbow: true,
  });
  eng._addShake(4.2, false, -Math.cos(ang), -Math.sin(ang));

  let triggered = 0;
  const { critAdd, extraDmgMult } = computeCastModifiers(eng, form);
  const beamCritChance = Math.min(0.95, (node.critChance || 0.2) + critAdd);
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const e = eng.enemies[i];
    if (!e || e.dead || e.entering) continue;
    if (eng._pointToSegDist(e.x, e.y, sx, sy, x2, y2) <= e.r + width * 0.55) {
      const isCrit = Math.random() < beamCritChance;
      const critMult = player.critDmgMult + (eng.synergies.has('overclock_crit') ? 0.4 : 0);
      const dmg = Math.round(
        node.damage * player.damageMult * form.dmgMult * extraDmgMult * (isCrit ? critMult : 1),
      );
      eng._damageEnemy(e, dmg, isCrit, '#38BDF8', Math.cos(ang) * 40, Math.sin(ang) * 40, null, true);

      if (depth < 2 && triggered < 3) {
        if (node.onHit) {
          triggered += 1;
          eng._triggerPayload(node.onHit, e, ang, depth + 1, false);
        }
        if (isCrit && node.onCrit) {
          triggered += 1;
          eng._triggerPayload(node.onCrit, e, ang, depth + 1, true);
        }
      }
    }
  }
}

export function triggerPayload(
  eng: BattleEngineHost,
  payloadNode: CompiledCastNode,
  e: BattleEntity,
  fallbackAng: number,
  depth: number,
  isCritTrigger = false,
): void {
  const x = e.x as number;
  const y = e.y as number;
  const nextTgt = eng._findNearestEnemy(x, y, new Set([e]), 360);
  let sx = x;
  let sy = y;
  let ta = fallbackAng;
  const explodeRadius = payloadNode.def.explodeRadius ?? 0;

  if (payloadNode.def.isBeam) {
    if (nextTgt) {
      ta = Math.atan2(nextTgt.y - y, nextTgt.x - x);
    } else if (eng.player) {
      sx = eng.player.x;
      sy = eng.player.y - 16;
      ta = Math.atan2(y - sy, x - sx);
    }
    eng._fireCastNode(payloadNode, sx, sy, ta, depth);
  } else if (!e.dead && explodeRadius > 0) {
    // Spawn slightly behind impact target aimed straight into it so AoE payloads ALWAYS detonate on target!
    sx = x - Math.cos(fallbackAng) * 14;
    sy = y - Math.sin(fallbackAng) * 14;
    eng._fireCastNode(payloadNode, sx, sy, fallbackAng, depth);
  } else if (nextTgt) {
    ta = Math.atan2(nextTgt.y - y, nextTgt.x - x);
    eng._fireCastNode(payloadNode, sx, sy, ta, depth);
  } else if (explodeRadius > 0) {
    // Target died with no neighbor in range: still bloom the AoE Nova visibly!
    const rad = explodeRadius * (payloadNode.sizeMult || 1);
    audio.explode();
    eng._pushEffect({
      type: payloadNode.id === 'kv_frost' ? 'frostnova' : 'firenova',
      x,
      y,
      maxR: rad,
      color: payloadNode.def.color,
      color2: '#FDE047',
      life: 0.28,
      maxLife: 0.28,
    });
    eng._spawnBurst(x, y, payloadNode.def.color, 8, true);
    if (depth < 2) {
      if (payloadNode.onHit) {
        eng._triggerPayload(payloadNode.onHit, e, fallbackAng, depth + 1, false);
      } else if (payloadNode.onCrit) {
        const rollCrit =
          Math.random() < Math.min(0.95, (payloadNode.critChance || 0.12) + (eng.feverTimer > 0 ? 0.35 : 0));
        if (rollCrit) eng._triggerPayload(payloadNode.onCrit, e, fallbackAng, depth + 1, true);
      }
    }
  } else {
    eng._fireCastNode(payloadNode, sx, sy, ta, depth);
  }

  eng._pushEffect({
    type: 'sigil',
    x,
    y,
    r: isCritTrigger ? 30 : 24,
    color: isCritTrigger ? '#F59E0B' : '#E879F9',
    life: 0.24,
    maxLife: 0.24,
  });
  audio.triggerChain();
  if (eng.synergies.has('cot_engine') && eng.cotUltCooldown <= 0) {
    eng.cotUltCooldown = 0.45;
    eng._addUltCharge(0.95);
  }
  if (isCritTrigger && eng.synergies.has('overclock_crit')) {
    eng._pushEffect({
      type: 'shockwave',
      x,
      y,
      maxR: 72,
      color: '#F59E0B',
      color2: '#FDE047',
      life: 0.26,
      maxLife: 0.26,
    });
  }
}

export function onProjectileHit(eng: BattleEngineHost, p: BattleEntity, e: BattleEntity): void {
  if (!eng.player) return;
  const isCrit = Math.random() < p.critChance;
  const critMult = eng.player.critDmgMult + (eng.synergies.has('overclock_crit') ? 0.4 : 0);
  let dmg = Math.round(p.damage * (isCrit ? critMult : 1));

  // Claude Sanctuary brief reflect shield
  let shieldBlocked = false;
  if (e.shieldTimer > 0) {
    dmg = Math.max(5, Math.round(dmg * 0.48));
    shieldBlocked = true;
  }

  // Liquid-Cooling Phase Melt Reaction (1.65x!)
  let customLabel: string | null = null;
  const isMelt = p.id === 'gpu_overheat' && e.chillTimer > 0;
  if (isMelt) {
    dmg = Math.round(dmg * 1.65);
    e.chillTimer = 0;
    customLabel = `液冷核爆 ${dmg}!`;
    eng._pushEffect({
      type: 'shockwave',
      x: e.x,
      y: e.y,
      maxR: 96,
      color: '#FB923C',
      color2: '#22D3EE',
      life: 0.3,
      maxLife: 0.3,
    });
    eng._addShake(6.5, false);
  }

  if (p.chillSec > 0) e.chillTimer = Math.max(e.chillTimer || 0, p.chillSec);

  const kbResist = e.isBoss ? 0.06 : (MOB_DEFS[e.kind as MobId]?.kbResist ?? 1);
  const spd = Math.hypot(p.vx, p.vy) || 1;
  const kbPow = p.explodeRadius > 0 ? 58 : p.id === 'moe_lance' ? 46 : 34;
  eng._damageEnemy(
    e,
    dmg,
    isCrit || isMelt,
    shieldBlocked ? '#94A3B8' : isMelt ? '#FB923C' : p.color,
    (p.vx / spd) * kbPow * kbResist,
    Math.max(-32, Math.min(-10, (p.vy / spd) * kbPow * 0.6)) * kbResist,
    customLabel,
    p.armorPierce || p.bouncedOnce || p.explodeRadius > 0,
  );

  // Crisp directional impact slash spark on EVERY hit!
  eng._pushEffect({
    type: 'slash',
    x: p.x + (Math.random() - 0.5) * 6,
    y: p.y + (Math.random() - 0.5) * 6,
    ang: Math.atan2(p.vy, p.vx) + (Math.random() - 0.5) * 0.75,
    len: isCrit ? 40 : p.id === 'context_blade' ? 36 : 25,
    color: isCrit ? '#FDE047' : p.color,
    life: isCrit ? 0.21 : 0.15,
    maxLife: isCrit ? 0.21 : 0.15,
  });
  if (p.id === 'moe_lance') {
    eng._pushEffect({
      type: 'shockwave',
      x: p.x,
      y: p.y,
      maxR: 26,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.16,
      maxLife: 0.16,
    });
  }
  if (isCrit) {
    eng._addShake(4.8, false);
    eng._pushEffect({
      type: 'shockwave',
      x: e.x,
      y: e.y,
      maxR: 36,
      color: '#FDE047',
      color2: '#BAE6FD',
      life: 0.19,
      maxLife: 0.19,
    });
  } else {
    eng._addShake(1.8, false);
  }
  eng._spawnBurst(p.x, p.y, isCrit ? '#FDE047' : p.color, isCrit ? 9 : 5, true);
  const sfxHit = SKIN_ATK_FX[eng.skin];
  if (sfxHit && eng.particles.length < MAX_PARTICLES - 10) {
    eng._spawnBurst(p.x, p.y, isCrit ? sfxHit.accent : sfxHit.primary, isCrit ? 4 : 2, true);
  }

  // AoE Explosion
  if (p.explodeRadius > 0) {
    audio.explode();
    eng._addShake(p.id === 'gpu_overheat' ? 6.8 : 5.0, false);
    const fxType = p.id === 'kv_frost' ? 'frostnova' : 'firenova';
    eng._pushEffect({
      type: fxType,
      x: p.x,
      y: p.y,
      maxR: p.explodeRadius * 1.08,
      color: p.color,
      color2: '#FDE047',
      life: 0.32,
      maxLife: 0.32,
    });
    eng._spawnBurst(p.x, p.y, p.color, p.id === 'gpu_overheat' ? 14 : 11, true);
    if (p.id === 'gpu_overheat') eng._spawnBurst(p.x, p.y, '#FDE047', 6, true);
    for (let i = eng.enemies.length - 1; i >= 0; i--) {
      const other = eng.enemies[i];
      if (!other || other === e || other.dead || other.entering) continue;
      if (Math.hypot(other.x - p.x, other.y - p.y) <= p.explodeRadius + other.r) {
        if (p.chillSec > 0) other.chillTimer = Math.max(other.chillTimer || 0, p.chillSec * 0.85);
        const pa = Math.atan2(other.y - p.y, other.x - p.x);
        eng._damageEnemy(other, Math.round(dmg * 0.7), false, p.color, Math.cos(pa) * 32, -16, null, true);
      }
    }
  }

  // Model Distillation Split
  if (p.split > 0 && p.depth < 1) {
    for (let s = 0; s < p.split; s++) {
      if (eng.projectiles.length >= MAX_PROJECTILES) break;
      const sa = (Math.PI * 2 * s) / p.split + Math.random() * 0.4;
      eng.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(sa) * 370,
        vy: Math.sin(sa) * 370,
        r: Math.max(5, p.r * 0.56),
        id: p.id,
        color: '#FBBF24',
        glow: 'rgba(251,191,36,0.75)',
        damage: Math.max(7, Math.round(p.damage * 0.5)),
        pierce: 0,
        homing: 6.2,
        split: 0,
        bounce: 0,
        chain: 0,
        critChance: p.critChance * 0.65,
        explodeRadius: 0,
        chillSec: p.chillSec * 0.5,
        boomerang: false,
        onHit: null,
        onCrit: null,
        depth: p.depth + 1,
        age: 0,
        spin: 0,
        life: 1.05,
        hitSet: new Set([e]),
        trail: [{ x: p.x, y: p.y }],
      });
    }
  }

  // Multi-Agent Chain Lightning
  if (p.chain > 0) {
    let cur = e;
    const visited = new Set<BattleEntity>([e]);
    for (let k = 0; k < p.chain; k++) {
      const nxt = eng._findNearestEnemy(cur.x, cur.y, visited, 175);
      if (!nxt) break;
      visited.add(nxt);
      eng._pushEffect({
        type: 'arc',
        x1: cur.x,
        y1: cur.y,
        x2: nxt.x,
        y2: nxt.y,
        color: '#818CF8',
        life: 0.18,
        maxLife: 0.18,
      });
      eng._damageEnemy(nxt, Math.max(6, Math.round(dmg * 0.62)), false, '#818CF8', 0, -24, null, true);
      cur = nxt;
    }
    audio.zap();
  }

  // Compute Sky-Thunder Synergy
  if (eng.synergies.has('compute_thunder') && (p.id === 'moe_lance' || p.chain > 0) && Math.random() < 0.26) {
    eng._triggerSkyThunder(e.x, e.y, Math.round(dmg * 1.2));
  }

  // Dual Trigger Execution: <think> Hit-Trigger + MCP Crit-Trigger (capped once per carrier!)
  if (p.depth < 2) {
    if (p.onHit && !p.triggeredOnHit) {
      p.triggeredOnHit = true;
      eng._triggerPayload(p.onHit, e, Math.atan2(p.vy, p.vx), p.depth + 1, false);
    }
    if (isCrit && p.onCrit && !p.triggeredOnCrit) {
      p.triggeredOnCrit = true;
      eng._triggerPayload(p.onCrit, e, Math.atan2(p.vy, p.vx), p.depth + 1, true);
    }
  }
}

export function fireWhaleFallRing(eng: BattleEngineHost, node: CompiledCastNode): void {
  if (!eng.player) return;
  const player = eng.player;
  const count = 8;
  for (let i = 0; i < count; i++) {
    if (eng.projectiles.length >= MAX_PROJECTILES) break;
    const a = (Math.PI * 2 * i) / count;
    eng.projectiles.push({
      x: player.x,
      y: player.y - 8,
      vx: Math.cos(a) * 370,
      vy: Math.sin(a) * 370,
      r: 7.5,
      id: 'whale_tide',
      color: '#38BDF8',
      glow: 'rgba(56,189,248,0.75)',
      damage: Math.max(7, Math.round(node.damage * player.damageMult * 0.52)),
      pierce: 0,
      homing: 7.2,
      split: 0,
      bounce: 0,
      chain: 0,
      critChance: 0.22,
      explodeRadius: 0,
      chillSec: 0,
      boomerang: false,
      onHit: null,
      onCrit: null,
      depth: 2,
      age: 0,
      spin: 0,
      life: 1.4,
      hitSet: new Set(),
      trail: [{ x: player.x, y: player.y - 8 }],
    });
  }
  eng._addShake(4.2, false);
  eng._pushEffect({
    type: 'shockwave',
    x: player.x,
    y: player.y,
    maxR: 84,
    color: '#38BDF8',
    life: 0.26,
    maxLife: 0.26,
  });
}

export function fireFunnelBolts(
  eng: BattleEngineHost,
  form: EvolutionFormDef,
  node: CompiledCastNode,
  primaryTarget: BattleEntity | null,
): void {
  const count = form.funnels;
  if (!count || !eng.player) return;
  const player = eng.player;
  const tgt =
    primaryTarget && !primaryTarget.dead
      ? primaryTarget
      : eng._findNearestEnemy(player.x, player.y, null, eng._getCastRange());
  if (!tgt) return;

  // Clean converging precision funnel laser beams (zero stray bullet spam!)
  const orbitR = 44 + form.tier * 2;
  const totalDmg = Math.max(
    14,
    Math.round((node.damage || 24) * player.damageMult * form.dmgMult * (0.45 + form.tier * 0.14)),
  );
  for (let k = 0; k < count; k++) {
    const orbAng = eng.totalTime * 2.5 + (Math.PI * 2 * k) / count;
    const fx = player.x + Math.cos(orbAng) * orbitR;
    const fy = player.y - 6 + Math.sin(orbAng) * orbitR * 0.65;
    eng.beams.push({
      x1: fx,
      y1: fy,
      x2: tgt.x + (Math.random() - 0.5) * 10,
      y2: tgt.y + (Math.random() - 0.5) * 10,
      width: 4.2 + form.tier * 0.5,
      color: k % 2 === 0 ? form.color : form.color2,
      life: 0.14,
      maxLife: 0.14,
      isRainbow: form.tier >= 5,
    });
  }
  const isCrit = Math.random() < 0.25 + form.critAdd;
  const critMult = isCrit ? (player.critDmgMult || 1.85) : 1;
  eng._damageEnemy(tgt, Math.round(totalDmg * critMult), isCrit, form.color, 0, -14, null, form.tier >= 4);
  eng._pushEffect({
    type: 'shockwave',
    x: tgt.x,
    y: tgt.y,
    maxR: 28 + form.tier * 4,
    color: form.color,
    color2: form.color2,
    life: 0.18,
    maxLife: 0.18,
  });
}

export function fireWingPulse(
  eng: BattleEngineHost,
  form: EvolutionFormDef,
  node: CompiledCastNode,
  baseAng: number,
): void {
  if (!eng.player || eng.projectiles.length >= MAX_PROJECTILES) return;
  const player = eng.player;
  const dmg = Math.max(22, Math.round((node.damage || 28) * player.damageMult * form.dmgMult * 1.35));
  const sx = player.x;
  const sy = player.y - 14;
  eng.projectiles.push({
    x: sx,
    y: sy,
    vx: Math.cos(baseAng) * 440,
    vy: Math.sin(baseAng) * 440,
    r: 18 + form.tier * 2,
    id: 'wing_slash',
    color: form.color,
    glow: form.color2,
    damage: dmg,
    pierce: 6 + form.tier,
    armorPierce: true,
    homing: 1.8,
    split: 0,
    bounce: 0,
    chain: 0,
    critChance: 0.35 + form.critAdd,
    explodeRadius: 0,
    chillSec: 0,
    boomerang: false,
    onHit: null,
    onCrit: null,
    depth: 2,
    age: 0,
    spin: 0,
    life: 1.15,
    hitSet: new Set(),
    trail: [{ x: sx, y: sy }],
  });
  eng._pushEffect({
    type: 'shockwave',
    x: sx,
    y: sy,
    maxR: 56,
    color: form.color,
    color2: form.color2,
    life: 0.22,
    maxLife: 0.22,
  });
}

export function fireGrazeCounter(eng: BattleEngineHost, form: EvolutionFormDef): void {
  if (!eng.player) return;
  const player = eng.player;
  // Clean radial shockwave + instant lock-on lightning arcs to nearby enemies (zero stray bullets!)
  const maxTargets = form.tier >= 5 ? 6 : 4;
  const dmg = Math.round((68 + eng.wave * 20) * player.damageMult * form.dmgMult);
  const targets = eng.enemies
    .filter((e) => e && !e.dead && !e.entering)
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))
    .slice(0, maxTargets);
  for (const tgt of targets) {
    eng._pushEffect({
      type: 'arc',
      x1: player.x,
      y1: player.y - 6,
      x2: tgt.x,
      y2: tgt.y,
      color: form.color2,
      life: 0.24,
      maxLife: 0.24,
    });
    eng._damageEnemy(tgt, dmg, true, form.color2, 0, -18, null, true);
  }
  audio.zap();
  eng._pushEffect({
    type: 'shockwave',
    x: player.x,
    y: player.y,
    maxR: 112,
    color: form.color,
    color2: form.color2,
    life: 0.3,
    maxLife: 0.3,
  });
  if (eng.floats.length < MAX_FLOATS) {
    eng.floats.push({
      x: player.x,
      y: player.y - 34,
      vy: -42,
      text: form.tier >= 5 ? '神格圣雷!' : '圣环反击!',
      color: form.color2,
      size: 13,
      crit: true,
      life: 0.55,
      maxLife: 0.55,
    });
  }
}

export function triggerSingularityStrike(
  eng: BattleEngineHost,
  form: EvolutionFormDef,
  node: CompiledCastNode,
): void {
  if (!eng.player) return;
  const player = eng.player;
  const tgt =
    eng.activeBoss && !eng.activeBoss.dead
      ? eng.activeBoss
      : eng._findNearestEnemy(player.x, player.y, null, eng._getCastRange());
  if (!tgt) return;
  const dmg = Math.max(36, Math.round((node.damage || 35) * player.damageMult * form.dmgMult * 1.65));
  audio.skyThunder();
  eng.beams.push({
    x1: tgt.x,
    y1: 44,
    x2: tgt.x,
    y2: tgt.y + 18,
    width: 28,
    color: '#E879F9',
    life: 0.3,
    maxLife: 0.3,
    isRainbow: true,
  });
  eng._pushEffect({
    type: 'shockwave',
    x: tgt.x,
    y: tgt.y,
    maxR: 94,
    color: '#E879F9',
    color2: '#FDE047',
    life: 0.34,
    maxLife: 0.34,
  });
  eng._spawnBurst(tgt.x, tgt.y, '#E879F9', 10, true);
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const other = eng.enemies[i];
    if (!other || other.dead || other.entering) continue;
    if (Math.hypot(other.x - tgt.x, other.y - tgt.y) <= 94 + other.r) {
      eng._damageEnemy(other, dmg, true, '#E879F9', 0, 0, null, true);
    }
  }
}

export function triggerSkyThunder(eng: BattleEngineHost, tx: number, ty: number, dmg: number): void {
  audio.skyThunder();
  eng.beams.push({
    x1: tx,
    y1: 0,
    x2: tx,
    y2: ty + 14,
    width: 22,
    color: '#60A5FA',
    life: 0.22,
    maxLife: 0.22,
  });
  eng._pushEffect({
    type: 'shockwave',
    x: tx,
    y: ty,
    maxR: 72,
    color: '#60A5FA',
    color2: '#FDE047',
    life: 0.26,
    maxLife: 0.26,
  });
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const other = eng.enemies[i];
    if (!other || other.dead) continue;
    if (Math.hypot(other.x - tx, other.y - ty) <= 72 + other.r) {
      eng._damageEnemy(other, dmg, true, '#60A5FA', 0, 0, null, true);
    }
  }
}

export function activateFever(
  eng: BattleEngineHost,
  duration = 5.2,
  bannerTitle = '手搓 PTX 汇编 · 齐射 +1 & 暴击率 +35%',
): void {
  eng.feverTimer = Math.max(eng.feverTimer, duration);
  eng.feverCooldown = duration + 16;
  audio.fever();
  eng.screenFlash = 0.16;
  eng.screenFlashColor = '#38BDF8';
  eng._addShake(3.6, true);
  if (eng.player) {
    eng._pushEffect({
      type: 'shockwave',
      x: eng.player.x,
      y: eng.player.y,
      maxR: 155,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.36,
      maxLife: 0.36,
    });
  }
  eng.cb.onWaveBanner?.('OVERCLOCK FEVER', bannerTitle);
}
