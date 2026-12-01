import { audio } from './audio.js';
import { getArtUrl, preloadGameArt, renderIconHtml } from './art.js';
import {
  RUNE_DEFS,
  STARTER_LOADOUTS,
  createRune,
  compileWand,
  detectSynergies,
  autoOptimizeSlots,
  describeWandChain,
  rollUpgradeChoices
} from './spells.js';
import { ArcaneBattleEngine } from './engine.js';
import { evaluateBattleRun, renderBDPosterDataURL } from './poster.js';
import { toySDK } from './toy-sdk.js';

// Polyfill roundRect for older mobile WebViews
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii = 0) {
    const r = Math.min(typeof radii === 'number' ? radii : (Array.isArray(radii) ? radii[0] || 0 : 0), Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}

const els = {
  cabinetShell: document.getElementById('cabinetShell'),
  titleScreen: document.getElementById('titleScreen'),
  titleBg: document.getElementById('titleBg'),
  titleHeroImg: document.getElementById('titleHeroImg'),
  starterGrid: document.getElementById('starterGrid'),
  btnStartGame: document.getElementById('btnStartGame'),
  btnTitleRank: document.getElementById('btnTitleRank'),
  btnTitleMute: document.getElementById('btnTitleMute'),

  battleScreen: document.getElementById('battleScreen'),
  gameCanvas: document.getElementById('gameCanvas'),
  hudWave: document.getElementById('hudWave'),
  hudScore: document.getElementById('hudScore'),
  hudHpFill: document.getElementById('hudHpFill'),
  hudHpText: document.getElementById('hudHpText'),
  hudLvText: document.getElementById('hudLvText'),
  hudExpFill: document.getElementById('hudExpFill'),
  hudDps: document.getElementById('hudDps'),
  btnClarity: document.getElementById('btnClarity'),
  btnOpenWorkshop: document.getElementById('btnOpenWorkshop'),
  btnBattleMute: document.getElementById('btnBattleMute'),
  bossHud: document.getElementById('bossHud'),
  bossPortrait: document.getElementById('bossPortrait'),
  bossName: document.getElementById('bossName'),
  bossHpNum: document.getElementById('bossHpNum'),
  bossHpFill: document.getElementById('bossHpFill'),
  waveBanner: document.getElementById('waveBanner'),
  waveBannerSub: document.getElementById('waveBannerSub'),
  waveBannerTitle: document.getElementById('waveBannerTitle'),
  cutinOverlay: document.getElementById('cutinOverlay'),
  cutinImg: document.getElementById('cutinImg'),
  cutinBadge: document.getElementById('cutinBadge'),
  cutinTitle: document.getElementById('cutinTitle'),
  cutinDesc: document.getElementById('cutinDesc'),
  wandStripBtn: document.getElementById('wandStripBtn'),
  wandWarnTag: document.getElementById('wandWarnTag'),
  wandStripSlots: document.getElementById('wandStripSlots'),
  btnUltimate: document.getElementById('btnUltimate'),
  ultLabel: document.getElementById('ultLabel'),

  upgradeModal: document.getElementById('upgradeModal'),
  upgradeTitle: document.getElementById('upgradeTitle'),
  upgradeChainPreview: document.getElementById('upgradeChainPreview'),
  upgradeCards: document.getElementById('upgradeCards'),
  btnUpgradeWorkshop: document.getElementById('btnUpgradeWorkshop'),

  workshopModal: document.getElementById('workshopModal'),
  btnCloseWorkshop: document.getElementById('btnCloseWorkshop'),
  btnFuseAll: document.getElementById('btnFuseAll'),
  btnAutoSort: document.getElementById('btnAutoSort'),
  wsWandGrid: document.getElementById('wsWandGrid'),
  wsCompiledInfo: document.getElementById('wsCompiledInfo'),
  wsSelHint: document.getElementById('wsSelHint'),
  wsBagGrid: document.getElementById('wsBagGrid'),
  wsInspect: document.getElementById('wsInspect'),

  defeatModal: document.getElementById('defeatModal'),
  defeatEyebrow: document.getElementById('defeatEyebrow'),
  defeatTitle: document.getElementById('defeatTitle'),
  defeatRankSub: document.getElementById('defeatRankSub'),
  defeatSeal: document.getElementById('defeatSeal'),
  defeatRinImg: document.getElementById('defeatRinImg'),
  defeatCause: document.getElementById('defeatCause'),
  defeatNemesisImg: document.getElementById('defeatNemesisImg'),
  defeatNemesisName: document.getElementById('defeatNemesisName'),
  defeatScore: document.getElementById('defeatScore'),
  defeatBosses: document.getElementById('defeatBosses'),
  defeatKills: document.getElementById('defeatKills'),
  defeatDps: document.getElementById('defeatDps'),
  defeatWandChain: document.getElementById('defeatWandChain'),
  btnDefeatQuickRetry: document.getElementById('btnDefeatQuickRetry'),
  btnDefeatReport: document.getElementById('btnDefeatReport'),
  btnDefeatRank: document.getElementById('btnDefeatRank'),
  btnDefeatBackTitle: document.getElementById('btnDefeatBackTitle'),

  resultScreen: document.getElementById('resultScreen'),
  resultBadge: document.getElementById('resultBadge'),
  resultTitle: document.getElementById('resultTitle'),
  resultSub: document.getElementById('resultSub'),
  bdPosterImg: document.getElementById('bdPosterImg'),
  playerNameInput: document.getElementById('playerNameInput'),
  btnRenamePoster: document.getElementById('btnRenamePoster'),
  btnEnterEndless: document.getElementById('btnEnterEndless'),
  btnCopyBD: document.getElementById('btnCopyBD'),
  btnDownloadBD: document.getElementById('btnDownloadBD'),
  btnResultRank: document.getElementById('btnResultRank'),
  btnBackTitle: document.getElementById('btnBackTitle'),

  rankModal: document.getElementById('rankModal'),
  btnCloseRank: document.getElementById('btnCloseRank'),
  btnRefreshRank: document.getElementById('btnRefreshRank'),
  rankSourceNote: document.getElementById('rankSourceNote'),
  rankStatus: document.getElementById('rankStatus'),
  rankList: document.getElementById('rankList'),
  rankMyFoot: document.getElementById('rankMyFoot'),
  toast: document.getElementById('toast')
};

const app = {
  starterId: STARTER_LOADOUTS[0].id,
  difficulty: 'normal',
  maxSlots: 5,
  wandSlots: [],
  backpack: [],
  selectedRef: null, // { area: 'wand'|'bag', idx: number }
  returnToUpgradeAfterWorkshop: false,
  lastRunEval: null,
  lastRunResult: null,
  lastPosterUrl: '',
  toastTimer: 0,
  waveBannerTimer: 0,
  cutinTimer: 0
};

let engine = null;

function showToast(msg, ms = 2200) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms);
}

