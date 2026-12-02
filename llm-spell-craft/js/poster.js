/**
 * 《ARENA BENCHMARK · 大模型算力实测战报》750x1260 Editorial Archival Poster Renderer
 * Zero AI-slop aesthetic: warm ivory card stock, procedural paper grain, hairline print grids,
 * full-bleed protagonist (supports both Academy & Pajama skins), real 1..10 slot compiled circuit
 * diagram, distressed rubber stamp seal, Victory/Defeat Boss spotlight, and deterministic barcode.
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
  normal: '实战模式',
  nightmare: '深渊噩梦 ×1.5'
};

export function evaluateBattleRun(stats = {}) {
  const score = Math.round(stats.score || 0);
  const wave = stats.wave || 1;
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

  let grade = 'B';
  let title = '低算力摸鱼学徒';
  let stamp = '实测存档';

  if (endless || wave >= 16 || score >= 95000) {
    grade = 'SSS';
    title = '真·满血 671B · 逼成 CloseAI';
    stamp = '奇点踏破';
  } else if (victory || wave >= 15 || score >= 62000) {
    grade = 'S+';
    title = difficulty === 'nightmare' ? '557万预算 · 掀翻闭源神殿' : '开源大肥鱼 · 单通闭源神殿';
    stamp = difficulty === 'nightmare' ? '噩梦平推' : '开源平推';
  } else if (wave >= 11 || score >= 38000) {
    grade = 'S';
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
    title = peakDps >= 550 ? '手搓 PTX · 榨干 H800 算力' : 'D老师锐评：有点东西但不多';
    stamp = '算力达标';
  } else if (wave >= 4) {
    grade = 'B';
    title = '深度思考中…CPU 急需吃颗核桃';
    stamp = '继续炼丹';
  } else {
    grade = 'C';
    title = grazeCount < 5 ? '疑似 1.5B 套壳 · 9.11>9.9？' : '服务器繁忙，请稍后再试';
    stamp = '服务繁忙';
  }

  return {
    score,
    wave,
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
    grade,
    title,
    stamp
  };
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawPaperTexture(ctx, W, H, seed) {
  // Subtle archival cotton-paper micro grain (deterministic, fast, zero blur)
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 1600; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(22, 27, 46, 0.028)' : 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x, y, rand() > 0.85 ? 2 : 1, 1);
  }
  // Faint drafting corner crop marks
  ctx.strokeStyle = 'rgba(22, 27, 46, 0.35)';
  ctx.lineWidth = 1;
  const m = 14;
  const len = 10;
  [
    [m, m, 1, 1],
    [W - m, m, -1, 1],
    [m, H - m, 1, -1],
    [W - m, H - m, -1, -1]
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * len, cy);
    ctx.stroke();
  });
}

function drawDistressedStamp(ctx, cx, cy, label, color, seed) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);

  const w = 106;
  const h = 44;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 1;
  ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(label, 0, 1);

  // Paper-colored micro speckles to mimic real rubber stamp ink grain
  let s = (seed ^ 0x9e3779b9) >>> 0;
  ctx.fillStyle = '#F3EFE6';
  for (let i = 0; i < 42; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const rx = ((s & 0xff) / 255 - 0.5) * (w + 4);
    const ry = (((s >>> 8) & 0xff) / 255 - 0.5) * (h + 4);
    ctx.fillRect(rx, ry, 1.6, 1.6);
  }
  ctx.restore();
}

function drawBarcode(ctx, x, y, w, h, seedText) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  ctx.save();
  ctx.fillStyle = '#161B2E';
  let cx = x;
  let bit = 0;
  while (cx < x + w - 2) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const barW = (hash % 3) + 1;
    const gap = ((hash >>> 4) % 2) + 1.5;
    if (bit % 7 !== 0) {
      ctx.fillRect(cx, y, Math.min(barW, x + w - cx), h);
    }
    cx += barW + gap;
    bit++;
  }
  ctx.restore();
}

function fitFontText(ctx, text, maxW, startSize, fontFamily, weight = '900') {
  let sz = startSize;
  while (sz > 14) {
    ctx.font = `${weight} ${sz}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxW) return sz;
    sz -= 1;
  }
  return sz;
}

export async function renderBDPosterDataURL(runEval, slots, playerName = '深海大肥鱼', maxSlots = 6) {
  const W = 750;
  const H = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const skinDef = getSkinDef(runEval.skin);
  const standingKey = skinDef.standing;
  const spotlightBossKey = runEval.victory
    ? 'boss-gpt'
    : (runEval.boss?.sprite || 'boss-doubao');

  const valid = (slots || []).filter(Boolean).slice(0, 10);
  const compiled = compileWand(slots);
  const synergies = detectSynergies(slots);
  const archetype = inferBuildArchetype(slots);
  const buildCode = encodeBuildCode(slots);

  const [heroImg, bgTitleImg, bossImg, ...runeImgs] = await Promise.all([
    loadArtImage(standingKey),
    loadArtImage('bg-title'),
    loadArtImage(spotlightBossKey),
    ...valid.map((r) => loadArtImage(`icon-${r.id}`))
  ]);

  const seed = (runEval.score * 31 + runEval.wave * 97 + runEval.kills * 13) || 20261201;
  const ink = '#151B2E';
  const inkMuted = '#5A657D';
  const accent = runEval.victory
    ? (runEval.difficulty === 'nightmare' ? '#B45309' : '#1D4ED8')
    : '#BE123C';
  const accentSoft = runEval.victory
    ? (runEval.difficulty === 'nightmare' ? '#FEF3C7' : '#DBEAFE')
    : '#FFE4E6';

  // 1. Archival Ivory Card Stock Background
  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, '#F5F2EA');
  paper.addColorStop(0.55, '#F2EEE4');
  paper.addColorStop(1, '#ECE7DA');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  drawPaperTexture(ctx, W, H, seed);

  // Crisp double print border (zero rounded neon slop)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(21, 27, 46, 0.25)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  // 2. Top Archival Masthead (y: 42..106)
  const today = new Date().toISOString().slice(0, 10);
  const serial = `${today.replace(/-/g, '').slice(2)}-W${String(runEval.wave).padStart(2, '0')}`;
  const diffLabel = DIFF_LABELS[runEval.difficulty] || '实战模式';

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = inkMuted;
  ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
  ctx.fillText('ARENA BENCHMARK // MODEL COMBAT RECORD', 48, 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = ink;
  ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
  ctx.fillText(`NO.${serial}  ·  ${diffLabel}${runEval.endless ? ' · 无尽' : ''}`, W - 48, 56);

  ctx.fillStyle = ink;
  ctx.fillRect(48, 66, W - 96, 2);
  ctx.fillStyle = 'rgba(21, 27, 46, 0.22)';
  ctx.fillRect(48, 71, W - 96, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '900 14px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('深度拼装：大肥鱼单挑大模型', 48, 94);

  ctx.textAlign = 'right';
  ctx.fillStyle = inkMuted;
  ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`形态 / ${skinDef.name}`, W - 48, 94);

  // 3. Hero Stage (y: 108..606)
  const heroDividerY = 606;

  // Right-side editorial depth panel (subtle washed ocean backdrop + fine astrolabe geometry)
  ctx.save();
  ctx.beginPath();
  ctx.rect(404, 114, 298, heroDividerY - 122);
  ctx.clip();
  ctx.fillStyle = '#E6E2D5';
  ctx.fillRect(404, 114, 298, heroDividerY - 122);
  if (bgTitleImg && bgTitleImg.naturalWidth > 0) {
    ctx.globalAlpha = 0.14;
    const sc = Math.max(298 / bgTitleImg.naturalWidth, (heroDividerY - 122) / bgTitleImg.naturalHeight);
    const bw = bgTitleImg.naturalWidth * sc;
    const bh = bgTitleImg.naturalHeight * sc;
    ctx.drawImage(bgTitleImg, 404 + (298 - bw) / 2, 114 + (heroDividerY - 122 - bh) / 2, bw, bh);
    ctx.globalAlpha = 1;
  }
  // Fine drafting astrolabe arcs behind protagonist
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(556, 336, 152, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(556, 336, 116, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.strokeStyle = 'rgba(21, 27, 46, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(404, 114, 298, heroDividerY - 122);

  // Full-bleed Protagonist Standing Art (overlapping right editorial column cleanly!)
  if (heroImg && heroImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(340, 74, 386, heroDividerY - 74);
    ctx.clip();
    const targetH = 528;
    const scale = targetH / Math.max(1, heroImg.naturalHeight);
    const drawW = heroImg.naturalWidth * scale;
    const drawX = Math.min(W - 26 - drawW, 558 - drawW * 0.5);
    const drawY = heroDividerY - targetH + 14;
    ctx.drawImage(heroImg, Math.max(352, drawX), drawY, drawW, targetH);
    ctx.restore();
  }

  // Left Editorial Column (x: 48..388)
  // Outcome status solid plate
  const statusText = runEval.victory
    ? (runEval.endless ? 'ENDLESS · 算力远征记录' : 'VICTORY · 闭源神殿踏破')
    : `DEFEAT · 止步第 ${String(runEval.wave).padStart(2, '0')} 关`;
  ctx.fillStyle = accent;
  ctx.fillRect(48, 120, 214, 26);
  ctx.fillStyle = '#FAF8F3';
  ctx.textAlign = 'left';
  ctx.font = '900 12px "PingFang SC", "Cascadia Code", sans-serif';
  ctx.fillText(statusText, 58, 138);

  // Oversized Grade Letter + Distressed Rubber Stamp Seal
  ctx.fillStyle = ink;
  ctx.font = '900 104px "Cascadia Code", "Arial Black", sans-serif';
  ctx.fillText(runEval.grade, 44, 248);

  const gradeW = ctx.measureText(runEval.grade).width;
  drawDistressedStamp(ctx, Math.min(324, 60 + gradeW + 52), 206, runEval.stamp, accent, seed);

  // Operator Name
  ctx.fillStyle = inkMuted;
  ctx.font = '700 11px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText('OPERATOR / 构筑师署名', 48, 284);

  const displayName = String(playerName || '深海大肥鱼').trim();
  const nameSize = fitFontText(ctx, displayName, 332, 30, '"PingFang SC", "Microsoft YaHei", sans-serif', '900');
  ctx.fillStyle = ink;
  ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(displayName, 48, 322);

  // Dynamic Build Archetype Bar
  ctx.fillStyle = accent;
  ctx.fillRect(48, 340, 4, 46);
  ctx.fillStyle = accentSoft;
  ctx.fillRect(52, 340, 330, 46);

  const archSize = fitFontText(ctx, archetype, 314, 17, '"PingFang SC", "Microsoft YaHei", sans-serif', '900');
  ctx.fillStyle = ink;
  ctx.font = `900 ${archSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillText(archetype, 62, 362);

  ctx.fillStyle = inkMuted;
  ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`评定称号：${runEval.title}`, 62, 380);

  // Total Score Block
  ctx.fillStyle = inkMuted;
  ctx.font = '700 11px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText('BENCHMARK SCORE / 综合算力积分', 48, 418);

  ctx.fillStyle = ink;
  ctx.font = '900 50px "Cascadia Code", Consolas, monospace';
  ctx.fillText(runEval.score.toLocaleString(), 46, 470);

  // 4-Column Tabular Ledger (hairlines only, zero rounded cards)
  const ledX = 48;
  const ledY = 494;
  const ledW = 336;
  const ledH = 86;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ledX, ledY);
  ctx.lineTo(ledX + ledW, ledY);
  ctx.moveTo(ledX, ledY + ledH);
  ctx.lineTo(ledX + ledW, ledY + ledH);
  ctx.stroke();

  const statsRow = [
    { k: '抵达波次', v: runEval.endless ? `∞${runEval.wave}` : `W.${String(runEval.wave).padStart(2, '0')}` },
    { k: '峰值秒伤', v: runEval.peakDps >= 10000 ? `${(runEval.peakDps / 1000).toFixed(1)}k` : String(runEval.peakDps) },
    { k: '斩落首领', v: `${runEval.bossesSlain}/15` },
    { k: '擦弹次数', v: String(runEval.grazeCount) }
  ];
  const colW = ledW / 4;
  statsRow.forEach((st, i) => {
    const cx = ledX + colW * i + colW / 2;
    if (i > 0) {
      ctx.strokeStyle = 'rgba(21, 27, 46, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ledX + colW * i, ledY + 12);
      ctx.lineTo(ledX + colW * i, ledY + ledH - 12);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = inkMuted;
    ctx.font = '700 11px "PingFang SC", sans-serif';
    ctx.fillText(st.k, cx, ledY + 28);
    ctx.fillStyle = i === 1 ? accent : ink;
    ctx.font = '900 22px "Cascadia Code", Consolas, monospace';
    ctx.fillText(st.v, cx, ledY + 64);
  });

  // 4. Middle Feature: WAND CIRCUIT SCHEMATIC (y: 606..988)
  ctx.fillStyle = ink;
  ctx.fillRect(48, heroDividerY, W - 96, 2.2);

  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '900 14px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText(`02 / WAND PIPELINE · 终局推理链 (${valid.length}/${Math.max(maxSlots, valid.length)} 槽)`, 48, 636);

  // Right side: active synergy chips (solid editorial tags, max 2)
  let tagCursorX = W - 48;
  const shownSyns = synergies.slice(0, 2);
  if (shownSyns.length > 0) {
    for (let i = shownSyns.length - 1; i >= 0; i--) {
      const syn = shownSyns[i];
      const txt = `共鸣 · ${syn.short}`;
      ctx.font = '900 11.5px "PingFang SC", sans-serif';
      const tw = ctx.measureText(txt).width + 18;
      tagCursorX -= tw;
      ctx.fillStyle = ink;
      ctx.fillRect(tagCursorX, 619, tw, 23);
      ctx.fillStyle = syn.color;
      ctx.fillRect(tagCursorX, 619, 4, 23);
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'left';
      ctx.fillText(txt, tagCursorX + 10, 635);
      tagCursorX -= 8;
    }
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = inkMuted;
    ctx.font = '700 12px "Cascadia Code", "PingFang SC", sans-serif';
    ctx.fillText(`理论输出 ${compiled.estDps.toLocaleString()} DPS`, W - 48, 636);
  }

  // Schematic drafting container (subtle warm recessed panel with fine hairline frame)
  const schX = 48;
  const schY = 652;
  const schW = W - 96;
  const schH = 304;
  ctx.fillStyle = '#EAE5D8';
  ctx.fillRect(schX, schY, schW, schH);

  // Subtle blueprint dot grid inside schematic
  ctx.fillStyle = 'rgba(21, 27, 46, 0.11)';
  for (let gx = schX + 16; gx < schX + schW - 8; gx += 22) {
    for (let gy = schY + 16; gy < schY + schH - 8; gy += 22) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }
  ctx.strokeStyle = 'rgba(21, 27, 46, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(schX, schY, schW, schH);

  // Compute slot positions cleanly for 1..5 (1 row) or 6..10 (2 rows of 5 with continuous return trace)
  const count = valid.length;
  const twoRows = count > 5;
  const cols = twoRows ? 5 : Math.max(1, count);
  const slotW = twoRows ? 104 : 112;
  const slotH = twoRows ? 102 : 124;
  const gapX = twoRows ? 24 : 20;
  const rowW = cols * slotW + (cols - 1) * gapX;
  const startX = schX + Math.round((schW - rowW) / 2);
  const row1Y = twoRows ? schY + 34 : schY + Math.round((schH - slotH) / 2) + 4;
  const row2Y = schY + 174;

  const slotRects = valid.map((_, idx) => {
    const r = twoRows ? Math.floor(idx / 5) : 0;
    const c = twoRows ? idx % 5 : idx;
    return {
      x: startX + c * (slotW + gapX),
      y: r === 0 ? row1Y : row2Y,
      w: slotW,
      h: slotH,
      r,
      c
    };
  });

  // Draw circuit connectors BEFORE sockets so lines tuck cleanly behind!
  for (let i = 0; i < valid.length - 1; i++) {
    const a = slotRects[i];
    const b = slotRects[i + 1];
    const defA = RUNE_DEFS[valid[i].id];
    const isTrig = defA?.kind === 'trigger';
    const traceColor = isTrig ? (defA.triggerMode === 'crit' ? '#D97706' : '#A21CAF') : '#1E3A8A';

    ctx.save();
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = isTrig ? 2.6 : 1.8;

    if (a.r === b.r) {
      const yMid = a.y + a.h / 2;
      ctx.beginPath();
      ctx.moveTo(a.x + a.w, yMid);
      ctx.lineTo(b.x, yMid);
      ctx.stroke();

      // Crisp directional arrowhead triangle
      const ax = b.x - 2;
      ctx.fillStyle = traceColor;
      ctx.beginPath();
      ctx.moveTo(ax, yMid);
      ctx.lineTo(ax - 7, yMid - 4.5);
      ctx.lineTo(ax - 7, yMid + 4.5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Stepped continuous return circuit from Row 1 Slot 5 -> Row 2 Slot 6!
      const y1 = a.y + a.h / 2;
      const yMid = Math.round((a.y + a.h + b.y) / 2);
      const y2 = b.y + b.h / 2;
      const rightEdge = a.x + a.w + 13;
      const leftEdge = b.x - 13;
      ctx.beginPath();
      ctx.moveTo(a.x + a.w, y1);
      ctx.lineTo(rightEdge, y1);
      ctx.lineTo(rightEdge, yMid);
      ctx.lineTo(leftEdge, yMid);
      ctx.lineTo(leftEdge, y2);
      ctx.lineTo(b.x, y2);
      ctx.stroke();

      ctx.fillStyle = traceColor;
      ctx.beginPath();
      ctx.moveTo(b.x - 1, y2);
      ctx.lineTo(b.x - 8, y2 - 4.5);
      ctx.lineTo(b.x - 8, y2 + 4.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw compiled group parameter callouts above each core slot!
  const nodeBySlot = new Map();
  const collectNodes = (seg) => {
    if (!seg) return;
    nodeBySlot.set(seg.coreSlot.slotIdx, seg.node);
    (seg.payloads || []).forEach(collectNodes);
  };
  (compiled.groups || []).forEach(collectNodes);

  // Map original slots index -> valid index
  const validToOrigIdx = [];
  (slots || []).forEach((r, origIdx) => {
    if (r && RUNE_DEFS[r.id] && validToOrigIdx.length < 10) validToOrigIdx.push(origIdx);
  });

  // Draw each precision rune socket
  valid.forEach((rune, idx) => {
    const def = RUNE_DEFS[rune.id];
    const rc = slotRects[idx];
    const isCore = def.kind === 'core';
    const isTrig = def.kind === 'trigger';

    // Dark-slate precision socket plate
    ctx.fillStyle = isCore ? '#121B33' : (isTrig ? '#261433' : '#182032');
    ctx.fillRect(rc.x, rc.y, rc.w, rc.h);

    // Top accent rule per kind
    ctx.fillStyle = def.color;
    ctx.fillRect(rc.x, rc.y, rc.w, 3.5);

    ctx.strokeStyle = isCore || isTrig ? def.color : 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = isCore || isTrig ? 1.5 : 1;
    ctx.strokeRect(rc.x, rc.y, rc.w, rc.h);

    // Slot index + Star diamonds
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.font = '700 9.5px "Cascadia Code", monospace';
    ctx.fillText(String(idx + 1).padStart(2, '0'), rc.x + 6, rc.y + 15);

    if (rune.level > 1) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FBBF24';
      ctx.font = '900 10px sans-serif';
      ctx.fillText('◆'.repeat(rune.level), rc.x + rc.w - 6, rc.y + 15);
    }

    // Crisp rune artwork
    const iconSz = twoRows ? 50 : 60;
    const ix = rc.x + Math.round((rc.w - iconSz) / 2);
    const iy = rc.y + (twoRows ? 21 : 24);
    const img = runeImgs[idx];
    if (img && img.naturalWidth > 0) {
      ctx.drawImage(img, ix, iy, iconSz, iconSz);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ix, iy, iconSz, iconSz);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(ix, iy, iconSz, iconSz);
      ctx.textAlign = 'center';
      ctx.fillStyle = def.color;
      ctx.font = '900 14px monospace';
      ctx.fillText(def.code, ix + iconSz / 2, iy + iconSz / 2 + 5);
    }

    // Rune Short Name
    ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `900 ${twoRows ? 12.5 : 14}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(def.short, rc.x + rc.w / 2, rc.y + rc.h - (twoRows ? 10 : 14));

    // Compiled output micro-annotation directly above Core Spells
    const origSlotIdx = validToOrigIdx[idx];
    const cNode = nodeBySlot.get(origSlotIdx);
    if (cNode) {
      const note = cNode.triggerMode === 'crit'
        ? `暴触 ${cNode.damage}伤`
        : cNode.triggerMode === 'hit'
          ? `触发 ${cNode.damage}伤`
          : `×${cNode.shots} · ${cNode.damage}伤`;
      ctx.fillStyle = cNode.triggerMode ? '#A21CAF' : '#1D4ED8';
      ctx.font = '800 10px "Cascadia Code", "PingFang SC", sans-serif';
      ctx.fillText(note, rc.x + rc.w / 2, rc.y - 8);
    }
  });

  if (valid.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = inkMuted;
    ctx.font = '700 16px "PingFang SC", sans-serif';
    ctx.fillText('原生鲸跃弹构筑（未装载额外词条）', W / 2, schY + schH / 2 + 6);
  }

  // Build Code Strip underneath schematic (y: 974)
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '700 11.5px "Cascadia Code", Consolas, monospace';
  ctx.fillText(`BUILD CODE // ${buildCode}`, 48, 976);

  ctx.textAlign = 'right';
  ctx.fillStyle = inkMuted;
  ctx.font = '700 11.5px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText(`主施法链 ${compiled.casts.length} 组 · 理论 ${compiled.estDps.toLocaleString()} DPS`, W - 48, 976);

  // 5. Bottom Story Spotlight + Archival Footer (y: 992..1212)
  ctx.fillStyle = ink;
  ctx.fillRect(48, 992, W - 96, 1.5);

  const boxX = 48;
  const boxY = 1008;
  const boxW = W - 96;
  const boxH = 112;
  ctx.fillStyle = '#EAE5D8';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = 'rgba(21, 27, 46, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Boss Portrait Window inside spotlight
  const portX = boxX + 14;
  const portY = boxY + 14;
  const portSz = 84;
  ctx.fillStyle = '#111827';
  ctx.fillRect(portX, portY, portSz, portSz);
  if (bossImg && bossImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(portX, portY, portSz, portSz);
    ctx.clip();
    const sc = Math.min((portSz - 6) / bossImg.naturalWidth, (portSz - 6) / bossImg.naturalHeight);
    const dw = bossImg.naturalWidth * sc;
    const dh = bossImg.naturalHeight * sc;
    ctx.drawImage(bossImg, portX + (portSz - dw) / 2, portY + (portSz - dh) / 2, dw, dh);
    ctx.restore();
  }
  ctx.strokeStyle = runEval.victory ? '#1D4ED8' : '#BE123C';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(portX, portY, portSz, portSz);

  const tx = portX + portSz + 18;
  ctx.textAlign = 'left';

  if (runEval.victory) {
    // Diagonal "CLEAR" ribbon across defeated final empress thumb
    ctx.save();
    ctx.translate(portX + portSz / 2, portY + portSz / 2);
    ctx.rotate(-0.32);
    ctx.fillStyle = 'rgba(29, 78, 216, 0.88)';
    ctx.fillRect(-38, -10, 76, 20);
    ctx.fillStyle = '#FFF';
    ctx.textAlign = 'center';
    ctx.font = '900 11px "Cascadia Code", monospace';
    ctx.fillText('DEFEATED', 0, 4);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = '900 11.5px "Cascadia Code", "PingFang SC", sans-serif';
    ctx.fillText('FINAL BENCHMARK // 15/15 终焉神殿讨伐完成', tx, boxY + 32);

    ctx.fillStyle = ink;
    ctx.font = '900 19px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('已单通全部 15 位大模型首领', tx, boxY + 62);

    const quote = runEval.difficulty === 'nightmare'
      ? '“深渊噩梦都拦不住这套拼装，算力成本直接归零。”'
      : skinDef.quote;
    ctx.fillStyle = inkMuted;
    ctx.font = '700 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(quote, tx, boxY + 90);
  } else {
    const nemesisName = runEval.boss?.name || `第 ${runEval.wave} 关 魔物浪潮`;
    const nemesisPct = runEval.boss ? runEval.boss.pct : null;

    ctx.fillStyle = '#BE123C';
    ctx.font = '900 11.5px "Cascadia Code", "PingFang SC", sans-serif';
    ctx.fillText('TERMINATED // 本局拦截记录', tx, boxY + 29);

    ctx.fillStyle = ink;
    const nSz = fitFontText(ctx, nemesisName, 360, 18, '"PingFang SC", "Microsoft YaHei", sans-serif', '900');
    ctx.font = `900 ${nSz}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(nemesisName, tx, boxY + 56);

    if (nemesisPct != null) {
      // Residual Boss HP bar — maximum Bilibili comment meme value!
      const barW = 240;
      const barH = 10;
      const barY = boxY + 68;
      ctx.fillStyle = 'rgba(21, 27, 46, 0.14)';
      ctx.fillRect(tx, barY, barW, barH);
      ctx.fillStyle = '#BE123C';
      ctx.fillRect(tx, barY, Math.max(4, Math.round(barW * (nemesisPct / 100))), barH);

      ctx.fillStyle = '#BE123C';
      ctx.font = '900 12px "Cascadia Code", monospace';
      ctx.fillText(`残血 ${nemesisPct}%`, tx + barW + 10, barY + 9);
    }

    const cause = runEval.source ? `致命原因：${runEval.source}` : '防线耐久耗尽，推理进程中断';
    ctx.fillStyle = inkMuted;
    ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(cause.slice(0, 34), tx, boxY + 98);
  }

  // Right small engraved verification chop inside spotlight
  ctx.save();
  ctx.translate(boxX + boxW - 50, boxY + boxH / 2);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-26, -32, 52, 64);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '900 14px "PingFang SC", sans-serif';
  ctx.fillText('大肥鱼', 0, -8);
  ctx.fillRect(-16, 2, 32, 1);
  ctx.font = '700 11px "Cascadia Code", sans-serif';
  ctx.fillText('R1 验', 0, 20);
  ctx.restore();

  // Print Colophon Footer + Deterministic Barcode (y: 1142..1206)
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = '900 13px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText('DEEPWHALE SPELL CRAFT · BILIBILI TOY', 48, 1164);

  ctx.fillStyle = inkMuted;
  ctx.font = '700 11.5px "Cascadia Code", "PingFang SC", sans-serif';
  ctx.fillText(`DATE ${today}  ·  TIME ${formatDuration(runEval.durationSec)}  ·  KILLS ${runEval.kills}`, 48, 1188);

  drawBarcode(ctx, W - 216, 1146, 168, 34, `${buildCode}:${runEval.score}:${runEval.wave}`);
  ctx.textAlign = 'right';
  ctx.fillStyle = inkMuted;
  ctx.font = '700 9.5px "Cascadia Code", monospace';
  ctx.fillText(`${serial} / ${buildCode.slice(0, 18)}`, W - 48, 1194);

  return canvas.toDataURL('image/png');
}
