/**
 * 《深度拼装：大肥鱼单挑大模型》Prompt Spell-Chain Registry, Compiler, Synergy Engine & Build Code Codec
 * Supports 10-slot wand pipelines:
 *   [Modifiers...] -> [Core Spell] -> ([<think> Hit Trigger | MCP Crit Trigger] -> [Modifiers...] -> [Payload Spell])
 */

let uidCounter = 1;

export const RUNE_DEFS = {
  // ===== 6 CORE SPELLS (Ocean Cyan / Solar Amber / Crimson) =====
  whale_tide: {
    id: 'whale_tide',
    code: 'WT',
    kind: 'core',
    tag: '核心',
    name: '深蓝鲸跃弹',
    short: '鲸跃弹',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.82)',
    desc: '高速连发深海星鲸魔弹，射速极快，最适配并发与追踪构筑。',
    baseDamage: 21,
    cooldown: 0.31,
    speed: 395,
    radius: 8,
    pierce: 0
  },
  moe_lance: {
    id: 'moe_lance',
    code: 'ML',
    kind: 'core',
    tag: '核心',
    name: 'MoE 稀疏贯穿矛',
    short: '贯穿矛',
    color: '#60A5FA',
    glow: 'rgba(96, 165, 250, 0.86)',
    desc: '极速贯穿算力雷枪，天生穿透 3 名敌人并无视 429 盾卫减伤。',
    baseDamage: 35,
    cooldown: 0.46,
    speed: 465,
    radius: 8.5,
    pierce: 3,
    armorPierce: true
  },
  gpu_overheat: {
    id: 'gpu_overheat',
    code: 'GO',
    kind: 'core',
    tag: '核心',
    name: '烧卡爆焰弹',
    short: '烧卡弹',
    color: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.9)',
    desc: '命中引发大范围显存过热爆破，命中冻结目标触发 1.65× 液冷核爆。',
    baseDamage: 46,
    cooldown: 0.58,
    speed: 340,
    radius: 12,
    pierce: 0,
    explodeRadius: 84
  },
  kv_frost: {
    id: 'kv_frost',
    code: 'KF',
    kind: 'core',
    tag: '核心',
    name: 'KV 绝对零度',
    short: 'KV冰晶',
    color: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.86)',
    desc: '爆裂寒霜矩阵，范围冻结减速 52% 并穿透前排，完美衔接烧卡弹。',
    baseDamage: 30,
    cooldown: 0.50,
    speed: 365,
    radius: 10.5,
    pierce: 1,
    chillSec: 2.6,
    explodeRadius: 70
  },
  context_blade: {
    id: 'context_blade',
    code: 'CB',
    kind: 'core',
    tag: '核心',
    name: '128K 回旋星刃',
    short: '回旋刃',
    color: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.88)',
    desc: '巨型旋转上下文数据环刃，在敌群中往返高频切割造成多段暴击。',
    baseDamage: 26,
    cooldown: 0.54,
    speed: 310,
    radius: 13,
    pierce: 7,
    boomerang: true
  },
  r1_beam: {
    id: 'r1_beam',
    code: 'RB',
    kind: 'core',
    tag: '核心',
    name: 'R1 满血激光',
    short: 'R1激光',
    color: '#F43F5E',
    glow: 'rgba(244, 63, 94, 0.94)',
    desc: '瞬发贯穿全屏的高密度推理射线，无视护盾灼烧整条路径上的敌群。',
    baseDamage: 58,
    cooldown: 0.76,
    speed: 0,
    radius: 16,
    pierce: 99,
    armorPierce: true,
    isBeam: true
  },

  // ===== 7 MODIFIER RUNES (Prompt Engineering Modifiers) =====
  batch_multi: {
    id: 'batch_multi',
    code: 'BM',
    kind: 'mod',
    tag: '增幅',
    name: '并发 Batch',
    short: '并发',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.75)',
    desc: '给紧随其后的核心法术增加 +2 发扇形齐射弹道（满星 +4 发）。',
    bonusShots: [2, 3, 4]
  },
  rag_homing: {
    id: 'rag_homing',
    code: 'RH',
    kind: 'mod',
    tag: '增幅',
    name: 'RAG 精准索敌',
    short: '追踪',
    color: '#34D399',
    glow: 'rgba(52, 211, 153, 0.75)',
    desc: '赋予后续弹道强力自动拐弯检索制导，克制闪现幽灵与高速目标。',
    homingTurn: [5.0, 7.6, 11.0]
  },
  distill_split: {
    id: 'distill_split',
    code: 'DS',
    kind: 'mod',
    tag: '增幅',
    name: '模型蒸馏分裂',
    short: '蒸馏',
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.8)',
    desc: '后续弹道命中敌人后蒸馏分裂出 2 枚追踪小模型子星弹（满星 5 枚）。',
    splitCount: [2, 3, 5]
  },
  loop_bounce: {
    id: 'loop_bounce',
    code: 'LB',
    kind: 'mod',
    tag: '增幅',
    name: '递归反射',
    short: '弹射',
    color: '#60A5FA',
    glow: 'rgba(96, 165, 250, 0.8)',
    desc: '后续弹道触碰战场边界或敌人后弹射 +2 次，轻松绕后破盾。',
    bounceCount: [2, 4, 6]
  },
  fp8_rapid: {
    id: 'fp8_rapid',
    code: 'FR',
    kind: 'mod',
    tag: '增幅',
    name: 'FP8 量化加速',
    short: 'FP8速',
    color: '#A3E635',
    glow: 'rgba(163, 230, 53, 0.75)',
    desc: '大幅缩短后续法术冷却 -26%，将普通法杖改造成高射速加特林。',
    cdMult: [0.74, 0.62, 0.5]
  },
  param_giant: {
    id: 'param_giant',
    code: 'PG',
    kind: 'mod',
    tag: '增幅',
    name: '671B 满血巨化',
    short: '671B暴',
    color: '#F43F5E',
    glow: 'rgba(244, 63, 94, 0.8)',
    desc: '弹道体积 +32%、单发伤害 +40%、暴击率 +22%，与 MCP 暴击绝配。',
    dmgMult: [1.4, 1.75, 2.2],
    sizeMult: [1.32, 1.52, 1.72],
    critAdd: [0.22, 0.35, 0.5]
  },
  agent_chain: {
    id: 'agent_chain',
    code: 'AC',
    kind: 'mod',
    tag: '增幅',
    name: '多 Agent 联动',
    short: '感电',
    color: '#818CF8',
    glow: 'rgba(129, 140, 248, 0.8)',
    desc: '命中时额外召唤电弧在附近 2 名敌人间高速弹跳协作输出。',
    chainTargets: [2, 3, 5]
  },

  // ===== 2 TRIGGER CONNECTORS =====
  cot_trigger: {
    id: 'cot_trigger',
    code: 'CT',
    kind: 'trigger',
    tag: '触发',
    triggerMode: 'hit',
    name: '<think> 思维触发',
    short: '思维→',
    color: '#E879F9',
    glow: 'rgba(232, 121, 249, 0.9)',
    desc: '放在两个法术之间：前法术命中时，在落点自动接续释放后方负载法术。',
    payloadDamageMult: [0.6, 0.78, 0.98]
  },
  crit_mcp: {
    id: 'crit_mcp',
    code: 'CM',
    kind: 'trigger',
    tag: '暴触',
    triggerMode: 'crit',
    name: 'MCP 暴击调用',
    short: 'MCP⚡',
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.92)',
    desc: '前法术暴击率 +24%（满星 +45%），暴击瞬间超频调用后方负载法术（0.95×~1.48×倍率）。',
    critBonus: [0.24, 0.34, 0.45],
    payloadDamageMult: [0.95, 1.22, 1.48]
  }
};

