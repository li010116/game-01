import React, { useEffect, useRef } from 'react';
import { renderGachaPosterDataURL } from '@/canvas/GachaPosterRenderer';
import { TRANSPARENT_PIXEL } from '@/services/art/ArtManager';
import { audio } from '@/services/audio/AudioEngine';
import { copyTextToClipboard } from '@/services/clipboard';
import { savePosterImage } from '@/services/posterSave';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { useGameStore } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return Promise.race([
    Promise.resolve(promise).catch(() => fallback),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export const GachaPosterModal: React.FC = () => {
  const gachaPosterOpen = useGameStore((s) => s.gachaPosterOpen);
  const lastGachaOutcome = useGameStore((s) => s.lastGachaOutcome);
  const selectedRevealIdx = useGameStore((s) => s.selectedRevealIdx);
  const lastGachaPosterUrl = useGameStore((s) => s.lastGachaPosterUrl);

  const closeModal = useGameStore((s) => s.closeModal);
  const setSelectedRevealIdx = useGameStore((s) => s.setSelectedRevealIdx);
  const setLastGachaPosterUrl = useGameStore((s) => s.setLastGachaPosterUrl);
  const openPosterSave = useGameStore((s) => s.openPosterSave);
  const openCopyText = useGameStore((s) => s.openCopyText);
  const showToast = useGameStore((s) => s.showToast);

  const renderSeqRef = useRef(0);
  const wasOpenRef = useRef(false);

  // Re-render poster whenever modal opens, outcome changes, or featured card index changes
  useEffect(() => {
    if (!gachaPosterOpen || !lastGachaOutcome) {
      wasOpenRef.current = false;
      return;
    }

    const isInitialOpen = !wasOpenRef.current;
    wasOpenRef.current = true;
    const seq = ++renderSeqRef.current;
    const isSingle = (lastGachaOutcome.results || []).length === 1;

    if (isInitialOpen && !useGameStore.getState().lastGachaPosterUrl) {
      showToast(isSingle ? '正在渲染高清单抽出货图…' : '正在渲染高清十连晒卡战报…', 1400);
    }

    let cancelled = false;
    (async () => {
      try {
        const profile = toySDK.getUserProfile();
        const url = await withTimeout(
          renderGachaPosterDataURL(lastGachaOutcome, profile, toySDK.getGacha(), {
            featuredIndex: selectedRevealIdx,
          }),
          8000,
          '',
        );
        if (cancelled || seq !== renderSeqRef.current) return;
        if (url) {
          setLastGachaPosterUrl(url);
        } else {
          showToast('晒卡图生成超时，请关闭后重试');
        }
      } catch {
        if (!cancelled && seq === renderSeqRef.current) {
          showToast('晒卡图生成失败，请重试');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [gachaPosterOpen, lastGachaOutcome, selectedRevealIdx, setLastGachaPosterUrl, showToast]);

  if (!gachaPosterOpen || !lastGachaOutcome) return null;

  const results = lastGachaOutcome.results || [];
  const isSingle = results.length === 1;
  const safeIdx =
    selectedRevealIdx >= 0 && selectedRevealIdx < results.length ? selectedRevealIdx : 0;

  const handleClose = () => {
    audio.uiClick();
    closeModal('gachaPoster');
  };

  const handleCopyText = async () => {
    audio.uiClick();
    const urList = results.filter((r) => r.rarity === 'UR').map((r) => r.card.short);
    const ssrList = results.filter((r) => r.rarity === 'SSR').map((r) => r.card.short);
    const summary = urList.length
      ? `${isSingle ? '单抽奇迹！' : ''}虹彩 UR 降临：${urList.join('、')}${ssrList.length ? ` + SSR ${ssrList.join('、')}` : ''}！`
      : ssrList.length
        ? `${isSingle ? '单抽出金！' : ''}鎏金出货：${ssrList.join('、')}！`
        : isSingle
          ? `单抽收获 ${results[0]?.rarity || 'R'}「${results[0]?.card?.short || ''}」，保底正在路上！`
          : '十连保底紫气东来，下次必出虹彩 B200！';

    const txt = `《梁圣驭鲸：大肥鱼狂轰大模型》炼丹${isSingle ? '单抽' : '十连'}战报\n${summary}\n卡池：${lastGachaOutcome.banner.name} | 累计 ${toySDK.getGacha().totalPulls} 抽\n#梁圣驭鲸 #大肥鱼 #大模型炼丹抽卡 #BilibiliToy`;

    const ok = await copyTextToClipboard(txt);
    if (ok) {
      showToast(isSingle ? '已复制单抽欧气文案！' : '已复制十连欧气战报文案！', 2600);
    } else {
      openCopyText({
        title: isSingle ? '复制单抽欧气文案' : '复制十连欧气文案',
        text: txt,
      });
      showToast('已展开战报文案，长按或点「全选」即可复制', 2400);
    }
  };

  const handleDownloadPoster = async () => {
    if (!lastGachaPosterUrl) return;
    audio.uiClick();
    const heroName = results[safeIdx]?.card?.short || lastGachaOutcome.bestRarity || 'SSR';
    const filename = `梁圣驭鲸_炼丹${isSingle ? '单抽' : '十连'}战报_${heroName}.png`;
    const shareTitle = `梁圣驭鲸 · 炼丹${isSingle ? '单抽' : '十连'}战报`;
    await savePosterImage({
      dataUrl: lastGachaPosterUrl,
      filename,
      shareTitle,
      openPosterSave,
      showToast,
    });
  };

  return (
    <div
      className="modal-mask"
      id="gachaPosterModal"
      role="dialog"
      aria-modal="true"
      aria-label={isSingle ? '单抽出货长图' : '十连晒卡长图'}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box gacha-poster-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">LUCK REPORT // 欧气战报</div>
            <h2 className="modal-title" id="gachaPosterTitle">
              {isSingle ? '单抽出货长图' : '十连晒卡长图'}
            </h2>
          </div>
          <button
            className="nav-btn"
            id="btnCloseGachaPoster"
            type="button"
            onClick={handleClose}
          >
            关闭
          </button>
        </div>

        <div className="gp-img-stage">
          <img
            id="gachaPosterImg"
            className="gacha-poster-img"
            src={lastGachaPosterUrl || TRANSPARENT_PIXEL}
            alt={isSingle ? '单抽出货长图' : '十连晒卡长图'}
            onClick={() => {
              if (!lastGachaPosterUrl) return;
              openPosterSave({
                src: lastGachaPosterUrl,
                tip: '长按 / 右键上方高清晒卡图即可保存，点击关闭返回',
              });
            }}
          />
        </div>

        {!isSingle && results.length > 1 && (
          <div className="gp-picker" id="gachaPosterPicker">
            {results.map((rec, idx) => (
              <button
                key={`${idx}-${rec.id}`}
                className={`gp-pick-btn r-${rec.rarity}${idx === safeIdx ? ' active' : ''}`}
                data-idx={idx}
                type="button"
                title={`切换 C 位：${rec.card.name}`}
                onClick={() => {
                  if (idx === safeIdx) return;
                  audio.uiClick();
                  setSelectedRevealIdx(idx);
                }}
              >
                <ArtImage slot={rec.card.thumb || rec.card.art} alt={rec.card.short} />
              </button>
            ))}
          </div>
        )}

        <div className="gp-tip">
          {isSingle
            ? '点击下方按钮一键保存高清晒卡图，点击预览图可全屏放大保存！'
            : '点击下方按钮一键保存高清晒卡图，点击上方小头像可随时换 C 位主角！'}
        </div>

        <div className="result-share-row">
          <button
            className="btn-result-tool"
            id="btnCopyGachaText"
            type="button"
            onClick={() => void handleCopyText()}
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
            <span>复制欧气文案</span>
          </button>

          <button
            className="btn-result-tool gold"
            id="btnDownloadGachaPoster"
            type="button"
            onClick={() => void handleDownloadPoster()}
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
            <span>保存高清长图</span>
          </button>
        </div>
      </div>
    </div>
  );
};
