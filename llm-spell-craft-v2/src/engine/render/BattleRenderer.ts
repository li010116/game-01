import { IMG_CACHE } from '@/services/art/ArtManager';
import { getSkinDef, SKIN_ATK_FX } from '@/data/skins';
import type { BattleEngineHost } from '../types';
import { drawUltDomain, ensureBgCache, getBattleSprite } from './SpriteAndBgCache';
import {
  drawAssistCompanion,
  drawMatrixShield,
  drawPlayerEvolutionBack,
  drawPlayerFunnels,
} from './PlayerAndAssistRenderer';
import { drawEffect, drawProjectile } from './ProjectileAndVfxRenderer';
import { drawEnemy } from './EnemyRenderer';

const RAINBOW_BEAM_BANDS: ReadonlyArray<{ c: string; w: number }> = [
  { c: '#38BDF8', w: 1.42 },
  { c: '#F43F5E', w: 0.94 },
  { c: '#FDE047', w: 0.54 },
  { c: '#E0F2FE', w: 0.24 },
];

function isTopAccent(t: string): boolean {
  return (
    t === 'slash' ||
    t === 'arc' ||
    t === 'ult_rift' ||
    t === 'ult_bolt' ||
    t === 'ult_meteor' ||
    t === 'evo_ascend' ||
    t === 'ult_singularity'
  );
}

/* =========================================================================
   60FPS HIGH-JUICE ANIME RENDERER (Bespoke Spell VFX + Rich Ocean Atmosphere)
   ========================================================================= */
