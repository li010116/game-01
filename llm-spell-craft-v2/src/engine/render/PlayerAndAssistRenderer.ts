import { IMG_CACHE } from '@/services/art/ArtManager';
import type { EvolutionFormDef } from '@/types';
import type { BattleEngineHost } from '../types';
import { getBattleSprite } from './SpriteAndBgCache';

interface ShieldPalette {
  r: number;
  g: number;
  b: number;
  rim: string;
  pip: string;
}

export function drawMatrixShield(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
): void {
  if (!eng.player || (eng.shieldCount || 0) <= 0) return;
  const p = eng.player;
  const count = eng.shieldCount;
  const claudeActive = eng.loadout?.assist?.id === 'assist_claude' && eng.assistShieldReady;
  const sr = claudeActive ? 47 : 40;
  const onCd = (eng.shieldProcCd || 0) > 0;
  const pulse = 0.5 + 0.5 * Math.sin(eng.totalTime * 3.8);

  // Tiered luminous bubble palette: 1=Ice Cyan, 2=Sunlit Gold, 3=Prism Lilac-Gold
  const pal: ShieldPalette =
    count >= 3
      ? { r: 232, g: 121, b: 249, rim: '#FDE047', pip: '#F0ABFC' }
      : count === 2
        ? { r: 250, g: 204, b: 21, rim: '#BAE6FD', pip: '#FEF08A' }
        : { r: 34, g: 211, b: 238, rim: '#BAE6FD', pip: '#7DD3FC' };

  ctx.save();
  ctx.translate(p.x, p.y - 3);

  if (onCd) {
    // Brief 4s internal recharge cue: thin translucent dashed halo
    ctx.globalAlpha = 0.36;
    ctx.strokeStyle = `rgb(${pal.r}, ${pal.g}, ${pal.b})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  // Clear-center glass energy dome (never obscures character face!)
  const dome = ctx.createRadialGradient(0, 0, sr * 0.54, 0, 0, sr);
  dome.addColorStop(0, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0)`);
  dome.addColorStop(0.76, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.08)`);
  dome.addColorStop(0.94, `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${(0.22 + pulse * 0.09).toFixed(3)})`);
  dome.addColorStop(1, `rgba(${pal.r}, ${pal.g}, ${pal.b}, 0.03)`);
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, 0, sr, 0, Math.PI * 2);
  ctx.fill();

  // Soft outer halo + razor-crisp inner rim
  ctx.strokeStyle = `rgba(${pal.r}, ${pal.g}, ${pal.b}, ${(0.22 + pulse * 0.08).toFixed(3)})`;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(0, 0, sr, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = pal.rim;
  ctx.globalAlpha = 0.62 + pulse * 0.16;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, sr, 0, Math.PI * 2);
  ctx.stroke();

  // Glass specular arc on upper-left rim
  ctx.globalAlpha = 0.54;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, sr - 3.2, -2.48, -1.72);
  ctx.stroke();

  // Orbiting luminous pips showing active shield layer count (1-3)
  for (let i = 0; i < count; i++) {
    const a = -eng.totalTime * 1.55 + (Math.PI * 2 * i) / count;
    const mx = Math.cos(a) * sr;
    const my = Math.sin(a) * sr;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = pal.pip;
    ctx.beginPath();
    ctx.arc(mx, my, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(mx, my, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAssistCompanion(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
): void {
  if (!eng.loadout?.assist || !eng.player) return;
  const assist = eng.loadout.assist;
  const card = assist.card;
  const p = eng.player;
  const accent = card.accent || '#38BDF8';

  // Claude active "Polite Refusal" luminous energy bubble shield (clear center + warm rim glow + glass highlight)
  if (assist.id === 'assist_claude' && eng.assistShieldReady) {
    const sr = 42;
    const pulse = 0.5 + 0.5 * Math.sin(eng.totalTime * 3.6);
    ctx.save();
    ctx.translate(p.x, p.y - 3);

    // Clear-center radial dome fill (never clouds the character's face!)
    const dome = ctx.createRadialGradient(0, 0, sr * 0.52, 0, 0, sr);
    dome.addColorStop(0, 'rgba(251, 146, 60, 0)');
    dome.addColorStop(0.76, 'rgba(251, 146, 60, 0.08)');
    dome.addColorStop(0.94, `rgba(253, 224, 71, ${(0.22 + pulse * 0.08).toFixed(3)})`);
    dome.addColorStop(1, 'rgba(251, 146, 60, 0.04)');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.fill();

    // Delicate glowing rim ring (multi-stroke outer halo without expensive GPU shadowBlur!)
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.22 + pulse * 0.08).toFixed(3)})`;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(253, 186, 116, ${(0.56 + pulse * 0.16).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, sr, 0, Math.PI * 2);
    ctx.stroke();

    // Curved glass specular sheen on top-left rim (instant "energy shield" readability)
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.52)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, sr - 3.5, -2.52, -1.78);
    ctx.stroke();

    // Two tiny orbiting starlight motes on the shield rim
    for (let i = 0; i < 2; i++) {
      const a = eng.totalTime * 1.4 + i * Math.PI;
      const mx = Math.cos(a) * sr;
      const my = Math.sin(a) * sr;
      ctx.fillStyle = '#FEF08A';
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating Anime Familiar (transparent cutout sprite + tilted arcane foot-ring, zero clunky circle border!)
  const rawFx = eng.assistPos?.x ?? p.x - 48;
  const rawFy = eng.assistPos?.y ?? p.y - 10;
  const fx = Number.isFinite(rawFx) ? rawFx : p.x - 48;
  const fy = Number.isFinite(rawFy) ? rawFy : p.y - 10;
  const bob = Math.sin(eng.totalTime * 4.6 + 0.8) * 3.8;
  const procBoost = 1 + (eng.assistProcFlash || 0) * 0.18;
  const artKey = card.thumb || card.art;
  const img = getBattleSprite(eng, artKey, IMG_CACHE[artKey], 128);

  // Delicate starlight tether between player and familiar
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.22 + (eng.assistProcFlash || 0) * 0.3;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 2);
  ctx.quadraticCurveTo((p.x + fx) * 0.5, Math.min(p.y, fy) + 14, fx, fy + 10);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(fx, fy);

  // Soft aura behind familiar (zero per-frame radial gradient!)
  const auraR = 25 + (eng.assistProcFlash || 0) * 10;
  ctx.fillStyle = `${accent}24`;
  ctx.beginPath();
  ctx.arc(0, bob, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Tilted elliptical arcane foot-ring (matches the player's own magic circle style!)
  ctx.save();
  ctx.translate(0, 17);
  ctx.scale(1, 0.36);
  ctx.rotate(eng.totalTime * 2.2);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.62 + (eng.assistProcFlash || 0) * 0.35;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  if (card.rarity === 'UR' || card.rarity === 'SSR') {
    ctx.rotate(-eng.totalTime * 4.4);
    ctx.strokeStyle = '#FDE047';
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.1;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Native transparent cutout familiar sprite (chibi or anime LLM spirit, 0 shadowBlur cost!)
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(eng.assistTilt || 0);
  ctx.scale(procBoost, procBoost);
  const iw = img ? ('naturalWidth' in img ? img.naturalWidth : img.width) : 0;
  const ih = img ? ('naturalHeight' in img ? img.naturalHeight : img.height) : 0;
  if (img && iw > 0 && ih > 0) {
    const fh = card.kind === 'skin' ? 46 : 48;
    const fw = fh * (iw / ih);
    ctx.drawImage(img, -fw / 2, -fh * 0.54, fw, fh);
  } else {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp floating bark capsule when Assist triggers its signature skill
  if (eng.assistBark) {
    const bark = eng.assistBark as {
      text: string;
      color?: string;
      timer: number;
      maxTimer?: number;
      life?: number;
    };
    const remain = bark.life ?? bark.timer;
    const alpha = Math.max(0, Math.min(1, remain / 0.35));
    ctx.globalAlpha = alpha;
    ctx.font = '800 10.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    const txt = bark.text;
    const tw = ctx.measureText(txt).width + 18;
    const bx = Math.max(8 - fx, Math.min(eng.w - tw - 8 - fx, -tw / 2));
    const by = -44;
    ctx.fillStyle = 'rgba(6, 12, 28, 0.88)';
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 20, 10);
    ctx.fill();
    ctx.strokeStyle = bark.color || accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = bark.color || accent;
    ctx.beginPath();
    ctx.arc(bx + 8, by + 10, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'left';
    ctx.fillText(txt, bx + 14, by + 13.5);
  }
  ctx.restore();
}

export function drawPlayerEvolutionBack(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  form: EvolutionFormDef,
): void {
  const t = eng.totalTime;
  const flap = Math.sin(t * 6.5) * 0.14;
  const sc = form.scale;

  // 1. Stage V Cosmic 8-Point Astrolabe Mandala behind character!
  if (form.tier >= 5) {
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(t * 0.85);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.56)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 54 * sc, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (Math.PI / 4) * k;
      const r = k % 2 === 0 ? 52 * sc : 28 * sc;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Sleek Swept-Upward Luminous Energy Wings (Stage III: 2 wings, Stage IV: 4 wings, Stage V: 6 prism wings!)
  const pairCount = form.tier >= 5 ? 3 : form.tier >= 4 ? 2 : 1;
  for (const side of [-1, 1] as const) {
    for (let pIdx = 0; pIdx < pairCount; pIdx++) {
      ctx.save();
      ctx.translate(side * 10, -10 + pIdx * 5);
      const baseAng = side * (-0.36 + pIdx * 0.32 + flap * (1 - pIdx * 0.18));
      ctx.rotate(baseAng);
      const wLen = (40 + form.tier * 3.5 - pIdx * 6) * sc;
      const wThick = (11 - pIdx * 2.0) * sc;
      const wCol =
        form.tier >= 5
          ? pIdx === 0
            ? '#E879F9'
            : pIdx === 1
              ? '#38BDF8'
              : '#FDE047'
          : pIdx === 0
            ? form.color
            : form.color2;

      const wg = ctx.createLinearGradient(0, 0, side * wLen, -wThick);
      wg.addColorStop(0, `${wCol}55`);
      wg.addColorStop(0.65, `${wCol}22`);
      wg.addColorStop(1, `${wCol}05`);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(side * wLen * 0.42, -wThick * 1.55, side * wLen, -wThick * 0.9);
      ctx.quadraticCurveTo(side * wLen * 0.62, wThick * 0.25, 0, wThick * 0.35);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = wCol;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(side * 3, 1);
      ctx.quadraticCurveTo(side * wLen * 0.45, -wThick * 0.7, side * wLen * 0.86, -wThick * 0.68);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Stage IV ~ V Floating Sacred Halo Crown behind head!
  if (form.tier >= 4) {
    ctx.save();
    ctx.translate(0, -40 * sc + Math.sin(t * 5.8) * 2.2);
    ctx.scale(1, 0.36);
    ctx.rotate(t * 2.2);
    ctx.strokeStyle = form.tier >= 5 ? '#FDE047' : '#F59E0B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = form.tier >= 5 ? '#E879F9' : '#FEF08A';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 29 * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPlayerFunnels(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  form: EvolutionFormDef,
): void {
  const count = form.funnels;
  if (!count) return;
  const t = eng.totalTime;
  const orbitR = 44 + form.tier * 2;
  ctx.save();
  for (let k = 0; k < count; k++) {
    const ang = t * 2.5 + (Math.PI * 2 * k) / count;
    const fx = Math.cos(ang) * orbitR;
    const fy = -6 + Math.sin(ang) * orbitR * 0.65;
    const fCol =
      form.tier >= 5
        ? k % 2 === 0
          ? '#E879F9'
          : '#38BDF8'
        : k % 2 === 0
          ? form.color
          : form.color2;

    // Subtle golden energy tether on Stage IV+
    if (form.tier >= 4) {
      ctx.save();
      ctx.strokeStyle = fCol;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(t * 4.2 + k);
    ctx.fillStyle = `${fCol}44`;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fCol;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(0, 6.5);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
