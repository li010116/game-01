import React, { useRef } from 'react';
import { useGameStore } from '@/store/gameStore';
import { copyTextToClipboard } from '@/services/clipboard';
import { audio } from '@/services/audio/AudioEngine';

export const Toast: React.FC = () => {
  const msg = useGameStore((s) => s.toastMsg);
  const visible = useGameStore((s) => s.toastVisible);
  return <div className={`toast${visible ? '' : ' hidden'}`} id="toast">{msg}</div>;
};

export const PosterSaveOverlay: React.FC = () => {
  const payload = useGameStore((s) => s.posterSave);
  const close = useGameStore((s) => s.closePosterSave);

  if (!payload) return null;

  return (
    <div
      className="poster-save-overlay"
      id="posterSaveOverlay"
      role="dialog"
      aria-modal="true"
      aria-label="保存高清海报"
      onClick={(e) => {
        if (
          e.target === e.currentTarget ||
          (e.target as HTMLElement).classList.contains('pso-stage')
        ) {
          audio.uiClick();
          close();
        }
      }}
    >
      <div className="pso-stage">
        <img className="pso-img is-loaded" id="posterSaveImg" src={payload.src} alt="高清战报海报" />
      </div>
      <div className="pso-bar">
        <span className="pso-tip" id="posterSaveTip">
          {payload.tip || '长按上方高清图片保存至相册，或直接截屏分享'}
        </span>
        <button
          className="nav-btn"
          id="btnClosePosterSave"
          type="button"
          onClick={() => {
            audio.uiClick();
            close();
          }}
        >
          关闭
        </button>
      </div>
    </div>
  );
};

export const CopyTextModal: React.FC = () => {
  const payload = useGameStore((s) => s.copyText);
  const close = useGameStore((s) => s.closeCopyText);
  const showToast = useGameStore((s) => s.showToast);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  if (!payload) return null;

  const handleCopyBdCode = async () => {
    if (!payload.bdCode) return;
    audio.uiClick();
    const ok = await copyTextToClipboard(payload.bdCode);
    showToast(
      ok ? `已单独复制 BD码：${payload.bdCode}` : `请长按上方 BD码复制：${payload.bdCode}`,
      2200,
    );
  };

  return (
    <div
      className="modal-mask"
      id="copyTextModal"
      role="dialog"
      aria-modal="true"
      aria-label="复制战绩与构建码"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-box copy-text-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">CLIPBOARD // 战绩与 BD 码</div>
            <h2 className="modal-title" id="copyTextTitle">{payload.title}</h2>
          </div>
          <button
            className="nav-btn"
            id="btnCloseCopyText"
            type="button"
            onClick={() => {
              audio.uiClick();
              close();
            }}
          >
            关闭
          </button>
        </div>

        {payload.bdCode && (
          <div
            className="copy-bd-pill"
            id="copyBdPill"
            role="button"
            tabIndex={0}
            title="点击单独复制 BD 码"
            onClick={() => void handleCopyBdCode()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                void handleCopyBdCode();
              }
            }}
          >
            <span className="copy-bd-lbl">BD码</span>
            <code className="copy-bd-val" id="copyBdVal">{payload.bdCode}</code>
          </div>
        )}

        <p className="copy-text-tip">点击下方按钮自动复制，或长按文本框「全选 → 复制」：</p>
        <textarea
          ref={textareaRef}
          className="copy-text-area"
          id="copyTextArea"
          readOnly
          rows={7}
          value={payload.text}
        />

        <div className="result-share-row">
          <button
            className="btn-result-tool"
            id="btnCopyTextSelect"
            type="button"
            onClick={() => {
              audio.uiClick();
              const ta = textareaRef.current;
              if (ta) {
                ta.focus();
                ta.select();
                ta.setSelectionRange(0, ta.value.length);
              }
            }}
          >
            全选内容
          </button>
          <button
            className="btn-result-tool gold"
            id="btnCopyTextRetry"
            type="button"
            onClick={async () => {
              audio.uiClick();
              const ok = await copyTextToClipboard(payload.text);
              if (ok) {
                showToast('已成功复制到剪贴板！');
                close();
              } else {
                showToast('当前环境受限，请点击「全选内容」后手动复制');
              }
            }}
          >
            一键复制全部
          </button>
        </div>
      </div>
    </div>
  );
};
