import { audio } from './audio.js';
import { getArtUrl, preloadGameArt, renderIconHtml, SKIN_LIST, getSkinDef, normalizeSkinId } from './art.js';
import {
  RUNE_DEFS,
  RELIC_DEFS,
  STARTER_LOADOUTS,
  SYNERGY_DEFS,
  createRune,
  compileWand,
  detectSynergies,
  autoOptimizeSlots,
  describeWandChain,
  encodeBuildCode,
  decodeBuildCode,
  extractBuildCode,
  previewUpgradeImpact,
  rollUpgradeChoices
} from './spells.js';
import { DeepWhaleBattleEngine, BOSS_CODEX, MOB_CODEX } from './engine.js';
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
  titleBgWord: document.getElementById('titleBgWord'),
  titleHeroImg: document.getElementById('titleHeroImg'),
  btnPrevSkin: document.getElementById('btnPrevSkin'),
  btnNextSkin: document.getElementById('btnNextSkin'),
  heroMysteryPill: document.getElementById('heroMysteryPill'),
  skinBar: document.getElementById('skinBar'),
  starterGrid: document.getElementById('starterGrid'),
  btnImportCode: document.getElementById('btnImportCode'),
  btnStartGame: document.getElementById('btnStartGame'),
  btnTitleGuide: document.getElementById('btnTitleGuide'),
  btnTitleCodex: document.getElementById('btnTitleCodex'),
  btnTitleRank: document.getElementById('btnTitleRank'),
  btnTitleMute: document.getElementById('btnTitleMute'),

  battleScreen: document.getElementById('battleScreen'),
  gameCanvas: document.getElementById('gameCanvas'),
  hudWave: document.getElementById('hudWave'),
  hudStageName: document.getElementById('hudStageName'),
  hudDiffTag: document.getElementById('hudDiffTag'),
  hudScore: document.getElementById('hudScore'),
  hudHpFill: document.getElementById('hudHpFill'),
  hudHpTrail: document.getElementById('hudHpTrail'),
  hudHpText: document.getElementById('hudHpText'),
  hudLvText: document.getElementById('hudLvText'),
  hudFormBadge: document.getElementById('hudFormBadge'),
  hudExpFill: document.getElementById('hudExpFill'),
  hudDps: document.getElementById('hudDps'),
  hudGraze: document.getElementById('hudGraze'),
  btnClarity: document.getElementById('btnClarity'),
  btnOpenWorkshop: document.getElementById('btnOpenWorkshop'),
  btnBattleMute: document.getElementById('btnBattleMute'),
  btnBattlePause: document.getElementById('btnBattlePause'),
  bossHud: document.getElementById('bossHud'),
  bossPortrait: document.getElementById('bossPortrait'),
  bossName: document.getElementById('bossName'),
  bossHpNum: document.getElementById('bossHpNum'),
  bossHpFill: document.getElementById('bossHpFill'),
  bossHpTrail: document.getElementById('bossHpTrail'),
  waveBanner: document.getElementById('waveBanner'),
  waveBannerSub: document.getElementById('waveBannerSub'),
  waveBannerTitle: document.getElementById('waveBannerTitle'),
  cutinOverlay: document.getElementById('cutinOverlay'),
  cutinImg: document.getElementById('cutinImg'),
  cutinBadge: document.getElementById('cutinBadge'),
  cutinTierPill: document.getElementById('cutinTierPill'),
  cutinTitle: document.getElementById('cutinTitle'),
  cutinDesc: document.getElementById('cutinDesc'),
  wandDockPanel: document.getElementById('wandDockPanel'),
  wandEditBtn: document.getElementById('wandEditBtn'),
  wandWarnTag: document.getElementById('wandWarnTag'),
  hudSynergyTag: document.getElementById('hudSynergyTag'),
  wandStripSlots: document.getElementById('wandStripSlots'),
  btnUltimate: document.getElementById('btnUltimate'),
  ultRingArc: document.getElementById('ultRingArc'),
  ultSubTag: document.getElementById('ultSubTag'),
  ultLabel: document.getElementById('ultLabel'),

  upgradeModal: document.getElementById('upgradeModal'),
  upgradeTitle: document.getElementById('upgradeTitle'),
  upgradeEvoBanner: document.getElementById('upgradeEvoBanner'),
  upgradeChainPreview: document.getElementById('upgradeChainPreview'),
  upgradeCards: document.getElementById('upgradeCards'),
  btnUpgradeWorkshop: document.getElementById('btnUpgradeWorkshop'),

  workshopModal: document.getElementById('workshopModal'),
  btnCloseWorkshop: document.getElementById('btnCloseWorkshop'),
  btnFuseAll: document.getElementById('btnFuseAll'),
  btnAutoSort: document.getElementById('btnAutoSort'),
  wsEstDps: document.getElementById('wsEstDps'),
  wsCircuitGroups: document.getElementById('wsCircuitGroups'),
  wsSynergyRow: document.getElementById('wsSynergyRow'),
  wsWandGrid: document.getElementById('wsWandGrid'),
  wsSelHint: document.getElementById('wsSelHint'),
  wsBagGrid: document.getElementById('wsBagGrid'),
  wsInspect: document.getElementById('wsInspect'),

  defeatModal: document.getElementById('defeatModal'),
  defeatHeroImg: document.getElementById('defeatHeroImg'),
  defeatEyebrow: document.getElementById('defeatEyebrow'),
  defeatRankSub: document.getElementById('defeatRankSub'),
  defeatSeal: document.getElementById('defeatSeal'),
  defeatCause: document.getElementById('defeatCause'),
  defeatNemesisImg: document.getElementById('defeatNemesisImg'),
  defeatNemesisName: document.getElementById('defeatNemesisName'),
  defeatScore: document.getElementById('defeatScore'),
  defeatBosses: document.getElementById('defeatBosses'),
  defeatGraze: document.getElementById('defeatGraze'),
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

  codexModal: document.getElementById('codexModal'),
  codexTitle: document.getElementById('codexTitle'),
  codexTabs: document.getElementById('codexTabs'),
  codexDetailMask: document.getElementById('codexDetailMask'),
  codexDetail: document.getElementById('codexDetail'),
  codexSynStrip: document.getElementById('codexSynStrip'),
  codexGrid: document.getElementById('codexGrid'),
  btnCloseCodex: document.getElementById('btnCloseCodex'),

  pauseModal: document.getElementById('pauseModal'),
  pauseStats: document.getElementById('pauseStats'),
  pauseWandChain: document.getElementById('pauseWandChain'),
  btnPauseResume: document.getElementById('btnPauseResume'),
  btnPauseCodex: document.getElementById('btnPauseCodex'),
  btnPauseGuide: document.getElementById('btnPauseGuide'),
  btnPauseRetry: document.getElementById('btnPauseRetry'),
  btnPauseBackTitle: document.getElementById('btnPauseBackTitle'),

  guideModal: document.getElementById('guideModal'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  btnGuideOk: document.getElementById('btnGuideOk'),

  btnTitleSupport: document.getElementById('btnTitleSupport'),
  eggCodeInput: document.getElementById('eggCodeInput'),
  btnRedeemEggCode: document.getElementById('btnRedeemEggCode'),
  btnDoFollowUp: document.getElementById('btnDoFollowUp'),
  btnCheckFollowUp: document.getElementById('btnCheckFollowUp'),

  skinRevealModal: document.getElementById('skinRevealModal'),
  revealEyebrow: document.getElementById('revealEyebrow'),
  revealTitle: document.getElementById('revealTitle'),
  revealStage: document.getElementById('revealStage'),
  revealMysteryMark: document.getElementById('revealMysteryMark'),
  revealTabs: document.getElementById('revealTabs'),
  revealPosterImg: document.getElementById('revealPosterImg'),
  revealBadgeRow: document.getElementById('revealBadgeRow'),
  revealDesc: document.getElementById('revealDesc'),
  revealUnlockPanel: document.getElementById('revealUnlockPanel'),
  btnCloseReveal: document.getElementById('btnCloseReveal'),
  btnEquipRevealed: document.getElementById('btnEquipRevealed'),

  rankModal: document.getElementById('rankModal'),
  btnCloseRank: document.getElementById('btnCloseRank'),
  btnRefreshRank: document.getElementById('btnRefreshRank'),
  rankSourceNote: document.getElementById('rankSourceNote'),
  rankStatus: document.getElementById('rankStatus'),
  rankList: document.getElementById('rankList'),
  rankMyFoot: document.getElementById('rankMyFoot'),

  importModal: document.getElementById('importModal'),
  btnCloseImport: document.getElementById('btnCloseImport'),
  importCodeInput: document.getElementById('importCodeInput'),
  importPreview: document.getElementById('importPreview'),
  btnImportAsStarter: document.getElementById('btnImportAsStarter'),
  btnApplyImport: document.getElementById('btnApplyImport'),

  customStarterModal: document.getElementById('customStarterModal'),
  btnCloseCustomStarter: document.getElementById('btnCloseCustomStarter'),
  customSlotBar: document.getElementById('customSlotBar'),
  customChainLive: document.getElementById('customChainLive'),
  customFilterTabs: document.getElementById('customFilterTabs'),
  customRunePool: document.getElementById('customRunePool'),
  btnRandomCustomStarter: document.getElementById('btnRandomCustomStarter'),
  btnCopyCustomCode: document.getElementById('btnCopyCustomCode'),
  btnSaveCustomStarter: document.getElementById('btnSaveCustomStarter'),

  toast: document.getElementById('toast')
};

const CUSTOM_STARTER_KEY = 'deepwhale_custom_starter';
function loadSavedCustomStarter() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_STARTER_KEY) || 'null');
    if (Array.isArray(raw) && raw.length === 3 && raw.every((id) => RUNE_DEFS[id] && RUNE_DEFS[id].kind !== 'relic')) {
      if (raw.some((id) => RUNE_DEFS[id]?.kind === 'core')) return raw;
    }
  } catch (_) {}
  return ['batch_multi', 'rag_homing', 'whale_tide'];
}

const app = {
  skin: 'academy',
  equippedSkin: 'academy',
  starterId: STARTER_LOADOUTS[0].id,
  customStarterRunes: loadSavedCustomStarter(),
  customDraftRunes: loadSavedCustomStarter(),
  customEditSlot: 0,
  customFilter: 'all',
  difficulty: 'normal',
  maxSlots: 6,
  wandSlots: [],
  backpack: [],
  selectedRef: null,
  dragSrcRef: null,
  returnToUpgradeAfterWorkshop: false,
  lastRunEval: null,
  lastRunResult: null,
  lastPosterUrl: '',
  toastTimer: 0,
  waveBannerTimer: 0,
  cutinTimer: 0,
  cutinExitTimer: 0
};

