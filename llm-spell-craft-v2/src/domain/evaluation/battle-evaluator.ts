import { normalizeSkinId } from '@/data/skins';
import type { BattleEvaluation, BattleRunResult, DifficultyId, RuneInstance, SynergyDef } from '@/types';

export function calcBeatPercentile(
  score: number,
  wave: number,
  victory: boolean,
  extras: { difficulty?: DifficultyId; grazeCount?: number; endless?: boolean } = {}
): number {
  const safeScore = Math.max(0, Number(score) || 0);
  const safeWave = Math.max(1, Number(wave) || 1);
  const diff = extras.difficulty || 'normal';
  const graze = Math.max(0, Number(extras.grazeCount) || 0);
  const endless = Boolean(extras.endless) || safeWave > 16;

  const waveTerm = Math.min(45, (safeWave - 1) * 3.0);
  const scoreTerm = Math.min(43, Math.log10(1 + safeScore / 2500) * 16.4);
  const victoryBonus = victory ? 4.5 : 0;
  const endlessBonus = endless ? Math.min(3.5, Math.max(0, safeWave - 16) * 0.7) : 0;
  const diffBonus = diff === 'nightmare' ? 2.0 : diff === 'easy' ? -1.5 : 0;
  const grazeBonus = Math.min(1.8, (graze / 240) * 1.3);

  let pct = 6.5 + waveTerm + scoreTerm + victoryBonus + endlessBonus + diffBonus + grazeBonus;
  if (victory) {
    const floor = diff === 'nightmare' ? 94.5 : diff === 'easy' ? 88.5 : 91.5;
    pct = Math.max(pct, floor);
  }
  return Math.max(1.2, Math.min(99.9, Number(pct.toFixed(1))));
}

export function pickMemeTags(
  ev: BattleEvaluation,
  validRunes: RuneInstance[],
  synergies: SynergyDef[]
): string[] {
  const tags: string[] = [];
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
  if (tags.length < 2) tags.push('#大肥鱼狂轰大模型');
  return tags.slice(0, 2);
}

export function evaluateBattleRun(stats: Partial<BattleRunResult> = {}): BattleEvaluation {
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
  const difficulty: DifficultyId = stats.difficulty || 'normal';
  const endless = Boolean(stats.endless);
  const skin = normalizeSkinId(stats.skin);
  const source = stats.source || '';
  const boss = stats.boss || null;
  const defeatedBossSprites = Array.isArray(stats.defeatedBossSprites) ? stats.defeatedBossSprites : [];

  let grade: BattleEvaluation['grade'] = 'B';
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
    stamp,
  };
}