function syncMuteIcons() {
  const txt = audio.muted ? '🔇' : '🔊';
  els.btnTitleMute.textContent = txt;
  els.btnBattleMute.textContent = txt;
}

function renderTitleStarters() {
  els.starterGrid.innerHTML = STARTER_LOADOUTS.map((st) => {
    const iconPair = st.runes.map((id, i) => {
      const def = RUNE_DEFS[id];
      return `${i > 0 ? '<span class="st-arrow">➔</span>' : ''}${renderIconHtml(`icon-${id}`, def.icon, 'st-icon-img')}`;
    }).join('');
    return `
      <button class="starter-card ${st.id === app.starterId ? 'active' : ''}" data-id="${st.id}" type="button">
        <div class="st-icons-row">${iconPair}</div>
        <strong>${st.title.replace(/^[^\s]+\s*/, '')}</strong>
        <span class="st-tag">${st.tag}</span>
        <span class="st-desc">${st.desc}</span>
      </button>
    `;
  }).join('');

  els.starterGrid.querySelectorAll('.starter-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.starterId = btn.dataset.id;
      renderTitleStarters();
    });
  });
}

function renderBottomWandStrip() {
  const parts = [];
  app.wandSlots.forEach((rune, idx) => {
    if (idx > 0) parts.push('<span class="mini-arrow">➔</span>');
    if (rune) {
      const def = RUNE_DEFS[rune.id];
      parts.push(`
        <span class="mini-slot kind-${def.kind}" data-uid="${rune.uid}">
          ${renderIconHtml(`icon-${rune.id}`, def.icon, 'art-icon')}
          ${rune.level > 1 ? `<span class="lv-dot">★${rune.level}</span>` : ''}
        </span>
      `);
    } else {
      parts.push('<span class="mini-slot" style="opacity:0.4;font-size:11px;">空</span>');
    }
  });
  els.wandStripSlots.innerHTML = parts.join('');
}

function pulseBottomSlot(uid) {
  const el = els.wandStripSlots.querySelector(`[data-uid="${uid}"]`);
  if (!el) return;
  el.classList.add('firing');
  setTimeout(() => el.classList.remove('firing'), 110);
}

function startBattle() {
  const starter = STARTER_LOADOUTS.find((s) => s.id === app.starterId) || STARTER_LOADOUTS[0];
  app.maxSlots = 6;
  app.wandSlots = new Array(app.maxSlots).fill(null);
  starter.runes.forEach((id, i) => {
    app.wandSlots[i] = createRune(id, 1);
  });
  app.backpack = [];
  app.selectedRef = null;

  els.titleScreen.classList.add('hidden');
  els.resultScreen.classList.add('hidden');
  els.defeatModal.classList.add('hidden');
  els.cutinOverlay.classList.add('hidden');
  els.cutinOverlay.classList.remove('leaving');
  clearTimeout(app.cutinTimer);
  clearTimeout(app.cutinExitTimer);
  els.battleScreen.classList.remove('hidden');

  renderBottomWandStrip();
  engine.startNewRun(app.wandSlots, app.difficulty);
}

/* =========================================================================
   LEVEL-UP 3-PICK UPGRADE MODAL
   ========================================================================= */
