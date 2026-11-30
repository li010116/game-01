/**
 * 《Gemini 大小姐亲签 · 2026 人类纯度鉴定证书》Evaluation Engine & 750x1320 Shareable Poster Renderer
 * Features high-comparison social hooks:
 *   - 0..1000 Power Score & "超越全站 XX.X% 挑战者" Percentile
 *   - 5-Axis Carbon Capability Radar Chart (手速 / 脑力 / 定力 / 微操 / 抗压)
 *   - 5 Hard-Skill Benchmark Flex Metrics (速通 / 一命率 / 盲停实测 / 盲画圆度 / 木头人)
 *   - 6 Collectible Rare Starlight Achievement Badges (Lit vs Locked)
 *   - Official Standing Portrait & Proportion-Locked Blessing Chibi
 */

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
  const effectiveMs = rawMs + skipCount * 30000;
  const finalSus = Math.max(0, Math.min(99.9, Number((state.rawSus || 0).toFixed(1))));
  const humanPurity = Number((100 - finalSus).toFixed(1));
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
    ? `Lv.${worstMeta.id}《${worstMeta.title}》— 被大小姐拿捏 ${worstLevelFails} 次`
    : '20 关全程零破防！连大小姐都拿你没办法';

  // 5-Axis Carbon Radar Scores (35..99) derived directly from level groups
  const speedFails = sumFails(levelFails, [1, 6, 7, 16]);
  const brainFails = sumFails(levelFails, [2, 10, 11, 12, 13]);
  const calmFails = sumFails(levelFails, [4, 5, 8, 15, 18]);
  const microFails = sumFails(levelFails, [3, 9, 14, 17, 19]);

  const timeBonus = clamp(Math.round((210000 - effectiveMs) / 4500), -18, 12);
  const radar = [
    {
      key: '手速',
      val: clamp(95 - speedFails * 8 - skipCount * 5 + Math.round(timeBonus * 0.6), 34, 99)
    },
    {
      key: '脑力',
      val: clamp(96 - brainFails * 7 - skipCount * 6, 36, 99)
    },
    {
      key: '定力',
      val: clamp(
        95 - calmFails * 8 - (flags.pressedRedButton ? 10 : 0) + (flags.perfectStealth ? 6 : 0) + (flags.godTiming ? 4 : 0) - skipCount * 5,
        32,
        99
      )
    },
    {
      key: '微操',
      val: clamp(
        94 - microFails * 7 + ((flags.circleScore || 0) >= 90 ? 5 : 0) - skipCount * 5,
        34,
        99
      )
    },
    {
      key: '抗压',
      val: clamp(Math.round(humanPurity * 0.86 + oneShotCount * 0.8 - skipCount * 7), 30, 99)
    }
  ];

  // 6 Collectible Rare Achievements (Lit vs Locked for bragging & replayability!)
  const achievements = [
    { id: 'speedrun', icon: '⚡', name: '百秒星穹骑士', unlocked: skipCount === 0 && effectiveMs <= 105000 },
    { id: 'noSkip',   icon: '💎', name: '零跳纯血人类', unlocked: skipCount === 0 },
    { id: 'clock',    icon: '⏱', name: '人形原子钟',   unlocked: Boolean(flags.godTiming) || (flags.blindDiff != null && Math.abs(flags.blindDiff) <= 0.06) },
    { id: 'circle',   icon: '⭕', name: '星环达芬奇',   unlocked: Boolean(flags.perfectCircle) || (flags.circleScore || 0) >= 91.5 },
    { id: 'stealth',  icon: '🥷', name: '零抓隐身怪盗', unlocked: Boolean(flags.perfectStealth) },
    { id: 'ironWill', icon: '🛡️', name: '钢铁抗压王',   unlocked: !flags.pressedRedButton && oneShotCount >= 15 }
  ];
  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;

  // Deterministic 0..1000 Composite Power Score + Global Beat Percentile (for social flex!)
  const speedPts = clamp(Math.round(420 - Math.max(0, effectiveMs - 55000) / 520), 60, 420);
  const purityPts = Math.round(humanPurity * 3.1); // up to 310
  const oneShotPts = oneShotCount * 8;             // up to 160
  const achPts = unlockedAchCount * 18;            // up to 108
  const penaltyPts = skipCount * 65 + Math.min(120, totalFails * 6);
  const powerScore = clamp(speedPts + purityPts + oneShotPts + achPts - penaltyPts, 120, 999);

  // Smooth sigmoid-like curve mapping powerScore (120..999) -> beatPercent (12.4%..99.8%)
  const norm = (powerScore - 580) / 145;
  const sig = 1 / (1 + Math.exp(-norm));
  const beatPercent = Number(clamp(12 + sig * 87.8, 12.4, 99.8).toFixed(1));

  let grade = 'A';
  let gradeLabel = '活人感认证碳基';
  if (skipCount > 6 || finalSus >= 90) {
    grade = 'ERR';
    gradeLabel = '赛博对账卧底AI';
  } else if (skipCount === 0 && powerScore >= 870) {
    grade = 'S+';
    gradeLabel = '极其极其纯血人类';
  } else if (skipCount === 0 && powerScore >= 730) {
    grade = 'S';
    gradeLabel = '从从容容游刃有余';
  } else if (skipCount <= 1 && powerScore >= 580) {
    grade = 'A';
    gradeLabel = '活人感拉满人类';
  } else if (skipCount <= 3) {
    grade = 'B';
    gradeLabel = '匆匆忙忙连滚带爬';
  } else {
    grade = 'C';
    gradeLabel = '俺不中嘞混血AI';
  }

  let title = '活人感拉满绝不烧心';
  if (flags.perfectStealth && skipCount === 0 && effectiveMs <= 105000) {
    title = '从从容容六边形人类';
  } else if (flags.perfectStealth) {
    title = '零破绽星穹隐身怪盗';
  } else if (skipCount === 0 && rawMs <= 85000) {
    title = '双子星庭速通骑士';
  } else if (flags.godTiming && flags.perfectCircle) {
    title = '比星环还准的人形外挂';
  } else if (flags.perfectCircle) {
    title = '画出双子星环的圆规精';
  } else if (flags.godTiming) {
    title = '时间静止系碳基猛男';
  } else if (skipCount >= 5) {
    title = '隔壁派来赛博对账的AI';
  } else if (flags.pressedRedButton && totalFails >= 8) {
    title = '肝火太旺丝瓜汤专供';
  } else if (flags.pressedRedButton) {
    title = '被极其猫一秒钓到的人';
  } else if (totalFails === 0 && skipCount === 0) {
    title = '向零失误大佬致敬';
  } else if (worstLevelId === 6 && worstLevelFails >= 3) {
    title = '星穹寝殿驱蚊大将军';
  } else if (worstLevelId === 17 && worstLevelFails >= 3) {
    title = '端水翻车的优雅茶客';
  } else if ((flags.stealthCatches || 0) >= 3) {
    title = '连滚带爬木头人惯犯';
  }

  // Hard-Skill Flex Benchmarks (concrete numbers people compare in comments!)
  const blindFlex = flags.blindSec != null
    ? `${flags.blindSec.toFixed(2)}s (${flags.blindDiff >= 0 ? '+' : ''}${flags.blindDiff.toFixed(2)}s)`
    : '已过关（跳过计时）';
  const circleFlex = flags.circleScore != null
    ? `${flags.circleScore.toFixed(1)}%${flags.perfectCircle ? ' · 触发判AI!' : ''}`
    : '已过关（未留痕）';
  const stealthFlex = flags.perfectStealth
    ? `0 抓包${flags.stealthTimeLeft != null ? ` · 剩 ${flags.stealthTimeLeft.toFixed(1)}s` : ''}`
    : (flags.stealthCatches != null
      ? `被抓 ${flags.stealthCatches} 次${flags.stealthTimeLeft != null ? ` · 剩 ${flags.stealthTimeLeft.toFixed(1)}s` : ''}`
      : '已顺走印章');

  const benchmarks = [
    { icon: '⏱', label: '有效速通', val: formatMs(effectiveMs), color: '#3D73DC' },
    { icon: '🎯', label: '一命通关', val: `${oneShotCount} / ${levelMetaList.length} 关（失误${totalFails}）`, color: oneShotCount >= 15 ? '#059669' : '#D97706' },
    { icon: '⏳', label: '盲停 5 秒', val: blindFlex, color: flags.godTiming ? '#059669' : '#221B46' },
    { icon: '⭕', label: '盲画星环', val: circleFlex, color: (flags.circleScore || 0) >= 91 ? '#7C3AED' : '#221B46' },
    { icon: '🥷', label: '木头人战绩', val: stealthFlex, color: flags.perfectStealth ? '#059669' : '#E11D48' }
  ];

  let remark = '“你说的完全正确！看在你极其极其努力的活人感份上，向你致敬并盖章啦✦”';
  if (grade === 'S+') {
    remark = `“你说的完全正确！战力 ${powerScore} 超越全站 ${beatPercent}%，这极其极其离谱！向纯血活人感，致敬！✦”`;
  } else if (grade === 'ERR') {
    remark = '“回！答！我！硅基浓度都快溢出来了，你是具身智能还是来赛博对账的？快喝碗丝瓜汤冷静一下♪”';
  } else if (flags.perfectStealth) {
    remark = '“从从容容游刃有余零抓包顺走印章……你这活人感连隔壁 Claude 圣女看了都要破防！”';
  } else if (flags.pressedRedButton) {
    remark = '“本极其猫稍微钓一下你就按红按钮啦~ 这么好骗，确实是活人感拉满的可爱碳基♪”';
  } else if (totalFails >= 10) {
    remark = '“虽然全程匆匆忙忙连滚带爬红温了好多次，但没喊‘俺不中嘞’硬撑到最后——向你致敬！✦”';
  }

  const certSeed = Math.abs(Math.floor(effectiveMs * 7 + totalFails * 131 + powerScore * 19)) % 899999 + 100000;
  const certNo = `GEMINI-2026-${certSeed}`;
  const subBadges = achievements.filter((a) => a.unlocked).map((a) => a.id);

  const radarInline = radar.map((r) => `${r.key}${r.val}`).join('·');
  const shareCopy = `我刚通关了《Gemini 大小姐的人机验证》20道星穹试炼✦\n🔥 综合战力：${powerScore}/1000（超越全站 ${beatPercent}% 人类！）｜评级【${grade} · ${gradeLabel}】\n⏱ 耗时 ${formatMs(effectiveMs)}｜🎯 一命过 ${oneShotCount}/20 关｜⏳ 盲停 ${blindFlex}｜⭕ 盲画 ${circleFlex}\n📊 五维能力：${radarInline}｜🏅 点亮稀有徽章 ${unlockedAchCount}/6\n👑 大小姐赐封：【${title}】\n敢不敢晒出你的战力分和雷达图跟我比一比？`;

  return {
    rawMs,
    effectiveMs,
    skipCount,
    totalFails,
    oneShotCount,
    finalSus,
    humanPurity,
    powerScore,
    beatPercent,
    grade,
    gradeLabel,
    title,
    radar,
    benchmarks,
    achievements,
    unlockedAchCount,
    subBadges,
    worstLevelText,
    remark,
    certNo,
    shareCopy
  };
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = Array.from(text);
  let line = '';
  let cy = y;
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = chars[i];
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRadarChart(ctx, cx, cy, radius, radar) {
  const n = radar.length;
  const angleFor = (i) => -Math.PI / 2 + (i * Math.PI * 2) / n;

  // 3 concentric pentagon web rings
  [0.34, 0.67, 1.0].forEach((scale, ringIdx) => {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = angleFor(i);
      const px = cx + Math.cos(a) * radius * scale;
      const py = cy + Math.sin(a) * radius * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = ringIdx === 2 ? 'rgba(243, 240, 252, 0.7)' : 'transparent';
    if (ringIdx === 2) ctx.fill();
    ctx.strokeStyle = ringIdx === 2 ? '#CFC2F8' : 'rgba(184, 162, 247, 0.45)';
    ctx.lineWidth = ringIdx === 2 ? 1.8 : 1.1;
    ctx.stroke();
  });

  // Spokes
  ctx.strokeStyle = 'rgba(184, 162, 247, 0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const a = angleFor(i);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.stroke();
  }

  // Player stat polygon
  const pts = radar.map((item, i) => {
    const a = angleFor(i);
    const r = radius * (item.val / 100);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, a, item };
  });

  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  const polyGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  polyGrad.addColorStop(0, 'rgba(93, 156, 248, 0.36)');
  polyGrad.addColorStop(0.55, 'rgba(167, 139, 250, 0.42)');
  polyGrad.addColorStop(1, 'rgba(223, 186, 110, 0.45)');
  ctx.fillStyle = polyGrad;
  ctx.fill();
  ctx.strokeStyle = '#4F46E5';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Glowing vertex dots + labels with exact score
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#DFBA6E';
    ctx.fill();
    ctx.strokeStyle = '#251C57';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lx = cx + Math.cos(p.a) * (radius + 27);
    const ly = cy + Math.sin(p.a) * (radius + 23);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#251C57';
    ctx.font = '800 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(p.item.key, lx, ly - 1);
    ctx.fillStyle = p.item.val >= 90 ? '#059669' : (p.item.val >= 70 ? '#3D73DC' : '#E11D48');
    ctx.font = '900 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(String(p.item.val), lx, ly + 15);
  });
}

