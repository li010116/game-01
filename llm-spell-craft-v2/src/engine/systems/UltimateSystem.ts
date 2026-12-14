import { getSkinDef, SKIN_ATK_FX } from '@/data/skins';
import { audio } from '@/services/audio/AudioEngine';
import { MAX_FLOATS, MAX_PROJECTILES } from '../constants';
import type { BattleEngineHost, BattleEntity, UltimateTheme } from '../types';

// Keep MAX_FLOATS referenced for parity with subsystem constants
void MAX_FLOATS;

export function getUltimateTheme(eng: BattleEngineHost): UltimateTheme {
  const sk = getSkinDef(eng.skin);
  const form = eng.getForm();
  const baseTag = form.tier > 1 ? `${sk.ultTag} · ${form.roman}阶` : sk.ultTag;
  const fx = SKIN_ATK_FX[eng.skin];
  const c1 = fx ? fx.primary : (sk.accent || '#38BDF8');
  const c2 = fx ? fx.accent : '#FDE047';
  const tierMeta = {
    tier: form.tier,
    tierRoman: form.roman,
    tierCode: form.code,
    formColor: form.color,
    formColor2: form.color2,
    vfxScale: form.ultVfxScale,
    beats: form.ultBeats,
  };
  if (eng.synergies.has('compute_thunder')) {
    return {
      ...tierMeta,
      id: 'thunder',
      skin: eng.skin,
      badge: baseTag,
      title: `${sk.thunderTitle}${form.ultSuffix}`,
      shortName: sk.ultShort || '千亿算力天罚',
      desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 千亿算力天罚共振',
      color: c1,
      color2: c2,
    };
  }
  if (eng.synergies.has('liquid_melt')) {
    return {
      ...tierMeta,
      id: 'melt',
      skin: eng.skin,
      badge: baseTag,
      title: `${sk.meltTitle || '液冷超频 · 冰火相变核爆'}${form.ultSuffix}`,
      shortName: sk.ultShort || '液冷相变核爆',
      desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 液冷相变冻结共振',
      color: c1,
      color2: c2,
    };
  }
  if (eng.synergies.has('cot_engine') || eng.synergies.has('overclock_crit')) {
    return {
      ...tierMeta,
      id: 'prism',
      skin: eng.skin,
      badge: baseTag,
      title: `${sk.prismTitle || '满血 671B · 无限思维审判'}${form.ultSuffix}`,
      shortName: sk.ultShort || '满血思维审判',
      desc: form.tier > 1 ? form.ultUpgradeDesc : '消弹化晶 · 专属觉醒技 + 满血思维矩阵共振',
      color: c1,
      color2: c2,
    };
  }
  return {
    ...tierMeta,
    id: 'skin',
    skin: eng.skin,
    badge: baseTag,
    title: `${sk.ultTitle}${form.ultSuffix}`,
    shortName: sk.ultShort,
    desc: form.tier > 1 ? form.ultUpgradeDesc : `消弹化晶 · ${sk.short}专属觉醒大招`,
    color: c1,
    color2: c2,
  };
}

export function triggerUltimate(eng: BattleEngineHost): boolean {
  if (!eng.running || eng.paused || eng.defeatSeq || eng.victorySeq || eng.ultCharge < 100 || !eng.player) return false;
  const player = eng.player;
  eng.ultCharge = 0;
  const form = eng.getForm();
  const theme = eng._getUltimateTheme();
  audio.ultimate();
  eng.cb.onUltimateCutin?.(theme);

  // Gentle non-blinding tint + brief slow-mo for crisp anime Cut-In readability!
  eng.screenFlash = Math.min(0.5, 0.34 + (form.tier - 1) * 0.035);
  eng.screenFlashColor = form.tier >= 5 ? form.color : theme.color;
  eng._addShake(6.5 + (form.tier - 1) * 1.0, true, 0, -1);
  eng._addHitstop(0.032, true);
  eng.cutinTimer = 1.32;
  eng.timeScale = 0.18;
  const awakeDur = form.tier >= 5 ? 6.4 : (form.tier >= 4 ? 5.6 : 4.8);
  eng.awakeningTimer = awakeDur;
  const domLife = form.tier >= 4 ? 5.2 : 4.5;
  eng.ultDomain = {
    id: theme.id,
    tier: form.tier,
    tierRoman: form.roman,
    shortName: theme.shortName,
    color: form.tier >= 5 ? form.color : theme.color,
    color2: theme.color2,
    elapsed: 0,
    life: domLife,
    maxLife: domLife,
  };
  player.iFrames = Math.max(player.iFrames, form.tier >= 4 ? 2.6 : 2.0);
  if (form.tier >= 5) {
    eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + (eng.diffKey === 'nightmare' ? 4 : 6));
  }

  // Bullet Cancel -> turn every enemy bullet into magnet EXP crystals!
  for (const b of eng.enemyBullets) {
    eng._spawnBurst(b.x, b.y, theme.color2, 2, true);
    if (eng.gems.length < 150) {
      eng.gems.push({
        x: b.x,
        y: b.y,
        vx: (Math.random() - 0.5) * 80,
        vy: -40 - Math.random() * 40,
        val: 2,
        magnet: true,
      });
    }
  }
  eng.enemyBullets.length = 0;
  eng.telegraphs.length = 0;
  for (const g of eng.gems) g.magnet = true;

  eng._pushEffect({
    type: 'shockwave',
    x: player.x,
    y: player.y,
    maxR: eng.w * 0.85 * form.ultVfxScale,
    color: theme.color,
    color2: theme.color2,
    life: 0.52,
    maxLife: 0.52,
    isUltimate: true,
  });

  const baseDmg = Math.round((220 + eng.wave * 95) * player.damageMult * form.ultDmgMult);
  eng.ultSequence = {
    theme,
    tier: form.tier,
    totalSteps: form.ultBeats,
    baseDmg,
    elapsed: 0,
    step: 0,
  };

  // Assist: ChatGPT o1 Judgment Extra Holy Beams on Ultimate!
  if (eng.loadout?.assist?.id === 'assist_gpt') {
    const gp = eng.loadout.assist.params || {};
    const beamCount = gp.beams || 1;
    const beamDmg = Math.round(baseDmg * 0.72 * (gp.dmgScale || 1));
    const xs = beamCount >= 2 ? [eng.w * 0.34, eng.w * 0.66] : [eng.w * 0.5];
    xs.forEach((bx: number) => {
      eng.beams.push({
        x1: bx,
        y1: 10,
        x2: bx,
        y2: eng.barrierY,
        width: 42,
        color: '#FDE047',
        life: 0.62,
        maxLife: 0.62,
        isRainbow: false,
      });
      for (let i = eng.enemies.length - 1; i >= 0; i--) {
        const e = eng.enemies[i];
        if (!e || e.dead) continue;
        if (Math.abs(e.x - bx) <= e.r + 48) {
          eng._damageEnemy(e, beamDmg, true, '#FDE047', 0, -24, 'o1审判', true);
        }
      }
    });
    eng._triggerAssistBark(eng.loadout.assist.card.bark || '', '#FDE047');
  }
  return true;
}