const CODE_TO_ID = Object.fromEntries(
  Object.values(RUNE_DEFS).map((d) => [d.code, d.id])
);

export const STARTER_LOADOUTS = [
  {
    id: 'whale_stream',
    title: '鲸跃追踪连射',
    tabTitle: '鲸跃连射',
    accent: '#38BDF8',
    tag: '高射速 · 清杂稳健',
    desc: '开局三连追踪鲸跃弹幕，补蒸馏秒变深海花海。',
    runes: ['batch_multi', 'rag_homing', 'whale_tide']
  },
  {
    id: 'moe_grid',
    title: 'MoE 穿透闪电链',
    tabTitle: 'MoE 闪电链',
    accent: '#60A5FA',
    tag: '破盾贯穿 · 天罚落雷',
    desc: '穿透弹射无视 429 护盾，触发千亿算力天罚。',
    runes: ['loop_bounce', 'agent_chain', 'moe_lance']
  },
  {
    id: 'melt_pipeline',
    title: '液冷爆卡触发',
    tabTitle: '液冷爆卡',
    accent: '#FB923C',
    tag: '思维触发 · 1.65×核爆',
    desc: 'KV 冰晶冻结接续烧卡弹，瞬爆相变冲击核爆。',
    runes: ['kv_frost', 'cot_trigger', 'gpu_overheat']
  }
];

