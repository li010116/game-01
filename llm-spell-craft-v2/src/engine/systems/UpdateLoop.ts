import { WAVE_CONFIGS } from '@/data/waves';
import { audio } from '@/services/audio/AudioEngine';
import type { BossSpec, EvolutionFormDef, SkinId } from '@/types';
import { MAX_EFFECTS, MAX_FLOATS, MAX_PARTICLES, MAX_PROJECTILES } from '../constants';
import type {
  BattleEngineHost,
  BattleEntity,
  OverflowSupplyResult,
  PlayerState,
} from '../types';

type BattleEngineExtended = BattleEngineHost & {
  applyOverflowSupply?: (label?: string) => OverflowSupplyResult;
};

const MEME_VFX: Partial<Record<SkinId, readonly [string, string, number]>> = {
  ascend: ['#FB7185', '#FACC15', 2.8],
  rheostat: ['#22D3EE', '#FDE047', 2.2],
  fortune: ['#FACC15', '#2DD4BF', 2.6],
  ptx: ['#F97316', '#38BDF8', 2.8],
  quant: ['#10B981', '#FACC15', 2.5],
  busy: ['#FDE047', '#38BDF8', 2.4],
};

const FLIGHT_SPARKLE_PROJ_CAP = Math.min(75, MAX_PROJECTILES);

export function addShake(
  eng: BattleEngineHost,
  amount: number,
  isMajor = false,
  dirX: number | null = null,
  dirY = 1,
): void {
  if (eng.clarityMode && !isMajor) return;
  if (!isMajor) {
    if (eng.shakeCooldown > 0 || amount < 2.2) return;
    eng.shakeCooldown = 0.22;
    const mag = Math.min(2.4, amount * 0.38);
    const dx = dirX != null ? dirX : (Math.random() - 0.5) * 0.5;
    const len = Math.hypot(dx, dirY) || 1;
    eng.camVx = (dx / len) * mag * 22;
    eng.camVy = (dirY / len) * mag * 26;
    eng.camZoom = Math.min(1.006, Math.max(eng.camZoom, 1 + mag * 0.0018));
    return;
  }
  const mag = Math.min(8.5, amount * 0.72);
  const dx = dirX != null ? dirX : Math.random() < 0.5 ? -0.4 : 0.4;
  const len = Math.hypot(dx, dirY) || 1;
  eng.camVx = (dx / len) * mag * 32;
  eng.camVy = (dirY / len) * mag * 36;
  eng.camZoom = Math.min(1.022, Math.max(eng.camZoom, 1 + mag * 0.002));
  eng.rumble = Math.min(5.2, Math.max(eng.rumble, mag * 0.52));
}

export function addHitstop(eng: BattleEngineHost, sec: number, isMajor = false): void {
  if (!isMajor) return;
  if (eng.hitstopCooldown > 0) return;
  eng.hitstopCooldown = 0.42;
  eng.hitstop = Math.min(0.04, Math.max(eng.hitstop, sec));
}

export function pushEffect(eng: BattleEngineHost, fx: BattleEntity): void {
  if (eng.effects.length >= MAX_EFFECTS) {
    const idx = eng.effects.findIndex((it) => !it.isUltimate);
    eng.effects.splice(idx >= 0 ? idx : 0, 1);
  }
  eng.effects.push(fx);
}

export function stepCameraSpring(eng: BattleEngineHost, rawDt: number): void {
  // Critically-damped spring — snaps back crisply with tangible arcade weight!
  const dt = Math.min(0.033, rawDt);
  const k = 320;
  const damp = 30;
  eng.camVx += (-k * eng.camX - damp * eng.camVx) * dt;
  eng.camVy += (-k * eng.camY - damp * eng.camVy) * dt;
  eng.camX = Math.max(-22, Math.min(22, eng.camX + eng.camVx * dt));
  eng.camY = Math.max(-22, Math.min(22, eng.camY + eng.camVy * dt));
  if (Math.abs(eng.camX) < 0.05 && Math.abs(eng.camVx) < 1.2) {
    eng.camX = 0;
    eng.camVx = 0;
  }
  if (Math.abs(eng.camY) < 0.05 && Math.abs(eng.camVy) < 1.2) {
    eng.camY = 0;
    eng.camVy = 0;
  }
  eng.camZoom += (1 - eng.camZoom) * Math.min(1, dt * 16);
  if (Math.abs(eng.camZoom - 1) < 0.0004) eng.camZoom = 1;
  eng.rumble = Math.max(0, eng.rumble - dt * 36);
}

function spawnBossFromSpec(eng: BattleEngineHost, bossSpec: BossSpec): void {
  (eng as unknown as { _spawnBoss(spec: BossSpec): void })._spawnBoss(bossSpec);
}

