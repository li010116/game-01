import React, { useMemo, useRef, useState } from 'react';
import {
  GACHA_BANNERS,
  GACHA_CARD_LIST,
  RARITY_META,
  getBanner,
  getGachaCard,
} from '@/data/gacha';
import { getPullCostBreakdown } from '@/domain/gacha/engine';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';
import type { GachaRarity, PullCostBreakdown } from '@/types';

type VaultFilter = 'all' | 'assist' | 'skin' | 'chip' | 'UR' | 'SSR' | 'owned';
type ShopFilter = 'all' | GachaRarity;

function formatPullCostText(cost: PullCostBreakdown): string {
  if (cost.useTickets > 0 && cost.useTokens > 0) {
    return `${cost.useTickets} 券 + ${cost.useTokens} 算力`;
  }
  if (cost.useTickets > 0) return `${cost.useTickets} 抽卡券`;
  return `${cost.useTokens} 算力`;
}

export const GachaModal: React.FC = () => {
  const gachaOpen = useGameStore((s) => s.gachaOpen);
  const gachaTab = useGameStore((s) => s.gachaTab);
  const gachaBannerId = useGameStore((s) => s.gachaBannerId);
  const equippedSkin = useGameStore((s) => s.equippedSkin);
  const saveRev = useGameStore((s) => s.saveRev);

  const closeModal = useGameStore((s) => s.closeModal);
  const setGachaTab = useGameStore((s) => s.setGachaTab);
  const setGachaBannerId = useGameStore((s) => s.setGachaBannerId);
  const openSkinReveal = useGameStore((s) => s.openSkinReveal);
  const openGachaRitual = useGameStore((s) => s.openGachaRitual);
  const bumpSaveRev = useGameStore((s) => s.bumpSaveRev);
  const selectSkin = useGameStore((s) => s.selectSkin);
  const showToast = useGameStore((s) => s.showToast);

  const [ratesOpen, setRatesOpen] = useState(false);
  const [vaultFilter, setVaultFilter] = useState<VaultFilter>('all');
  const [vaultSelectedId, setVaultSelectedId] = useState<string | null>(null);
  const [shopFilter, setShopFilter] = useState<ShopFilter>('all');

  const lastPullAtRef = useRef(0);

  // Re-read live gacha state whenever saveRev or open/tab state updates
  const gacha = useMemo(() => {
    void saveRev;
    return toySDK.getGacha();
  }, [saveRev, gachaOpen, gachaTab]);

  const banner = useMemo(() => getBanner(gachaBannerId), [gachaBannerId]);

  const cost1 = useMemo(() => {
    void saveRev;
    return getPullCostBreakdown(gacha, 1);
  }, [gacha, saveRev]);
  const cost10 = useMemo(() => {
    void saveRev;
    return getPullCostBreakdown(gacha, 10);
  }, [gacha, saveRev]);

  const vaultCards = useMemo(() => {
    void saveRev;
    const owned = gacha.owned || {};
    return [...GACHA_CARD_LIST]
      .sort((a, b) => {
        const oa = owned[a.id] ? 1 : 0;
        const ob = owned[b.id] ? 1 : 0;
        if (oa !== ob) return ob - oa;
        return RARITY_META[b.rarity].order - RARITY_META[a.rarity].order;
      })
      .filter((c) => {
        if (vaultFilter === 'assist') return c.kind === 'assist';
        if (vaultFilter === 'skin') return c.kind === 'skin';
        if (vaultFilter === 'chip') return c.kind === 'chip';
        if (vaultFilter === 'UR') return c.rarity === 'UR';
        if (vaultFilter === 'SSR') return c.rarity === 'SSR';
        if (vaultFilter === 'owned') return Boolean(owned[c.id]);
        return true;
      });
  }, [gacha, vaultFilter, saveRev]);

  const shopCards = useMemo(() => {
    return [...GACHA_CARD_LIST]
      .filter((c) => shopFilter === 'all' || c.rarity === shopFilter)
      .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order);
  }, [shopFilter]);

  if (!gachaOpen) return null;

  const handleClose = () => {
    audio.uiClick();
    closeModal('gacha');
    if (toySDK.dirty) {
      void toySDK.flushSave(false);
    }
    bumpSaveRev();
  };

  const handlePull = (count: 1 | 10) => {
    const now = performance.now();
    if (now - lastPullAtRef.current < 450) return;
    lastPullAtRef.current = now;

    const outcome = toySDK.pullGacha(banner.id, count);
    if (!outcome.ok) {
      audio.uiClick();
      showToast(outcome.reason || '算力晶石不足，打一局或领免费福利吧！', 2600);
      return;
    }
    bumpSaveRev();
    openGachaRitual(outcome);
  };

  const handleUnequipAssist = () => {
    audio.uiClick();
    toySDK.equipAssist(null);
    bumpSaveRev();
  };

  const handleToggleChip = (cardId: string) => {
    audio.uiClick();
    toySDK.toggleEquipChip(cardId);
    bumpSaveRev();
  };

  const handleExchange = (cardId: string) => {
    const res = toySDK.exchangeGachaCard(cardId);
    if (!res.ok) {
      audio.uiClick();
      showToast(res.reason || '兑换失败');
      return;
    }
    audio.gachaReveal(res.card.rarity);
    if (res.card.rarity === 'UR') {
      battleController.fireConfetti('big');
    } else if (res.card.rarity === 'SSR') {
      battleController.fireConfetti('normal');
    }
    if (res.card.kind === 'skin' && res.isNew && res.card.skinId) {
      selectSkin(res.card.skinId);
      showToast(`粉尘兑换成功！已解锁限定皮肤「${res.card.short}」`, 2600);
    } else {
      showToast(
        res.isNew
          ? `已兑换解锁「${res.card.short}」！`
          : `「${res.card.short}」升星至 ★${res.newStar}！`,
        2400,
      );
    }
    bumpSaveRev();
  };

  const eqAssist = gacha.equipped?.assist ? getGachaCard(gacha.equipped.assist) : null;
  const eqChips = (gacha.equipped?.chips || [])
    .map((id) => getGachaCard(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const inspectedCard = vaultSelectedId ? getGachaCard(vaultSelectedId) : null;
  const inspectedStar = inspectedCard ? gacha.owned?.[inspectedCard.id] || 0 : 0;
  const inspectedEquipped = inspectedCard
    ? gacha.equipped?.assist === inspectedCard.id ||
      (gacha.equipped?.chips || []).includes(inspectedCard.id)
    : false;
  const inspectedSkinWorn = Boolean(
    inspectedCard && inspectedCard.kind === 'skin' && inspectedCard.skinId === equippedSkin,
  );

  const pitySsr = gacha.pitySsr || 0;
  const pityUr = gacha.pityUr || 0;
  const pityUrPct = Math.min(100, (pityUr / 50) * 100);

  return (
    <div
      className="modal-mask"
      id="gachaModal"
      role="dialog"
      aria-modal="true"
      aria-label="大肥鱼抽卡工坊"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box gacha-box">
        <div className="gacha-head">
          <div>
            <div className="modal-eyebrow">MODEL ALCHEMY // 零氪算力炼丹池</div>
            <h2 className="modal-title">大肥鱼抽卡工坊</h2>
          </div>
          <button className="nav-btn" id="btnCloseGacha" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="gacha-wallet-bar" id="gachaWalletBar">
          <div className="gw-pill tokens">
            <span className="gw-lbl">算力</span>
            <strong className="tabular" id="gwTokens">
              {(gacha.tokens || 0).toLocaleString()}
            </strong>
          </div>
          <div className="gw-pill tickets">
            <span className="gw-lbl">抽卡券</span>
            <strong className="tabular" id="gwTickets">
              {gacha.tickets || 0}
            </strong>
          </div>
          <div className="gw-pill shards">
            <span className="gw-lbl">粉尘</span>
            <strong className="tabular" id="gwShards">
              {gacha.shards || 0}
            </strong>
          </div>
          <button
            className="gw-gift-btn"
            id="btnGachaOpenGifts"
            type="button"
            onClick={() => {
              audio.uiClick();
              openSkinReveal('ascend');
            }}
          >
            + 领福利
          </button>
        </div>

        <div className="gacha-main-tabs" id="gachaMainTabs" role="tablist">
          {(
            [
              { id: 'pull', label: '炼丹池' },
              { id: 'vault', label: '仓库配装' },
              { id: 'shop', label: '碎片商店' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              className={`gacha-mtab${gachaTab === t.id ? ' active' : ''}`}
              data-gtab={t.id}
              role="tab"
              aria-selected={gachaTab === t.id}
              type="button"
              onClick={() => {
                audio.uiClick();
                setGachaTab(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: PULL BANNERS */}
        {gachaTab === 'pull' && (
          <div className="gacha-panel" id="gachaPanelPull">
            <div className="gacha-banner-tabs" id="gachaBannerTabs">
              {GACHA_BANNERS.map((b) => (
                <button
                  key={b.id}
                  className={`gb-tab${b.id === banner.id ? ' active' : ''}`}
                  data-banner={b.id}
                  type="button"
                  style={{ '--b-acc': b.accent } as React.CSSProperties}
                  onClick={() => {
                    audio.uiClick();
                    setGachaBannerId(b.id);
                  }}
                >
                  <span>{b.short}</span>
                </button>
              ))}
            </div>

            <div
              className="gacha-stage-card"
              id="gachaStageCard"
              style={
                {
                  '--b-acc': banner.accent,
                  '--b-acc2': banner.accent2,
                } as React.CSSProperties
              }
            >
              <div className="gsc-glow" />
              <div className="gsc-art-wrap">
                <ArtImage
                  className="gsc-hero-img"
                  id="gscHeroImg"
                  slot={banner.heroArt}
                  alt={banner.name}
                />
                <div className="gsc-sub-row" id="gscSubRow">
                  {(banner.subArts || []).map((slot) => (
                    <span className="gsc-sub-ava" key={slot}>
                      <ArtImage slot={slot} alt="" />
                    </span>
                  ))}
                </div>
              </div>
              <div className="gsc-meta">
                <div className="gsc-eyebrow" id="gscEyebrow">
                  {banner.eyebrow}
                </div>
                <strong className="gsc-name" id="gscName">
                  {banner.name}
                </strong>
                <p className="gsc-tag" id="gscTag">
                  {banner.tagline}
                </p>
                <div className="gsc-up-chips" id="gscUpChips">
                  {banner.upIds.slice(0, 6).map((id) => {
                    const c = getGachaCard(id);
                    if (!c) return null;
                    const owned = Boolean(gacha.owned?.[id]);
                    return (
                      <span
                        key={id}
                        className={`gsc-up-pill r-${c.rarity}${owned ? ' owned' : ''}`}
                      >
                        {c.rarity} · {c.short}
                        {owned ? ' ✓' : ''}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="gacha-pity-box">
              <div className="gp-row">
                <span className="gp-lbl">
                  SSR 保底{' '}
                  <strong className="tabular" id="gpSsrText">
                    {pitySsr}/20
                  </strong>
                </span>
                <span className="gp-lbl ur">
                  UR 大保底{' '}
                  <strong className="tabular" id="gpUrText">
                    {pityUr}/50
                  </strong>
                </span>
                <button
                  className="gp-rate-btn"
                  id="btnGachaRates"
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setRatesOpen((v) => !v);
                  }}
                >
                  概率与规则
                </button>
              </div>
              <div className="gp-bar-track">
                <i className="gp-bar-fill" id="gpUrFill" style={{ width: `${pityUrPct}%` }} />
              </div>
              {ratesOpen && (
                <div className="gacha-rates-drawer" id="gachaRatesDrawer">
                  <div>
                    <b>透明概率：</b>UR <code>1.4%</code>（42抽起软保底递增，<b>50抽必出UR</b>）·
                    SSR <code>10%</code>（<b>20抽必出SSR+</b>）· SR <code>28%</code>
                    （十连保底SR+）· R <code>60.6%</code>。
                  </div>
                  <div>
                    <b>双池共享保底：</b>当期 UP 卡占对应稀有度 <code>58%</code>；重复卡自动升星
                    （最高 ★5）并返还蒸馏粉尘，可在「碎片商店」直接指定兑换！
                  </div>
                  <div>
                    <b>算力获取：</b>每局结算必送 <code>600~2200</code> 算力，每位首领首杀另奖{' '}
                    <code>+320</code>，局内击破「脏缓存宝箱怪」可爆抽卡券！
                  </div>
                </div>
              )}
            </div>

            <div className="gacha-pull-actions">
              <button
                className={`btn-pull-one${cost1.canAfford ? '' : ' insufficient'}`}
                id="btnPullOne"
                type="button"
                onClick={() => handlePull(1)}
              >
                <span className="bp-title">单抽炼丹</span>
                <span className="bp-cost tabular" id="pullOneCost">
                  {formatPullCostText(cost1)}
                </span>
              </button>
              <button
                className={`btn-pull-ten${cost10.canAfford ? '' : ' insufficient'}`}
                id="btnPullTen"
                type="button"
                onClick={() => handlePull(10)}
              >
                <span className="bp-badge">必出 SR+</span>
                <span className="bp-title">十连炼丹</span>
                <span className="bp-cost tabular" id="pullTenCost">
                  {formatPullCostText(cost10)}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: VAULT & COMBAT LOADOUT */}
        {gachaTab === 'vault' && (
          <div className="gacha-panel" id="gachaPanelVault">
            <div className="vault-loadout-dock" id="vaultLoadoutDock">
              <div className="vld-row">
                {eqAssist ? (
                  <button
                    className={`vld-slot filled r-${eqAssist.rarity}`}
                    data-unequip="assist"
                    type="button"
                    onClick={handleUnequipAssist}
                  >
                    <ArtImage slot={eqAssist.thumb || eqAssist.art} alt={eqAssist.short} />
                    <div className="vld-meta">
                      <span className="vld-kicker">
                        主助战 · ★{gacha.owned?.[eqAssist.id] || 1}
                      </span>
                      <strong>{eqAssist.short}</strong>
                    </div>
                    <span className="vld-x">×</span>
                  </button>
                ) : (
                  <div className="vld-slot empty">
                    <span className="vld-kicker">主助战槽</span>
                    <strong>未装配</strong>
                  </div>
                )}

                {[0, 1].map((slotIdx) => {
                  const ch = eqChips[slotIdx];
                  if (!ch) {
                    return (
                      <div key={`chip-empty-${slotIdx}`} className="vld-slot chip empty">
                        <span className="vld-kicker">芯片 0{slotIdx + 1}</span>
                        <strong>空槽</strong>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={ch.id}
                      className={`vld-slot chip filled r-${ch.rarity}`}
                      data-unequip-chip={ch.id}
                      type="button"
                      onClick={() => handleToggleChip(ch.id)}
                    >
                      <ArtImage slot={ch.thumb || ch.art} alt={ch.short} />
                      <div className="vld-meta">
                        <span className="vld-kicker">芯片 · ★{gacha.owned?.[ch.id] || 1}</span>
                        <strong>{ch.short}</strong>
                      </div>
                      <span className="vld-x">×</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="vault-filter-row" id="vaultFilterRow">
              {(
                [
                  { id: 'all', label: `全部 (${GACHA_CARD_LIST.length})` },
                  { id: 'assist', label: '助战' },
                  { id: 'skin', label: '皮肤' },
                  { id: 'chip', label: '芯片' },
                  { id: 'UR', label: 'UR' },
                  { id: 'SSR', label: 'SSR' },
                  { id: 'owned', label: '已拥有' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  className={`vf-btn${vaultFilter === f.id ? ' active' : ''}`}
                  data-vf={f.id}
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setVaultFilter(f.id);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="vault-scroll">
              <div className="vault-grid" id="vaultGrid">
                {vaultCards.map((c) => {
                  const star = gacha.owned?.[c.id] || 0;
                  const isEq =
                    gacha.equipped?.assist === c.id ||
                    (gacha.equipped?.chips || []).includes(c.id);
                  const isSel = vaultSelectedId === c.id;
                  return (
                    <button
                      key={c.id}
                      className={`v-card r-${c.rarity} ${star > 0 ? 'owned' : 'unowned'}${isEq ? ' equipped' : ''}${isSel ? ' selected' : ''}`}
                      data-card={c.id}
                      type="button"
                      onClick={() => {
                        audio.uiClick();
                        setVaultSelectedId(c.id);
                      }}
                    >
                      <span className="vc-rar">{c.rarity}</span>
                      {isEq ? (
                        <span className="vc-eq-tag">出战</span>
                      ) : c.kind === 'skin' ? (
                        <span className="vc-skin-tag">皮肤</span>
                      ) : null}
                      <ArtImage
                        className="vc-img"
                        slot={c.thumb || c.art}
                        alt={c.short}
                        decoding="async"
                      />
                      <span className="vc-name">{c.short}</span>
                      <span className="vc-star">{star > 0 ? `★${star}` : '未收录'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="vault-inspect" id="vaultInspect">
              {!inspectedCard ? (
                <div className="vi-placeholder">
                  点击任意卡牌查看机制详情，已收录卡牌可一键装配出战。
                </div>
              ) : (
                <>
                  <div className="vi-row">
                    <ArtImage
                      className={`vi-thumb r-${inspectedCard.rarity}`}
                      slot={inspectedCard.thumb || inspectedCard.art}
                      alt={inspectedCard.short}
                    />
                    <div className="vi-body">
                      <div className="vi-head">
                        <span className={`vi-rar r-${inspectedCard.rarity}`}>
                          {inspectedCard.rarity}
                        </span>
                        <strong>{inspectedCard.name}</strong>
                        <span className="vi-star">
                          {inspectedStar > 0 ? `★${inspectedStar}/5` : '未收录'}
                        </span>
                      </div>
                      <div className="vi-skill">
                        <b>{inspectedCard.skillName}：</b>
                        {inspectedCard.describe(Math.max(1, inspectedStar))}
                      </div>
                      <div className="vi-quote">{inspectedCard.quote}</div>
                    </div>
                  </div>

                  {inspectedStar > 0 ? (
                    <div className="vi-actions">
                      <button
                        className="vi-btn primary"
                        id="btnViEquip"
                        type="button"
                        onClick={() => {
                          audio.uiClick();
                          if (inspectedCard.kind === 'chip') {
                            toySDK.toggleEquipChip(inspectedCard.id);
                          } else {
                            toySDK.equipAssist(inspectedCard.id);
                          }
                          bumpSaveRev();
                          showToast(
                            inspectedEquipped
                              ? `已卸下「${inspectedCard.short}」`
                              : `已装配「${inspectedCard.short}」出战！`,
                            1800,
                          );
                        }}
                      >
                        {inspectedEquipped
                          ? '卸下外挂'
                          : inspectedCard.kind === 'chip'
                            ? '装入芯片槽'
                            : '设为助战'}
                      </button>

                      {inspectedCard.kind === 'skin' && inspectedCard.skinId && (
                        <button
                          className="vi-btn gold"
                          id="btnViWearSkin"
                          type="button"
                          onClick={() => {
                            if (!inspectedCard.skinId) return;
                            audio.levelUp();
                            selectSkin(inspectedCard.skinId);
                            bumpSaveRev();
                            showToast(`已换上限定皮肤「${inspectedCard.short}」！`, 2000);
                          }}
                        >
                          {inspectedSkinWorn ? '正穿戴此皮 ✓' : '穿戴此皮肤'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="vi-actions">
                      <button
                        className="vi-btn gold"
                        id="btnViGoShop"
                        type="button"
                        onClick={() => {
                          audio.uiClick();
                          setShopFilter(inspectedCard.rarity);
                          setGachaTab('shop');
                        }}
                      >
                        粉尘黑市直换 ({RARITY_META[inspectedCard.rarity].exchangeCost}粉)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: SHARD EXCHANGE BLACK MARKET */}
        {gachaTab === 'shop' && (
          <div className="gacha-panel" id="gachaPanelShop">
            <div className="shop-intro">
              重复抽卡自动返还<strong>蒸馏粉尘</strong>
              ，可直接定向兑换任意限定皮肤、UR/SSR 巨头或调参芯片（也可用于升星）。
            </div>

            <div className="vault-filter-row" id="shopFilterRow">
              {(
                [
                  { id: 'all', label: '全部' },
                  { id: 'UR', label: 'UR·260' },
                  { id: 'SSR', label: 'SSR·80' },
                  { id: 'SR', label: 'SR·30' },
                  { id: 'R', label: 'R·10' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  className={`vf-btn${shopFilter === f.id ? ' active' : ''}`}
                  data-sf={f.id}
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setShopFilter(f.id);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="vault-scroll">
              <div className="shop-list" id="shopList">
                {shopCards.map((c) => {
                  const star = gacha.owned?.[c.id] || 0;
                  const cost = RARITY_META[c.rarity].exchangeCost;
                  const canBuy = star < 5 && (gacha.shards || 0) >= cost;
                  const btnText =
                    star >= 5
                      ? '已满 ★5'
                      : star === 0
                        ? `兑换 (${cost}粉)`
                        : `升★${star + 1} (${cost}粉)`;
                  return (
                    <div key={c.id} className={`shop-row r-${c.rarity}`}>
                      <ArtImage
                        className="sr-img"
                        slot={c.thumb || c.art}
                        alt={c.short}
                        decoding="async"
                      />
                      <div className="sr-body">
                        <div className="sr-top">
                          <span className={`vi-rar r-${c.rarity}`}>{c.rarity}</span>
                          <strong>{c.short}</strong>
                          <span className="sr-tag">
                            {c.kind === 'skin'
                              ? '皮肤+助战'
                              : c.kind === 'assist'
                                ? '大模型助战'
                                : '调参芯片'}
                          </span>
                          <span className="sr-star">{star > 0 ? `★${star}` : '未拥有'}</span>
                        </div>
                        <div className="sr-desc">{c.describe(Math.max(1, star))}</div>
                      </div>
                      <button
                        className={`sr-buy-btn${canBuy ? ' ready' : ''}`}
                        data-buy={c.id}
                        disabled={star >= 5}
                        type="button"
                        onClick={() => handleExchange(c.id)}
                      >
                        {btnText}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