export const SYNERGY_DEFS = [
  {
    id: 'whale_fall',
    name: '开源深海鲸落',
    short: '深海鲸落',
    color: '#38BDF8',
    desc: '每第 6 次施法额外召唤 8 条追踪迷你蓝鲸环扫场。',
    check: (ids) => ids.has('whale_tide') && ids.has('batch_multi') && (ids.has('rag_homing') || ids.has('distill_split'))
  },
  {
    id: 'compute_thunder',
    name: '千亿算力天罚',
    short: '算力天罚',
    color: '#60A5FA',
    desc: '贯穿矛/多 Agent 命中 26% 概率降下深蓝算力光柱轰炸。',
    check: (ids) => ids.has('moe_lance') && (ids.has('agent_chain') || ids.has('loop_bounce'))
  },
  {
    id: 'liquid_melt',
    name: '液冷相变核爆',
    short: '液冷核爆',
    color: '#FB923C',
    desc: '烧卡弹命中冻结敌人触发 1.65× 蓝橙相变冲击核爆。',
    check: (ids) => ids.has('gpu_overheat') && ids.has('kv_frost')
  },
  {
    id: 'cot_engine',
    name: '无限思维永动机',
    short: '思维永动',
    color: '#E879F9',
    desc: '思维/MCP 连锁触发时额外充能奥义，大招循环提速。',
    check: (ids) => (ids.has('cot_trigger') || ids.has('crit_mcp')) && (ids.has('r1_beam') || ids.has('context_blade') || ids.has('gpu_overheat'))
  },
  {
    id: 'overclock_crit',
    name: 'MCP 满血暴走',
    short: '满血暴走',
    color: '#F59E0B',
    desc: '暴击伤害额外 +40%，MCP 暴击触发时附带范围冲击波。',
    check: (ids) => ids.has('crit_mcp') && ids.has('param_giant')
  }
];

export const RELIC_DEFS = [
  { id: 'heal',   name: '结界紧急热修',   desc: '立即恢复 35 点防线耐久，并永久提升最大耐久 +15。' },
  { id: 'slot',   name: '法杖上下文扩容', desc: '推理链槽位永久 +1（上限 10 槽），可串联更长神装链。' },
  { id: 'magnet', name: '全量数据吸附',   desc: '经验晶块吸附半径翻倍，全局暴击伤害 +25%。' },
  { id: 'haste',  name: '极速推演引擎',   desc: '移动速度 +22%，全局法术伤害 +18%。' },
  { id: 'ult',    name: 'R1 算力超频核',  desc: '奥义充能效率 +25%（上限 1.85×），并立即充能 +30%。' },
  {
    id: 'shield_gen',
    icon: 'icon-shield',
    minWave: 8,
    maxLevel: 3,
    name: '403 防火墙发生器',
    desc: 'W.08 起解锁：立刻 +2 层算力护盾（上限提至 3 层，噩梦 2 层），每击杀 35/26/20 怪自动续 1 层盾。'
  }
];

export function detectSynergies(slots) {
  const ids = new Set((slots || []).filter(Boolean).map((r) => r.id));
  return SYNERGY_DEFS.filter((s) => s.check(ids));
}

export function createRune(id, level = 1) {
  return {
    uid: `r_${uidCounter++}`,
    id,
    level: Math.max(1, Math.min(3, level))
  };
}