function openUpgradeModal(reason) {
  els.upgradeTitle.textContent = reason || '选择一枚新符文或圣遗物';
  els.upgradeChainPreview.textContent = `当前法术链：${describeWandChain(app.wandSlots)}`;

  const choices = rollUpgradeChoices({
    wave: engine.wave,
    maxSlots: app.maxSlots,
    currentSlots: app.wandSlots,
    backpack: app.backpack
  });

  els.upgradeCards.innerHTML = choices.map((c, idx) => {
    if (c.type === 'relic') {
      const rel = c.relic;
      return `
        <button class="up-card kind-relic" data-idx="${idx}" type="button">
          <div class="up-icon">${renderIconHtml(`icon-relic-${rel.id}`, rel.icon, 'art-icon')}</div>
          <div class="up-body">
            <div class="up-top">
              <strong>${rel.name}</strong>
              <span class="up-badge">${c.badge}</span>
            </div>
            <div class="up-desc">${rel.desc}</div>
          </div>
        </button>
      `;
    }
    const def = RUNE_DEFS[c.id];
    const star = c.level > 1 ? ` ★Lv.${c.level}` : '';
    return `
      <button class="up-card kind-${def.kind}" data-idx="${idx}" type="button">
        <div class="up-icon">${renderIconHtml(`icon-${c.id}`, def.icon, 'art-icon')}</div>
        <div class="up-body">
          <div class="up-top">
            <strong>${def.name}${star}</strong>
            <span class="up-badge">${c.badge}</span>
          </div>
          <div class="up-desc">${def.desc}</div>
        </div>
      </button>
    `;
  }).join('');

  els.upgradeCards.querySelectorAll('.up-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      const picked = choices[Number(btn.dataset.idx)];
      const openedWorkshop = applyUpgradePick(picked);
      els.upgradeModal.classList.add('hidden');
      if (!openedWorkshop) engine.setPaused(false);
    });
  });

  els.upgradeModal.classList.remove('hidden');
}

function cascadeAutoFuseOnWand(targetRune) {
  let fused = false;
  while (targetRune && targetRune.level < 3) {
    const wIdx = app.wandSlots.findIndex((r) => r && r !== targetRune && r.id === targetRune.id && r.level === targetRune.level);
    if (wIdx !== -1) {
      targetRune.level += 1;
      app.wandSlots[wIdx] = null;
      fused = true;
      continue;
    }
    const bIdx = app.backpack.findIndex((r) => r && r !== targetRune && r.id === targetRune.id && r.level === targetRune.level);
    if (bIdx !== -1) {
      targetRune.level += 1;
      app.backpack.splice(bIdx, 1);
      fused = true;
      continue;
    }
    break;
  }
  return fused;
}

function applyUpgradePick(picked) {
  if (picked.type === 'relic') {
    if (picked.relic.id === 'slot' && app.maxSlots < 10) {
      app.maxSlots += 1;
      app.wandSlots.push(null);
      showToast(`🪄 法杖扩容成功！当前槽位：${app.maxSlots}`);
    } else {
      engine.applyRelic(picked.relic.id);
      showToast(`${picked.relic.icon} 已获得圣遗物：${picked.relic.name}`);
    }
    syncWandToEngine();
    return false;
  }

  const def = RUNE_DEFS[picked.id];
  // 1. Auto-Fuse directly onto existing same-level rune on the wand (instant star-up power spike!)
  const wandMatch = app.wandSlots.find((s) => s && s.id === picked.id && s.level === picked.level && s.level < 3);
  if (wandMatch) {
    wandMatch.level += 1;
    cascadeAutoFuseOnWand(wandMatch);
    audio.levelUp();
    showToast(`🌟 自动升星！【${def.name} ★Lv.${wandMatch.level}】威力暴涨！`);
    syncWandToEngine();
    return false;
  }

  // 2. Or auto-fuse with backpack copy and promote to wand if a slot is open
  const bagMatchIdx = app.backpack.findIndex((s) => s && s.id === picked.id && s.level === picked.level && s.level < 3);
  if (bagMatchIdx !== -1) {
    const upgraded = app.backpack[bagMatchIdx];
    upgraded.level += 1;
    const emptyIdx = app.wandSlots.findIndex((s) => !s);
    if (emptyIdx !== -1) {
      app.backpack.splice(bagMatchIdx, 1);
      app.wandSlots[emptyIdx] = upgraded;
      cascadeAutoFuseOnWand(upgraded);
      if (def.kind === 'mod' || def.kind === 'trigger') app.wandSlots = autoOptimizeSlots(app.wandSlots);
    }
    audio.levelUp();
    showToast(`🌟 自动升星！【${def.name} ★Lv.${upgraded.level}】！`);
    syncWandToEngine();
    return false;
  }

  const newRune = createRune(picked.id, picked.level);
  const emptyIdx = app.wandSlots.findIndex((s) => !s);
  if (emptyIdx !== -1) {
    app.wandSlots[emptyIdx] = newRune;
    if (def.kind === 'mod' || def.kind === 'trigger') {
      app.wandSlots = autoOptimizeSlots(app.wandSlots);
    }
    showToast(`✨ 已装入法杖：${def.name}${newRune.level > 1 ? ` ★${newRune.level}` : ''}`);
    syncWandToEngine();
    return false;
  }

  // Wand is full: upgrade a lower-level copy on wand automatically if available
  const lowerIdx = app.wandSlots.findIndex((s) => s && s.id === picked.id && s.level < newRune.level);
  if (lowerIdx !== -1) {
    const old = app.wandSlots[lowerIdx];
    app.wandSlots[lowerIdx] = newRune;
    app.backpack.push(old);
    showToast(`✨ 已替换为高星【${def.name} ★Lv.${newRune.level}】！`);
    syncWandToEngine();
    return false;
  }

  // Otherwise put into backpack AND immediately open Workshop with the new rune pre-selected for 1-tap swap!
  app.backpack.push(newRune);
  syncWandToEngine();
  openWorkshop(false);
  app.selectedRef = { area: 'bag', idx: app.backpack.length - 1 };
  renderWorkshop();
  showToast(`🪄 法杖已满！点上方任意槽位即可立刻换上【${def.name}】！`, 3400);
  return true;
}

