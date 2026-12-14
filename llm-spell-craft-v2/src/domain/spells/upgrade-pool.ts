import { RELIC_DEFS, RUNE_DEFS } from '@/data/runes';
import type { RelicDef, RuneId, RuneInstance, UpgradeChoice, UpgradePoolState, WandSlot } from '@/types';
import { detectSynergies } from './compiler';

export function previewUpgradeImpact(
  choice: UpgradeChoice,
  currentSlots: WandSlot[],
  backpack: RuneInstance[] = [],
  extra: { shieldGenLv?: number } = {}
): string {
  if (choice.type === 'relic') {
    if (choice.relic.id === 'slot') return `扩容至 ${Math.min(10, currentSlots.length + 1)} 槽位`;
    if (choice.relic.id === 'shield_gen') {
      const lv = extra.shieldGenLv || 0;
      if (lv <= 0) return '立刻 +2 层盾 · 之后每 35 杀自动续盾';
      if (lv === 1) return '立刻 +2 层盾 · 续盾提速至 26 杀/层';
      return '立刻 +2 层盾 · 满阶提速至 20 杀/层';
    }
    return '立即全局生效';
  }
  const owned = [...currentSlots.filter((r): r is RuneInstance => Boolean(r)), ...backpack.filter(Boolean)];
  const sameLv = owned.find((r) => r.id === choice.id && r.level === choice.level && r.level < 3);
  if (sameLv) {
    return `自动合成升星 → ★Lv.${sameLv.level + 1}`;
  }
  const beforeSyn = new Set(detectSynergies(currentSlots).map((s) => s.id));
  const sim = [...currentSlots.filter(Boolean), { id: choice.id, level: choice.level }];
  const newSyn = detectSynergies(sim).find((s) => !beforeSyn.has(s.id));
  if (newSyn) {
    return `可激活共鸣：${newSyn.name}`;
  }
  const wandFull = currentSlots.every(Boolean);
  if (wandFull) return '满槽 · 选后存入背包可换装';
  return '直接装入推理链';
}

export function getUpgradePoolState({
  wave = 1,
  maxSlots = 6,
  currentSlots = [],
  backpack = [],
  shieldGenLv = 0,
}: {
  wave?: number;
  maxSlots?: number;
  currentSlots?: WandSlot[];
  backpack?: RuneInstance[];
  shieldGenLv?: number;
} = {}): UpgradePoolState {
  const allRuneIds = Object.keys(RUNE_DEFS) as RuneId[];
  const ownedRunes = [...(currentSlots ?? []).filter((r): r is RuneInstance => Boolean(r)), ...(backpack ?? []).filter(Boolean)];
  const maxedSkillIds = new Set<string>();
  for (const r of ownedRunes) {
    if (r.level >= 3) maxedSkillIds.add(r.id);
  }
  const wandFull = currentSlots.length > 0 && currentSlots.every(Boolean);
  const wandAllMaxed = wandFull && currentSlots.every((r) => Boolean(r) && r!.level >= 3);
  const remainingUnmaxedCount = allRuneIds.filter((id) => !maxedSkillIds.has(id)).length;
  const all15SkillsMaxed = remainingUnmaxedCount === 0;
  const hasPendingRelics = maxSlots < 10 || (wave >= 8 && shieldGenLv < 3);
  const fullyExhausted = all15SkillsMaxed && !hasPendingRelics;
  return {
    maxedSkillIds,
    wandFull,
    wandAllMaxed,
    remainingUnmaxedCount,
    all15SkillsMaxed,
    hasPendingRelics,
    fullyExhausted,
  };
}