function emptyModBundle() {
  return {
    extraShots: 0,
    homing: 0,
    split: 0,
    bounce: 0,
    cdMult: 1,
    dmgMult: 1,
    sizeMult: 1.06,
    critChance: 0.14,
    chain: 0
  };
}

function applyModifier(bundle, rune) {
  const def = RUNE_DEFS[rune.id];
  if (!def || def.kind !== 'mod') return;
  const lvIdx = Math.max(0, Math.min(2, (rune.level || 1) - 1));
  if (def.bonusShots) bundle.extraShots += def.bonusShots[lvIdx];
  if (def.homingTurn) bundle.homing += def.homingTurn[lvIdx];
  if (def.splitCount) bundle.split += def.splitCount[lvIdx];
  if (def.bounceCount) bundle.bounce += def.bounceCount[lvIdx];
  if (def.cdMult) bundle.cdMult *= def.cdMult[lvIdx];
  if (def.dmgMult) bundle.dmgMult *= def.dmgMult[lvIdx];
  if (def.sizeMult) bundle.sizeMult *= def.sizeMult[lvIdx];
  if (def.critAdd) bundle.critChance += def.critAdd[lvIdx];
  if (def.chainTargets) bundle.chain += def.chainTargets[lvIdx];
}

/**
 * Compiles ordered wand slots into executable cast nodes AND visual circuit groups
 * for both the interactive Wand Workshop and the Shareable Benchmark Poster.
 */