export function renderFrame(eng: BattleEngineHost): void {
  const ctx = eng.ctx;
  const W = eng.w;
  const H = eng.h;

  ctx.save();
  const rx = eng.rumble > 0.25 ? (Math.random() - 0.5) * eng.rumble : 0;
  const ry = eng.rumble > 0.25 ? (Math.random() - 0.5) * eng.rumble : 0;
  if (
    Math.abs(eng.camX + rx) > 0.06 ||
    Math.abs(eng.camY + ry) > 0.06 ||
    Math.abs(eng.camZoom - 1) > 0.0005
  ) {
    ctx.translate(W / 2 + eng.camX + rx, H / 2 + eng.camY + ry);
    ctx.scale(eng.camZoom, eng.camZoom);
    ctx.translate(-W / 2, -H / 2);
  }

  // 1. Pre-baked Deep Ocean Arena Backdrop (zero per-frame rescaling or gradient overdraw!)
  const bgCv = ensureBgCache(eng, W, H);
  if (bgCv) {
    ctx.drawImage(bgCv, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#070F22';
    ctx.fillRect(0, 0, W, H);
  }

  // Calm slow ambient motes (very subtle, zero eye clutter!)
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const s = i * 1.61803;
    const mx = (((s * 241 + Math.sin(eng.totalTime * 0.4 + s) * 14) % W) + W) % W;
    const my = (((s * 347 - eng.totalTime * (9 + (i % 3) * 3)) % H) + H) % H;
    ctx.fillStyle = `rgba(148, 210, 252, ${0.06 + Math.sin(eng.totalTime * 1.2 + i) * 0.03})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.3 + (i % 2) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Calm Geometric Astrolabe or Dual-Ring Astral Domain during Ultimate
  if (eng.ultDomain) {
    drawUltDomain(eng, ctx, W, H);
  } else {
    const ringColor: string = eng.activeBoss ? eng.activeBoss.aura || '#38BDF8' : '#38BDF8';
    ctx.save();
    ctx.translate(W / 2, H * 0.46);
    ctx.rotate(eng.totalTime * 0.1);
    ctx.strokeStyle = ringColor;
    ctx.globalAlpha = eng.activeBoss ? 0.15 : 0.11;
    ctx.lineWidth = 1.4;
    const ringR = Math.min(W, H) * 0.34;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([7, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Refined Oceanic Defense Threshold Line (cleanly above the bottom dock)
  const barrierHot = eng.barrierHp < 35 || eng.barrierFlash > 0.1;
  const bGrad = ctx.createLinearGradient(0, eng.barrierY - 9, 0, eng.barrierY + 9);
  bGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  bGrad.addColorStop(0.5, barrierHot ? 'rgba(244, 63, 94, 0.34)' : 'rgba(56, 189, 248, 0.22)');
  bGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = bGrad;
  ctx.fillRect(0, eng.barrierY - 9, W, 18);
  ctx.fillStyle = barrierHot ? 'rgba(251, 113, 133, 0.78)' : 'rgba(125, 211, 252, 0.56)';
  ctx.fillRect(0, eng.barrierY - 0.75, W, 1.5);
  // Subtle diamond energy ticks along defense line
  ctx.save();
  ctx.fillStyle = barrierHot ? 'rgba(254, 205, 211, 0.85)' : 'rgba(186, 230, 253, 0.72)';
  for (let k = 0; k < 5; k++) {
    const nx = (k * (W / 5) + eng.totalTime * 28) % W;
    ctx.save();
    ctx.translate(nx, eng.barrierY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
    ctx.restore();
  }
  ctx.restore();

  // 3. Danger Telegraphs
  for (const tg of eng.telegraphs) {
    const progress = 1 - Math.max(0, tg.timer / (tg.maxTimer || 1.1));
    const c: string = tg.color || '#F43F5E';
    ctx.save();
    if (tg.shape === 'circle') {
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.15 + progress * 0.25;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.82;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, Math.max(4, tg.r * progress), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const w: number = tg.width || 30;
      ctx.globalAlpha = 0.16 + progress * 0.28;
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(tg.x1, tg.y1);
      ctx.lineTo(tg.x2, tg.y2);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#FDA4AF';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tg.x1, tg.y1);
      ctx.lineTo(tg.x2, tg.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. EXP Gems (soft non-glaring cyan crystals) & Field Pickups
  for (const g of eng.gems) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(-1.4, -1.4, 2.8, 2.8);
    ctx.restore();
  }

  for (const pk of eng.pickups) {
    const bob = Math.sin(pk.age * 6) * 4;
    const pulse = 1 + Math.sin(pk.age * 8) * 0.08;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(8, 13, 26, 0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pk.color;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    const img = IMG_CACHE[pk.icon];
    if (img && img.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, -17, -17, 34, 34);
      ctx.restore();
    }
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 13, 26, 0.95)';
    ctx.lineWidth = 3;
    ctx.strokeText(pk.label, 0, 30);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(pk.label, 0, 30);
    ctx.restore();
  }

  // 5. Punchy Density-Attenuated Anime VFX Layer (vivid multi-layer impact BEHIND enemies & Bosses!)
  const clarityScale = eng.clarityMode ? 0.44 : 1;
  for (const b of eng.beams) {
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha * (b.isUltimate ? 0.9 : 0.78 * clarityScale);
    ctx.lineCap = 'round';
    if (b.isRainbow) {
      RAINBOW_BEAM_BANDS.forEach((band) => {
        ctx.strokeStyle = band.c;
        ctx.lineWidth = Math.max(2, b.width * band.w * (0.45 + alpha * 0.55));
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      });
    } else {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * (0.58 + alpha * 0.46);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = Math.max(2.2, b.width * 0.34 * alpha);
      ctx.stroke();
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = Math.max(1.5, b.width * 0.16 * alpha);
      ctx.stroke();
    }
    ctx.restore();
  }

  const fxFade =
    (eng.effects.length > 34 ? 0.54 : eng.effects.length > 18 ? 0.74 : 0.92) * clarityScale;
  for (const fx of eng.effects) {
    if (!isTopAccent(fx.type)) drawEffect(eng, ctx, fx, fx.isUltimate ? 0.94 : fxFade);
  }

  const denseProjFade =
    eng.projectiles.length > 52 ? 0.68 : eng.projectiles.length > 28 ? 0.84 : 0.98;
  const projAlpha = eng.clarityMode ? Math.min(0.42, denseProjFade * 0.52) : denseProjFade;
  for (const pr of eng.projectiles) {
    drawProjectile(eng, ctx, pr, projAlpha);
  }

  const ptAlphaScale =
    (eng.particles.length > 90 ? 0.44 : eng.particles.length > 42 ? 0.6 : 0.74) * clarityScale;
  for (const pt of eng.particles) {
    const a = Math.max(0, pt.life / (pt.maxLife || 0.35)) * ptAlphaScale;
    ctx.save();
    ctx.globalAlpha = a;
    if (pt.streak) {
      const ang = Math.atan2(pt.vy, pt.vx);
      const len = Math.max(5.5, Math.hypot(pt.vx, pt.vy) * 0.044);
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1.3, pt.r * 0.75);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pt.x - Math.cos(ang) * len, pt.y - Math.sin(ang) * len);
      ctx.lineTo(pt.x + Math.cos(ang) * len * 0.35, pt.y + Math.sin(ang) * len * 0.35);
      ctx.stroke();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * 0.86 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Enemies & 15 Anime Bosses (crisp on top of underlay explosions!)
  for (const e of eng.enemies) {
    drawEnemy(eng, ctx, e);
  }

  // 7. Protagonist Chibi + 5-Stage Evolution Form Visuals (Wings / Halos / Astrolabe / Orbiting Funnels / Afterimages!)
  if (eng.player) {
    const p = eng.player;
    const form = eng.getForm();
    const desiredKey = getSkinDef(eng.skin).chibi;
    const chibiKey = IMG_CACHE[desiredKey]?.naturalWidth ? desiredKey : 'whale-chibi';
    const chibiRaw = IMG_CACHE[chibiKey];
    const chibi = getBattleSprite(eng, chibiKey, chibiRaw, 220);
    const chibiW = chibi ? ('naturalWidth' in chibi ? chibi.naturalWidth : chibi.width) : 0;
    const chibiH = chibi ? ('naturalHeight' in chibi ? chibi.naturalHeight : chibi.height) : 0;

    // Subtle Rotating Engagement Range Ring
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-eng.totalTime * 0.16);
    ctx.strokeStyle =
      eng.feverTimer > 0
        ? 'rgba(253, 224, 71, 0.22)'
        : form.tier >= 4
          ? 'rgba(250, 204, 21, 0.16)'
          : 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, eng._getCastRange(), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Tier 4-5 High-Speed Afterimages
    if (eng.afterimages.length > 0 && chibi && chibiW > 0 && chibiH > 0) {
      const ch = 82 * form.scale;
      const cw = ch * (chibiW / chibiH);
      for (const imgGhost of eng.afterimages) {
        const ga = Math.max(0, imgGhost.life / imgGhost.maxLife) * 0.28;
        ctx.save();
        ctx.translate(imgGhost.x, imgGhost.y);
        ctx.rotate(imgGhost.tilt);
        ctx.globalAlpha = ga;
        ctx.drawImage(chibi, -cw / 2, -ch * 0.58, cw, ch);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(p.x, p.y + p.castRecoil);
    if (p.iFrames > 0 && p.iFrames <= 0.85 && Math.floor(p.iFrames * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Ground soft shadow + subtle ocean/gold rim glow
    ctx.fillStyle = 'rgba(2, 6, 18, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 30 * form.scale, 10 * form.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const sfx = SKIN_ATK_FX[eng.skin];
    ctx.fillStyle =
      p.castFlash > 0.18
        ? sfx
          ? sfx.aura
          : 'rgba(253, 224, 71, 0.26)'
        : form.tier >= 3
          ? `${form.color}33`
          : sfx
            ? sfx.aura
            : 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 35 * form.scale, 13 * form.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating star-orbit ring under whale (evolves with Stage I -> V!)
    ctx.save();
    ctx.translate(0, 14);
    ctx.scale(1, 0.46);
    ctx.rotate(eng.totalTime * ((sfx ? sfx.ringSpeed : 2.2) + (form.tier - 1) * 0.35));
    ctx.strokeStyle =
      eng.awakeningTimer > 0 || p.castFlash > 0.18
        ? form.tier >= 4
          ? form.color2
          : sfx
            ? sfx.primary
            : '#FDE047'
        : form.tier >= 2
          ? form.color
          : sfx
            ? sfx.accent
            : 'rgba(125, 211, 252, 0.78)';
    ctx.lineWidth =
      eng.awakeningTimer > 0 ? 3.4 : p.castFlash > 0.18 ? 2.6 : 2 + (form.tier - 1) * 0.25;
    ctx.setLineDash(sfx ? sfx.ringDash : [10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, (eng.awakeningTimer > 0 ? 42 : 35) * form.scale, 0, Math.PI * 2);
    ctx.stroke();

    // Stage II+ Counter-Rotating Inner Ring
    if (form.tier >= 2) {
      ctx.rotate(-eng.totalTime * 3.8);
      ctx.strokeStyle = form.color2;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 26 * form.scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Stage III ~ V Back Aura: Wings, Sacred Halo Crown & Cosmic Astrolabe Mandala!
    if (form.tier >= 3) {
      drawPlayerEvolutionBack(eng, ctx, form);
    }

    // Golden Starlight Invincibility Shield Dome during Ultimate Awakening or Resume Grace!
    if (p.iFrames > 0.85 || eng.resumeGraceTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.82)';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -2, 43 * form.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.rotate(p.tilt);
    const bob = Math.sin(eng.totalTime * 5.8) * 3;
    if (chibi && chibiW > 0 && chibiH > 0) {
      const ch = 82 * form.scale;
      const cw = ch * (chibiW / chibiH);
      ctx.drawImage(chibi, -cw / 2, -ch * 0.58 + bob, cw, ch);
    } else {
      ctx.fillStyle = form.color;
      ctx.beginPath();
      ctx.arc(0, bob, 20 * form.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Stage II ~ V Orbiting Crystal Funnels (2 / 3 / 4 / 5)
    if (form.funnels > 0) {
      drawPlayerFunnels(eng, ctx, form);
    }

    // STG Core Hitbox Diamond (always sharp, lights crimson when bullets approach!)
    let nearThreat = false;
    for (const b of eng.enemyBullets) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < 76) {
        nearThreat = true;
        break;
      }
    }
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = nearThreat ? '#F43F5E' : form.tier >= 4 ? form.color2 : '#38BDF8';
    ctx.globalAlpha = nearThreat ? 0.95 : 0.72;
    ctx.fillRect(-5.5, -5.5, 11, 11);
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 1;
    ctx.fillRect(-2.8, -2.8, 5.6, 5.6);
    ctx.restore();

    ctx.restore();
    drawMatrixShield(eng, ctx);
    drawAssistCompanion(eng, ctx);
  }

  // 7b. Razor-Sharp Top Impact Accents (diagonal slashes, chain lightning arcs, ultimate rifts/bolts/meteors!)
  const accentFade = (eng.effects.length > 34 ? 0.58 : 0.84) * clarityScale;
  for (const fx of eng.effects) {
    if (isTopAccent(fx.type)) drawEffect(eng, ctx, fx, fx.isUltimate ? 0.98 : accentFade);
  }

  // 8. Shaped High-Contrast Enemy Bullets (Stars / Golden Rings / Crescents / Diamonds / Orbs)
  for (const b of eng.enemyBullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const col: string = b.color || '#F43F5E';
    if (b.shape === 'star') {
      ctx.rotate(eng.totalTime * 4.5);
      ctx.fillStyle = col;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (Math.PI / 2) * k;
        ctx.lineTo(Math.cos(a) * b.r * 1.45, Math.sin(a) * b.r * 1.45);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * b.r * 0.45, Math.sin(a + Math.PI / 4) * b.r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (b.shape === 'ring') {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.36, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.shape === 'crescent') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-3, 0, b.r * 1.35, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (b.shape === 'diamond') {
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = col;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(b.r * 1.5, 0);
      ctx.lineTo(0, -b.r * 0.85);
      ctx.lineTo(-b.r * 1.2, 0);
      ctx.lineTo(0, b.r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Bouncy Spring-Pop Damage Numbers (crisp 1.45x pop-in on crits & triggers!)
  ctx.textAlign = 'center';
  for (const f of eng.floats) {
    const progress = 1 - f.life / (f.maxLife || 0.5);
    const sc = f.crit
      ? progress < 0.2
        ? 1.45 - progress * 2.0
        : 1.05
      : progress < 0.16
        ? 1.14 - progress * 0.75
        : 1;
    ctx.save();
    const clampedFx = Math.max(38, Math.min(eng.w - 38, f.x));
    ctx.translate(clampedFx, f.y);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2.6));
    ctx.font = `900 ${f.size}px "Cascadia Code", Consolas, monospace`;
    ctx.strokeStyle = 'rgba(6, 10, 22, 0.96)';
    ctx.lineWidth = 3.6;
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }

  // 10. Clean Editorial Top-Right COMBO / FEVER Ticker
  if (eng.combo >= 3) {
    const pop = 1 + eng.comboPop * 0.24;
    const topY = Math.max(eng.activeBoss ? 148 : 88, eng._hudBottomY() + 24);
    ctx.save();
    ctx.translate(W - 14, topY);
    ctx.scale(pop, pop);
    ctx.textAlign = 'right';
    ctx.font = '900 22px "Cascadia Code", Consolas, monospace';
    ctx.strokeStyle = 'rgba(8, 13, 26, 0.94)';
    ctx.lineWidth = 4.2;
    ctx.strokeText(`${eng.combo} HIT`, 0, 0);
    ctx.fillStyle = eng.feverTimer > 0 ? '#FDE047' : '#38BDF8';
    ctx.fillText(`${eng.combo} HIT`, 0, 0);
    ctx.font = '800 10px "Cascadia Code", sans-serif';
    ctx.fillStyle = eng.feverTimer > 0 ? '#FEF08A' : '#E2E8F0';
    ctx.fillText(eng.feverTimer > 0 ? `OVERCLOCK ${eng.feverTimer.toFixed(1)}s` : 'COMBO', 0, 13);
    ctx.restore();
  }

  // 10b. Sleek Non-Glaring Golden Side-Edge FEVER Energy Strips
  if (eng.feverTimer > 0) {
    const pulse = 0.42 + Math.sin(eng.totalTime * 11) * 0.18;
    ctx.save();
    const lg = ctx.createLinearGradient(0, 0, 14, 0);
    lg.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
    lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 56, 14, eng.barrierY - 56);
    const rg = ctx.createLinearGradient(W, 0, W - 14, 0);
    rg.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
    rg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(W - 14, 56, 14, eng.barrierY - 56);
    ctx.restore();
  }

  // 10c. Ultimate Domain Framing & Active Ultimate Pill (Act II live feedback!)
  if (eng.ultDomain && eng.ultDomain.elapsed > 1.32) {
    const dom = eng.ultDomain;
    const fadeIn = Math.min(1, (dom.elapsed - 1.32) / 0.22);
    const fadeOut = Math.min(1, dom.life / 0.45);
    const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = dom.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(6, 6, W - 12, H - 12);

    const tagY = Math.max(eng.activeBoss ? 144 : 84, eng._hudBottomY() + 10);
    const pillW = Math.min(W - 120, 214);
    const pillX = 14;
    ctx.fillStyle = 'rgba(6, 13, 28, 0.86)';
    ctx.strokeStyle = dom.color2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pillX, tagY, pillW, 24, 999);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 11.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF08A';
    const tierLabel = dom.tier > 1 ? `${dom.tierRoman}阶奥义解放` : '奥义解放';
    ctx.fillText(`✦ ${tierLabel} · ${dom.shortName} ✦`, pillX + pillW / 2, tagY + 16);
    ctx.restore();
  } else if (eng.ultCharge >= 100 && !eng.defeatSeq && !eng.victorySeq) {
    // Unmistakable peripheral side-edge golden aura + top-left EX Ready callout (100% thumb-proof!)
    const pulse = 0.72 + Math.sin(eng.totalTime * 7.2) * 0.28;
    if (eng.feverTimer <= 0) {
      const edgeAlpha = 0.22 + Math.sin(eng.totalTime * 6.5) * 0.14;
      const hudTop = eng._hudBottomY();
      ctx.save();
      const lg = ctx.createLinearGradient(0, 0, 12, 0);
      lg.addColorStop(0, `rgba(250, 204, 21, ${edgeAlpha})`);
      lg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, hudTop, 12, Math.max(80, eng.barrierY - hudTop));
      const rg = ctx.createLinearGradient(W, 0, W - 12, 0);
      rg.addColorStop(0, `rgba(250, 204, 21, ${edgeAlpha})`);
      rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(W - 12, hudTop, 12, Math.max(80, eng.barrierY - hudTop));
      ctx.restore();
    }
    const tagY = Math.max(eng.activeBoss ? 144 : 84, eng._hudBottomY() + 6);
    const pillX = 10;
    const pillW = 158;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(28, 16, 4, 0.92)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.roundRect(pillX, tagY, pillW, 22, 999);
    ctx.stroke();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.6;
    ctx.fill();
    ctx.stroke();
    const isDeskMouse = document.documentElement.classList.contains('is-desktop-mouse');
    ctx.font = '900 10.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText(
      isDeskMouse ? '⚡ EX 满能 · 右键 / 双击释放' : '⚡ EX 满能 · 双击屏幕释放',
      pillX + pillW / 2,
      tagY + 14.5,
    );
    ctx.restore();
  }

  if (eng.defeatSeq) {
    const t = Math.min(1, eng.defeatSeq.elapsed / 0.45);
    ctx.save();
    ctx.fillStyle = `rgba(127, 29, 29, ${0.32 * t})`;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.globalAlpha = t;
    ctx.font = '900 28px "PingFang SC", sans-serif';
    ctx.strokeStyle = 'rgba(8, 13, 26, 0.95)';
    ctx.lineWidth = 5;
    ctx.strokeText('算力防线崩解', W / 2, H * 0.46);
    ctx.fillStyle = '#FDA4AF';
    ctx.fillText('算力防线崩解', W / 2, H * 0.46);
    ctx.restore();
  }

  if (eng.screenFlash > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.14, eng.screenFlash * 0.18);
    ctx.fillStyle = eng.screenFlashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  ctx.restore();
}
