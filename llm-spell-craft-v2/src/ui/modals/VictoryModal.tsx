import React from 'react';
import { getSkinDef } from '@/data/skins';
import { audio } from '@/services/audio/AudioEngine';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';

export const VictoryModal: React.FC = () => {
  const victoryOpen = useGameStore((s) => s.victoryOpen);
  const lastRunEval = useGameStore((s) => s.lastRunEval);
  const lastRunGachaReward = useGameStore((s) => s.lastRunGachaReward);
  const equippedSkin = useGameStore((s) => s.equippedSkin);

  if (!victoryOpen || !lastRunEval) return null;

  const skinDef = getSkinDef(lastRunEval.skin || equippedSkin);
  const rw = lastRunGachaReward;
  const rewardNote =
    rw && (rw.totalTokens > 0 || rw.ticketsFound > 0)
      ? `已落盘 +${rw.totalTokens.toLocaleString()} 算力${rw.ticketsFound > 0 ? ` · +${rw.ticketsFound}券` : ''}，进无尽只赚不亏`
      : '本局通关奖励与高分已自动落盘，进入无尽只赚不亏';

  return (
    <div className="modal-mask" id="victoryModal" role="dialog" aria-modal="true" aria-label="16关通关抉择">
      <div className="modal-box victory-choice-box">
        <div className="vc-aurora" aria-hidden="true" />
        <ArtImage
          slot={skinDef.standing}
          alt={skinDef.name}
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: -14,
            top: 6,
            height: 156,
            width: 'auto',
            objectFit: 'contain',
            opacity: 0.32,
            pointerEvents: 'none',
            zIndex: 0,
            filter: 'drop-shadow(0 0 18px rgba(250, 204, 21, 0.35))',
          }}
        />

        <div className="vc-head">
          <span className="vc-badge">STAGE 16 CLEAR // 算力霸权终结</span>
          <h2 className="vc-title">通关大捷 · B200 女皇已讨伐！</h2>
          <p className="vc-sub" id="vcRewardNote">
            {rewardNote}
          </p>
        </div>

        <div className="vc-stats">
          <div className="vc-stat">
            <span>战绩评级</span>
            <strong className="vc-grade" id="vcGrade">
              {lastRunEval.grade}
            </strong>
          </div>
          <div className="vc-stat">
            <span>本局积分</span>
            <strong className="tabular" id="vcScore">
              {lastRunEval.score.toLocaleString()}
            </strong>
          </div>
          <div className="vc-stat">
            <span>峰值火力</span>
            <strong className="tabular" id="vcDps">
              {lastRunEval.peakDps.toLocaleString()} DPS
            </strong>
          </div>
        </div>

        <div className="vc-stats">
          <div className="vc-stat">
            <span>总击杀数</span>
            <strong className="tabular">{lastRunEval.kills.toLocaleString()}</strong>
          </div>
          <div className="vc-stat">
            <span>擦弹次数</span>
            <strong className="tabular">{lastRunEval.grazeCount.toLocaleString()}</strong>
          </div>
          <div className="vc-stat">
            <span>斩落首领</span>
            <strong className="tabular">{lastRunEval.bossesSlain}/16</strong>
          </div>
        </div>

        <button
          className="btn-endless-hero"
          id="btnVictoryEndless"
          type="button"
          onClick={() => {
            audio.ultimate();
            battleController.enterEndlessMode();
          }}
        >
          <span className="beh-tag">∞ ENDLESS ABYSS · 新征程已开启</span>
          <span className="beh-main">
            <span>踏入无尽深渊 · W.17+</span>
            <span className="beh-arrow">→</span>
          </span>
          <span className="beh-meta">立即回血 +40 · 满星推理链继承 · 继续赚算力冲周榜</span>
        </button>

        <div className="vc-sec-row">
          <button
            className="btn-result-tool gold"
            id="btnVictoryReport"
            type="button"
            onClick={() => {
              audio.uiClick();
              battleController.goToResultScreen();
            }}
          >
            <span>立刻结算战报海报</span>
          </button>
          <button
            className="btn-result-tool"
            id="btnVictoryTitle"
            type="button"
            onClick={() => {
              audio.uiClick();
              battleController.returnToTitle();
            }}
          >
            <span>回标题 / 炼丹</span>
          </button>
        </div>
      </div>
    </div>
  );
};
