/**
 * 《深度拼装：大肥鱼单挑大模型》750x1260 Art-First Anime Collector's Battle Report Poster
 * Showcases all custom game artwork front-and-center with crisp mobile-readable typography:
 * - Full-bleed vibrant Arena/Title backdrop + Huge unobstructed Hero Standing Art (top 48%)
 * - Floating compact User Pass (Auto Bilibili Avatar + Nickname + UID) that NEVER covers Hero's face
 * - EX Ultimate Cut-In widescreen art ribbon behind the Percentile & Boss Gallery
 * - Visual Anime Boss Trophy/Nemesis Gallery (real Boss sprites with DEFEATED / 残血 badges)
 * - Large-icon Wand Pipeline Showcase + BD Code + Comment-Duel Footer
 */
import { loadArtImage, getSkinDef, normalizeSkinId } from './art.js';
import {
  RUNE_DEFS,
  compileWand,
  detectSynergies,
  encodeBuildCode,
  inferBuildArchetype
} from './spells.js';

const DIFF_LABELS = {
  easy: '见习模式',
  normal: '魔导实战',
  nightmare: '深渊噩梦 ×1.5'
};

function calcBeatPercentile(score, wave, victory, extras = {}) {
  const safeScore = Math.max(0, Number(score) || 0);
  const safeWave = Math.max(1, Number(wave) || 1);
  const diff = extras.difficulty || 'normal';
  const graze = Math.max(0, Number(extras.grazeCount) || 0);
  const endless = Boolean(extras.endless) || safeWave > 16;

  // Smooth log-scaled curve: scales naturally from W.01 (10%) through W.16 640k+ (~98.5%) to Endless 1.5M+ (99.9%)
  const waveTerm = Math.min(45, (safeWave - 1) * 3.0);
  const scoreTerm = Math.min(43, Math.log10(1 + safeScore / 2500) * 16.4);
  const victoryBonus = victory ? 4.5 : 0;
  const endlessBonus = endless ? Math.min(3.5, Math.max(0, safeWave - 16) * 0.7) : 0;
  const diffBonus = diff === 'nightmare' ? 2.0 : (diff === 'easy' ? -1.5 : 0);
  const grazeBonus = Math.min(1.8, (graze / 240) * 1.3);

  let pct = 6.5 + waveTerm + scoreTerm + victoryBonus + endlessBonus + diffBonus + grazeBonus;
  if (victory) {
    const floor = diff === 'nightmare' ? 94.5 : (diff === 'easy' ? 88.5 : 91.5);
    pct = Math.max(pct, floor);
  }
  return Math.max(1.2, Math.min(99.9, Number(pct.toFixed(1))));
}

function pickMemeTags(ev, validRunes, synergies) {
  const tags = [];
  if (ev.victory && ev.bossesSlain >= 16) tags.push('#终结绿厂霸权');
  else if (ev.victory) tags.push('#开源平推神殿');
  if (ev.formTier >= 5) tags.push('#五阶神格降临');
  else if (ev.formTier >= 3) tags.push(`#${ev.formTitle.split('·')[0].trim()}觉醒`);
  if (ev.grazeCount >= 28) tags.push('#量子擦弹老六');
  if (ev.peakDps >= 1200) tags.push('#手搓PTX焊显卡');
  if (synergies.length >= 1) tags.push(`#${synergies[0].short}`);
  if (!ev.victory && ev.boss && ev.boss.pct <= 12) tags.push(`#残血${ev.boss.pct}%血压拉满`);
  if (!ev.victory && ev.wave <= 2) tags.push('#疑似1.5B套壳');
  if (validRunes.some((r) => r.level >= 3)) tags.push('#满星★3神装');
  if (tags.length < 2) tags.push('#大肥鱼单挑大模型');
  return tags.slice(0, 2);
}

export function evaluateBattleRun(stats = {}) {
  const score = Math.round(stats.score || 0);
  const wave = stats.wave || 1;
  const level = stats.level || 1;
  const formTier = stats.formTier || 1;
  const formTitle = stats.formTitle || 'I阶 · 算力初醒';
  const formColor = stats.formColor || '#38BDF8';
  const kills = stats.kills || 0;
  const peakDps = Math.round(stats.peakDps || 0);
  const victory = Boolean(stats.victory);
  const bossesSlain = stats.bossesSlain || 0;
  const grazeCount = stats.grazeCount || 0;
  const durationSec = Math.max(1, Math.round(stats.durationSec || 0));
  const difficulty = stats.difficulty || 'normal';
  const endless = Boolean(stats.endless);
  const skin = normalizeSkinId(stats.skin);
  const source = stats.source || '';
  const boss = stats.boss || null;
  const defeatedBossSprites = Array.isArray(stats.defeatedBossSprites) ? stats.defeatedBossSprites : [];

  let grade = 'B';
  let rarity = 'SR 极光卡';
  let title = '低算力摸鱼学徒';
  let stamp = '实测存档';

  if (endless || (victory && bossesSlain >= 16) || score >= 110000) {
    grade = 'SSS';
    rarity = 'UR · 虹彩闪卡';
    title = '真·满血671B · 踏破英伟达神殿';
    stamp = '奇点踏破';
  } else if (victory || wave >= 15 || score >= 68000) {
    grade = 'S+';
    rarity = 'SSR · 鎏金闪卡';
    title = difficulty === 'nightmare' ? '557万预算 · 掀翻闭源神殿' : '开源大肥鱼 · 单通闭源神殿';
    stamp = difficulty === 'nightmare' ? '噩梦平推' : '开源平推';
  } else if (wave >= 11 || score >= 40000) {
    grade = 'S';
    rarity = 'SSR · 星耀闪卡';
    if (peakDps >= 850) {
      title = '手搓 PTX 汇编 · 焊穿显卡';
      stamp = 'PTX过载';
    } else if (grazeCount >= 30) {
      title = '幻方量子走位 · 华尔街收割机';
      stamp = '擦弹宗师';
    } else {
      title = '557万极限性价比 · 671B炼丹师';
      stamp = '满血认证';
    }
  } else if (wave >= 7 || score >= 20000) {
    grade = 'A';
    rarity = 'SR · 极光蓝卡';
    title = peakDps >= 550 ? '手搓 PTX · 榨干 H800 算力' : 'D老师锐评：有点东西但不多';
    stamp = '算力达标';
  } else if (wave >= 4) {
    grade = 'B';
    rarity = 'R · 摸鱼蓝卡';
    title = '深度思考中…CPU 急需吃颗核桃';
    stamp = '继续炼丹';
  } else {
    grade = 'C';
    rarity = 'N · 整活喜剧卡';
    title = grazeCount < 5 ? '疑似 1.5B 套壳 · 9.11>9.9？' : '服务器繁忙，请稍后再试';
    stamp = '服务繁忙';
  }

  return {
    score,
    wave,
    level,
    formTier,
    formTitle,
    formColor,
    kills,
    peakDps,
    victory,
    bossesSlain,
    grazeCount,
    durationSec,
    difficulty,
    endless,
    skin,
    source,
    boss,
    defeatedBossSprites,
    grade,
    rarity,
    beatPct: calcBeatPercentile(score, wave, victory, { difficulty, grazeCount, endless }),
    title,
    stamp
  };
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadAvatarImage(url) {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 2600);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 0 ? img : null); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

