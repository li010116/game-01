import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PULL_COST } from '@/data/gacha';
import { RUNE_DEFS, STARTER_LOADOUTS } from '@/data/runes';
import { getSkinDef, MEME_SKIN_IDS, SKIN_LIST } from '@/data/skins';
import { buildCombatLoadout } from '@/domain/gacha/engine';
import { getArtUrl, preloadSkinArt } from '@/services/art/ArtManager';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { isMobileControlEnv } from '@/services/viewport';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { DifficultyId, RuneId, SkinId } from '@/types';
import { ArtIcon, ArtImage } from '@/ui/common/ArtImage';

const LOCKED_MEME_TAB_LABELS: Partial<Record<SkinId, string>> = {
  ascend: '黑影嘉宾 06',
  rheostat: '黑影嘉宾 07',
  fortune: '黑影嘉宾 08',
  ptx: '黑影嘉宾 09',
  quant: '黑影嘉宾 10',
  busy: '黑影嘉宾 11',
};

const DIFFICULTY_OPTIONS: Array<{ id: DifficultyId; label: string; extraClass?: string }> = [
  { id: 'easy', label: '学院见习' },
  { id: 'normal', label: '魔导实战' },
  { id: 'nightmare', label: '深渊噩梦 ×1.5', extraClass: 'nightmare' },
];

interface StarterPresetView {
  id: string;
  title: string;
  tabTitle: string;
  accent: string;
  tag: string;
  desc: string;
  runes: [RuneId, RuneId, RuneId];
  isCustom?: boolean;
}

const ChevronSvg: React.FC = () => (
  <svg
    className="st-chev"
    viewBox="0 0 12 12"
    width="10"
    height="10"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 2.5L7.5 6L4 9.5" />
  </svg>
);

