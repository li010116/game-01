/**
 * 1200x2016 Shareable 10-Pull / Single-Pull Holographic Gacha Report Poster Renderer.
 */
import { GACHA_CARDS, RARITY_META, getBanner } from '@/data/gacha';
import { getArtUrl, loadArtImage } from '@/services/art/ArtManager';
import type {
  GachaBannerDef,
  GachaCardDef,
  GachaPullOutcome,
  GachaPullRecord,
  GachaState,
  UserProfile,
} from '@/types';
import { VFX_PALETTES } from './GachaRitualVfx';

export interface LuckGradeResult {
  grade: string;
  tag: string;
  title: string;
  color: string;
  stamp: string;
}

export interface GachaPosterOptions {
  featuredIndex?: number;
}

export type GachaPosterInput =
  | GachaPullOutcome
  | {
      ok?: boolean;
      banner?: GachaBannerDef;
      results?: GachaPullRecord[];
    };

export function evaluateLuckGrade(results: GachaPullRecord[]): LuckGradeResult {
  const isSingle = results.length === 1;
  const urCount = results.filter((r) => r.rarity === 'UR').length;
  const ssrCount = results.filter((r) => r.rarity === 'SSR').length;
  const srCount = results.filter((r) => r.rarity === 'SR').length;

  if (isSingle) {
    if (urCount >= 1) return { grade: 'EX', tag: '单抽出虹', title: '单抽出奇迹！一发入魂 671B UR！', color: '#E879F9', stamp: '单抽奇迹' };
    if (ssrCount >= 1) return { grade: 'S+', tag: '单抽出金', title: '一发入魂 SSR！这波炼丹血赚不亏', color: '#FACC15', stamp: '单抽出金' };
    if (srCount >= 1) return { grade: 'A', tag: '单抽出紫', title: '紫气东来！国产海外中坚直接收编', color: '#A78BFA', stamp: '单抽出紫' };
    return { grade: 'B', tag: '单抽蓝光', title: '小试牛刀！算力保底正在稳步推进', color: '#38BDF8', stamp: '蓄力垫刀' };
  }

  if (urCount >= 2) return { grade: 'EX', tag: '奇点欧皇', title: '双虹降临！H100 集群为你超频', color: '#E879F9', stamp: '天选炼丹' };
  if (urCount >= 1 && ssrCount >= 1) return { grade: 'SSS', tag: '满血欧皇', title: '虹金同框！671B 满血一次炼成', color: '#FDE047', stamp: '欧气爆表' };
  if (urCount >= 1) return { grade: 'SS', tag: '单虹出货', title: '一发入魂 UR！直接平推闭源神殿', color: '#E879F9', stamp: '虹彩出货' };
  if (ssrCount >= 2) return { grade: 'S+', tag: '双黄蛋', title: '十连双金！疑似手搓 PTX 改了概率', color: '#FACC15', stamp: '鎏金双黄' };
  if (ssrCount >= 1) return { grade: 'S', tag: '鎏金出货', title: '稳稳出金！这波炼丹血赚不亏', color: '#FACC15', stamp: '炼丹成功' };
  if (srCount >= 3) return { grade: 'A', tag: '星紫满载', title: '紫气东来！国产海外中坚全收编', color: '#A78BFA', stamp: '紫气东来' };
  return { grade: 'B', tag: '九蓝一紫', title: '疑似 1.5B 套壳 · 保底正在路上！', color: '#38BDF8', stamp: '429 非酋' };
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

function drawFittedCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxW: number,
  baseSize: number,
  minSize: number,
  family = '"PingFang SC", "Microsoft YaHei", sans-serif',
  weight = '900'
): void {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > minSize && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y);
}