function fitFontText(ctx, text, maxW, startSize, fontFamily, weight = '900') {
  let sz = startSize;
  while (sz > 12) {
    ctx.font = `${weight} ${sz}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxW) return sz;
    sz -= 1;
  }
  return sz;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function getCardPalette(ev) {
  if (ev.grade === 'SSS') {
    return { c1: '#E879F9', c2: '#FDE047', c3: '#38BDF8', bg1: '#120826', bg2: '#07112A' };
  }
  if (ev.grade === 'S+' || ev.grade === 'S') {
    return { c1: '#F59E0B', c2: '#FEF08A', c3: '#38BDF8', bg1: '#191008', bg2: '#07122B' };
  }
  if (ev.grade === 'A') {
    return { c1: '#38BDF8', c2: '#A5F3FC', c3: '#818CF8', bg1: '#07152E', bg2: '#070E22' };
  }
  return { c1: '#FB7185', c2: '#FDE047', c3: '#38BDF8', bg1: '#1B0A16', bg2: '#071024' };
}

function drawChamferedPath(ctx, x, y, w, h, cut) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawPrismaticGlitterBezel(ctx, W, H, pal, seed) {
  const m = 6;
  const bezelW = 20;
  const cutOuter = 42;
  const cutInner = 32;

  // 1. Clip to the 20px-thick octagonal bezel ring (evenodd between outer & inner chamfered rects)
  ctx.save();
  ctx.beginPath();
  // Outer clockwise
  ctx.moveTo(m + cutOuter, m);
  ctx.lineTo(W - m - cutOuter, m);
  ctx.lineTo(W - m, m + cutOuter);
  ctx.lineTo(W - m, H - m - cutOuter);
  ctx.lineTo(W - m - cutOuter, H - m);
  ctx.lineTo(m + cutOuter, H - m);
  ctx.lineTo(m, H - m - cutOuter);
  ctx.lineTo(m, m + cutOuter);
  ctx.closePath();
  // Inner counter-clockwise
  const ix = m + bezelW;
  const iy = m + bezelW;
  const iw = W - (m + bezelW) * 2;
  const ih = H - (m + bezelW) * 2;
  ctx.moveTo(ix + cutInner, iy);
  ctx.lineTo(ix, iy + cutInner);
  ctx.lineTo(ix, iy + ih - cutInner);
  ctx.lineTo(ix + cutInner, iy + ih);
  ctx.lineTo(ix + iw - cutInner, iy + ih);
  ctx.lineTo(ix + iw, iy + ih - cutInner);
  ctx.lineTo(ix + iw, iy + cutInner);
  ctx.lineTo(ix + iw - cutInner, iy);
  ctx.closePath();
  ctx.clip('evenodd');

  // Rich iridescent holographic prism foil gradient
  const foil = ctx.createLinearGradient(0, 0, W, H);
  foil.addColorStop(0.0, '#FFFBEB');
  foil.addColorStop(0.11, '#FDE047');
  foil.addColorStop(0.24, '#38BDF8');
  foil.addColorStop(0.38, '#C084FC');
  foil.addColorStop(0.50, '#F472B6');
  foil.addColorStop(0.64, '#FDE047');
  foil.addColorStop(0.78, '#22D3EE');
  foil.addColorStop(0.90, '#A855F7');
  foil.addColorStop(1.0, '#FEF08A');
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, W, H);

  // Secondary cross-diagonal metallic sheen for 3D foil refraction
  const foil2 = ctx.createLinearGradient(W, 0, 0, H);
  foil2.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  foil2.addColorStop(0.25, 'rgba(56, 189, 248, 0.25)');
  foil2.addColorStop(0.5, 'rgba(255, 255, 255, 0.65)');
  foil2.addColorStop(0.75, 'rgba(232, 121, 249, 0.3)');
  foil2.addColorStop(1, 'rgba(253, 224, 71, 0.45)');
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = foil2;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';

  // Dense holographic micro-glitter sparkles packed inside the bezel!
  let s = (seed ^ 0x85ebca6b) >>> 0;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const glitterColors = ['#FFFFFF', '#FEF08A', '#7DD3FC', '#F0ABFC', '#FDE047', '#E0F2FE'];
  for (let i = 0; i < 520; i++) {
    let gx, gy;
    const edge = i % 4;
    if (edge === 0) { gx = rand() * W; gy = m + rand() * (bezelW + 26); }
    else if (edge === 1) { gx = rand() * W; gy = H - m - rand() * (bezelW + 26); }
    else if (edge === 2) { gx = m + rand() * (bezelW + 26); gy = rand() * H; }
    else { gx = W - m - rand() * (bezelW + 26); gy = rand() * H; }
    const sz = 1.2 + rand() * 3.0;
    ctx.fillStyle = glitterColors[i % glitterColors.length];
    ctx.globalAlpha = 0.45 + rand() * 0.55;
    if (i % 5 === 0) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
      ctx.restore();
    } else {
      ctx.fillRect(gx, gy, sz, sz);
    }
  }

  // Sharp diagonal glossy light streaks cutting across the metallic bevel
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#FFFFFF';
  [
    [-40, 120, 260, -40],
    [W - 220, -20, W + 40, 200],
    [-40, H - 180, 240, H + 40],
    [W - 260, H + 40, W + 40, H - 220]
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + 36, y1);
    ctx.lineTo(x2 + 36, y2);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();

  // 2. Crisp 3D Metallic Bevel Outlines (Outer bright rim + Inner shadow trench + Inner glowing rim)
  ctx.save();
  ctx.shadowColor = pal.c2;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.4;
  drawChamferedPath(ctx, m, m, W - m * 2, H - m * 2, cutOuter);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = 'rgba(4, 8, 22, 0.85)';
  ctx.lineWidth = 3.2;
  drawChamferedPath(ctx, ix - 1, iy - 1, iw + 2, ih + 2, cutInner);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 249, 195, 0.82)';
  ctx.lineWidth = 1.4;
  drawChamferedPath(ctx, ix + 1, iy + 1, iw - 2, ih - 2, cutInner - 1);
  ctx.stroke();

  // 3. Blazing Corner & Edge Star Flares right on the beveled frame!
  const bezelFlares = [
    [m + cutOuter * 0.52, m + cutOuter * 0.52, 22, '#FFFFFF'],
    [W - m - cutOuter * 0.52, m + cutOuter * 0.52, 24, '#FEF08A'],
    [m + cutOuter * 0.52, H - m - cutOuter * 0.52, 20, '#7DD3FC'],
    [W - m - cutOuter * 0.52, H - m - cutOuter * 0.52, 24, '#F0ABFC'],
    [m + bezelW * 0.5, H * 0.42, 16, '#FFFFFF'],
    [W - m - bezelW * 0.5, H * 0.62, 18, '#FEF08A'],
    [W * 0.35, m + bezelW * 0.5, 14, '#FFFFFF'],
    [W * 0.68, H - m - bezelW * 0.5, 16, '#7DD3FC']
  ];
  bezelFlares.forEach(([fx, fy, fsz, fcol]) => drawStarFlare(ctx, fx, fy, fsz, fcol, 0.98));
}

function drawLaurelWreath(ctx, x, y, side, color = '#FDE047') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
  ctx.lineWidth = 1.2;
  // Curved stem
  ctx.beginPath();
  ctx.arc(14, 0, 22, Math.PI * 0.62, Math.PI * 1.38);
  ctx.stroke();
  // 5 crisp golden leaves
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.68 + i * 0.16);
    const lx = 14 + Math.cos(a) * 22;
    const ly = Math.sin(a) * 22;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a + 0.55);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawStarFlare(ctx, x, y, size, color = '#FEF08A', alpha = 0.95) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  // Soft radial halo
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.4);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.28, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Sharp 4-point anime diamond sparkle
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let k = 0; k < 4; k++) {
    const a = (Math.PI / 2) * k;
    ctx.lineTo(Math.cos(a) * size * 1.35, Math.sin(a) * size * 1.35);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * size * 0.18, Math.sin(a + Math.PI / 4) * size * 0.18);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSunburstRays(ctx, cx, cy, r, c1, c2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalCompositeOperation = 'screen';
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    const a = (Math.PI * 2 * i) / rays + 0.18;
    const spread = i % 2 === 0 ? 0.08 : 0.045;
    const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, r);
    grad.addColorStop(0, i % 2 === 0 ? `${c2}66` : `${c1}55`);
    grad.addColorStop(0.55, i % 2 === 0 ? `${c1}24` : 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, a - spread, a + spread);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHoloFoilOverlay(ctx, W, H, pal, seed) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // Diagonal prismatic foil light-sweeps across the card!
  [
    { x1: -80, y1: 260, x2: W + 80, y2: -120, w: 120, a: 0.16 },
    { x1: -60, y1: 540, x2: W + 80, y2: 140, w: 72, a: 0.11 },
    { x1: -40, y1: 980, x2: W + 80, y2: 560, w: 96, a: 0.09 }
  ].forEach((b) => {
    const fg = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
    fg.addColorStop(0, 'rgba(255,255,255,0)');
    fg.addColorStop(0.28, pal.c1);
    fg.addColorStop(0.46, '#FFFFFF');
    fg.addColorStop(0.62, pal.c2);
    fg.addColorStop(0.82, pal.c3);
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = b.a;
    ctx.strokeStyle = fg;
    ctx.lineWidth = b.w;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
  });

  // Glowing bokeh light-orbs & sparkling star-flares
  let s = (seed ^ 0x517cc1b7) >>> 0;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 28; i++) {
    const bx = 30 + rand() * (W - 60);
    const by = 40 + rand() * 540;
    const br = 4 + rand() * 14;
    const col = i % 3 === 0 ? pal.c2 : (i % 3 === 1 ? pal.c1 : '#FFFFFF');
    const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, col);
    bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.22 + rand() * 0.28;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp 4-point anime diamond sparkles around hero, grade, rarity badge & corners!
  const flares = [
    [682, 134, 18, pal.c2],
    [434, 152, 15, '#FFFFFF'],
    [664, 348, 22, pal.c2],
    [418, 392, 14, pal.c1],
    [224, 148, 16, pal.c2],
    [694, 54, 15, '#FFFFFF'],
    [42, 42, 14, pal.c2],
    [W - 42, H - 42, 16, pal.c2],
    [42, H - 42, 12, pal.c1]
  ];
  flares.forEach(([fx, fy, fsz, fcol]) => drawStarFlare(ctx, fx, fy, fsz, fcol, 0.94));
}

function drawCoverImage(ctx, img, x, y, w, h, alignY = 0.5) {
  if (!img || !img.naturalWidth) return;
  const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * sc;
  const dh = img.naturalHeight * sc;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) * alignY, dw, dh);
}

function drawBarcode(ctx, x, y, w, h, seedText) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  ctx.save();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
  let cx = x;
  let bit = 0;
  while (cx < x + w - 2) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const barW = (hash % 3) + 1;
    const gap = ((hash >>> 4) % 2) + 1.5;
    if (bit % 7 !== 0) ctx.fillRect(cx, y, Math.min(barW, x + w - cx), h);
    cx += barW + gap;
    bit++;
  }
  ctx.restore();
}

async function drawPosterCanvas(runEval, slots, userProfile, maxSlots, useRemoteAvatar, rankInfo = null) {
  const W = 750;
  const H = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const skinDef = getSkinDef(runEval.skin);
  const pal = getCardPalette(runEval);
  const valid = (slots || []).filter(Boolean).slice(0, 10);
  const compiled = compileWand(slots);
  const synergies = detectSynergies(slots);
  const archetype = inferBuildArchetype(slots);
  const buildCode = encodeBuildCode(slots);
  const memeTags = pickMemeTags(runEval, valid, synergies);

  // Build Boss Gallery list (up to 4 showcase bosses: defeated bosses + nemesis/finale boss!)
  const gallerySlots = [];
  const seenSp = new Set();
  for (const sp of (runEval.defeatedBossSprites || []).slice(-3)) {
    if (sp && !seenSp.has(sp)) {
      seenSp.add(sp);
      gallerySlots.push({ sprite: sp, status: 'cleared', label: '已讨伐' });
    }
  }
  if (!runEval.victory && runEval.boss?.sprite && !seenSp.has(runEval.boss.sprite)) {
    seenSp.add(runEval.boss.sprite);
    gallerySlots.push({ sprite: runEval.boss.sprite, status: 'nemesis', label: `残血${runEval.boss.pct}%` });
  }
  const showcaseFallbacks = ['boss-nvidia', 'boss-gpt', 'boss-gemini', 'boss-claude', 'boss-doubao'];
  for (const fb of showcaseFallbacks) {
    if (gallerySlots.length >= 4) break;
    if (!seenSp.has(fb)) {
      seenSp.add(fb);
      gallerySlots.push({
        sprite: fb,
        status: runEval.victory ? 'cleared' : 'locked',
        label: runEval.victory ? '已讨伐' : '待挑战'
      });
    }
  }
  const bossSpotlightSprite = runEval.victory
    ? 'boss-nvidia'
    : (runEval.boss?.sprite || 'boss-doubao');

  const [heroImg, chibiImg, cutinImg, bgTitleImg, spotBossImg, remoteAvatarImg, ...restImgs] = await Promise.all([
    loadArtImage(skinDef.standing),
    loadArtImage(skinDef.chibi),
    loadArtImage(skinDef.cutin),
    loadArtImage('bg-title'),
    loadArtImage(bossSpotlightSprite),
    useRemoteAvatar ? loadAvatarImage(userProfile.avatar) : Promise.resolve(null),
    ...gallerySlots.map((g) => loadArtImage(g.sprite)),
    ...valid.map((r) => loadArtImage(`icon-${r.id}`))
  ]);

  const galleryImgs = restImgs.slice(0, gallerySlots.length);
  const runeImgs = restImgs.slice(gallerySlots.length);
  const avatarImg = remoteAvatarImg || chibiImg;
  const padX = 46;

  // =========================================================================
  // 1. BASE DEEP-SPACE BACKGROUND (CLIPPED TO CHAMFERED CARD) + FULL-BLEED TOP ART
  // =========================================================================
  ctx.fillStyle = '#030610';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  drawChamferedPath(ctx, 6, 6, W - 12, H - 12, 42);
  ctx.clip();

  const baseBg = ctx.createLinearGradient(0, 0, 0, H);
  baseBg.addColorStop(0, pal.bg1);
  baseBg.addColorStop(0.55, pal.bg2);
  baseBg.addColorStop(1, '#040712');
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, W, H);

  // Full-bleed vibrant Title Art backdrop in top half (46% opacity so our scene art SHINES!)
  if (bgTitleImg && bgTitleImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 620);
    ctx.clip();
    ctx.globalAlpha = 0.46;
    drawCoverImage(ctx, bgTitleImg, 0, 0, W, 620, 0.35);
    ctx.globalAlpha = 1;

    // Left readability scrim + bottom blend into dark card lower half
    const leftScrim = ctx.createLinearGradient(0, 0, W * 0.7, 0);
    leftScrim.addColorStop(0, 'rgba(5, 10, 24, 0.84)');
    leftScrim.addColorStop(0.55, 'rgba(5, 10, 24, 0.42)');
    leftScrim.addColorStop(1, 'rgba(5, 10, 24, 0.08)');
    ctx.fillStyle = leftScrim;
    ctx.fillRect(0, 0, W, 620);

    const botFade = ctx.createLinearGradient(0, 420, 0, 620);
    botFade.addColorStop(0, 'rgba(7, 17, 42, 0)');
    botFade.addColorStop(1, pal.bg2);
    ctx.fillStyle = botFade;
    ctx.fillRect(0, 420, W, 200);
    ctx.restore();
  }

  // Luminous Sunburst Rays + Sacred Ring + Rim Light behind Hero Standing Art!
  const heroCx = 540;
  const heroCy = 310;
  drawSunburstRays(ctx, heroCx, heroCy, 330, pal.c1, pal.c2);

  const heroGlow = ctx.createRadialGradient(heroCx, heroCy, 20, heroCx, heroCy, 280);
  heroGlow.addColorStop(0, `${pal.c2}77`);
  heroGlow.addColorStop(0.45, `${pal.c1}44`);
  heroGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = heroGlow;
  ctx.fillRect(220, 10, W - 220, 600);

  ctx.save();
  ctx.shadowColor = pal.c2;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = `${pal.c2}AA`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(heroCx, heroCy, 168, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = `${pal.c1}BB`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(heroCx, heroCy, 140, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // HUGE UNOBSTRUCTED HERO STANDING ART (Full 540px tall, starts cleanly at y=44 with zero header covering head!)
  if (heroImg && heroImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(240, 22, W - 254, 570);
    ctx.clip();
    const targetH = 548;
    const scale = targetH / Math.max(1, heroImg.naturalHeight);
    const drawW = heroImg.naturalWidth * scale;
    const drawX = Math.min(W - 22 - drawW, heroCx - drawW * 0.48);
    const drawY = 46;
    ctx.drawImage(heroImg, Math.max(300, drawX), drawY, drawW, targetH);

    // Smooth bottom mist blend above the EX Cut-in ribbon
    const legFade = ctx.createLinearGradient(0, 496, 0, 592);
    legFade.addColorStop(0, 'rgba(7, 17, 42, 0)');
    legFade.addColorStop(1, pal.bg2);
    ctx.fillStyle = legFade;
    ctx.fillRect(240, 496, W - 240, 96);
    ctx.restore();
  }

  // =========================================================================
  // 2. FLOATING COMPACT USER PASS (TOP-LEFT ONLY — NEVER COVERS HERO'S FACE!)
  // =========================================================================
  const passW = 356;
  const passH = 74;
  ctx.fillStyle = 'rgba(6, 13, 30, 0.84)';
  drawRoundedRect(ctx, padX, 34, passW, passH, 37);
  ctx.fill();
  ctx.strokeStyle = `${pal.c2}88`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Circular Avatar
  const avR = 28;
  const avCx = padX + 38;
  const avCy = 34 + passH / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avCx, avCy, avR, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.clip();
  if (avatarImg && avatarImg.naturalWidth > 0) {
    drawCoverImage(ctx, avatarImg, avCx - avR, avCy - avR, avR * 2, avR * 2, 0.5);
  }
  ctx.restore();
  ctx.strokeStyle = pal.c2;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(avCx, avCy, avR + 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // User Nickname + UID (Big & Mobile-Readable!)
  const displayName = String(userProfile.name || '深海大肥鱼').trim();
  const nSz = fitFontText(ctx, displayName, 250, 26, '"PingFang SC", "Microsoft YaHei", sans-serif', '900');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${nSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(displayName, padX + 78, 67);

  const uidLine = `UID ${userProfile.uid || 'DW-671000'} · ${DIFF_LABELS[runEval.difficulty] || '魔导实战'}`;
  const uSz = fitFontText(ctx, uidLine, 260, 14.5, '"Cascadia Code", "PingFang SC", monospace', '800');
  ctx.fillStyle = '#7DD3FC';
  ctx.font = `800 ${uSz}px "Cascadia Code", "PingFang SC", monospace`;
  ctx.fillText(uidLine, padX + 78, 94);

  // Rarity Foil Pill (Top-Right corner, cleanly inside the glittering bezel!)
  ctx.font = '900 15px "PingFang SC", sans-serif';
  const rW = ctx.measureText(runEval.rarity).width + 24;
  const rX = W - padX - 8 - rW;
  const rGrad = ctx.createLinearGradient(rX, 42, rX + rW, 76);
  rGrad.addColorStop(0, pal.c1);
  rGrad.addColorStop(1, pal.c2);
  ctx.fillStyle = rGrad;
  drawRoundedRect(ctx, rX, 42, rW, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#070B16';
  ctx.textAlign = 'center';
  ctx.fillText(runEval.rarity, rX + rW / 2, 65);

  // =========================================================================
  // 3. LEFT HERO TELEMETRY (BIG GRADE + TITLE + FORM + SCORE + MEME TAGS)
  // =========================================================================
  ctx.textAlign = 'left';
  ctx.save();
  ctx.shadowColor = pal.c1;
  ctx.shadowBlur = 24;
  const gGrad = ctx.createLinearGradient(padX, 130, padX, 248);
  gGrad.addColorStop(0, '#FFFFFF');
  gGrad.addColorStop(0.48, pal.c2);
  gGrad.addColorStop(1, pal.c1);
  ctx.fillStyle = gGrad;
  ctx.font = '900 112px "Cascadia Code", "Arial Black", sans-serif';
  ctx.fillText(runEval.grade, padX - 2, 232);
  const gradeW = ctx.measureText(runEval.grade).width;
  ctx.restore();

  // Tilted Stamp beside Grade (zero overlap!)
  const stampCx = Math.min(320, padX + gradeW + 68);
  ctx.save();
  ctx.translate(stampCx, 188);
  ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(6, 13, 30, 0.92)';
  drawRoundedRect(ctx, -56, -21, 112, 42, 8);
  ctx.fill();
  ctx.strokeStyle = pal.c2;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = pal.c2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 19px "PingFang SC", sans-serif';
  ctx.fillText(runEval.stamp, 0, 1);
  ctx.restore();

  // Big Stroke-Backed Viral Title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const tSz = fitFontText(ctx, runEval.title, 355, 29, '"PingFang SC", "Microsoft YaHei", sans-serif', '900');
  ctx.font = `900 ${tSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.strokeStyle = 'rgba(4, 8, 20, 0.96)';
  ctx.lineWidth = 6;
  ctx.strokeText(runEval.title, padX, 286);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(runEval.title, padX, 286);

  // Evolution Form & Skin Pill
  const formText = `✦ LV.${runEval.level} ${runEval.formTitle} · ${skinDef.short}`;
  const fSz = fitFontText(ctx, formText, 355, 17, '"PingFang SC", sans-serif', '900');
  ctx.font = `900 ${fSz}px "PingFang SC", sans-serif`;
  ctx.strokeStyle = 'rgba(4, 8, 20, 0.9)';
  ctx.lineWidth = 4;
  ctx.strokeText(formText, padX, 320);
  ctx.fillStyle = runEval.formColor || pal.c2;
  ctx.fillText(formText, padX, 320);

  // Big Glowing Score flanked by Golden Laurel Wreaths!
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 15px "PingFang SC", sans-serif';
  ctx.fillText('综合算力积分', padX, 358);
  ctx.save();
  ctx.shadowColor = `${pal.c1}AA`;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFFFFF';
  const scoreTxt = runEval.score.toLocaleString();
  const sSz = fitFontText(ctx, scoreTxt, 286, 58, '"Cascadia Code", Consolas, monospace', '900');
  ctx.font = `900 ${sSz}px "Cascadia Code", Consolas, monospace`;
  const scoreW = ctx.measureText(scoreTxt).width;
  drawLaurelWreath(ctx, padX + 8, 402, 1, pal.c2);
  ctx.fillText(scoreTxt, padX + 26, 420);
  drawLaurelWreath(ctx, padX + 26 + scoreW + 18, 402, -1, pal.c2);
  ctx.restore();

  // 2 Crisp Meme Tag Pills
  let tagX = padX;
  const tagY = 444;
  memeTags.forEach((tg, i) => {
    ctx.font = '900 15.5px "PingFang SC", sans-serif';
    const tw = ctx.measureText(tg).width + 22;
    ctx.fillStyle = i === 0 ? `${pal.c1}44` : 'rgba(10, 22, 48, 0.9)';
    drawRoundedRect(ctx, tagX, tagY, tw, 34, 99);
    ctx.fill();
    ctx.strokeStyle = i === 0 ? pal.c2 : 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = i === 0 ? pal.c2 : '#F0F9FF';
    ctx.fillText(tg, tagX + 11, tagY + 23);
    tagX += tw + 10;
  });

  // 4-Metric Big Clean Strip right above Cut-In Ribbon (y: 500..576)
  const statStripY = 500;
  const statStripH = 74;
  ctx.fillStyle = 'rgba(6, 14, 34, 0.86)';
  drawRoundedRect(ctx, padX, statStripY, W - padX * 2, statStripH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  const metrics = [
    { k: '抵达波次', v: runEval.endless ? `∞ W.${runEval.wave}` : `W.${String(runEval.wave).padStart(2, '0')}/16`, col: '#38BDF8' },
    { k: '峰值秒伤', v: runEval.peakDps >= 10000 ? `${(runEval.peakDps / 1000).toFixed(1)}k` : `${runEval.peakDps}`, col: pal.c2 },
    { k: '斩落首领', v: (runEval.endless || runEval.bossesSlain > 16) ? `${runEval.bossesSlain} 名` : `${runEval.bossesSlain}/16`, col: '#A3E635' },
    { k: '极限擦弹', v: `${runEval.grazeCount}`, col: '#E879F9' }
  ];
  const mColW = (W - padX * 2) / 4;
  metrics.forEach((m, i) => {
    const cx = padX + mColW * i + mColW / 2;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + mColW * i, statStripY + 14);
      ctx.lineTo(padX + mColW * i, statStripY + statStripH - 14);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '800 14.5px "PingFang SC", sans-serif';
    ctx.fillText(m.k, cx, statStripY + 26);
    ctx.fillStyle = m.col;
    const mvSz = fitFontText(ctx, m.v, mColW - 14, 28, '"Cascadia Code", Consolas, monospace', '900');
    ctx.font = `900 ${mvSz}px "Cascadia Code", Consolas, monospace`;
    ctx.fillText(m.v, cx, statStripY + 60);
  });

  // =========================================================================
  // 4. EX ULTIMATE CUT-IN WIDESCREEN ART BANNER + PERCENTILE RIBBON (y: 590..692)
  // =========================================================================
  const cutY = 590;
  const cutH = 100;
  const cutW = W - padX * 2;
  ctx.save();
  drawRoundedRect(ctx, padX, cutY, cutW, cutH, 14);
  ctx.clip();
  if (cutinImg && cutinImg.naturalWidth > 0) {
    drawCoverImage(ctx, cutinImg, padX, cutY, cutW, cutH, 0.28);
    // Atmospheric dark gradient from left for crisp big text over our real EX Cut-In artwork!
    const cg = ctx.createLinearGradient(padX, cutY, padX + cutW, cutY);
    cg.addColorStop(0, 'rgba(6, 12, 28, 0.9)');
    cg.addColorStop(0.55, 'rgba(6, 12, 28, 0.62)');
    cg.addColorStop(1, 'rgba(6, 12, 28, 0.25)');
    ctx.fillStyle = cg;
    ctx.fillRect(padX, cutY, cutW, cutH);
  } else {
    ctx.fillStyle = 'rgba(10, 22, 50, 0.94)';
    ctx.fillRect(padX, cutY, cutW, cutH);
  }
  ctx.restore();

  ctx.strokeStyle = pal.c2;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, padX, cutY, cutW, cutH, 14);
  ctx.stroke();

  const hasRealRank = Boolean(rankInfo && rankInfo.isReal && rankInfo.ranked && rankInfo.rank > 0);
  const hasRealPct = hasRealRank && rankInfo.percent != null;

  ctx.textAlign = 'left';
  if (hasRealRank) {
    const rPref = hasRealPct ? '全服真实排名' : 'B站全服真实排名';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 18px "PingFang SC", sans-serif';
    ctx.fillText(rPref, padX + 20, cutY + 46);
    const rpw = ctx.measureText(rPref).width;

    const rankText = `第 ${rankInfo.rank} 名`;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = pal.c2;
    ctx.font = '900 34px "PingFang SC", "Cascadia Code", sans-serif';
    ctx.fillText(rankText, padX + 20 + rpw + 10, cutY + 49);
    const rtw = ctx.measureText(rankText).width;
    ctx.restore();

    if (hasRealPct) {
      const pctBadge = `超越 ${rankInfo.percent}%`;
      const bx = padX + 20 + rpw + 10 + rtw + 14;
      ctx.font = '900 15px "Cascadia Code", "PingFang SC", sans-serif';
      const bw = ctx.measureText(pctBadge).width + 20;
      if (bx + bw < padX + cutW - 14) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        drawRoundedRect(ctx, bx, cutY + 24, bw, 28, 7);
        ctx.fill();
        ctx.strokeStyle = pal.c2;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = pal.c2;
        ctx.textAlign = 'center';
        ctx.fillText(pctBadge, bx + bw / 2, cutY + 43);
        ctx.textAlign = 'left';
      }
    }

    const realFlavor = rankInfo.rank <= 10
      ? 'Bilibili Toy 实时榜单认证 · 前十封神课代表！'
      : (rankInfo.rank <= 100
        ? 'Bilibili Toy 实时榜单认证 · 百强硬核构筑师！'
        : 'Bilibili Toy 实时榜单认证 · 不服评论区晒图对线！');
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '800 16px "PingFang SC", sans-serif';
    ctx.fillText(realFlavor, padX + 20, cutY + 80);
  } else {
    const pctFlavor = runEval.beatPct >= 90
      ? '封神级构筑 · 速来评论区当课代表！'
      : runEval.beatPct >= 65
        ? '硬核实力派 · 不服评论区晒图对线！'
        : runEval.beatPct >= 35
          ? '潜力炼丹师 · 换套推理链直接起飞！'
          : '顶级整活局 · 发评论区让大家乐一乐！';

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '900 18px "PingFang SC", sans-serif';
    const pPref = '本局算力评估超越';
    ctx.fillText(pPref, padX + 20, cutY + 46);
    const pw = ctx.measureText(pPref).width;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = pal.c2;
    ctx.font = '900 38px "Cascadia Code", Consolas, monospace';
    ctx.fillText(`${runEval.beatPct}%`, padX + 20 + pw + 10, cutY + 50);
    ctx.restore();

    ctx.fillStyle = '#E0F2FE';
    ctx.font = '800 16px "PingFang SC", sans-serif';
    ctx.fillText(pctFlavor, padX + 20, cutY + 80);
  }

  // =========================================================================
  // 5. ANIME BOSS TROPHY / NEMESIS GALLERY (REAL BOSS ARTWORK SHOWCASE!) (y: 708..892)
  // =========================================================================
  const bgY = 708;
  const bgH = 186;
  const bgW = W - padX * 2;
  ctx.fillStyle = 'rgba(7, 15, 34, 0.9)';
  drawRoundedRect(ctx, padX, bgY, bgW, bgH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F0F9FF';
  ctx.font = '900 17px "PingFang SC", sans-serif';
  const galHead = runEval.victory
    ? '16/16 首领全制霸 · 终结英伟达算力霸权'
    : `首领交锋图鉴 · ${runEval.boss ? `止步「${runEval.boss.name}」` : `止步第 ${runEval.wave} 关`}`;
  const ghSz = fitFontText(ctx, galHead, bgW - 28, 17, '"PingFang SC", sans-serif', '900');
  ctx.font = `900 ${ghSz}px "PingFang SC", sans-serif`;
  ctx.fillText(galHead, padX + 16, bgY + 30);

  // 4 Large Anime Boss Art Cards side-by-side!
  const cardGap = 14;
  const bCardW = Math.floor((bgW - 32 - cardGap * 3) / 4);
  const bCardH = 132;
  const bCardY = bgY + 42;
  gallerySlots.forEach((slot, idx) => {
    const bx = padX + 16 + idx * (bCardW + cardGap);
    const isNem = slot.status === 'nemesis';
    const isClr = slot.status === 'cleared';
    const bImg = galleryImgs[idx];

    ctx.save();
    drawRoundedRect(ctx, bx, bCardY, bCardW, bCardH, 10);
    ctx.fillStyle = isNem ? 'rgba(48, 12, 24, 0.92)' : 'rgba(12, 24, 52, 0.92)';
    ctx.fill();
    ctx.clip();

    if (bImg && bImg.naturalWidth > 0) {
      if (slot.status === 'locked') ctx.globalAlpha = 0.55;
      const sc = Math.min((bCardW - 8) / bImg.naturalWidth, (bCardH - 28) / bImg.naturalHeight);
      const dw = bImg.naturalWidth * sc;
      const dh = bImg.naturalHeight * sc;
      ctx.drawImage(bImg, bx + (bCardW - dw) / 2, bCardY + 4 + ((bCardH - 28) - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Bottom status bar inside each Boss card
    ctx.fillStyle = isNem ? 'rgba(225, 29, 72, 0.92)' : (isClr ? 'rgba(16, 185, 129, 0.9)' : 'rgba(15, 23, 42, 0.88)');
    ctx.fillRect(bx, bCardY + bCardH - 26, bCardW, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '900 13.5px "PingFang SC", sans-serif';
    ctx.fillText(slot.label, bx + bCardW / 2, bCardY + bCardH - 8);
    ctx.restore();

    ctx.strokeStyle = isNem ? '#FB7185' : (isClr ? '#34D399' : 'rgba(125, 211, 252, 0.28)');
    ctx.lineWidth = isNem || isClr ? 1.8 : 1;
    drawRoundedRect(ctx, bx, bCardY, bCardW, bCardH, 10);
    ctx.stroke();
  });

  // =========================================================================
  // 6. LARGE-ICON WAND PIPELINE SHOWCASE + BUILD CODE (y: 910..1124)
  // =========================================================================
  const wY = 910;
  const wW = W - padX * 2;
  const wH = 212;
  ctx.fillStyle = 'rgba(7, 15, 34, 0.92)';
  drawRoundedRect(ctx, padX, wY, wW, wH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F0F9FF';
  ctx.font = '900 17px "PingFang SC", sans-serif';
  ctx.fillText(`终局推理链 · ${archetype}`, padX + 16, wY + 30, 300);

  ctx.textAlign = 'right';
  const bdTxt = `BD码: ${buildCode}`;
  const bdSz = fitFontText(ctx, bdTxt, 340, 15.5, '"Cascadia Code", monospace', '900');
  ctx.fillStyle = pal.c2;
  ctx.font = `900 ${bdSz}px "Cascadia Code", monospace`;
  ctx.fillText(bdTxt, padX + wW - 16, wY + 30);

  const count = valid.length;
  if (count === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 18px "PingFang SC", sans-serif';
    ctx.fillText('原生鲸跃弹 · 无词条裸装极限挑战', padX + wW / 2, wY + 124);
  }
  const twoRows = count > 5;
  const cols = twoRows ? 5 : Math.max(1, count);
  const sW = twoRows ? 116 : 118;
  const sH = twoRows ? 72 : 124;
  const gapX = 14;
  const rowW = cols * sW + (cols - 1) * gapX;
  const startX = padX + Math.round((wW - rowW) / 2);

  valid.forEach((rune, idx) => {
    const def = RUNE_DEFS[rune.id];
    const r = twoRows ? Math.floor(idx / 5) : 0;
    const c = twoRows ? idx % 5 : idx;
    const rx = startX + c * (sW + gapX);
    const ry = twoRows ? (wY + 46 + r * 80) : (wY + 54);

    if (c < cols - 1 && idx < count - 1) {
      const aCol = def.kind === 'trigger' ? '#E879F9' : '#38BDF8';
      const yMid = ry + sH / 2;
      ctx.strokeStyle = aCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(rx + sW, yMid);
      ctx.lineTo(rx + sW + gapX - 2, yMid);
      ctx.stroke();
      ctx.fillStyle = aCol;
      ctx.beginPath();
      ctx.moveTo(rx + sW + gapX, yMid);
      ctx.lineTo(rx + sW + gapX - 6, yMid - 4.5);
      ctx.lineTo(rx + sW + gapX - 6, yMid + 4.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = def.kind === 'core' ? 'rgba(18, 36, 72, 0.96)' : (def.kind === 'trigger' ? 'rgba(46, 18, 68, 0.96)' : 'rgba(14, 24, 46, 0.95)');
    drawRoundedRect(ctx, rx, ry, sW, sH, 10);
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const img = runeImgs[idx];
    if (twoRows) {
      if (img && img.naturalWidth > 0) ctx.drawImage(img, rx + 7, ry + 11, 50, 50);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 14.5px "PingFang SC", sans-serif';
      ctx.fillText(def.short, rx + 62, ry + 34);
      ctx.fillStyle = rune.level > 1 ? '#FDE047' : '#CBD5E1';
      ctx.font = '800 13px "Cascadia Code", "PingFang SC", sans-serif';
      ctx.fillText(rune.level > 1 ? `★Lv.${rune.level}` : def.tag, rx + 62, ry + 55);
    } else {
      if (img && img.naturalWidth > 0) ctx.drawImage(img, rx + (sW - 68) / 2, ry + 10, 68, 68);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 16.5px "PingFang SC", sans-serif';
      ctx.fillText(def.short, rx + sW / 2, ry + 98);
      if (rune.level > 1) {
        ctx.fillStyle = '#FDE047';
        ctx.font = '900 13.5px sans-serif';
        ctx.fillText('★'.repeat(rune.level), rx + sW / 2, ry + 117);
      }
    }
  });

  // =========================================================================
  // 7. FOOTER + BARCODE + METALLIC OUTER FRAME (y: 1142..1234)
  // =========================================================================
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 17.5px "PingFang SC", sans-serif';
  ctx.fillText('《深度拼装：大肥鱼单挑大模型》', padX, 1172);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 14.5px "PingFang SC", "Cascadia Code", sans-serif';
  ctx.fillText(`用时 ${formatDuration(runEval.durationSec)} · 击杀 ${runEval.kills} · 长按保存发B站评论区晒战绩`, padX, 1200);

  drawBarcode(ctx, W - padX - 166, 1152, 166, 32, `${buildCode}:${runEval.score}:${runEval.wave}:${userProfile.uid}`);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 12.5px "Cascadia Code", monospace';
  ctx.fillText(`UID ${userProfile.uid}`, W - padX, 1202);

  // Dazzling SSR Holographic Foil Sweeps, Bokeh Orbs & 4-Point Star Flares!
  const seed = (runEval.score * 31 + runEval.wave * 97 + runEval.kills * 13) || 20261202;
  drawHoloFoilOverlay(ctx, W, H, pal, seed);
  ctx.restore();

  // Thick Chamfered Iridescent Prism-Glitter SSR Trading Card Bezel!
  drawPrismaticGlitterBezel(ctx, W, H, pal, seed);

  return canvas.toDataURL('image/png');
}

export async function renderBDPosterDataURL(runEval, slots, userOrName = '深海大肥鱼', maxSlots = 6, rankInfo = null) {
  const userProfile = (userOrName && typeof userOrName === 'object')
    ? {
        name: userOrName.name || '深海大肥鱼',
        uid: userOrName.uid || 'DW-671000',
        avatar: userOrName.avatar || ''
      }
    : {
        name: String(userOrName || '深海大肥鱼'),
        uid: 'DW-671000',
        avatar: ''
      };

  try {
    return await drawPosterCanvas(runEval, slots, userProfile, maxSlots, Boolean(userProfile.avatar), rankInfo);
  } catch (_) {
    return await drawPosterCanvas(runEval, slots, userProfile, maxSlots, false, rankInfo);
  }
}