export function updateUltimateSequence(eng: BattleEngineHost, rawDt: number): void {
  if (eng.ultDomain) {
    eng.ultDomain.elapsed += rawDt;
    eng.ultDomain.life -= rawDt;
    if (eng.ultDomain.life <= 0) eng.ultDomain = null;
  }
  if (!eng.ultSequence) return;
  const seq = eng.ultSequence;
  seq.elapsed += rawDt;
  if (seq.step === 0 && seq.elapsed >= 1.35) {
    seq.step = 1;
    fireUltWave(eng, seq, 1);
  } else if (seq.step === 1 && seq.elapsed >= 1.82) {
    seq.step = 2;
    fireUltWave(eng, seq, 2);
  } else if (seq.totalSteps >= 4 && seq.step === 2 && seq.elapsed >= 2.28) {
    seq.step = 3;
    fireUltWave(eng, seq, 3);
  } else if (seq.totalSteps >= 4 && seq.step === 3 && seq.elapsed >= 2.78) {
    seq.step = 4;
    fireUltWave(eng, seq, 4);
    eng.ultSequence = null;
  } else if (seq.totalSteps < 4 && seq.step === 2 && seq.elapsed >= 2.35) {
    seq.step = 3;
    fireUltWave(eng, seq, 3);
    eng.ultSequence = null;
  }
}