let engine = null;

function showToast(msg, ms = 2200) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms);
}

const SVG_SOUND_ON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>';
const SVG_SOUND_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

function syncMuteIcons() {
  els.btnTitleMute.textContent = audio.muted ? '静音' : '音效';
  els.btnBattleMute.innerHTML = audio.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
  els.btnBattleMute.classList.toggle('active', !audio.muted);
}

function isSkinLocked(skinId) {
  const sk = getSkinDef(skinId);
  return Boolean(sk.requireFollow && !toySDK.hasMemeSkinsUnlocked());
}

const MEME_SKIN_INFO = {
  ascend: {
    lockedTab: '黑影嘉宾 06',
    unlockedTab: '梁圣抱 950',
    lockedDesc: '黑影里这位手里抱着的硬核装备有点眼熟…去 UP 主视频置顶评论里翻翻暗号，或者点关注直接掀开！',
    unlockedDesc: '怀抱神秘 950 算力卡参战，走位自带红金过载火花！',
    perks: ['红金显卡超频粒子', '算力爆裂环', '专属大招称号']
  },
  rheostat: {
    lockedTab: '黑影嘉宾 07',
    unlockedTab: '梁圣变阻器',
    lockedDesc: '黑影里这位手上的物理调参神器有点眼熟…去 UP 主视频置顶评论里翻翻暗号，或者点关注直接掀开！',
    unlockedDesc: '物理滑动变阻器调参拉满，施法自带青金电弧！',
    perks: ['滑动变阻电弧拖尾', '高频电弧虚线环', '专属大招称号']
  },
  fortune: {
    lockedTab: '黑影嘉宾 08',
    unlockedTab: '赛博半仙',
    lockedDesc: '黑影里这位戴着墨镜掐指一算的大师是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '玄黑道袍配八卦罗盘，走位掉落太极鎏金符文！',
    perks: ['太极八卦符文粒子', '乾坤罗盘光环', '赛博算命台词']
  },
  ptx: {
    lockedTab: '黑影嘉宾 09',
    unlockedTab: '梁圣PTX',
    lockedDesc: '黑影里有人在拿电烙铁焊显卡…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '绕过 CUDA 手搓 PTX 汇编，走位爆出炽橙电焊火星！',
    perks: ['PTX 电焊火星粒子', 'H800 过载电弧', '专属大招称号']
  },
  quant: {
    lockedTab: '黑影嘉宾 10',
    unlockedTab: '557量化',
    lockedDesc: '黑影里这位披着全息 K 线披风的大佬是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '557 万造价打出满血算力，走位掉落翡翠鎏金筹码！',
    perks: ['翡翠鎏金 K 线粒子', '557万算力光环', '专属大招称号']
  },
  busy: {
    lockedTab: '黑影嘉宾 11',
    unlockedTab: '服务器繁忙',
    lockedDesc: '黑影里这位端着冰美式、头顶转圈的摸鱼少女是谁…输入视频暗号或关注 UP 主即可掀开！',
    unlockedDesc: '死鱼眼配 429 警示重锤，施法自带摸鱼气泡与加载火花！',
    perks: ['警示黄加载火花', '摸鱼死鱼眼重锤', '专属大招称号']
  }
};

function renderRevealPoster(skinId) {
  const id = MEME_SKIN_INFO[skinId] ? skinId : 'ascend';
  app.revealedSkin = id;
  const sk = getSkinDef(id);
  const info = MEME_SKIN_INFO[id];
  const locked = isSkinLocked(id);
  if (els.revealPosterImg) {
    els.revealPosterImg.src = getArtUrl(sk.standing);
  }
  els.revealStage?.classList.toggle('locked', locked);
  els.revealMysteryMark?.classList.toggle('hidden', !locked);
  els.revealUnlockPanel?.classList.toggle('hidden', !locked);
  els.btnEquipRevealed?.classList.toggle('hidden', locked);
  if (els.revealEyebrow) {
    els.revealEyebrow.textContent = locked
      ? 'EASTER EGG // 摸鱼整活小彩蛋'
      : 'GOTCHA // 整活全员已就位';
  }
  if (els.revealTitle) {
    els.revealTitle.textContent = locked ? '黑影里这位，有点眼熟…' : '藏不住了！整活皮肤参上';
  }
  if (els.revealTabs) {
    els.revealTabs.querySelectorAll('.reveal-tab').forEach((tab) => {
      const tid = tab.dataset.skin;
      const tInfo = MEME_SKIN_INFO[tid];
      if (!tInfo) return;
      const tLocked = isSkinLocked(tid);
      tab.textContent = tLocked ? tInfo.lockedTab : tInfo.unlockedTab;
      tab.classList.toggle('active', tid === id);
    });
  }
  if (els.revealBadgeRow) {
    const perks = locked ? ['??? 专属粒子', '??? 特效光环', '黑影待揭晓'] : info.perks;
    els.revealBadgeRow.innerHTML = perks.map((p) => `<span class="reveal-pill">${p}</span>`).join('');
  }
  if (els.revealDesc) {
    els.revealDesc.textContent = locked ? info.lockedDesc : info.unlockedDesc;
  }
}

function openSkinRevealModal(initialSkinId = 'ascend') {
  const target = MEME_SKIN_INFO[initialSkinId] ? initialSkinId : 'ascend';
  if (els.eggCodeInput) els.eggCodeInput.value = '';
  renderRevealPoster(target);
  els.skinRevealModal?.classList.remove('hidden');
}

function unlockAndEquipMemeSkin(targetSkinId, toastMsg) {
  const targetSkin = normalizeSkinId(targetSkinId || app.revealedSkin || 'ascend');
  app.skin = targetSkin;
  app.equippedSkin = targetSkin;
  toySDK.setSkin(targetSkin);
  renderSkinBar();
  applySkinVisuals(true);
  audio.levelUp();
  showToast(toastMsg, 2600);
  openSkinRevealModal(targetSkin);
}

function selectSkin(skinId, animate = true) {
  const next = normalizeSkinId(skinId);
  app.skin = next;
  if (!isSkinLocked(next)) {
    app.equippedSkin = next;
    toySDK.setSkin(next);
  }
  applySkinVisuals(animate);
  const activeBtn = els.skinBar?.querySelector(`.skin-tab[data-skin="${next}"]`);
  activeBtn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

function stepSkin(delta) {
  const idx = Math.max(0, SKIN_LIST.findIndex((s) => s.id === app.skin));
  const nextIdx = (idx + delta + SKIN_LIST.length) % SKIN_LIST.length;
  audio.uiClick();
  selectSkin(SKIN_LIST[nextIdx].id, true);
}

function renderSkinBar() {
  if (!els.skinBar) return;
  els.skinBar.innerHTML = SKIN_LIST.map((sk) => {
    const locked = isSkinLocked(sk.id);
    const badgeText = !locked ? '' : '彩蛋';
    const label = locked ? (MEME_SKIN_INFO[sk.id]?.lockedTab || '黑影嘉宾') : sk.short;
    return `
      <button class="skin-tab ${sk.id === app.skin ? 'active' : ''} ${locked ? 'locked' : ''}" data-skin="${sk.id}" type="button" style="--skin-accent:${sk.accent}">
        <img class="skin-tab-ava" src="${getArtUrl(sk.chibi)}" alt="${label}" decoding="sync" />
        <span class="skin-tab-meta">
          <span class="skin-code">${sk.code}${badgeText ? `<span class="skin-lock-tag">${badgeText}</span>` : ''}</span>
          <strong>${label}</strong>
        </span>
      </button>
    `;
  }).join('');
  els.skinBar.querySelectorAll('.skin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      const next = normalizeSkinId(btn.dataset.skin);
      if (isSkinLocked(next) && app.skin === next) {
        openSkinRevealModal(next);
        return;
      }
      selectSkin(next, true);
    });
  });
}

function applySkinVisuals(animate = false) {
  const locked = isSkinLocked(app.skin);
  if (!locked) app.equippedSkin = app.skin;
  const sk = getSkinDef(app.skin);
  const standingUrl = getArtUrl(sk.standing);
  const cutinUrl = getArtUrl(sk.cutin);
  if (els.cutinImg) els.cutinImg.src = cutinUrl;
  if (els.titleBgWord) els.titleBgWord.textContent = locked ? 'CLASSIFIED // ???' : sk.bgWord;
  els.titleScreen?.classList.toggle('is-mystery-skin', locked);
  if (els.heroMysteryPill) {
    els.heroMysteryPill.classList.toggle('hidden', !locked);
    if (locked) {
      els.heroMysteryPill.textContent = '? 黑影里藏了谁 · 点我揭晓';
    }
  }
  if (els.btnStartGame) {
    const span = els.btnStartGame.querySelector('span');
    if (span) span.textContent = '展开推理链 · 开始单挑';
  }

  if (els.titleHeroImg) {
    if (animate) {
      els.titleHeroImg.classList.add('switching');
      setTimeout(() => {
        els.titleHeroImg.src = standingUrl;
        els.titleHeroImg.classList.remove('switching');
      }, 130);
    } else {
      els.titleHeroImg.src = standingUrl;
    }
  }
  if (els.skinBar) {
    els.skinBar.querySelectorAll('.skin-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.skin === app.skin);
    });
  }
  if (engine) engine.setSkin(locked ? (app.equippedSkin || 'academy') : app.skin);
}

const SVG_CHEVRON = '<svg class="st-chev" viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5L7.5 6L4 9.5"/></svg>';

function getStarterPresets() {
  return [
    ...STARTER_LOADOUTS,
    {
      id: 'custom',
      title: '自选拼装起手',
      tabTitle: '自选拼装',
      accent: '#FACC15',
      tag: '自由搭配 · 分享导入',
      desc: '点击上方词条或编辑按钮，自由搭配 3 枚起手词条',
      runes: app.customStarterRunes
    }
  ];
}

