import { SKIN_ATK_FX } from '@/data/skins';
import type { BattleEngineHost, BattleEntity } from '../types';

interface Point2D {
  x: number;
  y: number;
}

export function drawProjectile(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  p: BattleEntity,
  alphaScale = 1,
): void {
  const pr = p;
  const sfx = SKIN_ATK_FX[eng.skin];
  // Silky glowing tapered ribbon trail with bright inner core
  if (pr.trail && pr.trail.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < pr.trail.length; i++) {
      const ratio = i / pr.trail.length;
      ctx.strokeStyle = sfx
        ? i % 2 === 0
          ? sfx.primary
          : sfx.accent
        : pr.id === 'whale_tide' && i === pr.trail.length - 1
          ? '#FDE047'
          : pr.color;
      ctx.globalAlpha = ratio * 0.56 * alphaScale;
      ctx.lineWidth = Math.max(1.8, pr.r * 1.05 * ratio);
      ctx.beginPath();
      ctx.moveTo(pr.trail[i - 1].x, pr.trail[i - 1].y);
      ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
      ctx.stroke();

      // Crisp luminous inner ribbon core
      ctx.strokeStyle = '#F8FAFC';
      ctx.globalAlpha = ratio * 0.34 * alphaScale;
      ctx.lineWidth = Math.max(0.9, pr.r * 0.34 * ratio);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = pr.depth > 0 ? alphaScale * 0.86 : alphaScale;
  ctx.translate(pr.x, pr.y);

  if (pr.id === 'whale_tide') {
    // Radiant DeepWhale Starlight Missile (zero per-projectile gradient allocation!)
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 0, pr.r * 1.95, pr.r * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pr.r * 1.9, 0);
    ctx.quadraticCurveTo(pr.r * 0.4, -pr.r * 0.92, -pr.r * 0.95, -pr.r * 0.28);
    ctx.lineTo(-pr.r * 1.55, -pr.r * 0.82);
    ctx.lineTo(-pr.r * 0.92, 0);
    ctx.lineTo(-pr.r * 1.55, pr.r * 0.82);
    ctx.lineTo(-pr.r * 0.95, pr.r * 0.28);
    ctx.quadraticCurveTo(pr.r * 0.4, pr.r * 0.92, pr.r * 1.9, 0);
    ctx.closePath();
    ctx.fillStyle = '#0EA5E9';
    ctx.fill();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(pr.r * 1.35, 0);
    ctx.lineTo(pr.r * 0.15, -pr.r * 0.3);
    ctx.lineTo(-pr.r * 0.55, 0);
    ctx.lineTo(pr.r * 0.15, pr.r * 0.3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(pr.r * 0.35, 0, pr.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.id === 'moe_lance') {
    // Radiant Crystalline Plasma Spear (zero per-projectile gradient allocation!)
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.fillStyle = 'rgba(96, 165, 250, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, pr.r * 2.35, pr.r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pr.r * 2.5, 0);
    ctx.lineTo(pr.r * 0.15, -pr.r * 0.64);
    ctx.lineTo(-pr.r * 1.35, -pr.r * 0.72);
    ctx.lineTo(-pr.r * 0.65, 0);
    ctx.lineTo(-pr.r * 1.35, pr.r * 0.72);
    ctx.lineTo(pr.r * 0.15, pr.r * 0.64);
    ctx.closePath();
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(pr.r * 2.0, 0);
    ctx.lineTo(-pr.r * 0.75, -pr.r * 0.2);
    ctx.lineTo(-pr.r * 0.75, pr.r * 0.2);
    ctx.closePath();
    ctx.fill();
  } else if (pr.id === 'gpu_overheat') {
    // Blazing Solar-Comet Fireball with Molten Corona!
    const pulse = 1 + Math.sin(pr.spin * 1.6) * 0.1;
    ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.7 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.78, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.id === 'kv_frost') {
    // Shimmering 6-Point Frost Crystal Gem!
    ctx.rotate(pr.spin * 0.78);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.8;
    for (let k = 0; k < 3; k++) {
      const a = (Math.PI / 3) * k;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * pr.r * 1.28, -Math.sin(a) * pr.r * 1.28);
      ctx.lineTo(Math.cos(a) * pr.r * 1.28, Math.sin(a) * pr.r * 1.28);
      ctx.stroke();
    }
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) {
      const a = (Math.PI / 3) * k;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * pr.r * 1.24, -Math.sin(a) * pr.r * 1.24);
      ctx.lineTo(Math.cos(a) * pr.r * 1.24, Math.sin(a) * pr.r * 1.24);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.boomerang || pr.id === 'context_blade') {
    // Luminous Violet-Gold Spinning Starlight Chakram!
    ctx.rotate(pr.spin);
    ctx.fillStyle = 'rgba(217, 70, 239, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 1.18, 0, Math.PI * 1.45);
    ctx.stroke();

    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k;
      ctx.lineTo(Math.cos(a) * pr.r * 1.38, Math.sin(a) * pr.r * 1.38);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * pr.r * 0.36, Math.sin(a + Math.PI / 4) * pr.r * 0.36);
    }
    ctx.closePath();
    ctx.fillStyle = '#A855F7';
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.35;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (pr.id === 'wing_slash') {
    // Wide Luminous Anime Crescent Wave from Stage III+ Wings!
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.strokeStyle = pr.color || '#818CF8';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-pr.r * 0.45, 0, pr.r * 1.15, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = pr.glow || '#FDE047';
    ctx.lineWidth = 3.0;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, pr.r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawEffect(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  fx: BattleEntity,
  alphaScale = 1,
): void {
  const a = Math.max(0, Math.min(1, fx.life / (fx.maxLife || 0.3)));
  const p = 1 - a;
  ctx.save();
  ctx.globalAlpha = a * (fx.isUltimate ? 0.96 : 0.9 * alphaScale);

  if (fx.type === 'slash') {
    // Razor-Sharp Anime Diagonal Impact Slash!
    ctx.translate(fx.x, fx.y);
    ctx.rotate(fx.ang);
    const len = fx.len * (0.62 + p * 0.56);
    const thick = Math.max(1.6, 5.2 * a);
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(0, -thick * 1.25, len, 0);
    ctx.quadraticCurveTo(0, thick * 1.25, -len, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 249, 195, 0.94)';
    ctx.beginPath();
    ctx.moveTo(-len * 0.68, 0);
    ctx.quadraticCurveTo(0, -thick * 0.44, len * 0.68, 0);
    ctx.quadraticCurveTo(0, thick * 0.44, -len * 0.68, 0);
    ctx.fill();
  } else if (fx.type === 'muzzle') {
    ctx.globalAlpha = a * 0.72;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(fx.ang);
    const r = fx.r * (0.48 + p * 0.52);
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ang = (Math.PI / 2) * k;
      ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      ctx.lineTo(Math.cos(ang + Math.PI / 4) * r * 0.24, Math.sin(ang + Math.PI / 4) * r * 0.24);
    }
    ctx.closePath();
    ctx.fill();
  } else if (fx.type === 'firenova') {
    // Multi-Layer Crimson-Orange-Gold Fire Explosion (auto-lightens gradient when storm is dense!)
    const r = fx.maxR * (0.28 + p * 0.8);
    if (eng.effects.length < 26) {
      const grad = ctx.createRadialGradient(fx.x, fx.y, r * 0.16, fx.x, fx.y, r);
      grad.addColorStop(0, `rgba(253, 224, 71, ${a * 0.3})`);
      grad.addColorStop(0.62, `rgba(251, 146, 60, ${a * 0.26})`);
      grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = `rgba(251, 146, 60, ${a * 0.18})`;
    }
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = Math.max(1.4, 3.6 * a);
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = Math.max(0.9, 1.9 * a);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.type === 'frostnova') {
    // Barbed 6-Ray Crystalline Ice Burst!
    const r = fx.maxR * (0.3 + p * 0.76);
    ctx.translate(fx.x, fx.y);
    ctx.rotate(p * 0.65);
    ctx.fillStyle = `rgba(56, 189, 248, ${a * 0.18})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(1.2, 2.6 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = Math.max(1, 2.0 * a);
    for (let k = 0; k < 6; k++) {
      const ang = (Math.PI / 3) * k;
      const cx = Math.cos(ang);
      const sy = Math.sin(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cx * r, sy * r);
      ctx.moveTo(cx * r * 0.58, sy * r * 0.58);
      ctx.lineTo(Math.cos(ang - 0.24) * r * 0.78, Math.sin(ang - 0.24) * r * 0.78);
      ctx.moveTo(cx * r * 0.58, sy * r * 0.58);
      ctx.lineTo(Math.cos(ang + 0.24) * r * 0.78, Math.sin(ang + 0.24) * r * 0.78);
      ctx.stroke();
    }
  } else if (fx.type === 'sigil') {
    const r = fx.r * (0.68 + p * 0.55);
    ctx.translate(fx.x, fx.y);
    ctx.rotate(p * 3.4);
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ang = (Math.PI / 2) * k;
      if (k === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (fx.type === 'shockwave') {
    const curR = Math.max(4, fx.maxR * (0.24 + p * 0.8));
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = Math.max(1.4, 4.2 * a);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, curR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = fx.color2 || '#FEF08A';
    ctx.lineWidth = Math.max(0.9, 2.0 * a);
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, curR * 0.82, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.type === 'arc') {
    const segs = 5;
    const pts: Point2D[] = [];
    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const jx = s > 0 && s < segs ? (Math.random() - 0.5) * 24 : 0;
      const jy = s > 0 && s < segs ? (Math.random() - 0.5) * 24 : 0;
      pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jx, y: fx.y1 + (fx.y2 - fx.y1) * f + jy });
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = fx.color || '#38BDF8';
    ctx.lineWidth = Math.max(1.6, 4.6 * a);
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = Math.max(1, 1.8 * a);
    ctx.stroke();
  } else if (fx.type === 'ult_bloom') {
    // Colossal 6-Petal Ocean-Cyan & Solar-Gold Starlight Mandala Bloom!
    const r = fx.maxR * (0.22 + Math.pow(p, 0.55) * 0.85);
    ctx.globalAlpha = a * 0.92;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(p * 0.85);
    for (let k = 0; k < 6; k++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * k) / 6);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.strokeStyle = fx.color || '#38BDF8';
      ctx.lineWidth = Math.max(1.8, 4.4 * a);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.48, r * 0.24, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = fx.color2 || '#FDE047';
      ctx.lineWidth = Math.max(1.1, 2.2 * a);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.44, r * 0.12, r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = fx.color2 || '#FDE047';
    ctx.lineWidth = Math.max(1.4, 3.0 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.type === 'ult_rift') {
    // Full-Screen 3-Layer Curved Tapered Razor Anime Sword-Slash Crescent!
    const mx = (fx.x1 + fx.x2) * 0.5;
    const my = (fx.y1 + fx.y2) * 0.5;
    const ang = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
    const halfLen = Math.hypot(fx.x2 - fx.x1, fx.y2 - fx.y1) * 0.5 * Math.min(1, 0.35 + p * 2.6);
    const thick = (fx.width || 20) * Math.pow(a, 0.7);
    ctx.globalAlpha = Math.min(1, a * 1.12);
    ctx.translate(mx, my);
    ctx.rotate(ang);

    ctx.fillStyle = fx.color || '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(-halfLen, 0);
    ctx.quadraticCurveTo(0, -thick, halfLen, 0);
    ctx.quadraticCurveTo(0, thick, -halfLen, 0);
    ctx.fill();

    ctx.fillStyle = fx.color2 || '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.9, 0);
    ctx.quadraticCurveTo(0, -thick * 0.54, halfLen * 0.9, 0);
    ctx.quadraticCurveTo(0, thick * 0.54, -halfLen * 0.9, 0);
    ctx.fill();

    ctx.fillStyle = '#F0F9FF';
    ctx.beginPath();
    ctx.moveTo(-halfLen * 0.78, 0);
    ctx.quadraticCurveTo(0, -Math.max(1.6, thick * 0.22), halfLen * 0.78, 0);
    ctx.quadraticCurveTo(0, Math.max(1.6, thick * 0.22), -halfLen * 0.78, 0);
    ctx.fill();
  } else if (fx.type === 'ult_bolt') {
    // Colossal 9-Segment Jagged Sky Thunderbolt + 2 Branching Side-Forks + Strike Starburst!
    const segs = 9;
    const pts: Point2D[] = [];
    const w = (fx.width || 18) * (0.45 + a * 0.55);
    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const jitter = s > 0 && s < segs ? Math.sin(s * 17.3 + eng.totalTime * 42) * w * 1.25 : 0;
      pts.push({ x: fx.x1 + (fx.x2 - fx.x1) * f + jitter, y: fx.y1 + (fx.y2 - fx.y1) * f });
    }
    ctx.globalAlpha = Math.min(1, a * 1.12);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeStyle = fx.color || '#38BDF8';
    ctx.lineWidth = w * 1.38;
    ctx.beginPath();
    pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.strokeStyle = fx.color2 || '#FDE047';
    ctx.lineWidth = w * 0.65;
    ctx.stroke();

    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = Math.max(2.4, w * 0.26);
    ctx.stroke();

    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = Math.max(2, w * 0.26);
    for (const idx of [3, 6] as const) {
      const bp = pts[idx];
      const side = idx === 3 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(bp.x, bp.y);
      ctx.lineTo(bp.x + side * (32 + w), bp.y + 38);
      ctx.lineTo(bp.x + side * (54 + w), bp.y + 76);
      ctx.stroke();
    }
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(fx.x2, fx.y2, w * 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (fx.type === 'ult_icefield') {
    // Giant Rotating Crystalline 6-Arm Frost Snowflake Mandala!
    const r = fx.maxR * (0.25 + Math.pow(p, 0.5) * 0.82);
    ctx.globalAlpha = a * 0.92;
    ctx.translate(fx.x, fx.y);
    ctx.rotate(p * 0.48);
    ctx.fillStyle = `rgba(34, 211, 238, ${a * 0.16})`;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = Math.max(2, 4.5 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 6; k++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * k);
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = Math.max(1.8, 3.6 * a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r, 0);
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
    // Blazing Diagonal Crimson-Orange-Gold Comet Streak!
    const headT = Math.min(1, p * 2.2);
    const hx = fx.x1 + (fx.x2 - fx.x1) * headT;
    const hy = fx.y1 + (fx.y2 - fx.y1) * headT;
    const tailT = Math.max(0, headT - 0.55);
    const tx = fx.x1 + (fx.x2 - fx.x1) * tailT;
    const ty = fx.y1 + (fx.y2 - fx.y1) * tailT;
    ctx.globalAlpha = Math.min(1, a * 1.12);
    ctx.lineCap = 'round';
    ctx.strokeStyle = fx.color || '#FB923C';
    ctx.lineWidth = 18 * a;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 8 * a;
    ctx.stroke();

    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(hx, hy, 11 * a, 0, Math.PI * 2);
    ctx.fill();
  } else if (fx.type === 'ult_supernova') {
    // Colossal Eclipse Supernova with 8 Starburst Flare Rays & Triple Chromatic Rings!
    const r = fx.maxR * (0.18 + Math.pow(p, 0.52) * 0.88);
    ctx.globalAlpha = a * 0.94;
    ctx.translate(fx.x, fx.y);

    const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
    grad.addColorStop(0, `rgba(254, 249, 195, ${a * 0.36})`);
    grad.addColorStop(0.35, `rgba(232, 121, 249, ${a * 0.32})`);
    grad.addColorStop(0.7, `rgba(251, 146, 60, ${a * 0.22})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(p * 0.9);
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.rotate((Math.PI / 4) * k);
      ctx.fillStyle = k % 2 === 0 ? fx.color2 || '#E879F9' : '#FDE047';
      ctx.beginPath();
      ctx.moveTo(0, -4.2 * a);
      ctx.lineTo(r * 1.05, 0);
      ctx.lineTo(0, 4.2 * a);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.strokeStyle = fx.color || '#FB923C';
    ctx.lineWidth = Math.max(2, 5.5 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fx.color2 || '#E879F9';
    ctx.lineWidth = Math.max(1.6, 3.6 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(1.2, 2.4 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.type === 'evo_ascend') {
    // Dramatic Vertical Ascension Light Pillar + Double Sacred Rings + 8-Point Starburst!
    const r = fx.maxR * (0.22 + Math.pow(p, 0.5) * 0.85);
    const pilW = (46 + (fx.tier || 2) * 8) * a;
    ctx.globalAlpha = a * 0.88;
    const pilGrad = ctx.createLinearGradient(fx.x - pilW, 0, fx.x + pilW, 0);
    pilGrad.addColorStop(0, 'rgba(255,255,255,0)');
    pilGrad.addColorStop(0.5, fx.color || '#38BDF8');
    pilGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = pilGrad;
    ctx.fillRect(fx.x - pilW, 0, pilW * 2, eng.h);

    ctx.fillStyle = `rgba(254, 249, 195, ${a * 0.55})`;
    ctx.fillRect(fx.x - pilW * 0.22, 0, pilW * 0.44, eng.h);

    ctx.translate(fx.x, fx.y);
    ctx.rotate(p * 1.4);
    ctx.strokeStyle = fx.color || '#38BDF8';
    ctx.lineWidth = Math.max(1.8, 4.2 * a);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fx.color2 || '#FDE047';
    ctx.lineWidth = Math.max(1.4, 2.8 * a);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const ang = (Math.PI / 4) * k;
      const rr = k % 2 === 0 ? r * 0.96 : r * 0.36;
      if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (fx.type === 'ult_singularity') {
    // Colossal Stage IV-V Cosmic Prism Singularity Collapse Finisher!
    const r = fx.maxR * (0.16 + Math.pow(p, 0.48) * 0.9);
    ctx.globalAlpha = a * 0.96;
    ctx.translate(fx.x, fx.y);

    const grad = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${a * 0.52})`);
    grad.addColorStop(0.24, `rgba(253, 224, 71, ${a * 0.4})`);
    grad.addColorStop(0.55, `rgba(232, 121, 249, ${a * 0.34})`);
    grad.addColorStop(0.82, `rgba(56, 189, 248, ${a * 0.2})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 12 Chromatic Rotating Flare Rays
    ctx.save();
    ctx.rotate(p * 1.45);
    for (let k = 0; k < 12; k++) {
      ctx.save();
      ctx.rotate((Math.PI / 6) * k);
      ctx.fillStyle =
        k % 3 === 0 ? '#FDE047' : k % 3 === 1 ? fx.color || '#E879F9' : '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(0, -4.8 * a);
      ctx.lineTo(r * (k % 2 === 0 ? 1.12 : 0.84), 0);
      ctx.lineTo(0, 4.8 * a);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Quad Concentric Prism-Gold Shock Rings
    const rings: Array<{ c: string; m: number; w: number }> = [
      { c: fx.color || '#E879F9', m: 1.0, w: 6.0 },
      { c: '#FDE047', m: 0.78, w: 4.2 },
      { c: '#38BDF8', m: 0.56, w: 3.0 },
      { c: '#FFFFFF', m: 0.32, w: 2.2 },
    ];
    rings.forEach((ring) => {
      ctx.strokeStyle = ring.c;
      ctx.lineWidth = Math.max(1.2, ring.w * a);
      ctx.beginPath();
      ctx.arc(0, 0, r * ring.m, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  ctx.restore();
}
