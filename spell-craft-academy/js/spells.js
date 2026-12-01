/**
 * 《魔导拼装：放学后的弹幕无双》Programmable Spell-Chain Registry & Compiler
 * Supports Magicraft-style Wand Chains:
 *   [Modifier(s)] -> [Core Spell] -> ([On-Hit Trigger] -> [Modifier(s)] -> [Payload Core Spell])
 */

let uidCounter = 1;

export const RUNE_DEFS = {
  // ===== CORE SPELLS (Pink / Gold) =====
  sakura_bolt: {
    id: 'sakura_bolt',
    kind: 'core',
    icon: '🌸',
    name: '樱花魔弹',
    short: '樱花弹',
    color: '#FF6B9C',
    glow: 'rgba(255, 107, 156, 0.78)',
    desc: '高速五瓣樱花魔导弹，连射极快，完美适配多重与追踪流。',
    baseDamage: 18,
    cooldown: 0.27,
    speed: 580,
    radius: 8.5,
    pierce: 0
  },
  thunder_lance: {
    id: 'thunder_lance',
    kind: 'core',
    icon: '⚡',
    name: '苍穹雷矛',
    short: '雷矛',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.85)',
    desc: '极速贯穿等离子雷枪，天生穿透 3 名敌人，撕裂整条战线！',
    baseDamage: 32,
    cooldown: 0.44,
    speed: 780,
    radius: 9.5,
    pierce: 3
  },
  flame_orb: {
    id: 'flame_orb',
    kind: 'core',
    icon: '🔥',
    name: '炽焰火球',
    short: '火球',
    color: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.9)',
    desc: '命中爆发大范围炽焰爆破，配合冰霜触发 2 倍融化核爆！',
    baseDamage: 44,
    cooldown: 0.6,
    speed: 420,
    radius: 13,
    pierce: 0,
    explodeRadius: 82
  },
  frost_prism: {
    id: 'frost_prism',
    kind: 'core',
    icon: '❄️',
    name: '冰霜棱镜',
    short: '冰棱镜',
    color: '#67E8F9',
    glow: 'rgba(103, 232, 249, 0.85)',
    desc: '爆裂六芒冰晶风暴，范围冻结减速 52% 并穿透前排！',
    baseDamage: 28,
    cooldown: 0.5,
    speed: 490,
    radius: 11,
    pierce: 1,
    chillSec: 2.5,
    explodeRadius: 68
  },
  star_blade: {
    id: 'star_blade',
    kind: 'core',
    icon: '🌀',
    name: '浮游星刃',
    short: '星刃',
    color: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.9)',
    desc: '巨大旋转星辉回旋刃，在敌群中来回高频切割造成多段暴击。',
    baseDamage: 22,
    cooldown: 0.52,
    speed: 380,
    radius: 15,
    pierce: 7,
    boomerang: true
  },
  prism_beam: {
    id: 'prism_beam',
    kind: 'core',
    icon: '🌈',
    name: '虹光射线',
    short: '虹光炮',
    color: '#F472B6',
    glow: 'rgba(244, 114, 182, 0.95)',
    desc: '瞬发贯穿全屏的三色星辉魔导炮，灼烧路径上所有魔物！',
    baseDamage: 56,
    cooldown: 0.78,
    speed: 0,
    radius: 16,
    pierce: 99,
    isBeam: true
  },

  // ===== MODIFIER RUNES (Cyan / Emerald) =====
  multishot: {
    id: 'multishot',
    kind: 'mod',
    icon: '✖️',
    name: '多重施法',
    short: '多重',
    color: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.75)',
    desc: '给后续法术增加 +2 发扇形齐射弹道（升星最高 +4 发）！',
    bonusShots: [2, 3, 4]
  },
  homing: {
    id: 'homing',
    kind: 'mod',
    icon: '🎯',
    name: '弹道追踪',
    short: '追踪',
    color: '#34D399',
    glow: 'rgba(52, 211, 153, 0.75)',
    desc: '赋予后续弹道强力自动拐弯索敌，发发必中！',
    homingTurn: [4.8, 7.2, 10.5]
  },
  split: {
    id: 'split',
    kind: 'mod',
    icon: '💥',
    name: '命中分裂',
    short: '分裂',
    color: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.8)',
    desc: '后续弹道命中敌人后爆裂出 2 枚微型跟踪子星弹（升星最高 5 枚）！',
    splitCount: [2, 3, 5]
  },
  bounce: {
    id: 'bounce',
    kind: 'mod',
    icon: '🏀',
    name: '结界弹射',
    short: '弹射',
    color: '#60A5FA',
    glow: 'rgba(96, 165, 250, 0.8)',
    desc: '后续弹道碰到结界边缘或敌人后弹射 +2 次！',
    bounceCount: [2, 4, 6]
  },
  rapid: {
    id: 'rapid',
    kind: 'mod',
    icon: '⏩',
    name: '极速咏唱',
    short: '极速',
    color: '#A3E635',
    glow: 'rgba(163, 230, 53, 0.75)',
    desc: '大幅缩短后续法术冷却 -26%，变身弹幕加特林！',
    cdMult: [0.74, 0.62, 0.5]
  },
  giant: {
    id: 'giant',
    kind: 'mod',
    icon: '💎',
    name: '巨型暴击',
    short: '巨暴',
    color: '#F43F5E',
    glow: 'rgba(244, 63, 94, 0.8)',
    desc: '弹道体积 +35%、基础伤害 +40%、暴击率 +22%！',
    dmgMult: [1.4, 1.75, 2.2],
    sizeMult: [1.35, 1.55, 1.75],
    critAdd: [0.22, 0.35, 0.5]
  },
  chain: {
    id: 'chain',
    kind: 'mod',
    icon: '⛓️',
    name: '连锁感电',
    short: '感电',
    color: '#818CF8',
    glow: 'rgba(129, 140, 248, 0.8)',
    desc: '命中时额外放出电弧弹跳至附近 2 名敌人！',
    chainTargets: [2, 3, 5]
  },

  // ===== TRIGGER CONNECTOR (Violet / Gold) =====
  on_hit: {
    id: 'on_hit',
    kind: 'trigger',
    icon: '🔗',
    name: '命中触发',
    short: '触发→',
    color: '#E879F9',
    glow: 'rgba(232, 121, 249, 0.9)',
    desc: '【神技】放在两个法术中间！前一个法术命中时，在落点自动释放后一个法术链！',
    payloadDamageMult: [0.62, 0.82, 1.05]
  }
};