function renderTitleStarters() {
  const presets = getStarterPresets();
  const active = presets.find((s) => s.id === app.starterId) || presets[0];
  const accent = active.accent || '#38BDF8';
  const isCustom = active.id === 'custom';

  const tabsHtml = presets.map((st) => {
    const isAct = st.id === active.id;
    return `
      <button class="starter-tab ${isAct ? 'active' : ''}" data-id="${st.id}" style="--tab-accent:${st.accent || '#38BDF8'}" type="button" role="tab" aria-selected="${isAct}">
        <span class="st-tab-dot"></span>
        <span class="st-tab-lbl">${st.tabTitle || st.title}</span>
      </button>
    `;
  }).join('');

  const nodesHtml = active.runes.map((id, i) => {
    const def = RUNE_DEFS[id] || RUNE_DEFS.whale_tide;
    return `
      ${i > 0 ? SVG_CHEVRON : ''}
      <div class="st-node kind-${def.kind} ${isCustom ? 'editable' : ''}" data-slot-idx="${i}">
        <div class="st-node-frame">
          ${renderIconHtml(`icon-${def.id}`, def.code, 'st-node-img')}
        </div>
        <span class="st-node-lbl">${def.short}</span>
      </div>
    `;
  }).join('');

  els.starterGrid.style.setProperty('--deck-accent', accent);
  els.starterGrid.innerHTML = `
    <div class="starter-tabs" role="tablist" aria-label="初始推理链流派">${tabsHtml}</div>
    <div class="starter-preview">
      <div class="st-chain">${nodesHtml}${isCustom ? '<button class="st-edit-pill" id="btnEditCustomStarter" type="button">编辑词条</button>' : ''}</div>
      <div class="st-divider" aria-hidden="true"></div>
      <div class="st-meta">
        <div class="st-meta-tag">${active.tag}</div>
        <div class="st-meta-desc">${active.desc}</div>
      </div>
    </div>
  `;

  els.starterGrid.querySelectorAll('.starter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.dataset.id;
      audio.uiClick();
      if (nextId === 'custom' && app.starterId === 'custom') {
        openCustomStarterModal(0);
        return;
      }
      app.starterId = nextId;
      renderTitleStarters();
    });
  });

  if (isCustom) {
    els.starterGrid.querySelectorAll('.st-node.editable').forEach((node) => {
      node.addEventListener('click', () => {
        audio.uiClick();
        openCustomStarterModal(Number(node.dataset.slotIdx || 0));
      });
    });
    document.getElementById('btnEditCustomStarter')?.addEventListener('click', () => {
      audio.uiClick();
      openCustomStarterModal(0);
    });
  }
}

function renderCustomStarterModal() {
  if (!els.customSlotBar || !els.customRunePool) return;
  els.customSlotBar.innerHTML = app.customDraftRunes.map((id, idx) => {
    const def = RUNE_DEFS[id] || RUNE_DEFS.whale_tide;
    const isAct = app.customEditSlot === idx;
    const arrow = idx > 0 ? '<span class="custom-slot-arrow">→</span>' : '';
    return `${arrow}
      <button class="custom-slot-btn kind-${def.kind} ${isAct ? 'active' : ''}" data-slot="${idx}" type="button">
        ${isAct ? '<span class="custom-slot-editing">修改中</span>' : ''}
        <span>0${idx + 1} · ${def.kind === 'core' ? '核心' : (def.kind === 'trigger' ? '触发' : '修饰')}</span>
        ${renderIconHtml(`icon-${def.id}`, def.code, '')}
        <strong>${def.short}</strong>
      </button>
    `;
  }).join('');

  if (els.customChainLive) {
    const runes = app.customDraftRunes.map((id) => createRune(id, 1));
    const compiled = compileWand(runes);
    const castCount = compiled.casts.length;
    const avgCd = castCount
      ? (compiled.casts.reduce((s, c) => s + (c.cooldown || 0.6), 0) / castCount).toFixed(2)
      : '—';
    const syns = detectSynergies(runes);
    const synNote = syns.length ? ` · 已凑齐「${syns[0].short}」共鸣！` : '';
    els.customChainLive.textContent = `链路预览：${castCount} 枚核心自动轮射（平均间隔 ${avgCd}s）${synNote}`;
  }

  if (els.customFilterTabs) {
    els.customFilterTabs.querySelectorAll('.custom-filter-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.kind === app.customFilter);
    });
  }

  els.customSlotBar.querySelectorAll('.custom-slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.customEditSlot = Number(btn.dataset.slot || 0);
      renderCustomStarterModal();
    });
  });

  const poolRunes = Object.values(RUNE_DEFS).filter((r) => {
    if (r.kind === 'relic') return false;
    return app.customFilter === 'all' || r.kind === app.customFilter;
  });
  const currentId = app.customDraftRunes[app.customEditSlot];
  els.customRunePool.innerHTML = poolRunes.map((def) => {
    const kindLabel = def.kind === 'core' ? '施法核心' : (def.kind === 'trigger' ? '触发连接' : '弹道修饰');
    const statTag = def.kind === 'core' ? `伤${def.baseDamage} · ${def.cooldown}s` : kindLabel;
    return `
      <button class="custom-pool-btn kind-${def.kind} ${def.id === currentId ? 'selected' : ''}" data-rune="${def.id}" type="button">
        <div class="custom-pool-head">
          ${renderIconHtml(`icon-${def.id}`, def.code, '')}
          <div class="custom-pool-meta">
            <strong>${def.short}</strong>
            <span class="custom-pool-kind">${statTag}</span>
          </div>
        </div>
        <p class="custom-pool-desc">${def.desc}</p>
      </button>
    `;
  }).join('');

  els.customRunePool.querySelectorAll('.custom-pool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextId = btn.dataset.rune;
      const nextDraft = [...app.customDraftRunes];
      nextDraft[app.customEditSlot] = nextId;
      if (!nextDraft.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
        showToast('至少需要保留 1 枚施法核心词条哦', 1800);
        return;
      }
      audio.uiClick();
      app.customDraftRunes = nextDraft;
      app.customEditSlot = (app.customEditSlot + 1) % 3;
      renderCustomStarterModal();
    });
  });
}

function openCustomStarterModal(slotIdx = 0) {
  app.customDraftRunes = [...app.customStarterRunes];
  app.customEditSlot = Math.max(0, Math.min(2, slotIdx));
  renderCustomStarterModal();
  els.customStarterModal?.classList.remove('hidden');
}

const SVG_MINI_CHEV = '<svg class="mini-chev" viewBox="0 0 10 10" width="8" height="8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 2L6.6 5L3.2 8"/></svg>';

function renderBottomWandStrip() {
  const count = app.wandSlots.length;
  els.wandStripSlots.classList.toggle('compact', count > 6);
  const parts = [];
  app.wandSlots.forEach((rune, idx) => {
    if (idx > 0) {
      const prevFilled = Boolean(app.wandSlots[idx - 1]);
      const linked = prevFilled && Boolean(rune);
      parts.push(`<span class="mini-link ${linked ? 'linked' : ''}">${SVG_MINI_CHEV}</span>`);
    }
    if (rune) {
      const def = RUNE_DEFS[rune.id];
      const shortLbl = (def.short || def.code).replace('→', '');
      parts.push(`
        <span class="mini-slot filled kind-${def.kind}" data-uid="${rune.uid}">
          <span class="mini-ico-box">
            ${renderIconHtml(`icon-${rune.id}`, def.code, 'art-icon')}
            ${rune.level > 1 ? `<span class="lv-dot">★${rune.level}</span>` : ''}
          </span>
          <span class="mini-lbl">${shortLbl}</span>
        </span>
      `);
    } else {
      const num = String(idx + 1).padStart(2, '0');
      parts.push(`
        <span class="mini-slot empty">
          <span class="mini-empty-plus">+</span>
          <span class="mini-empty-num">${num}</span>
        </span>
      `);
    }
  });
  els.wandStripSlots.innerHTML = parts.join('');
}

function pulseBottomSlot(uid) {
  const el = els.wandStripSlots.querySelector(`[data-uid="${uid}"]`);
  if (!el) return;
  el.classList.add('firing');
  setTimeout(() => el.classList.remove('firing'), 100);
}

function startBattle(customStartRunes = null) {
  const starter = getStarterPresets().find((s) => s.id === app.starterId) || STARTER_LOADOUTS[0];
  app.maxSlots = 6;
  app.wandSlots = new Array(app.maxSlots).fill(null);
  if (Array.isArray(customStartRunes) && customStartRunes.length) {
    customStartRunes.slice(0, 3).forEach((r, i) => {
      app.wandSlots[i] = createRune(r.id, 1);
    });
  } else {
    starter.runes.forEach((id, i) => {
      app.wandSlots[i] = createRune(id, 1);
    });
  }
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
  fitViewport();
  const battleSkin = isSkinLocked(app.skin) ? (app.equippedSkin || 'academy') : app.skin;
  engine.startNewRun(app.wandSlots, app.difficulty, battleSkin);
  requestAnimationFrame(() => engine.resize());
}

/* =========================================================================
   LEVEL-UP 3-PICK UPGRADE MODAL (WITH LIVE IMPACT PREVIEW)
   ========================================================================= */
