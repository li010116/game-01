import type { SkinId } from './art';

export type GachaRarity = 'UR' | 'SSR' | 'SR' | 'R';
export type GachaCardKind = 'assist' | 'skin' | 'chip';

export interface RarityMeta {
  id: GachaRarity;
  label: string;
  title: string;
  color: string;
  color2: string;
  bg: string;
  shardsDup: number;
  shardsMax: number;
  exchangeCost: number;
  order: number;
}

export interface GachaBannerDef {
  id: string;
  name: string;
  short: string;
  eyebrow: string;
  accent: string;
  accent2: string;
  tagline: string;
  heroArt: string;
  subArts: string[];
  upIds: string[];
}

export type GachaCardParams = Record<string, number>;

export interface GachaCardDef {
  id: string;
  kind: GachaCardKind;
  skinId?: SkinId;
  rarity: GachaRarity;
  name: string;
  short: string;
  faction: string;
  art: string;
  thumb: string;
  accent: string;
  quote: string;
  bark?: string;
  skillName: string;
  describe: (star?: number) => string;
  params: (star?: number) => GachaCardParams;
}

export interface GachaHistoryItem {
  id: string;
  rarity: GachaRarity;
  isNew: boolean;
}

export interface GachaClaimedGifts {
  follow?: boolean;
  triple?: boolean;
  code?: boolean;
  eggTap?: boolean;
}

export interface GachaState {
  tokens: number;
  tickets: number;
  shards: number;
  pityUr: number;
  pitySsr: number;
  totalPulls: number;
  owned: Record<string, number>;
  equipped: {
    assist: string | null;
    chips: string[];
  };
  claimedGifts: GachaClaimedGifts;
  claimedCodes: string[];
  firstClearBosses: string[];
  history: GachaHistoryItem[];
}

export interface PullCostBreakdown {
  count: number;
  useTickets: number;
  useTokens: number;
  canAfford: boolean;
}

export interface GachaPullRecord {
  id: string;
  card: GachaCardDef;
  rarity: GachaRarity;
  isNew: boolean;
  prevStar: number;
  newStar: number;
  maxed: boolean;
  shardsGained: number;
  isUp: boolean;
}

export type GachaPullOutcome =
  | { ok: false; reason: string; cost: PullCostBreakdown }
  | {
      ok: true;
      banner: GachaBannerDef;
      cost: PullCostBreakdown;
      results: GachaPullRecord[];
      bestRarity: GachaRarity;
      triggerFakeout: boolean;
    };

export type ShardExchangeOutcome =
  | { ok: false; reason: string }
  | { ok: true; card: GachaCardDef; isNew: boolean; newStar: number; cost: number };

export interface EquippedGachaUnit {
  id: string;
  card: GachaCardDef;
  star: number;
  params: GachaCardParams;
}

export interface CombatLoadout {
  assist: EquippedGachaUnit | null;
  chips: EquippedGachaUnit[];
  bonusStartSlot: number;
  maxHpAdd: number;
  waveHeal: number;
  waveUltGain: number;
  startUltAdd: number;
  speedAdd: number;
  dmgAdd: number;
  fireRateAdd: number;
  critAdd: number;
  critDmgAdd: number;
  ultChargeAdd: number;
  grazeUltAdd: number;
  grazeRadiusAdd: number;
  magnetAdd: number;
  expAdd: number;
  bonusPierce: number;
  shieldDmgAdd: number;
  dmgReduce: number;
  iFrameAdd: number;
  levelHeal: number;
  spikeChance: number;
  rerolls: number;
  tokenBonusPct: number;
  cacheBonusTokens: number;
}

export interface RunGachaReward {
  baseTokens: number;
  bonusTokens: number;
  firstClearTokens: number;
  newBossSprites: string[];
  totalTokens: number;
  ticketsFound: number;
}
