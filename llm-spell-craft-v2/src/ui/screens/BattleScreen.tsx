import React, { useCallback, useEffect, useRef } from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { getSkinDef } from '@/data/skins';
import { audio } from '@/services/audio/AudioEngine';
import { isMobileControlEnv } from '@/services/viewport';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { WandSlot } from '@/types';
import { ArtIcon, ArtImage } from '@/ui/common/ArtImage';

const ULT_CIRCUMFERENCE = 238.76;

const MiniChevronSvg: React.FC = () => (
  <svg
    className="mini-chev"
    viewBox="0 0 10 10"
    width="8"
    height="8"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3.2 2L6.6 5L3.2 8" />
  </svg>
);

const SoundOnSvg: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6" />
  </svg>
);

const SoundOffSvg: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    width="15"
    height="15"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="22" y1="9" x2="16" y2="15" />
    <line x1="16" y1="9" x2="22" y2="15" />
  </svg>
);

const BottomWandStrip: React.FC<{
  wandSlots: WandSlot[];
  pulsingSlotUid: string | null;
}> = React.memo(({ wandSlots, pulsingSlotUid }) => {
  const compact = wandSlots.length > 6;

  return (
    <div className={`wand-strip-slots${compact ? ' compact' : ''}`} id="wandStripSlots">
      {wandSlots.map((rune, idx) => {
        const prevFilled = idx > 0 && Boolean(wandSlots[idx - 1]);
        const linked = prevFilled && Boolean(rune);

        return (
          <React.Fragment key={rune ? rune.uid : `empty-${idx}`}>
            {idx > 0 && (
              <span className={`mini-link${linked ? ' linked' : ''}`}>
                <MiniChevronSvg />
              </span>
            )}
            {rune ? (
              (() => {
                const def = RUNE_DEFS[rune.id] || RUNE_DEFS.whale_tide;
                const shortLbl = (def.short || def.code).replace('→', '');
                const firing = pulsingSlotUid === rune.uid;
                return (
                  <span
                    className={`mini-slot filled kind-${def.kind}${firing ? ' firing' : ''}`}
                    data-uid={rune.uid}
                  >
                    <span className="mini-ico-box">
                      <ArtIcon slot={`icon-${rune.id}`} className="art-icon" />
                      {rune.level > 1 && <span className="lv-dot">★{rune.level}</span>}
                    </span>
                    <span className="mini-lbl">{shortLbl}</span>
                  </span>
                );
              })()
            ) : (
              <span className="mini-slot empty">
                <span className="mini-empty-plus">+</span>
                <span className="mini-empty-num">{String(idx + 1).padStart(2, '0')}</span>
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
});

BottomWandStrip.displayName = 'BottomWandStrip';

export const BattleScreen: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const hud = useGameStore((s) => s.hud);
  const wandSlots = useGameStore((s) => s.wandSlots);
  const compiledWand = useGameStore((s) => s.compiledWand);
  const activeSynergies = useGameStore((s) => s.activeSynergies);
  const clarityMode = useGameStore((s) => s.clarityMode);
  const muted = useGameStore((s) => s.muted);
  const pulsingSlotUid = useGameStore((s) => s.pulsingSlotUid);
  const waveBanner = useGameStore((s) => s.waveBanner);
  const ultimateCutin = useGameStore((s) => s.ultimateCutin);
  const equippedSkin = useGameStore((s) => s.equippedSkin);
  const toggleMute = useGameStore((s) => s.toggleMute);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastUltTapRef = useRef(0);
  const ultWasReadyRef = useRef(false);

  // Mount canvas once so battleController.startBattle() always has an active engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return battleController.mountCanvas(canvas);
  }, []);

  // Re-measure canvas whenever entering battle screen
  useEffect(() => {
    if (screen !== 'battle') {
      ultWasReadyRef.current = false;
      return;
    }
    const raf = requestAnimationFrame(() => {
      battleController.getEngine()?.resize();
    });
    return () => cancelAnimationFrame(raf);
  }, [screen]);

  // Play EX ready chime on rising edge
  useEffect(() => {
    if (screen !== 'battle') return;
    const ready = (hud?.ultPct ?? 0) >= 100;
    if (ready && !ultWasReadyRef.current) {
      audio.ultReady();
    }
    ultWasReadyRef.current = ready;
  }, [hud?.ultPct, screen]);

  // Keyboard shortcuts during battle (E = Workshop, Esc/P = Pause/Close modal)
  useEffect(() => {
    if (screen !== 'battle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const s = useGameStore.getState();
      if (s.screen !== 'battle') return;

      if (s.copyText) {
        if (e.code === 'Escape') s.closeCopyText();
        return;
      }
      if (s.posterSave) {
        if (e.code === 'Escape') s.closePosterSave();
        return;
      }
      if (s.rankOpen) {
        if (e.code === 'Escape') s.closeModal('rank');
        return;
      }

      if (e.code === 'Escape') {
        if (s.guideOpen) {
          s.closeModal('guide');
          return;
        }
        if (s.codexOpen) {
          s.closeModal('codex');
          return;
        }
      }

      const eng = battleController.getEngine();
      if (!eng || !eng.running || eng.defeatSeq || eng.victorySeq) return;

      if (s.guideOpen || s.codexOpen) {
        if (e.code === 'KeyP') {
          if (s.guideOpen) s.closeModal('guide');
          else if (s.codexOpen) s.closeModal('codex');
        }
        return;
      }

      if (e.code === 'KeyE') {
        if (s.workshopOpen) {
          battleController.closeWorkshop();
        } else if (!s.upgradeOpen && !s.pauseOpen && !s.defeatOpen && !s.victoryOpen) {
          battleController.openWorkshop(false);
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (s.workshopOpen) battleController.closeWorkshop();
        else if (s.pauseOpen) battleController.togglePause(false);
        else if (!s.upgradeOpen && !s.defeatOpen && !s.victoryOpen) battleController.togglePause(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  const handleFireUlt = useCallback((e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const now = performance.now();
    if (now - lastUltTapRef.current < 250) return;
    lastUltTapRef.current = now;
    battleController.triggerUltimate();
  }, []);

  const waveText = hud
    ? hud.endless
      ? `∞ W.${hud.wave}`
      : `W.${String(hud.wave).padStart(2, '0')}/16`
    : 'W.01/16';
  const stageShort = hud?.stageShort || '豆包';
  const diffKey = hud?.diffKey || 'normal';
  const diffShort = diffKey === 'easy' ? '见习' : diffKey === 'nightmare' ? '噩梦' : '魔导';
  const scoreText = (hud?.score ?? 0).toLocaleString();

  const hp = hud?.hp ?? 100;
  const maxHp = Math.max(1, hud?.maxHp ?? 100);
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));

  const maxShields = hud?.maxShields ?? 0;
  const curShields = hud?.shields ?? 0;
  const showShield = maxShields > 0 || curShields > 0;
  const shieldCd = hud?.shieldCd ?? 0;
  const shieldCooling = curShields > 0 && shieldCd > 0.05;
  const shieldText = shieldCooling
    ? `盾${curShields}·${Math.ceil(shieldCd)}s`
    : `盾${curShields}/${Math.max(1, maxShields)}`;

  const level = hud?.level ?? 1;
  const formTier = hud?.formTier ?? 1;
  const formRoman = hud?.formRoman || 'I';
  const formColor = hud?.formColor || '#38BDF8';
  const formBadgeText = hud?.nextFormLevel
    ? `${formRoman}阶→${hud.nextFormLevel}`
    : `${formRoman || 'V'}阶MAX`;
  const expPct = Math.max(0, Math.min(100, hud?.expPct ?? 0));
  const dps = hud?.dps ?? 0;
  const graze = hud?.graze ?? 0;

  const rawUltPct = hud?.ultPct ?? 0;
  const clampedUlt = Math.max(0, Math.min(100, rawUltPct));
  const exReady = rawUltPct >= 100;
  const isDesktopMouse = !isMobileControlEnv();
  const exTag = exReady ? '⚡EX' : formTier > 1 ? `EX·${formRoman}` : 'EX';
  const exText = exReady ? (isDesktopMouse ? '右键放招' : '双击放招') : `${clampedUlt}%`;
  const ultSubTag = exReady
    ? formTier >= 5
      ? 'MAX·V'
      : `EX·${formRoman}`
    : formTier > 1
      ? `EX·${formRoman}`
      : 'EX';
  const ultDashOffset = ULT_CIRCUMFERENCE * (1 - clampedUlt / 100);

  const boss = hud?.boss ?? null;
  const bossEnraged = Boolean(boss && boss.pct < 45);

  const firstSyn = activeSynergies[0] ?? null;
  const showSynergy = Boolean(firstSyn && !compiledWand.trailingModWarning);
  const showTrailingWarn = Boolean(compiledWand.trailingModWarning);

  const cutinTheme = ultimateCutin.theme;
  const cutinAttrTheme = cutinTheme?.id && cutinTheme.id !== 'skin' ? cutinTheme.id : 'whale';
  const cutinTier = cutinTheme?.tier || 1;
  const cutinSkinDef = getSkinDef(cutinTheme?.skin || equippedSkin);
  const cutinStyle: React.CSSProperties = {};
  if (cutinTheme?.formColor) {
    (cutinStyle as Record<string, string>)['--evo-c1'] = cutinTheme.formColor;
  }
  if (cutinTheme?.formColor2) {
    (cutinStyle as Record<string, string>)['--evo-c2'] = cutinTheme.formColor2;
  }

  return (
    <section
      className={screen === 'battle' ? 'battle-screen' : 'battle-screen hidden'}
      id="battleScreen"
    >
      <canvas className="game-canvas" id="gameCanvas" ref={canvasRef} />

      {/* Transparent Ultra-Slim Top HUD */}
      <header className="battle-hud">
        <div className={`bhud-card${exReady ? ' ex-ready' : ''}`} id="bhudCard">
          <div className="bhud-top-line">
            <div className="bhud-stage-group">
              <span className="bhud-wave" id="hudWave">
                {waveText}
              </span>
              <span className="bhud-stage-name" id="hudStageName">
                {stageShort}
              </span>
              <span className="bhud-diff-tag" id="hudDiffTag" data-diff={diffKey}>
                {diffShort}
              </span>
              <span className="bhud-score tabular" id="hudScore">
                {scoreText}
              </span>
            </div>
            <div className="bhud-btns">
              <button
                className={`hud-sq-btn${clarityMode ? ' active' : ''}`}
                id="btnClarity"
                type="button"
                title="赏画模式"
                onClick={(e) => {
                  (e.currentTarget as HTMLElement).blur();
                  audio.uiClick();
                  battleController.toggleClarity();
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="13"
                  height="13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
              <button
                className="hud-sq-btn hud-btn-workshop"
                id="btnOpenWorkshop"
                type="button"
                title="推理链工坊"
                onClick={(e) => {
                  (e.currentTarget as HTMLElement).blur();
                  audio.uiClick();
                  battleController.openWorkshop(false);
                }}
              >
                <ArtIcon slot="icon-wand" className="hud-btn-art" />
              </button>
              <button
                className={`hud-sq-btn${!muted ? ' active' : ''}`}
                id="btnBattleMute"
                type="button"
                title="声音开关"
                onClick={(e) => {
                  (e.currentTarget as HTMLElement).blur();
                  toggleMute();
                }}
              >
                {muted ? <SoundOffSvg /> : <SoundOnSvg />}
              </button>
              <button
                className="hud-sq-btn"
                id="btnBattlePause"
                type="button"
                title="暂停 / 返回"
                aria-label="暂停菜单"
                onClick={(e) => {
                  (e.currentTarget as HTMLElement).blur();
                  audio.uiClick();
                  battleController.togglePause();
                }}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              </button>
            </div>
          </div>

          <div className="bhud-vitals-line">
            <div className="bhud-hp-wrap">
              <span className="bar-lbl" id="icoHudShield">
                <ArtIcon slot="icon-shield" className="hud-art-icon" />
              </span>
              <div className="bar-track hp-track">
                <i className="bar-trail hp-trail" id="hudHpTrail" style={{ width: `${hpPct}%` }} />
                <i
                  className="bar-fill hp"
                  id="hudHpFill"
                  data-low={hpPct < 35 ? '1' : '0'}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="bar-val tabular" id="hudHpText">
                {hp}/{maxHp}
              </span>
              <span
                className={`hud-shield-pill tabular${showShield ? '' : ' hidden'}${shieldCooling ? ' cooling' : ''}`}
                id="hudShieldPill"
                data-lv={String(Math.min(3, curShields))}
              >
                {shieldText}
              </span>
            </div>

            <div
              className="bhud-ex-row"
              id="bhudExRow"
              role="button"
              tabIndex={0}
              aria-label="奥义充能进度，满能可点击或双击屏幕释放"
              onPointerDown={handleFireUlt}
              onClick={handleFireUlt}
              onKeyDown={(e) => {
                if (e.code === 'Enter' || e.code === 'Space') handleFireUlt(e);
              }}
            >
              <span className="bhud-ex-tag" id="hudExTag">
                {exTag}
              </span>
              <div className="bar-track ex-track">
                <i className="bar-fill ex" id="hudExFill" style={{ width: `${clampedUlt}%` }} />
              </div>
              <span className="bhud-ex-val tabular" id="hudExText">
                {exText}
              </span>
            </div>
          </div>

          <div className="bhud-micro-line">
            <div className="bhud-meta-left">
              <span className="bhud-lv mono" id="hudLvText">
                LV.{level}
              </span>
              <span
                className="hud-form-pill"
                id="hudFormBadge"
                data-tier={String(formTier)}
                style={{ '--form-color': formColor } as React.CSSProperties}
              >
                {formBadgeText}
              </span>
            </div>
            <div className="bhud-exp-rail" aria-hidden="true">
              <i
                className="bar-fill exp"
                id="hudExpFill"
                style={{ width: `${expPct}%`, '--exp-color': formColor } as React.CSSProperties}
              />
            </div>
            <span className="bar-dps tabular" id="hudDps">
              {dps} DPS
            </span>
          </div>
        </div>

        {/* Slim Boss HP Strip */}
        <div
          className={`boss-hud${boss ? '' : ' hidden'}${bossEnraged ? ' enraged' : ''}`}
          id="bossHud"
        >
          {boss ? (
            <ArtImage className="boss-portrait" id="bossPortrait" slot={boss.sprite} alt="" />
          ) : (
            <span className="boss-portrait" id="bossPortrait" />
          )}
          <div className="boss-hud-body">
            <div className="boss-hud-top">
              <span className="boss-name-wrap">
                <span className="boss-badge">BOSS</span>
                <span className="boss-name" id="bossName">
                  {boss?.name || ''}
                </span>
              </span>
              <span className="boss-hp-num tabular" id="bossHpNum">
                {boss ? `${boss.pct}%` : '100%'}
              </span>
            </div>
            <div className="boss-bar-track">
              <i
                key={boss?.sprite || 'no-boss'}
                className="boss-bar-trail"
                id="bossHpTrail"
                style={{ width: `${boss?.pct ?? 100}%` }}
              />
              <i
                className="boss-bar-fill"
                id="bossHpFill"
                style={{ width: `${boss?.pct ?? 100}%` }}
              />
              <span className="boss-enrage-tick" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Slim Top Translucent Wave / Boss Pill */}
        <div
          className={`wave-banner${waveBanner.visible ? '' : ' hidden'}`}
          id="waveBanner"
        >
          <span className="wave-banner-sub" id="waveBannerSub">
            {waveBanner.sub || 'STAGE 01'}
          </span>
          <span className="wave-banner-title" id="waveBannerTitle">
            {waveBanner.title || '第 01 关 · 豆包'}
          </span>
        </div>
      </header>

      {/* Anime EX Ultimate Cut-In */}
      <div
        className={`cutin-overlay${ultimateCutin.visible ? '' : ' hidden'}${ultimateCutin.exiting ? ' leaving' : ''}`}
        id="cutinOverlay"
        data-theme={cutinAttrTheme}
        data-tier={String(cutinTier)}
        style={cutinStyle}
      >
        <div className="cutin-speedlines" />
        <div className="cutin-flash" />
        <div className="cutin-strip">
          <ArtImage id="cutinImg" className="cutin-img" slot={cutinSkinDef.cutin} alt="" />
          <div className="cutin-shine" />
          <div className="cutin-caption">
            <div className="cutin-tag-row">
              <span className="cutin-badge" id="cutinBadge">
                {cutinTheme?.badge || 'EX THINK · 深度思考解放'}
              </span>
              <span
                className={`cutin-tier-pill${cutinTier > 1 ? '' : ' hidden'}`}
                id="cutinTierPill"
              >
                {cutinTheme?.tierCode || `STAGE ${cutinTheme?.tierRoman || cutinTier}`}
              </span>
              <span className="cutin-sub-en">OVERCLOCK</span>
            </div>
            <strong className="cutin-title" id="cutinTitle">
              {cutinTheme?.title || '<think> 开源鲸落 · 深海极光潮'}
            </strong>
            <div className="cutin-desc" id="cutinDesc">
              {cutinTheme?.desc || '消弹化晶 · 三段裂空蓝鲸风暴 + 开源觉醒'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Live Wand Strip + Precision EX Ultimate Orb */}
      <footer className="battle-dock">
        <div
          className="wand-dock-panel"
          id="wandDockPanel"
          role="button"
          tabIndex={0}
          aria-label="打开推理链工坊调整技能"
          onClick={(e) => {
            (e.currentTarget as HTMLElement).blur();
            audio.uiClick();
            battleController.openWorkshop(false);
          }}
          onKeyDown={(e) => {
            if (e.code === 'Enter') {
              e.preventDefault();
              (e.currentTarget as HTMLElement).blur();
              audio.uiClick();
              battleController.openWorkshop(false);
            }
          }}
        >
          <div className="wand-dock-head">
            <div className="wand-head-left">
              <span className="wand-dock-tag">推理链</span>
              <span className={`wand-graze-pill tabular${graze > 0 ? ' hot' : ''}`} id="hudGraze">
                擦弹 {graze}
              </span>
              <span
                className={`wand-syn-pill${showSynergy ? '' : ' hidden'}`}
                id="hudSynergyTag"
                style={
                  firstSyn
                    ? ({ '--syn-color': firstSyn.color || '#38BDF8' } as React.CSSProperties)
                    : undefined
                }
              >
                {firstSyn
                  ? activeSynergies.length > 1
                    ? `${firstSyn.short} +${activeSynergies.length - 1}`
                    : firstSyn.short
                  : ''}
              </span>
              <span className={`wand-warn${showTrailingWarn ? '' : ' hidden'}`} id="wandWarnTag">
                末尾增幅可前移
              </span>
            </div>
            <button
              className="wand-edit-btn"
              id="wandEditBtn"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                (e.currentTarget as HTMLElement).blur();
                audio.uiClick();
                battleController.openWorkshop(false);
              }}
            >
              <svg
                viewBox="0 0 16 16"
                width="11"
                height="11"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="2" y1="4.5" x2="14" y2="4.5" />
                <circle cx="6" cy="4.5" r="1.6" fill="currentColor" />
                <line x1="2" y1="11.5" x2="14" y2="11.5" />
                <circle cx="10.5" cy="11.5" r="1.6" fill="currentColor" />
              </svg>
              <span>编排</span>
            </button>
          </div>
          <BottomWandStrip wandSlots={wandSlots} pulsingSlotUid={pulsingSlotUid} />
        </div>

        <button
          className={`ult-btn${exReady ? ' ready' : ''}`}
          id="btnUltimate"
          type="button"
          disabled={!exReady}
          data-tier={String(formTier)}
          style={{ '--ult-pct': clampedUlt } as React.CSSProperties}
          aria-label="释放奥义"
          onPointerDown={handleFireUlt}
          onClick={handleFireUlt}
        >
          <svg className="ult-svg-ring" viewBox="0 0 84 84" aria-hidden="true">
            <circle className="ult-track" cx="42" cy="42" r="38" />
            <circle
              className="ult-arc"
              id="ultRingArc"
              cx="42"
              cy="42"
              r="38"
              strokeDasharray={ULT_CIRCUMFERENCE}
              strokeDashoffset={ultDashOffset}
            />
          </svg>
          <span className="ult-core">
            <span className="ult-icon" id="ultIconSlot">
              <ArtIcon slot="icon-ultimate" className="ult-icon-img" />
            </span>
            <span className="ult-vignette" />
            <span className="ult-readout">
              <span className="ult-sub-tag" id="ultSubTag">
                {ultSubTag}
              </span>
              <span className="ult-label tabular" id="ultLabel">
                {exReady ? '奥义!' : `${rawUltPct}%`}
              </span>
            </span>
          </span>
        </button>
      </footer>
    </section>
  );
};