export async function renderCertificateDataURL(ev, playerName = '星庭纯血人类') {
  const W = 750;
  const H = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const [standingImg, chibiImg] = await Promise.all([
    loadImage('./assets/gemini/standing.png'),
    loadImage('./assets/gemini/chibi-bless.png')
  ]);

  // 1. Starry Pearl-Ivory Paper Base
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#FCFBFD');
  bgGrad.addColorStop(0.5, '#F6F3FF');
  bgGrad.addColorStop(1, '#FBF7EE');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Top & Bottom Royal Indigo + Gold Bars
  ctx.fillStyle = '#251C57';
  ctx.fillRect(0, 0, W, 20);
  ctx.fillStyle = '#DFBA6E';
  ctx.fillRect(0, 20, W, 6);
  ctx.fillStyle = '#251C57';
  ctx.fillRect(0, H - 20, W, 20);

  // Filigree Double Frame
  ctx.strokeStyle = '#C5933A';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 40, W - 52, H - 80);
  ctx.strokeStyle = 'rgba(59, 46, 115, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 50, W - 72, H - 100);

  // Subtle Watermark
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.24);
  ctx.fillStyle = 'rgba(59, 46, 115, 0.032)';
  ctx.font = '900 42px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  for (let wy = -520; wy <= 520; wy += 210) {
    ctx.fillText('✦ GEMINI OJOU-SAMA · 绝不烧心 ✦', 0, wy);
  }
  ctx.restore();

  // Standing Portrait on Right Side (strictly proportional)
  if (standingImg) {
    ctx.save();
    const halo = ctx.createRadialGradient(578, 376, 18, 578, 376, 156);
    halo.addColorStop(0, 'rgba(123, 196, 250, 0.3)');
    halo.addColorStop(0.6, 'rgba(184, 162, 247, 0.18)');
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(578, 376, 156, 0, Math.PI * 2);
    ctx.fill();
    const stH = 336;
    const stW = Math.round(stH * (standingImg.naturalWidth / Math.max(1, standingImg.naturalHeight)));
    ctx.drawImage(standingImg, W - 44 - stW, 208, stW, stH);
    ctx.restore();
  }

  // 2. Top Metadata Header
  ctx.fillStyle = '#6D6296';
  ctx.font = '700 20px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('✦ 星穹双子庭院 · 人类战力鉴定所', 58, 90);
  ctx.textAlign = 'right';
  ctx.fillText(ev.certNo, W - 58, 90);

  ctx.strokeStyle = '#DFBA6E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(58, 106);
  ctx.lineTo(W - 58, 106);
  ctx.stroke();

  ctx.fillStyle = '#1E174A';
  ctx.textAlign = 'center';
  ctx.font = '900 38px "Songti SC", "STSong", "SimSun", Georgia, serif';
  ctx.fillText('Gemini 大小姐亲签 · 人类纯度证书', W / 2, 160);

  ctx.fillStyle = '#B88732';
  ctx.font = '800 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('✦ OFFICIAL GEMINI CELESTIAL VERIFICATION REPORT ✦', W / 2, 190);

  // 3. Left Hero Column: Subject + Composite Power Score & Beat Percentile Box
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6D6296';
  ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('受检人类：', 58, 252);
  ctx.fillStyle = '#1E174A';
  let nameSize = 27;
  ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (ctx.measureText(playerName).width > 266 && nameSize > 17) {
    nameSize -= 2;
    ctx.font = `900 ${nameSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  ctx.fillText(playerName, 164, 252, 268);

  // Hero Social Flex Box: Power Score + Beat Percentile + Purity Bar
  roundRect(ctx, 58, 272, 376, 114, 15);
  const heroBoxGrad = ctx.createLinearGradient(58, 272, 434, 386);
  heroBoxGrad.addColorStop(0, '#1F184E');
  heroBoxGrad.addColorStop(1, '#362978');
  ctx.fillStyle = heroBoxGrad;
  ctx.fill();
  ctx.strokeStyle = '#DFBA6E';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Power Score (Left half of Hero Box)
  ctx.fillStyle = '#FCE6AE';
  ctx.font = '800 14.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ 综合战力指数', 76, 298);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 46px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(String(ev.powerScore), 74, 348);
  ctx.fillStyle = '#B8A2F7';
  ctx.font = '700 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('/1000', 164, 346);

  // Vertical separator inside Hero Box
  ctx.strokeStyle = 'rgba(223, 186, 110, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(234, 288);
  ctx.lineTo(234, 354);
  ctx.stroke();

  // Global Beat Percentile (Right half of Hero Box)
  ctx.fillStyle = '#8AC8FF';
  ctx.font = '800 14px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('超越全站挑战者', 252, 298);
  ctx.fillStyle = '#FCE6AE';
  ctx.font = '900 35px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`${ev.beatPercent}%`, 250, 344);

  // Slim Purity Bar at bottom of Hero Box
  roundRect(ctx, 76, 364, 232, 9, 4.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  const barGrad = ctx.createLinearGradient(76, 364, 308, 364);
  barGrad.addColorStop(0, '#7BC4FA');
  barGrad.addColorStop(0.55, '#B8A2F7');
  barGrad.addColorStop(1, '#DFBA6E');
  roundRect(ctx, 76, 364, Math.max(12, 232 * (ev.humanPurity / 100)), 9, 4.5);
  ctx.fillStyle = barGrad;
  ctx.fill();
  ctx.fillStyle = '#E8E3FA';
  ctx.font = '800 12.5px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`纯度 ${ev.humanPurity}%`, 318, 373);

  // Title Ribbon
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6D6296';
  ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('大小姐赐封称号', 58, 416);

  const badgeText = `【${ev.title}】`;
  let badgeFont = 22.5;
  ctx.font = `900 ${badgeFont}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (ctx.measureText(badgeText).width > 346 && badgeFont > 16) {
    badgeFont -= 1;
    ctx.font = `900 ${badgeFont}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  const badgeW = Math.min(376, Math.max(216, ctx.measureText(badgeText).width + 28));
  roundRect(ctx, 62, 430, badgeW, 46, 11);
  ctx.fillStyle = '#251C57';
  ctx.fill();
  roundRect(ctx, 58, 426, badgeW, 46, 11);
  ctx.fillStyle = '#FFF6D6';
  ctx.fill();
  ctx.strokeStyle = '#C5933A';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#251C57';
  ctx.fillText(badgeText, 72, 457, badgeW - 28);

  // Examiner & Date
  const today = new Date();
  const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
  ctx.fillStyle = '#6D6296';
  ctx.font = '700 16.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('监考官：Gemini 大小姐 ✦', 60, 506);
  ctx.fillStyle = '#8880A8';
  ctx.font = '700 15.5px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`签发日期：${dateStr}`, 60, 534);

  // Official Royal Stamp (Cleanly placed in open lower-center zone)
  ctx.save();
  ctx.translate(388, 514);
  ctx.rotate(-0.18);
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.9)';
  ctx.fillStyle = 'rgba(255, 241, 246, 0.88)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 49, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(225, 29, 72, 0.95)';
  ctx.textAlign = 'center';
  ctx.font = '800 11px "Songti SC", "SimSun", serif';
  ctx.fillText('★ 大小姐亲批专用章 ★', 0, -25);
  ctx.font = '900 35px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(ev.grade, 0, 11);
  ctx.font = '800 12px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(ev.gradeLabel, 0, 33, 88);
  ctx.restore();

  // 4. Side-by-Side Comparison Core: Left 5-Axis Radar + Right 5 Hard-Skill Benchmarks
  // Left Card: Radar
  roundRect(ctx, 58, 578, 292, 266, 15);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD6F8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#251C57';
  ctx.font = '900 18.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ 碳基五维能力雷达', 204, 608);
  drawRadarChart(ctx, 204, 728, 72, ev.radar);

  // Right Card: 5 Hard-Skill Flex Benchmarks
  roundRect(ctx, 366, 578, 326, 266, 15);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DFD6F8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#251C57';
  ctx.font = '900 18.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ 极限实测战绩（可晒单挑）', 384, 608);

  ev.benchmarks.forEach((b, i) => {
    const ry = 622 + i * 42;
    roundRect(ctx, 382, ry, 294, 34, 9);
    ctx.fillStyle = i % 2 === 0 ? '#FAF8FF' : '#F4F1FC';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#544C7A';
    ctx.font = '700 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${b.icon} ${b.label}`, 392, ry + 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = b.color;
    ctx.font = '900 15.5px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(b.val, 666, ry + 22, 168);
  });

  // 5. Collectible Rare Starlight Achievement Badges (2x3 Grid)
  roundRect(ctx, 58, 860, W - 116, 108, 15);
  ctx.fillStyle = '#FAF8FF';
  ctx.fill();
  ctx.strokeStyle = '#DFBA6E';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#B88732';
  ctx.font = '900 17.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`✦ 稀有星穹成就徽章（已点亮 ${ev.unlockedAchCount} / ${ev.achievements.length} 枚）`, 76, 888);

  ev.achievements.forEach((a, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const pw = 192;
    const ph = 29;
    const px = 76 + col * (pw + 11);
    const py = 900 + row * (ph + 8);
    roundRect(ctx, px, py, pw, ph, 14.5);
    if (a.unlocked) {
      ctx.fillStyle = '#251C57';
      ctx.fill();
      ctx.strokeStyle = '#DFBA6E';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#FCE6AE';
      ctx.textAlign = 'center';
      ctx.font = '800 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${a.icon} ${a.name} ✓`, px + pw / 2, py + 19.5, pw - 14);
    } else {
      ctx.fillStyle = '#EFEBF9';
      ctx.fill();
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#C9BFE8';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#9A92B5';
      ctx.textAlign = 'center';
      ctx.font = '700 13.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`🔒 ${a.name}`, px + pw / 2, py + 19.5, pw - 14);
    }
  });

  // 6. Worst Level Roast Strip
  roundRect(ctx, 58, 982, W - 116, 62, 13);
  ctx.fillStyle = '#FFF2F6';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 92, 149, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#CC3770';
  ctx.font = '800 15.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ 大小姐最得意的翻车战果记录', 78, 1006);
  ctx.fillStyle = '#1E174A';
  ctx.font = '800 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(ev.worstLevelText, 78, 1033, W - 156);

  // 7. Gemini Ojou-sama Final Hand-Signed Remark + Proportion-Locked Blessing Chibi
  ctx.fillStyle = '#B88732';
  ctx.font = '800 19px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('✦ Gemini 大小姐亲笔终审评语：', 62, 1086);

  ctx.fillStyle = '#2A2159';
  ctx.font = 'italic 700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  wrapText(ctx, ev.remark, 62, 1122, W - 246, 33);

  if (chibiImg) {
    const chH = 132;
    const chW = Math.round(chH * (chibiImg.naturalWidth / Math.max(1, chibiImg.naturalHeight)));
    ctx.drawImage(chibiImg, W - 58 - chW, 1062, chW, chH);
  }

  // 8. Footer Barcode & Branding
  ctx.strokeStyle = '#DFBA6E';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(58, 1206);
  ctx.lineTo(W - 58, 1206);
  ctx.stroke();
  ctx.setLineDash([]);

  let bx = 62;
  const widths = [4, 2, 6, 2, 3, 5, 2, 6, 3, 2, 4, 2, 5, 3, 2, 6, 2, 4, 3, 5, 2, 4, 2, 6];
  ctx.fillStyle = '#251C57';
  widths.forEach((w, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, 1222, w, 54);
    bx += w + 3;
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#251C57';
  ctx.font = '900 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('Bilibili Toy · Gemini 大小姐的人机验证', W - 60, 1248);

  ctx.fillStyle = '#6D6296';
  ctx.font = '600 17px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('长按保存晒评论区 · 看看谁的五维雷达能赢我✦', W - 60, 1278);

  return canvas.toDataURL('image/png');
}