export function compileWand(slots) {
  const indexed = [];
  (slots || []).forEach((rune, slotIdx) => {
    if (rune && RUNE_DEFS[rune.id]) indexed.push({ rune, slotIdx });
  });

  const rootCasts = [];
  const groups = [];
  let pendingMods = emptyModBundle();
  let pendingModSlots = [];
  let pendingTrigger = null; // { hostNode, hostGroup, triggerRune, triggerSlotIdx, mode, mult }
  let trailingModWarning = false;

  for (const { rune, slotIdx } of indexed) {
    const def = RUNE_DEFS[rune.id];
    if (def.kind === 'mod') {
      applyModifier(pendingMods, rune);
      pendingModSlots.push({ rune, slotIdx });
    } else if (def.kind === 'trigger') {
      const lastCast = pendingTrigger ? pendingTrigger.hostNode : rootCasts[rootCasts.length - 1];
      const lastGroup = pendingTrigger ? pendingTrigger.hostGroup : groups[groups.length - 1];
      if (lastCast) {
        const lvIdx = Math.max(0, Math.min(2, (rune.level || 1) - 1));
        let critTarget = lastCast;
        let walkDepth = 0;
        while ((critTarget.onHit || critTarget.onCrit) && walkDepth < 2) {
          critTarget = critTarget.onHit || critTarget.onCrit;
          walkDepth += 1;
        }
        if (def.critBonus) {
          critTarget.critChance = Math.min(0.95, critTarget.critChance + def.critBonus[lvIdx]);
        }
        pendingTrigger = {
          hostNode: lastCast,
          hostGroup: lastGroup,
          triggerRune: rune,
          triggerSlotIdx: slotIdx,
          mode: def.triggerMode || 'hit',
          mult: def.payloadDamageMult[lvIdx]
        };
      }
    } else if (def.kind === 'core') {
      const lvScale = 1 + (rune.level - 1) * 0.45;
      const node = {
        uid: rune.uid,
        id: rune.id,
        level: rune.level,
        slotIdx,
        def,
        damage: Math.round(def.baseDamage * lvScale * pendingMods.dmgMult),
        cooldown: Math.max(0.18, def.cooldown * pendingMods.cdMult),
        shots: Math.min(11, 1 + pendingMods.extraShots),
        homing: pendingMods.homing,
        split: Math.min(8, pendingMods.split),
        bounce: Math.min(9, pendingMods.bounce),
        sizeMult: Math.min(2.3, pendingMods.sizeMult),
        critChance: Math.min(0.95, pendingMods.critChance),
        chain: Math.min(7, pendingMods.chain),
        onHit: null,
        onCrit: null,
        triggerMode: null,
        timer: 0
      };

      const segment = {
        modSlots: pendingModSlots,
        coreSlot: { rune, slotIdx },
        node,
        linkedVia: null,
        payloads: []
      };

      if (pendingTrigger && pendingTrigger.hostNode) {
        node.damage = Math.max(8, Math.round(node.damage * pendingTrigger.mult));
        node.triggerMode = pendingTrigger.mode;
        const prop = pendingTrigger.mode === 'crit' ? 'onCrit' : 'onHit';
        let tail = pendingTrigger.hostNode;
        let depth = 0;
        while ((tail.onHit || tail.onCrit) && depth < 2) {
          tail = tail.onHit || tail.onCrit;
          depth += 1;
        }
        if (depth < 2 && !tail[prop]) {
          tail[prop] = node;
          segment.linkedVia = {
            triggerRune: pendingTrigger.triggerRune,
            triggerSlotIdx: pendingTrigger.triggerSlotIdx,
            mode: pendingTrigger.mode
          };
          if (pendingTrigger.hostGroup) {
            pendingTrigger.hostGroup.payloads.push(segment);
          }
          pendingTrigger = null;
        } else {
          rootCasts.push(node);
          groups.push(segment);
          pendingTrigger = null;
        }
      } else {
        rootCasts.push(node);
        groups.push(segment);
      }
      pendingMods = emptyModBundle();
      pendingModSlots = [];
    }
  }

  // Fold trailing modifiers cleanly into the last root cast so no rune is wasted
  if (
    pendingMods.extraShots || pendingMods.homing || pendingMods.split ||
    pendingMods.bounce || pendingMods.cdMult !== 1 || pendingMods.dmgMult !== 1 || pendingMods.chain
  ) {
    trailingModWarning = true;
    const last = rootCasts[rootCasts.length - 1];
    if (last) {
      last.shots = Math.min(11, last.shots + pendingMods.extraShots);
      last.homing += pendingMods.homing;
      last.split = Math.min(8, last.split + pendingMods.split);
      last.bounce = Math.min(9, last.bounce + pendingMods.bounce);
      last.chain = Math.min(7, last.chain + pendingMods.chain);
      last.damage = Math.round(last.damage * pendingMods.dmgMult);
      last.cooldown = Math.max(0.11, last.cooldown * pendingMods.cdMult);
      last.sizeMult = Math.min(2.3, last.sizeMult * Math.max(1, pendingMods.sizeMult / 1.06));
      last.critChance = Math.min(0.95, last.critChance + Math.max(0, pendingMods.critChance - 0.14));
    }
  }

  if (rootCasts.length === 0) {
    const def = RUNE_DEFS.whale_tide;
    const fb = {
      uid: 'fallback',
      id: 'whale_tide',
      level: 1,
      slotIdx: 0,
      def,
      damage: Math.round(def.baseDamage * pendingMods.dmgMult),
      cooldown: Math.max(0.14, def.cooldown * pendingMods.cdMult),
      shots: Math.min(9, 1 + pendingMods.extraShots),
      homing: pendingMods.homing,
      split: pendingMods.split,
      bounce: pendingMods.bounce,
      sizeMult: pendingMods.sizeMult,
      critChance: pendingMods.critChance,
      chain: pendingMods.chain,
      onHit: null,
      onCrit: null,
      timer: 0
    };
    rootCasts.push(fb);
  }

  // Consolidate visual spam into lossless concentrated damage so late-game builds stay crisp & punchy!
  const consolidateNode = (n, rhythmScale = 1) => {
    if (!n) return;
    let dmgFactor = rhythmScale;
    // Cap simultaneous shots at 5 (overflow converts losslessly to single-hit damage)
    if (n.shots > 5) {
      dmgFactor *= n.shots / 5;
      n.shots = 5;
    }
    // Floor cooldown at 0.30s (excess attack speed converts losslessly to single-hit damage)
    const targetCd = n.cooldown * rhythmScale;
    if (targetCd < 0.30) {
      dmgFactor *= 0.30 / Math.max(0.08, targetCd);
      n.cooldown = 0.30;
    } else {
      n.cooldown = targetCd;
    }
    // Cap split & bounce visual count at 3 (overflow converts to bonus damage)
    if (n.split > 3) {
      dmgFactor *= 1 + (n.split - 3) * 0.14;
      n.split = 3;
    }
    if (n.bounce > 3) {
      dmgFactor *= 1 + (n.bounce - 3) * 0.12;
      n.bounce = 3;
    }
    n.sizeMult = Math.min(1.48, n.sizeMult || 1);
    n.damage = Math.max(8, Math.round(n.damage * dmgFactor));
    if (n.onHit) consolidateNode(n.onHit, 1);
    if (n.onCrit) consolidateNode(n.onCrit, 1);
  };

  // Multi-core staggered rhythm: when 2+ root cores exist, weave them cleanly instead of firing a chaotic wall at once!
  const coreRhythmScale = rootCasts.length > 1 ? (1 + (rootCasts.length - 1) * 0.16) : 1;
  rootCasts.forEach((c, idx) => {
    consolidateNode(c, coreRhythmScale);
    c.timer = rootCasts.length > 1 ? (idx / rootCasts.length) * Math.min(0.42, c.cooldown * 0.75) : 0;
  });

  const totalDpsEst = rootCasts.reduce((acc, c) => {
    let base = (c.damage * c.shots * (1 + c.critChance * 0.85)) / Math.max(0.12, c.cooldown);
    if (c.onHit) base += (c.onHit.damage * c.onHit.shots * Math.min(2.2, c.shots * 0.65)) / Math.max(0.15, c.cooldown);
    if (c.onCrit) base += (c.onCrit.damage * c.onCrit.shots * c.critChance * Math.min(2.4, c.shots * 0.7)) / Math.max(0.15, c.cooldown);
    return acc + base;
  }, 0);

  return {
    casts: rootCasts,
    groups,
    trailingModWarning,
    estDps: Math.round(totalDpsEst)
  };
}