function openUpgradeModal(reason, evolution = null, nextForm = null, curLevel = 1) {
  els.upgradeTitle.textContent = reason || '选择新词条或圣遗物';
  if (els.upgradeEvoBanner) {
    if (evolution) {
      els.upgradeEvoBanner.classList.remove('is-progress');
      els.upgradeEvoBanner.style.setProperty('--evo-c1', evolution.color || '#38BDF8');
      els.upgradeEvoBanner.style.setProperty('--evo-c2', evolution.color2 || '#FDE047');
      els.upgradeEvoBanner.innerHTML = `
        <div class="evo-banner-head">
          <span class="evo-banner-tag">${evolution.code} · 形态进化</span>
          <strong>${evolution.title}</strong>
        </div>
        <div class="evo-banner-perk">✦ ${evolution.perkSummary}</div>
        <div class="evo-banner-ult">⚡ ${evolution.ultUpgradeDesc}</div>
      `;
      els.upgradeEvoBanner.classList.remove('hidden');
    } else if (nextForm) {
      const remain = Math.max(1, nextForm.minLevel - curLevel);
      els.upgradeEvoBanner.classList.add('is-progress');
      els.upgradeEvoBanner.style.setProperty('--evo-c1', nextForm.color || '#38BDF8');
      els.upgradeEvoBanner.style.setProperty('--evo-c2', nextForm.color2 || '#FDE047');
      els.upgradeEvoBanner.innerHTML = `
        <div class="evo-banner-head">
          <span class="evo-banner-tag">进化预告</span>
          <strong>下一形态：${nextForm.title}</strong>
          <span class="evo-banner-remain">LV.${nextForm.minLevel} 解锁 · 还差 ${remain} 级</span>
        </div>
      `;
      els.upgradeEvoBanner.classList.remove('hidden');
    } else {
      els.upgradeEvoBanner.classList.add('hidden');
      els.upgradeEvoBanner.classList.remove('is-progress');
      els.upgradeEvoBanner.innerHTML = '';
    }
  }
  els.upgradeChainPreview.innerHTML = app.wandSlots.filter(Boolean).map((r) => {
    const def = RUNE_DEFS[r.id];
    return `<span class="defeat-rune-chip kind-${def.kind}">${renderIconHtml(`icon-${r.id}`, def.code, 'defeat-rune-ico')}<span class="defeat-rune-name">${def.short}${r.level > 1 ? `★${r.level}` : ''}</span></span>`;
  }).join('') || '<span>空推理链</span>';

  const choices = rollUpgradeChoices({
    wave: engine.wave,
    maxSlots: app.maxSlots,
    currentSlots: app.wandSlots,
    backpack: app.backpack
  });

  els.upgradeCards.innerHTML = choices.map((c, idx) => {
    const impact = previewUpgradeImpact(c, app.wandSlots, app.backpack);
    const isHot = impact.includes('共鸣') || impact.includes('合成');
    if (c.type === 'relic') {
      const rel = c.relic;
      return `
        <button class="up-card kind-relic" data-idx="${idx}" type="button">
          <div class="up-icon">${renderIconHtml(`icon-relic-${rel.id}`, 'RL', 'art-icon')}</div>
          <div class="up-body">
            <div class="up-top"><strong>${rel.name}</strong><span class="up-badge">${c.badge}</span></div>
            <div class="up-desc">${rel.desc}</div>
            <div class="up-impact">${impact}</div>
          </div>
        </button>
      `;
    }
    const def = RUNE_DEFS[c.id];
    const star = c.level > 1 ? ` ★${c.level}` : '';
    return `
      <button class="up-card kind-${def.kind}" data-idx="${idx}" type="button">
        <div class="up-icon">${renderIconHtml(`icon-${c.id}`, def.code, 'art-icon')}</div>
        <div class="up-body">
          <div class="up-top"><strong>${def.name}${star}</strong><span class="up-badge">${c.badge}</span></div>
          <div class="up-desc">${def.desc}</div>
          <div class="up-impact ${isHot ? 'hot' : ''}">${impact}</div>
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
      showToast(`推理链扩容成功：当前 ${app.maxSlots} 槽`);
    } else {
      engine.applyRelic(picked.relic.id);
      showToast(`已装载圣遗物：${picked.relic.name}`);
    }
    syncWandToEngine();
    return false;
  }

  const def = RUNE_DEFS[picked.id];
  const wandMatch = app.wandSlots.find((s) => s && s.id === picked.id && s.level === picked.level && s.level < 3);
  if (wandMatch) {
    wandMatch.level += 1;
    cascadeAutoFuseOnWand(wandMatch);
    audio.levelUp();
    showToast(`自动升星：${def.name} ★Lv.${wandMatch.level}`);
    syncWandToEngine();
    return false;
  }

  const bagMatchIdx = app.backpack.findIndex((s) => s && s.id === picked.id && s.level === picked.level && s.level < 3);
  if (bagMatchIdx !== -1) {
    const upgraded = app.backpack[bagMatchIdx];
    upgraded.level += 1;
    const emptyIdx = app.wandSlots.findIndex((s) => !s);
    if (emptyIdx !== -1) {
      app.backpack.splice(bagMatchIdx, 1);
      app.wandSlots[emptyIdx] = upgraded;
      cascadeAutoFuseOnWand(upgraded);
      if (def.kind !== 'core') app.wandSlots = autoOptimizeSlots(app.wandSlots);
    }
    audio.levelUp();
    showToast(`自动升星：${def.name} ★Lv.${upgraded.level}`);
    syncWandToEngine();
    return false;
  }

  const newRune = createRune(picked.id, picked.level);
  const emptyIdx = app.wandSlots.findIndex((s) => !s);
  if (emptyIdx !== -1) {
    app.wandSlots[emptyIdx] = newRune;
    if (def.kind !== 'core') app.wandSlots = autoOptimizeSlots(app.wandSlots);
    showToast(`已装入推理链：${def.name}`);
    syncWandToEngine();
    return false;
  }

  const lowerIdx = app.wandSlots.findIndex((s) => s && s.id === picked.id && s.level < newRune.level);
  if (lowerIdx !== -1) {
    const old = app.wandSlots[lowerIdx];
    app.wandSlots[lowerIdx] = newRune;
    app.backpack.push(old);
    showToast(`已替换为高星 ${def.name} ★Lv.${newRune.level}`);
    syncWandToEngine();
    return false;
  }

  app.backpack.push(newRune);
  syncWandToEngine();
  openWorkshop(false);
  app.selectedRef = { area: 'bag', idx: app.backpack.length - 1 };
  renderWorkshop();
  showToast(`槽位已满，点选上方槽位即可换上 ${def.name}`, 3200);
  return true;
}

function syncWandToEngine() {
  renderBottomWandStrip();
  engine.updateWand(app.wandSlots);
}

/* =========================================================================
   VISUAL CIRCUIT WAND WORKSHOP (DRAG-AND-DROP + CLICK SWAP + CIRCUIT VIEW)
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
  if (!fromUpgrade && (!engine || !engine.running || engine.defeatSeq || engine.victorySeq)) return;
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
  if (fusible.length > 0) els.btnFuseAll.textContent = `同名升星 (${fusible.length})`;

  const compiled = compileWand(app.wandSlots);
  const synergies = detectSynergies(app.wandSlots);
  els.wsEstDps.textContent = `理论 ${compiled.estDps.toLocaleString()} DPS`;

  // Render Compiled Circuit Groups visually!
  if (compiled.groups.length > 0) {
    els.wsCircuitGroups.innerHTML = compiled.groups.map((grp) => {
      const modTags = grp.modSlots.map((m) => `<span class="ws-g-tag">${RUNE_DEFS[m.rune.id].short}</span>`).join('<span>+</span>');
      const coreDef = RUNE_DEFS[grp.coreSlot.rune.id];
      const payloadHtml = grp.payloads.map((p) => {
        const tLabel = p.linkedVia?.mode === 'crit' ? 'MCP暴触' : '思维触发';
        const pMods = p.modSlots.map((m) => RUNE_DEFS[m.rune.id].short).join('+');
        const pCore = RUNE_DEFS[p.coreSlot.rune.id].short;
        return `<span class="ws-g-tag trig">${tLabel} → ${pMods ? `${pMods}+` : ''}${pCore}</span>`;
      }).join('');
      return `
        <div class="ws-group-line">
          ${modTags ? `${modTags}<span>→</span>` : ''}
          <strong>${coreDef.short}</strong>
          ${payloadHtml}
          <span class="ws-g-stat">×${grp.node.shots} · ${grp.node.damage}伤 · ${grp.node.cooldown.toFixed(2)}s</span>
        </div>
      `;
    }).join('');
  } else {
    els.wsCircuitGroups.innerHTML = '<div class="ws-group-line">默认基础鲸跃弹</div>';
  }

  els.wsSynergyRow.innerHTML = synergies.length
    ? synergies.map((s) => `<span class="ws-syn-pill" style="border-left-color:${s.color}">共鸣 · ${s.name}</span>`).join('')
    : (compiled.trailingModWarning ? '<span class="ws-syn-pill" style="border-left-color:#F59E0B">提示：末尾增幅建议移到核心法术之前</span>' : '');

  els.wsWandGrid.innerHTML = app.wandSlots.map((rune, i) => {
    const sel = app.selectedRef && app.selectedRef.area === 'wand' && app.selectedRef.idx === i;
    if (!rune) {
      return `<button class="ws-slot ${sel ? 'selected' : ''}" data-area="wand" data-idx="${i}" type="button"><span class="slot-idx">${String(i + 1).padStart(2, '0')}</span><span class="slot-nm" style="opacity:0.4;">空槽</span></button>`;
    }
    const def = RUNE_DEFS[rune.id];
    return `
      <button class="ws-slot filled kind-${def.kind} ${sel ? 'selected' : ''}" data-area="wand" data-idx="${i}" type="button">
        <span class="slot-idx">${String(i + 1).padStart(2, '0')}</span>
        ${rune.level > 1 ? `<span class="slot-lv">★${rune.level}</span>` : ''}
        ${renderIconHtml(`icon-${rune.id}`, def.code, 'slot-ico-img')}
        <span class="slot-nm">${def.short}</span>
      </button>
    `;
  }).join('');

  const bagCount = Math.max(5, app.backpack.length + 1);
  const bagHtml = [];
  for (let i = 0; i < bagCount; i++) {
    const rune = app.backpack[i] || null;
    const sel = app.selectedRef && app.selectedRef.area === 'bag' && app.selectedRef.idx === i;
    if (!rune) {
      bagHtml.push(`<button class="ws-slot ${sel ? 'selected' : ''}" data-area="bag" data-idx="${i}" type="button"><span class="slot-nm" style="opacity:0.38;">卸下</span></button>`);
    } else {
      const def = RUNE_DEFS[rune.id];
      bagHtml.push(`
        <button class="ws-slot filled kind-${def.kind} ${sel ? 'selected' : ''}" data-area="bag" data-idx="${i}" type="button">
          ${rune.level > 1 ? `<span class="slot-lv">★${rune.level}</span>` : ''}
          ${renderIconHtml(`icon-${rune.id}`, def.code, 'slot-ico-img')}
          <span class="slot-nm">${def.short}</span>
        </button>
      `);
    }
  }
  els.wsBagGrid.innerHTML = bagHtml.join('');
  els.wsSelHint.textContent = app.selectedRef ? '再点目标槽位完成交换' : '支持拖拽或点击互换';

  // Wire both Pointer Drag-Swap AND Click-Swap cleanly!
  els.workshopModal.querySelectorAll('.ws-slot').forEach((btn) => {
    let startX = 0;
    let startY = 0;
    let dragged = false;
    const ref = { area: btn.dataset.area, idx: Number(btn.dataset.idx) };

    btn.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
      dragged = false;
      if (getSlotRune(ref)) {
        app.dragSrcRef = ref;
      }
    });

    btn.addEventListener('pointermove', (e) => {
      if (!app.dragSrcRef) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
        dragged = true;
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot');
        els.workshopModal.querySelectorAll('.ws-slot.drag-over').forEach((el) => el.classList.remove('drag-over'));
        if (under && under !== btn) under.classList.add('drag-over');
      }
    });

    btn.addEventListener('pointerup', (e) => {
      els.workshopModal.querySelectorAll('.ws-slot.drag-over').forEach((el) => el.classList.remove('drag-over'));
      if (dragged && app.dragSrcRef) {
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot');
        if (under) {
          const dst = { area: under.dataset.area, idx: Number(under.dataset.idx) };
          if (dst.area !== app.dragSrcRef.area || dst.idx !== app.dragSrcRef.idx) {
            swapSlotRefs(app.dragSrcRef, dst);
            audio.uiClick();
          }
        }
        app.dragSrcRef = null;
        return;
      }
      app.dragSrcRef = null;
      audio.uiClick();
      handleWorkshopSlotClick(ref.area, ref.idx);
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

function swapSlotRefs(aRef, bRef) {
  const a = getSlotRune(aRef);
  const b = getSlotRune(bRef);
  setSlotRune(aRef, b);
  setSlotRune(bRef, a);
  app.backpack = app.backpack.filter(Boolean);
  app.selectedRef = null;
  syncWandToEngine();
  renderWorkshop();
}

function handleWorkshopSlotClick(area, idx) {
  const clicked = { area, idx };
  const rune = getSlotRune(clicked);
  if (rune) {
    const def = RUNE_DEFS[rune.id];
    els.wsInspect.innerHTML = `<div class="ws-inspect-row">${renderIconHtml(`icon-${rune.id}`, def.code, 'ws-inspect-ico')}<div><strong>${def.name}（Lv.${rune.level}）</strong><br>${def.desc}</div></div>`;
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
  swapSlotRefs(app.selectedRef, clicked);
}

/* =========================================================================
   DEFEAT OVERLAY, RESULT POSTER, CODEX & LEADERBOARD
   ========================================================================= */
async function handleRunEnd(res) {
  const ev = evaluateBattleRun(res);
  app.lastRunEval = ev;
  app.lastRunResult = res;

  toySDK.recordRun({
    score: ev.score,
    wave: ev.wave,
    build: describeWandChain(app.wandSlots),
    defeatedBossSprites: res.defeatedBossSprites || [],
    nemesisBossSprite: !ev.victory && res.boss ? res.boss.sprite : null,
    synergyIds: res.synergyIds || []
  });

  if (ev.victory) {
    await showResultPoster(res, ev);
    return;
  }

  els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.cutinOverlay.classList.add('hidden');
  els.defeatModal.classList.remove('hidden');

  els.defeatEyebrow.textContent = `STAGE ${String(ev.wave).padStart(2, '0')} // 推理防线失守`;
  els.defeatRankSub.textContent = `止步第 ${ev.wave} 关 · ${ev.title}`;
  els.defeatSeal.textContent = ev.grade;
  els.defeatCause.textContent = res.source || '敌方弹幕突破防线';
  els.defeatHeroImg.src = getArtUrl(getSkinDef(app.skin).standing);

  if (res.boss) {
    els.defeatNemesisImg.src = getArtUrl(res.boss.sprite) || getArtUrl('boss-gpt');
    els.defeatNemesisName.textContent = `拦截首领：${res.boss.name}（残余 ${res.boss.pct}%）`;
  } else {
    els.defeatNemesisImg.src = getArtUrl('enemy-busy') || getArtUrl('boss-doubao');
    els.defeatNemesisName.textContent = `第 ${ev.wave} 关 异常魔物潮`;
  }

  els.defeatScore.textContent = ev.score.toLocaleString();
  els.defeatBosses.textContent = `${ev.bossesSlain}/16`;
  els.defeatGraze.textContent = String(ev.grazeCount || 0);
  els.defeatDps.textContent = String(ev.peakDps || 0);

  const chainParts = app.wandSlots.filter(Boolean).map((rune) => {
    const def = RUNE_DEFS[rune.id];
    return `
      <span class="defeat-rune-chip kind-${def.kind}">
        ${renderIconHtml(`icon-${rune.id}`, def.code, 'defeat-rune-ico')}
        <span class="defeat-rune-name">${def.short}${rune.level > 1 ? `★${rune.level}` : ''}</span>
      </span>
    `;
  });
  els.defeatWandChain.innerHTML = chainParts.length ? chainParts.join('') : '<span style="opacity:0.5;">原生鲸跃弹</span>';
}

async function showResultPoster(res, ev = evaluateBattleRun(res)) {
  app.lastRunEval = ev;
  els.defeatModal.classList.add('hidden');
  els.battleScreen.classList.add('hidden');
  els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.resultScreen.classList.remove('hidden');

  els.resultBadge.textContent = ev.victory
    ? 'VICTORY // 16/16 终焉神殿踏破'
    : `BENCHMARK RECORD // 止步第 ${ev.wave} 关`;
  els.resultTitle.textContent = ev.victory
    ? '闭源神殿单通完成'
    : `${ev.title}（${ev.grade} 级）`;
  els.resultSub.textContent = `积分 ${ev.score.toLocaleString()} · 峰值 ${ev.peakDps} DPS · 擦弹 ${ev.grazeCount}`;
  els.btnEnterEndless.classList.toggle('hidden', !res?.canEndless);
  els.playerNameInput.value = toySDK.getPlayerName();

  await refreshBDPoster();
}

async function refreshBDPoster() {
  if (!app.lastRunEval) return;
  const url = await renderBDPosterDataURL(app.lastRunEval, app.wandSlots, toySDK.getPlayerName(), app.maxSlots);
  app.lastPosterUrl = url;
  els.bdPosterImg.src = url;
}

const codexState = { tab: 'boss', selectedKey: null };

function getCodexEntries(tab) {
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
        img: getArtUrl(b.sprite),
        statLine: cleared ? `胜 ${st.wins} / 败 ${st.losses}` : (seen ? `曾交手 · 败 ${st.losses}` : '待讨伐'),
        cleared,
        locked: !seen,
        stats: [
          `基础血量 ${b.hp.toLocaleString()}`,
          `专属机制：${b.tag}`,
          cleared ? `累计讨伐 ${st.wins} 次` : (seen ? `交手 ${st.losses} 次` : '尚未遭遇')
        ],
        desc: `第 ${b.wave} 关镇守大模型「${b.name}」，招牌弹幕为「${b.tag}」。血量低于 45% 时会进入二阶段狂暴（法阵加速且攻击频率提升）。${b.major ? '击败后可获得免费 +1 推理链槽位大赏。' : ''}`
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
      img: getArtUrl(m.sprite),
      statLine: `HP ${m.hp} · 速 ${m.spd}`,
      cleared: true,
      locked: false,
      stats: [
        `基础血量 ${m.hp}`,
        `移动速度 ${m.spd}`,
        `突破防线伤害 ${m.barrierDmg}`,
        `基础经验 ${m.exp} / 积分 ${m.score}`
      ],
      desc: m.desc
    }));
  }
  if (tab === 'skill') {
    return Object.values(RUNE_DEFS).map((r) => {
      const kindLbl = r.kind === 'core' ? '核心法术' : (r.kind === 'trigger' ? '触发连接器' : '增幅模块');
      const stats = [];
      if (r.kind === 'core') {
        stats.push(`基础伤害 ${r.baseDamage}`, `冷却 ${r.cooldown}s`, r.isBeam ? '瞬发激光' : `弹速 ${r.speed}`);
        if (r.pierce) stats.push(`穿透 ${r.pierce}`);
        if (r.explodeRadius) stats.push(`爆炸半径 ${r.explodeRadius}px`);
        if (r.chillSec) stats.push(`冻结 ${r.chillSec}s`);
      } else if (r.kind === 'trigger') {
        stats.push(`触发条件：${r.triggerMode === 'crit' ? '暴击瞬间' : '命中落点'}`);
        stats.push(`负载倍率：${r.payloadDamageMult.map((v) => `${v}×`).join(' / ')}`);
        if (r.critBonus) stats.push(`前置暴击 +${r.critBonus.map((v) => `${Math.round(v * 100)}%`).join('/')}`);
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
        img: getArtUrl(`icon-${r.id}`),
        statLine: r.kind === 'core' ? `DMG ${r.baseDamage} · ${r.cooldown}s` : `Lv1~Lv3`,
        cleared: true,
        locked: false,
        stats,
        desc: r.desc
      };
    });
  }
  const relicEntries = RELIC_DEFS.map((rel) => ({
    key: `relic:${rel.id}`,
    waveLabel: '圣遗物',
    short: rel.name,
    title: rel.name,
    sub: '升级三选一被动圣遗物',
    img: getArtUrl(`icon-relic-${rel.id}`),
    statLine: '全局强化',
    cleared: true,
    locked: false,
    stats: ['获取途径：算力升级 / 词条宝箱', '不占用推理链槽位'],
    desc: rel.desc
  }));
  const synMeta = {
    whale_fall:      { icon: 'icon-whale_tide',   combo: '鲸跃弹 + 并发 + (追踪 或 蒸馏)' },
    compute_thunder: { icon: 'icon-moe_lance',    combo: '贯穿矛 + (感电 或 弹射)' },
    liquid_melt:     { icon: 'icon-gpu_overheat', combo: 'KV冰晶 + 烧卡弹' },
    cot_engine:      { icon: 'icon-cot_trigger',  combo: '(思维 或 MCP) + (R1激光 / 回旋刃 / 烧卡弹)' },
    overclock_crit:  { icon: 'icon-crit_mcp',     combo: 'MCP暴击 + 671B巨化' }
  };
  const synEntries = SYNERGY_DEFS.map((s) => {
    const triggered = synDone.has(s.id);
    return {
      key: `syn:${s.id}`,
      waveLabel: '组合共鸣',
      short: s.short,
      title: s.name,
      sub: '推理链组合共鸣奥义（凑齐即自动生效）',
      img: getArtUrl((synMeta[s.id] || { icon: 'icon-ultimate' }).icon),
      codeBadge: '共鸣',
      statLine: triggered ? '曾触发' : '凑齐触发',
      cleared: triggered,
      locked: false,
      stats: [`激活配方：${(synMeta[s.id] || { combo: '特定词条组合' }).combo}`, triggered ? '实战记录：已达成过该共鸣' : '实战记录：凑齐上方词条即可自动激活'],
      desc: s.desc
    };
  });
  return [...relicEntries, ...synEntries];
}