export const TitleScreen: React.FC = () => {
  const screen = useGameStore((s) => s.screen);
  const skin = useGameStore((s) => s.skin);
  const starterId = useGameStore((s) => s.starterId);
  const customStarterRunes = useGameStore((s) => s.customStarterRunes);
  const difficulty = useGameStore((s) => s.difficulty);
  const muted = useGameStore((s) => s.muted);
  const saveRev = useGameStore((s) => s.saveRev);

  const selectSkin = useGameStore((s) => s.selectSkin);
  const setStarterId = useGameStore((s) => s.setStarterId);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const openModal = useGameStore((s) => s.openModal);
  const openCustomStarter = useGameStore((s) => s.openCustomStarter);
  const openSkinReveal = useGameStore((s) => s.openSkinReveal);
  const openGacha = useGameStore((s) => s.openGacha);
  const openRewardThanks = useGameStore((s) => s.openRewardThanks);
  const showToast = useGameStore((s) => s.showToast);
  const bumpSaveRev = useGameStore((s) => s.bumpSaveRev);

  const skinBarRef = useRef<HTMLDivElement>(null);
  const heroTapCountRef = useRef(0);
  const heroTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const swipeRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const currentSkinDef = getSkinDef(skin);
  const [displayedStandingSlot, setDisplayedStandingSlot] = useState(currentSkinDef.standing);
  const [heroSwitching, setHeroSwitching] = useState(false);

  // Clear easter-egg tap timer on unmount
  useEffect(() => {
    return () => {
      if (heroTapTimerRef.current) {
        clearTimeout(heroTapTimerRef.current);
        heroTapTimerRef.current = null;
      }
    };
  }, []);

  // Smooth standing art transition when skin changes
  useEffect(() => {
    const targetSlot = getSkinDef(skin).standing;
    preloadSkinArt(skin);
    if (targetSlot === displayedStandingSlot) {
      setHeroSwitching(false);
      return;
    }

    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    setHeroSwitching(true);
    switchTimerRef.current = setTimeout(() => {
      setDisplayedStandingSlot(targetSlot);
      setHeroSwitching(false);
      switchTimerRef.current = null;
    }, 130);

    return () => {
      if (switchTimerRef.current) {
        clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }
    };
  }, [skin, displayedStandingSlot]);

  // Center active skin tab in horizontal scroll bar
  useEffect(() => {
    if (screen !== 'title') return;
    const bar = skinBarRef.current;
    if (!bar) return;
    const activeBtn = bar.querySelector<HTMLButtonElement>(`.skin-tab[data-skin="${skin}"]`);
    activeBtn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [skin, screen]);

  // Cleanup tap timer on unmount
  useEffect(() => {
    return () => {
      if (heroTapTimerRef.current) clearTimeout(heroTapTimerRef.current);
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  const gachaSnapshot = useMemo(() => {
    void saveRev;
    const g = toySDK.getGacha();
    const pullsAvail = (g.tickets || 0) + Math.floor((g.tokens || 0) / PULL_COST);
    const ownedCount = Object.keys(g.owned || {}).length;
    const loadout = buildCombatLoadout(g);
    return { g, pullsAvail, ownedCount, loadout };
  }, [saveRev, screen]);

  const starterPresets = useMemo<StarterPresetView[]>(
    () => [
      ...STARTER_LOADOUTS.map((st) => ({
        id: st.id,
        title: st.title,
        tabTitle: st.tabTitle || st.title,
        accent: st.accent || '#38BDF8',
        tag: st.tag,
        desc: st.desc,
        runes: st.runes,
      })),
      {
        id: 'custom',
        title: '自选拼装起手',
        tabTitle: '自选拼装',
        accent: '#FACC15',
        tag: '自由搭配 · 分享导入',
        desc: '点击上方词条或编辑按钮，自由搭配 3 枚起手词条',
        runes: customStarterRunes,
        isCustom: true,
      },
    ],
    [customStarterRunes]
  );

  if (screen !== 'title') return null;

  const isLocked = !toySDK.isSkinUnlocked(skin);
  const normalizedStarterId = starterId === 'custom_diy' ? 'custom' : starterId;
  const activeStarter =
    starterPresets.find((s) => s.id === normalizedStarterId) || starterPresets[0];
  const bgTitleUrl = getArtUrl('bg-title');
  const controlTip = isMobileControlEnv()
    ? '单指拖拽走位 · 擦弹充能 · 双击屏幕释放奥义'
    : '鼠标 / WASD 走位 · 擦弹充能 · 右键或空格释放奥义';

  const handleSelectSkin = (nextId: SkinId) => {
    preloadSkinArt(nextId);
    selectSkin(nextId);
  };

  const stepSkin = (delta: number) => {
    const idx = Math.max(
      0,
      SKIN_LIST.findIndex((s) => s.id === skin)
    );
    const nextIdx = (idx + delta + SKIN_LIST.length) % SKIN_LIST.length;
    audio.uiClick();
    handleSelectSkin(SKIN_LIST[nextIdx].id);
  };

  const handleHeroTap = () => {
    if (toySDK.getGacha().claimedGifts?.eggTap) return;
    heroTapCountRef.current += 1;
    if (heroTapTimerRef.current) clearTimeout(heroTapTimerRef.current);
    heroTapTimerRef.current = setTimeout(() => {
      heroTapCountRef.current = 0;
      heroTapTimerRef.current = null;
    }, 2200);

    const count = heroTapCountRef.current;
    if (count === 3 || count === 4) {
      audio.uiClick();
      showToast(`别戳了别戳了…要掉算力晶石了 (${count}/5)`, 1100);
    } else if (count >= 5) {
      heroTapCountRef.current = 0;
      const gRes = toySDK.claimEggTapGift();
      if (gRes.ok) {
        audio.gachaTicket();
        bumpSaveRev();
        battleController.fireConfetti('normal');
        showToast(`隐藏彩蛋触发！白嫖 5 连 (+${gRes.tokens} 算力晶石) 已入账！`, 2800);
        openRewardThanks({
          kicker: 'EASTER EGG // 隐藏彩蛋',
          amountText: '+5 抽',
          tokenText: '+800 算力已入账',
          title: '戳戳隐藏彩蛋触发！',
          desc: `白嫖 5 连 (+${gRes.tokens} 算力晶石) 已入账，小鲸鱼已备好炼丹池，快去把限定皮肤和 UR 抱回家吧～`,
          goGacha: true,
        });
      }
    }
  };

  const handleTouchStart: React.TouchEventHandler<HTMLElement> = (e) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('#skinBar, #starterGrid, #diffBar, #gachaLoadoutStrip, button, input')) {
      swipeRef.current.active = false;
      return;
    }
    swipeRef.current = {
      active: true,
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd: React.TouchEventHandler<HTMLElement> = (e) => {
    if (!swipeRef.current.active || !e.changedTouches.length) return;
    swipeRef.current.active = false;
    const dx = e.changedTouches[0].clientX - swipeRef.current.x;
    const dy = e.changedTouches[0].clientY - swipeRef.current.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      stepSkin(dx < 0 ? 1 : -1);
    }
  };

  const { pullsAvail, ownedCount, loadout } = gachaSnapshot;
  const hasLoadout = Boolean(loadout.assist) || loadout.chips.length > 0;
  const glsCtaText = hasLoadout
    ? pullsAvail >= 10
      ? `可十连 (${pullsAvail}抽) →`
      : `装配 (${ownedCount}/36) →`
    : pullsAvail >= 1
      ? `去抽卡 (${pullsAvail}) →`
      : '炼丹池 →';

  return (
    <section
      className={`title-screen${isLocked ? ' is-mystery-skin' : ''}`}
      id="titleScreen"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="title-bg"
        id="titleBg"
        style={bgTitleUrl ? { backgroundImage: `url("${bgTitleUrl}")` } : undefined}
      />
      <div className="title-scrim" />

      <div className="title-hero-stage" id="titleHeroStage">
        <div className="title-bg-word" id="titleBgWord">
          {isLocked ? 'CLASSIFIED // ???' : currentSkinDef.bgWord}
        </div>
        <ArtImage
          id="titleHeroImg"
          slot={displayedStandingSlot}
          className={`title-hero-img${heroSwitching ? ' switching' : ''}${isLocked ? ' is-locked' : ''}`}
          alt={isLocked ? '神秘黑影皮肤' : currentSkinDef.name}
          onClick={handleHeroTap}
        />
        <button
          className="hero-nav-arrow left"
          id="btnPrevSkin"
          type="button"
          aria-label="上一个皮肤"
          onClick={() => stepSkin(-1)}
        >
          ‹
        </button>
        <button
          className="hero-nav-arrow right"
          id="btnNextSkin"
          type="button"
          aria-label="下一个皮肤"
          onClick={() => stepSkin(1)}
        >
          ›
        </button>
      </div>

      <header className="title-top-bar">
        <div className="title-top-actions">
          <button
            className={`nav-btn nav-btn-gacha${pullsAvail >= 10 ? ' hot' : ''}`}
            id="btnTitleGacha"
            type="button"
            onClick={() => {
              audio.uiClick();
              openGacha('pull');
            }}
          >
            炼丹
            <span
              className={`gacha-nav-badge${pullsAvail <= 0 ? ' hidden' : ''}`}
              id="gachaNavBadge"
            >
              {pullsAvail > 99 ? '99+' : String(pullsAvail)}
            </span>
          </button>
          <button
            className="nav-btn nav-btn-egg"
            id="btnTitleSupport"
            type="button"
            onClick={() => {
              audio.uiClick();
              openSkinReveal(MEME_SKIN_IDS.has(skin) ? skin : 'ascend');
            }}
          >
            福利
          </button>
          <button
            className="nav-btn"
            id="btnTitleGuide"
            type="button"
            onClick={() => {
              audio.uiClick();
              openModal('guide');
            }}
          >
            玩法
          </button>
          <button
            className="nav-btn"
            id="btnTitleCodex"
            type="button"
            onClick={() => {
              audio.uiClick();
              openModal('codex');
            }}
          >
            图鉴
          </button>
          <button
            className="nav-btn"
            id="btnTitleRank"
            type="button"
            onClick={() => {
              audio.uiClick();
              openModal('rank');
            }}
          >
            <span id="icoTitleTrophy">
              <ArtIcon slot="icon-trophy" className="hud-art-icon" />
            </span>
            榜单
          </button>
          <button
            className="nav-btn"
            id="btnTitleMute"
            type="button"
            onClick={() => toggleMute()}
          >
            {muted ? '静音' : '音效'}
          </button>
        </div>
      </header>

      <div className="title-bottom-deck">
        <button
          className={`hero-mystery-pill${isLocked ? '' : ' hidden'}`}
          id="heroMysteryPill"
          type="button"
          onClick={() => {
            audio.uiClick();
            openSkinReveal(skin);
          }}
        >
          ? 黑影里藏了谁 · 点我揭晓
        </button>

        <div className="title-lockup">
          <div className="title-eyebrow">OPEN-SOURCE PROTOCOL // 16 BOSSES · 14 ANOMALIES</div>
          <h1 className="title-main">
            梁圣驭鲸<span className="title-sub-accent">大肥鱼狂轰大模型</span>
          </h1>
        </div>

        {/* 11-Skin Protagonist Outfit Switcher */}
        <div className="skin-bar" id="skinBar" ref={skinBarRef} role="radiogroup" aria-label="主角装扮选择">
          {SKIN_LIST.map((sk) => {
            const skLocked = !toySDK.isSkinUnlocked(sk.id);
            const active = sk.id === skin;
            const label = skLocked ? LOCKED_MEME_TAB_LABELS[sk.id] || '黑影嘉宾' : sk.short;
            return (
              <button
                key={sk.id}
                className={`skin-tab${active ? ' active' : ''}${skLocked ? ' locked' : ''}`}
                data-skin={sk.id}
                type="button"
                role="radio"
                aria-checked={active}
                style={{ '--skin-accent': sk.accent } as React.CSSProperties}
                onClick={() => {
                  audio.uiClick();
                  if (skLocked && skin === sk.id) {
                    openSkinReveal(sk.id);
                    return;
                  }
                  handleSelectSkin(sk.id);
                }}
              >
                <ArtImage className="skin-tab-ava" slot={sk.chibi} alt="" decoding="async" />
                <span className="skin-tab-meta">
                  <span className="skin-code">
                    {sk.code}
                    {skLocked && <span className="skin-lock-tag">炼丹</span>}
                  </span>
                  <strong>{label}</strong>
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Gacha Assist & Chips Loadout Strip */}
        <button
          className="gacha-loadout-strip"
          id="gachaLoadoutStrip"
          type="button"
          aria-label="打开算力炼丹池与助战装配"
          onClick={() => {
            audio.uiClick();
            openGacha(ownedCount > 0 ? 'vault' : 'pull');
          }}
        >
          <div className="gls-left" id="glsContent">
            <span className="gls-badge">算力外挂</span>
            {hasLoadout ? (
              <>
                {loadout.assist ? (
                  <span className="gls-assist">
                    <ArtImage
                      className="gls-ava"
                      slot={loadout.assist.card.thumb || loadout.assist.card.art}
                      alt=""
                    />
                    <span className="gls-a-txt">
                      <b>{loadout.assist.card.short}</b>
                      <i className={`gls-star r-${loadout.assist.card.rarity}`}>
                        ★{loadout.assist.star}
                      </i>
                    </span>
                  </span>
                ) : (
                  <span className="gls-no-assist">未装助战</span>
                )}
                <span className="gls-chips">
                  {loadout.chips.map((c) => (
                    <span key={c.id} className="gls-chip" title={c.card.name}>
                      <ArtImage slot={c.card.thumb} alt="" />
                    </span>
                  ))}
                </span>
              </>
            ) : (
              <span className="gls-empty">
                {pullsAvail >= 10
                  ? `免费 ${pullsAvail} 连就绪 · 抽大模型助战 & 限定皮肤！`
                  : '抽大模型助战、限定皮肤与调参芯片'}
              </span>
            )}
          </div>
          <span className="gls-cta" id="glsCta">
            {glsCtaText}
          </span>
        </button>

        {/* Starter Loadout Selector */}
        <div className="starter-section">
          <div className="section-micro-head">
            <span>初始推理链流派</span>
            <button
              className="link-micro-btn"
              id="btnImportCode"
              type="button"
              onClick={() => {
                audio.uiClick();
                openModal('import');
              }}
            >
              导入 BD 码
            </button>
          </div>
          <div
            className="starter-deck"
            id="starterGrid"
            style={{ '--deck-accent': activeStarter.accent } as React.CSSProperties}
          >
            <div className="starter-tabs" role="tablist" aria-label="初始推理链流派">
              {starterPresets.map((st) => {
                const isAct = st.id === activeStarter.id;
                return (
                  <button
                    key={st.id}
                    className={`starter-tab${isAct ? ' active' : ''}`}
                    data-id={st.id}
                    style={{ '--tab-accent': st.accent } as React.CSSProperties}
                    type="button"
                    role="tab"
                    aria-selected={isAct}
                    onClick={() => {
                      audio.uiClick();
                      if (st.isCustom && normalizedStarterId === 'custom') {
                        openCustomStarter(0);
                        return;
                      }
                      setStarterId(st.id);
                    }}
                  >
                    <span className="st-tab-dot" />
                    <span className="st-tab-lbl">{st.tabTitle}</span>
                  </button>
                );
              })}
            </div>

            <div className="starter-preview" key={activeStarter.id}>
              <div className="st-chain">
                {activeStarter.runes.map((runeId, idx) => {
                  const def = RUNE_DEFS[runeId] || RUNE_DEFS.whale_tide;
                  return (
                    <React.Fragment key={`${activeStarter.id}-${idx}-${runeId}`}>
                      {idx > 0 && <ChevronSvg />}
                      <div
                        className={`st-node kind-${def.kind}${activeStarter.isCustom ? ' editable' : ''}`}
                        data-slot-idx={idx}
                        onClick={
                          activeStarter.isCustom
                            ? () => {
                                audio.uiClick();
                                openCustomStarter(idx);
                              }
                            : undefined
                        }
                      >
                        <div className="st-node-frame">
                          <ArtIcon slot={`icon-${def.id}`} className="st-node-img" />
                        </div>
                        <span className="st-node-lbl">{def.short}</span>
                      </div>
                    </React.Fragment>
                  );
                })}
                {activeStarter.isCustom && (
                  <button
                    className="st-edit-pill"
                    id="btnEditCustomStarter"
                    type="button"
                    onClick={() => {
                      audio.uiClick();
                      openCustomStarter(0);
                    }}
                  >
                    编辑词条
                  </button>
                )}
              </div>
              <div className="st-divider" aria-hidden="true" />
              <div className="st-meta">
                <div className="st-meta-tag">{activeStarter.tag}</div>
                <div className="st-meta-desc">{activeStarter.desc}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Difficulty + Primary Arcade CTA */}
        <div className="title-cta-wrap">
          <div className="diff-bar" id="diffBar" role="radiogroup" aria-label="难度选择">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const isAct = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  className={`diff-pill${opt.extraClass ? ` ${opt.extraClass}` : ''}${isAct ? ' active' : ''}`}
                  data-diff={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isAct}
                  onClick={() => {
                    audio.uiClick();
                    setDifficulty(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <button
            className="btn-arcade-primary"
            id="btnStartGame"
            type="button"
            onClick={() => {
              audio.uiClick();
              battleController.startBattle();
            }}
          >
            <span>展开推理链 · 狂轰大模型</span>
            <span className="btn-arrow">→</span>
          </button>
          <div className="title-control-tip" id="titleControlTip">
            {controlTip}
          </div>
        </div>
      </div>
    </section>
  );
};
