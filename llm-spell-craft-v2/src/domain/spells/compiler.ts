import { RUNE_DEFS, SYNERGY_DEFS } from '@/data/runes';
import type {
  CompiledCastNode,
  CompiledGroupSegment,
  CompiledWand,
  RuneId,
  RuneInstance,
  SynergyDef,
  TriggerMode,
  WandSlot,
} from '@/types';

let uidCounter = 1;

export function createRune(id: RuneId, level = 1): RuneInstance {
  return {
    uid: `r_${uidCounter++}`,
    id,
    level: Math.max(1, Math.min(3, level)),
  };
}

export function detectSynergies(slots: Array<{ id: string } | null | undefined> | null | undefined): SynergyDef[] {
  const ids = new Set((slots ?? []).filter(Boolean).map((r) => r!.id));
  return SYNERGY_DEFS.filter((s) => s.check(ids));
}

interface ModBundle {
  extraShots: number;
  homing: number;
  split: number;
  bounce: number;
  cdMult: number;
  dmgMult: number;
  sizeMult: number;
  critChance: number;
  chain: number;
}

function emptyModBundle(): ModBundle {
  return {
    extraShots: 0,
    homing: 0,
    split: 0,
    bounce: 0,
    cdMult: 1,
    dmgMult: 1,
    sizeMult: 1.06,
    critChance: 0.14,
    chain: 0,
  };
}

