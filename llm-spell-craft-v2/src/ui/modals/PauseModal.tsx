import React from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { getUpgradePoolState } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { RuneInstance } from '@/types';
import { ArtIcon } from '@/ui/common/ArtImage';

export const PauseModal: React.FC = () => {
  const pauseOpen = useGameStore((s) => s.pauseOpen);
  const hud = useGameStore((s) => s.hud);
  const wandSlots = useGameStore((s) => s.wandSlots);
  const backpack = useGameStore((s) => s.backpack);
  const maxSlots = useGameStore((s) => s.maxSlots);
  const muted = useGameStore((s) => s.muted);
  const clarityMode = useGameStore((s) => s.clarityMode);
  const autoConvertUpgrades = useGameStore((s) => s.autoConvertUpgrades);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const setAutoConvertUpgrades = useGameStore((s) => s.setAutoConvertUpgrades);
  const showToast = useGameStore((s) => s.showToast);
  const openModal = useGameStore((s) => s.openModal);

  if (!pauseOpen) return null;

  const engine = battleController.getEngine();
  const wave = engine?.wave ?? hud?.wave ?? 1;
  const level = engine?.level ?? hud?.level ?? 1;
  const score = engine?.score ?? hud?.score ?? 0;
  const peakDps = Math.round(engine?.peakDps ?? hud?.dps ?? 0);
  const shieldGenLv = engine?.shieldGenLv ?? hud?.shieldGenLv ?? 0;

  const poolState = getUpgradePoolState({
    wave,
    maxSlots,
    currentSlots: wandSlots,
    backpack,
    shieldGenLv,
  });
  const showAutoConvert = autoConvertUpgrades || poolState.wandAllMaxed;

  const activeRunes = wandSlots.filter((r): r is RuneInstance => Boolean(r));

  const handleToggleAutoConvert = (): void => {
    audio.uiClick();
    const next = !autoConvertUpgrades;
    setAutoConvertUpgrades(next);
    showToast(
      next
        ? '已开启满星自动转化（免弹窗）'
        : '已关闭自动转化，下次升级/宝箱将恢复选卡',
      2200
    );
  };

  return (
    <div className="modal-mask" id="pauseModal" role="dialog" aria-modal="true" aria-label="战斗暂停">
      <div className="modal-box pause-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">SYSTEM PAUSED // 算力挂起</div>
            <h2 className="modal-title">战斗暂停</h2>
          </div>
        </div>

        <div className="pause-stats" id="pauseStats">
          <div className="pause-stat-cell">
            <b>W.{String(wave).padStart(2, '0')}</b>
            <span>当前波次</span>
          </div>
          <div className="pause-stat-cell">
            <b>LV.{level}</b>
            <span>算力等级</span>
          </div>
          <div className="pause-stat-cell">
            <b>{score.toLocaleString()}</b>
            <span>当前积分</span>
          </div>
          <div className="pause-stat-cell">
            <b>{peakDps.toLocaleString()}</b>
            <span>峰值 DPS</span>
          </div>
        </div>

        <div className="pause-chain-wrap">
          <div className="pause-chain-lbl">当前推理链</div>
          <div className="defeat-chain defeat-wand-chain" id="pauseWandChain">
            {activeRunes.length > 0 ? (
              activeRunes.map((rune) => {
                const def = RUNE_DEFS[rune.id];
                return (
                  <span key={rune.uid} className={`defeat-rune-chip kind-${def.kind}`}>
                    <ArtIcon slot={`icon-${rune.id}`} className="defeat-rune-ico" alt={def.short} />
                    <span className="defeat-rune-name">
                      {def.short}
                      {rune.level > 1 ? `★${rune.level}` : ''}
                    </span>
                  </span>
                );
              })
            ) : (
              <span style={{ opacity: 0.5, fontSize: 11 }}>原生鲸跃弹</span>
            )}
          </div>
        </div>

        <div className="pause-actions">
          <button
            className="btn-arcade-primary"
            id="btnPauseResume"
            type="button"
            onClick={() => {
              audio.uiClick();
              battleController.togglePause(false);
            }}
          >
            <span>继续战斗（附带 1.25s 护盾）</span>
            <span className="btn-arrow">→</span>
          </button>

          <div className="pause-btn-row three">
            <button
              className="btn-sec"
              id="btnPauseWorkshop"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.openWorkshop(false);
              }}
            >
              推理链工坊
            </button>
            <button
              className="btn-sec"
              id="btnPauseMute"
              type="button"
              onClick={() => {
                toggleMute();
              }}
            >
              {muted ? '音效：关' : '音效：开'}
            </button>
            <button
              className="btn-sec"
              id="btnPauseClarity"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.toggleClarity();
              }}
            >
              {clarityMode ? '清屏：开' : '清屏：关'}
            </button>
          </div>

          <div className="pause-btn-row three">
            <button
              className="btn-sec"
              id="btnPauseCodex"
              type="button"
              onClick={() => {
                audio.uiClick();
                openModal('codex');
              }}
            >
              全图鉴
            </button>
            <button
              className="btn-sec"
              id="btnPauseGuide"
              type="button"
              onClick={() => {
                audio.uiClick();
                openModal('guide');
              }}
            >
              玩法说明
            </button>
            <button
              className="btn-sec"
              id="btnPauseRetry"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.startBattle();
              }}
            >
              重新开始
            </button>
          </div>

          {showAutoConvert && (
            <button
              className={`btn-auto-convert-toggle${autoConvertUpgrades ? ' active' : ''}`}
              id="btnPauseAutoConvert"
              type="button"
              aria-pressed={autoConvertUpgrades}
              onClick={handleToggleAutoConvert}
            >
              {autoConvertUpgrades
                ? '☑ 满星自动转化补给：已开启（点此关闭恢复选卡）'
                : '☐ 满星自动转化补给：已关闭（点此开启免弹窗）'}
            </button>
          )}

          <button
            className="btn-outline-sm danger"
            id="btnPauseBackTitle"
            type="button"
            onClick={() => {
              audio.uiClick();
              battleController.returnToTitle();
            }}
          >
            放弃并返回封面
          </button>
        </div>
      </div>
    </div>
  );
};