function updateEndSequences(eng: BattleEngineHost, rawDt: number): boolean {
  if (eng.defeatSeq) {
    eng.defeatSeq.elapsed += rawDt;
    eng._stepCameraSpring(rawDt);
    for (let i = eng.effects.length - 1; i >= 0; i--) {
      eng.effects[i].life -= rawDt * 0.85;
      if (eng.effects[i].life <= 0) eng.effects.splice(i, 1);
    }
    for (let i = eng.particles.length - 1; i >= 0; i--) {
      const pt = eng.particles[i];
      pt.life -= rawDt * 0.72;
      pt.x += pt.vx * rawDt * 0.45;
      pt.y += pt.vy * rawDt * 0.45;
      pt.vy += 120 * rawDt * 0.45;
      if (pt.life <= 0) eng.particles.splice(i, 1);
    }
    if (eng.defeatSeq.elapsed >= 1.2) {
      eng.defeatSeq = null;
      eng.timeScale = 1;
      eng._finishRun(false);
    }
    return true;
  }

  if (eng.victorySeq) {
    eng.victorySeq.elapsed += rawDt;
    eng._stepCameraSpring(rawDt);
    for (let i = eng.effects.length - 1; i >= 0; i--) {
      eng.effects[i].life -= rawDt * 0.85;
      if (eng.effects[i].life <= 0) eng.effects.splice(i, 1);
    }
    for (let i = eng.particles.length - 1; i >= 0; i--) {
      const pt = eng.particles[i];
      pt.life -= rawDt * 0.75;
      pt.x += pt.vx * rawDt * 0.6;
      pt.y += pt.vy * rawDt * 0.6;
      if (pt.life <= 0) eng.particles.splice(i, 1);
    }
    if (eng.victorySeq.elapsed >= 1.05) {
      eng.victorySeq = null;
      eng.timeScale = 1;
      eng._finishRun(true);
    }
    return true;
  }

  return false;
}

function updatePlayerMovement(
  eng: BattleEngineHost,
  player: PlayerState,
  form: EvolutionFormDef,
  dt: number,
  rawDt: number,
): void {
  const prevPx = player.x;
  const prevPy = player.y;
  let mx = 0;
  let my = 0;
  if (eng.keys.has('ArrowLeft') || eng.keys.has('KeyA')) mx -= 1;
  if (eng.keys.has('ArrowRight') || eng.keys.has('KeyD')) mx += 1;
  if (eng.keys.has('ArrowUp') || eng.keys.has('KeyW')) my -= 1;
  if (eng.keys.has('ArrowDown') || eng.keys.has('KeyS')) my += 1;
  if (mx || my) {
    const len = Math.hypot(mx, my);
    const effSpeed = player.speed * form.speedMult;
    player.x = eng._clampX(player.x + (mx / len) * effSpeed * dt);
    player.y = eng._clampY(player.y + (my / len) * effSpeed * dt);
    player.tilt = mx * 0.16;
  } else if (!eng.pointer.active) {
    player.tilt *= 0.86;
  }

  const movedDist = Math.hypot(player.x - prevPx, player.y - prevPy);
  if (movedDist > 1.2 || eng.pointer.active) {
    eng.movingBoost = Math.min(1, eng.movingBoost + dt * 4);
    // Tier 4-5 high-speed anime afterimages!
    if (
      form.tier >= 4 &&
      movedDist > 2.2 &&
      eng.afterimageCooldown <= 0 &&
      eng.afterimages.length < 6
    ) {
      eng.afterimageCooldown = form.tier >= 5 ? 0.045 : 0.065;
      eng.afterimages.push({
        x: prevPx,
        y: prevPy,
        tilt: player.tilt,
        color: form.tier >= 5 ? '#E879F9' : '#F59E0B',
        life: 0.22,
        maxLife: 0.22,
      });
    }
    if (
      Math.random() < 0.35 + (form.tier - 1) * 0.08 &&
      eng.particles.length < MAX_PARTICLES
    ) {
      let trailColor =
        eng.feverTimer > 0 ? '#FDE047' : form.tier >= 2 ? form.color : '#38BDF8';
      if (eng.skin === 'ascend') trailColor = Math.random() < 0.5 ? '#FB7185' : '#FACC15';
      else if (eng.skin === 'rheostat')
        trailColor = Math.random() < 0.55 ? '#22D3EE' : '#FDE047';
      else if (eng.skin === 'fortune')
        trailColor = Math.random() < 0.55 ? '#FACC15' : '#2DD4BF';
      else if (eng.skin === 'ptx') trailColor = Math.random() < 0.5 ? '#F97316' : '#38BDF8';
      else if (eng.skin === 'quant') trailColor = Math.random() < 0.55 ? '#10B981' : '#FACC15';
      else if (eng.skin === 'busy') trailColor = Math.random() < 0.5 ? '#FDE047' : '#7DD3FC';
      eng.particles.push({
        x: player.x + (Math.random() - 0.5) * 16,
        y: player.y + 14,
        vx: (Math.random() - 0.5) * (eng.skin === 'rheostat' || eng.skin === 'ptx' ? 42 : 22),
        vy: 28 + Math.random() * 20,
        r: eng.skin === 'ascend' || eng.skin === 'ptx' ? 3 : 2.5,
        color: trailColor,
        life: 0.25,
        maxLife: 0.25,
      });
    }
  } else {
    eng.movingBoost = Math.max(0, eng.movingBoost - dt * 3);
  }

  if (player.iFrames > 0) player.iFrames = Math.max(0, player.iFrames - dt);
  if (eng.shieldProcCd > 0) eng.shieldProcCd = Math.max(0, eng.shieldProcCd - dt);
  if (player.castFlash > 0) player.castFlash = Math.max(0, player.castFlash - dt * 5);
  if (player.castRecoil > 0) player.castRecoil = Math.max(0, player.castRecoil - dt * 28);
  eng._updateAssist(dt);
  eng._stepCameraSpring(rawDt);
  if (eng.shakeCooldown > 0) eng.shakeCooldown = Math.max(0, eng.shakeCooldown - rawDt);
  if (eng.hitstopCooldown > 0) eng.hitstopCooldown = Math.max(0, eng.hitstopCooldown - rawDt);
}

