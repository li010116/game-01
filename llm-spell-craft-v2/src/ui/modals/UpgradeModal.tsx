import React, { useEffect, useRef } from 'react';
import { RUNE_DEFS } from '@/data/runes';
import { getUpgradePoolState, previewUpgradeImpact } from '@/domain/spells';
import { audio } from '@/services/audio/AudioEngine';
import { battleController } from '@/store/battleController';
import { useGameStore } from '@/store/gameStore';
import type { RuneInstance, UpgradeChoice } from '@/types';
import { ArtIcon } from '@/ui/common/ArtImage';

export const UpgradeModal: React.FC = () => {
  const upgradeOpen = useGameStore((s) => s.upgradeOpen);
  const upgradeEvent = useGameStore((s) => s.upgradeEvent);
  const upgradeChoices = useGameStore((s) => s.upgradeChoices);
  const upgradeRerollsLeft = useGameStore((s) => s.upgradeRerollsLeft);
  const wandSlots = useGameStore((s) => s.wandSlots);
  const backpack = useGameStore((s) => s.backpack);
  const maxSlots = useGameStore((s) => s.maxSlots);
  const hud = useGameStore((s) => s.hud);
  const autoConvertUpgrades = useGameStore((s) => s.autoConvertUpgrades);
  const setAutoConvertUpgrades = useGameStore((s) => s.setAutoConvertUpgrades);
  const showToast = useGameStore((s) => s.showToast);

  const pickedOnceRef = useRef(false);

  useEffect(() => {
    pickedOnceRef.current = false;
  }, [upgradeOpen, upgradeChoices]);

  if (!upgradeOpen) return null;

  const engine = battleController.getEngine();
  const wave = engine?.wave ?? hud?.wave ?? 1;
  const shieldGenLv = engine?.shieldGenLv ?? hud?.shieldGenLv ?? 0;
  const curLevel = upgradeEvent?.level ?? engine?.level ?? hud?.level ?? 1;

  const poolState = getUpgradePoolState({
    wave,
    maxSlots,
    currentSlots: wandSlots,
    backpack,
    shieldGenLv,
  });

  const showOverflow = poolState.wandAllMaxed || poolState.fullyExhausted;
  const overflowStacks = engine?.overflowDmgStacks ?? 0;
  const isNightmare = (engine?.diffKey ?? hud?.diffKey) === 'nightmare';
  const ovUlt = isNightmare ? 16 : 20;
  const ovHp = isNightmare ? 5 : 7;

  const evolution = upgradeEvent?.evolution ?? null;
  const nextForm = upgradeEvent?.nextForm ?? null;
  const activeRunes = wandSlots.filter((r): r is RuneInstance => Boolean(r));

  const handlePick = (choice: UpgradeChoice): void => {
    if (pickedOnceRef.current) return;
    pickedOnceRef.current = true;
    audio.uiClick();
    battleController.selectUpgradeChoice(choice);
  };

  const handleReroll = (): void => {
    if (upgradeRerollsLeft <= 0) return;
    pickedOnceRef.current = false;
    battleController.rerollUpgradeChoices();
  };

  const handleOverflowConvert = (): void => {
    if (pickedOnceRef.current) return;
    pickedOnceRef.current = true;
    audio.uiClick();
    battleController.applyOverflowAndCloseUpgrade();
    showToast(
      overflowStacks < 10
        ? `已转化为补给：全伤 +3% (${overflowStacks + 1}/10) · 奥义 +${ovUlt}% · +50算力`
        : `已转化为补给：防线 +${ovHp} HP · 奥义 +${ovUlt}% · +50算力`,
      2200
    );
  };

  const handleToggleAutoConvert = (): void => {
    audio.uiClick();
    const next = !autoConvertUpgrades;
    setAutoConvertUpgrades(next);
    showToast(
      next
        ? '已开启自动转化：后续宝箱/升级直接转补给不再弹窗（暂停菜单可关闭）'
        : '已关闭自动转化：恢复正常三选一弹窗',
      2400
    );
  };

  const handleOpenWorkshop = (): void => {
    audio.uiClick();
    battleController.openWorkshop(true);
  };

  return (
    <div className="modal-mask" id="upgradeModal" role="dialog" aria-modal="true" aria-label="升级词条选择">
      <div className="modal-box upgrade-box">
        <div className="modal-head-strip">
          <div>
            <div className="modal-eyebrow">LEVEL UP // MODULE SELECTION</div>
            <h2 className="modal-title" id="upgradeTitle">
              {upgradeEvent?.reason || '选择新词条或圣遗物'}
            </h2>
          </div>
        </div>

        {evolution ? (
          <div
            className="evo-banner"
            id="upgradeEvoBanner"
            style={
              {
                '--evo-c1': evolution.color || '#38BDF8',
                '--evo-c2': evolution.color2 || '#FDE047',
              } as React.CSSProperties
            }
          >
            <div className="evo-banner-head">
              <span className="evo-banner-tag">{evolution.code} · 形态进化</span>
              <strong>{evolution.title}</strong>
            </div>
            <div className="evo-banner-perk">✦ {evolution.perkSummary}</div>
            <div className="evo-banner-ult">⚡ {evolution.ultUpgradeDesc}</div>
          </div>
        ) : nextForm ? (
          <div
            className="evo-banner is-progress"
            id="upgradeEvoBanner"
            style={
              {
                '--evo-c1': nextForm.color || '#38BDF8',
                '--evo-c2': nextForm.color2 || '#FDE047',
              } as React.CSSProperties
            }
          >
            <div className="evo-banner-head">
              <span className="evo-banner-tag">进化预告</span>
              <strong>下一形态：{nextForm.title}</strong>
              <span className="evo-banner-remain">
                LV.{nextForm.minLevel} 解锁 · 还差 {Math.max(1, nextForm.minLevel - curLevel)} 级
              </span>
            </div>
          </div>
        ) : null}

        <div className="upgrade-chain-preview" id="upgradeChainPreview">
          {activeRunes.length > 0 ? (
            activeRunes.map((r) => {
              const def = RUNE_DEFS[r.id];
              return (
                <span key={r.uid} className={`defeat-rune-chip kind-${def.kind}`}>
                  <ArtIcon slot={`icon-${r.id}`} className="defeat-rune-ico" alt={def.short} />
                  <span className="defeat-rune-name">
                    {def.short}
                    {r.level > 1 ? `★${r.level}` : ''}
                  </span>
                </span>
              );
            })
          ) : (
            <span>空推理链</span>
          )}
        </div>

        <div className="upgrade-cards" id="upgradeCards">
          {upgradeChoices.map((choice, idx) => {
            const impact = previewUpgradeImpact(choice, wandSlots, backpack, { shieldGenLv });
            const isHot = impact.includes('共鸣') || impact.includes('合成');

            if (choice.type === 'relic') {
              const rel = choice.relic;
              const iconKey = rel.icon || `icon-relic-${rel.id}`;
              return (
                <button
                  key={`relic-${rel.id}-${idx}`}
                  className="up-card kind-relic"
                  type="button"
                  onClick={() => handlePick(choice)}
                >
                  <div className="up-icon">
                    <ArtIcon slot={iconKey} className="art-icon" alt={rel.name} />
                  </div>
                  <div className="up-body">
                    <div className="up-top">
                      <strong>{rel.name}</strong>
                      <span className="up-badge">{choice.badge}</span>
                    </div>
                    <div className="up-desc">{rel.desc}</div>
                    <div className="up-impact">{impact}</div>
                  </div>
                </button>
              );
            }

            const def = RUNE_DEFS[choice.id];
            const star = choice.level > 1 ? ` ★${choice.level}` : '';
            return (
              <button
                key={`rune-${choice.id}-${choice.level}-${idx}`}
                className={`up-card kind-${def.kind}`}
                type="button"
                onClick={() => handlePick(choice)}
              >
                <div className="up-icon">
                  <ArtIcon slot={`icon-${choice.id}`} className="art-icon" alt={def.name} />
                </div>
                <div className="up-body">
                  <div className="up-top">
                    <strong>
                      {def.name}
                      {star}
                    </strong>
                    <span className="up-badge">{choice.badge}</span>
                  </div>
                  <div className="up-desc">{def.desc}</div>
                  <div className={`up-impact${isHot ? ' hot' : ''}`}>{impact}</div>
                </div>
              </button>
            );
          })}
        </div>

        {showOverflow && (
          <div className="upgrade-overflow-bar" id="upgradeOverflowBar">
            <button
              className="btn-upgrade-convert"
              id="btnUpgradeConvert"
              type="button"
              onClick={handleOverflowConvert}
            >
              {overflowStacks < 10
                ? `跳过技能 · 转为算力补给 (+3%伤 ${overflowStacks}/10 · +${ovUlt}%奥义 · +50算力)`
                : `跳过技能 · 转为算力补给 (+${ovHp}HP · +${ovUlt}%奥义 · +50算力)`}
            </button>
            <button
              className={`btn-auto-convert-toggle${autoConvertUpgrades ? ' active' : ''}`}
              id="btnToggleAutoConvert"
              type="button"
              aria-pressed={autoConvertUpgrades}
              onClick={handleToggleAutoConvert}
            >
              {autoConvertUpgrades
                ? '☑ 以后宝箱/升级自动转化（不再弹窗）'
                : '☐ 以后宝箱/升级自动转化（不再弹窗）'}
            </button>
          </div>
        )}

        <div className="upgrade-foot-actions">
          {upgradeRerollsLeft > 0 && (
            <button
              className="btn-reroll-tab"
              id="btnUpgradeReroll"
              type="button"
              onClick={handleReroll}
            >
              Tab 免费重随 ({upgradeRerollsLeft})
            </button>
          )}
          <button
            className="btn-outline-sm"
            id="btnUpgradeWorkshop"
            type="button"
            onClick={handleOpenWorkshop}
          >
            调整推理链工坊
          </button>
        </div>
      </div>
    </div>
  );
};
