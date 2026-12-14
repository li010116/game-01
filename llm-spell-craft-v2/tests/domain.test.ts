import { describe, expect, it } from 'vitest';
import {
  autoOptimizeSlots,
  compileWand,
  createRune,
  decodeBuildCode,
  describeWandChain,
  detectSynergies,
  encodeBuildCode,
  extractBuildCode,
  getUpgradePoolState,
  inferBuildArchetype,
  previewUpgradeImpact,
  rollUpgradeChoices,
} from '@/domain/spells';
import {
  buildCombatLoadout,
  calculateRunGachaReward,
  createDefaultGachaState,
  exchangeCardWithShards,
  executeGachaPull,
  normalizeGachaState,
} from '@/domain/gacha/engine';
import {
  createDefaultSaveData,
  mergeEarlyMutationsOntoBase,
  mergeSaveData,
  normalizeSaveObject,
  sha256Hex,
} from '@/domain/save/merge';
import { evaluateBattleRun } from '@/domain/evaluation/battle-evaluator';

describe('Domain: Spells Compiler & Build Code', () => {
  it('compiles modifier -> core -> trigger -> payload pipelines accurately', () => {
    const slots = [
      createRune('batch_multi', 2),
      createRune('rag_homing', 1),
      createRune('kv_frost', 2),
      createRune('cot_trigger', 2),
      createRune('param_giant', 2),
      createRune('gpu_overheat', 3),
    ];
    const compiled = compileWand(slots);
    expect(compiled.casts).toHaveLength(1);
    expect(compiled.groups).toHaveLength(1);
    expect(compiled.groups[0].payloads).toHaveLength(1);
    expect(compiled.casts[0].id).toBe('kv_frost');
    expect(compiled.casts[0].onHit?.id).toBe('gpu_overheat');
    expect(compiled.estDps).toBeGreaterThan(200);
    expect(compiled.trailingModWarning).toBe(false);
  });

  it('folds trailing modifiers into last cast and flags warning', () => {
    const slots = [createRune('whale_tide', 1), createRune('fp8_rapid', 2)];
    const compiled = compileWand(slots);
    expect(compiled.trailingModWarning).toBe(true);
    expect(compiled.casts).toHaveLength(1);
  });

  it('roundtrips BD codes including messy pasted share copy', () => {
    const slots = [
      createRune('batch_multi', 2),
      createRune('kv_frost', 3),
      createRune('crit_mcp', 1),
      createRune('r1_beam', 2),
    ];
    const code = encodeBuildCode(slots);
    expect(code).toBe('DS-BM2-KF3-CM1-RB2');
    expect(extractBuildCode(`抄作业来啦！BD码：${code} 冲！`)).toBe(code);
    const decoded = decodeBuildCode(`我的神装 ${code}`);
    expect(decoded?.map((r) => `${r.id}:${r.level}`)).toEqual([
      'batch_multi:2',
      'kv_frost:3',
      'crit_mcp:1',
      'r1_beam:2',
    ]);
  });

  it('detects synergies, optimizes slots, and previews fusion upgrades', () => {
    const slots = [
      createRune('gpu_overheat', 1),
      createRune('cot_trigger', 1),
      createRune('kv_frost', 1),
      createRune('batch_multi', 1),
      null,
      null,
    ];
    expect(detectSynergies(slots).map((s) => s.id)).toContain('liquid_melt');
    expect(inferBuildArchetype(slots)).toBe('液冷核爆 × 思维永动');
    const opt = autoOptimizeSlots(slots);
    expect(describeWandChain(opt)).toContain('KV冰晶');
    expect(previewUpgradeImpact({ type: 'rune', id: 'kv_frost', level: 1, badge: '合成' }, slots)).toContain('★Lv.2');
    const pool = getUpgradePoolState({ wave: 8, maxSlots: 6, currentSlots: slots, backpack: [] });
    expect(pool.fullyExhausted).toBe(false);
    const choices = rollUpgradeChoices({ wave: 8, maxSlots: 6, currentSlots: slots, backpack: [], rng: () => 0.4 });
    expect(choices).toHaveLength(3);
  });
});

describe('Domain: Gacha Economy & Loadout', () => {
  it('enforces hard UR pity at 50 and updates shards/stars cleanly', () => {
    const state = createDefaultGachaState();
    state.tokens = 100000;
    state.pityUr = 49;
    const outcome = executeGachaPull(state, 'closed_temple', 1, () => 0.99);
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.results[0].rarity).toBe('UR');
      expect(state.pityUr).toBe(0);
      expect(state.pitySsr).toBe(0);
    }
  });

  it('exchanges shards and computes combat loadout & incremental rewards', () => {
    const state = normalizeGachaState({ shards: 300, owned: { chip_cuda: 3 }, equipped: { chips: ['chip_cuda'] } });
    const ex = exchangeCardWithShards(state, 'assist_nvidia');
    expect(ex.ok).toBe(true);
    state.equipped.assist = 'assist_nvidia';
    const loadout = buildCombatLoadout(state);
    expect(loadout.assist?.id).toBe('assist_nvidia');
    expect(loadout.critAdd).toBeGreaterThan(0);
    expect(loadout.critDmgAdd).toBeGreaterThan(0);

    const rew = calculateRunGachaReward(
      { wave: 16, bossesSlain: 16, victory: true, difficulty: 'nightmare', defeatedBossSprites: ['boss-nvidia'] },
      state
    );
    expect(rew.firstClearTokens).toBe(320);
    expect(rew.totalTokens).toBeGreaterThan(rew.baseTokens);
  });
});

describe('Domain: Save Merge & Battle Evaluator', () => {
  it('unions codex/gacha across devices without losing progress', () => {
    const cloud = normalizeSaveObject({
      updatedAt: 1000,
      rev: 5,
      bestScore: 50000,
      codexBosses: { 'boss-doubao': { wins: 3, losses: 1 } },
      gacha: { tokens: 1200, owned: { assist_gpt: 2 }, firstClearBosses: ['boss-doubao'] },
    });
    const local = normalizeSaveObject({
      updatedAt: 2000,
      rev: 6,
      bestScore: 42000,
      codexBosses: { 'boss-kimi': { wins: 1, losses: 0 } },
      gacha: { tokens: 800, owned: { assist_gpt: 1, assist_nvidia: 1 }, firstClearBosses: ['boss-kimi'] },
    });
    const merged = mergeSaveData(cloud, local);
    expect(merged.bestScore).toBe(50000);
    expect(merged.gacha.tokens).toBe(800);
    expect(merged.gacha.owned.assist_gpt).toBe(2);
    expect(merged.gacha.owned.assist_nvidia).toBe(1);
    expect(merged.codexBosses['boss-doubao'].wins).toBe(3);
    expect(merged.codexBosses['boss-kimi'].wins).toBe(1);
  });

  it('preserves early live mutations on top of hydrated veteran save', () => {
    const veteran = normalizeSaveObject({ gacha: { tokens: 6000, totalPulls: 40 } });
    const live = createDefaultSaveData();
    live.gacha.tokens -= 160;
    live.gacha.totalPulls += 1;
    const merged = mergeEarlyMutationsOntoBase(veteran, live);
    expect(merged.gacha.tokens).toBe(5840);
    expect(merged.gacha.totalPulls).toBe(41);
  });

  it('computes identical SHA-256 and evaluates battle grade accurately', () => {
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    const ev = evaluateBattleRun({ wave: 16, bossesSlain: 16, victory: true, score: 130000, difficulty: 'nightmare' });
    expect(ev.grade).toBe('SSS');
    expect(ev.beatPct).toBeGreaterThanOrEqual(94.5);
  });
});