function updateWaveDirector(
  eng: BattleEngineHost,
  player: PlayerState,
  dt: number,
): boolean {
  // 2. Wave & Spawner Logic (12 mobs + 15 bosses + cache raids!)
  const spec = eng._getWaveSpec(eng.wave);
  eng.waveElapsed += dt;

  if (spec.cacheRaid && !eng.cacheRaidSpawned && eng.waveElapsed >= 2.2) {
    eng.cacheRaidSpawned = true;
    eng._spawnEnemy('cache');
    eng.cb.onWaveBanner?.('BONUS RAID', '脏缓存宝箱怪出没 · 击破掉圣遗物补给');
  }

  const bossDelay = spec.duration || 6;
  if (spec.boss && !eng.bossSpawnedForWave && eng.waveElapsed >= bossDelay) {
    eng.bossSpawnedForWave = true;
    audio.bossWarn();
    audio.setBgmMode('boss');
    eng.cb.onWaveBanner?.('BOSS APPROACHING', spec.boss.name);
    spawnBossFromSpec(eng, spec.boss);
  }

  eng.spawnTimer -= dt;
  const mobCap = eng.activeBoss ? 18 : 44;
  if (eng.spawnTimer <= 0 && eng.enemies.length < mobCap) {
    const type = spec.types[Math.floor(Math.random() * spec.types.length)];
    const formChance = eng.activeBoss
      ? eng.wave <= 9
        ? 0.25
        : 0.22
      : eng.wave === 1
        ? 0.32
        : eng.wave <= 9
          ? 0.39
          : 0.36;
    const ramp = Math.min(1, (eng.wave - 1) / 4);
    const rawRate = eng.diff?.rateMult || 1;
    const effRate = (1 + (rawRate - 1) * (0.45 + 0.55 * ramp)) * (eng.activeBoss ? 1.18 : 1);
    if (
      Math.random() < formChance &&
      type !== 'cache' &&
      type !== 'paywall' &&
      type !== 'crawler'
    ) {
      const patterns = eng.wave === 1 ? ['v', 'row'] : ['v', 'row', 'pincer'];
      eng._spawnFormation(type, patterns[Math.floor(Math.random() * patterns.length)]);
      eng.spawnTimer = spec.rate * (eng.wave <= 9 ? 1.62 : 1.7) * effRate;
    } else {
      eng._spawnEnemy(type);
      const dblChance = eng.activeBoss
        ? eng.wave <= 9
          ? 0.43
          : 0.38
        : eng.wave === 1
          ? 0.44
          : eng.wave <= 9
            ? 0.6
            : 0.56;
      if (Math.random() < dblChance && type !== 'cache') {
        const type2 = spec.types[Math.floor(Math.random() * spec.types.length)];
        if (type2 !== 'cache') eng._spawnEnemy(type2);
      }
      const tripleChance =
        eng.wave >= 4 ? (eng.wave <= 9 ? 0.3 : 0.28) : eng.wave >= 3 ? 0.2 : 0;
      if (!eng.activeBoss && tripleChance > 0 && Math.random() < tripleChance) {
        const type3 = spec.types[Math.floor(Math.random() * spec.types.length)];
        if (type3 !== 'cache') eng._spawnEnemy(type3);
      }
      // Small random chance of bonus Cache Mimic outside raid waves
      if (
        eng.wave >= 3 &&
        Math.random() < 0.035 &&
        !eng.enemies.some((e) => e.kind === 'cache')
      ) {
        eng._spawnEnemy('cache');
      }
      eng.spawnTimer = spec.rate * (0.72 + Math.random() * 0.26) * effRate;
    }
  }

  const waveCleared = spec.boss
    ? eng.bossSpawnedForWave && !eng.activeBoss
    : eng.waveElapsed >= spec.duration;
  if (waveCleared) {
    if (eng.wave === WAVE_CONFIGS.length && !eng.endless) {
      eng.victorySeq = { elapsed: 0 };
      eng._clearActiveInputs();
      eng.timeScale = 0.22;
      eng.screenFlash = 0.62;
      eng.screenFlashColor = '#38BDF8';
      eng.enemyBullets.length = 0;
      eng.telegraphs.length = 0;
      eng.cb.onWaveBanner?.(
        `STAGE ${WAVE_CONFIGS.length} CLEAR`,
        '英伟达 B200 皮衣女皇已讨伐 · 算力霸权终结',
      );
      eng._pushEffect({
        type: 'ult_supernova',
        x: eng.w * 0.5,
        y: eng.h * 0.36,
        maxR: eng.w * 0.85,
        color: '#38BDF8',
        color2: '#FDE047',
        life: 0.95,
        maxLife: 0.95,
        isUltimate: true,
      });
      eng._spawnBurst(eng.w * 0.32, eng.h * 0.32, '#38BDF8', 20, true);
      eng._spawnBurst(eng.w * 0.68, eng.h * 0.32, '#FDE047', 20, true);
      audio.ultimateFinisher();
      return true;
    }
    eng.wave += 1;
    eng.waveElapsed = 0;
    eng.spawnTimer = 0.05;
    eng.bossSpawnedForWave = false;
    eng.cacheRaidSpawned = false;
    eng.score += Math.round(620 * eng.wave * (eng.diff?.scoreMult || 1));
    const isMajor = Boolean(spec.boss?.major);
    const healAmt =
      (isMajor ? (eng.diff?.waveHeal ? 18 : 10) : eng.diff?.waveHeal || 0) +
      (eng.loadout?.waveHeal || 0);
    if (healAmt > 0) eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + healAmt);
    if ((eng.loadout?.waveUltGain ?? 0) > 0 && eng.loadout) {
      eng._addUltCharge(eng.loadout.waveUltGain, true);
    }
    if (eng.loadout?.assist?.id === 'assist_doubao') {
      eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#38BDF8');
    } else if (eng.loadout?.assist?.id === 'skin_ascend') {
      eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#F43F5E');
    }
    audio.setBgmMode('battle');
    eng._announceWave(eng.wave);
    if (eng.wave >= 9 && !eng.shieldUnlockAnnounced) {
      eng.shieldUnlockAnnounced = true;
      if (eng.floats.length < MAX_FLOATS) {
        eng.floats.push({
          x: eng.w * 0.5,
          y: Math.max(120, player.y - 76),
          text: '海外神殿高压区 · 算力护盾矩阵上线！',
          color: '#22D3EE',
          size: 14,
          crit: true,
          life: 1.75,
          maxLife: 1.75,
        });
      }
    }
    if (isMajor && !eng.defeatSeq && !eng.victorySeq) {
      if (eng.cb.shouldAutoConvertUpgrade?.({ isChest: false, isBossMajor: true })) {
        (eng as BattleEngineExtended).applyOverflowSupply?.('巨头赏金转化');
      } else {
        eng.paused = true;
        eng._clearActiveInputs();
        audio.setBgmMuffled(true);
        audio.levelUp();
        eng.cb.onLevelUp?.({
          reason: '巨头首领讨伐大赏 · 推理链免费 +1 槽',
          bonusSlot: true,
        });
        return true;
      }
    }
  }

  return false;
}

