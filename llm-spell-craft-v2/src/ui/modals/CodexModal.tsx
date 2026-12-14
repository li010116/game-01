import React, { useEffect, useMemo, useState } from 'react';
import { RELIC_DEFS, RUNE_DEFS, SYNERGY_DEFS } from '@/data/runes';
import { BOSS_CODEX, MOB_CODEX } from '@/data/waves';
import { audio } from '@/services/audio/AudioEngine';
import { toySDK } from '@/services/platform/ToySdkAdapter';
import { useGameStore } from '@/store/gameStore';
import { ArtImage } from '@/ui/common/ArtImage';

type CodexTab = 'boss' | 'mob' | 'skill' | 'relic';

interface CodexEntryView {
  key: string;
  waveLabel: string;
  short: string;
  title: string;
  sub: string;
  imgSlot: string | null;
  codeBadge?: string;
  statLine: string;
  cleared: boolean;
  locked: boolean;
  stats: string[];
  desc: string;
}

const SYNERGY_META: Record<string, { icon: string; combo: string }> = {
  whale_fall: { icon: 'icon-whale_tide', combo: '鲸跃弹 + 并发 + (追踪 或 蒸馏)' },
  compute_thunder: { icon: 'icon-moe_lance', combo: '贯穿矛 + (感电 或 弹射)' },
  liquid_melt: { icon: 'icon-gpu_overheat', combo: 'KV冰晶 + 烧卡弹' },
  cot_engine: { icon: 'icon-cot_trigger', combo: '(思维 或 MCP) + (R1激光 / 回旋刃 / 烧卡弹)' },
  overclock_crit: { icon: 'icon-crit_mcp', combo: 'MCP暴击 + 671B巨化' },
};

const TABS: Array<{ id: CodexTab; label: string }> = [
  { id: 'boss', label: 'Boss (16)' },
  { id: 'mob', label: '小怪 (14)' },
  { id: 'skill', label: '词条 (15)' },
  { id: 'relic', label: '圣遗物 (6)' },
];