function applyModifier(bundle: ModBundle, rune: RuneInstance): void {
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

interface PendingTrigger {
  hostNode: CompiledCastNode;
  hostGroup: CompiledGroupSegment | undefined;
  triggerRune: RuneInstance;
  triggerSlotIdx: number;
  mode: TriggerMode;
  mult: number;
}

export function compileWand(slots: WandSlot[] | null | undefined): CompiledWand {
  const indexed: Array<{ rune: RuneInstance; slotIdx: number }> = [];
  (slots ?? []).forEach((rune, slotIdx) => {
    if (rune && RUNE_DEFS[rune.id]) indexed.push({ rune, slotIdx });
  });

  const rootCasts: CompiledCastNode[] = [];
  const groups: CompiledGroupSegment[] = [];
  let pendingMods = emptyModBundle();
  let pendingModSlots: Array<{ rune: RuneInstance; slotIdx: number }> = [];
  let pendingTrigger: PendingTrigger | null = null;
  let trailingModWarning = false;

  for (const { rune, slotIdx } of indexed) {
    const def = RUNE_DEFS[rune.id];
    if (def.kind === 'mod') {
      applyModifier(pendingMods, rune);
      pendingModSlots.push({ rune, slotIdx });
    } else if (def.kind === 'trigger') {
      const lastCast: CompiledCastNode | undefined = pendingTrigger ? pendingTrigger.hostNode : rootCasts[rootCasts.length - 1];
      const lastGroup: CompiledGroupSegment | undefined = pendingTrigger ? pendingTrigger.hostGroup : groups[groups.length - 1];
      if (lastCast) {
        const lvIdx = Math.max(0, Math.min(2, (rune.level || 1) - 1));
        let critTarget: CompiledCastNode = lastCast;
        let walkDepth = 0;
        while ((critTarget.onHit || critTarget.onCrit) && walkDepth < 2) {
          critTarget = (critTarget.onHit ?? critTarget.onCrit)!;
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
          mode: def.triggerMode ?? 'hit',
          mult: def.payloadDamageMult ? def.payloadDamageMult[lvIdx] : 1,
        };
      }
    } else if (def.kind === 'core') {
      const lvScale = 1 + (rune.level - 1) * 0.45;
      const node: CompiledCastNode = {
        uid: rune.uid,
        id: rune.id,
        level: rune.level,
        slotIdx,
        def,
        damage: Math.round((def.baseDamage ?? 20) * lvScale * pendingMods.dmgMult),
        cooldown: Math.max(0.18, (def.cooldown ?? 0.4) * pendingMods.cdMult),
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
        timer: 0,
      };

      const segment: CompiledGroupSegment = {
        modSlots: pendingModSlots,
        coreSlot: { rune, slotIdx },
        node,
        linkedVia: null,
        payloads: [],
      };

      if (pendingTrigger && pendingTrigger.hostNode) {
        node.damage = Math.max(8, Math.round(node.damage * pendingTrigger.mult));
        node.triggerMode = pendingTrigger.mode;
        const prop = pendingTrigger.mode === 'crit' ? 'onCrit' : 'onHit';
        let tail: CompiledCastNode = pendingTrigger.hostNode;
        let depth = 0;
        while ((tail.onHit || tail.onCrit) && depth < 2) {
          tail = (tail.onHit ?? tail.onCrit)!;
          depth += 1;
        }
        if (depth < 2 && !tail[prop]) {
          tail[prop] = node;
          segment.linkedVia = {
            triggerRune: pendingTrigger.triggerRune,
            triggerSlotIdx: pendingTrigger.triggerSlotIdx,
            mode: pendingTrigger.mode,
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
    rootCasts.push({
      uid: 'fallback',
      id: 'whale_tide',
      level: 1,
      slotIdx: 0,
      def,
      damage: Math.round((def.baseDamage ?? 21) * pendingMods.dmgMult),
      cooldown: Math.max(0.14, (def.cooldown ?? 0.31) * pendingMods.cdMult),
      shots: Math.min(9, 1 + pendingMods.extraShots),
      homing: pendingMods.homing,
      split: pendingMods.split,
      bounce: pendingMods.bounce,
      sizeMult: pendingMods.sizeMult,
      critChance: pendingMods.critChance,
      chain: pendingMods.chain,
      onHit: null,
      onCrit: null,
      triggerMode: null,
      timer: 0,
    });
  }

  const consolidateNode = (n: CompiledCastNode | null, rhythmScale = 1): void => {
    if (!n) return;
    let dmgFactor = rhythmScale;
    if (n.shots > 5) {
      dmgFactor *= n.shots / 5;
      n.shots = 5;
    }
    const targetCd = n.cooldown * rhythmScale;
    if (targetCd < 0.3) {
      dmgFactor *= 0.3 / Math.max(0.08, targetCd);
      n.cooldown = 0.3;
    } else {
      n.cooldown = targetCd;
    }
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

  const coreRhythmScale = rootCasts.length > 1 ? 1 + (rootCasts.length - 1) * 0.16 : 1;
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
    estDps: Math.round(totalDpsEst),
  };
}

export function autoOptimizeSlots(slots: WandSlot[]): WandSlot[] {
  const items = slots.filter((r): r is RuneInstance => Boolean(r));
  const mods = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'mod');
  const cores = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'core');
  const triggers = items.filter((r) => RUNE_DEFS[r.id]?.kind === 'trigger');

  if (cores.length === 0) return slots;

  const carrierOrder: Partial<Record<RuneId, number>> = {
    whale_tide: 1,
    moe_lance: 2,
    kv_frost: 3,
    context_blade: 4,
    gpu_overheat: 5,
    r1_beam: 6,
  };
  cores.sort((a, b) => (carrierOrder[a.id] ?? 9) - (carrierOrder[b.id] ?? 9));

  const out: RuneInstance[] = [];
  if (triggers.length > 0 && cores.length >= 2) {
    const carrierMods: RuneInstance[] = [];
    const payloadMods: RuneInstance[] = [];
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

  const result: WandSlot[] = new Array<WandSlot>(slots.length).fill(null);
  out.slice(0, slots.length).forEach((r, i) => {
    result[i] = r;
  });
  return result;
}

export function describeWandChain(slots: WandSlot[] | null | undefined): string {
  const valid = (slots ?? []).filter((r): r is RuneInstance => Boolean(r));
  if (!valid.length) return '基础鲸跃弹';
  return valid
    .map((r) => {
      const def = RUNE_DEFS[r.id];
      const star = r.level > 1 ? `★${r.level}` : '';
      return `${def ? def.short : r.id}${star}`;
    })
    .join(' → ');
}

export function inferBuildArchetype(slots: WandSlot[] | null | undefined): string {
  const valid = (slots ?? []).filter((r): r is RuneInstance => Boolean(r));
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
