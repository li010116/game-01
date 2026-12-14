import {
  BOSS_FIRST_CLEAR_TOKENS,
  GACHA_CARD_LIST,
  GACHA_CARDS,
  NEWBIE_TOKENS,
  PULL_COST,
  RARITY_META,
  getBanner,
} from '@/data/gacha';
import type {
  BattleRunResult,
  CombatLoadout,
  GachaBannerDef,
  GachaCardDef,
  GachaPullOutcome,
  GachaPullRecord,
  GachaRarity,
  GachaState,
  PullCostBreakdown,
  RunGachaReward,
  ShardExchangeOutcome,
} from '@/types';

export function createDefaultGachaState(): GachaState {
  return {
    tokens: NEWBIE_TOKENS,
    tickets: 0,
    shards: 0,
    pityUr: 0,
    pitySsr: 0,
    totalPulls: 0,
    owned: {},
    equipped: {
      assist: null,
      chips: [],
    },
    claimedGifts: {},
    claimedCodes: [],
    firstClearBosses: [],
    history: [],
  };
}

export function normalizeGachaState(raw: unknown): GachaState {
  const base = createDefaultGachaState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Record<string, any>;
  const owned: Record<string, number> = {};
  if (src.owned && typeof src.owned === 'object') {
    for (const [k, v] of Object.entries(src.owned)) {
      if (GACHA_CARDS[k]) owned[k] = Math.max(1, Math.min(5, Math.floor(Number(v) || 1)));
    }
  }
  const eqAssist =
    src.equipped?.assist && owned[src.equipped.assist] && GACHA_CARDS[src.equipped.assist]?.kind !== 'chip'
      ? String(src.equipped.assist)
      : null;
  const eqChips: string[] = Array.isArray(src.equipped?.chips)
    ? [...new Set<string>(src.equipped.chips.filter((id: unknown): id is string => typeof id === 'string' && Boolean(owned[id]) && GACHA_CARDS[id]?.kind === 'chip'))].slice(0, 2)
    : [];
  return {
    tokens: Math.max(0, Math.floor(Number(src.tokens ?? base.tokens))),
    tickets: Math.max(0, Math.floor(Number(src.tickets ?? 0))),
    shards: Math.max(0, Math.floor(Number(src.shards ?? 0))),
    pityUr: Math.max(0, Math.min(50, Math.floor(Number(src.pityUr ?? 0)))),
    pitySsr: Math.max(0, Math.min(20, Math.floor(Number(src.pitySsr ?? 0)))),
    totalPulls: Math.max(0, Math.floor(Number(src.totalPulls ?? 0))),
    owned,
    equipped: { assist: eqAssist, chips: eqChips },
    claimedGifts: src.claimedGifts && typeof src.claimedGifts === 'object' ? { ...src.claimedGifts } : {},
    claimedCodes: Array.isArray(src.claimedCodes)
      ? [...new Set<string>(src.claimedCodes.map((x: unknown) => String(x ?? '').trim()).filter(Boolean))]
      : [],
    firstClearBosses: Array.isArray(src.firstClearBosses) ? [...new Set<string>(src.firstClearBosses.map(String))] : [],
    history: Array.isArray(src.history) ? src.history.slice(0, 30) : [],
  };
}

export function getPullCostBreakdown(gachaState: Partial<GachaState> | null | undefined, count = 1): PullCostBreakdown {
  const ticketsAvail = Math.max(0, gachaState?.tickets ?? 0);
  const tokensAvail = Math.max(0, gachaState?.tokens ?? 0);
  const useTickets = Math.min(ticketsAvail, count);
  const remainPulls = count - useTickets;
  const useTokens = remainPulls * PULL_COST;
  const canAfford = tokensAvail >= useTokens;
  return { count, useTickets, useTokens, canAfford };
}

function pickCardFromRarity(
  rarity: GachaRarity,
  banner: GachaBannerDef,
  ownedMap: Record<string, number>,
  rng: () => number
): GachaCardDef {
  const pool = GACHA_CARD_LIST.filter((c) => c.rarity === rarity);
  const upSet = new Set(banner?.upIds ?? []);
  const upPool = pool.filter((c) => upSet.has(c.id));
  const upWeight = rarity === 'UR' ? 0.35 : 0.58;
  const useUp = upPool.length > 0 && rng() < upWeight;
  const candidates = useUp ? upPool : pool;

  if (rarity === 'SSR' && ownedMap) {
    const unowned = candidates.filter((c) => !ownedMap[c.id]);
    if (unowned.length > 0 && rng() < 0.65) {
      return unowned[Math.floor(rng() * unowned.length)];
    }
  }
  return candidates[Math.floor(rng() * candidates.length)];
}

