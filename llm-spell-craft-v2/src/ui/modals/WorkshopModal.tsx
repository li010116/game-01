import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { describeWandChain, encodeBuildCode } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import { copyTextToClipboard } from '@/services/clipboard';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { RuneInstance, WandSlot } from '@/types';
import { ArtIcon } from '@/ui/common/ArtImage';

type SlotArea = 'wand' | 'bag';

interface SlotRef {
  area: SlotArea;
  idx: number;
}

interface FusibleItem {
  rune: RuneInstance;
  area: SlotArea;
  idx: number;
}

interface DragState {
  src: SlotRef;
  pointerId: number;
  startX: number;
  startY: number;
  dragged: boolean;
}

function findFusiblePairs(wandSlots: WandSlot[], backpack: RuneInstance[]): Array<[FusibleItem, FusibleItem]> {
  const all: FusibleItem[] = [
    ...wandSlots.flatMap((r, i) => (r ? [{ rune: r, area: 'wand' as const, idx: i }] : [])),
    ...backpack.map((r, i) => ({ rune: r, area: 'bag' as const, idx: i })),
  ];
  const groups = new Map<string, FusibleItem[]>();
  for (const item of all) {
    if (item.rune.level >= 3) continue;
    const key = `${item.rune.id}_${item.rune.level}`;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  const pairs: Array<[FusibleItem, FusibleItem]> = [];
  for (const list of groups.values()) {
    if (list.length >= 2) pairs.push([list[0], list[1]]);
  }
  return pairs;
}

export const WorkshopModal: React.FC = () => {
  const workshopOpen = useGameStore((s) => s.workshopOpen);
  const wandSlots = useGameStore((s) => s.wandSlots);
  const backpack = useGameStore((s) => s.backpack);
  const maxSlots = useGameStore((s) => s.maxSlots);
  const compiledWand = useGameStore((s) => s.compiledWand);
  const activeSynergies = useGameStore((s) => s.activeSynergies);
  const showToast = useGameStore((s) => s.showToast);
  const openCopyText = useGameStore((s) => s.openCopyText);

  const [selectedRef, setSelectedRef] = useState<SlotRef | null>(null);
  const [inspectedRune, setInspectedRune] = useState<RuneInstance | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const lastDragEndAtRef = useRef(0);

  useEffect(() => {
    if (!workshopOpen) {
      setSelectedRef(null);
      setInspectedRune(null);
      setDragOverKey(null);
      dragRef.current = null;
      lastDragEndAtRef.current = 0;
    }
  }, [workshopOpen]);

  const normalizedWandSlots = useMemo<WandSlot[]>(() => {
    const len = Math.max(maxSlots, wandSlots.length);
    return Array.from({ length: len }, (_, i) => wandSlots[i] ?? null);
  }, [maxSlots, wandSlots]);

  const fusiblePairs = useMemo(
    () => findFusiblePairs(normalizedWandSlots, backpack),
    [normalizedWandSlots, backpack]
  );

  if (!workshopOpen) return null;

  const getSlotRune = (ref: SlotRef): RuneInstance | null => {
    return ref.area === 'wand' ? (normalizedWandSlots[ref.idx] ?? null) : (backpack[ref.idx] ?? null);
  };

  const swapOrFuseSlots = (aRef: SlotRef, bRef: SlotRef): void => {
    if (aRef.area === bRef.area && aRef.idx === bRef.idx) return;
    const a = getSlotRune(aRef);
    const b = getSlotRune(bRef);
    if (!a && !b) return;

    const nextWand: WandSlot[] = [...normalizedWandSlots];
    const nextBag: Array<RuneInstance | null> = [...backpack];

    const setAt = (ref: SlotRef, val: RuneInstance | null): void => {
      if (ref.area === 'wand') {
        nextWand[ref.idx] = val;
      } else {
        while (nextBag.length <= ref.idx) nextBag.push(null);
        nextBag[ref.idx] = val;
      }
    };

    // Same-id + same-level fusion into target slot (bRef)
    if (a && b && a.id === b.id && a.level === b.level && a.level < 3) {
      const fused: RuneInstance = { ...b, level: b.level + 1 };
      setAt(bRef, fused);
      setAt(aRef, null);
      const cleanBag = nextBag.filter((r): r is RuneInstance => Boolean(r));
      battleController.applyWandChange(nextWand, cleanBag);
      audio.levelUp();
      setInspectedRune(fused);
      setSelectedRef(null);
      showToast(`合成升星：${RUNE_DEFS[fused.id].name} ★Lv.${fused.level}`);
      return;
    }

    setAt(aRef, b);
    setAt(bRef, a);
    const cleanBag = nextBag.filter((r): r is RuneInstance => Boolean(r));
    battleController.applyWandChange(nextWand, cleanBag);
    audio.uiClick();
    setSelectedRef(null);
    if (a) setInspectedRune(a);
    else if (b) setInspectedRune(b);
  };

  const handleSlotClick = (area: SlotArea, idx: number): void => {
    if (performance.now() - lastDragEndAtRef.current < 160) {
      lastDragEndAtRef.current = 0;
      return;
    }
    const clicked: SlotRef = { area, idx };
    const rune = getSlotRune(clicked);
    if (rune) {
      setInspectedRune(rune);
    }

    if (!selectedRef) {
      if (!rune) return;
      audio.uiClick();
      setSelectedRef(clicked);
      return;
    }

    if (selectedRef.area === area && selectedRef.idx === idx) {
      audio.uiClick();
      setSelectedRef(null);
      return;
    }

    swapOrFuseSlots(selectedRef, clicked);
  };

  const clearDrag = (): void => {
    dragRef.current = null;
    setDragOverKey(null);
  };

  const handlePointerDown = (area: SlotArea, idx: number, e: React.PointerEvent<HTMLButtonElement>): void => {
    const ref: SlotRef = { area, idx };
    if (getSlotRune(ref)) {
      dragRef.current = {
        src: ref,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dragged: false,
      };
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // ignore pointer capture failures on synthetic events
      }
    } else {
      dragRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (!drag.dragged && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 10) {
      drag.dragged = true;
    }
    if (drag.dragged) {
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot') as HTMLElement | null;
      if (under && under.dataset.area && under.dataset.idx !== undefined) {
        const dstArea = under.dataset.area as SlotArea;
        const dstIdx = Number(under.dataset.idx);
        if (dstArea !== drag.src.area || dstIdx !== drag.src.idx) {
          setDragOverKey(`${dstArea}:${dstIdx}`);
          return;
        }
      }
      setDragOverKey(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    const wasDrag = Boolean(drag && drag.dragged && drag.pointerId === e.pointerId);
    const srcRef = drag?.src ?? null;
    clearDrag();

    if (wasDrag && srcRef) {
      lastDragEndAtRef.current = performance.now();
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot') as HTMLElement | null;
      if (under && under.dataset.area && under.dataset.idx !== undefined) {
        const dst: SlotRef = { area: under.dataset.area as SlotArea, idx: Number(under.dataset.idx) };
        if (dst.area !== srcRef.area || dst.idx !== srcRef.idx) {
          swapOrFuseSlots(srcRef, dst);
        }
      }
    }
  };

  const handleLostPointerCapture = (area: SlotArea, idx: number): void => {
    const drag = dragRef.current;
    if (drag && drag.src.area === area && drag.src.idx === idx) {
      clearDrag();
    }
  };

  const handleFuseAll = (): void => {
    if (!fusiblePairs.length) return;
    const [a, b] = fusiblePairs[0];
    const nextWand: WandSlot[] = [...normalizedWandSlots];
    const nextBag: Array<RuneInstance | null> = [...backpack];

    const upgraded: RuneInstance = { ...a.rune, level: a.rune.level + 1 };
    if (a.area === 'wand') nextWand[a.idx] = upgraded;
    else nextBag[a.idx] = upgraded;

    if (b.area === 'wand') nextWand[b.idx] = null;
    else nextBag[b.idx] = null;

    const cleanBag = nextBag.filter((r): r is RuneInstance => Boolean(r));
    battleController.applyWandChange(nextWand, cleanBag);
    audio.levelUp();
    setSelectedRef(null);
    setInspectedRune(upgraded);
    showToast(`合成升星：${RUNE_DEFS[upgraded.id].name} ★Lv.${upgraded.level}`);
  };

  const handleAutoSort = (): void => {
    setSelectedRef(null);
    battleController.optimizeWand();
  };

  const handleCopyBdCode = async (): Promise<void> => {
    audio.uiClick();
    const code = encodeBuildCode(normalizedWandSlots);
    const chainText = describeWandChain(normalizedWandSlots);
    const ok = await copyTextToClipboard(code);
    if (ok) {
      showToast(`已复制 BD 码：${code}`);
    } else {
      openCopyText({
        title: '复制当前推理链 BD 码',
        text: `【梁圣驭鲸：大肥鱼狂轰大模型】当前构筑\nBD码：${code}\n推理链：${chainText}`,
        bdCode: code,
      });
    }
  };

  const handleClose = (): void => {
    audio.uiClick();
    clearDrag();
    setSelectedRef(null);
    battleController.closeWorkshop();
  };

  const bagCount = Math.max(5, backpack.length + 1);
  const inspectedDef = inspectedRune ? RUNE_DEFS[inspectedRune.id] : null;

  return (
    <div className="modal-mask" id="workshopModal" role="dialog" aria-modal="true" aria-label="法杖回路编排">
      <div className="modal-box workshop-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">PIPELINE WORKSHOP // 推理链工坊</div>
            <h2 className="modal-title">法杖回路编排</h2>
          </div>
          <button className="btn-resume-sm" id="btnCloseWorkshop" type="button" onClick={handleClose}>
            完成并返回 →
          </button>
        </div>

        <div className="ws-rule-tip">
          <strong>编排规则</strong>：增幅强化紧随其后的核心法术；<code>思维→</code> 命中触发后法术，
          <code>MCP⚡</code> 暴击超频触发。支持<strong>直接拖拽换位</strong>或点击两格互换（同名同星可直接合成升星）。
        </div>

        {/* Live Compiled Circuit Diagram */}
        <div className="ws-circuit-box">
          <div className="ws-circuit-head">
            <span>实装回路编译结果</span>
            <span className="ws-est-dps tabular" id="wsEstDps">
              理论 {compiledWand.estDps.toLocaleString()} DPS
            </span>
          </div>

          <div className="ws-circuit-groups" id="wsCircuitGroups">
            {compiledWand.groups.length > 0 ? (
              compiledWand.groups.map((grp, gIdx) => {
                const coreDef = RUNE_DEFS[grp.coreSlot.rune.id];
                return (
                  <div key={`${grp.coreSlot.rune.uid}-${gIdx}`} className="ws-group-line">
                    {grp.modSlots.map((m, mIdx) => (
                      <React.Fragment key={`${m.rune.uid}-${mIdx}`}>
                        {mIdx > 0 && <span>+</span>}
                        <span className="ws-g-tag">{RUNE_DEFS[m.rune.id].short}</span>
                      </React.Fragment>
                    ))}
                    {grp.modSlots.length > 0 && <span>→</span>}
                    <strong>{coreDef.short}</strong>
                    {grp.payloads.map((p, pIdx) => {
                      const tLabel = p.linkedVia?.mode === 'crit' ? 'MCP暴触' : '思维触发';
                      const pMods = p.modSlots.map((m) => RUNE_DEFS[m.rune.id].short).join('+');
                      const pCore = RUNE_DEFS[p.coreSlot.rune.id].short;
                      return (
                        <span key={`${p.coreSlot.rune.uid}-${pIdx}`} className="ws-g-tag trig">
                          {tLabel} → {pMods ? `${pMods}+` : ''}
                          {pCore}
                        </span>
                      );
                    })}
                    <span className="ws-g-stat">
                      ×{grp.node.shots} · {grp.node.damage}伤 · {grp.node.cooldown.toFixed(2)}s
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="ws-group-line">默认基础鲸跃弹</div>
            )}
          </div>

          <div className="ws-synergy-row" id="wsSynergyRow">
            {activeSynergies.map((s) => (
              <span key={s.id} className="ws-syn-pill" style={{ borderLeftColor: s.color }}>
                共鸣 · {s.name}
              </span>
            ))}
            {compiledWand.trailingModWarning && (
              <span className="ws-syn-pill" style={{ borderLeftColor: '#F59E0B' }}>
                提示：末尾增幅建议移到核心法术之前
              </span>
            )}
          </div>
        </div>

        <div className="ws-section-head">
          <span>激活槽位（从左到右执行 · {normalizedWandSlots.length}槽）</span>
          <div className="ws-tools">
            {fusiblePairs.length > 0 && (
              <button className="ws-tool-btn gold" id="btnFuseAll" type="button" onClick={handleFuseAll}>
                同名升星 ({fusiblePairs.length})
              </button>
            )}
            <button className="ws-tool-btn" id="btnAutoSort" type="button" onClick={handleAutoSort}>
              一键最优排阵
            </button>
            <button className="ws-tool-btn" id="btnWorkshopCopyBd" type="button" onClick={handleCopyBdCode}>
              复制 BD 码
            </button>
          </div>
        </div>

        <div className="ws-wand-grid" id="wsWandGrid">
          {normalizedWandSlots.map((rune, i) => {
            const isSel = selectedRef?.area === 'wand' && selectedRef.idx === i;
            const isOver = dragOverKey === `wand:${i}`;
            const def = rune ? RUNE_DEFS[rune.id] : null;
            const cls = [
              'ws-slot',
              rune && def ? `filled kind-${def.kind}` : '',
              isSel ? 'selected' : '',
              isOver ? 'drag-over' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={`wand-${i}`}
                className={cls}
                data-area="wand"
                data-idx={i}
                type="button"
                onPointerDown={(e) => handlePointerDown('wand', i, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={clearDrag}
                onLostPointerCapture={() => handleLostPointerCapture('wand', i)}
                onClick={() => handleSlotClick('wand', i)}
              >
                <span className="slot-idx">{String(i + 1).padStart(2, '0')}</span>
                {rune && def ? (
                  <>
                    {rune.level > 1 && <span className="slot-lv">★{rune.level}</span>}
                    <ArtIcon slot={`icon-${rune.id}`} className="slot-ico-img" alt={def.short} />
                    <span className="slot-nm">{def.short}</span>
                  </>
                ) : (
                  <span className="slot-nm" style={{ opacity: 0.4 }}>
                    空槽
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="ws-section-head" style={{ marginTop: 4 }}>
          <span>备用词条背包</span>
          <span className="ws-sel-hint" id="wsSelHint">
            {selectedRef ? '再点目标槽位完成交换 / 合成' : '拖拽或点击两格互换'}
          </span>
        </div>

        <div className="ws-bag-grid" id="wsBagGrid">
          {Array.from({ length: bagCount }, (_, i) => {
            const rune = backpack[i] ?? null;
            const isSel = selectedRef?.area === 'bag' && selectedRef.idx === i;
            const isOver = dragOverKey === `bag:${i}`;
            const def = rune ? RUNE_DEFS[rune.id] : null;
            const cls = [
              'ws-slot',
              rune && def ? `filled kind-${def.kind}` : '',
              isSel ? 'selected' : '',
              isOver ? 'drag-over' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={`bag-${i}`}
                className={cls}
                data-area="bag"
                data-idx={i}
                type="button"
                onPointerDown={(e) => handlePointerDown('bag', i, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={clearDrag}
                onLostPointerCapture={() => handleLostPointerCapture('bag', i)}
                onClick={() => handleSlotClick('bag', i)}
              >
                {rune && def ? (
                  <>
                    {rune.level > 1 && <span className="slot-lv">★{rune.level}</span>}
                    <ArtIcon slot={`icon-${rune.id}`} className="slot-ico-img" alt={def.short} />
                    <span className="slot-nm">{def.short}</span>
                  </>
                ) : (
                  <span className="slot-nm" style={{ opacity: 0.38 }}>
                    卸下
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="ws-inspect" id="wsInspect">
          {inspectedRune && inspectedDef ? (
            <div className="ws-inspect-row">
              <ArtIcon slot={`icon-${inspectedRune.id}`} className="ws-inspect-ico" alt={inspectedDef.name} />
              <div>
                <strong>
                  {inspectedDef.name}（Lv.{inspectedRune.level}）
                </strong>
                <br />
                {inspectedDef.desc}
              </div>
            </div>
          ) : (
            '选中任意词条查看参数详情。'
          )}
        </div>
      </div>
    </div>
  );
};