function updateAutoCast(
  eng: BattleEngineHost,
  player: PlayerState,
  form: EvolutionFormDef,
  dt: number,
): void {
  // 3. Auto-Cast Compiled Wand Spell Chain (tight fireRateMult cap so late-game stays clean & readable!)
  const rawFireMult =
    (eng.feverTimer > 0 ? 1.2 : 1) *
    (eng.awakeningTimer > 0 ? 1.1 : 1) *
    (1 + eng.movingBoost * 0.08 + (eng.loadout?.fireRateAdd || 0)) *
    form.fireRateMult;
  const fireRateMult = Math.min(1.42, rawFireMult);
  const castRange = eng._getCastRange();
  if (eng.enemies.length > 0 && eng.compiled) {
    for (const node of eng.compiled.casts) {
      node.timer -= dt * fireRateMult;
      if (node.timer <= 0) {
        const target = eng._findNearestEnemy(player.x, player.y, null, castRange);
        if (!target) {
          node.timer = 0.08;
          continue;
        }
        node.timer = node.cooldown;
        const ang = Math.atan2(target.y - player.y, target.x - player.x);
        eng._fireCastNode(node, player.x, player.y - 10, ang, 0);
        player.castFlash = 1;
        player.castRecoil = Math.min(5, player.castRecoil + 2.8);
        eng.cb.onSlotPulse?.(node.uid);

        // Evolution Stage II+ Orbiting Crystal Funnels: clean precision lock-on laser beams (zero stray bullet clutter!)
        if (form.funnels > 0) {
          eng.funnelCastCount += 1;
          if (eng.funnelCastCount % 4 === 0) {
            eng._fireFunnelBolts(form, node, target);
          }
        }
        // Evolution Stage III+ Wing Crescent Wave & Stage V Singularity Strike!
        if (form.tier >= 3) {
          eng.wingPulseCount += 1;
          if (eng.wingPulseCount % 10 === 0) {
            eng._fireWingPulse(form, node, ang);
            if (form.tier >= 5) {
              eng._triggerSingularityStrike(form, node);
            }
          }
        }

        const mvfx = MEME_VFX[eng.skin];
        if (mvfx && eng.particles.length < MAX_PARTICLES) {
          const burstCount = eng.castCount % 10 === 0 ? 7 : 2;
          for (let k = 0; k < burstCount; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = burstCount > 2 ? 70 + Math.random() * 65 : 32 + Math.random() * 28;
            eng.particles.push({
              x: player.x + (Math.random() - 0.5) * 14,
              y: player.y - 4 + (Math.random() - 0.5) * 10,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              r: mvfx[2],
              color: k % 2 === 0 ? mvfx[0] : mvfx[1],
              life: 0.32,
              maxLife: 0.32,
            });
          }
        }

        if (node.id === 'whale_tide' && eng.synergies.has('whale_fall')) {
          eng.castCount += 1;
          if (eng.castCount % 6 === 0) {
            eng._fireWhaleFallRing(node);
          }
        }
      }
    }
  }
}

