import React from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { getSkinDef } from '@/data/skins';
import { WAVE_CONFIGS } from '@/data/waves';
import { audio } from '@/services/audio/AudioEngine';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { RuneInstance } from '@/types';
import { ArtIcon, ArtImage } from '@/ui/common/ArtImage';

export const DefeatModal: React.FC = () => {
  const defeatOpen = useGameStore((s) => s.defeatOpen);
  const lastRunEval = useGameStore((s) => s.lastRunEval);
  const equippedSkin = useGameStore((s) => s.equippedSkin);
  const wandSlots = useGameStore((s) => s.wandSlots);
  const openModal = useGameStore((s) => s.openModal);

  if (!defeatOpen || !lastRunEval) return null;

  const skinDef = getSkinDef(lastRunEval.skin || equippedSkin);
  const waveIdx = Math.min(WAVE_CONFIGS.length - 1, Math.max(0, lastRunEval.wave - 1));
  const fallbackBoss = WAVE_CONFIGS[waveIdx]?.boss;
  const nemesisSprite = lastRunEval.boss?.sprite || fallbackBoss?.sprite || 'boss-doubao';
  const nemesisLabel = lastRunEval.boss
    ? `${lastRunEval.boss.name} · 残血 ${Math.max(0, Math.round(lastRunEval.boss.pct))}%`
    : fallbackBoss
      ? `${fallbackBoss.short} · 第 ${lastRunEval.wave} 关防线失守`
      : `第 ${lastRunEval.wave} 关防线失守`;

  const activeRunes = wandSlots.filter((r): r is RuneInstance => Boolean(r));

  return (
    <div className="modal-mask defeat-mask" id="defeatModal" role="dialog" aria-modal="true" aria-label="防线失守结算">
      <div className="defeat-stage">
        <ArtImage slot={skinDef.standing} className="defeat-bg-hero" id="defeatHeroImg" alt={skinDef.name} />
        <div className="defeat-vignette" />

        <div className="defeat-panel">
          <div className="defeat-header">
            <div className="defeat-h-left">
              <div className="defeat-kicker" id="defeatEyebrow">
                STAGE {String(lastRunEval.wave).padStart(2, '0')} // 防线失守
              </div>
              <h2 className="defeat-title">PROCESS TERMINATED</h2>
              <div className="defeat-rank-sub" id="defeatRankSub">
                止步第 {lastRunEval.wave} 关 · {lastRunEval.title}
              </div>
            </div>
            <div className="defeat-seal" id="defeatSeal">
              {lastRunEval.grade}
            </div>
          </div>

          <div className="defeat-killer-line">
            <ArtImage slot={nemesisSprite} className="defeat-boss-thumb" id="defeatNemesisImg" alt={nemesisLabel} />
            <div className="defeat-killer-meta">
              <span className="defeat-killer-lbl">致命来源 / BLOCKED BY</span>
              <strong className="defeat-cause-val" id="defeatCause">
                {lastRunEval.source || '敌军突破算力防线'}
              </strong>
              <span className="defeat-nemesis-sub" id="defeatNemesisName">
                {nemesisLabel}
              </span>
            </div>
          </div>

          <div className="defeat-ledger">
            <div className="d-cell">
              <span className="d-k">本局积分</span>
              <strong className="d-v tabular" id="defeatScore">
                {lastRunEval.score.toLocaleString()}
              </strong>
            </div>
            <div className="d-cell">
              <span className="d-k">斩落首领</span>
              <strong className="d-v tabular" id="defeatBosses">
                {lastRunEval.bossesSlain}/16
              </strong>
            </div>
            <div className="d-cell">
              <span className="d-k">擦弹次数</span>
              <strong className="d-v tabular" id="defeatGraze">
                {lastRunEval.grazeCount}
              </strong>
            </div>
            <div className="d-cell">
              <span className="d-k">峰值秒伤</span>
              <strong className="d-v tabular" id="defeatDps">
                {lastRunEval.peakDps.toLocaleString()}
              </strong>
            </div>
          </div>

          <div className="defeat-wand-row">
            <span className="defeat-wand-lbl">终局链</span>
            <div className="defeat-wand-chain" id="defeatWandChain">
              {activeRunes.length > 0 ? (
                activeRunes.map((r) => {
                  const def = RUNE_DEFS[r.id];
                  return (
                    <span key={r.uid} className={`defeat-rune-chip kind-${def.kind}`}>
                      <ArtIcon slot={`icon-${r.id}`} className="defeat-rune-ico" alt={def.short} />
                      <span className="defeat-rune-name">
                        {def.short}
                        {r.level > 1 ? `★${r.level}` : ''}
                      </span>
                    </span>
                  );
                })
              ) : (
                <span style={{ opacity: 0.55, fontSize: 11 }}>原生鲸跃弹</span>
              )}
            </div>
          </div>

          <div className="defeat-actions">
            <button
              className="btn-arcade-retry"
              id="btnDefeatQuickRetry"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.startBattle();
              }}
            >
              再战一局 →
            </button>
            <div className="defeat-sub-btns">
              <button
                className="btn-arcade-sub"
                id="btnDefeatReport"
                type="button"
                onClick={() => {
                  audio.uiClick();
                  battleController.goToResultScreen();
                }}
              >
                查看战报海报
              </button>
              <button
                className="btn-arcade-sub"
                id="btnDefeatRank"
                type="button"
                onClick={() => {
                  audio.uiClick();
                  openModal('rank');
                }}
              >
                排行榜
              </button>
              <button
                className="btn-arcade-sub"
                id="btnDefeatBackTitle"
                type="button"
                onClick={() => {
                  audio.uiClick();
                  battleController.returnToTitle();
                }}
              >
                返回封面
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