function renderCodexView() {
  const rec = toySDK.saveData.codexBosses || {};
  const synDone = new Set(toySDK.saveData.codexSynergies || []);
  const clearedCount = BOSS_CODEX.filter((b) => (rec[b.sprite]?.wins || 0) > 0).length;

  els.codexTitle.textContent = `全收录图鉴 (Boss ${clearedCount}/16 · 词条 15 · 小怪 14)`;
  els.codexTabs?.querySelectorAll('.codex-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === codexState.tab);
  });

  const entries = getCodexEntries(codexState.tab);
  const selected = entries.find((it) => it.key === codexState.selectedKey) || null;
  if (selected && els.codexDetailMask) {
    els.codexDetailMask.classList.remove('hidden');
    els.codexDetail.innerHTML = `
      <div class="codex-detail-stage">
        ${selected.img
          ? `<img class="codex-detail-art" src="${selected.img}" alt="${escapeHtml(selected.short)}" />`
          : `<div class="codex-detail-badge-art">${escapeHtml(selected.codeBadge || 'EX')}</div>`}
      </div>
      <div class="codex-detail-meta">
        <span class="codex-detail-kicker">${escapeHtml(selected.waveLabel)}</span>
        <strong class="codex-detail-name">${escapeHtml(selected.title)}</strong>
        <span class="codex-detail-sub">${escapeHtml(selected.sub)}</span>
      </div>
      <div class="codex-detail-stats">
        ${selected.stats.map((st) => `<span class="codex-stat-pill">${escapeHtml(st)}</span>`).join('')}
      </div>
      <p class="codex-detail-desc">${escapeHtml(selected.desc)}</p>
      <div class="codex-detail-foot">
        <button class="ws-tool-btn" id="btnCodexDetailClose" type="button">关闭卡片</button>
      </div>
    `;
    document.getElementById('btnCodexDetailClose')?.addEventListener('click', () => {
      audio.uiClick();
      codexState.selectedKey = null;
      renderCodexView();
    });
  } else if (els.codexDetailMask) {
    els.codexDetailMask.classList.add('hidden');
    els.codexDetail.innerHTML = '';
  }

  els.codexGrid.innerHTML = entries.map((it) => `
    <div class="codex-card ${it.cleared ? 'cleared' : ''} ${it.locked ? 'locked' : ''} ${codexState.selectedKey === it.key ? 'active' : ''}" data-key="${escapeHtml(it.key)}">
      <span class="codex-wave">${escapeHtml(it.waveLabel)}</span>
      ${it.img
        ? `<img class="codex-img" src="${it.img}" alt="${escapeHtml(it.short)}" />`
        : `<div class="codex-syn-ico">${escapeHtml(it.codeBadge || '共鸣')}</div>`}
      <span class="codex-name">${escapeHtml(it.short)}</span>
      <span class="codex-stat">${escapeHtml(it.statLine)}</span>
    </div>
  `).join('');

  els.codexGrid.querySelectorAll('.codex-card').forEach((card) => {
    card.addEventListener('click', () => {
      audio.uiClick();
      const key = card.dataset.key;
      codexState.selectedKey = codexState.selectedKey === key ? null : key;
      renderCodexView();
    });
  });
}

