import { IMG_CACHE } from '@/services/art/ArtManager';
import type { BattleEngineHost, BattleEntity } from '../types';
import { getBattleSprite } from './SpriteAndBgCache';

export function drawEnemy(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  e: BattleEntity,
): void {
  ctx.save();
  // Crisp tactile micro-shudder on hit (punchy on mobs, controlled on Bosses so anime art stays sharp!)
  const jMag = (e.hitSquash || 0) > 0.14 ? e.hitSquash * (e.isBoss ? 3.2 : 4.2) : 0;
  const jx = jMag ? (Math.random() - 0.5) * jMag : 0;
  const jy = jMag ? (Math.random() - 0.5) * jMag : 0;
  ctx.translate(e.x + jx, e.y + jy);

  if (e.phased) ctx.globalAlpha = 0.28;
  else if (e.entering) ctx.globalAlpha = 0.68;
  else if (e.isBoss && e.enterAlpha != null && e.enterAlpha < 1) ctx.globalAlpha = e.enterAlpha;

  const bossVis = e.isBoss ? eng._bossVisualScale() : 1;
  // Grounded contact shadow so sprites feel anchored on the stone floor!
  ctx.fillStyle = 'rgba(2, 6, 18, 0.46)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    e.isBoss ? e.r * 0.96 * bossVis : e.r * 0.84,
    e.isBoss ? e.r * 0.92 * bossVis : e.r * 0.78,
    e.isBoss ? 14 * bossVis : 7,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Hexagonal Frozen Ice-Cage outline when chilled (replaces dizzying hue-rotate filter!)
  if (!e.isBoss && e.chillTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.8)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k + e.age * 0.8;
      const px = Math.cos(a) * (e.r + 7);
      const py = Math.sin(a) * (e.r + 7);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Golden Rotating Elite Vanguard Ring
  if (e.isElite) {
    ctx.save();
    ctx.rotate(e.age * 2.2);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Paywall Turret haste aura ring
  if (e.kind === 'paywall') {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 429 Shield Knight breakable frontal shield arc!
  if (e.shield > 0) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 3, e.r + 6, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  // Cache Mimic golden glimmer aura
  if (e.kind === 'cache') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.68)';
    ctx.lineWidth = 2.1;
    ctx.setLineDash([4, 4]);
    ctx.rotate(eng.totalTime * 2.6);
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 1.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Boss Signature Dual-Ring Rotating Magic Circle (shifts to pulsing Crimson-Gold when Enraged <45% HP!)
  if (e.isBoss) {
    const enraged = Boolean(e.enraged);
    ctx.save();
    ctx.rotate(eng.totalTime * (enraged ? 1.32 : 0.78));
    ctx.strokeStyle = enraged
      ? '#F43F5E'
      : e.chillTimer > 0
        ? '#67E8F9'
        : e.aura || '#38BDF8';
    ctx.globalAlpha = enraged ? 0.48 + Math.sin(eng.totalTime * 10) * 0.12 : 0.42;
    ctx.lineWidth = enraged ? 2.8 : 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 1.25 * bossVis, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = enraged ? '#FDE047' : e.aura || '#38BDF8';
    ctx.lineWidth = enraged ? 2.1 : 1.7;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 1.06 * bossVis, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (e.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#FDE047';
    ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * bossVis + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const rawEnemyImg = IMG_CACHE[e.sprite];
  const img = getBattleSprite(eng, e.sprite, rawEnemyImg, e.isBoss ? 320 : 128);
  const drawSize = e.isBoss ? e.r * 2.95 * bossVis : e.r * 2.75;
  const sq = e.hitSquash || 0;
  let sx = 1 + sq * (e.isBoss ? 0.14 : 0.26);
  let sy = 1 - sq * (e.isBoss ? 0.1 : 0.2);
  let bob =
    Math.sin(e.age * (e.isBoss ? 3.0 : 6.2) + (e.phase || 0)) * (e.isBoss ? 4.2 : 2.4);
  let rot = 0;

  if (!e.isBoss) {
    if (e.kind === 'hallucination') {
      const w = Math.sin(e.age * 7.8 + (e.phase || 0));
      sx *= 1 + w * 0.08;
      sy *= 1 - w * 0.08;
      bob = -Math.abs(w) * 3;
    } else if (e.kind === 'tokenbat' || e.kind === 'gradient') {
      bob = Math.sin(e.age * 12 + (e.phase || 0)) * 4;
      rot = Math.cos(e.age * 4.5 + (e.phase || 0)) * 0.1;
    } else {
      rot = Math.sin(e.age * 5.2 + (e.phase || 0)) * 0.06;
    }
  }

  const imgW = img ? ('naturalWidth' in img ? img.naturalWidth : img.width) : 0;
  const imgH = img ? ('naturalHeight' in img ? img.naturalHeight : img.height) : 0;
  if (img && imgW > 0 && imgH > 0) {
    const sc = drawSize / Math.max(imgW, imgH);
    const dw = imgW * sc;
    const dh = imgH * sc;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(rot);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    // Punchy tactile screen hit sheen (ZERO blinding brightness(1.85) strobe & ZERO GPU filter lag!)
    if (e.hitFlash > 0.16) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(e.isBoss ? 0.26 : 0.4, e.hitFlash * (e.isBoss ? 0.26 : 0.4));
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = e.color || '#F43F5E';
    ctx.beginPath();
    ctx.arc(0, bob, e.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shield-Break Stun indicator
  if (e.stunTimer > 0) {
    ctx.save();
    ctx.font = '900 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 13, 26, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText('破防 STUN', 0, -e.r - 16);
    ctx.fillStyle = '#FDE047';
    ctx.fillText('破防 STUN', 0, -e.r - 16);
    ctx.restore();
  }

  // Crisp HP & Shield Bars for damaged/elite/shielded non-boss mobs
  if (!e.isBoss && (e.isElite || e.hp < e.maxHp || e.shield > 0)) {
    const bw = Math.max(e.isElite ? 42 : 30, e.r * 1.75);
    const bh = e.isElite ? 5.5 : 4.2;
    const by = -Math.max(24, e.r * 1.15 + 6);
    ctx.fillStyle = 'rgba(8, 13, 26, 0.82)';
    ctx.fillRect(-bw / 2, by, bw, bh);
    ctx.fillStyle = e.isElite ? '#F59E0B' : e.kind === 'cache' ? '#FBBF24' : '#FB7185';
    ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    if (e.shield > 0 && e.maxShield > 0) {
      ctx.fillStyle = 'rgba(8, 13, 26, 0.72)';
      ctx.fillRect(-bw / 2, by - 4, bw, 3);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-bw / 2, by - 4, bw * Math.max(0, e.shield / e.maxShield), 3);
    }
  }

  ctx.restore();
}