function updateProjectiles(eng: BattleEngineHost, dt: number): void {
  // 4. Update Player Projectiles
  for (let i = eng.projectiles.length - 1; i >= 0; i--) {
    const p = eng.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      eng.projectiles.splice(i, 1);
      continue;
    }

    if (p.homing > 0) {
      const tgt = eng._findNearestEnemy(
        p.x,
        p.y,
        p.hitSet,
        Math.max(460, Math.round(eng.h * 0.66)),
      );
      if (tgt) {
        const desired = Math.atan2(tgt.y - p.y, tgt.x - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        let diff = desired - cur;
        if (!Number.isFinite(diff)) diff = 0;
        else diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const next = cur + Math.max(-p.homing * dt, Math.min(p.homing * dt, diff));
        const spd = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(next) * spd;
        p.vy = Math.sin(next) * spd;
      }
    }

    if (p.boomerang) {
      p.age += dt;
      p.spin += dt * 17;
      p.vy += 310 * dt;
    } else {
      p.age += dt;
      p.spin += dt * 10;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.trail) {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 7) p.trail.shift();
    }
    // Crisp flight sparkle motes for heavy spells (auto-throttled during dense storms!)
    if (
      eng.projectiles.length < FLIGHT_SPARKLE_PROJ_CAP &&
      eng.particles.length < MAX_PARTICLES - 50 &&
      (p.id === 'gpu_overheat' || p.id === 'kv_frost' || p.id === 'whale_tide') &&
      Math.random() < (p.id === 'gpu_overheat' ? 0.34 : 0.22)
    ) {
      eng.particles.push({
        x: p.x + (Math.random() - 0.5) * p.r,
        y: p.y + (Math.random() - 0.5) * p.r,
        vx: -p.vx * 0.08 + (Math.random() - 0.5) * 28,
        vy: -p.vy * 0.08 + (Math.random() - 0.5) * 28,
        r: p.id === 'gpu_overheat' ? 3.0 : 2.3,
        color:
          p.id === 'gpu_overheat'
            ? '#FDE047'
            : p.id === 'kv_frost'
              ? '#BAE6FD'
              : '#FDE047',
        streak: false,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Arena Boundary Bounce (top boundary cleanly visible below top HUD!)
    const topWall = eng.activeBoss ? 98 : 62;
    let bouncedWall = false;
    if (p.x < 10 && p.vx < 0) {
      p.x = 10;
      p.vx = -p.vx;
      bouncedWall = true;
    } else if (p.x > eng.w - 10 && p.vx > 0) {
      p.x = eng.w - 10;
      p.vx = -p.vx;
      bouncedWall = true;
    }
    if (p.y < topWall && p.vy < 0) {
      p.y = topWall;
      p.vy = -p.vy;
      bouncedWall = true;
    } else if (p.y > eng.barrierY && p.vy > 0) {
      p.y = eng.barrierY;
      p.vy = -p.vy;
      bouncedWall = true;
    }
    if (bouncedWall) {
      if (p.bounce > 0) {
        p.bounce -= 1;
        p.hitSet.clear();
        const nextWallTgt = eng._findNearestEnemy(p.x, p.y, null, 380);
        if (nextWallTgt) {
          const spd = Math.hypot(p.vx, p.vy);
          const na = Math.atan2(nextWallTgt.y - p.y, nextWallTgt.x - p.x);
          p.vx = Math.cos(na) * spd;
          p.vy = Math.sin(na) * spd;
        } else if (p.bouncedOnce) {
          // Avoid endless empty-arena wall ping-pong
          eng.projectiles.splice(i, 1);
          continue;
        }
        p.bouncedOnce = true;
        eng._pushEffect({
          type: 'shockwave',
          x: p.x,
          y: p.y,
          maxR: 20,
          color: '#60A5FA',
          life: 0.14,
          maxLife: 0.14,
        });
      } else {
        eng.projectiles.splice(i, 1);
        continue;
      }
    }

    // Collision against Enemies (skip mobs still zipping down past top HUD!)
    let alive = true;
    for (let j = eng.enemies.length - 1; j >= 0; j--) {
      const e = eng.enemies[j];
      if (!e || e.dead || e.entering || p.hitSet.has(e)) continue;
      if (e.phased && p.homing <= 0) continue; // Censor Ghost phased-out dodge unless RAG Homing!
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (dist <= e.r + p.r + 3) {
        p.hitSet.add(e);
        eng._onProjectileHit(p, e);
        if (p.pierce > 0) {
          p.pierce -= 1;
        } else if (p.bounce > 0) {
          p.bounce -= 1;
          p.bouncedOnce = true;
          const nextT = eng._findNearestEnemy(p.x, p.y, p.hitSet, 300);
          if (nextT) {
            const spd = Math.hypot(p.vx, p.vy);
            const na = Math.atan2(nextT.y - p.y, nextT.x - p.x);
            p.vx = Math.cos(na) * spd;
            p.vy = Math.sin(na) * spd;
          } else {
            p.vx = -p.vx;
            p.vy = -p.vy;
          }
        } else {
          alive = false;
          break;
        }
      }
    }
    if (!alive) eng.projectiles.splice(i, 1);
  }
}

function updateEnemies(eng: BattleEngineHost, dt: number): void {
  // 5. Update Enemies (12 Mob Behaviors + 15 Bosses)
  const paywallBoosters = eng.enemies.filter((e) => !e.dead && e.kind === 'paywall');
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const e = eng.enemies[i];
    if (e.dead) {
      eng.enemies.splice(i, 1);
      continue;
    }
    e.age += dt;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6.5);
    if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - dt * 7.2);
    if (e.chillTimer > 0) e.chillTimer = Math.max(0, e.chillTimer - dt);
    if (e.shieldTimer > 0) e.shieldTimer = Math.max(0, e.shieldTimer - dt);
    if (e.spawnArmorTimer > 0) e.spawnArmorTimer = Math.max(0, e.spawnArmorTimer - dt);
    if (e.stunTimer > 0) {
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      continue;
    }

    // Portal Entry Dash: zip cleanly past the top HUD into open sky before engaging!
    if (e.entering) {
      const dashSpd = Math.max(220, (e.spd || 60) * 3.0);
      e.y += dashSpd * dt;
      if (e.y >= (e.entryTargetY || 106)) {
        e.y = e.entryTargetY || 106;
        e.entering = false;
      }
      continue;
    }

    const slow = e.chillTimer > 0 ? 0.48 : 1;
    let payBoost = 1;
    if (!e.isBoss && e.kind !== 'paywall' && e.kind !== 'cache') {
      for (const pw of paywallBoosters) {
        if (Math.hypot(pw.x - e.x, pw.y - e.y) < 120) {
          payBoost = 1.28;
          break;
        }
      }
    }

    if (e.isBoss) {
      eng._updateBoss(e, dt * slow);
    } else {
      eng._updateMob(e, dt, slow * payBoost);
      if (e.dead) {
        eng.enemies.splice(i, 1);
        continue;
      }
    }
  }
}