function openCodex(defaultTab = null) {
  if (defaultTab) codexState.tab = defaultTab;
  codexState.selectedKey = null;
  renderCodexView();
  els.codexModal.classList.remove('hidden');
}

function openPauseMenu() {
  if (!engine || !engine.running || engine.defeatSeq || engine.victorySeq) return;
  if (!els.upgradeModal.classList.contains('hidden') || !els.workshopModal.classList.contains('hidden')) return;
  engine.setPaused(true);
  els.pauseStats.innerHTML = `
    <div class="pause-stat-cell"><b>W.${String(engine.wave).padStart(2, '0')}</b><span>当前波次</span></div>
    <div class="pause-stat-cell"><b>LV.${engine.level}</b><span>算力等级</span></div>
    <div class="pause-stat-cell"><b>${engine.score.toLocaleString()}</b><span>当前积分</span></div>
    <div class="pause-stat-cell"><b>${engine.peakDps || 0}</b><span>峰值 DPS</span></div>
  `;
  const chainParts = app.wandSlots.filter(Boolean).map((rune) => {
    const def = RUNE_DEFS[rune.id];
    return `
      <span class="defeat-rune-chip kind-${def.kind}">
        ${renderIconHtml(`icon-${rune.id}`, def.code, 'defeat-rune-ico')}
        <span class="defeat-rune-name">${def.short}${rune.level > 1 ? `★${rune.level}` : ''}</span>
      </span>
    `;
  });
  els.pauseWandChain.innerHTML = chainParts.length ? chainParts.join('') : '<span style="opacity:0.5;">原生鲸跃弹</span>';
  els.pauseModal.classList.remove('hidden');
}

function closePauseMenu() {
  els.pauseModal.classList.add('hidden');
  engine.setPaused(false);
}