export function executeGachaPull(
  gachaState: GachaState,
  bannerId = 'closed_temple',
  count = 1,
  rng: () => number = Math.random
): GachaPullOutcome {
  const cost = getPullCostBreakdown(gachaState, count);
  if (!cost.canAfford) return { ok: false, reason: '算力晶石不足，打一局就能再攒一发十连！', cost };

  const banner = getBanner(bannerId);
  gachaState.tickets -= cost.useTickets;
  gachaState.tokens -= cost.useTokens;

  const results: GachaPullRecord[] = [];
  let hasSrOrHigher = false;

  for (let i = 0; i < count; i++) {
    gachaState.totalPulls += 1;
    gachaState.pityUr += 1;
    gachaState.pitySsr += 1;

    const urRate =
      gachaState.pityUr >= 50
        ? 1.0
        : gachaState.pityUr >= 42
          ? Math.min(0.95, 0.014 + (gachaState.pityUr - 41) * 0.08)
          : 0.014;
    const ssrRate = gachaState.pitySsr >= 20 ? 1.0 : 0.1;
    const forceSr = count >= 10 && i === count - 1 && !hasSrOrHigher;

    let rarity: GachaRarity = 'R';
    const roll = rng();
    if (roll < urRate) {
      rarity = 'UR';
    } else if (gachaState.pitySsr >= 20 || roll < urRate + ssrRate) {
      rarity = 'SSR';
    } else if (forceSr || roll < urRate + ssrRate + 0.28) {
      rarity = 'SR';
    }

    if (rarity === 'UR') {
      gachaState.pityUr = 0;
      gachaState.pitySsr = 0;
      hasSrOrHigher = true;
    } else if (rarity === 'SSR') {
      gachaState.pitySsr = 0;
      hasSrOrHigher = true;
    } else if (rarity === 'SR') {
      hasSrOrHigher = true;
    }

    const card = pickCardFromRarity(rarity, banner, gachaState.owned, rng);
    const prevStar = gachaState.owned[card.id] || 0;
    const isNew = prevStar === 0;
    let newStar = prevStar;
    let shardsGained = 0;
    let maxed = false;

    if (isNew) {
      newStar = 1;
      gachaState.owned[card.id] = 1;
    } else if (prevStar < 5) {
      newStar = prevStar + 1;
      gachaState.owned[card.id] = newStar;
      shardsGained = RARITY_META[rarity].shardsDup;
      gachaState.shards += shardsGained;
    } else {
      maxed = true;
      shardsGained = RARITY_META[rarity].shardsMax;
      gachaState.shards += shardsGained;
    }

    const rec: GachaPullRecord = {
      id: card.id,
      card,
      rarity,
      isNew,
      prevStar,
      newStar,
      maxed,
      shardsGained,
      isUp: banner.upIds.includes(card.id),
    };
    results.push(rec);
    gachaState.history.unshift({ id: card.id, rarity, isNew });
  }

  gachaState.history = gachaState.history.slice(0, 30);

  if (!gachaState.equipped.assist) {
    const bestAssist = [...results]
      .filter((r) => r.card.kind === 'assist' || r.card.kind === 'skin')
      .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order)[0];
    if (bestAssist) gachaState.equipped.assist = bestAssist.id;
  }
  if (gachaState.equipped.chips.length < 2) {
    for (const r of results) {
      if (r.card.kind === 'chip' && gachaState.equipped.chips.length < 2 && !gachaState.equipped.chips.includes(r.id)) {
        gachaState.equipped.chips.push(r.id);
      }
    }
  }

  let bestRarity: GachaRarity = 'R';
  for (const r of results) {
    if (RARITY_META[r.rarity].order > RARITY_META[bestRarity].order) bestRarity = r.rarity;
  }
  const triggerFakeout = (bestRarity === 'UR' && rng() < 0.6) || (bestRarity === 'SSR' && rng() < 0.22);

  return {
    ok: true,
    banner,
    cost,
    results,
    bestRarity,
    triggerFakeout,
  };
}

export function exchangeCardWithShards(gachaState: GachaState, cardId: string): ShardExchangeOutcome {
  const card = GACHA_CARDS[cardId];
  if (!card) return { ok: false, reason: '未找到该卡牌' };
  const meta = RARITY_META[card.rarity];
  const curStar = gachaState.owned[cardId] || 0;
  if (curStar >= 5) return { ok: false, reason: '该卡牌已满 ★5 觉醒啦' };
  if ((gachaState.shards || 0) < meta.exchangeCost) {
    return { ok: false, reason: `蒸馏粉尘不足（需要 ${meta.exchangeCost}）` };
  }
  gachaState.shards -= meta.exchangeCost;
  gachaState.owned[cardId] = curStar + 1;
  return { ok: true, card, isNew: curStar === 0, newStar: curStar + 1, cost: meta.exchangeCost };
}