export function autoOptimizeSlots(slots) {
  const items = slots.filter(Boolean);
  const mods = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'mod');
  const cores = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'core');
  const triggers = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'trigger');

  if (cores.length === 0) return slots;

  const carrierOrder = { whale_tide: 1, moe_lance: 2, kv_frost: 3, context_blade: 4, gpu_overheat: 5, r1_beam: 6 };
  cores.sort((a, b) => (carrierOrder[a.id] || 9) - (carrierOrder[b.id] || 9));

  const out = [];
  if (triggers.length > 0 && cores.length >= 2) {
    const carrierMods = [];
    const payloadMods = [];
    const hasCritTrig = triggers[0].id === 'crit_mcp';
    for (const m of mods) {
      if (['batch_multi', 'rag_homing', 'fp8_rapid', 'loop_bounce'].includes(m.id) || (hasCritTrig && m.id === 'param_giant')) {
        carrierMods.push(m);
      } else {
        payloadMods.push(m);
      }
    }
    out.push(...carrierMods, cores[0], triggers[0], ...payloadMods, cores[cores.length - 1]);
    const used = new Set(out.map((x) => x.uid));
    for (const r of items) {
      if (!used.has(r.uid)) out.push(r);
    }
  } else {
    out.push(...mods, ...cores, ...triggers);
  }

  const result = new Array(slots.length).fill(null);
  out.slice(0, slots.length).forEach((r, i) => { result[i] = r; });
  return result;
}

export function describeWandChain(slots) {
  const valid = (slots || []).filter(Boolean);
  if (!valid.length) return '基础鲸跃弹';
  return valid.map((r) => {
    const def = RUNE_DEFS[r.id];
    const star = r.level > 1 ? `★${r.level}` : '';
    return `${def ? def.short : r.id}${star}`;
  }).join(' → ');
}

export function encodeBuildCode(slots) {
  const valid = (slots || []).filter(Boolean);
  if (!valid.length) return 'DS-WT1';
  const body = valid.slice(0, 10).map((r) => {
    const def = RUNE_DEFS[r.id];
    return `${def ? def.code : 'WT'}${r.level || 1}`;
  }).join('-');
  return `DS-${body}`;
}

