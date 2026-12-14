import React, { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK, type LeaderboardRankEntry } from '@/services/platform/ToySdkAdapter';
import { useGameStore } from '@/store/gameStore';
import type { MyRankInfo } from '@/types';

export const RankModal: React.FC = () => {
  const open = useGameStore((s) => s.rankOpen);
  const closeModal = useGameStore((s) => s.closeModal);
  const showToast = useGameStore((s) => s.showToast);
  const saveRev = useGameStore((s) => s.saveRev);

  const [loading, setLoading] = useState(false);
  const [isMock, setIsMock] = useState(toySDK.isMock);
  const [items, setItems] = useState<LeaderboardRankEntry[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [myRank, setMyRank] = useState<MyRankInfo | null>(toySDK.myRankCache);

  const reqSeqRef = useRef(0);

  const loadLeaderboard = useCallback(
    async (manual: boolean) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      setStatusMsg(manual ? '正在刷新全站周榜…' : '正在同步算力周榜…');
      try {
        const res = await toySDK.fetchLeaderboard({ manual });
        if (seq !== reqSeqRef.current) return;

        if (res.cooldownSec) {
          showToast(`榜单冷却中，请 ${res.cooldownSec} 秒后再刷新`);
        }

        setIsMock(Boolean(res.isMock));
        setItems(res.items || []);

        if (res.message) {
          setStatusMsg(res.message);
        } else if (res.cooldownSec) {
          setStatusMsg(`榜单刷新冷却中（${res.cooldownSec}s），当前展示缓存周榜。`);
        } else {
          setStatusMsg('');
        }

        let resolvedMyRank: MyRankInfo | null = res.myRank ?? toySDK.myRankCache ?? null;
        if (!resolvedMyRank && !res.isMock) {
          const myRes = await toySDK.fetchMyRank({ force: false });
          if (seq !== reqSeqRef.current) return;
          if (myRes.isReal) {
            resolvedMyRank = myRes;
          }
        }
        setMyRank(resolvedMyRank);
      } catch {
        if (seq !== reqSeqRef.current) return;
        setStatusMsg('榜单加载失败，请稍后点击刷新重试。');
      } finally {
        if (seq === reqSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!open) {
      reqSeqRef.current += 1;
      return;
    }
    void loadLeaderboard(false);
  }, [open, loadLeaderboard]);

  if (!open) return null;

  // Read live best score/wave (re-evaluates when saveRev changes)
  void saveRev;
  const bestScore = toySDK.saveData.bestScore || 0;
  const bestWave = toySDK.saveData.bestWave || 0;

  const sourceNote = isMock
    ? '本地模拟周榜（上架 B 站自动切全站榜）'
    : 'Bilibili Toy 全站高分周榜 · 60s 缓存';

  const rankPrefix =
    myRank && myRank.isReal && myRank.ranked && myRank.rank > 0
      ? `全服第 ${myRank.rank} 名${myRank.percent != null ? `（超越 ${myRank.percent}%）` : ''} · `
      : '';

  const myFootText =
    bestScore > 0
      ? `${rankPrefix}个人最高记录：${bestScore.toLocaleString()}（最高 W.${bestWave}）`
      : rankPrefix
        ? rankPrefix.replace(/ · $/, '')
        : '完成一局即可记录个人最高分';

  const handleClose = () => {
    audio.uiClick();
    closeModal('rank');
  };

  return (
    <div
      className="modal-mask"
      id="rankModal"
      role="dialog"
      aria-modal="true"
      aria-label="大肥鱼高分排行"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box rank-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">HALL OF FAME // 算力周榜</div>
            <h2 className="modal-title">大肥鱼高分排行</h2>
          </div>
          <button className="nav-btn" id="btnCloseRank" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="rank-meta">
          <span id="rankSourceNote">{sourceNote}</span>
          <button
            className="ws-tool-btn"
            id="btnRefreshRank"
            type="button"
            disabled={loading}
            onClick={() => {
              audio.uiClick();
              void loadLeaderboard(true);
            }}
          >
            {loading ? '同步中…' : '刷新'}
          </button>
        </div>

        <div className={`rank-status${statusMsg ? '' : ' hidden'}`} id="rankStatus">
          {statusMsg}
        </div>

        <div className="rank-list" id="rankList">
          {items.map((it, idx) => {
            const waveStr = it.wave && it.wave !== '-' && String(it.wave) !== '0' ? ` · W.${it.wave}` : '';
            const buildText = it.build || (isMock ? '开源推理链' : 'B站全服实时高分');
            return (
              <div key={`${it.rank}-${it.name}-${idx}`} className={`rank-item${it.isMe ? ' me' : ''}`}>
                <span className="rank-num">{it.rank}</span>
                <div className="rank-info">
                  <div className="rank-name">
                    {it.name}
                    {it.isMe ? ' (我)' : ''}
                    {waveStr}
                  </div>
                  <div className="rank-build">{buildText}</div>
                </div>
                <span className="rank-score tabular">{Number(it.score).toLocaleString()}</span>
              </div>
            );
          })}
        </div>

        <div className="rank-my-foot" id="rankMyFoot">
          {myFootText}
        </div>
      </div>
    </div>
  );
};

export default RankModal;