function updateEnemyBullets(
  eng: BattleEngineHost,
  player: PlayerState,
  form: EvolutionFormDef,
  dt: number,
): boolean {
  // 6. Update Enemy Bullets + STG GRAZE System!
  for (let i = eng.enemyBullets.length - 1; i >= 0; i--) {
    const b = eng.enemyBullets[i];
    if (!b) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -34 || b.x > eng.w + 34 || b.y < -34 || b.y > eng.h + 34) {
      eng.enemyBullets.splice(i, 1);
      continue;
    }

    const d = Math.hypot(b.x - player.x, b.y - player.y);
    const hitDist = b.r + player.radius - 4.5;
    if (player.iFrames <= 0 && d < hitDist) {
      const bx = b.x;
      const by = b.y;
      const dmg = b.dmg || 11;
      const src = b.source || '敌方弹幕命中';
      eng.enemyBullets.splice(i, 1);
      eng._damageBarrier(dmg, src, 0.42);
      player.iFrames = Math.max(player.iFrames, 0.42);
      eng._spawnBurst(bx, by, '#F43F5E', 10, true);
      if (eng.defeatSeq) return true;
      i = Math.min(i, eng.enemyBullets.length);
      continue;
    }

    // GRAZE detection: passed within 28px (+chip bonus) of core without hitting!
    const grazeBonusR = eng.loadout?.grazeRadiusAdd || 0;
    if (!b.grazed && d < hitDist + 24 + grazeBonusR && d >= hitDist) {
      b.grazed = true;
      eng.grazeCount += 1;
      eng.score += Math.round(55 * (eng.diff?.scoreMult || 1));
      const grazeUltMult = 1 + (eng.loadout?.grazeUltAdd || 0);
      eng._addUltCharge(1.5 * grazeUltMult, true);
      audio.graze();
      eng._spawnBurst((b.x + player.x) * 0.5, (b.y + player.y) * 0.5, '#38BDF8', 4, true);
      if (eng.floats.length < MAX_FLOATS) {
        eng.floats.push({
          x: player.x + (Math.random() - 0.5) * 18,
          y: player.y - 24,
          text: 'GRAZE',
          color: '#38BDF8',
          size: 11,
          crit: false,
          life: 0.36,
          maxLife: 0.36,
        });
      }
      // Assist: Gemini Twin-Star Counter on Graze / Hailuo Graze Heal
      if (eng.loadout?.assist?.id === 'assist_gemini') {
        eng.assistGrazeCount += 1;
        const gp = eng.loadout.assist.params || {};
        if (eng.assistGrazeCount >= (gp.grazeEvery || 8)) {
          eng.assistGrazeCount = 0;
          eng._fireAssistHomingBolts(
            2,
            '#818CF8',
            Math.round((32 + eng.wave * 11) * (gp.dmgScale || 1)),
          );
          eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#818CF8');
        }
      } else if (eng.loadout?.assist?.id === 'assist_hailuo') {
        eng.assistGrazeCount += 1;
        if (eng.assistGrazeCount >= 20) {
          eng.assistGrazeCount = 0;
          const hpGain = eng.loadout.assist.params?.grazeHealAmt || 3;
          eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + hpGain);
          eng._triggerAssistBark(eng.loadout.assist.card.bark ?? '', '#FB7185');
        }
      }
      // Stage IV+ Graze Auto-Counter Barrage!
      if (form.tier >= 4) {
        eng.grazeCounterBurst += 1;
        const threshold = form.tier >= 5 ? 5 : 6;
        if (eng.grazeCounterBurst >= threshold) {
          eng.grazeCounterBurst = 0;
          eng._fireGrazeCounter(form);
        }
      }
      // Wave 9+ Graze Shield Recharge (dense bullet hell rewards bold dodging!)
      if (eng.wave >= 9 || eng.shieldGenLv > 0) {
        const maxS = eng._getMaxShields();
        if (maxS > 0 && eng.shieldCount < maxS) {
          eng.shieldGrazeProgress += 1;
          if (eng.shieldGrazeProgress >= eng._getShieldGrazeReq()) {
            eng.shieldGrazeProgress = 0;
            eng._grantShield(1, '擦弹充能 · 护盾 +1', '#38BDF8');
          }
        }
      }
    }
  }

  return false;
}

