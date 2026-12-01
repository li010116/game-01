/**
 * 《星野樱亲签 · 特级纯爱战神执勤评估书》Evaluation Engine & 750x1320 Shareable Poster Renderer
 */
import { loadImageAsset } from './art.js';

export function formatMs(ms) {
  const safe = Math.max(0, Math.round(ms || 0));
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const cs = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function sumFails(levelFails, ids) {
  return ids.reduce((acc, id) => acc + (levelFails[id] || 0), 0);
}

export function evaluateRun(state, levelMetaList) {
  const rawMs = Math.max(1000, state.rawMs || 0);
  const skipCount = state.skipCount || 0;
  const totalFails = state.totalFails || 0;
  const effectiveMs = rawMs; // extraPenaltyMs already folded into rawMs
  const finalPain = clamp(Number((state.painScore || 0).toFixed(1)), 0, 99);
  const pureLovePurity = Number((100 - finalPain).toFixed(1));
  const flags = state.flags || {};
  const levelFails = state.levelFails || {};

  let worstLevelId = null;
  let worstLevelFails = 0;
  let failedLevelsCount = 0;
  for (const [idStr, count] of Object.entries(levelFails)) {
    if (count > 0) failedLevelsCount += 1;
    if (count > worstLevelFails) {
      worstLevelFails = count;
      worstLevelId = Number(idStr);
    }
  }
  const oneShotCount = Math.max(0, levelMetaList.length - failedLevelsCount - skipCount);
  const worstMeta = levelMetaList.find((l) => l.id === worstLevelId);
  const worstLevelText = worstLevelFails > 0 && worstMeta
    ? `EP.${String(worstMeta.id).padStart(2, '0')}《${worstMeta.title}》— 险些胃痛 ${worstLevelFails} 次`
    : '16 关全程零胃痛！编剧连夜提桶跑路';

  // 5-Axis Pure Love Radar (34..99)
  const speedFails = sumFails(levelFails, [1, 2, 7, 15]);
  const eqFails = sumFails(levelFails, [3, 6, 9, 12]);
  const calmFails = sumFails(levelFails, [5, 10, 11, 16]);
  const microFails = sumFails(levelFails, [4, 8, 13, 14]);
  const timeBonus = clamp(Math.round((160000 - effectiveMs) / 4200), -16, 12);

  const radar = [
    { key: '手速', val: clamp(95 - speedFails * 8 - skipCount * 5 + Math.round(timeBonus * 0.6), 36, 99) },
    { key: '情商', val: clamp(96 - eqFails * 8 + (flags.windSliderHero ? 4 : 0) - skipCount * 6, 36, 99) },
    { key: '定力', val: clamp(95 - calmFails * 8 - (flags.pressedPainButton ? 10 : 0) + (flags.resistedNtrButton ? 4 : 0) - skipCount * 5, 34, 99) },
    { key: '微操', val: clamp(94 - microFails * 7 + ((flags.heartScore || 0) >= 90 ? 5 : 0) - skipCount * 5, 35, 99) },
    { key: '厨力', val: clamp(Math.round(pureLovePurity * 0.88 + oneShotCount * 0.9 - skipCount * 6), 34, 99) }
  ];

  const achievements = [
    { id: 'speedrun', icon: '⚡', name: '百秒纯爱闪电', unlocked: skipCount === 0 && effectiveMs <= 100000 },
    { id: 'noSkip',   icon: '💎', name: '零跳真爱战神', unlocked: skipCount === 0 },
    { id: 'heart',    icon: '💓', name: '1.314共振手',  unlocked: Boolean(flags.godHeartbeat) || (flags.heartbeatDiff != null && Math.abs(flags.heartbeatDiff) <= 0.06) },
    { id: 'omikuji',  icon: '💌', name: '神笔丘比特',   unlocked: Boolean(flags.perfectStealth) || (flags.heartScore || 0) >= 92 },
    { id: 'ironPure', icon: '🛡️', name: '绝不胃痛铁壁', unlocked: Boolean(flags.resistedNtrButton) && !flags.pressedPainButton },
    { id: 'firework', icon: '🎆', name: '烟花消音大师', unlocked: Boolean(flags.perfectFireworks) }
  ];
  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;

  const speedPts = clamp(Math.round(420 - Math.max(0, effectiveMs - 48000) / 480), 70, 420);
  const purityPts = Math.round(pureLovePurity * 3.1);
  const oneShotPts = oneShotCount * 10;
  const achPts = unlockedAchCount * 18;
  const penaltyPts = skipCount * 70 + Math.min(120, totalFails * 7);
  const powerScore = clamp(speedPts + purityPts + oneShotPts + achPts - penaltyPts, 140, 999);

  const norm = (powerScore - 585) / 140;
  const sig = 1 / (1 + Math.exp(-norm));
  const beatPercent = Number(clamp(14 + sig * 85.8, 14.2, 99.8).toFixed(1));

  let grade = 'A';
  let gradeLabel = '特级纯爱拆弹员';
  if (skipCount >= 5 || finalPain >= 85) {
    grade = 'BE';
    gradeLabel = '险些胃痛的编剧卧底';
  } else if (skipCount === 0 && powerScore >= 865) {
    grade = 'S+';
    gradeLabel = '至高无上纯爱真神';
  } else if (skipCount === 0 && powerScore >= 730) {
    grade = 'S';
    gradeLabel = '青梅竹马永恒守护神';
  } else if (skipCount <= 1 && powerScore >= 580) {
    grade = 'A';
    gradeLabel = '樱丘特级纯爱战神';
  } else if (skipCount <= 2) {
    grade = 'B';
    gradeLabel = '险象环生救场骑士';
  } else {
    grade = 'C';
    gradeLabel = '边吃胃药边守纯爱';
  }

  let title = '樱丘学园特级纯爱战神';
  if (flags.perfectFireworks && skipCount === 0 && effectiveMs <= 95000) {
    title = '烟花大会首席消音真神';
  } else if (flags.godHeartbeat) {
    title = '1.314秒心跳共振大师';
  } else if (flags.windSliderHero && flags.resistedNtrButton) {
    title = '手撕剧本的六边形纯爱神';
  } else if (flags.perfectFireworks) {
    title = '烟花大会首席消音器';
  } else if (flags.perfectStealth) {
    title = '零抓包神笔大吉丘比特';
  } else if (flags.pressedPainButton) {
    title = '嘴上纯爱手却很诚实';
  } else if (totalFails === 0 && skipCount === 0) {
    title = '零胃痛纯爱天花板';
  } else if (worstLevelId === 5 && worstLevelFails >= 2) {
    title = '黄毛转校生驱逐舰';
  } else if (worstLevelId === 2 && worstLevelFails >= 2) {
    title = '黑长直发梢死守卫士';
  } else if (skipCount >= 4) {
    title = '胃药论瓶喝的纯爱见习生';
  }

  const hbFlex = flags.heartbeatSec != null
    ? `${flags.heartbeatSec.toFixed(3)}s (${flags.heartbeatDiff >= 0 ? '+' : ''}${flags.heartbeatDiff.toFixed(3)}s)`
    : '已完成牵手';
  const heartFlex = flags.heartScore != null
    ? `${flags.heartScore.toFixed(1)}%${flags.perfectStealth ? ' · 零抓包!' : ''}`
    : '已手改大吉';

  const benchmarks = [
    { icon: '⏱', label: '有效速通', val: formatMs(effectiveMs), color: '#E11D62' },
    { icon: '🎯', label: '一命救场', val: `${oneShotCount} / ${levelMetaList.length} 集`, color: '#2563EB' },
    { icon: '💓', label: '1.314心跳', val: hbFlex, color: '#DB2777' },
    { icon: '💌', label: '手改大吉', val: heartFlex, color: '#D97706' },
    { icon: '💗', label: '纯爱防线', val: `${pureLovePurity}%`, color: '#059669' }
  ];

  return {
    effectiveMs,
    skipCount,
    totalFails,
    finalPain,
    pureLovePurity,
    oneShotCount,
    worstLevelText,
    radar,
    achievements,
    unlockedAchCount,
    powerScore,
    beatPercent,
    grade,
    gradeLabel,
    title,
    benchmarks
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawRadar(ctx, cx, cy, radius, items) {
  const n = items.length;
  const step = (Math.PI * 2) / n;
  const start = -Math.PI / 2;

  // Grid rings
  [0.33, 0.66, 1].forEach((ratio) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = start + i * step;
      const x = cx + Math.cos(a) * radius * ratio;
      const y = cy + Math.sin(a) * radius * ratio;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 92, 141, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Spokes
  for (let i = 0; i < n; i++) {
    const a = start + i * step;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.strokeStyle = 'rgba(255, 92, 141, 0.2)';
    ctx.stroke();
  }

  // Data polygon
  ctx.beginPath();
  items.forEach((it, i) => {
    const a = start + i * step;
    const r = radius * (it.val / 100);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 77, 136, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#E11D62';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Points & labels
  items.forEach((it, i) => {
    const a = start + i * step;
    const r = radius * (it.val / 100);
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
    ctx.strokeStyle = '#E11D62';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const lx = cx + Math.cos(a) * (radius + 32);
    const ly = cy + Math.sin(a) * (radius + 26);
    ctx.fillStyle = '#282A57';
    ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.key, lx, ly - 8);
    ctx.fillStyle = '#E11D62';
    ctx.font = '900 15px monospace';
    ctx.fillText(String(it.val), lx, ly + 12);
  });
}

export async function renderCertificateDataURL(ev, playerName = '樱丘纯爱战神') {
  const W = 750;
  const H = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const [standingImg, chibiImg] = await Promise.all([
    loadImageAsset('standing'),
    loadImageAsset('chibi-cheer')
  ]);

  // 1. Dreamy Sakura Parchment Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFF6F9');
  bg.addColorStop(0.5, '#FFFFFF');
  bg.addColorStop(1, '#FFE8F1');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative sakura petals
  ctx.fillStyle = 'rgba(255, 139, 179, 0.16)';
  [[88, 120, 26], [670, 96, 22], [650, 540, 28], [72, 860, 24], [690, 1180, 30]].forEach(([x, y, r]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Double gold-pink border frame
  drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 32);
  ctx.strokeStyle = '#FF8BB3';
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 24);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Top Header Banner
  const headGrad = ctx.createLinearGradient(44, 48, W - 44, 150);
  headGrad.addColorStop(0, '#FF4D88');
  headGrad.addColorStop(1, '#FB7185');
  drawRoundedRect(ctx, 44, 48, W - 88, 110, 22);
  ctx.fillStyle = headGrad;
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('✿ SAKURA-GAOKA PURE LOVE BUREAU · OFFICIAL REPORT ✿', W / 2, 80);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('纯爱战神 · 执勤评估书', W / 2, 130);

  // 3. Hero Section (Left Stats + Right Standing Heroine)
  drawRoundedRect(ctx, 44, 178, W - 88, 332, 24);
  ctx.fillStyle = '#FFF9FB';
  ctx.fill();
  ctx.strokeStyle = '#FFD0E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Standing artwork clipped nicely on right
  if (standingImg) {
    ctx.save();
    drawRoundedRect(ctx, 44, 178, W - 88, 332, 24);
    ctx.clip();
    const targetH = 318;
    const scale = targetH / Math.max(1, standingImg.naturalHeight || standingImg.height || 480);
    const drawW = (standingImg.naturalWidth || standingImg.width || 320) * scale;
    ctx.drawImage(standingImg, W - 56 - drawW, 190, drawW, targetH);
    ctx.restore();
  }

  // Player Name & Title on Left
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9D4B6C';
  ctx.font = 'bold 17px "PingFang SC", sans-serif';
  ctx.fillText('执勤拆弹员署名', 70, 218);

  ctx.fillStyle = '#1F2248';
  ctx.font = '900 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(playerName || '樱丘纯爱战神', 70, 260);

  // Title pill
  drawRoundedRect(ctx, 70, 276, 355, 42, 21);
  ctx.fillStyle = '#FFE3ED';
  ctx.fill();
  ctx.fillStyle = '#BE185D';
  ctx.font = '900 20px "PingFang SC", sans-serif';
  ctx.fillText(`💘 ${ev.title}`, 86, 304);

  // Grade & Power Score block
  drawRoundedRect(ctx, 70, 334, 114, 114, 22);
  ctx.fillStyle = ev.grade === 'BE' ? '#1F2937' : '#FF4D88';
  ctx.fill();
  ctx.fillStyle = '#FFF';
  ctx.textAlign = 'center';
  ctx.font = '900 54px monospace';
  ctx.fillText(ev.grade, 127, 403);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('综合评级', 127, 434);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7D5870';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('综合纯爱战力', 202, 362);
  ctx.fillStyle = '#1F2248';
  ctx.font = '900 46px monospace';
  ctx.fillText(`${ev.powerScore}`, 200, 412);
  ctx.fillStyle = '#9D637D';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('/ 999', 298, 412);

  // Beat percentile pill
  drawRoundedRect(ctx, 200, 424, 232, 32, 16);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.fillStyle = '#B45309';
  ctx.font = '900 16px "PingFang SC", sans-serif';
  ctx.fillText(`🔥 超越全站 ${ev.beatPercent}% 拆弹员`, 214, 446);

  ctx.fillStyle = '#6B5578';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`评语：${ev.gradeLabel}`, 70, 488);

  // 4. Middle Panel: 5-Axis Radar + Hard-Skill Flex Benchmarks
  drawRoundedRect(ctx, 44, 530, 324, 330, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FFD6E5';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#282A57';
  ctx.font = '900 20px "PingFang SC", sans-serif';
  ctx.fillText('五维纯爱能力雷达', 206, 564);
  drawRadar(ctx, 206, 712, 82, ev.radar);

  drawRoundedRect(ctx, 384, 530, 322, 330, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FFD6E5';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#282A57';
  ctx.font = '900 20px "PingFang SC", sans-serif';
  ctx.fillText('硬核救场实测数据', 406, 564);

  ev.benchmarks.forEach((b, idx) => {
    const by = 584 + idx * 53;
    drawRoundedRect(ctx, 404, by, 282, 44, 12);
    ctx.fillStyle = '#FFF7FA';
    ctx.fill();
    ctx.fillStyle = '#4B3B5C';
    ctx.font = 'bold 16px "PingFang SC", sans-serif';
    ctx.fillText(`${b.icon} ${b.label}`, 416, by + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = b.color;
    ctx.font = '900 16px monospace';
    ctx.fillText(b.val, 674, by + 28);
    ctx.textAlign = 'left';
  });

  // 5. Collectible Achievement Badges (6 slots)
  drawRoundedRect(ctx, 44, 880, W - 88, 198, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#FFD6E5';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#282A57';
  ctx.font = '900 20px "PingFang SC", sans-serif';
  ctx.fillText(`稀有纯爱成就徽章（已点亮 ${ev.unlockedAchCount} / ${ev.achievements.length}）`, 68, 916);

  ev.achievements.forEach((ach, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const ax = 68 + col * 208;
    const ay = 934 + row * 66;
    drawRoundedRect(ctx, ax, ay, 196, 54, 14);
    if (ach.unlocked) {
      ctx.fillStyle = '#FFF0F5';
      ctx.fill();
      ctx.strokeStyle = '#FF5C8D';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#9D174D';
    } else {
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#94A3B8';
    }
    ctx.font = '900 17px "PingFang SC", sans-serif';
    ctx.fillText(`${ach.unlocked ? ach.icon : '🔒'} ${ach.name}`, ax + 14, ay + 33);
  });

  // 6. Highlight Incident & Footer Stamp
  drawRoundedRect(ctx, 44, 1094, W - 88, 56, 16);
  ctx.fillStyle = '#FEF2F2';
  ctx.fill();
  ctx.strokeStyle = '#FECACA';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#B91C1C';
  ctx.font = 'bold 17px "PingFang SC", sans-serif';
  ctx.fillText(`📌 执勤亮点：${ev.worstLevelText}`, 64, 1129);

  // Bottom signature row
  if (chibiImg) {
    ctx.drawImage(chibiImg, 54, 1164, 108, 108);
  }
  ctx.fillStyle = '#282A57';
  ctx.font = '900 22px "PingFang SC", sans-serif';
  ctx.fillText('“谢谢你守住了我们的纯爱 HE ♥”', 176, 1200);
  ctx.fillStyle = '#9D637D';
  ctx.font = 'bold 14.5px monospace';
  const dateStr = new Date().toISOString().slice(0, 10);
  ctx.fillText('Bilibili Toy · 纯爱战神：紧急拆雷', 176, 1234);
  ctx.fillText(`签发日期 ${dateStr} · 樱丘纯爱认证`, 176, 1258);

  // Official Sakura Seal
  ctx.save();
  ctx.translate(646, 1218);
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#E11D48';
  ctx.textAlign = 'center';
  ctx.font = '900 17px "PingFang SC", sans-serif';
  ctx.fillText('星野樱', 0, -4);
  ctx.font = '900 14px "PingFang SC", sans-serif';
  ctx.fillText('亲签认可', 0, 17);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
