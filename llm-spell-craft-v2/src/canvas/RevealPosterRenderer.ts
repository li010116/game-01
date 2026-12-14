/**
 * Collectible Skin Reveal Poster Canvas Renderer.
 * Renders a spotlighted anime skin reveal card (full color or silhouette-locked)
 * onto a target HTMLCanvasElement.
 */
import { RARITY_META, SKIN_TO_CARD_ID, getGachaCard } from '@/data/gacha';
import { getSkinDef, normalizeSkinId } from '@/data/skins';
import { loadArtImage } from '@/services/art/ArtManager';
import type { SkinId } from '@/types';

export interface RevealPosterOptions {
  locked?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 0.9
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.4);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.3, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = (Math.PI / 2) * k;
    ctx.lineTo(Math.cos(a) * size * 1.25, Math.sin(a) * size * 1.25);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * size * 0.2, Math.sin(a + Math.PI / 4) * size * 0.2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function createSilhouetteCanvas(img: HTMLImageElement, drawW: number, drawH: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(drawW));
  off.height = Math.max(1, Math.round(drawH));
  const octx = off.getContext('2d');
  if (octx) {
    octx.drawImage(img, 0, 0, off.width, off.height);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = '#030612';
    octx.fillRect(0, 0, off.width, off.height);
  }
  return off;
}

const renderSeqMap = new WeakMap<HTMLCanvasElement, number>();