export function fireUltWave(eng: BattleEngineHost, seq: BattleEntity, step: number): void {
  const theme = seq.theme as UltimateTheme;
  const baseDmg = seq.baseDmg as number;
  const tier: number = seq.tier ?? 1;
  const totalSteps: number = seq.totalSteps ?? 3;
  const isFinisher = step === totalSteps;
  const isOverdriveBeat = totalSteps >= 4 && step === 3;
  const vfxScale = theme.vfxScale || 1;
  const dmg = Math.round(
    baseDmg * (isFinisher ? 1.55 : isOverdriveBeat ? 1.05 : step === 2 ? 0.92 : 0.78),
  );
  eng.enemyBullets.length = 0;
  eng.screenFlash = isFinisher ? Math.min(0.55, 0.42 + (tier - 1) * 0.03) : 0.22;
  eng.screenFlashColor = isFinisher ? theme.color2 : theme.color;
  eng._addShake((isFinisher ? 11.5 : 5.8) * (1 + (tier - 1) * 0.08), true, 0, -1);
  if (isFinisher) {
    eng._addHitstop(0.04, true);
    audio.ultimateFinisher();
  } else if (isOverdriveBeat) {
    audio.skyThunder();
    audio.explode();
  } else if (theme.id === 'melt') {
    audio.explode();
  } else if (theme.id === 'prism') {
    audio.cast('r1_beam');
  } else {
    audio.skyThunder();
  }

  const focus: BattleEntity =
    eng.activeBoss && !eng.activeBoss.dead
      ? { x: eng.activeBoss.x, y: eng.activeBoss.y }
      : { x: eng.w * 0.5, y: eng.h * 0.36 };
  const sorted = [...eng.enemies]
    .filter((e) => !e.dead && !e.entering)
    .sort((a, b) => (b.isBoss ? 1e9 : b.hp) - (a.isBoss ? 1e9 : a.hp));

  // Extra Tier 4-5 Overdrive Beat (Step 3 of 4): Orbital Judgement (Sky Bolts + Meteors + Mandala)
  if (isOverdriveBeat) {
    const boltCount = tier >= 5 ? 5 : 4;
    for (let k = 0; k < boltCount; k++) {
      const tgt = sorted[k % Math.max(1, sorted.length)];
      const tx = tgt ? tgt.x : eng.w * (0.14 + (k / Math.max(1, boltCount - 1)) * 0.72);
      const ty = tgt ? tgt.y : eng.h * (0.28 + (k % 2) * 0.14);
      eng._pushEffect({
        type: 'ult_bolt',
        x1: tx + (Math.random() - 0.5) * 32,
        y1: 48,
        x2: tx,
        y2: ty,
        width: Math.round(20 * vfxScale),
        color: theme.formColor || theme.color,
        color2: '#FDE047',
        life: 0.58,
        maxLife: 0.58,
        isUltimate: true,
      });
      eng._pushEffect({
        type: 'shockwave',
        x: tx,
        y: ty,
        maxR: Math.round(92 * vfxScale),
        color: theme.formColor || theme.color,
        color2: '#FDE047',
        life: 0.44,
        maxLife: 0.44,
        isUltimate: true,
      });
    }
    for (let m = 0; m < (tier >= 5 ? 3 : 2); m++) {
      const mx = eng.w * (0.24 + m * 0.26);
      const my = focus.y + (m - 1) * 38;
      eng._pushEffect({
        type: 'ult_meteor',
        x1: mx + 150,
        y1: my - 230,
        x2: mx,
        y2: my,
        color: theme.formColor || '#F59E0B',
        color2: '#FDE047',
        life: 0.56,
        maxLife: 0.56,
        isUltimate: true,
      });
    }
    eng._pushEffect({
      type: 'ult_bloom',
      x: focus.x,
      y: focus.y,
      maxR: Math.round(eng.w * 0.72 * vfxScale),
      color: theme.formColor || theme.color,
      color2: '#FDE047',
      life: 0.72,
      maxLife: 0.72,
      isUltimate: true,
    });
    eng._spawnBurst(focus.x, focus.y, '#FDE047', 22, true);
  } else {
    // Map final beat (step 4 in 4-beat mode) to beat 3 for existing bespoke animations
    const animStep = isFinisher ? 3 : step;
    // 4 Bespoke Multi-Layer Anime Finishers (full Magicraft craft: ult_bloom, ult_rift, ult_bolt, ult_icefield, ult_meteor, ult_supernova!)
    if (theme.id === 'thunder') {
      if (animStep === 1) {
        for (let k = 0; k < 3; k++) {
          const tgt = sorted[k % Math.max(1, sorted.length)];
          const tx = tgt ? tgt.x : eng.w * (0.22 + k * 0.28);
          const ty = tgt ? tgt.y : eng.h * 0.36;
          eng._pushEffect({
            type: 'ult_bolt',
            x1: tx + (Math.random() - 0.5) * 36,
            y1: 54,
            x2: tx,
            y2: ty,
            width: Math.round(16 * vfxScale),
            color: '#38BDF8',
            color2: '#FDE047',
            life: 0.54,
            maxLife: 0.54,
            isUltimate: true,
          });
          eng._pushEffect({
            type: 'shockwave',
            x: tx,
            y: ty,
            maxR: Math.round(112 * vfxScale),
            color: '#38BDF8',
            color2: '#FDE047',
            life: 0.44,
            maxLife: 0.44,
            isUltimate: true,
          });
          eng._spawnBurst(tx, ty, '#38BDF8', 16, true);
        }
      } else if (animStep === 2) {
        const nodes: Array<{ x: number; y: number }> = [];
        for (let k = 0; k < 4; k++) {
          const tgt = sorted[k % Math.max(1, sorted.length)];
          const tx = tgt
            ? tgt.x + (k > sorted.length - 1 ? (k - 1.5) * 44 : 0)
            : eng.w * (0.16 + k * 0.22);
          const ty = tgt ? tgt.y : eng.h * (0.28 + (k % 2) * 0.14);
          nodes.push({ x: tx, y: ty });
          eng._pushEffect({
            type: 'ult_bolt',
            x1: tx + (Math.random() - 0.5) * 28,
            y1: 54,
            x2: tx,
            y2: ty,
            width: Math.round(18 * vfxScale),
            color: '#60A5FA',
            color2: '#FDE047',
            life: 0.54,
            maxLife: 0.54,
            isUltimate: true,
          });
          eng._pushEffect({
            type: 'shockwave',
            x: tx,
            y: ty,
            maxR: Math.round(96 * vfxScale),
            color: '#38BDF8',
            color2: '#FDE047',
            life: 0.42,
            maxLife: 0.42,
            isUltimate: true,
          });
        }
        for (let i = 0; i < nodes.length - 1; i++) {
          eng._pushEffect({
            type: 'arc',
            x1: nodes[i].x,
            y1: nodes[i].y,
            x2: nodes[i + 1].x,
            y2: nodes[i + 1].y,
            color: '#FDE047',
            life: 0.48,
            maxLife: 0.48,
            isUltimate: true,
          });
        }
      } else {
        eng._pushEffect({
          type: 'ult_bolt',
          x1: focus.x,
          y1: 48,
          x2: focus.x,
          y2: focus.y + 26,
          width: Math.round(34 * vfxScale),
          color: '#38BDF8',
          color2: '#FDE047',
          life: 0.76,
          maxLife: 0.76,
          isUltimate: true,
        });
        eng.beams.push({
          x1: focus.x,
          y1: 54,
          x2: focus.x,
          y2: focus.y + 26,
          width: Math.round(48 * vfxScale),
          color: '#38BDF8',
          life: 0.62,
          maxLife: 0.62,
          isUltimate: true,
        });
        eng._pushEffect({
          type: 'shockwave',
          x: focus.x,
          y: focus.y,
          maxR: Math.round(225 * vfxScale),
          color: '#38BDF8',
          color2: '#FDE047',
          life: 0.6,
          maxLife: 0.6,
          isUltimate: true,
        });
        eng._pushEffect({
          type: 'shockwave',
          x: focus.x,
          y: focus.y,
          maxR: Math.round(145 * vfxScale),
          color: '#FDE047',
          color2: '#BAE6FD',
          life: 0.5,
          maxLife: 0.5,
          isUltimate: true,
        });
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * 2 * k) / 8;
          eng._pushEffect({
            type: 'arc',
            x1: focus.x,
            y1: focus.y,
            x2: focus.x + Math.cos(a) * 155 * vfxScale,
            y2: focus.y + Math.sin(a) * 155 * vfxScale,
            color: '#60A5FA',
            life: 0.54,
            maxLife: 0.54,
            isUltimate: true,
          });
        }
        eng._spawnBurst(focus.x, focus.y, '#FDE047', 26, true);
      }
    } else if (theme.id === 'melt') {
      if (animStep === 1) {
        eng._pushEffect({
          type: 'ult_icefield',
          x: eng.w * 0.5,
          y: eng.h * 0.4,
          maxR: Math.round(eng.w * 0.78 * vfxScale),
          color: '#22D3EE',
          color2: '#E0F2FE',
          life: 0.82,
          maxLife: 0.82,
          isUltimate: true,
        });
        for (const e of eng.enemies) {
          if (!e.dead && !e.entering) e.chillTimer = Math.max(e.chillTimer || 0, 5.2);
        }
      } else if (animStep === 2) {
        const pts: Array<{ x: number; y: number }> = sorted
          .slice(0, 5)
          .map((t) => ({ x: t.x as number, y: t.y as number }));
        if (!pts.length) {
          pts.push(
            { x: eng.w * 0.25, y: eng.h * 0.34 },
            { x: eng.w * 0.5, y: eng.h * 0.42 },
            { x: eng.w * 0.75, y: eng.h * 0.32 },
          );
        }
        for (const pt of pts) {
          eng._pushEffect({
            type: 'ult_meteor',
            x1: pt.x + 140,
            y1: pt.y - 220,
            x2: pt.x,
            y2: pt.y,
            color: '#FB923C',
            color2: '#FDE047',
            life: 0.54,
            maxLife: 0.54,
            isUltimate: true,
          });
          eng._pushEffect({
            type: 'firenova',
            x: pt.x,
            y: pt.y,
            maxR: Math.round(122 * vfxScale),
            color: '#FB923C',
            color2: '#E879F9',
            life: 0.48,
            maxLife: 0.48,
            isUltimate: true,
          });
          eng._spawnBurst(pt.x, pt.y, '#FB923C', 14, true);
        }
      } else {
        eng._pushEffect({
          type: 'ult_supernova',
          x: focus.x,
          y: focus.y,
          maxR: Math.round(eng.w * 0.84 * vfxScale),
          color: '#FB923C',
          color2: '#E879F9',
          life: 0.88,
          maxLife: 0.88,
          isUltimate: true,
        });
        eng._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
      }
    } else if (theme.id === 'prism') {
      if (animStep === 1) {
        [eng.w * 0.2, eng.w * 0.8].forEach((bx: number) => {
          eng.beams.push({
            x1: bx,
            y1: 56,
            x2: bx,
            y2: eng.barrierY,
            width: Math.round(38 * vfxScale),
            color: '#F43F5E',
            life: 0.56,
            maxLife: 0.56,
            isUltimate: true,
            isRainbow: true,
          });
          eng._pushEffect({
            type: 'shockwave',
            x: bx,
            y: focus.y,
            maxR: Math.round(112 * vfxScale),
            color: '#F43F5E',
            color2: '#38BDF8',
            life: 0.44,
            maxLife: 0.44,
            isUltimate: true,
          });
        });
      } else if (animStep === 2) {
        eng.beams.push({
          x1: 14,
          y1: 62,
          x2: eng.w - 14,
          y2: eng.barrierY,
          width: Math.round(40 * vfxScale),
          color: '#38BDF8',
          life: 0.58,
          maxLife: 0.58,
          isUltimate: true,
          isRainbow: true,
        });
        eng.beams.push({
          x1: eng.w - 14,
          y1: 62,
          x2: 14,
          y2: eng.barrierY,
          width: Math.round(40 * vfxScale),
          color: '#FDE047',
          life: 0.58,
          maxLife: 0.58,
          isUltimate: true,
          isRainbow: true,
        });
        eng._pushEffect({
          type: 'shockwave',
          x: eng.w * 0.5,
          y: eng.h * 0.42,
          maxR: Math.round(155 * vfxScale),
          color: '#38BDF8',
          color2: '#FDE047',
          life: 0.5,
          maxLife: 0.5,
          isUltimate: true,
        });
      } else {
        eng.beams.push({
          x1: focus.x,
          y1: 54,
          x2: focus.x,
          y2: eng.barrierY,
          width: Math.round(68 * vfxScale),
          color: '#FDE047',
          life: 0.82,
          maxLife: 0.82,
          isUltimate: true,
          isRainbow: true,
        });
        eng._pushEffect({
          type: 'ult_supernova',
          x: focus.x,
          y: focus.y,
          maxR: Math.round(225 * vfxScale),
          color: '#38BDF8',
          color2: '#F43F5E',
          life: 0.78,
          maxLife: 0.78,
          isUltimate: true,
        });
        eng._spawnBurst(focus.x, focus.y, '#FDE047', 28, true);
      }
    } else {
      fireSkinUltimateBeat(eng, animStep, theme, focus, sorted, dmg);
    }

    // ===== EVOLUTION TIER ULTIMATE VFX UPGRADES (STAGE II ~ STAGE V) =====
    if (tier >= 2 && step === 1) {
      const extraVolley = tier >= 5 ? 12 : (tier >= 4 ? 10 : (tier >= 3 ? 8 : 6));
      spawnUltVolley(eng, extraVolley, dmg, theme.formColor || theme.color2, 9.5 + (tier - 2) * 0.8, 540);
      if (eng.player) {
        eng._pushEffect({
          type: 'shockwave',
          x: eng.player.x,
          y: eng.player.y,
          maxR: Math.round(145 * vfxScale),
          color: theme.formColor || '#22D3EE',
          color2: '#FDE047',
          life: 0.44,
          maxLife: 0.44,
          isUltimate: true,
        });
      }
      if (tier >= 5) {
        [eng.w * 0.16, eng.w * 0.84].forEach((bx: number) => {
          eng.beams.push({
            x1: bx,
            y1: 52,
            x2: bx,
            y2: eng.barrierY,
            width: 32,
            color: '#E879F9',
            life: 0.52,
            maxLife: 0.52,
            isUltimate: true,
            isRainbow: true,
          });
        });
      }
    }
    if (tier >= 3 && step === 2) {
      const riftCount = tier >= 5 ? 6 : 2;
      for (let r = 0; r < riftCount; r++) {
        const ang =
          riftCount === 2 ? (r === 0 ? 0.42 : Math.PI - 0.42) : (Math.PI * r) / riftCount + 0.12;
        const span = Math.max(eng.w, eng.h) * 0.58;
        eng._pushEffect({
          type: 'ult_rift',
          x1: focus.x - Math.cos(ang) * span,
          y1: focus.y - Math.sin(ang) * span,
          x2: focus.x + Math.cos(ang) * span,
          y2: focus.y + Math.sin(ang) * span,
          width: Math.round(20 * vfxScale),
          color: r % 2 === 0 ? (theme.formColor || '#818CF8') : '#38BDF8',
          color2: '#FDE047',
          life: 0.56,
          maxLife: 0.56,
          isUltimate: true,
        });
      }
    }
    if (tier >= 5 && isFinisher) {
      // STAGE V SINGULARITY FINISHER: Cosmic Prism Singularity + Center Rainbow Orbital Cannon + 12-Ray Starburst!
      eng.beams.push({
        x1: focus.x,
        y1: 48,
        x2: focus.x,
        y2: eng.barrierY,
        width: 78,
        color: '#E879F9',
        life: 0.9,
        maxLife: 0.9,
        isUltimate: true,
        isRainbow: true,
      });
      eng._pushEffect({
        type: 'ult_singularity',
        x: focus.x,
        y: focus.y,
        maxR: Math.round(eng.w * 0.92),
        color: '#E879F9',
        color2: '#FDE047',
        life: 0.96,
        maxLife: 0.96,
        isUltimate: true,
      });
      for (let r = 0; r < 6; r++) {
        const ang = (Math.PI * r) / 6;
        const span = Math.max(eng.w, eng.h) * 0.62;
        eng._pushEffect({
          type: 'ult_rift',
          x1: focus.x - Math.cos(ang) * span,
          y1: focus.y - Math.sin(ang) * span,
          x2: focus.x + Math.cos(ang) * span,
          y2: focus.y + Math.sin(ang) * span,
          width: 24,
          color: r % 2 === 0 ? '#E879F9' : '#38BDF8',
          color2: '#FDE047',
          life: 0.68,
          maxLife: 0.68,
          isUltimate: true,
        });
      }
      spawnUltVolley(eng, 14, dmg, '#E879F9', 11, 560);
      eng._spawnBurst(focus.x, focus.y, '#E879F9', 26, true);
      eng._spawnBurst(focus.x, focus.y, '#FDE047', 22, true);
    } else if (tier >= 4 && isFinisher) {
      eng._pushEffect({
        type: 'ult_singularity',
        x: focus.x,
        y: focus.y,
        maxR: Math.round(eng.w * 0.78),
        color: '#F59E0B',
        color2: '#FDE047',
        life: 0.82,
        maxLife: 0.82,
        isUltimate: true,
      });
    }
  }

  const finTag = theme.shortName || '觉醒';
  const skinDmgMult = theme.skin === 'ascend' ? 1.15 : 1.0;
  const bossCapPct = isFinisher ? 0.13 + (tier - 1) * 0.015 : 0.08 + (tier - 1) * 0.008;
  for (let i = eng.enemies.length - 1; i >= 0; i--) {
    const e = eng.enemies[i];
    if (!e || e.dead || e.entering) continue;
    if (theme.id === 'melt' || theme.skin === 'busy') e.chillTimer = Math.max(e.chillTimer || 0, 3.6);
    const rawHit = Math.round((e.isBoss ? dmg * 0.65 : dmg) * skinDmgMult);
    const hitDmg = e.isBoss ? Math.min(rawHit, Math.round(e.maxHp * bossCapPct)) : rawHit;
    const label = isFinisher && e.isBoss ? `${finTag}·${theme.tierRoman}阶 ${hitDmg}!!` : null;
    eng._damageEnemy(e, hitDmg, true, theme.color2, 0, e.isBoss ? -6 : -24, label, true);
  }
}