function drawWrappedLeftText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxW: number,
  lineH: number,
  maxLines = 2
): number {
  const chars = [...String(text || '')];
  const lines: string[] = [];
  let cur = '';
  for (const ch of chars) {
    const test = cur + ch;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  ctx.textAlign = 'left';
  lines.forEach((ln, i) => ctx.fillText(ln, x, startY + i * lineH));
  return lines.length;
}

export function pickDefaultFeaturedIndex(results: GachaPullRecord[] = []): number {
  if (!results.length) return 0;
  let bestIdx = 0;
  const score = (rec: GachaPullRecord | undefined): number => {
    const ord = rec ? (RARITY_META[rec.rarity]?.order || 0) : 0;
    const isNew = rec?.isNew ? 1 : 0;
    const isSkin = rec?.card?.kind === 'skin' ? 1 : 0;
    return ord * 100 + isNew * 10 + isSkin;
  };
  results.forEach((r, i) => {
    if (score(r) > score(results[bestIdx])) bestIdx = i;
  });
  return bestIdx;
}

export async function renderGachaPosterDataURL(
  pullOutcome: GachaPosterInput | null | undefined,
  profile: Partial<UserProfile> = {},
  gachaState: Partial<GachaState> = {},
  opts: GachaPosterOptions = {}
): Promise<string> {
  const W = 750;
  const H = 1260;
  const SCALE = 1.6; // 1200x2016 2K HD lossless PNG (crisp on Retina, fast & safe for mobile WebView save)
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(SCALE, SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const results: GachaPullRecord[] =
    pullOutcome && 'results' in pullOutcome && Array.isArray(pullOutcome.results)
      ? pullOutcome.results
      : [];
  const isSingle = results.length === 1;
  const banner: GachaBannerDef =
    pullOutcome && 'banner' in pullOutcome && pullOutcome.banner
      ? pullOutcome.banner
      : getBanner();
  const luck = evaluateLuckGrade(results);

  const requestedIdx = opts.featuredIndex;
  const heroIdx =
    typeof requestedIdx === 'number' &&
    Number.isInteger(requestedIdx) &&
    requestedIdx >= 0 &&
    requestedIdx < results.length
      ? requestedIdx
      : pickDefaultFeaturedIndex(results);

  const fallbackCard = GACHA_CARDS.assist_nvidia;
  const heroRec: GachaPullRecord = results[heroIdx] ?? {
    id: fallbackCard.id,
    rarity: 'UR',
    card: fallbackCard,
    prevStar: 0,
    newStar: 1,
    maxed: false,
    isNew: true,
    shardsGained: 0,
    isUp: true,
  };
  const heroCard: GachaCardDef = heroRec.card || fallbackCard;
  const heroRm = RARITY_META[heroRec.rarity] || RARITY_META.R;
  const heroPal = VFX_PALETTES[heroRec.rarity] || VFX_PALETTES.R;

  const artSlots = [...new Set(['bg-title', heroCard.art, ...results.map((r) => r.card.art || r.card.thumb)])];
  const loadedEntries = await Promise.all(
    artSlots.map(async (slot): Promise<[string, HTMLImageElement | null]> => [slot, await loadArtImage(slot)])
  );
  const imgs: Record<string, HTMLImageElement | null> = Object.fromEntries(loadedEntries);

  const heroCy = isSingle ? 380 : 316;

  // 1. Deep Cosmic Art-Print Backdrop tinted by Chosen Hero Rarity
  const bgGrad = ctx.createRadialGradient(W * 0.5, heroCy, 24, W * 0.5, heroCy, H * 0.85);
  bgGrad.addColorStop(0, `${heroPal.c1}3A`);
  bgGrad.addColorStop(0.42, heroPal.bg);
  bgGrad.addColorStop(1, '#030611');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const bgImg = imgs['bg-title'];
  if (bgImg && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    const sc = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
    ctx.drawImage(bgImg, (W - bgImg.naturalWidth * sc) / 2, 0, bgImg.naturalWidth * sc, bgImg.naturalHeight * sc);
    ctx.restore();
  }

  // Volumetric Celestial God-Rays behind Chosen Hero
  ctx.save();
  ctx.translate(W * 0.5, heroCy);
  ctx.globalCompositeOperation = 'lighter';
  const rayCount = heroPal.rays || 14;
  for (let i = 0; i < rayCount; i++) {
    const a = (Math.PI * 2 * i) / rayCount + 0.18;
    const spread = i % 3 === 0 ? 0.095 : 0.045;
    const len = 620;
    const col = heroPal.prism
      ? `hsl(${(i * 32 + 250) % 360}, 92%, 68%)`
      : (i % 2 === 0 ? heroPal.c1 : heroPal.c2);
    const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    rg.addColorStop(0, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = i % 2 === 0 ? 0.17 : 0.10;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - spread) * len, Math.sin(a - spread) * len);
    ctx.lineTo(Math.cos(a + spread) * len, Math.sin(a + spread) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Scattered Luminous Bokeh Starlight
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const sx = ((i * 197 + 53) % (W - 60)) + 30;
    const sy = ((i * 311 + 89) % (H - 80)) + 40;
    const sr = 1.2 + (i % 4) * 0.9;
    ctx.globalAlpha = 0.22 + (i % 5) * 0.11;
    ctx.fillStyle = heroPal.prism && i % 3 === 0 ? '#F0ABFC' : (i % 2 === 0 ? heroPal.c2 : '#FFFFFF');
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Refined Single Metallic Hairline Frame + Corner Brackets
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = heroRm.color;
  ctx.lineWidth = 3;
  const br = 22;
  const corners: Array<[number, number, number, number]> = [
    [24, 24, 1, 1],
    [W - 24, 24, -1, 1],
    [24, H - 24, 1, -1],
    [W - 24, H - 24, -1, -1],
  ];
  corners.forEach(([bx, by, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(bx + dx * br, by);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx, by + dy * br);
    ctx.stroke();
  });
  ctx.restore();

  // 2. Top Minimal Editorial Masthead
  ctx.save();
  ctx.fillStyle = '#7DD3FC';
  ctx.font = '900 16px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(isSingle ? 'DEEPWHALE // 算力炼丹单抽战报' : 'DEEPWHALE // 算力炼丹十连战报', 50, 68);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 16px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(banner.name, 50, 96);

  const urC = results.filter((r) => r.rarity === 'UR').length;
  const ssrC = results.filter((r) => r.rarity === 'SSR').length;
  const srC = results.filter((r) => r.rarity === 'SR').length;
  const rC = results.filter((r) => r.rarity === 'R').length;
  const totalShards = results.reduce((sum, r) => sum + (r.shardsGained || 0), 0);

  ctx.textAlign = 'right';
  ctx.fillStyle = luck.color;
  ctx.font = '900 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(isSingle ? `${luck.tag} · ${heroRec.rarity}` : `${luck.tag} · ${luck.grade}`, W - 50, 68);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 15px ui-monospace, Menlo, monospace';
  ctx.fillText(`累计 ${gachaState.totalPulls || results.length} 抽`, W - 50, 96);
  ctx.restore();

  // 3. Frameless Centerpiece Hero Stage (Chosen Hero!)
  ctx.save();
  const auraR = isSingle ? 255 : 225;
  const rad = ctx.createRadialGradient(W * 0.5, heroCy, 20, W * 0.5, heroCy, auraR);
  rad.addColorStop(0, `${heroCard.accent || heroPal.c1}66`);
  rad.addColorStop(0.55, `${heroPal.c3}22`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Sacred Astrolabe Halo Rings behind Hero
  ctx.strokeStyle = `${heroPal.c1}66`;
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, isSingle ? 215 : 184, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = `${heroPal.c2}38`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(W * 0.5, heroCy, isSingle ? 172 : 146, 0, Math.PI * 2);
  ctx.stroke();

  const featImg = imgs[heroCard.art] || imgs[heroCard.thumb];
  if (featImg && featImg.naturalWidth > 0) {
    const maxW = isSingle ? 560 : 540;
    const maxH = isSingle ? 470 : 405;
    const sc = Math.min(maxW / featImg.naturalWidth, maxH / featImg.naturalHeight);
    const dw = featImg.naturalWidth * sc;
    const dh = featImg.naturalHeight * sc;
    ctx.drawImage(featImg, (W - dw) / 2, heroCy - dh / 2, dw, dh);
  }
  ctx.restore();

  // 4. Hero-Centric Glass Nameplate
  const plateX = 46;
  const plateY = isSingle ? 658 : 532;
  const plateW = W - 92;
  const plateH = isSingle ? 250 : 134;

  ctx.save();
  ctx.fillStyle = 'rgba(7, 13, 30, 0.82)';
  drawRoundedRect(ctx, plateX, plateY, plateW, plateH, 16);
  ctx.fill();
  ctx.strokeStyle = `${heroRm.color}88`;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top rarity hairline bar
  if (heroRec.rarity === 'UR') {
    const topBar = ctx.createLinearGradient(plateX, 0, plateX + plateW, 0);
    topBar.addColorStop(0, '#E879F9');
    topBar.addColorStop(0.5, '#38BDF8');
    topBar.addColorStop(1, '#FEF08A');
    ctx.fillStyle = topBar;
  } else {
    ctx.fillStyle = heroRm.color;
  }
  ctx.fillRect(plateX + 20, plateY, plateW - 40, 3.5);

  // Row 1: [RARITY] Hero Full Name .......... [NEW 皮肤 / ★Star]
  const row1Y = plateY + 46;
  const pillW = heroRm.label.length >= 3 ? 58 : 44;
  ctx.fillStyle = heroRm.color;
  drawRoundedRect(ctx, plateX + 22, row1Y - 24, pillW, 30, 7);
  ctx.fill();
  ctx.fillStyle = heroRec.rarity === 'SR' ? '#FFFFFF' : '#0F172A';
  ctx.font = '900 16px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(heroRm.label, plateX + 22 + pillW / 2, row1Y - 3);

  const statusTxt = heroRec.isNew
    ? (heroCard.kind === 'skin' ? 'NEW 皮肤' : 'NEW!')
    : `★${heroRec.newStar}${heroRec.shardsGained ? ` · +${heroRec.shardsGained}粉` : ''}`;
  ctx.font = '900 15px "PingFang SC", "Microsoft YaHei", sans-serif';
  const stW = Math.max(76, ctx.measureText(statusTxt).width + 24);
  const stX = plateX + plateW - 22 - stW;
  ctx.fillStyle = heroRec.isNew ? '#F43F5E' : 'rgba(250, 204, 21, 0.16)';
  drawRoundedRect(ctx, stX, row1Y - 23, stW, 28, 7);
  ctx.fill();
  if (!heroRec.isNew) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.fillStyle = heroRec.isNew ? '#FFFFFF' : '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText(statusTxt, stX + stW / 2, row1Y - 4);

  const nameLeft = plateX + 22 + pillW + 14;
  const maxNameW = stX - nameLeft - 14;
  let nameSize = 27;
  ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (nameSize > 18 && ctx.measureText(heroCard.name).width > maxNameW) {
    nameSize -= 1;
    ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText(heroCard.name, nameLeft, row1Y);

  // Row 2: Skill name (gold accent) + description
  const skillText = `${heroCard.skillName}：${heroCard.describe(heroRec.newStar)}`;
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  drawWrappedLeftText(ctx, skillText, plateX + 22, plateY + 84, plateW - 44, 26, isSingle ? 3 : 2);
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(heroCard.skillName, plateX + 22, plateY + 84);

  if (isSingle && heroCard.quote) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'italic 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedLeftText(ctx, heroCard.quote, plateX + 22, plateY + 196, plateW - 44, 24, 2);
  }
  ctx.restore();

  // 5. Lower Showcase: 5x2 Airy Square Emblem Grid (10-Pull, with Selected Hero Highlighted!)
  if (!isSingle) {
    // Crisp Summary Divider Strip
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(46, 684);
    ctx.lineTo(W - 46, 684);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('十连出货一览', 46, 709);

    const shardPart = totalShards > 0 ? `   ·   +${totalShards}粉` : '';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '900 16px ui-monospace, Menlo, monospace';
    ctx.fillText(`UR:${urC}  SSR:${ssrC}  SR:${srC}  R:${rC}${shardPart}`, W - 46, 709);
    ctx.restore();

    // 5x2 Clean Near-Square Luminous Emblem Cards
    const cols = 5;
    const cardW = 122;
    const cardH = 136;
    const gapX = 14;
    const gapY = 16;
    const startX = (W - (cols * cardW + (cols - 1) * gapX)) / 2;
    const startY = 726;

    results.forEach((rec, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cardW + gapX);
      const cy = startY + row * (cardH + gapY);
      const rm = RARITY_META[rec.rarity];
      const pal = VFX_PALETTES[rec.rarity] || VFX_PALETTES.R;
      const isSelected = idx === heroIdx;

      ctx.save();
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 14);
      const cg = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
      cg.addColorStop(
        0,
        rec.rarity === 'UR'
          ? '#2E1065'
          : (rec.rarity === 'SSR' ? '#422006' : (rec.rarity === 'SR' ? '#241046' : '#101D3A'))
      );
      cg.addColorStop(1, '#070C1D');
      ctx.fillStyle = cg;
      ctx.fill();

      const gw = ctx.createRadialGradient(
        cx + cardW / 2,
        cy + cardH * 0.44,
        6,
        cx + cardW / 2,
        cy + cardH * 0.44,
        cardW * 0.72
      );
      gw.addColorStop(0, `${rec.card.accent || rm.color}66`);
      gw.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gw;
      ctx.fill();

      ctx.clip();

      // Generous Centered Cutout Art (upper-body crop for tall skins, full contain for boss/mob)
      const artImg = imgs[rec.card.art] || imgs[rec.card.thumb];
      if (artImg && artImg.naturalWidth > 0) {
        if (rec.card.kind === 'skin') {
          const sc = Math.max(cardW / artImg.naturalWidth, (cardH * 0.96) / artImg.naturalHeight);
          const dw = artImg.naturalWidth * sc;
          const dh = artImg.naturalHeight * sc;
          ctx.drawImage(artImg, cx + (cardW - dw) / 2, cy + 4, dw, dh);
        } else {
          const maxArtW = cardW * 0.86;
          const maxArtH = cardH * 0.68;
          const sc = Math.min(maxArtW / artImg.naturalWidth, maxArtH / artImg.naturalHeight);
          const dw = artImg.naturalWidth * sc;
          const dh = artImg.naturalHeight * sc;
          ctx.drawImage(artImg, cx + (cardW - dw) / 2, cy + 16 + (maxArtH - dh) / 2, dw, dh);
        }
      }

      // Soft translucent bottom fade
      const scrim = ctx.createLinearGradient(cx, cy + cardH - 44, cx, cy + cardH);
      scrim.addColorStop(0, 'rgba(5, 9, 22, 0)');
      scrim.addColorStop(1, 'rgba(5, 9, 22, 0.92)');
      ctx.fillStyle = scrim;
      ctx.fillRect(cx, cy + cardH - 44, cardW, 44);

      // Single Clean Auto-Fitted Name
      ctx.fillStyle = '#F8FAFC';
      drawFittedCenterText(ctx, rec.card.short, cx + cardW / 2, cy + cardH - 12, cardW - 14, 13, 10.5);

      // Luminous Bottom Rarity Accent Bar
      if (rec.rarity === 'UR') {
        const bgBar = ctx.createLinearGradient(cx, 0, cx + cardW, 0);
        bgBar.addColorStop(0, '#E879F9');
        bgBar.addColorStop(0.5, '#38BDF8');
        bgBar.addColorStop(1, '#FEF08A');
        ctx.fillStyle = bgBar;
      } else {
        ctx.fillStyle = rm.color;
      }
      ctx.fillRect(cx, cy + cardH - 4, cardW, 4);

      // Micro Top-Left Rarity Gem
      const gemW = rm.label.length >= 3 ? 38 : 28;
      ctx.fillStyle = rec.rarity === 'UR' || rec.rarity === 'SSR' ? rm.color : 'rgba(5, 10, 24, 0.86)';
      drawRoundedRect(ctx, cx + 7, cy + 7, gemW, 18, 5);
      ctx.fill();
      ctx.fillStyle = rec.rarity === 'UR' || rec.rarity === 'SSR' ? '#1E1B4B' : pal.c2;
      ctx.font = '900 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(rm.label, cx + 7 + gemW / 2, cy + 20);

      // Crisp Top-Right NEW Badge (only when truly NEW)
      if (rec.isNew) {
        ctx.fillStyle = '#F43F5E';
        drawRoundedRect(ctx, cx + cardW - 41, cy + 7, 34, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 10px ui-monospace, Menlo, monospace';
        ctx.fillText('NEW', cx + cardW - 24, cy + 20);
      }
      ctx.restore();

      // Luminous Outer Border (Bright White Highlight Ring on Chosen Hero Tile!)
      ctx.save();
      drawRoundedRect(ctx, cx, cy, cardW, cardH, 14);
      if (isSelected) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();
        drawRoundedRect(ctx, cx - 3, cy - 3, cardW + 6, cardH + 6, 17);
        ctx.strokeStyle = `${rec.card.accent || rm.color}AA`;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.strokeStyle =
          rec.rarity === 'UR' || rec.rarity === 'SSR'
            ? rm.color
            : (rec.rarity === 'SR' ? 'rgba(192,132,252,0.72)' : 'rgba(56,189,248,0.36)');
        ctx.lineWidth = rec.rarity === 'UR' ? 2.8 : (rec.rarity === 'SSR' ? 2.4 : 1.5);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // 6. Airy Editorial Footer + Clean Bottom-Right Authenticity Seal
  const footTop = 1052;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(46, footTop);
  ctx.lineTo(W - 46, footTop);
  ctx.stroke();

  const uname = String(profile.name || '深海大肥鱼').slice(0, 14);
  const uidText = `UID ${String(profile.uid || 'DW-671000').slice(0, 18)}`;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  let nameSz = 24;
  ctx.font = `900 ${nameSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (nameSz > 16 && ctx.measureText(uname).width > 290) {
    nameSz -= 1;
    ctx.font = `900 ${nameSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  ctx.fillText(uname, 50, footTop + 46, 290);

  const unameW = Math.min(290, ctx.measureText(uname).width);
  const uidX = 50 + unameW + 12;
  const uidMaxW = Math.max(110, 546 - uidX);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 15px ui-monospace, Menlo, monospace';
  ctx.fillText(uidText, uidX, footTop + 44, uidMaxW);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('《梁圣驭鲸：大肥鱼狂轰大模型》', 50, footTop + 84);

  ctx.fillStyle = '#7DD3FC';
  ctx.font = '800 14.5px ui-monospace, Menlo, monospace';
  ctx.fillText('#梁圣驭鲸  #大肥鱼  #大模型炼丹抽卡  #BilibiliToy', 50, footTop + 116);

  // Tilted Collectible Stamp Seal cleanly anchored in bottom-right footer
  ctx.save();
  ctx.translate(W - 122, footTop + 76);
  ctx.rotate(-0.14);
  ctx.strokeStyle = luck.color;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -64, -26, 128, 52, 8);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(-58, -20, 116, 40);
  ctx.globalAlpha = 1;
  ctx.fillStyle = luck.color;
  ctx.font = '900 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(luck.stamp, 0, 8);
  ctx.restore();
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function getArtUrlForCard(card: GachaCardDef | null | undefined): string {
  if (!card) return '';
  return getArtUrl(card.art || card.thumb);
}
