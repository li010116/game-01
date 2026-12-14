export type RuneKind = 'core' | 'mod' | 'trigger';
export type TriggerMode = 'hit' | 'crit';

export type CoreRuneId =
  | 'whale_tide'
  | 'moe_lance'
  | 'gpu_overheat'
  | 'kv_frost'
  | 'context_blade'
  | 'r1_beam';

export type ModRuneId =
  | 'batch_multi'
  | 'rag_homing'
  | 'distill_split'
  | 'loop_bounce'
  | 'fp8_rapid'
  | 'param_giant'
  | 'agent_chain';

export type TriggerRuneId = 'cot_trigger' | 'crit_mcp';

export type RuneId = CoreRuneId | ModRuneId | TriggerRuneId;

export type RelicId = 'heal' | 'slot' | 'magnet' | 'haste' | 'ult' | 'shield_gen';

export interface RuneDef {
  id: RuneId;
  code: string;
  kind: RuneKind;
  tag: string;
  name: string;
  short: string;
  color: string;
  glow: string;
  desc: string;
  // Core properties
  baseDamage?: number;
  cooldown?: number;
  speed?: number;
  radius?: number;
  pierce?: number;
  armorPierce?: boolean;
  explodeRadius?: number;
  chillSec?: number;
  boomerang?: boolean;
  isBeam?: boolean;
  // Modifier properties
  bonusShots?: [number, number, number];
  homingTurn?: [number, number, number];
  splitCount?: [number, number, number];
  bounceCount?: [number, number, number];
  cdMult?: [number, number, number];
  dmgMult?: [number, number, number];
  sizeMult?: [number, number, number];
  critAdd?: [number, number, number];
  chainTargets?: [number, number, number];
  // Trigger properties
  triggerMode?: TriggerMode;
  critBonus?: [number, number, number];
  payloadDamageMult?: [number, number, number];
}

export interface RuneInstance {
  uid: string;
  id: RuneId;
  level: number;
}

export type WandSlot = RuneInstance | null;

export interface StarterLoadoutDef {
  id: string;
  title: string;
  tabTitle: string;
  accent: string;
  tag: string;
  desc: string;
  runes: [RuneId, RuneId, RuneId];
  isCustom?: boolean;
}

export interface SynergyDef {
  id: string;
  name: string;
  short: string;
  color: string;
  desc: string;
  check: (ids: Set<string>) => boolean;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  desc: string;
  icon?: string;
  minWave?: number;
  maxLevel?: number;
}

export interface CompiledCastNode {
  uid: string;
  id: RuneId;
  level: number;
  slotIdx: number;
  def: RuneDef;
  damage: number;
  cooldown: number;
  shots: number;
  homing: number;
  split: number;
  bounce: number;
  sizeMult: number;
  critChance: number;
  chain: number;
  onHit: CompiledCastNode | null;
  onCrit: CompiledCastNode | null;
  triggerMode: TriggerMode | null;
  timer: number;
}

export interface CompiledGroupSegment {
  modSlots: Array<{ rune: RuneInstance; slotIdx: number }>;
  coreSlot: { rune: RuneInstance; slotIdx: number };
  node: CompiledCastNode;
  linkedVia: {
    triggerRune: RuneInstance;
    triggerSlotIdx: number;
    mode: TriggerMode;
  } | null;
  payloads: CompiledGroupSegment[];
}

export interface CompiledWand {
  casts: CompiledCastNode[];
  groups: CompiledGroupSegment[];
  trailingModWarning: boolean;
  estDps: number;
}

export type UpgradeChoice =
  | { type: 'relic'; relic: RelicDef; badge: string }
  | { type: 'rune'; id: RuneId; level: number; badge: string };

export interface UpgradePoolState {
  maxedSkillIds: Set<string>;
  wandFull: boolean;
  wandAllMaxed: boolean;
  remainingUnmaxedCount: number;
  all15SkillsMaxed: boolean;
  hasPendingRelics: boolean;
  fullyExhausted: boolean;
}
