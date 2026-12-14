import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { pickDefaultFeaturedIndex } from '@/canvas/GachaPosterRenderer';
import { GachaRitualVFX } from '@/canvas/GachaRitualVfx';
import { RARITY_META } from '@/data/gacha';
import { getPullCostBreakdown } from '@/domain/gacha/engine';
import { loadArtImage } from '@/services/art/ArtManager';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { useGameStore } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';
import type { GachaPullOutcome, GachaPullRecord, PullCostBreakdown } from '@/types';

type RitualPhase = 'charge' | 'hero' | 'reveal';
type FakeoutBannerState = 'hidden' | 'busy' | 'override';
type SuccessOutcome = Extract<GachaPullOutcome, { ok: true }>;

function formatPullCostText(cost: PullCostBreakdown): string {
  if (cost.useTickets > 0 && cost.useTokens > 0) {
    return `${cost.useTickets} 券 + ${cost.useTokens} 算力`;
  }
  if (cost.useTickets > 0) return `${cost.useTickets} 抽卡券`;
  return `${cost.useTokens} 算力`;
}

function buildHeroQueue(results: GachaPullRecord[]): GachaPullRecord[] {
  if (results.length === 1) {
    return [results[0]];
  }
  const highTier = results
    .filter((r) => r.rarity === 'UR' || r.rarity === 'SSR')
    .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order);
  if (highTier.length > 0) {
    return highTier;
  }
  const firstNewSr = results.find((r) => r.rarity === 'SR' && r.isNew);
  return firstNewSr ? [firstNewSr] : [];
}