export async function renderRevealPoster(
  canvas: HTMLCanvasElement,
  skinId: SkinId,
  options: RevealPosterOptions = {}
): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const seq = (renderSeqMap.get(canvas) ?? 0) + 1;
  renderSeqMap.set(canvas, seq);

  const id = normalizeSkinId(skinId);
  const skin = getSkinDef(id);
  const locked = Boolean(options.locked);
  const cardId = SKIN_TO_CARD_ID[id];
  const cardDef = cardId ? getGachaCard(cardId) : null;
  const rarityMeta = cardDef ? RARITY_META[cardDef.rarity] : null;
  const accent = locked ? '#FACC15' : (skin.accent || '#38BDF8');

  const [standingImg, bgImg] = await Promise.all([
    loadArtImage(skin.standing),
    loadArtImage('bg-title'),
  ]);

  if (renderSeqMap.get(canvas) !== seq) return;

  // Resolve crisp logical dimensions & DPR (prefer clientWidth/clientHeight so CSS scale animations don't shrink the buffer)
  let layoutW = canvas.clientWidth;
  let layoutH = canvas.clientHeight;
  if (!(layoutW > 0 && layoutH > 0)) {
    const rect = canvas.getBoundingClientRect();
    if (!(layoutW > 0)) layoutW = rect.width;
    if (!(layoutH > 0)) layoutH = rect.height;
  }
  const hasLayout = layoutW > 0 && layoutH > 0;
  const dpr = hasLayout ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const W = hasLayout ? Math.round(layoutW) : (canvas.width || 600);
  const H = hasLayout ? Math.round(layoutH) : (canvas.height || 800);

  if (hasLayout) {
    const targetW = Math.round(W * dpr);
    const targetH = Math.round(H * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  } else {
    if (!canvas.width) canvas.width = W;
    if (!canvas.height) canvas.height = H;
  }

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const cx = W * 0.5;
  const cy = H * 0.45;
  const minDim = Math.min(W, H);

  // 1. Deep Cosmic Spotlight Backdrop
  const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, Math.max(W, H) * 0.8);
  bgGrad.addColorStop(0, locked ? 'rgba(250, 204, 21, 0.16)' : `${accent}44`);
  bgGrad.addColorStop(0.5, locked ? '#0B1022' : '#09142B');
  bgGrad.addColorStop(1, '#02040B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle title artwork texture behind spotlight
  if (!locked && bgImg && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const sc = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * sc;
    const dh = bgImg.naturalHeight * sc;
    ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) * 0.35, dw, dh);
    ctx.restore();
  }

  // 2. Volumetric Celestial Spotlight Rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'lighter';
  const rayCount = 12;
  const rayLen = Math.max(W, H) * 0.78;
  for (let i = 0; i < rayCount; i++) {
    const a = (Math.PI * 2 * i) / rayCount + 0.22;
    const spread = i % 2 === 0 ? 0.09 : 0.045;
    const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * rayLen, Math.sin(a) * rayLen);
    rg.addColorStop(0, i % 2 === 0 ? accent : '#38BDF8');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = locked ? 0.09 : (i % 2 === 0 ? 0.16 : 0.09);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - spread) * rayLen, Math.sin(a - spread) * rayLen);
    ctx.lineTo(Math.cos(a + spread) * rayLen, Math.sin(a + spread) * rayLen);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Sacred Halo Ring & Watermark Word
  ctx.save();
  ctx.strokeStyle = `${accent}66`;
  ctx.lineWidth = Math.max(1.2, minDim * 0.004);
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.28, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `${accent}1A`;
  ctx.font = `900 ${Math.max(20, Math.round(W * 0.12))}px "Cascadia Code", "Arial Black", sans-serif`;
  ctx.fillText(locked ? 'MYSTERY // ???' : skin.bgWord, cx, cy - minDim * 0.06, W * 0.9);
  ctx.restore();

  // 4. Hero Standing Art (Full Color or Locked Black Silhouette)
  if (standingImg && standingImg.naturalWidth > 0) {
    const padTop = H * 0.06;
    const padBottom = H * 0.2;
    const maxW = W * 0.84;
    const maxH = Math.max(40, H - padTop - padBottom);
    const sc = Math.min(maxW / standingImg.naturalWidth, maxH / standingImg.naturalHeight);
    const dw = standingImg.naturalWidth * sc;
    const dh = standingImg.naturalHeight * sc;
    const dx = (W - dw) / 2;
    const dy = padTop + (maxH - dh) / 2;

    ctx.save();
    ctx.shadowColor = locked ? 'rgba(250, 204, 21, 0.55)' : `${accent}88`;
    ctx.shadowBlur = Math.max(12, minDim * 0.06);
    if (locked) {
      const silhouette = createSilhouetteCanvas(standingImg, dw, dh);
      ctx.globalAlpha = 0.94;
      ctx.drawImage(silhouette, dx, dy, dw, dh);
    } else {
      ctx.drawImage(standingImg, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  // Mystery "?" emblem when locked
  if (locked) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(250, 204, 21, 0.72)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FDE047';
    ctx.font = `900 ${Math.max(36, Math.round(minDim * 0.18))}px "Cascadia Code", sans-serif`;
    ctx.fillText('?', cx, cy - minDim * 0.04);
    ctx.restore();
  }

  // 5. Bottom Readability Scrim & Skin Metadata Footer
  const scrimH = Math.max(58, H * 0.24);
  const scrim = ctx.createLinearGradient(0, H - scrimH, 0, H);
  scrim.addColorStop(0, 'rgba(3, 6, 18, 0)');
  scrim.addColorStop(0.55, 'rgba(3, 6, 18, 0.84)');
  scrim.addColorStop(1, 'rgba(3, 6, 18, 0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, H - scrimH, W, scrimH);

  // Top-left Skin Code & Rarity Pill
  const pad = Math.max(12, Math.round(minDim * 0.045));
  const pillH = Math.max(20, Math.round(minDim * 0.068));
  const pillFont = Math.max(10, Math.round(pillH * 0.54));
  ctx.save();
  ctx.font = `900 ${pillFont}px ui-monospace, Menlo, monospace`;
  const codeW = ctx.measureText(skin.code).width + 16;
  ctx.fillStyle = 'rgba(6, 13, 30, 0.82)';
  drawRoundedRect(ctx, pad, pad, codeW, pillH, 6);
  ctx.fill();
  ctx.strokeStyle = `${accent}99`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skin.code, pad + codeW / 2, pad + pillH / 2 + 0.5);

  if (rarityMeta) {
    const rText = rarityMeta.label;
    const rW = Math.max(34, ctx.measureText(rText).width + 16);
    ctx.fillStyle = rarityMeta.color;
    drawRoundedRect(ctx, W - pad - rW, pad, rW, pillH, 6);
    ctx.fill();
    ctx.fillStyle = rarityMeta.id === 'SR' ? '#FFFFFF' : '#0F172A';
    ctx.fillText(rText, W - pad - rW / 2, pad + pillH / 2 + 0.5);
  }
  ctx.restore();

  // Bottom Title & Subtitle
  const titleFont = Math.max(14, Math.round(minDim * 0.062));
  const subFont = Math.max(10, Math.round(minDim * 0.036));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${titleFont}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(
    locked ? '黑影封印中 · 猜猜是谁' : skin.name,
    cx,
    H - pad - subFont - 8,
    W - pad * 2
  );
  ctx.fillStyle = locked ? '#FDE047' : '#CBD5E1';
  ctx.font = `700 ${subFont}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(
    locked ? '可在炼丹池抽取或粉尘黑市直换解锁' : skin.quote,
    cx,
    H - pad,
    W - pad * 2
  );
  ctx.restore();

  // 6. Frame Corner Brackets & Anime Sparkles
  const m = 8;
  const br = Math.max(12, Math.round(minDim * 0.045));
  ctx.save();
  ctx.strokeStyle = `${accent}AA`;
  ctx.lineWidth = 2;
  const brackets: Array<[number, number, number, number]> = [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, H - m, 1, -1],
    [W - m, H - m, -1, -1],
  ];
  brackets.forEach(([bx, by, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(bx + dx * br, by);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + dy * br);
    ctx.stroke();
  });
  ctx.restore();

  drawSparkle(ctx, W * 0.82, H * 0.24, Math.max(8, minDim * 0.032), accent, 0.9);
  drawSparkle(ctx, W * 0.18, H * 0.34, Math.max(6, minDim * 0.024), '#FEF08A', 0.85);

  ctx.restore();
}