export const STARTER_LOADOUTS = [
  {
    id: 'sakura_homing',
    title: '🌸 樱花追踪连射流',
    tag: '开局三联 · 樱花风暴',
    desc: '【多重+追踪+樱花弹】开局三连追踪樱雨，后期补分裂进化全屏花海！',
    runes: ['multishot', 'homing', 'sakura_bolt']
  },
  {
    id: 'thunder_bounce',
    title: '⚡ 雷矛弹射闪电链',
    tag: '穿透弹射 · 天罚落雷',
    desc: '【弹射+感电+雷矛】雷枪穿透反弹+闪电链，概率召唤天罚落雷！',
    runes: ['bounce', 'chain', 'thunder_lance']
  },
  {
    id: 'flame_multi',
    title: '🔥 冰火连锁融化流',
    tag: '开局触发 · 1.65×融化',
    desc: '【冰棱镜+🔗触发+火球】寒冰冻结前排，命中瞬发火球触发 1.65 倍融化！',
    runes: ['frost_prism', 'on_hit', 'flame_orb']
  }
];

export const SYNERGY_DEFS = [
  {
    id: 'sakura_storm',
    name: '🌸 千本樱·无限花海',
    desc: '每第 6 次施法额外绽放 8 瓣追踪樱花环！',
    check: (ids) => ids.has('sakura_bolt') && ids.has('multishot') && (ids.has('homing') || ids.has('split'))
  },
  {
    id: 'sky_thunder',
    name: '⚡ 天罚雷域',
    desc: '雷矛/感电命中 25% 概率召唤天空天罚光柱轰炸！',
    check: (ids) => ids.has('thunder_lance') && (ids.has('chain') || ids.has('bounce'))
  },
  {
    id: 'elemental_melt',
    name: '🔥❄️ 冰火融化核爆',
    desc: '火球命中冰冻敌人触发 1.65× 紫金融化核爆！',
    check: (ids) => ids.has('flame_orb') && ids.has('frost_prism')
  },
  {
    id: 'arcane_engine',
    name: '🌈 星穹永动机',
    desc: '法术连锁触发时额外充能奥义，大招循环更快！',
    check: (ids) => ids.has('on_hit') && (ids.has('prism_beam') || ids.has('star_blade') || ids.has('flame_orb'))
  }
];

export function detectSynergies(slots) {
  const ids = new Set((slots || []).filter(Boolean).map((r) => r.id));
  return SYNERGY_DEFS.filter((s) => s.check(ids));
}

