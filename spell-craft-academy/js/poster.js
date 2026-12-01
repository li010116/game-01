/**
 * 《魔导法杖 BD 战报卡》750x1200 Shareable Poster Renderer
 * Draws Rin full-body art, final Wand Spell-Chain diagram, peak DPS, kills, grade & title!
 */
import { loadArtImage } from './art.js';
import { RUNE_DEFS } from './spells.js';

export function evaluateBattleRun(stats) {
  const score = Math.round(stats.score || 0);
  const wave = stats.wave || 1;
  const kills = stats.kills || 0;
  const peakDps = Math.round(stats.peakDps || 0);
  const victory = Boolean(stats.victory);
  const bossesSlain = stats.bossesSlain || 0;

  let grade = 'B';
  let title = '放学后见习魔导师';
  if (wave >= 16 || score >= 90000) {
    grade = 'SSS';
    title = '星穹禁咒构筑真神';
  } else if (victory || wave >= 15 || score >= 55000) {
    grade = 'S+';
    title = '终焉魔女讨伐者';
  } else if (wave >= 10 || score >= 32000) {
    grade = 'S';
    title = '满屏弹幕核爆术士';
  } else if (wave >= 6 || score >= 15000) {
    grade = 'A';
    title = '星辉学园优等魔导';
  } else if (wave >= 3) {
    grade = 'B';
    title = '法杖拼装潜力股';
  } else {
    grade = 'C';
    title = '差点被史莱姆淹没';
  }

  return { score, wave, kills, peakDps, victory, bossesSlain, grade, title };
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function renderBDPosterDataURL(runEval, slots, playerName = '星辉魔导师') {
  const W = 750;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const rinImg = await loadArtImage('rin-standing');

  // Deep arcane starry background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1B184E');
  bg.addColorStop(0.55, '#111235');
  bg.addColorStop(1, '#2B113B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Decorative stars
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  for (let i = 0; i < 48; i++) {
    const sx = (i * 173 + 41) % W;
    const sy = (i * 97 + 29) % H;
    const sr = (i % 3) + 1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing double border
  rrect(ctx, 20, 20, W - 40, H - 40, 30);
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
  ctx.lineWidth = 4;
  ctx.stroke();

  rrect(ctx, 32, 32, W - 64, H - 64, 22);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header ribbon
  const hGrad = ctx.createLinearGradient(44, 48, W - 44, 146);
  hGrad.addColorStop(0, '#EC4899');
  hGrad.addColorStop(0.55, '#8B5CF6');
  hGrad.addColorStop(1, '#38BDF8');
  rrect(ctx, 44, 48, W - 88, 102, 20);
  ctx.fillStyle = hGrad;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('✦ SPELL CRAFT ACADEMY · OFFICIAL BUILD REPORT ✦', W / 2, 79);
  ctx.fillStyle = '#FFF';
  ctx.font = '900 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('魔导法杖 BD 战报卡', W / 2, 126);

  // Hero card with Rin standing art
  rrect(ctx, 44, 170, W - 88, 410, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (rinImg) {
    ctx.save();
    rrect(ctx, 44, 170, W - 88, 410, 24);
    ctx.clip();
    const targetH = 398;
    const scale = targetH / Math.max(1, rinImg.naturalHeight || rinImg.height || 480);
    const drawW = (rinImg.naturalWidth || rinImg.width || 320) * scale;
    ctx.drawImage(rinImg, W - 52 - drawW, 180, drawW, targetH);
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('魔导构筑师署名', 70, 214);

  ctx.fillStyle = '#FFF';
  ctx.font = '900 34px "PingFang SC", sans-serif';
  ctx.fillText(playerName || '星辉魔导师', 70, 256);

  // Title chip
  rrect(ctx, 70, 274, 330, 42, 21);
  ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
  ctx.fill();
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 20px "PingFang SC", sans-serif';
  ctx.fillText(`✦ ${runEval.title}`, 88, 302);

  // Grade box + Total Score
  rrect(ctx, 70, 334, 122, 110, 20);
  ctx.fillStyle = '#EC4899';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFF';
  ctx.font = '900 48px monospace';
  ctx.fillText(runEval.grade, 131, 398);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('综合战绩', 131, 428);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('魔导总积分', 210, 364);
  ctx.fillStyle = '#FDE047';
  ctx.font = '900 44px monospace';
  ctx.fillText(runEval.score.toLocaleString(), 208, 414);

  // 4 Key stats row
  const statItems = [
    { k: '抵达波次', v: `W.${runEval.wave}`, c: '#38BDF8' },
    { k: '总计讨伐', v: `${runEval.kills}`, c: '#F472B6' },
    { k: '峰值 DPS', v: `${runEval.peakDps}`, c: '#FDE047' },
    { k: '击败魔女', v: `${runEval.bossesSlain}`, c: '#34D399' }
  ];
  statItems.forEach((st, i) => {
    const sx = 68 + i * 94;
    const sy = 468;
    rrect(ctx, sx, sy, 86, 84, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(st.k, sx + 43, sy + 28);
    ctx.fillStyle = st.c;
    ctx.font = '900 22px monospace';
    ctx.fillText(st.v, sx + 43, sy + 64);
  });

  // Final Wand Build Diagram Panel
  rrect(ctx, 44, 602, W - 88, 362, 24);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#67E8F9';
  ctx.font = '900 22px "PingFang SC", sans-serif';
  ctx.fillText('🪄 终局法杖拼装链（按施法顺序）', 70, 646);

  const valid = (slots || []).filter(Boolean);
  const cols = 4;
  const runeImgs = await Promise.all(
    valid.slice(0, 8).map((rune) => loadArtImage(`icon-${rune.id}`))
  );
  valid.slice(0, 8).forEach((rune, idx) => {
    const def = RUNE_DEFS[rune.id];
    if (!def) return;
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const bx = 70 + c * 158;
    const by = 674 + r * 134;

    rrect(ctx, bx, by, 138, 116, 18);
    ctx.fillStyle = def.kind === 'core'
      ? 'rgba(236, 72, 153, 0.25)'
      : def.kind === 'trigger'
        ? 'rgba(217, 70, 239, 0.28)'
        : 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const iconImg = runeImgs[idx];
    if (iconImg && iconImg.naturalWidth > 0) {
      ctx.save();
      rrect(ctx, bx + 36, by + 10, 66, 66, 12);
      ctx.clip();
      ctx.drawImage(iconImg, bx + 36, by + 10, 66, 66);
      ctx.restore();
      rrect(ctx, bx + 36, by + 10, 66, 66, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.textAlign = 'center';
      ctx.font = '34px sans-serif';
      ctx.fillText(def.icon, bx + 69, by + 54);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF';
    ctx.font = '900 16px "PingFang SC", sans-serif';
    ctx.fillText(def.short, bx + 69, by + 98);

    if (rune.level > 1) {
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 13px monospace';
      ctx.fillText(`★Lv.${rune.level}`, bx + 109, by + 24);
    }

    // Connector arrow
    if (idx < valid.length - 1 && c < cols - 1) {
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 20px sans-serif';
      ctx.fillText('➔', bx + 148, by + 62);
    }
  });

  if (valid.length === 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('基础樱花魔弹流', W / 2, 780);
  }

  // Footer banner
  rrect(ctx, 44, 988, W - 88, 156, 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FBCFE8';
  ctx.font = '900 22px "PingFang SC", sans-serif';
  ctx.fillText('“放学后的魔导防线，由我的法杖来守护！”', 70, 1046);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px monospace';
  const today = new Date().toISOString().slice(0, 10);
  ctx.fillText(`Bilibili Toy · 魔导拼装：放学后的弹幕无双`, 70, 1088);
  ctx.fillText(`战报日期 ${today} · 欢迎在评论区晒出你的最强法术链`, 70, 1118);

  // Seal
  ctx.save();
  ctx.translate(636, 1066);
  ctx.rotate(-0.16);
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#FDE047';
  ctx.textAlign = 'center';
  ctx.font = '900 18px "PingFang SC", sans-serif';
  ctx.fillText('白银 凛', 0, -4);
  ctx.font = '900 14px "PingFang SC", sans-serif';
  ctx.fillText('星辉认证', 0, 18);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
