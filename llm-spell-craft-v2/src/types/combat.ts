import type { SkinId } from './art';

export type DifficultyId = 'easy' | 'normal' | 'nightmare';

export interface DifficultyProfile {
  label: string;
  hpMult: number;
  rateMult: number;
  spdMult: number;
  bulletSpdMult: number;
  dmgMult: number;
  scoreMult: number;
  expMult: number;
  waveHeal: number;
}

export interface EvolutionFormDef {
  tier: number;
  minLevel: number;
  roman: string;
  code: string;
  name: string;
  title: string;
  short: string;
  color: string;
  color2: string;
  scale: number;
  funnels: number;
  dmgMult: number;
  fireRateMult: number;
  speedMult: number;
  critAdd: number;
  bonusPierce: number;
  ultChargeMult: number;
  ultDmgMult: number;
  ultVfxScale: number;
  ultBeats: number;
  ultSuffix: string;
  ultUpgradeDesc: string;
  perkSummary: string;
}

export interface BossSpec {
  name: string;
  short: string;
  faction: string;
  tag: string;
  sprite: string;
  hp: number;
  style: string;
  aura: string;
  major: boolean;
}

export interface WaveConfig {
  name: string;
  duration: number;
  rate: number;
  cacheRaid?: boolean;
  types: MobId[];
  boss: BossSpec;
}

export interface BossCodexEntry extends BossSpec {
  wave: number;
}

export type MobId =
  | 'hallucination'
  | 'tokenbat'
  | 'ratelimit'
  | 'busy'
  | 'oom'
  | 'crawler'
  | 'worm'
  | 'cache'
  | 'paywall'
  | 'censor'
  | 'quant'
  | 'gradient'
  | 'cuda'
  | 'vram';

export interface MobDef {
  label: string;
  sprite: string;
  r: number;
  hp: number;
  spd: number;
  exp: number;
  score: number;
  barrierDmg: number;
  color: string;
  shieldFront?: boolean;
  ranged?: 'telegraph';
  deathBurst?: number;
  wallRunner?: boolean;
  kbResist?: number;
  dropMine?: boolean;
  treasureRun?: boolean;
  turret?: boolean;
  blinker?: boolean;
  splitHalf?: boolean;
  deathRing?: number;
}

export interface MobCodexEntry extends MobDef {
  id: MobId;
  tag: string;
  desc: string;
}

export interface HudBossInfo {
  name: string;
  sprite: string;
  pct: number;
}

export interface HudSnapshot {
  wave: number;
  stageShort: string;
  diffKey: DifficultyId;
  endless: boolean;
  score: number;
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  shieldCd: number;
  shieldGenLv: number;
  level: number;
  formTier: number;
  formRoman: string;
  formShort: string;
  formColor: string;
  nextFormLevel: number | null;
  nextFormRoman: string | null;
  expPct: number;
  dps: number;
  graze: number;
  ultPct: number;
  boss: HudBossInfo | null;
}

export interface RunBossSummary {
  name: string;
  sprite: string;
  pct: number;
}

export interface BattleRunResult {
  score: number;
  wave: number;
  level: number;
  formTier: number;
  formTitle: string;
  formColor: string;
  kills: number;
  peakDps: number;
  victory: boolean;
  bossesSlain: number;
  grazeCount: number;
  durationSec: number;
  difficulty: DifficultyId;
  endless: boolean;
  skin: SkinId;
  canEndless?: boolean;
  source: string;
  boss: RunBossSummary | null;
  defeatedBossSprites: string[];
  bonusGachaTokens?: number;
  gachaTicketsFound?: number;
  synergyIds?: string[];
  assistId?: string | null;
  assistStar?: number;
  // Endless incremental settlement fields
  incrementalOnly?: boolean;
  deltaWaves?: number;
  deltaBossesSlain?: number;
  deltaGraze?: number;
  newDefeatedBossSprites?: string[];
}

export interface BattleEvaluation extends BattleRunResult {
  grade: 'SSS' | 'S+' | 'S' | 'A' | 'B' | 'C';
  rarity: string;
  beatPct: number;
  title: string;
  stamp: string;
}
