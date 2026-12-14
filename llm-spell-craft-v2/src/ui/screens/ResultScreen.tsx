import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PULL_COST } from '@/data/gacha';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { savePosterImage } from '@/services/posterSave';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ResultScreen: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const lastRunResult = useGameStore((s) => s.lastRunResult);
  const lastRunEval = useGameStore((s) => s.lastRunEval);
  const lastRunRankInfo = useGameStore((s) => s.lastRunRankInfo);
  const lastRunGachaReward = useGameStore((s) => s.lastRunGachaReward);
  const lastPosterUrl = useGameStore((s) => s.lastPosterUrl);
  const posterLoading = useGameStore((s) => s.posterLoading);
  const saveRev = useGameStore((s) => s.saveRev);

  const openModal = useGameStore((s) => s.openModal);
  const openGacha = useGameStore((s) => s.openGacha);
  const openPosterSave = useGameStore((s) => s.openPosterSave);
  const showToast = useGameStore((s) => s.showToast);
  const bumpSaveRev = useGameStore((s) => s.bumpSaveRev);

  const screenRef = useRef<HTMLElement>(null);
  const renameRowRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const saveInFlightRef = useRef(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [nameInput, setNameInput] = useState(() => toySDK.getPlayerName());

  useEffect(() => {
    if (screen !== 'result') return;
    setRenameOpen(false);
    setNameInput(toySDK.getPlayerName());
    if (screenRef.current) screenRef.current.scrollTop = 0;
  }, [screen, lastRunEval]);

  const gachaMeta = useMemo(() => {
    void saveRev;
    const g = toySDK.getGacha();
    const totalPullsAvail = (g.tickets || 0) + Math.floor((g.tokens || 0) / PULL_COST);
    return { totalPullsAvail };
  }, [saveRev, screen]);

  if (screen !== 'result' || !lastRunEval) return null;

  const canEndless = Boolean(lastRunResult?.canEndless);
  const ev = lastRunEval;
  const rw = lastRunGachaReward;

  const rwExtras: string[] = [];
  if (rw) {
    if (rw.firstClearTokens > 0) rwExtras.push(`首杀赏 +${rw.firstClearTokens}`);
    if (rw.bonusTokens > 0) rwExtras.push(`外挂加成 +${rw.bonusTokens}`);
    if (rw.ticketsFound > 0) rwExtras.push(`宝箱抽卡券 ×${rw.ticketsFound}`);
  }
  const rgsGainText = rw
    ? rw.totalTokens > 0 || rw.ticketsFound > 0
      ? `+${rw.totalTokens.toLocaleString()} 算力${rw.ticketsFound > 0 ? ` · +${rw.ticketsFound}券` : ''}`
      : '无尽模式结算完成'
    : '+0 算力晶石';
  const rgsSubText = `${rwExtras.length ? `${rwExtras.join(' · ')} | ` : ''}当前余额可抽 ${gachaMeta.totalPullsAvail} 次`;

  const realRankLine =
    lastRunRankInfo && lastRunRankInfo.isReal && lastRunRankInfo.ranked && lastRunRankInfo.rank > 0
      ? `全服第 ${lastRunRankInfo.rank} 名${lastRunRankInfo.percent != null ? ` · 超越 ${lastRunRankInfo.percent}%` : ''}`
      : `击败全球 ${ev.beatPct}% 玩家`;

  const handleEnterEndless = () => {
    audio.ultimate();
    battleController.enterEndlessMode();
  };

  const handleToggleRename = () => {
    audio.uiClick();
    setRenameOpen((prev) => {
      const opening = !prev;
      if (opening) {
        setTimeout(() => {
          renameInputRef.current?.focus();
          renameRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 40);
      }
      return opening;
    });
  };

  const handleApplyRename = async () => {
    audio.uiClick();
    toySDK.setPlayerName(nameInput);
    bumpSaveRev();
    try {
      await battleController.regenerateBattlePoster();
      if (useGameStore.getState().screen === 'result') {
        setRenameOpen(false);
        showToast('已更新署名并重新盖章');
      }
    } catch {
      if (useGameStore.getState().screen === 'result') {
        showToast('战报刷新失败，请稍后重试');
      }
    }
  };

  const handleSavePoster = async () => {
    if (!lastPosterUrl || saveInFlightRef.current) return;
    audio.uiClick();
    saveInFlightRef.current = true;
    try {
      await savePosterImage({
        dataUrl: lastPosterUrl,
        filename: `梁圣驭鲸_狂轰大模型战报_${ev.grade || 'S'}.png`,
        shareTitle: '梁圣驭鲸：大肥鱼狂轰大模型 战报',
        openPosterSave,
        showToast,
      });
    } finally {
      saveInFlightRef.current = false;
    }
  };

  return (
    <section className="result-screen" id="resultScreen" ref={screenRef}>
      <div className="result-panel">
        {/* Top Sticky Violet-Gold Endless Abyss Quick-Entry Banner (only after Stage 16 Victory!) */}
        <div
          className={`result-endless-top${canEndless ? '' : ' hidden'}`}
          id="resultEndlessTopBar"
        >
          <div className="ret-info">
            <div className="ret-title">∞ 无尽深渊 W.17+ 已解锁</div>
            <div className="ret-sub">保留当前满星神装 · 回血 +40 · 继续刷算力冲榜</div>
          </div>
          <button
            className="ret-btn"
            id="btnResultEndlessTop"
            type="button"
            onClick={handleEnterEndless}
          >
            杀入无尽 →
          </button>
        </div>

        {/* Archival Summary Header & Live Metrics */}
        <div className="result-head">
          <div className="result-kicker">
            {ev.victory ? 'VICTORY // 通关归档' : 'BENCHMARK // 战局结算'} · {ev.rarity} ·{' '}
            {ev.stamp}
          </div>
          <h2 className="result-title">
            [{ev.grade}] {ev.title}
          </h2>
          <p className="result-sub">
            {realRankLine} · 用时 {formatDuration(ev.durationSec)}
          </p>
        </div>

        <div className="vc-stats">
          <div className="vc-stat">
            <span>综合积分</span>
            <strong className="tabular">{ev.score.toLocaleString()}</strong>
          </div>
          <div className="vc-stat">
            <span>波次 / 击杀</span>
            <strong className="tabular">
              W.{String(ev.wave).padStart(2, '0')} · {ev.kills}
            </strong>
          </div>
          <div className="vc-stat">
            <span>峰值 / 擦弹</span>
            <strong className="tabular">
              {ev.peakDps} · {ev.grazeCount}
            </strong>
          </div>
        </div>

        {/* High-Res Battle Poster Stage */}
        <div className="poster-stage">
          {lastPosterUrl ? (
            <img
              id="bdPosterImg"
              className="poster-img img-ready"
              src={lastPosterUrl}
              alt="高清实测战报海报"
              onClick={() =>
                openPosterSave({
                  src: lastPosterUrl,
                  tip: '长按 / 右键上方高清战报图即可保存，点击关闭返回',
                })
              }
            />
          ) : (
            <div
              className="poster-img"
              style={{
                minHeight: 360,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                background: 'rgba(10, 17, 34, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                color: '#7DD3FC',
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <span>{posterLoading ? '正在渲染 2K 高清战报海报…' : '战报海报准备中…'}</span>
            </div>
          )}
        </div>
        <div className="poster-tip">长按战报图保存高清原图 · 附带底部 BD 码发评论区抄作业</div>

        <div className="result-deck">
          {/* Tier 1: Compact Post-Run Gacha Harvest Strip */}
          <div
            className={`result-gacha-strip${rw ? '' : ' hidden'}`}
            id="resultGachaStrip"
          >
            <div className="rgs-info">
              <div className="rgs-head">
                <span className="rgs-kicker">炼丹收获</span>
                <strong className="rgs-gain tabular" id="rgsGainText">
                  {rgsGainText}
                </strong>
              </div>
              <div className="rgs-sub" id="rgsSubText">
                {rgsSubText}
              </div>
            </div>
            <button
              className="rgs-btn"
              id="btnResultGoGacha"
              type="button"
              onClick={() => {
                audio.uiClick();
                openGacha('pull');
              }}
            >
              {gachaMeta.totalPullsAvail >= 10 ? '立刻十连 →' : '去炼丹池 →'}
            </button>
          </div>

          {/* Tier 2: Single Clear Primary Action Row */}
          <div
            className={`result-primary-row${canEndless ? ' has-endless' : ''}`}
            id="resultPrimaryRow"
          >
            <button
              className={`btn-result-primary${canEndless ? '' : ' hidden'}`}
              id="btnEnterEndless"
              type="button"
              onClick={handleEnterEndless}
            >
              <span>保留神装 · 无尽深渊</span>
              <span className="btn-arrow">→</span>
            </button>
            <button
              className="btn-result-retry"
              id="btnResultQuickRetry"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.startBattle();
              }}
            >
              {canEndless ? '再来一局' : '再来一局 →'}
            </button>
          </div>

          {/* Tier 3: Uniform Share & Export Row */}
          <div className="result-share-row">
            <button
              className="btn-result-tool"
              id="btnDownloadBD"
              type="button"
              onClick={() => void handleSavePoster()}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>保存高清战报</span>
            </button>
            <button
              className="btn-result-tool"
              id="btnCopyBD"
              type="button"
              onClick={() => {
                audio.uiClick();
                void battleController.copyBattleShareText();
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              <span>复制战绩 / BD码</span>
            </button>
          </div>

          {/* Tier 4: Minimal 3-Item Utility Footer */}
          <div className="result-foot-nav">
            <button
              className={`btn-result-ghost${renameOpen ? ' active' : ''}`}
              id="btnToggleRename"
              type="button"
              onClick={handleToggleRename}
            >
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
              <span>改署名</span>
            </button>
            <button
              className="btn-result-ghost"
              id="btnResultRank"
              type="button"
              onClick={() => {
                audio.uiClick();
                openModal('rank');
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
              <span>排行榜</span>
            </button>
            <button
              className="btn-result-ghost"
              id="btnBackTitle"
              type="button"
              onClick={() => {
                audio.uiClick();
                battleController.returnToTitle();
              }}
            >
              <svg
                viewBox="0 0 24 24"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>回标题</span>
            </button>
          </div>

          {/* Collapsible Inline Rename Drawer */}
          <div
            className={`name-row${renameOpen ? '' : ' hidden'}`}
            id="resultRenameRow"
            ref={renameRowRef}
          >
            <label htmlFor="playerNameInput">署名</label>
            <input
              ref={renameInputRef}
              id="playerNameInput"
              type="text"
              maxLength={14}
              placeholder="输入昵称重新盖章"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleApplyRename();
                }
              }}
            />
            <button
              className="btn-rename-apply"
              id="btnRenamePoster"
              type="button"
              onClick={() => void handleApplyRename()}
            >
              盖章刷新
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