function syncWandToEngine() {
  renderBottomWandStrip();
  engine.updateWand(app.wandSlots);
}

/* =========================================================================
   INTERACTIVE WAND WORKSHOP (REORDER + FUSE + AUTO-OPTIMIZE)
   ========================================================================= */
function findFusiblePairs() {
  const all = [
    ...app.wandSlots.map((r, i) => (r ? { r, area: 'wand', idx: i } : null)).filter(Boolean),
    ...app.backpack.map((r, i) => ({ r, area: 'bag', idx: i }))
  ];
  const groups = new Map();
  for (const item of all) {
    if (item.r.level >= 3) continue;
    const key = `${item.r.id}_${item.r.level}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  const pairs = [];
  for (const list of groups.values()) {
    if (list.length >= 2) pairs.push([list[0], list[1]]);
  }
  return pairs;
}

function openWorkshop(fromUpgrade = false) {
  app.returnToUpgradeAfterWorkshop = fromUpgrade;
  app.selectedRef = null;
  engine.setPaused(true);
  if (fromUpgrade) els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.remove('hidden');
  renderWorkshop();
}

function closeWorkshop() {
  els.workshopModal.classList.add('hidden');
  syncWandToEngine();
  if (app.returnToUpgradeAfterWorkshop) {
    app.returnToUpgradeAfterWorkshop = false;
    els.upgradeModal.classList.remove('hidden');
  } else {
    engine.setPaused(false);
  }
}

function renderWorkshop() {
  const fusible = findFusiblePairs();
  els.btnFuseAll.classList.toggle('hidden', fusible.length === 0);
  if (fusible.length > 0) {
    els.btnFuseAll.textContent = `⬆️ 同名升星 (${fusible.length}组可合)`;
  }

  els.wsWandGrid.innerHTML = app.wandSlots.map((rune, i) => {
    const sel = app.selectedRef && app.selectedRef.area === 'wand' && app.selectedRef.idx === i;
    if (!rune) {
      return `
        <button class="ws-slot ${sel ? 'selected' : ''}" data-area="wand" data-idx="${i}" type="button">
          <span class="slot-idx">#${i + 1}</span>
          <span class="slot-nm" style="opacity:0.45;">空槽位</span>
        </button>
      `;
    }
    const def = RUNE_DEFS[rune.id];
    return `
      <button class="ws-slot filled kind-${def.kind} ${sel ? 'selected' : ''}" data-area="wand" data-idx="${i}" type="button">
        <span class="slot-idx">#${i + 1}</span>
        ${rune.level > 1 ? `<span class="slot-lv">★${rune.level}</span>` : ''}
        ${renderIconHtml(`icon-${rune.id}`, def.icon, 'slot-ico-img')}
        <span class="slot-nm">${def.short}</span>
      </button>
    `;
  }).join('');

  const bagCount = Math.max(4, app.backpack.length + 1);
  const bagHtml = [];
  for (let i = 0; i < bagCount; i++) {
    const rune = app.backpack[i] || null;
    const sel = app.selectedRef && app.selectedRef.area === 'bag' && app.selectedRef.idx === i;
    if (!rune) {
      bagHtml.push(`
        <button class="ws-slot ${sel ? 'selected' : ''}" data-area="bag" data-idx="${i}" type="button">
          <span class="slot-nm" style="opacity:0.4;">卸下到背包</span>
        </button>
      `);
    } else {
      const def = RUNE_DEFS[rune.id];
      bagHtml.push(`
        <button class="ws-slot filled kind-${def.kind} ${sel ? 'selected' : ''}" data-area="bag" data-idx="${i}" type="button">
          ${rune.level > 1 ? `<span class="slot-lv">★${rune.level}</span>` : ''}
          ${renderIconHtml(`icon-${rune.id}`, def.icon, 'slot-ico-img')}
          <span class="slot-nm">${def.short}</span>
        </button>
      `);
    }
  }
  els.wsBagGrid.innerHTML = bagHtml.join('');

  const compiled = compileWand(app.wandSlots);
  const synergies = detectSynergies(app.wandSlots);
  const synText = synergies.length ? ` ｜ 🌟 已激活共鸣：${synergies.map((s) => s.name).join(' + ')}` : '';
  const summary = compiled.casts.map((c) => {
    const chainTag = c.onHit ? ` ➔ 🔗命中触发【${c.onHit.def.short}】` : '';
    return `${c.def.icon}${c.def.short}(${c.shots}发 · 单发${c.damage}伤 · ${c.cooldown.toFixed(2)}s)${chainTag}`;
  }).join(' ｜ ');
  els.wsCompiledInfo.textContent = compiled.trailingModWarning
    ? `⚠️ 末尾有未生效的增幅符文！建议移到粉色法术前，或点「一键最优排阵」。当前：${summary}${synText}`
    : `✨ 当前生效链：${summary}${synText}`;

  els.wsSelHint.textContent = app.selectedRef ? '再点一个目标槽位即可交换！' : '点击任意符文开始交换顺序';

  // Wire slot clicks
  els.workshopModal.querySelectorAll('.ws-slot').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      const area = btn.dataset.area;
      const idx = Number(btn.dataset.idx);
      handleWorkshopSlotClick(area, idx);
    });
  });
}

function getSlotRune(ref) {
  return ref.area === 'wand' ? (app.wandSlots[ref.idx] || null) : (app.backpack[ref.idx] || null);
}

function setSlotRune(ref, val) {
  if (ref.area === 'wand') app.wandSlots[ref.idx] = val;
  else app.backpack[ref.idx] = val;
}

function handleWorkshopSlotClick(area, idx) {
  const clicked = { area, idx };
  const rune = getSlotRune(clicked);
  if (rune) {
    const def = RUNE_DEFS[rune.id];
    els.wsInspect.innerHTML = `<div class="ws-inspect-row">${renderIconHtml(`icon-${rune.id}`, def.icon, 'ws-inspect-ico')}<div><strong>${def.name}（Lv.${rune.level}）</strong><br>${def.desc}</div></div>`;
  }

  if (!app.selectedRef) {
    if (!rune) return;
    app.selectedRef = clicked;
    renderWorkshop();
    return;
  }

  if (app.selectedRef.area === area && app.selectedRef.idx === idx) {
    app.selectedRef = null;
    renderWorkshop();
    return;
  }

  const a = getSlotRune(app.selectedRef);
  const b = getSlotRune(clicked);
  setSlotRune(app.selectedRef, b);
  setSlotRune(clicked, a);
  app.backpack = app.backpack.filter(Boolean);
  app.selectedRef = null;
  syncWandToEngine();
  renderWorkshop();
}

/* =========================================================================
   DEFEAT OVERLAY (EDITORIAL ANIME PRESENTATION, ZERO GAMEPLAY CHANGE)
   ========================================================================= */
async function handleRunEnd(res) {
  const ev = evaluateBattleRun(res);
  app.lastRunEval = ev;
  app.lastRunResult = res;

  toySDK.recordRun({
    score: ev.score,
    wave: ev.wave,
    build: describeWandChain(app.wandSlots)
  });

  if (ev.victory) {
    await showResultPoster(res, ev);
    return;
  }

  els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.cutinOverlay.classList.add('hidden');
  els.defeatModal.classList.remove('hidden');

  els.defeatEyebrow.textContent = `STAGE ${String(ev.wave).padStart(2, '0')} · 防线失守`;
  els.defeatTitle.textContent = 'GAME OVER';
  els.defeatRankSub.textContent = `止步第 ${ev.wave} 波 · ${ev.title}`;
  els.defeatSeal.textContent = ev.grade;
  els.defeatCause.textContent = res.source || '深渊魔物突破防线';
  els.defeatRinImg.src = getArtUrl('rin-standing') || getArtUrl('rin-chibi');

  if (res.boss) {
    els.defeatNemesisImg.src = getArtUrl(res.boss.sprite) || getArtUrl('boss-witch');
    els.defeatNemesisName.textContent = `挡路首领：${res.boss.name}（残余 ${res.boss.pct}%）`;
  } else {
    els.defeatNemesisImg.src = getArtUrl('enemy-caster') || getArtUrl('boss-slimeking');
    els.defeatNemesisName.textContent = `第 ${ev.wave} 波魔物潮`;
  }

  els.defeatScore.textContent = ev.score.toLocaleString();
  els.defeatBosses.textContent = String(ev.bossesSlain || 0);
  els.defeatKills.textContent = String(ev.kills || 0);
  els.defeatDps.textContent = String(ev.peakDps || 0);

  const chainParts = [];
  app.wandSlots.forEach((rune) => {
    if (!rune) return;
    const def = RUNE_DEFS[rune.id];
    chainParts.push(`
      <span class="defeat-rune-chip kind-${def.kind}">
        ${renderIconHtml(`icon-${rune.id}`, def.icon, 'defeat-rune-ico')}
        <span class="defeat-rune-name">${def.short}${rune.level > 1 ? `★${rune.level}` : ''}</span>
      </span>
    `);
  });
  els.defeatWandChain.innerHTML = chainParts.length
    ? chainParts.join('')
    : '<span style="opacity:0.55;">未装填符文</span>';
}

/* =========================================================================
   RESULT SCREEN & BD SHARE POSTER & LEADERBOARD
   ========================================================================= */
async function showResultPoster(res, ev = evaluateBattleRun(res)) {
  app.lastRunEval = ev;

  els.defeatModal.classList.add('hidden');
  els.battleScreen.classList.add('hidden');
  els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.resultScreen.classList.remove('hidden');

  els.resultBadge.textContent = ev.victory
    ? '✦ VICTORY · 终焉暗黑魔女讨伐成功 ✦'
    : `✦ ARCANE REPORT · 止步第 ${ev.wave} 波 ✦`;
  els.resultTitle.textContent = ev.victory
    ? '🎉 放学后的魔导防线完美守卫！'
    : `⚔️ ${ev.title}（${ev.grade} 级）`;
  els.resultSub.textContent = `总积分 ${ev.score.toLocaleString()} · 击杀 ${ev.kills} · 峰值 ${ev.peakDps} DPS`;
  els.btnEnterEndless.classList.toggle('hidden', !res?.canEndless);
  els.playerNameInput.value = toySDK.getPlayerName();

  await refreshBDPoster();
}

async function refreshBDPoster() {
  if (!app.lastRunEval) return;
  const url = await renderBDPosterDataURL(app.lastRunEval, app.wandSlots, toySDK.getPlayerName());
  app.lastPosterUrl = url;
  els.bdPosterImg.src = url;
}

async function openLeaderboard(manual = false) {
  els.rankModal.classList.remove('hidden');
  els.rankStatus.classList.add('hidden');
  const res = await toySDK.fetchLeaderboard({ manual });
  if (res.cooldownSec) showToast(`榜单冷却中，请 ${res.cooldownSec} 秒后再刷新`);
  if (res.message) {
    els.rankStatus.textContent = res.message;
    els.rankStatus.classList.remove('hidden');
  }
  els.rankSourceNote.textContent = res.isMock
    ? '本地模拟高分周榜（上架 B 站自动切换全站榜）'
    : 'Bilibili Toy 全站高分周榜 · 60s 缓存';

  els.rankList.innerHTML = (res.items || []).map((it) => `
    <div class="rank-item ${it.isMe ? 'me' : ''}">
      <span class="rank-num">${it.rank}</span>
      <div class="rank-info">
        <div class="rank-name">${escapeHtml(it.name)}${it.isMe ? ' (我)' : ''} · W.${it.wave}</div>
        <div class="rank-build">${escapeHtml(it.build)}</div>
      </div>
      <span class="rank-score tabular">${Number(it.score).toLocaleString()}</span>
    </div>
  `).join('');

  els.rankMyFoot.textContent = toySDK.saveData.bestScore > 0
    ? `我的历史最高分：${toySDK.saveData.bestScore.toLocaleString()}（最高 W.${toySDK.saveData.bestWave}）`
    : '完成一局魔导战斗即可登榜！';
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* =========================================================================
   EVENT WIRING & BOOT
   ========================================================================= */
function fitViewport() {
  const shell = els.cabinetShell;
  if (!shell) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isPortrait = vh >= vw;

  if (isPortrait && vw > 520) {
    // Wide portrait viewport (e.g. Android Chrome Desktop Site 980px or tablet portrait):
    // Scale a crisp 430px logical shell up to fill 100% edge-to-edge with zero sidebars!
    const baseW = 430;
    const scale = vw / baseW;
    const baseH = Math.ceil(vh / scale);
    shell.style.width = `${baseW}px`;
    shell.style.height = `${baseH}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = `scale(${scale})`;
  } else if (isPortrait) {
    // Standard mobile portrait (360-520px): native 1:1 edge-to-edge full screen
    shell.style.width = '100%';
    shell.style.height = `${vh}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = 'none';
  } else {
    // Desktop / Landscape: centered arcade vertical cabinet
    const cabW = Math.min(480, Math.round(vh * 0.58), Math.round(vw * 0.94));
    shell.style.width = `${cabW}px`;
    shell.style.height = `${vh}px`;
    shell.style.maxWidth = `${cabW}px`;
    shell.style.margin = '0 auto';
    shell.style.transform = 'none';
  }

  if (engine) engine.resize();
}

async function boot() {
  fitViewport();
  window.addEventListener('resize', fitViewport);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);
  await Promise.all([toySDK.init(), preloadGameArt()]);

  const bgTitle = getArtUrl('bg-title');
  if (bgTitle) els.titleBg.style.backgroundImage = `url("${bgTitle}")`;
  els.titleHeroImg.src = getArtUrl('rin-standing');
  els.cutinImg.src = getArtUrl('rin-cutin');

  // Inject bespoke RPG art icons into HUD & Ultimate orb!
  const icoTrophy = document.getElementById('icoTitleTrophy');
  const icoShield = document.getElementById('icoHudShield');
  const icoUlt = document.getElementById('ultIconSlot');
  if (icoTrophy) icoTrophy.innerHTML = renderIconHtml('icon-trophy', '🏆', 'hud-art-icon');
  if (icoShield) icoShield.innerHTML = renderIconHtml('icon-shield', '🛡️', 'hud-art-icon');
  if (els.btnOpenWorkshop) els.btnOpenWorkshop.innerHTML = renderIconHtml('icon-wand', '🪄', 'hud-art-icon');
  if (icoUlt) icoUlt.innerHTML = renderIconHtml('icon-ultimate', '🌟', 'ult-icon-img');

  renderTitleStarters();

  const diffBar = document.getElementById('diffBar');
  if (diffBar) {
    diffBar.querySelectorAll('.diff-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.uiClick();
        app.difficulty = btn.dataset.diff || 'normal';
        diffBar.querySelectorAll('.diff-pill').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
  }

  engine = new ArcaneBattleEngine(els.gameCanvas, {
    onWandCompiled(compiled) {
      els.wandWarnTag.classList.toggle('hidden', !compiled.trailingModWarning);
    },
    onSlotPulse(uid) {
      pulseBottomSlot(uid);
    },
    onWaveBanner(sub, title) {
      els.waveBannerSub.textContent = sub;
      els.waveBannerTitle.textContent = title;
      els.waveBanner.classList.remove('hidden');
      clearTimeout(app.waveBannerTimer);
      app.waveBannerTimer = setTimeout(() => els.waveBanner.classList.add('hidden'), 2000);
    },
    onUltimateCutin(theme) {
      const data = typeof theme === 'string'
        ? { id: 'sakura', badge: 'EX BURST · 魔导奥义', title: theme, desc: '消弹化晶 · 3段全屏奥义解放 · 魔导觉醒' }
        : theme;
      els.cutinOverlay.dataset.theme = data.id || 'sakura';
      if (els.cutinBadge && data.badge) els.cutinBadge.textContent = data.badge;
      if (els.cutinTitle && data.title) els.cutinTitle.textContent = data.title;
      if (els.cutinDesc && data.desc) els.cutinDesc.textContent = data.desc;

      clearTimeout(app.cutinTimer);
      clearTimeout(app.cutinExitTimer);
      els.cutinOverlay.classList.remove('leaving');
      els.cutinOverlay.classList.add('hidden');
      // Force CSS animation replay cleanly on repeat casts
      void els.cutinOverlay.offsetWidth;
      els.cutinOverlay.classList.remove('hidden');

      app.cutinTimer = setTimeout(() => {
        els.cutinOverlay.classList.add('leaving');
        app.cutinExitTimer = setTimeout(() => {
          els.cutinOverlay.classList.add('hidden');
          els.cutinOverlay.classList.remove('leaving');
        }, 280);
      }, 1380);
    },
    onHudUpdate(h) {
      els.hudWave.textContent = h.endless ? `无尽 W.${h.wave}` : `WAVE ${String(h.wave).padStart(2, '0')}/15`;
      els.hudScore.textContent = h.score.toLocaleString();
      els.hudHpFill.style.width = `${Math.max(0, Math.min(100, (h.hp / h.maxHp) * 100))}%`;
      els.hudHpText.textContent = `${h.hp}/${h.maxHp}`;
      els.hudLvText.textContent = `LV.${h.level}`;
      els.hudExpFill.style.width = `${h.expPct}%`;
      els.hudDps.textContent = `${h.dps} DPS`;

      const ready = h.ultPct >= 100;
      els.btnUltimate.disabled = !ready;
      els.btnUltimate.classList.toggle('ready', ready);
      els.ultLabel.textContent = ready ? '奥义!' : `${h.ultPct}%`;

      if (h.boss) {
        els.bossHud.classList.remove('hidden');
        els.bossName.textContent = h.boss.name;
        els.bossHpNum.textContent = `${h.boss.pct}%`;
        els.bossHpFill.style.width = `${h.boss.pct}%`;
        if (els.bossPortrait && h.boss.sprite) {
          const bUrl = getArtUrl(h.boss.sprite) || getArtUrl('boss-witch');
          if (bUrl && els.bossPortrait.dataset.slot !== h.boss.sprite) {
            els.bossPortrait.dataset.slot = h.boss.sprite;
            els.bossPortrait.src = bUrl;
          }
        }
      } else {
        els.bossHud.classList.add('hidden');
      }
    },
    onLevelUp({ reason, bonusSlot }) {
      if (bonusSlot && app.maxSlots < 10) {
        app.maxSlots += 1;
        app.wandSlots.push(null);
        renderBottomWandStrip();
        showToast(`👑 讨伐成功！法杖免费扩容至 ${app.maxSlots} 槽！`, 3000);
      }
      openUpgradeModal(reason);
    },
    onDefeatImpact() {
      els.upgradeModal.classList.add('hidden');
      els.workshopModal.classList.add('hidden');
      els.cutinOverlay.classList.add('hidden');
    },
    onRunEnd(res) {
      handleRunEnd(res);
    }
  });

  els.btnDefeatQuickRetry.addEventListener('click', () => {
    audio.uiClick();
    els.defeatModal.classList.add('hidden');
    startBattle();
  });

  els.btnDefeatReport.addEventListener('click', () => {
    audio.uiClick();
    showResultPoster(app.lastRunResult || { victory: false }, app.lastRunEval);
  });

  els.btnDefeatRank.addEventListener('click', () => {
    audio.uiClick();
    openLeaderboard(false);
  });

  els.btnDefeatBackTitle.addEventListener('click', () => {
    audio.uiClick();
    engine.stop();
    els.defeatModal.classList.add('hidden');
    els.battleScreen.classList.add('hidden');
    els.titleScreen.classList.remove('hidden');
  });

  els.btnStartGame.addEventListener('click', () => {
    audio.uiClick();
    startBattle();
  });

  const onMute = () => {
    audio.toggleMute();
    syncMuteIcons();
  };
  els.btnTitleMute.addEventListener('click', onMute);
  els.btnBattleMute.addEventListener('click', onMute);

  els.btnTitleRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(false); });
  els.btnResultRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(false); });
  els.btnCloseRank.addEventListener('click', () => { audio.uiClick(); els.rankModal.classList.add('hidden'); });
  els.btnRefreshRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(true); });

  if (els.btnClarity) {
    els.btnClarity.addEventListener('click', () => {
      audio.uiClick();
      const on = engine.toggleClarityMode();
      els.btnClarity.textContent = on ? '👁️' : '✨';
      els.btnClarity.classList.toggle('active', on);
      showToast(on ? '👁️ 清晰赏画模式：已大幅淡化弹幕与飘字，尽情欣赏原画！' : '✨ 标准特效模式：恢复完整法术特效');
    });
  }

  els.btnOpenWorkshop.addEventListener('click', () => { audio.uiClick(); openWorkshop(false); });
  els.wandStripBtn.addEventListener('click', () => { audio.uiClick(); openWorkshop(false); });
  els.btnUpgradeWorkshop.addEventListener('click', () => { audio.uiClick(); openWorkshop(true); });
  els.btnCloseWorkshop.addEventListener('click', () => { audio.uiClick(); closeWorkshop(); });

  els.btnAutoSort.addEventListener('click', () => {
    audio.levelUp();
    app.wandSlots = autoOptimizeSlots(app.wandSlots);
    app.selectedRef = null;
    syncWandToEngine();
    renderWorkshop();
    showToast('✨ 已自动排成当前最强法术连锁顺序！');
  });

  els.btnFuseAll.addEventListener('click', () => {
    const pairs = findFusiblePairs();
    if (!pairs.length) return;
    const [a, b] = pairs[0];
    a.r.level += 1;
    setSlotRune(b, null);
    app.backpack = app.backpack.filter(Boolean);
    audio.levelUp();
    showToast(`🌟 合成成功！${RUNE_DEFS[a.r.id].name} 进阶至 ★Lv.${a.r.level}！`);
    syncWandToEngine();
    renderWorkshop();
  });

  // Trigger Ultimate immediately on pointerdown so thumb taps on mobile NEVER miss!
  let lastUltTap = 0;
  const fireUlt = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const now = performance.now();
    if (now - lastUltTap < 250) return;
    lastUltTap = now;
    engine.triggerUltimate();
  };
  els.btnUltimate.addEventListener('pointerdown', fireUlt);
  els.btnUltimate.addEventListener('click', fireUlt);

  els.btnRenamePoster.addEventListener('click', async () => {
    audio.uiClick();
    toySDK.setPlayerName(els.playerNameInput.value);
    await refreshBDPoster();
    showToast('✨ 已重新盖章刷新你的 BD 战报卡！');
  });

  els.btnCopyBD.addEventListener('click', async () => {
    if (!app.lastRunEval) return;
    audio.uiClick();
    const ev = app.lastRunEval;
    const txt = [
      `✨ 我在《魔导拼装：放学后的弹幕无双》拼出了神仙法杖 BD！`,
      `🏆 积分 ${ev.score.toLocaleString()}（${ev.grade} 级 · ${ev.title}）｜抵达 W.${ev.wave}｜峰值 ${ev.peakDps} DPS`,
      `🪄 终局法术链：${describeWandChain(app.wandSlots)}`,
      `#魔导拼装 #魔法工艺 #BilibiliToy #二次元肉鸽`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      showToast('📋 已复制 BD 战绩文案，快去评论区晒你的法术链！');
    } catch (_) {
      showToast('长按上方战报卡图片即可直接保存晒图！');
    }
  });

  els.btnDownloadBD.addEventListener('click', () => {
    if (!app.lastPosterUrl) return;
    audio.uiClick();
    const a = document.createElement('a');
    a.href = app.lastPosterUrl;
    a.download = `魔导拼装BD战报_${app.lastRunEval?.grade || 'S'}.png`;
    a.click();
  });

  els.btnEnterEndless.addEventListener('click', () => {
    audio.ultimate();
    els.resultScreen.classList.add('hidden');
    els.battleScreen.classList.remove('hidden');
    engine.enterEndlessMode();
  });

  els.btnBackTitle.addEventListener('click', () => {
    audio.uiClick();
    engine.stop();
    els.resultScreen.classList.add('hidden');
    els.battleScreen.classList.add('hidden');
    els.titleScreen.classList.remove('hidden');
  });
}

boot();
