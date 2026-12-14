import { audio } from '@/services/audio/AudioEngine';
import { MAX_PROJECTILES } from '../constants';
import type { BattleEngineHost, BattleEntity } from '../types';

export function triggerAssistBark(
  eng: BattleEngineHost,
  text: string,
  color = '#38BDF8',
): void {
  eng.assistProcFlash = 1;
  if (!text) return;
  const bark = { text, color, timer: 2.1, maxTimer: 2.1, life: 2.1, maxLife: 2.1 };
  eng.assistBark = bark;
}

export function fireAssistHomingBolts(
  eng: BattleEngineHost,
  count: number,
  color: string,
  dmg: number,
): void {
  const player = eng.player;
  if (!player) return;
  for (let i = 0; i < count; i++) {
    if (eng.projectiles.length >= MAX_PROJECTILES) break;
    const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.42;
    eng.projectiles.push({
      x: player.x + Math.cos(a) * 18,
      y: player.y - 12,
      vx: Math.cos(a) * 350,
      vy: Math.sin(a) * 350,
      r: 7,
      id: 'whale_tide',
      color,
      glow: color,
      damage: Math.max(12, dmg),
      pierce: 1,
      armorPierce: false,
      homing: 8.5,
      split: 0,
      bounce: 0,
      chain: 0,
      critChance: 0.22,
      explodeRadius: 0,
      chillSec: 0,
      boomerang: false,
      onHit: null,
      onCrit: null,
      depth: 1,
      age: 0,
      spin: 0,
      life: 1.9,
      hitSet: new Set<BattleEntity>(),
      trail: [{ x: player.x, y: player.y - 12 }],
    });
  }
}