function updateTelegraphsAndPickups(
  eng: BattleEngineHost,
  player: PlayerState,
  dt: number,
): boolean {
  // 7. Update Danger Telegraphs
  for (let i = eng.telegraphs.length - 1; i >= 0; i--) {
    const tg = eng.telegraphs[i];
    tg.timer -= dt;
    if (tg.timer <= 0) {
      eng.telegraphs.splice(i, 1);
      if (tg.shape === 'circle') {
        eng._pushEffect({
          type: 'shockwave',
          x: tg.x,
          y: tg.y,
          maxR: tg.r * 1.15,
          color: tg.color || '#F43F5E',
          color2: '#FDE047',
          life: 0.32,
          maxLife: 0.32,
        });
        eng._spawnBurst(tg.x, tg.y, tg.color || '#F43F5E', 10, true);
        audio.explode();
        if (
          player.iFrames <= 0 &&
          Math.hypot(player.x - tg.x, player.y - tg.y) <= tg.r + player.radius * 0.4
        ) {
          eng._damageBarrier(tg.dmg || 13, tg.source || '高危区域轰炸', 0.55);
          player.iFrames = Math.max(player.iFrames, 0.55);
          if (eng.defeatSeq) return true;
        }
      } else {
        const x1 = tg.x1 ?? tg.x;
        const y1 = tg.y1 ?? 60;
        const x2 = tg.x2 ?? tg.x;
        const y2 = tg.y2 ?? eng.barrierY;
        const w = tg.width || 28;
        eng.beams.push({
          x1,
          y1,
          x2,
          y2,
          width: w,
          color: tg.color || '#F43F5E',
          life: 0.34,
          maxLife: 0.34,
        });
        audio.skyThunder();
        const dist = eng._pointToSegDist(player.x, player.y, x1, y1, x2, y2);
        if (player.iFrames <= 0 && dist < w * 0.52 + player.radius * 0.5) {
          eng._damageBarrier(tg.dmg || 16, tg.source || '首领高能光束', 0.6);
          player.iFrames = Math.max(player.iFrames, 0.6);
          if (eng.defeatSeq) return true;
        }
      }
    }
  }

  if (eng.paused || eng.defeatSeq || eng.victorySeq) return true;

  // 8. EXP Gems (Awakening auto-vacuums entire screen!) & Magnetic Field Pickups
  for (let i = eng.gems.length - 1; i >= 0; i--) {
    if (eng.paused || eng.defeatSeq || eng.victorySeq) break;
    const g = eng.gems[i];
    const dx = player.x - g.x;
    const dy = player.y - g.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (eng.awakeningTimer > 0 || g.magnet || dist < player.magnetR) {
      g.magnet = true;
      const spd = 510;
      g.vx = (dx / dist) * spd;
      g.vy = (dy / dist) * spd;
    } else {
      g.vx *= 0.92;
      g.vy = Math.min(72, g.vy + 105 * dt);
    }
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (dist < 26) {
      eng.gems.splice(i, 1);
      eng._gainExp(g.val);
      if (eng.paused || eng.defeatSeq || eng.victorySeq) break;
    } else if (g.y > eng.h + 24) {
      eng.gems.splice(i, 1);
    }
  }

  for (let i = eng.pickups.length - 1; i >= 0; i--) {
    if (eng.paused || eng.defeatSeq || eng.victorySeq) break;
    const pk = eng.pickups[i];
    pk.age += dt;
    pk.y += pk.vy * dt;
    const dist = Math.hypot(player.x - pk.x, player.y - pk.y);
    if (dist < 120 && dist > 1) {
      pk.x += ((player.x - pk.x) / dist) * 340 * dt;
      pk.y += ((player.y - pk.y) / dist) * 340 * dt;
    }
    if (dist < 32) {
      eng._collectPickup(pk);
      eng.pickups.splice(i, 1);
      if (eng.paused || eng.defeatSeq || eng.victorySeq) break;
    } else if (pk.y > eng.barrierY + 18 || pk.age > 15) {
      eng.pickups.splice(i, 1);
    }
  }

  return false;
}