export const GachaRitualModal: React.FC = () => {
  const gachaRitualOpen = useGameStore((s) => s.gachaRitualOpen);
  const lastGachaOutcome = useGameStore((s) => s.lastGachaOutcome);
  const selectedRevealIdx = useGameStore((s) => s.selectedRevealIdx);
  const saveRev = useGameStore((s) => s.saveRev);

  const closeModal = useGameStore((s) => s.closeModal);
  const setSelectedRevealIdx = useGameStore((s) => s.setSelectedRevealIdx);
  const openGachaRitual = useGameStore((s) => s.openGachaRitual);
  const openGachaPoster = useGameStore((s) => s.openGachaPoster);
  const bumpSaveRev = useGameStore((s) => s.bumpSaveRev);
  const showToast = useGameStore((s) => s.showToast);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vfxRef = useRef<GachaRitualVFX | null>(null);
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const skippedRef = useRef(false);
  const heroShownAtRef = useRef(0);
  const lastPullAtRef = useRef(0);

  const [phase, setPhase] = useState<RitualPhase>('charge');
  const [fakeoutState, setFakeoutState] = useState<FakeoutBannerState>('hidden');
  const [captionText, setCaptionText] = useState('DEEPWHALE // 算力星门跃迁中…');
  const [heroQueue, setHeroQueue] = useState<GachaPullRecord[]>([]);
  const [heroIdx, setHeroIdx] = useState(0);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const enterRevealPhase = useCallback(
    (outcome: SuccessOutcome) => {
      clearTimers();
      skippedRef.current = true;
      setPhase('reveal');

      const results = outcome.results || [];
      const isSingle = results.length === 1;
      const bestIdx = pickDefaultFeaturedIndex(results);
      setSelectedRevealIdx(bestIdx);

      const vfx = vfxRef.current;
      if (vfx) {
        vfx.setAmbient(outcome.bestRarity);
        requestAnimationFrame(() => vfx.resize());
      }

      if (!isSingle) {
        const t = setTimeout(() => {
          audio.gachaFlip(outcome.bestRarity);
        }, 120);
        timersRef.current.push(t);
      }
    },
    [clearTimers, setSelectedRevealIdx],
  );

  const enterHeroPhase = useCallback(
    (idx: number, queue: GachaPullRecord[], outcome: SuccessOutcome) => {
      clearTimers();
      const rec = queue[idx];
      if (!rec) {
        enterRevealPhase(outcome);
        return;
      }
      heroShownAtRef.current = performance.now();
      setHeroIdx(idx);
      setPhase('hero');

      const vfx = vfxRef.current;
      if (vfx) {
        vfx.setAmbient(rec.rarity);
        vfx.pulseAmbient(rec.rarity);
      }
      audio.gachaReveal(rec.rarity);
    },
    [clearTimers, enterRevealPhase],
  );

  // Mount & clean up GachaRitualVFX canvas and run 3-phase ritual for each outcome
  useEffect(() => {
    if (!gachaRitualOpen || !lastGachaOutcome) {
      clearTimers();
      if (vfxRef.current) {
        vfxRef.current.stop();
        vfxRef.current = null;
      }
      return;
    }

    let cancelled = false;
    clearTimers();
    skippedRef.current = false;

    const outcome = lastGachaOutcome;
    const results = outcome.results || [];
    const queue = buildHeroQueue(results);

    setHeroQueue(queue);
    setHeroIdx(0);
    setPhase('charge');
    setFakeoutState('hidden');

    const temp = (1.12 + Math.random() * 0.28).toFixed(2);
    setCaptionText(`TEMP ${temp} // ${outcome.banner.short} · 算力星门跃迁中…`);

    // Warm up highlight & card art while warp animation plays
    results.forEach((r) => {
      const slot = r.card?.art || r.card?.thumb;
      if (slot) void loadArtImage(slot, { retries: 1, timeoutMs: 2500 });
    });

    audio.gachaCharge();

    const canvas = canvasRef.current;
    if (canvas) {
      if (vfxRef.current) {
        vfxRef.current.stop();
      }
      const vfx = new GachaRitualVFX(canvas);
      vfxRef.current = vfx;

      vfx.startWarp({
        rarity: outcome.bestRarity,
        fakeout: outcome.triggerFakeout,
        count: results.length,
        onFakeoutCue: () => {
          if (cancelled || skippedRef.current) return;
          setFakeoutState('busy');
          setCaptionText('WARN 429 // 推理限流降级检测…？');
          audio.gachaFakeout();
        },
        onCrackCue: () => {
          if (cancelled || skippedRef.current) return;
          setFakeoutState('override');
          setCaptionText(`[PTX OVERRIDE] ${outcome.bestRarity} 满血权重锁死!!`);
        },
        onBurst: () => {
          if (cancelled || skippedRef.current) return;
          audio.gachaReveal(outcome.bestRarity);
          if (!outcome.triggerFakeout) {
            setCaptionText(
              outcome.bestRarity === 'UR'
                ? 'SINGULARITY // 671B 虹彩奇点降临!!'
                : outcome.bestRarity === 'SSR'
                  ? 'FULL PRECISION // 鎏金高能信号锁定!'
                  : 'STREAM LOCKED // 模型权重解码完成',
            );
          }
        },
        onComplete: () => {
          if (cancelled || skippedRef.current) return;
          if (queue.length > 0) {
            enterHeroPhase(0, queue, outcome);
          } else {
            enterRevealPhase(outcome);
          }
        },
      });
      requestAnimationFrame(() => vfx.resize());
    } else {
      enterRevealPhase(outcome);
    }

    const handleResize = () => {
      vfxRef.current?.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      clearTimers();
      if (vfxRef.current) {
        vfxRef.current.stop();
        vfxRef.current = null;
      }
    };
  }, [gachaRitualOpen, lastGachaOutcome, clearTimers, enterHeroPhase, enterRevealPhase]);

  const nextCost = useMemo(() => {
    void saveRev;
    const isSingle = (lastGachaOutcome?.results?.length ?? 10) === 1;
    return getPullCostBreakdown(toySDK.getGacha(), isSingle ? 1 : 10);
  }, [saveRev, lastGachaOutcome]);

  if (!gachaRitualOpen || !lastGachaOutcome) return null;

  const outcome = lastGachaOutcome;
  const results = outcome.results || [];
  const isSingle = results.length === 1;
  const totalShards = results.reduce((sum, r) => sum + (r.shardsGained || 0), 0);
  const urN = results.filter((r) => r.rarity === 'UR').length;
  const ssrN = results.filter((r) => r.rarity === 'SSR').length;

  const revealTitle =
    urN > 0
      ? `虹彩奇点降临！(UR ×${urN}${ssrN ? ` · SSR ×${ssrN}` : ''})`
      : ssrN > 0
        ? `鎏金满血出货！(SSR ×${ssrN})`
        : isSingle
          ? `炼丹出货 · ${results[0]?.card.short ?? ''}`
          : '十连炼丹出货总览';

  const currentHero = heroQueue[heroIdx] ?? null;
  const safeSelectedIdx =
    selectedRevealIdx >= 0 && selectedRevealIdx < results.length ? selectedRevealIdx : 0;
  const spotlightRec = results[safeSelectedIdx] ?? results[0] ?? null;

  const handleHeroAdvance = () => {
    if (performance.now() - heroShownAtRef.current < 220) return;
    audio.uiClick();
    const nextIdx = heroIdx + 1;
    if (nextIdx < heroQueue.length) {
      enterHeroPhase(nextIdx, heroQueue, outcome);
    } else {
      enterRevealPhase(outcome);
    }
  };

  const handleBackToHub = () => {
    clearTimers();
    if (vfxRef.current) {
      vfxRef.current.stop();
      vfxRef.current = null;
    }
    audio.uiClick();
    closeModal('gachaRitual');
    bumpSaveRev();
  };

  const handlePullAgain = () => {
    const now = performance.now();
    if (now - lastPullAtRef.current < 450) return;
    lastPullAtRef.current = now;

    const count = isSingle ? 1 : 10;
    const res = toySDK.pullGacha(outcome.banner.id, count);
    if (!res.ok) {
      audio.uiClick();
      showToast(res.reason || '算力晶石不足，打一局或领免费福利吧！', 2600);
      return;
    }
    bumpSaveRev();
    openGachaRitual(res);
  };

  const handleOpenPoster = () => {
    audio.uiClick();
    openGachaPoster('');
  };

  const fakeoutCode =
    fakeoutState === 'override'
      ? '[PTX OVERRIDE] 绕过 429 限流!!'
      : 'HTTP 429 // SERVER BUSY';
  const fakeoutMsg =
    fakeoutState === 'override'
      ? outcome.bestRarity === 'UR'
        ? '671B 虹彩奇点强制破壁降临！'
        : '鎏金满血权重强行拉满！'
      : '服务器繁忙，请稍后再试…？';

  return (
    <div
      className="gacha-ritual-overlay"
      id="gachaRitualOverlay"
      role="dialog"
      aria-modal="true"
      aria-label="算力炼丹召唤仪式"
    >
      <canvas ref={canvasRef} className="ritual-canvas" id="ritualCanvas" />

      {/* Phase 1: 60fps Warp & 429 Shatter Caption Overlay */}
      {phase === 'charge' && (
        <div className="ritual-charge-view" id="ritualChargeView">
          <button
            className="ritual-skip-btn"
            id="btnRitualSkip"
            type="button"
            onClick={() => {
              audio.uiClick();
              enterRevealPhase(outcome);
            }}
          >
            跳过动画 ⏭
          </button>

          {fakeoutState !== 'hidden' && (
            <div
              className={`ritual-fakeout-banner${fakeoutState === 'override' ? ' override' : ''}`}
              id="ritualFakeoutBanner"
            >
              <span className="rfb-code" id="rfbCode">
                {fakeoutCode}
              </span>
              <strong className="rfb-msg" id="rfbMsg">
                {fakeoutMsg}
              </strong>
            </div>
          )}

          <div className="ritual-caption" id="ritualCaption">
            <span className="rc-dot" />
            <span id="ritualCaptionText">{captionText}</span>
          </div>
        </div>
      )}

      {/* Phase 2: Full-Screen UR/SSR Anime Hero Arrival Showcase */}
      {phase === 'hero' && currentHero && (
        <div
          className="ritual-hero-view"
          id="ritualHeroView"
          data-rarity={currentHero.rarity}
          onClick={handleHeroAdvance}
        >
          <div className="rh-top-bar">
            <span className="rh-counter mono" id="rhCounter">
              {heroQueue.length > 1
                ? `${currentHero.rarity} ARRIVAL ${heroIdx + 1}/${heroQueue.length}`
                : `${currentHero.rarity} // MODEL ARRIVAL`}
            </span>
            <button
              className="ritual-skip-btn inline"
              id="btnHeroSkipAll"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                audio.uiClick();
                enterRevealPhase(outcome);
              }}
            >
              跳过全部 ⏭
            </button>
          </div>

          <div className="rh-stage" id="rhStage">
            <div className="rh-ring" />
            <ArtImage
              key={`hero-art-${heroIdx}-${currentHero.id}`}
              className="rh-art-img"
              id="rhArtImg"
              slot={currentHero.card.art || currentHero.card.thumb}
              alt={currentHero.card.name}
            />
          </div>

          <div key={`hero-plate-${heroIdx}-${currentHero.id}`} className="rh-plate" id="rhPlate">
            <div className="rh-rar-row">
              <span className="rh-rar-seal" id="rhRarSeal">
                {currentHero.rarity}
              </span>
              <span className="rh-faction" id="rhFaction">
                {currentHero.card.faction ||
                  (currentHero.card.kind === 'skin' ? '限定皮肤' : '算力伙伴')}
              </span>
              <span
                className={`rh-status-tag${currentHero.isNew ? '' : ' dup'}`}
                id="rhStatusTag"
              >
                {currentHero.isNew
                  ? currentHero.card.kind === 'skin'
                    ? 'NEW 皮肤!'
                    : 'NEW!'
                  : `★${currentHero.newStar}${currentHero.shardsGained ? ` · +${currentHero.shardsGained}粉` : ''}`}
              </span>
            </div>
            <h2 className="rh-name" id="rhName">
              {currentHero.card.name}
            </h2>
            <div className="rh-skill" id="rhSkill">
              <b>{currentHero.card.skillName}</b>：{currentHero.card.describe(currentHero.newStar)}
            </div>
            <p className="rh-quote" id="rhQuote">
              {currentHero.card.quote || ''}
            </p>
            <div className="rh-tap-hint">轻触任意处继续 →</div>
          </div>
        </div>
      )}

      {/* Phase 3: Full-Bleed Collectible 10-Pull / Single-Pull Grid */}
      {phase === 'reveal' && (
        <div className="ritual-reveal-view" id="ritualRevealView">
          <div className="rr-head">
            <div>
              <div className="modal-eyebrow" id="rrBannerName">
                {outcome.banner.name} // {isSingle ? '单抽' : '十连'}出货
              </div>
              <h2 className="modal-title" id="rrTitle">
                {revealTitle}
              </h2>
            </div>
            <span className="rr-count-pill mono" id="rrCountPill">
              {isSingle
                ? '×1'
                : totalShards > 0
                  ? `×${results.length} · +${totalShards}粉`
                  : `×${results.length}`}
            </span>
          </div>

          {spotlightRec && (
            <div
              className={`rr-spotlight r-${spotlightRec.rarity}${isSingle ? ' is-single' : ''}`}
              id="rrSpotlight"
              style={
                {
                  '--spot-acc':
                    spotlightRec.card.accent ||
                    RARITY_META[spotlightRec.rarity]?.color ||
                    '#38BDF8',
                } as React.CSSProperties
              }
            >
              <div className="rrs-hero-stage">
                <div className="rrs-aura" />
                <div className="rrs-halo" />
                <ArtImage
                  key={`spot-${safeSelectedIdx}-${spotlightRec.id}`}
                  className="rrs-hero-art"
                  slot={spotlightRec.card.art || spotlightRec.card.thumb}
                  alt={spotlightRec.card.short}
                />
              </div>
              <div className="rrs-plate">
                <div className="rrs-top">
                  <span className={`vi-rar r-${spotlightRec.rarity}`}>{spotlightRec.rarity}</span>
                  <strong className="rrs-name">{spotlightRec.card.name}</strong>
                  <span className="rrs-status">
                    {spotlightRec.isNew ? (
                      <span className="rrs-new">
                        {spotlightRec.card.kind === 'skin' ? 'NEW 皮肤' : 'NEW!'}
                      </span>
                    ) : (
                      <span className="rrs-star">
                        ★{spotlightRec.newStar}
                        {spotlightRec.shardsGained ? ` · +${spotlightRec.shardsGained}粉` : ''}
                      </span>
                    )}
                  </span>
                </div>
                <div className="rrs-skill">
                  <b>{spotlightRec.card.skillName}</b>：
                  {spotlightRec.card.describe(spotlightRec.newStar)}
                </div>
                {isSingle && spotlightRec.card.quote && (
                  <div className="rrs-quote">{spotlightRec.card.quote}</div>
                )}
              </div>
            </div>
          )}

          {!isSingle && (
            <div className="rr-grid" id="rrGrid">
              {results.map((rec, idx) => {
                const c = rec.card;
                const artClass = c.kind === 'skin' ? 'pc-art' : 'pc-art art-cutout';
                return (
                  <button
                    key={`${idx}-${rec.id}`}
                    className={`pull-card r-${rec.rarity}${idx === safeSelectedIdx ? ' focused' : ''}`}
                    data-idx={idx}
                    type="button"
                    title={c.name}
                    style={
                      {
                        '--enter-delay': `${idx * 44}ms`,
                        '--card-acc': c.accent || '#38BDF8',
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      setSelectedRevealIdx(idx);
                      audio.gachaFlip(rec.rarity);
                      vfxRef.current?.pulseAmbient(rec.rarity);
                    }}
                  >
                    <ArtImage className={artClass} slot={c.art || c.thumb} alt={c.short} />
                    <div className="pc-top">
                      <span className="pc-rar">{rec.rarity}</span>
                      {rec.isNew && <span className="pc-new">NEW</span>}
                    </div>
                    <div className="pc-bar" />
                  </button>
                );
              })}
            </div>
          )}

          <div className="rr-foot-actions">
            <button
              className="btn-sec"
              id="btnRitualBack"
              type="button"
              onClick={handleBackToHub}
            >
              返回炼丹池
            </button>
            <button
              className="btn-sec gold"
              id="btnRitualPoster"
              type="button"
              onClick={handleOpenPoster}
            >
              {isSingle ? '生成单抽晒卡长图' : '生成十连晒卡长图'}
            </button>
            <button
              className="btn-arcade-primary rr-again-btn"
              id="btnRitualAgain"
              type="button"
              onClick={handlePullAgain}
            >
              <span id="rrAgainText">
                {isSingle ? '再抽一次' : '再来十连'} ({formatPullCostText(nextCost)})
              </span>
              <span className="btn-arrow">→</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