export function buildCombatLoadout(gachaState: Partial<GachaState> | null | undefined): CombatLoadout {
  const assistId = gachaState?.equipped?.assist ?? null;
  const assistCard = assistId && gachaState?.owned?.[assistId] ? GACHA_CARDS[assistId] ?? null : null;
  const assistStar = assistCard && assistId ? gachaState?.owned?.[assistId] || 1 : 0;
  const assistParams = assistCard ? assistCard.params(assistStar) : {};

  const chips = (gachaState?.equipped?.chips ?? [])
    .filter((id) => Boolean(gachaState?.owned?.[id]) && GACHA_CARDS[id]?.kind === 'chip')
    .slice(0, 2)
    .map((id) => {
      const card = GACHA_CARDS[id];
      const star = gachaState?.owned?.[id] || 1;
      return { id, card, star, params: card.params(star) };
    });

  const sumParam = (key: string): number => {
    let total = Number(assistParams[key] || 0);
    for (const c of chips) total += Number(c.params[key] || 0);
    return total;
  };

  return {
    assist: assistCard ? { id: assistCard.id, card: assistCard, star: assistStar, params: assistParams } : null,
    chips,
    bonusStartSlot: sumParam('bonusStartSlot'),
    maxHpAdd: sumParam('maxHpAdd'),
    waveHeal: sumParam('waveHeal'),
    waveUltGain: sumParam('waveUltGain'),
    startUltAdd: sumParam('startUltAdd'),
    speedAdd: sumParam('speedAdd'),
    dmgAdd: sumParam('dmgAdd'),
    fireRateAdd: sumParam('fireRateAdd'),
    critAdd: sumParam('critAdd'),
    critDmgAdd: sumParam('critDmgAdd'),
    ultChargeAdd: sumParam('ultChargeAdd'),
    grazeUltAdd: sumParam('grazeUltAdd'),
    grazeRadiusAdd: sumParam('grazeRadiusAdd'),
    magnetAdd: sumParam('magnetAdd'),
    expAdd: sumParam('expAdd'),
    bonusPierce: sumParam('bonusPierce'),
    shieldDmgAdd: sumParam('shieldDmgAdd'),
    dmgReduce: Math.min(0.28, sumParam('dmgReduce')),
    iFrameAdd: sumParam('iFrameAdd'),
    levelHeal: sumParam('levelHeal'),
    spikeChance: sumParam('spikeChance'),
    rerolls: sumParam('rerolls'),
    tokenBonusPct: sumParam('tokenBonusPct'),
    cacheBonusTokens: sumParam('cacheBonusTokens'),
  };
}

export function calculateRunGachaReward(
  runRes: Partial<BattleRunResult> | null | undefined,
  gachaState: Partial<GachaState> | null | undefined
): RunGachaReward {
  const incremental = Boolean(runRes?.incrementalOnly);
  const diffMult = runRes?.difficulty === 'nightmare' ? 1.35 : runRes?.difficulty === 'easy' ? 0.88 : 1.0;
  let rawBase = 0;
  if (incremental) {
    const extraWaves = Math.max(0, (runRes?.deltaWaves || 0) - 1);
    const extraBosses = Math.max(0, runRes?.deltaBossesSlain || 0);
    const extraGraze = Math.max(0, runRes?.deltaGraze || 0);
    rawBase = Math.round((extraWaves * 78 + extraBosses * 105 + Math.min(200, extraGraze * 5)) * diffMult);
  } else {
    const wave = Math.max(1, runRes?.wave || 1);
    const bossesSlain = Math.max(0, runRes?.bossesSlain || 0);
    const graze = Math.max(0, runRes?.grazeCount || 0);
    const victory = Boolean(runRes?.victory);
    const waveTokens = 260 + wave * 68;
    const bossTokens = bossesSlain * 95;
    const grazeTokens = Math.min(240, graze * 5);
    const clearBonus = victory ? 520 : 0;
    rawBase = Math.round((waveTokens + bossTokens + grazeTokens + clearBonus) * diffMult);
  }

  const loadout = buildCombatLoadout(gachaState);
  const bonusPct = loadout.tokenBonusPct || 0;
  const bonusTokens = Math.round(rawBase * bonusPct) + (runRes?.bonusGachaTokens || 0);

  const already = new Set(gachaState?.firstClearBosses ?? []);
  const bossPool = incremental ? runRes?.newDefeatedBossSprites ?? [] : runRes?.defeatedBossSprites ?? [];
  const newBossSprites = bossPool.filter((sp) => Boolean(sp) && !already.has(sp));
  const firstClearTokens = newBossSprites.length * BOSS_FIRST_CLEAR_TOKENS;

  const ticketsFound = Math.max(0, runRes?.gachaTicketsFound || 0);
  const totalTokens = rawBase + bonusTokens + firstClearTokens;

  return {
    baseTokens: rawBase,
    bonusTokens,
    firstClearTokens,
    newBossSprites,
    totalTokens,
    ticketsFound,
  };
}