export const RELIC_DEFS = [
  { id: 'heal', icon: '💖', name: '结界急救修复', desc: '立即恢复 35 点学园结界耐久，并提升最大耐久 +15。' },
  { id: 'slot', icon: '🪄', name: '法杖魔导扩容', desc: '法杖拼装槽位永久 +1（上限 10 槽），可串联更离谱 BD！' },
  { id: 'magnet', icon: '🧲', name: '星辉磁力场', desc: '经验结晶吸附范围翻倍，暴击伤害 +25%。' },
  { id: 'haste', icon: '🪽', name: '疾风魔导靴', desc: '凛移动速度 +22%，全局法术伤害 +18%。' },
  { id: 'ult', icon: '🌟', name: '星穹蓄能核心', desc: '终极奥义「星穹爆发」充能速度 +45% 并立即充能 50%。' }
];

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
    sizeMult: 1.08,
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
 * Compiles ordered wand slots into executable cast nodes.
 * Each cast node may contain a nested `onHit` payload node if linked by `on_hit` trigger!
 */
export function compileWand(slots) {
  const valid = (slots || []).filter(Boolean);
  const rootCasts = [];
  let pendingMods = emptyModBundle();
  let pendingTrigger = null; // { hostNode, mult }
  let trailingModWarning = false;

  for (const rune of valid) {
    const def = RUNE_DEFS[rune.id];
    if (!def) continue;

    if (def.kind === 'mod') {
      applyModifier(pendingMods, rune);
    } else if (def.kind === 'trigger') {
      // Attach trigger to most recently compiled cast (either root or chained)
      const lastCast = pendingTrigger
        ? pendingTrigger.hostNode
        : rootCasts[rootCasts.length - 1];
      if (lastCast) {
        const lvIdx = Math.max(0, Math.min(2, (rune.level || 1) - 1));
        pendingTrigger = {
          hostNode: lastCast,
          mult: def.payloadDamageMult[lvIdx]
        };
      }
    } else if (def.kind === 'core') {
      const lvScale = 1 + (rune.level - 1) * 0.45;
      const node = {
        uid: rune.uid,
        id: rune.id,
        level: rune.level,
        def,
        damage: Math.round(def.baseDamage * lvScale * pendingMods.dmgMult),
        cooldown: Math.max(0.11, def.cooldown * pendingMods.cdMult),
        shots: Math.min(11, 1 + pendingMods.extraShots),
        homing: pendingMods.homing,
        split: Math.min(8, pendingMods.split),
        bounce: Math.min(9, pendingMods.bounce),
        sizeMult: Math.min(2.3, pendingMods.sizeMult),
        critChance: Math.min(0.95, pendingMods.critChance),
        chain: Math.min(7, pendingMods.chain),
        onHit: null,
        timer: 0
      };

      if (pendingTrigger && pendingTrigger.hostNode) {
        node.damage = Math.max(8, Math.round(node.damage * pendingTrigger.mult));
        // Prevent runaway recursion: attach to tail of host chain up to depth 2
        let tail = pendingTrigger.hostNode;
        let depth = 0;
        while (tail.onHit && depth < 2) {
          tail = tail.onHit;
          depth += 1;
        }
        if (depth < 2) {
          tail.onHit = node;
          pendingTrigger = null;
        } else {
          rootCasts.push(node);
          pendingTrigger = null;
        }
      } else {
        rootCasts.push(node);
      }
      pendingMods = emptyModBundle();
    }
  }

  // If player put modifiers after the last core spell, fold them cleanly into the last root cast so NO rune is ever wasted!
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
      last.sizeMult = Math.min(2.3, last.sizeMult * Math.max(1, pendingMods.sizeMult / 1.08));
      last.critChance = Math.min(0.95, last.critChance + Math.max(0, pendingMods.critChance - 0.14));
    }
  }

  // Guarantee fallback cast if wand somehow has zero core spells
  if (rootCasts.length === 0) {
    const def = RUNE_DEFS.sakura_bolt;
    rootCasts.push({
      uid: 'fallback',
      id: 'sakura_bolt',
      level: 1,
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
      timer: 0
    });
  }

  return { casts: rootCasts, trailingModWarning };
}

/**
 * Smart 1-click wand optimizer for casual players:
 * Places strongest modifiers before fast carrier core, links on_hit trigger to heavy AoE payload!
 */