export function spawnUltVolley(
  eng: BattleEngineHost,
  count: number,
  dmg: number,
  color: string,
  radius = 9.5,
  speed = 520,
): void {
  if (!eng.player) return;
  const player = eng.player;
  for (let k = 0; k < count; k++) {
    if (eng.projectiles.length >= MAX_PROJECTILES) break;
    const a = (Math.PI * 2 * k) / count + eng.totalTime;
    eng.projectiles.push({
      x: player.x,
      y: player.y - 12,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: radius,
      id: 'whale_tide',
      color,
      glow: color,
      damage: Math.round(dmg * 0.36),
      pierce: 2,
      armorPierce: true,
      homing: 8.5,
      split: 0,
      bounce: 0,
      chain: 0,
      critChance: 0.45,
      explodeRadius: 0,
      chillSec: 0,
      boomerang: false,
      onHit: null,
      onCrit: null,
      depth: 2,
      age: 0,
      spin: 0,
      life: 1.5,
      hitSet: new Set(),
      trail: [{ x: player.x, y: player.y - 12 }],
    });
  }
}

export function fireSkinUltimateBeat(
  eng: BattleEngineHost,
  step: number,
  theme: UltimateTheme,
  focus: BattleEntity | null,
  sorted: BattleEntity[],
  dmg: number,
): void {
  const sk = theme.skin || 'academy';
  const c1 = theme.color || '#38BDF8';
  const c2 = theme.color2 || '#FDE047';
  const targetFocus: { x: number; y: number } = focus
    ? { x: focus.x as number, y: focus.y as number }
    : { x: eng.w * 0.5, y: eng.h * 0.36 };
  const px = eng.player ? eng.player.x : eng.w * 0.5;
  const py = eng.player ? eng.player.y : eng.barrierY - 40;

  if (sk === 'pajama') {
    if (step === 1) {
      eng._pushEffect({
        type: 'ult_bloom',
        x: px,
        y: py,
        maxR: 185,
        color: '#60A5FA',
        color2: '#FDE047',
        life: 0.65,
        maxLife: 0.65,
        isUltimate: true,
      });
    } else if (step === 2) {
      spawnUltVolley(eng, 14, dmg, '#60A5FA', 11.5, 480);
      eng._pushEffect({
        type: 'shockwave',
        x: px,
        y: py,
        maxR: 205,
        color: '#60A5FA',
        color2: '#E0F2FE',
        life: 0.5,
        maxLife: 0.5,
        isUltimate: true,
      });
    } else {
      eng._pushEffect({
        type: 'ult_supernova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 210,
        color: '#60A5FA',
        color2: '#FDE047',
        life: 0.78,
        maxLife: 0.78,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FDE047', 24, true);
    }
    return;
  }

  if (sk === 'liangsheng' || sk === 'cyber') {
    const beamCol = sk === 'cyber' ? '#E879F9' : '#3B82F6';
    if (step === 1) {
      [eng.w * 0.22, eng.w * 0.78].forEach((bx: number) => {
        eng.beams.push({
          x1: bx,
          y1: 54,
          x2: bx,
          y2: eng.barrierY,
          width: 38,
          color: beamCol,
          life: 0.56,
          maxLife: 0.56,
          isUltimate: true,
          isRainbow: sk === 'cyber',
        });
        eng._pushEffect({
          type: 'shockwave',
          x: bx,
          y: targetFocus.y,
          maxR: 110,
          color: beamCol,
          color2: c2,
          life: 0.44,
          maxLife: 0.44,
          isUltimate: true,
        });
      });
    } else if (step === 2) {
      eng.beams.push({
        x1: 14,
        y1: 64,
        x2: eng.w - 14,
        y2: eng.barrierY,
        width: 38,
        color: c1,
        life: 0.56,
        maxLife: 0.56,
        isUltimate: true,
        isRainbow: sk === 'cyber',
      });
      eng.beams.push({
        x1: eng.w - 14,
        y1: 64,
        x2: 14,
        y2: eng.barrierY,
        width: 38,
        color: c2,
        life: 0.56,
        maxLife: 0.56,
        isUltimate: true,
        isRainbow: sk === 'cyber',
      });
    } else {
      eng.beams.push({
        x1: targetFocus.x,
        y1: 52,
        x2: targetFocus.x,
        y2: eng.barrierY,
        width: 64,
        color: beamCol,
        life: 0.78,
        maxLife: 0.78,
        isUltimate: true,
        isRainbow: sk === 'cyber',
      });
      eng._pushEffect({
        type: 'ult_supernova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 225,
        color: beamCol,
        color2: c2,
        life: 0.75,
        maxLife: 0.75,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, c2, 26, true);
    }
    return;
  }

  if (sk === 'spring') {
    if (step === 1) {
      spawnUltVolley(eng, 12, dmg, '#FB7185', 9.5, 510);
    } else if (step === 2) {
      [0.24, 0.5, 0.76].forEach((rx: number, idx: number) => {
        const fx = eng.w * rx;
        const fy = eng.h * (idx === 1 ? 0.28 : 0.4);
        eng._pushEffect({
          type: 'firenova',
          x: fx,
          y: fy,
          maxR: 135,
          color: '#FB7185',
          color2: '#FACC15',
          life: 0.52,
          maxLife: 0.52,
          isUltimate: true,
        });
        eng._spawnBurst(fx, fy, '#FACC15', 14, true);
      });
    } else {
      eng._pushEffect({
        type: 'ult_supernova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 235,
        color: '#FB7185',
        color2: '#FACC15',
        life: 0.82,
        maxLife: 0.82,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FACC15', 28, true);
    }
    return;
  }

  if (sk === 'ascend') {
    if (step === 1) {
      eng.beams.push({
        x1: targetFocus.x,
        y1: 52,
        x2: targetFocus.x,
        y2: eng.barrierY,
        width: 52,
        color: '#FB7185',
        life: 0.56,
        maxLife: 0.56,
        isUltimate: true,
      });
      eng._pushEffect({
        type: 'shockwave',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 165,
        color: '#FB7185',
        color2: '#FACC15',
        life: 0.48,
        maxLife: 0.48,
        isUltimate: true,
      });
    } else if (step === 2) {
      eng.beams.push({
        x1: 12,
        y1: targetFocus.y,
        x2: eng.w - 12,
        y2: targetFocus.y,
        width: 44,
        color: '#FACC15',
        life: 0.54,
        maxLife: 0.54,
        isUltimate: true,
      });
      spawnUltVolley(eng, 8, dmg, '#FB7185', 10, 560);
    } else {
      eng._pushEffect({
        type: 'ult_supernova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: eng.w * 0.86,
        color: '#FB7185',
        color2: '#FACC15',
        life: 0.85,
        maxLife: 0.85,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FACC15', 30, true);
    }
    return;
  }

  if (sk === 'rheostat') {
    if (step === 1 || step === 2) {
      for (let k = 0; k < 4; k++) {
        const tgt = sorted[k % Math.max(1, sorted.length)];
        const tx = tgt ? tgt.x : eng.w * (0.16 + k * 0.22);
        const ty = tgt ? tgt.y : eng.h * 0.36;
        eng._pushEffect({
          type: 'ult_bolt',
          x1: tx + (Math.random() - 0.5) * 28,
          y1: 50,
          x2: tx,
          y2: ty,
          width: 20,
          color: '#22D3EE',
          color2: '#FDE047',
          life: 0.52,
          maxLife: 0.52,
          isUltimate: true,
        });
        eng._pushEffect({
          type: 'shockwave',
          x: tx,
          y: ty,
          maxR: 98,
          color: '#22D3EE',
          color2: '#FDE047',
          life: 0.42,
          maxLife: 0.42,
          isUltimate: true,
        });
      }
    } else {
      eng.beams.push({
        x1: targetFocus.x,
        y1: 50,
        x2: targetFocus.x,
        y2: targetFocus.y + 24,
        width: 52,
        color: '#22D3EE',
        life: 0.68,
        maxLife: 0.68,
        isUltimate: true,
      });
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8;
        eng._pushEffect({
          type: 'arc',
          x1: targetFocus.x,
          y1: targetFocus.y,
          x2: targetFocus.x + Math.cos(a) * 165,
          y2: targetFocus.y + Math.sin(a) * 165,
          color: '#FDE047',
          life: 0.56,
          maxLife: 0.56,
          isUltimate: true,
        });
      }
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FDE047', 26, true);
    }
    return;
  }

  if (sk === 'fortune') {
    if (step === 1) {
      eng.barrierHp = Math.min(eng.barrierMaxHp, eng.barrierHp + (eng.diffKey === 'nightmare' ? 5 : 6));
      eng._pushEffect({
        type: 'ult_bloom',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: eng.w * 0.78,
        color: '#FACC15',
        color2: '#2DD4BF',
        life: 0.76,
        maxLife: 0.76,
        isUltimate: true,
      });
    } else if (step === 2) {
      for (let r = 0; r < 8; r++) {
        const ang = (Math.PI * r) / 4;
        const span = eng.w * 0.52;
        eng._pushEffect({
          type: 'ult_rift',
          x1: targetFocus.x - Math.cos(ang) * span,
          y1: targetFocus.y - Math.sin(ang) * span,
          x2: targetFocus.x + Math.cos(ang) * span,
          y2: targetFocus.y + Math.sin(ang) * span,
          width: 18,
          color: r % 2 === 0 ? '#FACC15' : '#2DD4BF',
          color2: '#FEF08A',
          life: 0.54,
          maxLife: 0.54,
          isUltimate: true,
        });
      }
    } else {
      eng._pushEffect({
        type: 'shockwave',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: eng.w * 0.86,
        color: '#FACC15',
        color2: '#2DD4BF',
        life: 0.62,
        maxLife: 0.62,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FACC15', 26, true);
    }
    return;
  }

  if (sk === 'ptx') {
    if (step === 1) {
      for (let k = 0; k < 5; k++) {
        const yOff = 120 + k * 70;
        eng._pushEffect({
          type: 'ult_rift',
          x1: 14,
          y1: yOff,
          x2: eng.w - 14,
          y2: yOff - 55,
          width: 20,
          color: k % 2 === 0 ? '#F97316' : '#38BDF8',
          color2: '#FDE047',
          life: 0.5,
          maxLife: 0.5,
          isUltimate: true,
        });
      }
    } else if (step === 2) {
      spawnUltVolley(eng, 12, dmg, '#F97316', 9.5, 560);
    } else {
      eng._pushEffect({
        type: 'firenova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 225,
        color: '#F97316',
        color2: '#38BDF8',
        life: 0.68,
        maxLife: 0.68,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#F97316', 28, true);
    }
    return;
  }

  if (sk === 'quant') {
    if (step === 1 || step === 2) {
      const base = step === 1 ? 0 : 2;
      for (let k = 0; k < 3; k++) {
        const bx = eng.w * (0.16 + (base + k) * 0.17);
        const topY = Math.max(54, 240 - (base + k) * 42);
        eng.beams.push({
          x1: bx,
          y1: topY,
          x2: bx,
          y2: eng.barrierY,
          width: 32,
          color: k % 2 === 0 ? '#10B981' : '#FACC15',
          life: 0.58,
          maxLife: 0.58,
          isUltimate: true,
        });
        eng._pushEffect({
          type: 'shockwave',
          x: bx,
          y: topY + 40,
          maxR: 88,
          color: '#10B981',
          color2: '#FACC15',
          life: 0.42,
          maxLife: 0.42,
          isUltimate: true,
        });
      }
    } else {
      eng._pushEffect({
        type: 'ult_supernova',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 220,
        color: '#10B981',
        color2: '#FACC15',
        life: 0.8,
        maxLife: 0.8,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FACC15', 26, true);
    }
    return;
  }

  if (sk === 'busy') {
    if (step === 1) {
      eng._pushEffect({
        type: 'ult_icefield',
        x: eng.w * 0.5,
        y: eng.h * 0.4,
        maxR: eng.w * 0.8,
        color: '#38BDF8',
        color2: '#FDE047',
        life: 0.78,
        maxLife: 0.78,
        isUltimate: true,
      });
    } else if (step === 2) {
      eng._pushEffect({
        type: 'shockwave',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: 210,
        color: '#FDE047',
        color2: '#38BDF8',
        life: 0.52,
        maxLife: 0.52,
        isUltimate: true,
      });
      eng._addShake(7.0, true, 0, 1);
    } else {
      eng._pushEffect({
        type: 'shockwave',
        x: targetFocus.x,
        y: targetFocus.y,
        maxR: eng.w * 0.9,
        color: '#FDE047',
        color2: '#38BDF8',
        life: 0.62,
        maxLife: 0.62,
        isUltimate: true,
      });
      eng._spawnBurst(targetFocus.x, targetFocus.y, '#FDE047', 28, true);
    }
    return;
  }

  // Default academy: DeepWhale Mandala + 10 Homing Whales + 6-Ray Rift Slashes
  if (step === 1) {
    eng._pushEffect({
      type: 'ult_bloom',
      x: targetFocus.x,
      y: targetFocus.y,
      maxR: eng.w * 0.74,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.72,
      maxLife: 0.72,
      isUltimate: true,
    });
    eng._pushEffect({
      type: 'ult_rift',
      x1: 16,
      y1: targetFocus.y - 72,
      x2: eng.w - 16,
      y2: targetFocus.y + 58,
      width: 20,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.52,
      maxLife: 0.52,
      isUltimate: true,
    });
    eng._pushEffect({
      type: 'ult_rift',
      x1: eng.w - 16,
      y1: targetFocus.y - 72,
      x2: 16,
      y2: targetFocus.y + 58,
      width: 20,
      color: '#60A5FA',
      color2: '#E0F2FE',
      life: 0.52,
      maxLife: 0.52,
      isUltimate: true,
    });
  } else if (step === 2) {
    spawnUltVolley(eng, 10, dmg, '#38BDF8', 9.5, 530);
    eng._pushEffect({
      type: 'shockwave',
      x: px,
      y: py,
      maxR: 175,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.46,
      maxLife: 0.46,
      isUltimate: true,
    });
  } else {
    eng._pushEffect({
      type: 'shockwave',
      x: targetFocus.x,
      y: targetFocus.y,
      maxR: eng.w * 0.86,
      color: '#38BDF8',
      color2: '#FDE047',
      life: 0.58,
      maxLife: 0.58,
      isUltimate: true,
    });
    for (let r = 0; r < 6; r++) {
      const ang = (Math.PI * r) / 6 + 0.16;
      const span = Math.max(eng.w, eng.h) * 0.54;
      eng._pushEffect({
        type: 'ult_rift',
        x1: targetFocus.x - Math.cos(ang) * span,
        y1: targetFocus.y - Math.sin(ang) * span,
        x2: targetFocus.x + Math.cos(ang) * span,
        y2: targetFocus.y + Math.sin(ang) * span,
        width: 22,
        color: r % 2 === 0 ? '#38BDF8' : '#FDE047',
        color2: '#E0F2FE',
        life: 0.6,
        maxLife: 0.6,
        isUltimate: true,
      });
    }
    eng._spawnBurst(targetFocus.x, targetFocus.y, '#FDE047', 26, true);
  }
}
