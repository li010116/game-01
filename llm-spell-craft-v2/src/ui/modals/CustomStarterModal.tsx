import React, { useEffect, useMemo, useState } from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { compileWand, createRune, describeWandChain, detectSynergies, encodeBuildCode } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import { copyTextToClipboard } from '@/services/clipboard';
import { useGameStore } from '@/store/gameStore';
import type { RuneDef, RuneId, RuneKind } from '@/types';
import { ArtImage } from '@/ui/common/ArtImage';

type FilterKind = 'all' | RuneKind;

const FILTER_TABS: Array<{ id: FilterKind; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'core', label: '核心' },
  { id: 'mod', label: '修饰' },
  { id: 'trigger', label: '触发' },
];

export const CustomStarterModal: React.FC = () => {
  const open = useGameStore((s) => s.customStarterOpen);
  const initialSlot = useGameStore((s) => s.customStarterInitialSlot);
  const savedStarterRunes = useGameStore((s) => s.customStarterRunes);
  const setCustomStarterRunes = useGameStore((s) => s.setCustomStarterRunes);
  const closeModal = useGameStore((s) => s.closeModal);
  const showToast = useGameStore((s) => s.showToast);
  const openCopyText = useGameStore((s) => s.openCopyText);

  const [draft, setDraft] = useState<[RuneId, RuneId, RuneId]>(savedStarterRunes);
  const [editSlot, setEditSlot] = useState<number>(0);
  const [filter, setFilter] = useState<FilterKind>('all');

  useEffect(() => {
    if (open) {
      setDraft([...savedStarterRunes] as [RuneId, RuneId, RuneId]);
      setEditSlot(Math.max(0, Math.min(2, initialSlot || 0)));
    }
  }, [open, initialSlot, savedStarterRunes]);

  const allRunes = useMemo<RuneDef[]>(() => Object.values(RUNE_DEFS), []);

  const poolRunes = useMemo<RuneDef[]>(() => {
    if (filter === 'all') return allRunes;
    return allRunes.filter((r) => r.kind === filter);
  }, [allRunes, filter]);

  const chainPreview = useMemo(() => {
    const runes = draft.map((id) => createRune(id, 1));
    const compiled = compileWand(runes);
    const castCount = compiled.casts.length;
    const avgCd = castCount
      ? (compiled.casts.reduce((sum, c) => sum + (c.cooldown || 0.6), 0) / castCount).toFixed(2)
      : '—';
    const syns = detectSynergies(runes);
    const synNote = syns.length ? ` · 已凑齐「${syns[0].short}」共鸣！` : '';
    return `链路：${describeWandChain(runes)} · ${castCount} 枚核心轮射（均 ${avgCd}s · ${compiled.estDps} DPS）${synNote}`;
  }, [draft]);

  if (!open) return null;

  const currentId = draft[editSlot];

  const handleClose = () => {
    audio.uiClick();
    closeModal('customStarter');
  };

  const handlePickRune = (nextId: RuneId) => {
    const nextDraft = [...draft] as [RuneId, RuneId, RuneId];
    nextDraft[editSlot] = nextId;
    if (!nextDraft.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
      showToast('至少需要保留 1 枚施法核心词条哦', 1800);
      return;
    }
    audio.uiClick();
    setDraft(nextDraft);
    setEditSlot((editSlot + 1) % 3);
  };

  const handleRandom = () => {
    audio.uiClick();
    const cores = allRunes.filter((r) => r.kind === 'core');
    const others = allRunes.filter((r) => r.kind === 'mod' || r.kind === 'trigger');
    const pick = (arr: RuneDef[]): RuneId => arr[Math.floor(Math.random() * arr.length)].id;
    setDraft([pick(others), pick(others), pick(cores)]);
  };

  const handleCopyCode = async () => {
    audio.uiClick();
    const runes = draft.map((id) => createRune(id, 1));
    const code = encodeBuildCode(runes);
    const txt = `《梁圣驭鲸：大肥鱼狂轰大模型》自选起手流派\nBD码：${code}\n起手推理链：${describeWandChain(runes)}`;
    const ok = await copyTextToClipboard(txt);
    if (ok) {
      showToast(`已复制起手 BD 码：${code}`, 2600);
    } else {
      openCopyText({
        title: '复制自选起手 BD 码',
        text: txt,
        bdCode: code,
      });
      showToast('已展开 BD 码，长按或点「全选内容」即可复制', 2400);
    }
  };

  const handleSave = () => {
    if (!draft.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
      showToast('至少需要保留 1 枚施法核心词条哦', 1800);
      return;
    }
    audio.uiClick();
    setCustomStarterRunes([...draft] as [RuneId, RuneId, RuneId]);
    closeModal('customStarter');
    showToast('已保存自选初始流派！');
  };

  return (
    <div
      className="modal-mask"
      id="customStarterModal"
      role="dialog"
      aria-modal="true"
      aria-label="自由搭配 3 枚起手词条"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box custom-starter-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">CUSTOM STARTER // 自选初始推理链</div>
            <h2 className="modal-title">自由搭配 3 枚起手词条</h2>
          </div>
          <button className="nav-btn" id="btnCloseCustomStarter" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="custom-slot-wrap">
          <div className="custom-sec-head">
            <span className="custom-sec-badge">① 起手推理链（左→右生效）</span>
            <span className="custom-sec-tip">至少 1 枚施法核心</span>
          </div>

          <div className="custom-slot-bar" id="customSlotBar">
            {draft.map((id, idx) => {
              const def = RUNE_DEFS[id] || RUNE_DEFS.whale_tide;
              const isAct = editSlot === idx;
              const kindText = def.kind === 'core' ? '核心' : def.kind === 'trigger' ? '触发' : '修饰';
              return (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="custom-slot-arrow">→</span>}
                  <button
                    className={`custom-slot-btn kind-${def.kind}${isAct ? ' active' : ''}`}
                    data-slot={idx}
                    type="button"
                    onClick={() => {
                      audio.uiClick();
                      setEditSlot(idx);
                    }}
                  >
                    {isAct && <span className="custom-slot-editing">修改中</span>}
                    <span>{`0${idx + 1} · ${kindText}`}</span>
                    <ArtImage slot={`icon-${def.id}`} alt={def.short} decoding="async" />
                    <strong>{def.short}</strong>
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className="custom-chain-live" id="customChainLive">
            {chainPreview}
          </div>
        </div>

        <div className="custom-pool-wrap">
          <div className="custom-sec-head">
            <span className="custom-sec-badge pool">② 可选词条库</span>
            <div className="custom-filter-tabs" id="customFilterTabs">
              {FILTER_TABS.map((t) => (
                <button
                  key={t.id}
                  className={`custom-filter-tab${filter === t.id ? ' active' : ''}`}
                  data-kind={t.id}
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setFilter(t.id);
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="custom-rune-pool" id="customRunePool">
            {poolRunes.map((def) => {
              const kindLabel =
                def.kind === 'core' ? '施法核心' : def.kind === 'trigger' ? '触发连接' : '弹道修饰';
              const statTag =
                def.kind === 'core' ? `伤${def.baseDamage ?? 0} · ${def.cooldown ?? 0}s` : kindLabel;
              return (
                <button
                  key={def.id}
                  className={`custom-pool-btn kind-${def.kind}${def.id === currentId ? ' selected' : ''}`}
                  data-rune={def.id}
                  type="button"
                  onClick={() => handlePickRune(def.id)}
                >
                  <div className="custom-pool-head">
                    <ArtImage slot={`icon-${def.id}`} alt={def.short} decoding="async" />
                    <div className="custom-pool-meta">
                      <strong>{def.short}</strong>
                      <span className="custom-pool-kind">{statTag}</span>
                    </div>
                  </div>
                  <p className="custom-pool-desc">{def.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="custom-foot-actions">
          <button
            className="btn-sec"
            id="btnRandomCustomStarter"
            type="button"
            onClick={handleRandom}
          >
            🎲 随机搭配
          </button>
          <button
            className="btn-sec"
            id="btnCopyCustomCode"
            type="button"
            onClick={() => {
              void handleCopyCode();
            }}
          >
            复制 BD 码
          </button>
          <button
            className="btn-arcade-primary"
            id="btnSaveCustomStarter"
            type="button"
            onClick={handleSave}
          >
            <span>保存并使用</span>
            <span className="btn-arrow">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomStarterModal;