export function autoOptimizeSlots(slots) {
  const items = slots.filter(Boolean);
  const mods = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'mod');
  const cores = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'core');
  const triggers = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'trigger');

  if (cores.length === 0) return slots;

  // Prefer fast carrier first (sakura_bolt / thunder_lance / frost_prism), heavy payload second (flame_orb / prism_beam / star_blade)
  const carrierOrder = { sakura_bolt: 1, thunder_lance: 2, frost_prism: 3, star_blade: 4, flame_orb: 5, prism_beam: 6 };
  cores.sort((a, b) => (carrierOrder[a.id] || 9) - (carrierOrder[b.id] || 9));

  const out = [];
  if (triggers.length > 0 && cores.length >= 2) {
    // Split mods: mobility/count mods to carrier, dmg/split mods to payload
    const carrierMods = [];
    const payloadMods = [];
    for (const m of mods) {
      if (['multishot', 'homing', 'rapid', 'bounce'].includes(m.id)) carrierMods.push(m);
      else payloadMods.push(m);
    }
    out.push(...carrierMods, cores[0], triggers[0], ...payloadMods, cores[cores.length - 1]);
    // Append any remaining cores/triggers
    const used = new Set(out.map((x) => x.uid));
    for (const r of items) {
      if (!used.has(r.uid)) out.push(r);
    }
  } else {
    // Distribute mods evenly before cores (heaviest stack before primary core)
    out.push(...mods, ...cores, ...triggers);
  }

  const result = new Array(slots.length).fill(null);
  out.slice(0, slots.length).forEach((r, i) => { result[i] = r; });
  return result;
}

export function describeWandChain(slots) {
  const valid = slots.filter(Boolean);
  if (!valid.length) return '空法杖（使用基础樱花弹）';
  return valid.map((r) => {
    const def = RUNE_DEFS[r.id];
    const star = r.level > 1 ? `★${r.level}` : '';
    return `${def.icon}${def.short}${star}`;
  }).join(' ➔ ');
}

export function rollUpgradeChoices({ wave, maxSlots, currentSlots, backpack }) {
  const allRuneIds = Object.keys(RUNE_DEFS);
  const ownedRunes = [...currentSlots.filter(Boolean), ...backpack];
  const ownedIds = new Set(ownedRunes.map((r) => r.id));
  const upgradeableOwned = ownedRunes.filter((r) => r.level < 3);
  const wandFull = currentSlots.every(Boolean);
  const choices = [];
  const usedKeys = new Set();

  // Always offer at least 1 strong trigger after wave 1 if missing and wand has space
  const pool = [...allRuneIds];
  if (wave >= 2 && !ownedIds.has('on_hit') && !wandFull && Math.random() < 0.65) {
    usedKeys.add('on_hit');
    choices.push({ type: 'rune', id: 'on_hit', level: 1, badge: '🔗 连锁神技' });
  }

  // When wand is full, prioritize slot expansion + guaranteed auto-fusion star-ups so picked skills ALWAYS activate immediately!
  if (wandFull && maxSlots < 10 && Math.random() < 0.72) {
    const slotRelic = RELIC_DEFS.find((r) => r.id === 'slot');
    if (slotRelic) {
      usedKeys.add('relic_slot');
      choices.push({ type: 'relic', relic: slotRelic, badge: '🪄 急需扩容 +1槽' });
    }
  }

  // From Wave 3+ (or whenever wand is full), offer an auto-fusion star-up rune!
  if ((wave >= 3 || wandFull) && upgradeableOwned.length > 0 && Math.random() < (wandFull ? 0.85 : 0.45)) {
    const target = upgradeableOwned[Math.floor(Math.random() * upgradeableOwned.length)];
    if (!usedKeys.has(target.id)) {
      usedKeys.add(target.id);
      choices.push({
        type: 'rune',
        id: target.id,
        level: target.level,
        badge: target.level === 2 ? '🌟 自动升满 ★3' : '🌟 自动合成 ★2'
      });
    }
  }

  while (choices.length < 3) {
    const pickRelic = choices.length === 2 && Math.random() < 0.44;
    if (pickRelic) {
      const availRelics = RELIC_DEFS.filter((r) => !(r.id === 'slot' && maxSlots >= 10) && !usedKeys.has(`relic_${r.id}`));
      if (availRelics.length) {
        const rel = availRelics[Math.floor(Math.random() * availRelics.length)];
        usedKeys.add(`relic_${rel.id}`);
        choices.push({ type: 'relic', relic: rel, badge: '✨ 魔导圣遗物' });
        continue;
      }
    }
    const id = pool[Math.floor(Math.random() * pool.length)];
    if (usedKeys.has(id)) continue;
    usedKeys.add(id);
    const def = RUNE_DEFS[id];
    const highRoll = wave >= 5 && Math.random() < 0.3 ? 2 : 1;
    const canAutoFuse = ownedRunes.some((r) => r.id === id && r.level === highRoll && r.level < 3);
    const badge = canAutoFuse
      ? (highRoll === 2 ? '🌟 自动升满 ★3' : '🌟 自动合成 ★2')
      : wandFull
        ? '🪄 满槽→选完即换装'
        : (ownedIds.has(id) ? '✨ 同类强化' : (def.kind === 'core' ? '🔮 核心法术' : def.kind === 'mod' ? '⚙️ 增幅符文' : '🔗 触发核心'));
    choices.push({ type: 'rune', id, level: highRoll, badge });
  }
  return choices;
}