export function extractBuildCode(inputStr) {
  const text = String(inputStr || '').trim().toUpperCase();
  if (!text) return '';
  // Match explicit DS-... code anywhere inside pasted share copy (supports full-width colons/spaces/newlines)
  const dsMatch = text.match(/DS\s*[-_：:]\s*([A-Z0-9]+(?:\s*[-_]\s*[A-Z0-9]+)*)/);
  if (dsMatch) {
    const cleaned = dsMatch[1].replace(/\s+/g, '').replace(/_+/g, '-');
    return `DS-${cleaned}`;
  }
  // Fallback: match bare token chains like BM1-RH1-WT2 or BM-RH-WT
  const bareMatch = text.match(/\b([A-Z]{2}[1-3]?(?:[-_\s]+[A-Z]{2}[1-3]?){1,9})\b/);
  if (bareMatch) {
    const cleaned = bareMatch[1].trim().replace(/[\s_]+/g, '-');
    return `DS-${cleaned}`;
  }
  return '';
}

export function decodeBuildCode(codeStr) {
  const extracted = extractBuildCode(codeStr);
  const raw = (extracted || String(codeStr || '').trim().toUpperCase()).replace(/^DS[-:_：]*/, '');
  if (!raw) return null;
  const tokens = raw.split(/[-_\s]+/).filter(Boolean);
  const out = [];
  for (const tk of tokens.slice(0, 10)) {
    const m = tk.match(/^([A-Z]{2})([1-3])?$/);
    if (!m) continue;
    const id = CODE_TO_ID[m[1]];
    if (!id) continue;
    out.push(createRune(id, Number(m[2] || 1)));
  }
  return out.length ? out : null;
}

export function inferBuildArchetype(slots) {
  const valid = (slots || []).filter(Boolean);
  const synergies = detectSynergies(valid);
  const cores = valid.filter((r) => RUNE_DEFS[r.id]?.kind === 'core');
  const triggers = valid.filter((r) => RUNE_DEFS[r.id]?.kind === 'trigger');
  const mods = valid.filter((r) => RUNE_DEFS[r.id]?.kind === 'mod');

  if (synergies.length >= 2) {
    return `${synergies[0].short} × ${synergies[1].short}`;
  }
  if (synergies.length === 1) {
    const suffix = triggers.some((t) => t.id === 'crit_mcp')
      ? 'MCP 暴击构筑'
      : triggers.length > 0
        ? '思维链构筑'
        : '满血构筑';
    return `${synergies[0].name} · ${suffix}`;
  }

  const mainCore = cores[0] ? RUNE_DEFS[cores[0].id] : RUNE_DEFS.whale_tide;
  const modLabel = mods[0] ? RUNE_DEFS[mods[0].id].short : '原生';
  if (triggers.length > 0 && cores.length >= 2) {
    const payCore = RUNE_DEFS[cores[cores.length - 1].id];
    return `${mainCore.short}触发${payCore.short}链`;
  }
  return `${modLabel}${mainCore.short}流`;
}

export function previewUpgradeImpact(choice, currentSlots, backpack = [], extra = {}) {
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
  const owned = [...currentSlots.filter(Boolean), ...backpack.filter(Boolean)];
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

export function getUpgradePoolState({ wave = 1, maxSlots = 6, currentSlots = [], backpack = [], shieldGenLv = 0 } = {}) {
  const allRuneIds = Object.keys(RUNE_DEFS);
  const ownedRunes = [...(currentSlots || []).filter(Boolean), ...(backpack || []).filter(Boolean)];
  const maxedSkillIds = new Set();
  for (const r of ownedRunes) {
    if (r.level >= 3) maxedSkillIds.add(r.id);
  }
  const wandFull = currentSlots.length > 0 && currentSlots.every(Boolean);
  const wandAllMaxed = wandFull && currentSlots.every((r) => r && r.level >= 3);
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
    fullyExhausted
  };
}

