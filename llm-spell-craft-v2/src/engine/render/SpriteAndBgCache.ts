import { IMG_CACHE } from '@/services/art/ArtManager';
import type { BattleEngineHost } from '../types';

export function getBattleSprite(
  eng: BattleEngineHost,
  key: string,
  img: HTMLImageElement | undefined,
  maxDim: number,
): HTMLCanvasElement | HTMLImageElement | null {
  if (!img || !img.naturalWidth) return null;
  const natMax = Math.max(img.naturalWidth, img.naturalHeight);
  if (natMax <= maxDim * 1.15) return img;
  const cacheKey = `${key}@${maxDim}`;
  const cached = eng._spriteCache.get(cacheKey);
  if (cached) return cached;
  const sc = maxDim / natMax;
  const cv = document.createElement('canvas');
  cv.width = Math.max(8, Math.round(img.naturalWidth * sc));
  cv.height = Math.max(8, Math.round(img.naturalHeight * sc));
  const c = cv.getContext('2d');
  if (!c) return img;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, cv.width, cv.height);
  eng._spriteCache.set(cacheKey, cv);
  return cv;
}

export function ensureBgCache(
  eng: BattleEngineHost,
  W: number,
  H: number,
): HTMLCanvasElement | null {
  const arenaImg = IMG_CACHE['bg-arena'];
  const hasArt = Boolean(arenaImg && arenaImg.naturalWidth > 0);
  const key = `${Math.round(W * eng.dpr)}x${Math.round(H * eng.dpr)}:${hasArt ? arenaImg.naturalWidth : 0}`;
  if (eng._bgCache && eng._bgCacheKey === key) return eng._bgCache;
  const cv = eng._bgCache || document.createElement('canvas');
  cv.width = Math.max(2, Math.round(W * eng.dpr));
  cv.height = Math.max(2, Math.round(H * eng.dpr));
  const c = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
  if (!c) return null;
  c.setTransform(eng.dpr, 0, 0, eng.dpr, 0, 0);
  if (hasArt) {
    const sc = Math.max(W / arenaImg.naturalWidth, H / arenaImg.naturalHeight);
    const dw = arenaImg.naturalWidth * sc;
    const dh = arenaImg.naturalHeight * sc;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(arenaImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    const atm = c.createLinearGradient(0, 0, 0, H);
    atm.addColorStop(0, 'rgba(6, 13, 30, 0.44)');
    atm.addColorStop(0.45, 'rgba(7, 18, 42, 0.25)');
    atm.addColorStop(1, 'rgba(5, 10, 24, 0.52)');
    c.fillStyle = atm;
    c.fillRect(0, 0, W, H);
  } else {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#091228');
    bg.addColorStop(1, '#050B18');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
  }
  eng._bgCache = cv;
  eng._bgCacheKey = key;
  return cv;
}

export function drawUltDomain(
  eng: BattleEngineHost,
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
): void {
  const dom = eng.ultDomain;
  if (!dom) return;
  const tier: number = dom.tier || 1;
  const enter = Math.min(1, dom.elapsed / 0.26);
  const exit = Math.min(1, dom.life / 0.55);
  const a = Math.max(0, Math.min(enter, exit));
  const cx = W * 0.5;
  const cy = H * 0.44;
  const baseR = Math.min(W, H) * (0.38 + enter * 0.06 + (tier - 1) * 0.02);

  ctx.save();
  // 1. Astral Reality-Shift Darkened Backdrop (makes Ultimate slashes/bolts/meteors POP!)
  ctx.globalAlpha = a * (0.52 + (tier - 1) * 0.04);
  const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.15, cx, cy, Math.max(W, H) * 0.72);
  bgGrad.addColorStop(0, dom.color);
  bgGrad.addColorStop(0.45, tier >= 5 ? 'rgba(32, 10, 56, 0.78)' : 'rgba(8, 18, 44, 0.74)');
  bgGrad.addColorStop(1, 'rgba(4, 7, 18, 0.92)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Tier 3+ Vertical Edge Aurora Light Pillars
  if (tier >= 3) {
    ctx.globalAlpha = a * 0.28;
    const pilW = 24 + (tier - 3) * 10;
    const lg = ctx.createLinearGradient(0, 0, pilW, 0);
    lg.addColorStop(0, dom.color2);
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, pilW, H);
    const rg = ctx.createLinearGradient(W, 0, W - pilW, 0);
    rg.addColorStop(0, dom.color2);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(W - pilW, 0, pilW, H);
  }

  // 2. Twin Counter-Rotating Sacred Magic Circles + 12 Clockwork Ticks
  ctx.globalAlpha = a * 0.78;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(dom.elapsed * (0.65 + (tier - 1) * 0.12));
  ctx.strokeStyle = dom.color;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = dom.color2;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 0.91, 0, Math.PI * 2);
  ctx.stroke();

  for (let k = 0; k < 12; k++) {
    const ang = (Math.PI * 2 * k) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * baseR * 0.85, Math.sin(ang) * baseR * 0.85);
    ctx.lineTo(Math.cos(ang) * baseR * 1.04, Math.sin(ang) * baseR * 1.04);
    ctx.stroke();
  }

  ctx.strokeStyle = dom.color2;
  ctx.lineWidth = 2.2;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const ang = t * (Math.PI / 3) + k * ((Math.PI * 2) / 3);
      const px = Math.cos(ang) * baseR * 0.88;
      const py = Math.sin(ang) * baseR * 0.88;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-dom.elapsed * (1.1 + (tier - 1) * 0.16));
  ctx.strokeStyle = dom.color;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#E0F2FE';
  ctx.globalAlpha = a * 0.55;
  ctx.lineWidth = 1.4;
  const starPts = tier >= 5 ? 12 : 8;
  ctx.beginPath();
  for (let k = 0; k < starPts; k++) {
    const ang = ((Math.PI * 2) / starPts) * k;
    const rr = k % 2 === 0 ? baseR * 0.54 : baseR * 0.24;
    if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Tier 4-5 Outer Counter-Rotating Sacred Ring + Orbiting Nodes
  if (tier >= 4) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-dom.elapsed * 0.45);
    ctx.globalAlpha = a * 0.65;
    ctx.strokeStyle = tier >= 5 ? '#E879F9' : '#FDE047';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const nodeCount = tier >= 5 ? 6 : 4;
    for (let k = 0; k < nodeCount; k++) {
      const na = (Math.PI * 2 * k) / nodeCount;
      ctx.fillStyle = k % 2 === 0 ? '#FDE047' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(Math.cos(na) * baseR * 1.16, Math.sin(na) * baseR * 1.16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Ambient Theme Starfield Motes around periphery (denser at higher tiers!)
  ctx.globalAlpha = a * 0.65;
  const moteCount = 14 + (tier - 1) * 4;
  for (let i = 0; i < moteCount; i++) {
    const seed = i * 1.618;
    const px = (((seed * 193 + dom.elapsed * (i % 2 ? 32 : -26)) % W) + W) % W;
    const py = (((seed * 311 + dom.elapsed * (40 + (i % 4) * 14)) % (H - 96)) + (H - 96)) % (H - 96);
    const sz = 2.2 + (i % 3) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? dom.color : i % 3 === 1 ? '#FDE047' : '#E879F9';
    ctx.beginPath();
    ctx.arc(px, py, sz, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
