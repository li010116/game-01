import React, { useEffect, useMemo, useState } from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { compileWand, decodeBuildCode, detectSynergies, extractBuildCode } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { RuneId } from '@/types';
import { ArtIcon } from '@/ui/common/ArtImage';

export const ImportCodeModal: React.FC = () => {
  const open = useGameStore((s) => s.importOpen);
  const closeModal = useGameStore((s) => s.closeModal);
  const setCustomStarterRunes = useGameStore((s) => s.setCustomStarterRunes);
  const showToast = useGameStore((s) => s.showToast);

  const [rawInput, setRawInput] = useState('');

  useEffect(() => {
    if (open) {
      setRawInput('');
    }
  }, [open]);

  const preview = useMemo(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;
    const extracted = extractBuildCode(trimmed);
    const decoded = decodeBuildCode(trimmed);
    if (!decoded || decoded.length === 0) {
      return { valid: false as const, extracted };
    }
    const compiled = compileWand(decoded);
    const synergies = detectSynergies(decoded);
    return {
      valid: true as const,
      extracted,
      decoded,
      compiled,
      synergies,
    };
  }, [rawInput]);

  if (!open) return null;

  const handleClose = () => {
    audio.uiClick();
    closeModal('import');
  };

  const handleImportAsStarter = () => {
    const decoded = decodeBuildCode(rawInput);
    if (!decoded || decoded.length === 0) {
      showToast('未识别到有效的 DS- 构建码');
      return;
    }
    const first3 = decoded.slice(0, 3).map((r) => r.id);
    while (first3.length < 3) first3.push('batch_multi');
    if (!first3.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
      const anyCore = decoded.find((r) => RUNE_DEFS[r.id]?.kind === 'core');
      first3[2] = anyCore ? anyCore.id : 'whale_tide';
    }
    audio.uiClick();
    setCustomStarterRunes(first3 as [RuneId, RuneId, RuneId]);
    closeModal('import');
    showToast('已导入为自选初始流派！');
  };

  const handleApplyImport = () => {
    const decoded = decodeBuildCode(rawInput);
    if (!decoded || decoded.length === 0) {
      showToast('请输入有效的 DS- 短码或含短码的分享文案');
      return;
    }
    audio.uiClick();
    closeModal('import');
    battleController.startBattle(decoded);
  };

  return (
    <div
      className="modal-mask"
      id="importModal"
      role="dialog"
      aria-modal="true"
      aria-label="导入他人推理链短码"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box import-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">BUILD CODE // 抄作业模式</div>
            <h2 className="modal-title">导入他人推理链短码</h2>
          </div>
          <button className="nav-btn" id="btnCloseImport" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <p className="import-desc">
          可直接粘贴别人分享的<b>整段战报文案</b>或 <code>DS-...</code> 短码，系统会自动提取有效构建码。
        </p>

        <textarea
          id="importCodeInput"
          className="import-input import-textarea"
          rows={3}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          placeholder="直接粘贴分享文案或短码，例如：DS-BM1-RH1-WT2-CT1-GO2"
        />

        <div className="import-preview" id="importPreview">
          {!preview ? (
            '粘贴分享文案或短码，自动识别并解析词条'
          ) : !preview.valid ? (
            '未识别到有效词条码（可直接粘贴整段战报文案或 DS-... 短码）'
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                {preview.extracted ? `已提取 ${preview.extracted} · ` : ''}
                共 {preview.decoded.length} 枚词条 · 预估{' '}
                <b>{preview.compiled.estDps.toLocaleString()} DPS</b>
              </div>
              <div className="defeat-wand-chain">
                {preview.decoded.map((r) => {
                  const def = RUNE_DEFS[r.id];
                  if (!def) return null;
                  return (
                    <span key={r.uid} className={`defeat-rune-chip kind-${def.kind}`}>
                      <ArtIcon slot={`icon-${r.id}`} className="defeat-rune-ico" alt={def.short} />
                      <span className="defeat-rune-name">
                        {def.short}
                        {r.level > 1 ? `★${r.level}` : ''}
                      </span>
                    </span>
                  );
                })}
              </div>
              {preview.synergies.length > 0 && (
                <div className="ws-synergy-row">
                  {preview.synergies.map((syn) => (
                    <span
                      key={syn.id}
                      className="ws-syn-pill"
                      style={{ borderLeftColor: syn.color }}
                    >
                      共鸣：{syn.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="import-actions">
          <button
            className="btn-sec"
            id="btnImportAsStarter"
            type="button"
            onClick={handleImportAsStarter}
          >
            设为自选起手
          </button>
          <button
            className="btn-arcade-primary"
            id="btnApplyImport"
            type="button"
            onClick={handleApplyImport}
          >
            <span>立即用该配置开战</span>
            <span className="btn-arrow">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImportCodeModal;