export const CodexModal: React.FC = () => {
  const open = useGameStore((s) => s.codexOpen);
  const closeModal = useGameStore((s) => s.closeModal);
  const saveRev = useGameStore((s) => s.saveRev);

  const [tab, setTab] = useState<CodexTab>('boss');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedKey(null);
    }
  }, [open]);

  const clearedCount = useMemo(() => {
    const rec = toySDK.saveData.codexBosses || {};
    return BOSS_CODEX.filter((b) => (rec[b.sprite]?.wins || 0) > 0).length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveRev, open]);

  const entries = useMemo<CodexEntryView[]>(() => {
    const rec = toySDK.saveData.codexBosses || {};
    const synDone = new Set(toySDK.saveData.codexSynergies || []);

    if (tab === 'boss') {
      return BOSS_CODEX.map((b) => {
        const st = rec[b.sprite] || { wins: 0, losses: 0 };
        const seen = st.wins > 0 || st.losses > 0;
        const cleared = st.wins > 0;
        return {
          key: `boss:${b.sprite}`,
          waveLabel: `W.${String(b.wave).padStart(2, '0')} · ${b.faction}`,
          short: b.short,
          title: b.name,
          sub: `${b.faction}阵营 · 第 ${b.wave} 关首领${b.major ? '（巨头关）' : ''}`,
          imgSlot: b.sprite,
          statLine: cleared ? `胜 ${st.wins} / 败 ${st.losses}` : seen ? `曾交手 · 败 ${st.losses}` : '待讨伐',
          cleared,
          locked: !seen,
          stats: [
            `基础血量 ${b.hp.toLocaleString()}`,
            `专属机制：${b.tag}`,
            cleared ? `累计讨伐 ${st.wins} 次` : seen ? `交手 ${st.losses} 次` : '尚未遭遇',
          ],
          desc: `第 ${b.wave} 关镇守大模型「${b.name}」，招牌弹幕为「${b.tag}」。血量低于 45% 时会进入二阶段狂暴（法阵加速且攻击频率提升）。${b.major ? '击败后可获得免费 +1 推理链槽位大赏。' : ''}`,
        };
      });
    }

    if (tab === 'mob') {
      return MOB_CODEX.map((m) => ({
        key: `mob:${m.id}`,
        waveLabel: m.tag,
        short: m.label,
        title: m.label,
        sub: `异常魔物 · ${m.tag}`,
        imgSlot: m.sprite,
        statLine: `HP ${m.hp} · 速 ${m.spd}`,
        cleared: true,
        locked: false,
        stats: [
          `基础血量 ${m.hp}`,
          `移动速度 ${m.spd}`,
          `突破防线伤害 ${m.barrierDmg}`,
          `基础经验 ${m.exp} / 积分 ${m.score}`,
        ],
        desc: m.desc,
      }));
    }

    if (tab === 'skill') {
      return Object.values(RUNE_DEFS).map((r) => {
        const kindLbl = r.kind === 'core' ? '核心法术' : r.kind === 'trigger' ? '触发连接器' : '增幅模块';
        const stats: string[] = [];
        if (r.kind === 'core') {
          stats.push(`基础伤害 ${r.baseDamage ?? 0}`, `冷却 ${r.cooldown ?? 0}s`, r.isBeam ? '瞬发激光' : `弹速 ${r.speed ?? 0}`);
          if (r.pierce) stats.push(`穿透 ${r.pierce}`);
          if (r.explodeRadius) stats.push(`爆炸半径 ${r.explodeRadius}px`);
          if (r.chillSec) stats.push(`冻结 ${r.chillSec}s`);
        } else if (r.kind === 'trigger') {
          stats.push(`触发条件：${r.triggerMode === 'crit' ? '暴击瞬间' : '命中落点'}`);
          if (r.payloadDamageMult) {
            stats.push(`负载倍率：${r.payloadDamageMult.map((v) => `${v}×`).join(' / ')}`);
          }
          if (r.critBonus) {
            stats.push(`前置暴击 +${r.critBonus.map((v) => `${Math.round(v * 100)}%`).join('/')}`);
          }
        } else {
          if (r.bonusShots) stats.push(`齐射 +${r.bonusShots.join('/')} 发`);
          if (r.homingTurn) stats.push(`追踪转向 ${r.homingTurn.join('/')}`);
          if (r.splitCount) stats.push(`分裂 ${r.splitCount.join('/')} 枚`);
          if (r.bounceCount) stats.push(`弹射 +${r.bounceCount.join('/')} 次`);
          if (r.cdMult) stats.push(`冷却倍率 ${r.cdMult.map((v) => `${v}×`).join('/')}`);
          if (r.dmgMult) stats.push(`伤害 ${r.dmgMult.map((v) => `${v}×`).join('/')}`);
          if (r.chainTargets) stats.push(`电弧连锁 ${r.chainTargets.join('/')} 名`);
        }
        return {
          key: `skill:${r.id}`,
          waveLabel: `${r.tag} · ${r.code}`,
          short: r.short.replace('→', ''),
          title: `${r.name} (${r.code})`,
          sub: `${kindLbl} · 最高可合成 ★3`,
          imgSlot: `icon-${r.id}`,
          statLine: r.kind === 'core' ? `DMG ${r.baseDamage ?? 0} · ${r.cooldown ?? 0}s` : 'Lv1~Lv3',
          cleared: true,
          locked: false,
          stats,
          desc: r.desc,
        };
      });
    }

    const relicEntries: CodexEntryView[] = RELIC_DEFS.map((rel) => ({
      key: `relic:${rel.id}`,
      waveLabel: '圣遗物',
      short: rel.name,
      title: rel.name,
      sub: rel.minWave ? `W.${String(rel.minWave).padStart(2, '0')}起解锁 · 升级三选一被动圣遗物` : '升级三选一被动圣遗物',
      imgSlot: rel.icon || `icon-relic-${rel.id}`,
      statLine: rel.minWave ? `W.${rel.minWave}+ 解锁` : '全局强化',
      cleared: true,
      locked: false,
      stats: [rel.minWave ? `获取途径：W.${rel.minWave} 起算力升级 / 词条宝箱` : '获取途径：算力升级 / 词条宝箱', '不占用推理链槽位'],
      desc: rel.desc,
    }));

    const synEntries: CodexEntryView[] = SYNERGY_DEFS.map((s) => {
      const triggered = synDone.has(s.id);
      const meta = SYNERGY_META[s.id] ?? { icon: 'icon-ultimate', combo: '特定词条组合' };
      return {
        key: `syn:${s.id}`,
        waveLabel: '组合共鸣',
        short: s.short,
        title: s.name,
        sub: '推理链组合共鸣奥义（凑齐即自动生效）',
        imgSlot: meta.icon,
        codeBadge: '共鸣',
        statLine: triggered ? '曾触发' : '凑齐触发',
        cleared: triggered,
        locked: false,
        stats: [`激活配方：${meta.combo}`, triggered ? '实战记录：已达成过该共鸣' : '实战记录：凑齐上方词条即可自动激活'],
        desc: s.desc,
      };
    });

    return [...relicEntries, ...synEntries];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, saveRev, open]);

  if (!open) return null;

  const selected = selectedKey ? entries.find((it) => it.key === selectedKey) ?? null : null;

  const handleClose = () => {
    audio.uiClick();
    setSelectedKey(null);
    closeModal('codex');
  };

  return (
    <div
      className="modal-mask"
      id="codexModal"
      role="dialog"
      aria-modal="true"
      aria-label="全收录图鉴"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-box codex-box">
        <div className="ws-head">
          <div>
            <div className="modal-eyebrow">MODEL ARCHIVE // 全明星图鉴</div>
            <h2 className="modal-title" id="codexTitle">
              {`全收录图鉴 (${clearedCount}/16 Boss)`}
            </h2>
          </div>
          <button className="nav-btn" id="btnCloseCodex" type="button" onClick={handleClose}>
            关闭
          </button>
        </div>

        <div className="codex-tabs" id="codexTabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`codex-tab${tab === t.id ? ' active' : ''}`}
              data-tab={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                audio.uiClick();
                setTab(t.id);
                setSelectedKey(null);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="codex-scroll" id="codexScroll">
          <div className="codex-grid" id="codexGrid">
            {entries.map((it) => (
              <div
                key={it.key}
                className={`codex-card${it.cleared ? ' cleared' : ''}${it.locked ? ' locked' : ''}${selectedKey === it.key ? ' active' : ''}`}
                data-key={it.key}
                role="button"
                tabIndex={0}
                onClick={() => {
                  audio.uiClick();
                  setSelectedKey((prev) => (prev === it.key ? null : it.key));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    audio.uiClick();
                    setSelectedKey((prev) => (prev === it.key ? null : it.key));
                  }
                }}
              >
                <span className="codex-wave">{it.waveLabel}</span>
                {it.imgSlot ? (
                  <ArtImage slot={it.imgSlot} className="codex-img" alt={it.short} decoding="async" />
                ) : (
                  <div className="codex-syn-ico">{it.codeBadge || '共鸣'}</div>
                )}
                <span className="codex-name">{it.short}</span>
                <span className="codex-stat">{it.statLine}</span>
              </div>
            ))}
          </div>
        </div>

        {selected && (
          <div
            className="codex-detail-mask"
            id="codexDetailMask"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                audio.uiClick();
                setSelectedKey(null);
              }
            }}
          >
            <div className="codex-detail" id="codexDetail">
              <div className="codex-detail-stage">
                {selected.imgSlot ? (
                  <ArtImage slot={selected.imgSlot} className="codex-detail-art" alt={selected.short} />
                ) : (
                  <div className="codex-detail-badge-art">{selected.codeBadge || 'EX'}</div>
                )}
              </div>
              <div className="codex-detail-meta">
                <span className="codex-detail-kicker">{selected.waveLabel}</span>
                <strong className="codex-detail-name">{selected.title}</strong>
                <span className="codex-detail-sub">{selected.sub}</span>
              </div>
              <div className="codex-detail-stats">
                {selected.stats.map((st, idx) => (
                  <span key={idx} className="codex-stat-pill">
                    {st}
                  </span>
                ))}
              </div>
              <p className="codex-detail-desc">{selected.desc}</p>
              <div className="codex-detail-foot">
                <button
                  className="ws-tool-btn"
                  id="btnCodexDetailClose"
                  type="button"
                  onClick={() => {
                    audio.uiClick();
                    setSelectedKey(null);
                  }}
                >
                  关闭卡片
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodexModal;