export function rollUpgradeChoices({
  wave,
  maxSlots,
  currentSlots,
  backpack,
  shieldGenLv = 0,
  rng = Math.random,
}: {
  wave: number;
  maxSlots: number;
  currentSlots: WandSlot[];
  backpack: RuneInstance[];
  shieldGenLv?: number;
  rng?: () => number;
}): UpgradeChoice[] {
  const allRuneIds = Object.keys(RUNE_DEFS) as RuneId[];
  const ownedRunes = [...currentSlots.filter((r): r is RuneInstance => Boolean(r)), ...backpack.filter(Boolean)];
  const ownedIds = new Set<string>(ownedRunes.map((r) => r.id));
  const state = getUpgradePoolState({ wave, maxSlots, currentSlots, backpack, shieldGenLv });
  const { maxedSkillIds, wandFull, wandAllMaxed } = state;

  const unmaxedPool = allRuneIds.filter((id) => !maxedSkillIds.has(id));
  const upgradeableOwned = ownedRunes.filter((r) => r.level < 3 && !maxedSkillIds.has(r.id));
  const choices: UpgradeChoice[] = [];
  const usedKeys = new Set<string>();

  const getAvailableRelics = (): RelicDef[] =>
    RELIC_DEFS.filter((r) => {
      if (r.minWave && wave < r.minWave) return false;
      if (r.id === 'slot' && maxSlots >= 10) return false;
      if (r.id === 'shield_gen' && shieldGenLv >= (r.maxLevel ?? 3)) return false;
      return !usedKeys.has(`relic_${r.id}`);
    });

  const pushRelic = (rel: RelicDef): void => {
    usedKeys.add(`relic_${rel.id}`);
    const badge =
      rel.id === 'slot'
        ? '槽位 +1'
        : rel.id === 'shield_gen'
          ? shieldGenLv > 0
            ? '护盾提速'
            : '护盾矩阵'
          : '圣遗物';
    choices.push({ type: 'relic', relic: rel, badge });
  };

  if (wave >= 2 && !ownedIds.has('cot_trigger') && !ownedIds.has('crit_mcp') && !wandFull && rng() < 0.68) {
    const tid: RuneId = rng() < 0.62 ? 'cot_trigger' : 'crit_mcp';
    if (!maxedSkillIds.has(tid)) {
      usedKeys.add(tid);
      choices.push({ type: 'rune', id: tid, level: 1, badge: tid === 'crit_mcp' ? '暴击触发' : '思维链核心' });
    }
  }

  if (wandFull && maxSlots < 10 && rng() < (wandAllMaxed ? 0.92 : 0.72)) {
    const slotRelic = RELIC_DEFS.find((r) => r.id === 'slot');
    if (slotRelic) pushRelic(slotRelic);
  }

  if ((wave >= 3 || wandFull) && upgradeableOwned.length > 0 && rng() < (wandFull ? 0.85 : 0.48)) {
    const target = upgradeableOwned[Math.floor(rng() * upgradeableOwned.length)];
    if (!usedKeys.has(target.id)) {
      usedKeys.add(target.id);
      choices.push({
        type: 'rune',
        id: target.id,
        level: target.level,
        badge: target.level === 2 ? '合成 ★3 满星' : '合成 ★2',
      });
    }
  }

  let guard = 0;
  while (choices.length < 3 && guard < 40) {
    guard += 1;
    const availRelics = getAvailableRelics();
    const availUnmaxedRunes = unmaxedPool.filter((id) => !usedKeys.has(id));
    const relicChance = wandAllMaxed ? 0.76 : wave >= 9 && shieldGenLv === 0 ? 0.52 : 0.44;
    const mustPickRelic = availUnmaxedRunes.length === 0 && availRelics.length > 0;
    const wantRelic =
      availRelics.length > 0 &&
      (mustPickRelic || (wandAllMaxed && choices.length >= 1 && rng() < relicChance) || (choices.length === 2 && rng() < relicChance));

    if (wantRelic) {
      let rel = availRelics[Math.floor(rng() * availRelics.length)];
      if (wave >= 9 && shieldGenLv === 0 && availRelics.some((r) => r.id === 'shield_gen') && rng() < 0.45) {
        rel = availRelics.find((r) => r.id === 'shield_gen') ?? rel;
      }
      pushRelic(rel);
      continue;
    }

    if (availUnmaxedRunes.length > 0) {
      const id = availUnmaxedRunes[Math.floor(rng() * availUnmaxedRunes.length)];
      usedKeys.add(id);
      const def = RUNE_DEFS[id];
      const highRoll = wave >= 5 && rng() < (wandAllMaxed ? 0.55 : 0.3) ? 2 : 1;
      const canAutoFuse = ownedRunes.some((r) => r.id === id && r.level === highRoll && r.level < 3);
      const badge = canAutoFuse
        ? highRoll === 2
          ? '合成 ★3 满星'
          : '合成 ★2'
        : wandFull
          ? '未满星 · 可换装'
          : ownedIds.has(id)
            ? '同类强化'
            : def.tag;
      choices.push({ type: 'rune', id, level: highRoll, badge });
      continue;
    }

    if (availRelics.length > 0) {
      pushRelic(availRelics[0]);
      continue;
    }
    break;
  }
  return choices;
}