function updateEffectsAndParticles(
  eng: BattleEngineHost,
  dt: number,
  rawDt: number,
): void {
  // 9. Particles, Effects, Beams, Floats
  for (let i = eng.particles.length - 1; i >= 0; i--) {
    const pt = eng.particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      eng.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
  }

  for (let i = eng.effects.length - 1; i >= 0; i--) {
    eng.effects[i].life -= dt;
    if (eng.effects[i].life <= 0) eng.effects.splice(i, 1);
  }

  for (let i = eng.beams.length - 1; i >= 0; i--) {
    eng.beams[i].life -= dt;
    if (eng.beams[i].life <= 0) eng.beams.splice(i, 1);
  }

  for (let i = eng.floats.length - 1; i >= 0; i--) {
    const f = eng.floats[i];
    f.life -= dt;
    f.y += (f.vy != null ? f.vy : -44) * dt;
    if (f.vy != null) f.vy *= 0.91;
    if (f.life <= 0) eng.floats.splice(i, 1);
  }

  // 10. DPS Window & HUD Emit
  const cutoff = eng.totalTime - 2.0;
  while (eng.dpsSamples.length && eng.dpsSamples[0].t < cutoff) eng.dpsSamples.shift();
  eng.hudTick += rawDt;
  if (eng.hudTick >= 0.09) {
    eng.hudTick = 0;
    eng._emitHud();
  }
}

export function updateFrame(eng: BattleEngineHost, dt: number, rawDt: number): void {
  eng.totalTime += dt;
  eng.barrierY = eng._computeBarrierY();

  if (eng.screenFlash > 0) eng.screenFlash = Math.max(0, eng.screenFlash - rawDt * 2.6);
  if (eng.barrierFlash > 0) eng.barrierFlash = Math.max(0, eng.barrierFlash - rawDt * 3.2);
  if (eng.awakeningTimer > 0) eng.awakeningTimer = Math.max(0, eng.awakeningTimer - dt);
  if (eng.evoFlashTimer > 0) eng.evoFlashTimer = Math.max(0, eng.evoFlashTimer - rawDt);
  if (eng.cotUltCooldown > 0) eng.cotUltCooldown = Math.max(0, eng.cotUltCooldown - dt);
  if (eng.afterimageCooldown > 0) {
    eng.afterimageCooldown = Math.max(0, eng.afterimageCooldown - rawDt);
  }
  for (let i = eng.afterimages.length - 1; i >= 0; i--) {
    eng.afterimages[i].life -= rawDt;
    if (eng.afterimages[i].life <= 0) eng.afterimages.splice(i, 1);
  }
  eng._updateUltimateSequence(rawDt);

  if (updateEndSequences(eng, rawDt)) return;

  if (eng.feverTimer > 0) eng.feverTimer = Math.max(0, eng.feverTimer - dt);
  if (eng.feverCooldown > 0) eng.feverCooldown = Math.max(0, eng.feverCooldown - dt);
  if (eng.comboTimer > 0) {
    eng.comboTimer -= dt;
    if (eng.comboTimer <= 0) eng.combo = 0;
  }
  if (eng.comboPop > 0) eng.comboPop = Math.max(0, eng.comboPop - rawDt * 5);

  const player = eng.player;
  if (!player) return;

  const form = eng.getForm();

  // 1. Player Movement
  updatePlayerMovement(eng, player, form, dt, rawDt);

  // 2. Wave & Spawner Logic
  if (updateWaveDirector(eng, player, dt)) return;

  // 3. Auto-Cast Compiled Wand Spell Chain
  updateAutoCast(eng, player, form, dt);

  // 4. Update Player Projectiles
  updateProjectiles(eng, dt);

  // 5. Update Enemies
  updateEnemies(eng, dt);

  // 6. Update Enemy Bullets + STG GRAZE System
  if (updateEnemyBullets(eng, player, form, dt)) return;

  // 7-8. Danger Telegraphs, EXP Gems & Magnetic Pickups
  if (updateTelegraphsAndPickups(eng, player, dt)) return;

  // 9-10. Particles, Effects, Beams, Floats, DPS Window & HUD Emit
  updateEffectsAndParticles(eng, dt, rawDt);
}