function returnToTitleFromBattle() {
  engine.stop();
  audio.setBgmMode('title');
  els.pauseModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.upgradeModal.classList.add('hidden');
  els.cutinOverlay.classList.add('hidden');
  els.defeatModal.classList.add('hidden');
  els.resultScreen.classList.add('hidden');
  els.battleScreen.classList.add('hidden');
  els.titleScreen.classList.remove('hidden');
  if (isSkinLocked(app.skin)) app.skin = toySDK.getSkin();
  renderSkinBar();
  applySkinVisuals(false);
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
    ? '本地模拟周榜（上架 B 站自动切全站榜）'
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
    ? `个人最高记录：${toySDK.saveData.bestScore.toLocaleString()}（最高 W.${toySDK.saveData.bestWave}）`
    : '完成一局即可记录个人最高分';
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* =========================================================================
   VIEWPORT FIT & BOOT
   ========================================================================= */
function fitViewport() {
  const shell = els.cabinetShell;
  if (!shell) return;
  const vw = Math.round(window.visualViewport?.width || window.innerWidth);
  const vh = Math.round(window.visualViewport?.height || window.innerHeight);
  const isPortrait = vh >= vw;

  if (isPortrait && vw > 520) {
    const baseW = 430;
    const scale = vw / baseW;
    shell.style.width = `${baseW}px`;
    shell.style.height = `${Math.ceil(vh / scale)}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = `scale(${scale})`;
  } else if (isPortrait) {
    shell.style.width = '100%';
    shell.style.height = `${vh}px`;
    shell.style.maxWidth = 'none';
    shell.style.margin = '0';
    shell.style.transform = 'none';
  } else {
    const cabW = Math.min(470, Math.round(vh * 0.57), Math.round(vw * 0.94));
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
  await toySDK.checkFollowUp();
  app.skin = toySDK.getSkin();

  const bgTitle = getArtUrl('bg-title');
  if (bgTitle) els.titleBg.style.backgroundImage = `url("${bgTitle}")`;

  const icoTrophy = document.getElementById('icoTitleTrophy');
  const icoShield = document.getElementById('icoHudShield');
  const icoUlt = document.getElementById('ultIconSlot');
  if (icoTrophy) icoTrophy.innerHTML = renderIconHtml('icon-trophy', '', 'hud-art-icon');
  if (icoShield) icoShield.innerHTML = renderIconHtml('icon-shield', 'HP', 'hud-art-icon');
  if (els.btnOpenWorkshop) els.btnOpenWorkshop.innerHTML = renderIconHtml('icon-wand', '链', 'hud-btn-art');
  if (icoUlt) icoUlt.innerHTML = renderIconHtml('icon-ultimate', 'R1', 'ult-icon-img');

  renderSkinBar();
  applySkinVisuals(false);
  renderTitleStarters();
  syncMuteIcons();
  audio.setBgmMode('title');

  // Difficulty Selector
  const diffBar = document.getElementById('diffBar');
  diffBar.querySelectorAll('.diff-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.difficulty = btn.dataset.diff || 'normal';
      diffBar.querySelectorAll('.diff-pill').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  engine = new DeepWhaleBattleEngine(els.gameCanvas, {
    onWandCompiled(compiled, synList = []) {
      els.wandWarnTag.classList.toggle('hidden', !compiled.trailingModWarning);
      if (els.hudSynergyTag) {
        const first = synList[0];
        if (first && !compiled.trailingModWarning) {
          els.hudSynergyTag.textContent = synList.length > 1 ? `${first.short} +${synList.length - 1}` : first.short;
          els.hudSynergyTag.style.setProperty('--syn-color', first.color || '#38BDF8');
          els.hudSynergyTag.classList.remove('hidden');
        } else {
          els.hudSynergyTag.classList.add('hidden');
        }
      }
    },
    onSlotPulse(uid) {
      pulseBottomSlot(uid);
    },
    onWaveBanner(sub, title) {
      els.waveBannerSub.textContent = sub;
      els.waveBannerTitle.textContent = title;
      els.waveBanner.classList.remove('hidden');
      clearTimeout(app.waveBannerTimer);
      app.waveBannerTimer = setTimeout(() => els.waveBanner.classList.add('hidden'), 1900);
    },
    onUltimateCutin(theme) {
      els.cutinOverlay.dataset.theme = theme.id || 'whale';
      els.cutinOverlay.dataset.tier = String(theme.tier || 1);
      if (theme.formColor) els.cutinOverlay.style.setProperty('--evo-c1', theme.formColor);
      if (theme.formColor2) els.cutinOverlay.style.setProperty('--evo-c2', theme.formColor2);
      els.cutinBadge.textContent = theme.badge;
      if (els.cutinTierPill) {
        if ((theme.tier || 1) > 1) {
          els.cutinTierPill.textContent = theme.tierCode || `STAGE ${theme.tierRoman || theme.tier}`;
          els.cutinTierPill.classList.remove('hidden');
        } else {
          els.cutinTierPill.classList.add('hidden');
        }
      }
      els.cutinTitle.textContent = theme.title;
      els.cutinDesc.textContent = theme.desc;
      els.cutinImg.src = getArtUrl(getSkinDef(app.skin).cutin);

      clearTimeout(app.cutinTimer);
      clearTimeout(app.cutinExitTimer);
      els.cutinOverlay.classList.remove('leaving');
      els.cutinOverlay.classList.add('hidden');
      void els.cutinOverlay.offsetWidth;
      els.cutinOverlay.classList.remove('hidden');

      app.cutinTimer = setTimeout(() => {
        els.cutinOverlay.classList.add('leaving');
        app.cutinExitTimer = setTimeout(() => {
          els.cutinOverlay.classList.add('hidden');
          els.cutinOverlay.classList.remove('leaving');
        }, 260);
      }, 1340);
    },
    onHudUpdate(h) {
      els.hudWave.textContent = h.endless ? `∞ W.${h.wave}` : `W.${String(h.wave).padStart(2, '0')}/16`;
      if (els.hudStageName) els.hudStageName.textContent = h.stageShort || '';
      if (els.hudDiffTag) {
        const diffShort = h.diffKey === 'easy' ? '见习' : (h.diffKey === 'nightmare' ? '噩梦' : '魔导');
        els.hudDiffTag.textContent = diffShort;
        els.hudDiffTag.dataset.diff = h.diffKey || 'normal';
      }
      els.hudScore.textContent = h.score.toLocaleString();
      const hpPct = Math.max(0, Math.min(100, (h.hp / Math.max(1, h.maxHp)) * 100));
      els.hudHpFill.style.width = `${hpPct}%`;
      els.hudHpFill.dataset.low = hpPct < 35 ? '1' : '0';
      if (els.hudHpTrail) els.hudHpTrail.style.width = `${hpPct}%`;
      els.hudHpText.textContent = `${h.hp}/${h.maxHp}`;
      els.hudLvText.textContent = `LV.${h.level}`;
      if (els.hudFormBadge) {
        const tier = h.formTier || 1;
        els.hudFormBadge.textContent = h.nextFormLevel
          ? `${h.formRoman || 'I'}阶→${h.nextFormLevel}`
          : `${h.formRoman || 'V'}阶MAX`;
        els.hudFormBadge.dataset.tier = String(tier);
        if (h.formColor) els.hudFormBadge.style.setProperty('--form-color', h.formColor);
      }
      els.hudExpFill.style.width = `${h.expPct}%`;
      if (h.formColor) els.hudExpFill.style.setProperty('--exp-color', h.formColor);
      els.hudDps.textContent = `${h.dps} DPS`;
      els.hudGraze.textContent = `擦弹 ${h.graze}`;
      els.hudGraze.classList.toggle('hot', h.graze > 0);

      const ready = h.ultPct >= 100;
      const tier = h.formTier || 1;
      els.btnUltimate.disabled = !ready;
      els.btnUltimate.classList.toggle('ready', ready);
      els.btnUltimate.dataset.tier = String(tier);
      els.btnUltimate.style.setProperty('--ult-pct', String(h.ultPct));
      if (els.ultRingArc) {
        const circ = 238.76;
        els.ultRingArc.style.strokeDashoffset = String(circ * (1 - Math.max(0, Math.min(100, h.ultPct)) / 100));
      }
      if (els.ultSubTag) {
        els.ultSubTag.textContent = ready
          ? (tier >= 5 ? 'MAX·V' : `EX·${h.formRoman || 'I'}`)
          : (tier > 1 ? `EX·${h.formRoman}` : 'EX');
      }
      els.ultLabel.textContent = ready ? '奥义!' : `${h.ultPct}%`;

      if (h.boss) {
        const isNewBoss = els.bossPortrait && h.boss.sprite && els.bossPortrait.dataset.slot !== h.boss.sprite;
        els.bossHud.classList.remove('hidden');
        els.bossHud.classList.toggle('enraged', h.boss.pct < 45);
        els.bossName.textContent = h.boss.name;
        els.bossHpNum.textContent = `${h.boss.pct}%`;
        els.bossHpFill.style.width = `${h.boss.pct}%`;
        if (els.bossHpTrail) {
          if (isNewBoss) {
            els.bossHpTrail.style.transition = 'none';
            els.bossHpTrail.style.width = `${h.boss.pct}%`;
            void els.bossHpTrail.offsetWidth;
            els.bossHpTrail.style.transition = '';
          } else {
            els.bossHpTrail.style.width = `${h.boss.pct}%`;
          }
        }
        if (isNewBoss) {
          els.bossPortrait.dataset.slot = h.boss.sprite;
          els.bossPortrait.src = getArtUrl(h.boss.sprite);
        }
      } else {
        els.bossHud.classList.add('hidden');
        els.bossHud.classList.remove('enraged');
      }
    },
    onLevelUp({ reason, bonusSlot, evolution, nextForm, level }) {
      if (bonusSlot && app.maxSlots < 10) {
        app.maxSlots += 1;
        app.wandSlots.push(null);
        renderBottomWandStrip();
        showToast(`讨伐大赏：推理链扩容至 ${app.maxSlots} 槽`, 2800);
      }
      openUpgradeModal(reason, evolution || null, nextForm || null, level || engine.level || 1);
    },
    onDefeatImpact() {
      els.upgradeModal.classList.add('hidden');
      els.workshopModal.classList.add('hidden');
      els.pauseModal.classList.add('hidden');
      els.codexModal.classList.add('hidden');
      els.guideModal.classList.add('hidden');
      els.cutinOverlay.classList.add('hidden');
    },
    onRunEnd(res) {
      handleRunEnd(res);
    }
  });
  engine.setSkin(app.skin);

  // Event Wiring — Zero-friction Start! Never block Start Game with follow popups.
  els.btnStartGame.addEventListener('click', () => {
    audio.uiClick();
    startBattle();
  });
  els.btnTitleSupport?.addEventListener('click', () => {
    audio.uiClick();
    openSkinRevealModal(MEME_SKIN_INFO[app.skin] ? app.skin : 'ascend');
  });
  els.btnCloseReveal?.addEventListener('click', () => { audio.uiClick(); els.skinRevealModal?.classList.add('hidden'); });
  els.revealTabs?.querySelectorAll('.reveal-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.uiClick();
      renderRevealPoster(tab.dataset.skin);
    });
  });
  els.btnEquipRevealed?.addEventListener('click', () => {
    audio.uiClick();
    const target = normalizeSkinId(app.revealedSkin || 'ascend');
    app.skin = target;
    app.equippedSkin = target;
    toySDK.setSkin(target);
    applySkinVisuals(true);
    els.skinRevealModal?.classList.add('hidden');
    showToast(`已换上「${getSkinDef(target).name}」，冲！`, 2000);
  });
  const handleRedeemCode = () => {
    audio.uiClick();
    const res = toySDK.redeemMemeCode(els.eggCodeInput?.value);
    if (res.ok) {
      unlockAndEquipMemeSkin(app.revealedSkin || 'ascend', `暗号「${res.code}」对上啦！整活梁圣已归队～`);
    } else {
      showToast('暗号没对上，去 UP 主视频简介或置顶评论看看？', 2400);
    }
  };
  els.btnRedeemEggCode?.addEventListener('click', handleRedeemCode);
  els.eggCodeInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRedeemCode();
    }
  });
  els.btnDoFollowUp?.addEventListener('click', async () => {
    audio.uiClick();
    const res = await toySDK.requestFollowUp();
    if (res?.ok) {
      unlockAndEquipMemeSkin(app.revealedSkin || 'ascend', '谢啦朋友！两套整活梁圣已永久入库～');
    } else {
      showToast('关注一下 UP 主就能直接掀开黑影啦～');
    }
  });
  els.btnCheckFollowUp?.addEventListener('click', async () => {
    audio.uiClick();
    let ok = await toySDK.checkFollowUp();
    if (!ok && toySDK.isMock) {
      toySDK.setFollowedUp(true);
      ok = true;
    }
    if (ok) {
      unlockAndEquipMemeSkin(app.revealedSkin || 'ascend', '刷到关注啦！整活梁圣直接带走～');
    } else {
      showToast('还没刷到关注呢，也可以用暗号或打赢第 10 关解锁～');
    }
  });

  // Title hero left/right swipe & arrow skin switching
  els.btnPrevSkin?.addEventListener('click', () => stepSkin(-1));
  els.btnNextSkin?.addEventListener('click', () => stepSkin(1));
  els.heroMysteryPill?.addEventListener('click', () => {
    audio.uiClick();
    openSkinRevealModal(app.skin);
  });
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeTracking = false;
  els.titleScreen?.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    if (e.target.closest('#skinBar, #starterGrid, #diffBar, button, input')) {
      swipeTracking = false;
      return;
    }
    swipeTracking = true;
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
  }, { passive: true });
  els.titleScreen?.addEventListener('touchend', (e) => {
    if (!swipeTracking || !e.changedTouches.length) return;
    swipeTracking = false;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dy = e.changedTouches[0].clientY - swipeStartY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      stepSkin(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Hidden Easter Egg: Tap the cover character 5 times to unlock meme skins!
  let heroTapCount = 0;
  let heroTapTimer = 0;
  els.titleHeroImg?.addEventListener('click', () => {
    if (!isSkinLocked('ascend')) return;
    heroTapCount += 1;
    clearTimeout(heroTapTimer);
    heroTapTimer = setTimeout(() => { heroTapCount = 0; }, 2200);
    if (heroTapCount === 3 || heroTapCount === 4) {
      audio.uiClick();
      showToast(`别戳了别戳了…要藏不住了 (${heroTapCount}/5)`, 1100);
    } else if (heroTapCount >= 5) {
      heroTapCount = 0;
      toySDK.unlockMemeSkinsByEgg();
      unlockAndEquipMemeSkin('ascend', '被你摸出来了！两套整活梁圣直接带走！');
    }
  });
  els.btnTitleGuide?.addEventListener('click', () => { audio.uiClick(); els.guideModal.classList.remove('hidden'); });
  els.btnCloseGuide?.addEventListener('click', () => { audio.uiClick(); els.guideModal.classList.add('hidden'); });
  els.btnGuideOk?.addEventListener('click', () => { audio.uiClick(); els.guideModal.classList.add('hidden'); });
  els.btnTitleCodex.addEventListener('click', () => { audio.uiClick(); openCodex('boss'); });
  els.btnCloseCodex.addEventListener('click', () => { audio.uiClick(); els.codexModal.classList.add('hidden'); });
  els.codexDetailMask?.addEventListener('click', (e) => {
    if (e.target === els.codexDetailMask) {
      audio.uiClick();
      codexState.selectedKey = null;
      renderCodexView();
    }
  });
  els.codexTabs?.querySelectorAll('.codex-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      codexState.tab = btn.dataset.tab || 'boss';
      codexState.selectedKey = null;
      renderCodexView();
    });
  });

  if (els.btnBattlePause) {
    els.btnBattlePause.addEventListener('click', () => {
      audio.uiClick();
      if (!els.pauseModal.classList.contains('hidden')) closePauseMenu();
      else openPauseMenu();
    });
  }
  els.btnPauseResume?.addEventListener('click', () => { audio.uiClick(); closePauseMenu(); });
  els.btnPauseCodex?.addEventListener('click', () => { audio.uiClick(); openCodex('skill'); });
  els.btnPauseGuide?.addEventListener('click', () => { audio.uiClick(); els.guideModal.classList.remove('hidden'); });
  els.btnPauseRetry?.addEventListener('click', () => {
    audio.uiClick();
    els.pauseModal.classList.add('hidden');
    startBattle();
  });
  els.btnPauseBackTitle?.addEventListener('click', () => { audio.uiClick(); returnToTitleFromBattle(); });
  els.btnTitleRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(false); });
  els.btnResultRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(false); });
  els.btnDefeatRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(false); });
  els.btnCloseRank.addEventListener('click', () => { audio.uiClick(); els.rankModal.classList.add('hidden'); });
  els.btnRefreshRank.addEventListener('click', () => { audio.uiClick(); openLeaderboard(true); });

  const onMute = () => { audio.toggleMute(); syncMuteIcons(); };
  els.btnTitleMute.addEventListener('click', onMute);
  els.btnBattleMute.addEventListener('click', onMute);

  els.btnClarity.addEventListener('click', () => {
    audio.uiClick();
    const on = engine.toggleClarityMode();
    els.btnClarity.classList.toggle('active', on);
    showToast(on ? '赏画模式：已淡化弹幕特效' : '恢复标准特效模式');
  });

  els.btnOpenWorkshop.addEventListener('click', () => { audio.uiClick(); openWorkshop(false); });
  els.wandEditBtn.addEventListener('click', (e) => { e.stopPropagation(); audio.uiClick(); openWorkshop(false); });
  if (els.wandDockPanel) {
    els.wandDockPanel.addEventListener('click', () => { audio.uiClick(); openWorkshop(false); });
    els.wandDockPanel.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); audio.uiClick(); openWorkshop(false); }
    });
  }
  els.btnUpgradeWorkshop.addEventListener('click', () => { audio.uiClick(); openWorkshop(true); });
  els.btnCloseWorkshop.addEventListener('click', () => { audio.uiClick(); closeWorkshop(); });

  window.addEventListener('keydown', (e) => {
    if (!engine?.running) return;
    if (e.code === 'KeyE') {
      if (!els.workshopModal.classList.contains('hidden')) closeWorkshop();
      else if (els.upgradeModal.classList.contains('hidden') && els.pauseModal.classList.contains('hidden')) openWorkshop(false);
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!els.guideModal.classList.contains('hidden')) els.guideModal.classList.add('hidden');
      else if (!els.codexModal.classList.contains('hidden')) els.codexModal.classList.add('hidden');
      else if (!els.workshopModal.classList.contains('hidden')) closeWorkshop();
      else if (!els.pauseModal.classList.contains('hidden')) closePauseMenu();
      else if (els.upgradeModal.classList.contains('hidden')) openPauseMenu();
    }
  });

  els.btnAutoSort.addEventListener('click', () => {
    audio.levelUp();
    app.wandSlots = autoOptimizeSlots(app.wandSlots);
    app.selectedRef = null;
    syncWandToEngine();
    renderWorkshop();
    showToast('已按最优触发顺序排阵');
  });

  els.btnFuseAll.addEventListener('click', () => {
    const pairs = findFusiblePairs();
    if (!pairs.length) return;
    const [a, b] = pairs[0];
    a.r.level += 1;
    setSlotRune(b, null);
    app.backpack = app.backpack.filter(Boolean);
    audio.levelUp();
    showToast(`合成升星：${RUNE_DEFS[a.r.id].name} ★Lv.${a.r.level}`);
    syncWandToEngine();
    renderWorkshop();
  });

  let lastUltTap = 0;
  const fireUlt = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    const now = performance.now();
    if (now - lastUltTap < 250) return;
    lastUltTap = now;
    engine.triggerUltimate();
  };
  els.btnUltimate.addEventListener('pointerdown', fireUlt);
  els.btnUltimate.addEventListener('click', fireUlt);

  // Import Build Code (supports pasting full share copy and auto-extracting DS-... code)
  els.btnImportCode.addEventListener('click', () => {
    audio.uiClick();
    els.importCodeInput.value = '';
    els.importPreview.textContent = '粘贴分享文案或短码，自动识别并解析词条';
    els.importModal.classList.remove('hidden');
  });
  els.btnCloseImport.addEventListener('click', () => { audio.uiClick(); els.importModal.classList.add('hidden'); });
  els.importCodeInput.addEventListener('input', () => {
    const rawVal = els.importCodeInput.value;
    const extracted = extractBuildCode(rawVal);
    const parsed = decodeBuildCode(rawVal);
    if (!parsed) {
      els.importPreview.textContent = '未识别到有效词条码（可直接粘贴整段战报文案或 DS-... 短码）';
    } else {
      const prefix = extracted ? `已提取短码 ${extracted} · ` : '';
      els.importPreview.textContent = `${prefix}起手前 3 枚：${describeWandChain(parsed.slice(0, 3))}`;
    }
  });
  els.btnImportAsStarter?.addEventListener('click', () => {
    const parsed = decodeBuildCode(els.importCodeInput.value);
    if (!parsed) { showToast('未识别到有效的 DS- 构建码'); return; }
    const first3 = parsed.slice(0, 3).map((r) => r.id);
    while (first3.length < 3) first3.push('batch_multi');
    if (!first3.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
      const anyCore = parsed.find((r) => RUNE_DEFS[r.id]?.kind === 'core');
      first3[2] = anyCore ? anyCore.id : 'whale_tide';
    }
    audio.uiClick();
    app.customStarterRunes = first3;
    app.starterId = 'custom';
    try { localStorage.setItem(CUSTOM_STARTER_KEY, JSON.stringify(first3)); } catch (_) {}
    renderTitleStarters();
    els.importModal.classList.add('hidden');
    showToast('已导入为自选初始流派！');
  });
  els.btnApplyImport.addEventListener('click', () => {
    const parsed = decodeBuildCode(els.importCodeInput.value);
    if (!parsed) { showToast('请输入有效的 DS- 短码或含短码的分享文案'); return; }
    audio.uiClick();
    els.importModal.classList.add('hidden');
    startBattle(parsed);
  });

  // Custom Starter Builder
  els.btnCloseCustomStarter?.addEventListener('click', () => {
    audio.uiClick();
    els.customStarterModal?.classList.add('hidden');
  });
  els.customFilterTabs?.querySelectorAll('.custom-filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audio.uiClick();
      app.customFilter = tab.dataset.kind || 'all';
      renderCustomStarterModal();
    });
  });
  els.btnRandomCustomStarter?.addEventListener('click', () => {
    audio.uiClick();
    const cores = Object.values(RUNE_DEFS).filter((r) => r.kind === 'core');
    const others = Object.values(RUNE_DEFS).filter((r) => r.kind === 'mod' || r.kind === 'trigger');
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)].id;
    app.customDraftRunes = [pick(others), pick(others), pick(cores)];
    renderCustomStarterModal();
  });
  els.btnCopyCustomCode?.addEventListener('click', async () => {
    audio.uiClick();
    const runes = app.customDraftRunes.map((id) => createRune(id, 1));
    const code = encodeBuildCode(runes);
    try {
      await navigator.clipboard.writeText(`《深度拼装》我的自选起手流派：${describeWandChain(runes)}\nBUILD CODE：${code}`);
      showToast(`已复制起手码：${code}`);
    } catch (_) {
      showToast(`起手码：${code}`);
    }
  });
  els.btnSaveCustomStarter?.addEventListener('click', () => {
    audio.uiClick();
    app.customStarterRunes = [...app.customDraftRunes];
    app.starterId = 'custom';
    try { localStorage.setItem(CUSTOM_STARTER_KEY, JSON.stringify(app.customStarterRunes)); } catch (_) {}
    renderTitleStarters();
    els.customStarterModal?.classList.add('hidden');
    showToast('已保存自选初始流派！');
  });

  // Defeat & Result actions
  els.btnDefeatQuickRetry.addEventListener('click', () => { audio.uiClick(); els.defeatModal.classList.add('hidden'); startBattle(); });
  els.btnDefeatReport.addEventListener('click', () => { audio.uiClick(); showResultPoster(app.lastRunResult || { victory: false }, app.lastRunEval); });
  els.btnDefeatBackTitle.addEventListener('click', () => {
    audio.uiClick();
    engine.stop();
    audio.setBgmMode('title');
    els.defeatModal.classList.add('hidden');
    els.battleScreen.classList.add('hidden');
    els.titleScreen.classList.remove('hidden');
  });

  els.btnRenamePoster.addEventListener('click', async () => {
    audio.uiClick();
    toySDK.setPlayerName(els.playerNameInput.value);
    await refreshBDPoster();
    showToast('已更新署名并重新盖章');
  });

  els.btnCopyBD.addEventListener('click', async () => {
    if (!app.lastRunEval) return;
    audio.uiClick();
    const ev = app.lastRunEval;
    const code = encodeBuildCode(app.wandSlots);
    const txt = [
      `《深度拼装：大肥鱼单挑大模型》实测战报`,
      `评级 ${ev.grade}（${ev.title}）| 积分 ${ev.score.toLocaleString()} | 抵达 W.${ev.wave} | 峰值 ${ev.peakDps} DPS | 擦弹 ${ev.grazeCount}`,
      `终局推理链：${describeWandChain(app.wandSlots)}`,
      `BUILD CODE：${code}`,
      `#深度拼装 #大肥鱼 #DeepSeek #BilibiliToy`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(txt);
      showToast('已复制战绩与 BUILD CODE');
    } catch (_) {
      showToast('长按上方战报图即可直接保存');
    }
  });

  els.btnDownloadBD.addEventListener('click', () => {
    if (!app.lastPosterUrl) return;
    audio.uiClick();
    const a = document.createElement('a');
    a.href = app.lastPosterUrl;
    a.download = `大肥鱼大模型战报_${app.lastRunEval?.grade || 'S'}.png`;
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
    audio.setBgmMode('title');
    els.resultScreen.classList.add('hidden');
    els.battleScreen.classList.add('hidden');
    els.titleScreen.classList.remove('hidden');
  });
}

boot();