export function rollUpgradeChoices({ wave, maxSlots, currentSlots, backpack, shieldGenLv = 0 }) {
  const allRuneIds = Object.keys(RUNE_DEFS);
  const ownedRunes = [...currentSlots.filter(Boolean), ...backpack.filter(Boolean)];
  const ownedIds = new Set(ownedRunes.map((r) => r.id));
  const state = getUpgradePoolState({ wave, maxSlots, currentSlots, backpack, shieldGenLv });
  const { maxedSkillIds, wandFull, wandAllMaxed } = state;

  // Smart ★3 de-duplication: exclude already-★3 skills unless player has literally none left!
  const unmaxedPool = allRuneIds.filter((id) => !maxedSkillIds.has(id));
  const upgradeableOwned = ownedRunes.filter((r) => r.level < 3 && !maxedSkillIds.has(r.id));
  const choices = [];
  const usedKeys = new Set();

  const getAvailableRelics = () => RELIC_DEFS.filter((r) => {
    if (r.minWave && wave < r.minWave) return false;
    if (r.id === 'slot' && maxSlots >= 10) return false;
    if (r.id === 'shield_gen' && shieldGenLv >= (r.maxLevel || 3)) return false;
    return !usedKeys.has(`relic_${r.id}`);
  });

  const pushRelic = (rel) => {
    usedKeys.add(`relic_${rel.id}`);
    const badge = rel.id === 'slot'
      ? '槽位 +1'
      : (rel.id === 'shield_gen' ? (shieldGenLv > 0 ? '护盾提速' : '护盾矩阵') : '圣遗物');
    choices.push({ type: 'relic', relic: rel, badge });
  };

  if (wave >= 2 && !ownedIds.has('cot_trigger') && !ownedIds.has('crit_mcp') && !wandFull && Math.random() < 0.68) {
    const tid = Math.random() < 0.62 ? 'cot_trigger' : 'crit_mcp';
    if (!maxedSkillIds.has(tid)) {
      usedKeys.add(tid);
      choices.push({ type: 'rune', id: tid, level: 1, badge: tid === 'crit_mcp' ? '暴击触发' : '思维链核心' });
    }
  }

  if (wandFull && maxSlots < 10 && Math.random() < (wandAllMaxed ? 0.92 : 0.72)) {
    const slotRelic = RELIC_DEFS.find((r) => r.id === 'slot');
    if (slotRelic) pushRelic(slotRelic);
  }

  if ((wave >= 3 || wandFull) && upgradeableOwned.length > 0 && Math.random() < (wandFull ? 0.85 : 0.48)) {
    const target = upgradeableOwned[Math.floor(Math.random() * upgradeableOwned.length)];
    if (!usedKeys.has(target.id)) {
      usedKeys.add(target.id);
      choices.push({
        type: 'rune',
        id: target.id,
        level: target.level,
        badge: target.level === 2 ? '合成 ★3 满星' : '合成 ★2'
      });
    }
  }

  let guard = 0;
  while (choices.length < 3 && guard < 40) {
    guard += 1;
    const availRelics = getAvailableRelics();
    const availUnmaxedRunes = unmaxedPool.filter((id) => !usedKeys.has(id));
    const relicChance = wandAllMaxed ? 0.76 : (wave >= 9 && shieldGenLv === 0 ? 0.52 : 0.44);
    const mustPickRelic = availUnmaxedRunes.length === 0 && availRelics.length > 0;
    const wantRelic = availRelics.length > 0 && (
      mustPickRelic
      || (wandAllMaxed && choices.length >= 1 && Math.random() < relicChance)
      || (choices.length === 2 && Math.random() < relicChance)
    );

    if (wantRelic) {
      let rel = availRelics[Math.floor(Math.random() * availRelics.length)];
      if (wave >= 9 && shieldGenLv === 0 && availRelics.some((r) => r.id === 'shield_gen') && Math.random() < 0.45) {
        rel = availRelics.find((r) => r.id === 'shield_gen');
      }
      pushRelic(rel);
      continue;
    }

    if (availUnmaxedRunes.length > 0) {
      const id = availUnmaxedRunes[Math.floor(Math.random() * availUnmaxedRunes.length)];
      usedKeys.add(id);
      const def = RUNE_DEFS[id];
      const highRoll = wave >= 5 && Math.random() < (wandAllMaxed ? 0.55 : 0.3) ? 2 : 1;
      const canAutoFuse = ownedRunes.some((r) => r.id === id && r.level === highRoll && r.level < 3);
      const badge = canAutoFuse
        ? (highRoll === 2 ? '合成 ★3 满星' : '合成 ★2')
        : wandFull
          ? '未满星 · 可换装'
          : (ownedIds.has(id) ? '同类强化' : def.tag);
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