export function updateAssist(eng: BattleEngineHost, dt: number): void {
  const player = eng.player;
  if (!eng.loadout?.assist || !player) return;
  eng.assistOrbitAngle += dt * 2.1;
  if (eng.assistProcFlash > 0) eng.assistProcFlash = Math.max(0, eng.assistProcFlash - dt * 2.4);

  // Smooth elastic trailing familiar follow (swaps to right flank if player hugs left wall)
  const side = player.x < 86 ? 1 : -1;
  const tx = Math.max(24, Math.min(eng.w - 24, player.x + side * 48));
  const ty = Math.max(80, Math.min(eng.barrierY - 22, player.y - 10));
  if (!eng.assistPos) eng.assistPos = { x: tx, y: ty };
  const dx = tx - eng.assistPos.x;
  const dy = ty - eng.assistPos.y;
  const follow = Math.min(1, dt * 8.5);
  eng.assistPos.x += dx * follow;
  eng.assistPos.y += dy * follow;
  eng.assistTilt = Math.max(-0.22, Math.min(0.22, dx * 0.008));

  if (eng.assistBark) {
    eng.assistBark.timer -= dt;
    const barkCompat = eng.assistBark as { timer: number; life?: number };
    if (typeof barkCompat.life === 'number') {
      barkCompat.life = eng.assistBark.timer;
    }
    if (eng.assistBark.timer <= 0) eng.assistBark = null;
  }

  const assist = eng.loadout.assist;
  const id = assist.id;
  const p = assist.params || {};

  // Claude shield cooldown recharge
  if (id === 'assist_claude') {
    if (!eng.assistShieldReady) {
      eng.assistShieldCd -= dt;
      if (eng.assistShieldCd <= 0) {
        eng.assistShieldReady = true;
        eng._pushEffect({
          type: 'shockwave',
          x: player.x,
          y: player.y,
          maxR: 52,
          color: '#EA580C',
          life: 0.28,
          maxLife: 0.28,
        });
      }
    }
    return;
  }

  const periodicIds = new Set([
    'assist_nvidia',
    'assist_qwen',
    'skin_rheostat',
    'assist_ernie',
    'assist_spark',
    'assist_mistral',
  ]);
  if (!periodicIds.has(id)) return;

  const rateScale = id === 'skin_rheostat' && eng.movingBoost > 0.25 ? 1.35 : 1.0;
  eng.assistTimer -= dt * rateScale;
  if (eng.assistTimer > 0) return;

  const target = eng._findNearestEnemy(player.x, player.y, null, eng.h * 0.85);
  if (!target && id !== 'assist_nvidia') {
    eng.assistTimer = 0.25;
    return;
  }

  eng.assistTimer = p.cd || 6.0;
  const waveDmg = Math.round((36 + eng.wave * 15) * player.damageMult * (p.dmgScale || 1));

  if (id === 'assist_nvidia') {
    const clearR = 112;
    for (let i = eng.enemyBullets.length - 1; i >= 0; i--) {
      const b = eng.enemyBullets[i];
      if (Math.hypot(b.x - player.x, b.y - player.y) <= clearR) {
        eng._spawnBurst(b.x, b.y, '#76B900', 3, true);
        eng.enemyBullets.splice(i, 1);
      }
    }
    for (let i = eng.enemies.length - 1; i >= 0; i--) {
      const e = eng.enemies[i];
      if (!e || e.dead || e.entering) continue;
      if (Math.hypot(e.x - player.x, e.y - player.y) <= clearR + 58 + e.r) {
        eng._damageEnemy(e, Math.round(waveDmg * 1.45), true, '#76B900', 0, -35, '绿厂刀法', true);
      }
    }
    eng._pushEffect({
      type: 'shockwave',
      x: player.x,
      y: player.y,
      maxR: clearR + 30,
      color: '#76B900',
      color2: '#A3E635',
      life: 0.36,
      maxLife: 0.36,
    });
    audio.cast('context_blade');
    eng._triggerAssistBark(assist.card.bark ?? '', '#76B900');
  } else if (id === 'assist_qwen' && target) {
    const ax = eng.assistPos?.x ?? player.x - 46;
    const ay = eng.assistPos?.y ?? player.y - 12;
    eng.assistProcFlash = 0.85;
    eng.beams.push({
      x1: ax,
      y1: ay,
      x2: target.x,
      y2: target.y,
      width: 10,
      color: '#A855F7',
      life: 0.2,
      maxLife: 0.2,
    });
    eng._damageEnemy(target, Math.round(waveDmg * 0.92), false, '#A855F7', 0, -16, 'Qwen核', true);
    eng._spawnBurst(target.x, target.y, '#A855F7', 5, true);
  } else if (id === 'skin_rheostat' && target) {
    const visited = new Set<BattleEntity>();
    let cur: BattleEntity | null = target;
    let prevX = player.x;
    let prevY = player.y - 16;
    const maxTargets = p.targets || 3;
    for (let k = 0; k < maxTargets && cur; k++) {
      visited.add(cur);
      eng.beams.push({
        x1: prevX,
        y1: prevY,
        x2: cur.x,
        y2: cur.y,
        width: 7,
        color: '#22D3EE',
        life: 0.22,
        maxLife: 0.22,
      });
      eng._damageEnemy(cur, Math.round(waveDmg * 0.9), false, '#F59E0B', 0, -12, '电弧', false);
      prevX = cur.x;
      prevY = cur.y;
      cur = eng._findNearestEnemy(prevX, prevY, visited, 170);
    }
    audio.cast('moe_lance');
    eng._triggerAssistBark(assist.card.bark ?? '', '#F59E0B');
  } else if (id === 'assist_ernie' && target) {
    const r = p.radius || 92;
    eng._pushEffect({
      type: 'shockwave',
      x: target.x,
      y: target.y,
      maxR: r,
      color: '#2563EB',
      color2: '#93C5FD',
      life: 0.42,
      maxLife: 0.42,
    });
    for (let i = eng.enemies.length - 1; i >= 0; i--) {
      const e = eng.enemies[i];
      if (!e || e.dead || e.entering) continue;
      if (Math.hypot(e.x - target.x, e.y - target.y) <= r + e.r) {
        e.chillTimer = Math.max(e.chillTimer || 0, 2.4);
        eng._damageEnemy(e, Math.round(waveDmg * 1.05), false, '#60A5FA', 0, 0, '青花霜', false);
      }
    }
    audio.cast('kv_frost');
    eng._triggerAssistBark(assist.card.bark ?? '', '#60A5FA');
  } else if (id === 'assist_spark') {
    const r = p.radius || 140;
    eng._pushEffect({
      type: 'shockwave',
      x: player.x,
      y: player.y,
      maxR: r,
      color: '#F97316',
      color2: '#FDE047',
      life: 0.36,
      maxLife: 0.36,
    });
    for (let i = eng.enemies.length - 1; i >= 0; i--) {
      const e = eng.enemies[i];
      if (!e || e.dead || e.entering) continue;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d <= r + e.r) {
        const ang = Math.atan2(e.y - player.y, e.x - player.x);
        eng._damageEnemy(
          e,
          Math.round(waveDmg * 0.95),
          false,
          '#F97316',
          Math.cos(ang) * 190,
          Math.sin(ang) * 190 - 60,
          '声纹波',
          false,
        );
      }
    }
    audio.explode();
    eng._triggerAssistBark(assist.card.bark ?? '', '#F97316');
  } else if (id === 'assist_mistral' && target) {
    const baseAng = Math.atan2(target.y - player.y, target.x - player.x);
    [-0.22, 0, 0.22].forEach((off) => {
      if (eng.projectiles.length >= MAX_PROJECTILES) return;
      const a = baseAng + off;
      eng.projectiles.push({
        x: player.x,
        y: player.y - 12,
        vx: Math.cos(a) * 440,
        vy: Math.sin(a) * 440,
        r: 8,
        id: 'context_blade',
        color: '#F59E0B',
        glow: '#F59E0B',
        damage: Math.round(waveDmg * 0.85),
        pierce: 2,
        armorPierce: false,
        homing: 0,
        split: 0,
        bounce: 0,
        chain: 0,
        critChance: 0.22,
        explodeRadius: 0,
        chillSec: 0,
        boomerang: false,
        onHit: null,
        onCrit: null,
        depth: 1,
        age: 0,
        spin: 0,
        life: 1.4,
        hitSet: new Set<BattleEntity>(),
        trail: [{ x: player.x, y: player.y - 12 }],
      });
    });
    audio.cast('context_blade');
    eng._triggerAssistBark(assist.card.bark ?? '', '#F59E0B');
  }
}
