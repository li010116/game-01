import React from 'react';
import { audio } from '@/services/audio/AudioEngine';
import { useGameStore, type RewardThanksPayload } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';

type ExtendedRewardThanksPayload = RewardThanksPayload & {
  amountText?: string;
  tokenText?: string;
};

export const RewardThanksModal: React.FC = () => {
  const payload = useGameStore((s) => s.rewardThanks);
  const closeRewardThanks = useGameStore((s) => s.closeRewardThanks);
  const closeModal = useGameStore((s) => s.closeModal);
  const openGacha = useGameStore((s) => s.openGacha);

  if (!payload) return null;

  const extPayload = payload as ExtendedRewardThanksPayload;
  const rawKicker = extPayload.kicker || 'DEEPWHALE GIFT // 感谢支持';
  const pullMatch = rawKicker.match(/\+\d+\s*抽/);
  const tokenMatch = rawKicker.match(/\+[\d,]+\s*算力/);

  const hasExplicitAmount = Boolean(extPayload.amountText || extPayload.tokenText);
  const amountText = extPayload.amountText ?? (pullMatch ? pullMatch[0] : '');
  const tokenText = extPayload.tokenText ?? (tokenMatch ? `${tokenMatch[0]}已入账` : '');

  const eyebrowText = hasExplicitAmount
    ? rawKicker
        .replace(/\s*(?:\/\/|·)?\s*\+\d+\s*抽(?:\s*·\s*\+[\d,]+\s*算力(?:\s*·\s*\+\d+\s*券)?)?/g, '')
        .replace(/\s*(?:\/\/|·)?\s*\+[\d,]+\s*算力(?:\s*·\s*\+\d+\s*券)?/g, '')
        .replace(/\s*(?:\/\/|·)\s*$/, '')
        .trim() || 'DEEPWHALE GIFT // 联动福利已到账'
    : rawKicker;

  const handleClose = () => {
    audio.uiClick();
    closeRewardThanks();
  };

  const handleGoGacha = () => {
    audio.uiClick();
    closeRewardThanks();
    closeModal('skinReveal');
    openGacha('pull', 'open_meme');
  };

  return (
    <div
      className="modal-mask reward-thanks-mask"
      id="rewardThanksModal"
      role="dialog"
      aria-modal="true"
      aria-label="联动福利领取成功"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box reward-thanks-box">
        <div className="rt-aurora" aria-hidden="true" />
        <span className="rt-eyebrow" id="rewardThanksEyebrow">
          {eyebrowText}
        </span>

        <div className="rt-gif-stage">
          <div className="rt-gif-ring" aria-hidden="true" />
          <ArtImage slot="ganxie" className="rt-gif-img" id="rewardThanksGif" alt="感谢关注" />
        </div>

        {(amountText || tokenText) && (
          <div className="rt-amount-row">
            {amountText && (
              <strong className="rt-amount" id="rewardThanksAmount">
                {amountText}
              </strong>
            )}
            {tokenText && (
              <span className="rt-token-pill" id="rewardThanksTokens">
                {tokenText}
              </span>
            )}
          </div>
        )}

        <h3 className="rt-title" id="rewardThanksTitle">
          {payload.title}
        </h3>
        <p className="rt-desc" id="rewardThanksDesc">
          {payload.desc}
        </p>

        <div className="rt-actions">
          {payload.goGacha !== false && (
            <button
              className="btn-arcade-primary"
              id="btnThanksGoGacha"
              type="button"
              onClick={handleGoGacha}
            >
              <span>去炼丹抽卡</span>
              <span className="btn-arrow">→</span>
            </button>
          )}
          <button className="btn-sec" id="btnThanksClose" type="button" onClick={handleClose}>
            收下啦
          </button>
        </div>
      </div>
    </div>
  );
};

export default RewardThanksModal;
