import React from 'react';
import { useGameStore } from '@/store/gameStore';

export const BootLoader: React.FC = () => {
  const bootVisible = useGameStore((s) => s.bootVisible);
  const bootFading = useGameStore((s) => s.bootFading);
  const bootPct = useGameStore((s) => s.bootPct);
  const bootStatus = useGameStore((s) => s.bootStatus);

  if (!bootVisible) return null;

  return (
    <div
      className={`boot-loader${bootFading ? ' leaving' : ''}`}
      id="bootLoader"
      role="status"
      aria-live="polite"
    >
      <div className="boot-loader-inner">
        <div className="boot-emblem" aria-hidden="true">
          <svg viewBox="0 0 80 80" width="68" height="68" fill="none">
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="url(#bootGrad)"
              strokeWidth="2.5"
              strokeDasharray="10 6"
              opacity="0.85"
            />
            <circle cx="40" cy="40" r="24" stroke="#38BDF8" strokeWidth="1.5" opacity="0.45" />
            <path
              d="M22 44c0-11 8.5-18 19-18 9.5 0 16 5.5 17 13.5 1.5-2.5 4.2-4.2 7-4.5-1 4.5-3.2 8-6.8 9.8-2.4 6-8.6 9.7-17.2 9.7-11.5 0-19-4.5-19-10.5Z"
              fill="url(#bootGrad)"
            />
            <circle cx="33" cy="39" r="2.6" fill="#081122" />
            <defs>
              <linearGradient id="bootGrad" x1="12" y1="14" x2="68" y2="66" gradientUnits="userSpaceOnUse">
                <stop stopColor="#38BDF8" />
                <stop offset="0.55" stopColor="#818CF8" />
                <stop offset="1" stopColor="#FACC15" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div className="boot-kicker">BILIBILI TOY // DEEPWHALE PROTOCOL</div>
        <div className="boot-title">梁圣驭鲸 · 大肥鱼狂轰大模型</div>
        <div className="boot-bar-track">
          <i className="boot-bar-fill" id="bootBarFill" style={{ width: `${bootPct}%` }} />
        </div>
        <div className="boot-meta">
          <span id="bootStatus">{bootStatus}</span>
          <span className="tabular" id="bootPct">
            {bootPct}%
          </span>
        </div>
      </div>
    </div>
  );
};
