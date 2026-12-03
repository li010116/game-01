import { audio } from './audio.js';
import {
  getArtUrl,
  preloadBootArt,
  preloadSkinArt,
  startBackgroundArtPreload,
  installGlobalImageGuard,
  setSafeImgSrc,
  loadArtImage,
  renderIconHtml,
  SKIN_LIST,
  getSkinDef,
  normalizeSkinId
} from './art.js';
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
  getUpgradePoolState,
  rollUpgradeChoices
} from './spells.js';
import { DeepWhaleBattleEngine, BOSS_CODEX, MOB_CODEX } from './engine.js';
import { evaluateBattleRun, renderBDPosterDataURL } from './poster.js';
import { toySDK } from './toy-sdk.js';
import {
  GACHA_BANNERS,
  GACHA_CARDS,
  GACHA_CARD_LIST,
  RARITY_META,
  SKIN_TO_CARD_ID,
  PULL_COST,
  getBanner,
  getGachaCard,
  getPullCostBreakdown,
  buildCombatLoadout,
  pickDefaultFeaturedIndex,
  renderGachaPosterDataURL,
  GachaRitualVFX
} from './gacha.js';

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
  btnTitleGacha: document.getElementById('btnTitleGacha'),
  gachaNavBadge: document.getElementById('gachaNavBadge'),
  gachaLoadoutStrip: document.getElementById('gachaLoadoutStrip'),
  glsContent: document.getElementById('glsContent'),
  glsCta: document.getElementById('glsCta'),

  battleScreen: document.getElementById('battleScreen'),
  gameCanvas: document.getElementById('gameCanvas'),
  hudWave: document.getElementById('hudWave'),
  hudStageName: document.getElementById('hudStageName'),
  hudDiffTag: document.getElementById('hudDiffTag'),
  hudScore: document.getElementById('hudScore'),
  hudHpFill: document.getElementById('hudHpFill'),
  hudHpTrail: document.getElementById('hudHpTrail'),
  hudHpText: document.getElementById('hudHpText'),
  hudShieldPill: document.getElementById('hudShieldPill'),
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
  upgradeOverflowBar: document.getElementById('upgradeOverflowBar'),
  btnUpgradeConvert: document.getElementById('btnUpgradeConvert'),
  btnToggleAutoConvert: document.getElementById('btnToggleAutoConvert'),
  btnUpgradeReroll: document.getElementById('btnUpgradeReroll'),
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
  bdPosterImg: document.getElementById('bdPosterImg'),
  resultPrimaryRow: document.getElementById('resultPrimaryRow'),
  resultRenameRow: document.getElementById('resultRenameRow'),
  btnToggleRename: document.getElementById('btnToggleRename'),
  playerNameInput: document.getElementById('playerNameInput'),
  btnRenamePoster: document.getElementById('btnRenamePoster'),
  btnEnterEndless: document.getElementById('btnEnterEndless'),
  btnResultQuickRetry: document.getElementById('btnResultQuickRetry'),
  btnCopyBD: document.getElementById('btnCopyBD'),
  btnDownloadBD: document.getElementById('btnDownloadBD'),
  btnResultRank: document.getElementById('btnResultRank'),
  btnBackTitle: document.getElementById('btnBackTitle'),
  resultGachaStrip: document.getElementById('resultGachaStrip'),
  rgsGainText: document.getElementById('rgsGainText'),
  rgsSubText: document.getElementById('rgsSubText'),
  btnResultGoGacha: document.getElementById('btnResultGoGacha'),

  codexModal: document.getElementById('codexModal'),
  codexTitle: document.getElementById('codexTitle'),
  codexTabs: document.getElementById('codexTabs'),
  codexDetailMask: document.getElementById('codexDetailMask'),
  codexDetail: document.getElementById('codexDetail'),
  codexGrid: document.getElementById('codexGrid'),
  btnCloseCodex: document.getElementById('btnCloseCodex'),

  pauseModal: document.getElementById('pauseModal'),
  pauseStats: document.getElementById('pauseStats'),
  pauseWandChain: document.getElementById('pauseWandChain'),
  btnPauseResume: document.getElementById('btnPauseResume'),
  btnPauseCodex: document.getElementById('btnPauseCodex'),
  btnPauseGuide: document.getElementById('btnPauseGuide'),
  btnPauseRetry: document.getElementById('btnPauseRetry'),
  btnPauseAutoConvert: document.getElementById('btnPauseAutoConvert'),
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
  btnRevealGoGacha: document.getElementById('btnRevealGoGacha'),
  eggGiftBanner: document.getElementById('eggGiftBanner'),

  gachaModal: document.getElementById('gachaModal'),
  btnCloseGacha: document.getElementById('btnCloseGacha'),
  gwTokens: document.getElementById('gwTokens'),
  gwTickets: document.getElementById('gwTickets'),
  gwShards: document.getElementById('gwShards'),
  btnGachaOpenGifts: document.getElementById('btnGachaOpenGifts'),
  gachaMainTabs: document.getElementById('gachaMainTabs'),
  gachaPanelPull: document.getElementById('gachaPanelPull'),
  gachaPanelVault: document.getElementById('gachaPanelVault'),
  gachaPanelShop: document.getElementById('gachaPanelShop'),
  gachaBannerTabs: document.getElementById('gachaBannerTabs'),
  gachaStageCard: document.getElementById('gachaStageCard'),
  gscHeroImg: document.getElementById('gscHeroImg'),
  gscSubRow: document.getElementById('gscSubRow'),
  gscEyebrow: document.getElementById('gscEyebrow'),
  gscName: document.getElementById('gscName'),
  gscTag: document.getElementById('gscTag'),
  gscUpChips: document.getElementById('gscUpChips'),
  gpSsrText: document.getElementById('gpSsrText'),
  gpUrText: document.getElementById('gpUrText'),
  gpUrFill: document.getElementById('gpUrFill'),
  btnGachaRates: document.getElementById('btnGachaRates'),
  gachaRatesDrawer: document.getElementById('gachaRatesDrawer'),
  btnPullOne: document.getElementById('btnPullOne'),
  btnPullTen: document.getElementById('btnPullTen'),
  pullOneCost: document.getElementById('pullOneCost'),
  pullTenCost: document.getElementById('pullTenCost'),
  vaultLoadoutDock: document.getElementById('vaultLoadoutDock'),
  vaultFilterRow: document.getElementById('vaultFilterRow'),
  vaultGrid: document.getElementById('vaultGrid'),
  vaultInspect: document.getElementById('vaultInspect'),
  shopFilterRow: document.getElementById('shopFilterRow'),
  shopList: document.getElementById('shopList'),

  gachaRitualOverlay: document.getElementById('gachaRitualOverlay'),
  ritualCanvas: document.getElementById('ritualCanvas'),
  ritualChargeView: document.getElementById('ritualChargeView'),
  btnRitualSkip: document.getElementById('btnRitualSkip'),
  ritualFakeoutBanner: document.getElementById('ritualFakeoutBanner'),
  rfbCode: document.getElementById('rfbCode'),
  rfbMsg: document.getElementById('rfbMsg'),
  ritualCaptionText: document.getElementById('ritualCaptionText'),
  ritualHeroView: document.getElementById('ritualHeroView'),
  rhCounter: document.getElementById('rhCounter'),
  btnHeroSkipAll: document.getElementById('btnHeroSkipAll'),
  rhArtImg: document.getElementById('rhArtImg'),
  rhPlate: document.getElementById('rhPlate'),
  rhRarSeal: document.getElementById('rhRarSeal'),
  rhFaction: document.getElementById('rhFaction'),
  rhStatusTag: document.getElementById('rhStatusTag'),
  rhName: document.getElementById('rhName'),
  rhSkill: document.getElementById('rhSkill'),
  rhQuote: document.getElementById('rhQuote'),
  ritualRevealView: document.getElementById('ritualRevealView'),
  rrBannerName: document.getElementById('rrBannerName'),
  rrTitle: document.getElementById('rrTitle'),
  rrCountPill: document.getElementById('rrCountPill'),
  rrSpotlight: document.getElementById('rrSpotlight'),
  rrGrid: document.getElementById('rrGrid'),
  btnRitualBack: document.getElementById('btnRitualBack'),
  btnRitualPoster: document.getElementById('btnRitualPoster'),
  btnRitualAgain: document.getElementById('btnRitualAgain'),
  rrAgainText: document.getElementById('rrAgainText'),

  gachaPosterModal: document.getElementById('gachaPosterModal'),
  gachaPosterTitle: document.getElementById('gachaPosterTitle'),
  gachaPosterPicker: document.getElementById('gachaPosterPicker'),
  btnCloseGachaPoster: document.getElementById('btnCloseGachaPoster'),
  gachaPosterImg: document.getElementById('gachaPosterImg'),
  btnCopyGachaText: document.getElementById('btnCopyGachaText'),
  btnDownloadGachaPoster: document.getElementById('btnDownloadGachaPoster'),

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
  dragPointerId: null,
  autoConvertUpgrades: false,
  returnToUpgradeAfterWorkshop: false,
  lastRunEval: null,
  lastRunResult: null,
  lastRunRankInfo: null,
  lastRunGachaReward: null,
  lastPosterUrl: '',
  upgradeRerollsLeft: 0,
  gachaTab: 'pull',
  gachaBannerId: 'closed_temple',
  vaultFilter: 'all',
  vaultSelectedId: null,
  shopFilter: 'all',
  lastGachaOutcome: null,
  lastGachaPosterUrl: '',
  selectedRevealIdx: 0,
  posterRenderSeq: 0,
  bdPosterSeq: 0,
  lastPullAt: 0,
  heroQueue: [],
  heroIdx: 0,
  heroShownAt: 0,
  ritualTimers: [],
  toastTimer: 0,
  waveBannerTimer: 0,
  cutinTimer: 0,
  cutinExitTimer: 0
};

let engine = null;
let ritualVfx = null;

function showToast(msg, ms = 2200) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(app.toastTimer);
  app.toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms);
}

function withTimeout(promise, ms, fallback = null) {
  let timer = 0;
  return Promise.race([
    Promise.resolve(promise).catch(() => fallback),
    new Promise((resolve) => { timer = setTimeout(() => resolve(fallback), ms); })
  ]).finally(() => clearTimeout(timer));
}

const SVG_SOUND_ON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>';
const SVG_SOUND_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';

function syncMuteIcons() {
  els.btnTitleMute.textContent = audio.muted ? '静音' : '音效';
  els.btnBattleMute.innerHTML = audio.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
  els.btnBattleMute.classList.toggle('active', !audio.muted);
}

function isSkinLocked(skinId) {
  return !toySDK.isSkinUnlocked(skinId);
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
  const gacha = toySDK.getGacha();
  const cardId = SKIN_TO_CARD_ID[id];
  const cardDef = cardId ? getGachaCard(cardId) : null;
  const rar = cardDef ? RARITY_META[cardDef.rarity] : null;
  const followClaimed = Boolean(gacha.claimedGifts?.follow);
  const claimedCodeCount = Array.isArray(gacha.claimedCodes) ? gacha.claimedCodes.length : 0;
  const hasFirstCode = Boolean(gacha.claimedGifts?.code || claimedCodeCount > 0);

  if (els.revealPosterImg) {
    setSafeImgSrc(els.revealPosterImg, sk.standing);
  }
  els.revealStage?.classList.toggle('locked', locked);
  els.revealMysteryMark?.classList.toggle('hidden', !locked);
  els.revealUnlockPanel?.classList.remove('hidden');
  els.btnEquipRevealed?.classList.toggle('hidden', locked);

  if (els.revealEyebrow) {
    els.revealEyebrow.textContent = locked
      ? `MODEL ALCHEMY // ${rar ? rar.label : 'SSR'} 限定皮肤 & 免费福利`
      : `UNLOCKED // 已收录 (${toySDK.getUnlockedMemeSkinCount()}/6 限定皮肤)`;
  }
  if (els.revealTitle) {
    els.revealTitle.textContent = locked ? '黑影里这位，就在炼丹池里…' : `${sk.short} · 已加入图鉴`;
  }
  if (els.revealTabs) {
    els.revealTabs.querySelectorAll('.reveal-tab').forEach((tab) => {
      const tid = tab.dataset.skin;
      const tInfo = MEME_SKIN_INFO[tid];
      if (!tInfo) return;
      const tLocked = isSkinLocked(tid);
      tab.textContent = tLocked ? tInfo.lockedTab : `${tInfo.unlockedTab} ✓`;
      tab.classList.toggle('active', tid === id);
    });
  }
  if (els.revealBadgeRow) {
    const perks = locked
      ? [rar ? `${rar.label} 开源整活池 UP` : '炼丹池抽取', rar ? `粉尘黑市 ${rar.exchangeCost}粉直换` : '粉尘可换', '解锁皮肤+助战']
      : info.perks;
    els.revealBadgeRow.innerHTML = perks.map((p) => `<span class="reveal-pill">${p}</span>`).join('');
  }
  if (els.revealDesc) {
    els.revealDesc.textContent = locked
      ? `${info.lockedDesc.split('…')[0]}…可在「开源整活 UP 池」抽取或粉尘黑市直接兑换！下方关注 UP 主直接送 50 抽（稳出 UR）。`
      : info.unlockedDesc;
  }
  if (els.btnDoFollowUp) {
    const span = els.btnDoFollowUp.querySelector('span');
    if (span) span.textContent = followClaimed ? '已领取关注 50 抽礼包 ✓' : '关注 UP 主 · 领 50 抽大礼包';
    els.btnDoFollowUp.disabled = followClaimed;
  }
  if (els.btnRedeemEggCode) {
    els.btnRedeemEggCode.textContent = hasFirstCode ? '兑换' : '领10连';
    els.btnRedeemEggCode.disabled = false;
  }
  if (els.eggCodeInput) {
    els.eggCodeInput.disabled = false;
    els.eggCodeInput.placeholder = hasFirstCode
      ? `已兑 ${claimedCodeCount} 个暗号 · 输入不同暗号再领 5 连`
      : '输入暗号 · 首码领 10 连，不同暗号各领 5 连';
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
  preloadSkinArt(next);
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
    const badgeText = !locked ? '' : '炼丹';
    const label = locked ? (MEME_SKIN_INFO[sk.id]?.lockedTab || '黑影嘉宾') : sk.short;
    return `
      <button class="skin-tab ${sk.id === app.skin ? 'active' : ''} ${locked ? 'locked' : ''}" data-skin="${sk.id}" type="button" style="--skin-accent:${sk.accent}">
        <img class="skin-tab-ava img-lazy" src="${getArtUrl(sk.chibi)}" data-art-slot="${sk.chibi}" alt="" decoding="async" />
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
  if (els.cutinImg) setSafeImgSrc(els.cutinImg, sk.cutin);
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
        setSafeImgSrc(els.titleHeroImg, sk.standing);
        els.titleHeroImg.classList.remove('switching');
      }, 130);
    } else {
      setSafeImgSrc(els.titleHeroImg, sk.standing);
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
      toySDK.setStarterId(nextId);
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
  const combatLoadout = buildCombatLoadout(toySDK.getGacha());
  app.maxSlots = Math.min(10, 6 + (combatLoadout.bonusStartSlot || 0));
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
  app.autoConvertUpgrades = false;
  app.returnToUpgradeAfterWorkshop = false;
  app.lastRunGachaReward = null;

  if (combatLoadout.assist) {
    loadArtImage(combatLoadout.assist.card.thumb || combatLoadout.assist.card.art);
  }

  els.titleScreen.classList.add('hidden');
  els.resultScreen.classList.add('hidden');
  els.defeatModal.classList.add('hidden');
  els.gachaModal?.classList.add('hidden');
  els.gachaRitualOverlay?.classList.add('hidden');
  ritualVfx?.stop();
  els.cutinOverlay.classList.add('hidden');
  els.cutinOverlay.classList.remove('leaving');
  clearTimeout(app.cutinTimer);
  clearTimeout(app.cutinExitTimer);
  els.battleScreen.classList.remove('hidden');

  renderBottomWandStrip();
  fitViewport();
  const battleSkin = isSkinLocked(app.skin) ? (app.equippedSkin || 'academy') : app.skin;
  engine.startNewRun(app.wandSlots, app.difficulty, battleSkin, combatLoadout);
  requestAnimationFrame(() => engine.resize());
}

/* =========================================================================
   LEVEL-UP 3-PICK UPGRADE MODAL (WITH LIVE IMPACT PREVIEW & CURSOR TAB REROLL)
   ========================================================================= */
function renderUpgradeChoices() {
  const shieldGenLv = engine?.shieldGenLv || 0;
  const choices = rollUpgradeChoices({
    wave: engine.wave,
    maxSlots: app.maxSlots,
    currentSlots: app.wandSlots,
    backpack: app.backpack,
    shieldGenLv
  });

  els.upgradeCards.innerHTML = choices.map((c, idx) => {
    const impact = previewUpgradeImpact(c, app.wandSlots, app.backpack, { shieldGenLv });
    const isHot = impact.includes('共鸣') || impact.includes('合成');
    if (c.type === 'relic') {
      const rel = c.relic;
      const iconKey = rel.icon || `icon-relic-${rel.id}`;
      return `
        <button class="up-card kind-relic" data-idx="${idx}" type="button">
          <div class="up-icon">${renderIconHtml(iconKey, 'RL', 'art-icon')}</div>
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

  let pickedOnce = false;
  els.upgradeCards.querySelectorAll('.up-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pickedOnce) return;
      pickedOnce = true;
      audio.uiClick();
      const picked = choices[Number(btn.dataset.idx)];
      const openedWorkshop = applyUpgradePick(picked);
      els.upgradeModal.classList.add('hidden');
      const workshopVisible = openedWorkshop && !els.workshopModal.classList.contains('hidden');
      if (!workshopVisible) engine.setPaused(false);
    });
  });

  if (els.btnUpgradeReroll) {
    const rem = app.upgradeRerollsLeft || 0;
    els.btnUpgradeReroll.classList.toggle('hidden', rem <= 0);
    if (rem > 0) {
      els.btnUpgradeReroll.textContent = `Tab 免费重随 (${rem})`;
    }
  }

  const poolState = getUpgradePoolState({
    wave: engine?.wave || 1,
    maxSlots: app.maxSlots,
    currentSlots: app.wandSlots,
    backpack: app.backpack,
    shieldGenLv
  });
  if (els.upgradeOverflowBar) {
    const showOverflow = poolState.wandAllMaxed;
    els.upgradeOverflowBar.classList.toggle('hidden', !showOverflow);
    if (showOverflow) {
      const stacks = engine?.overflowDmgStacks || 0;
      if (els.btnUpgradeConvert) {
        els.btnUpgradeConvert.textContent = stacks < 10
          ? `跳过技能 · 转为算力补给 (+3%伤 ${stacks}/10 · +25%奥义 · +50算力)`
          : '跳过技能 · 转为算力补给 (+10HP · +25%奥义 · +50算力)';
      }
      syncAutoConvertButtons();
    }
  }
}

function syncAutoConvertButtons() {
  const on = Boolean(app.autoConvertUpgrades);
  if (els.btnToggleAutoConvert) {
    els.btnToggleAutoConvert.classList.toggle('active', on);
    els.btnToggleAutoConvert.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.btnToggleAutoConvert.textContent = on
      ? '☑ 以后宝箱/升级自动转化（不再弹窗）'
      : '☐ 以后宝箱/升级自动转化（不再弹窗）';
  }
  if (els.btnPauseAutoConvert) {
    const poolState = getUpgradePoolState({
      wave: engine?.wave || 1,
      maxSlots: app.maxSlots,
      currentSlots: app.wandSlots,
      backpack: app.backpack,
      shieldGenLv: engine?.shieldGenLv || 0
    });
    const showInPause = on || poolState.wandAllMaxed;
    els.btnPauseAutoConvert.classList.toggle('hidden', !showInPause);
    els.btnPauseAutoConvert.classList.toggle('active', on);
    els.btnPauseAutoConvert.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.btnPauseAutoConvert.textContent = on
      ? '☑ 满星自动转化补给：已开启（点此关闭恢复选卡）'
      : '☐ 满星自动转化补给：已关闭（点此开启免弹窗）';
  }
}

function openUpgradeModal(reason, evolution = null, nextForm = null, curLevel = 1) {
  els.upgradeTitle.textContent = reason || '选择新词条或圣遗物';
  app.upgradeRerollsLeft = buildCombatLoadout(toySDK.getGacha()).rerolls || 0;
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

  renderUpgradeChoices();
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
    const wandCascade = upgraded.level < 3
      ? app.wandSlots.find((s) => s && s.id === upgraded.id && s.level === upgraded.level)
      : null;
    if (wandCascade) {
      app.backpack.splice(bagMatchIdx, 1);
      wandCascade.level += 1;
      cascadeAutoFuseOnWand(wandCascade);
      audio.levelUp();
      showToast(`连环升星：${def.name} ★Lv.${wandCascade.level}`);
      syncWandToEngine();
      return false;
    }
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
  showToast(`槽位已满，${def.name} 已静默存入背包（点右上工坊随时换装）`, 2400);
  return false;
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
  if (!fromUpgrade && (!engine || !engine.running || engine.defeatSeq || engine.victorySeq)) return false;
  app.returnToUpgradeAfterWorkshop = fromUpgrade;
  app.selectedRef = null;
  engine.setPaused(true);
  if (fromUpgrade) els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.remove('hidden');
  renderWorkshop();
  return true;
}

function closeWorkshop() {
  app.dragSrcRef = null;
  app.dragPointerId = null;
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

  // Wire both Pointer Drag-Swap AND Click-Swap cleanly (with pointer capture & cancel cleanup)!
  els.workshopModal.querySelectorAll('.ws-slot').forEach((btn) => {
    let startX = 0;
    let startY = 0;
    let dragged = false;
    const ref = { area: btn.dataset.area, idx: Number(btn.dataset.idx) };

    const clearDrag = () => {
      els.workshopModal.querySelectorAll('.ws-slot.drag-over').forEach((el) => el.classList.remove('drag-over'));
      app.dragSrcRef = null;
      app.dragPointerId = null;
      dragged = false;
    };

    btn.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
      dragged = false;
      if (getSlotRune(ref)) {
        app.dragSrcRef = ref;
        app.dragPointerId = e.pointerId;
        try { btn.setPointerCapture?.(e.pointerId); } catch (_) {}
      } else {
        app.dragSrcRef = null;
        app.dragPointerId = null;
      }
    });

    btn.addEventListener('pointermove', (e) => {
      if (!app.dragSrcRef || app.dragPointerId !== e.pointerId) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) {
        dragged = true;
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot');
        els.workshopModal.querySelectorAll('.ws-slot.drag-over').forEach((el) => el.classList.remove('drag-over'));
        if (under && under !== btn) under.classList.add('drag-over');
      }
    });

    btn.addEventListener('pointerup', (e) => {
      const wasDrag = dragged && app.dragSrcRef && app.dragPointerId === e.pointerId;
      const srcRef = app.dragSrcRef;
      clearDrag();
      if (wasDrag && srcRef) {
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-slot');
        if (under) {
          const dst = { area: under.dataset.area, idx: Number(under.dataset.idx) };
          if (dst.area !== srcRef.area || dst.idx !== srcRef.idx) {
            swapSlotRefs(srcRef, dst);
            audio.uiClick();
          }
        }
        return;
      }
      audio.uiClick();
      handleWorkshopSlotClick(ref.area, ref.idx);
    });

    btn.addEventListener('pointercancel', clearDrag);
    btn.addEventListener('lostpointercapture', () => {
      if (app.dragSrcRef && app.dragSrcRef.area === ref.area && app.dragSrcRef.idx === ref.idx) {
        clearDrag();
      }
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
  app.lastRunRankInfo = null;

  // Grant post-run Gacha Tokens, Boss First-Clear bonuses & in-run Cache Tickets!
  const reward = toySDK.grantRunGachaReward(res);
  app.lastRunGachaReward = reward;
  renderTitleGachaStatus();

  const bestCandidate = Math.max(ev.score, toySDK.saveData.bestScore || 0);
  const needsRankRefresh = ev.score > (toySDK.saveData.bestScore || 0)
    || bestCandidate > (toySDK.saveData.submittedBestScore || 0);
  await withTimeout(toySDK.recordRun({
    score: ev.score,
    wave: ev.wave,
    build: describeWandChain(app.wandSlots),
    defeatedBossSprites: res.incrementalOnly ? (res.newDefeatedBossSprites || []) : (res.defeatedBossSprites || []),
    nemesisBossSprite: !ev.victory && res.boss ? res.boss.sprite : null,
    synergyIds: res.synergyIds || [],
    incrementalOnly: Boolean(res.incrementalOnly)
  }), 2200, null);

  // Fetch real Bilibili Toy personal rank after score submission (silent graceful fallback if mock/guest/307044)
  app.lastRunRankInfo = await withTimeout(toySDK.fetchMyRank({ force: needsRankRefresh }), 1800, null);

  // Unified single-screen settlement: go straight to the SSR Battle Report Card for both Victory & Defeat!
  await showResultPoster(res, ev);
}

function renderResultGachaStrip() {
  if (!els.resultGachaStrip) return;
  if (!app.lastRunGachaReward) {
    els.resultGachaStrip.classList.add('hidden');
    return;
  }
  const rw = app.lastRunGachaReward;
  const g = toySDK.getGacha();
  const totalPullsAvail = (g.tickets || 0) + Math.floor((g.tokens || 0) / PULL_COST);
  els.resultGachaStrip.classList.remove('hidden');
  const extras = [];
  if (rw.firstClearTokens > 0) extras.push(`首杀赏 +${rw.firstClearTokens}`);
  if (rw.bonusTokens > 0) extras.push(`外挂加成 +${rw.bonusTokens}`);
  if (rw.ticketsFound > 0) extras.push(`宝箱抽卡券 ×${rw.ticketsFound}`);
  els.rgsGainText.textContent = rw.totalTokens > 0 || rw.ticketsFound > 0
    ? `+${rw.totalTokens.toLocaleString()} 算力${rw.ticketsFound > 0 ? ` · +${rw.ticketsFound}券` : ''}`
    : '无尽模式结算完成';
  els.rgsSubText.textContent = `${extras.length ? `${extras.join(' · ')} | ` : ''}当前余额可抽 ${totalPullsAvail} 次`;
  if (els.btnResultGoGacha) {
    els.btnResultGoGacha.textContent = totalPullsAvail >= 10 ? '立刻十连 →' : '去炼丹池 →';
  }
}

async function showResultPoster(res, ev = evaluateBattleRun(res)) {
  app.lastRunEval = ev;
  app.returnToUpgradeAfterWorkshop = false;
  els.defeatModal.classList.add('hidden');
  els.battleScreen.classList.add('hidden');
  els.upgradeModal.classList.add('hidden');
  els.workshopModal.classList.add('hidden');
  els.pauseModal.classList.add('hidden');
  els.resultScreen.classList.remove('hidden');

  renderResultGachaStrip();

  const canEndless = Boolean(res?.canEndless);
  els.btnEnterEndless.classList.toggle('hidden', !canEndless);
  els.resultPrimaryRow?.classList.toggle('has-endless', canEndless);
  if (els.btnResultQuickRetry) {
    els.btnResultQuickRetry.textContent = canEndless ? '再来一局' : '再来一局 →';
  }
  els.resultRenameRow?.classList.add('hidden');
  els.btnToggleRename?.classList.remove('active');
  if (!toySDK.getUserProfile().isReal) {
    await withTimeout(toySDK.fetchUserProfile(), 1800, null);
  }
  els.playerNameInput.value = toySDK.getPlayerName();

  await refreshBDPoster();
}

async function refreshBDPoster() {
  if (!app.lastRunEval) return;
  const seq = (app.bdPosterSeq || 0) + 1;
  app.bdPosterSeq = seq;
  try {
    const profile = toySDK.getUserProfile();
    const url = await withTimeout(
      renderBDPosterDataURL(app.lastRunEval, app.wandSlots, profile, app.maxSlots, app.lastRunRankInfo),
      8000,
      ''
    );
    if (seq !== app.bdPosterSeq) return;
    if (url) {
      app.lastPosterUrl = url;
      els.bdPosterImg.src = url;
    }
  } catch (err) {
    console.error('[DeepWhale Poster Error]', err);
    showToast('战报渲染超时，可点「刷新战报」重试');
  }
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
    sub: rel.minWave ? `W.${String(rel.minWave).padStart(2, '0')}起解锁 · 升级三选一被动圣遗物` : '升级三选一被动圣遗物',
    img: getArtUrl(rel.icon || `icon-relic-${rel.id}`),
    statLine: rel.minWave ? `W.${rel.minWave}+ 解锁` : '全局强化',
    cleared: true,
    locked: false,
    stats: [rel.minWave ? `获取途径：W.${rel.minWave} 起算力升级 / 词条宝箱` : '获取途径：算力升级 / 词条宝箱', '不占用推理链槽位'],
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
  syncAutoConvertButtons();
  els.pauseModal.classList.remove('hidden');
}

function closePauseMenu() {
  els.pauseModal.classList.add('hidden');
  engine.setPaused(false);
}

function returnToTitleFromBattle() {
  engine.stop();
  app.returnToUpgradeAfterWorkshop = false;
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
  renderTitleGachaStatus();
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

  els.rankList.innerHTML = (res.items || []).map((it) => {
    const wavePart = (it.wave && it.wave !== '-') ? ` · W.${escapeHtml(it.wave)}` : '';
    const buildText = it.build || (res.isMock ? '开源推理链' : 'B站全服实时高分');
    return `
      <div class="rank-item ${it.isMe ? 'me' : ''}">
        <span class="rank-num">${it.rank}</span>
        <div class="rank-info">
          <div class="rank-name">${escapeHtml(it.name)}${it.isMe ? ' (我)' : ''}${wavePart}</div>
          <div class="rank-build">${escapeHtml(buildText)}</div>
        </div>
        <span class="rank-score tabular">${Number(it.score).toLocaleString()}</span>
      </div>
    `;
  }).join('');

  const myRank = res.myRank || toySDK.myRankCache;
  const rankPrefix = (myRank && myRank.isReal && myRank.ranked && myRank.rank > 0)
    ? `全服第 ${myRank.rank} 名${myRank.percent != null ? `（超越 ${myRank.percent}%）` : ''} · `
    : '';
  els.rankMyFoot.textContent = toySDK.saveData.bestScore > 0
    ? `${rankPrefix}个人最高记录：${toySDK.saveData.bestScore.toLocaleString()}（最高 W.${toySDK.saveData.bestWave}）`
    : (rankPrefix ? `${rankPrefix.replace(/ · $/, '')}` : '完成一局即可记录个人最高分');
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* =========================================================================
   CYBER ALCHEMY MODEL GACHA HUB, RITUAL & LOADOUT CONTROLLER
   ========================================================================= */
function renderTitleGachaStatus() {
  const g = toySDK.getGacha();
  const pullsAvail = (g.tickets || 0) + Math.floor((g.tokens || 0) / PULL_COST);
  if (els.gachaNavBadge) {
    els.gachaNavBadge.textContent = pullsAvail > 99 ? '99+' : String(pullsAvail);
    els.gachaNavBadge.classList.toggle('hidden', pullsAvail <= 0);
  }
  els.btnTitleGacha?.classList.toggle('hot', pullsAvail >= 10);

  if (!els.glsContent) return;
  const loadout = buildCombatLoadout(g);
  const ownedCount = Object.keys(g.owned || {}).length;

  if (loadout.assist || loadout.chips.length > 0) {
    const assistHtml = loadout.assist
      ? `<span class="gls-assist">
           <img class="gls-ava" src="${getArtUrl(loadout.assist.card.thumb || loadout.assist.card.art)}" alt="" />
           <span class="gls-a-txt"><b>${escapeHtml(loadout.assist.card.short)}</b><i class="gls-star r-${loadout.assist.card.rarity}">★${loadout.assist.star}</i></span>
         </span>`
      : '<span class="gls-no-assist">未装助战</span>';
    const chipsHtml = loadout.chips.map((c) => `
      <span class="gls-chip" title="${escapeHtml(c.card.name)}">
        <img src="${getArtUrl(c.card.thumb)}" alt="" />
      </span>
    `).join('');
    els.glsContent.innerHTML = `<span class="gls-badge">算力外挂</span>${assistHtml}<span class="gls-chips">${chipsHtml}</span>`;
    if (els.glsCta) els.glsCta.textContent = pullsAvail >= 10 ? `可十连 (${pullsAvail}抽) →` : `装配 (${ownedCount}/36) →`;
  } else {
    els.glsContent.innerHTML = `<span class="gls-badge">算力外挂</span><span class="gls-empty">${pullsAvail >= 10 ? `免费 ${pullsAvail} 连就绪 · 抽大模型助战 & 限定皮肤！` : '抽大模型助战、限定皮肤与调参芯片'}</span>`;
    if (els.glsCta) els.glsCta.textContent = pullsAvail >= 1 ? `去抽卡 (${pullsAvail}) →` : '炼丹池 →';
  }
}

function formatPullCostText(cost) {
  if (cost.useTickets > 0 && cost.useTokens > 0) return `${cost.useTickets} 券 + ${cost.useTokens} 算力`;
  if (cost.useTickets > 0) return `${cost.useTickets} 抽卡券`;
  return `${cost.useTokens} 算力`;
}

function openGachaModal(defaultTab = 'pull', defaultBannerId = null) {
  app.gachaTab = defaultTab || 'pull';
  if (defaultBannerId) app.gachaBannerId = defaultBannerId;
  renderGachaModal();
  els.gachaModal?.classList.remove('hidden');
}

function closeGachaModal() {
  els.gachaModal?.classList.add('hidden');
  if (toySDK.dirty) toySDK.flushSave(false);
  renderSkinBar();
  applySkinVisuals(false);
  renderTitleGachaStatus();
  if (els.resultScreen && !els.resultScreen.classList.contains('hidden')) {
    renderResultGachaStrip();
  }
}

function renderGachaModal() {
  const g = toySDK.getGacha();
  if (els.gwTokens) els.gwTokens.textContent = (g.tokens || 0).toLocaleString();
  if (els.gwTickets) els.gwTickets.textContent = String(g.tickets || 0);
  if (els.gwShards) els.gwShards.textContent = String(g.shards || 0);

  els.gachaMainTabs?.querySelectorAll('.gacha-mtab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.gtab === app.gachaTab);
  });
  els.gachaPanelPull?.classList.toggle('hidden', app.gachaTab !== 'pull');
  els.gachaPanelVault?.classList.toggle('hidden', app.gachaTab !== 'vault');
  els.gachaPanelShop?.classList.toggle('hidden', app.gachaTab !== 'shop');

  if (app.gachaTab === 'pull') renderGachaPullTab();
  else if (app.gachaTab === 'vault') renderGachaVaultTab();
  else renderGachaShopTab();
}

function renderGachaPullTab() {
  const g = toySDK.getGacha();
  const banner = getBanner(app.gachaBannerId);

  if (els.gachaBannerTabs) {
    els.gachaBannerTabs.innerHTML = GACHA_BANNERS.map((b) => `
      <button class="gb-tab ${b.id === banner.id ? 'active' : ''}" data-banner="${b.id}" type="button" style="--b-acc:${b.accent}">
        <span>${escapeHtml(b.short)}</span>
      </button>
    `).join('');
    els.gachaBannerTabs.querySelectorAll('.gb-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.uiClick();
        app.gachaBannerId = btn.dataset.banner;
        renderGachaPullTab();
      });
    });
  }

  if (els.gachaStageCard) {
    els.gachaStageCard.style.setProperty('--b-acc', banner.accent);
    els.gachaStageCard.style.setProperty('--b-acc2', banner.accent2);
  }
  if (els.gscHeroImg) setSafeImgSrc(els.gscHeroImg, banner.heroArt);
  if (els.gscSubRow) {
    els.gscSubRow.innerHTML = (banner.subArts || []).map((slot) => `
      <span class="gsc-sub-ava"><img src="${getArtUrl(slot)}" alt="" /></span>
    `).join('');
  }
  if (els.gscEyebrow) els.gscEyebrow.textContent = banner.eyebrow;
  if (els.gscName) els.gscName.textContent = banner.name;
  if (els.gscTag) els.gscTag.textContent = banner.tagline;
  if (els.gscUpChips) {
    els.gscUpChips.innerHTML = banner.upIds.slice(0, 6).map((id) => {
      const c = getGachaCard(id);
      if (!c) return '';
      const owned = Boolean(g.owned?.[id]);
      return `<span class="gsc-up-pill r-${c.rarity} ${owned ? 'owned' : ''}">${c.rarity} · ${escapeHtml(c.short)}${owned ? ' ✓' : ''}</span>`;
    }).join('');
  }

  if (els.gpSsrText) els.gpSsrText.textContent = `${g.pitySsr || 0}/20`;
  if (els.gpUrText) els.gpUrText.textContent = `${g.pityUr || 0}/50`;
  if (els.gpUrFill) els.gpUrFill.style.width = `${Math.min(100, ((g.pityUr || 0) / 50) * 100)}%`;

  const c1 = getPullCostBreakdown(g, 1);
  const c10 = getPullCostBreakdown(g, 10);
  if (els.pullOneCost) els.pullOneCost.textContent = formatPullCostText(c1);
  if (els.pullTenCost) els.pullTenCost.textContent = formatPullCostText(c10);
  els.btnPullOne?.classList.toggle('insufficient', !c1.canAfford);
  els.btnPullTen?.classList.toggle('insufficient', !c10.canAfford);
}

function renderGachaVaultTab() {
  const g = toySDK.getGacha();
  const eqAssist = g.equipped?.assist ? getGachaCard(g.equipped.assist) : null;
  const eqChips = (g.equipped?.chips || []).map((id) => getGachaCard(id)).filter(Boolean);

  if (els.vaultLoadoutDock) {
    const assistSlotHtml = eqAssist
      ? `<button class="vld-slot filled r-${eqAssist.rarity}" data-unequip="assist" type="button">
           <img src="${getArtUrl(eqAssist.thumb || eqAssist.art)}" alt="" />
           <div class="vld-meta">
             <span class="vld-kicker">主助战 · ★${g.owned[eqAssist.id]}</span>
             <strong>${escapeHtml(eqAssist.short)}</strong>
           </div>
           <span class="vld-x">×</span>
         </button>`
      : `<div class="vld-slot empty"><span class="vld-kicker">主助战槽</span><strong>未装配</strong></div>`;

    const chipSlotsHtml = [0, 1].map((idx) => {
      const ch = eqChips[idx];
      if (!ch) return `<div class="vld-slot chip empty"><span class="vld-kicker">芯片 0${idx + 1}</span><strong>空槽</strong></div>`;
      return `<button class="vld-slot chip filled r-${ch.rarity}" data-unequip-chip="${ch.id}" type="button">
        <img src="${getArtUrl(ch.thumb)}" alt="" />
        <div class="vld-meta">
          <span class="vld-kicker">芯片 · ★${g.owned[ch.id]}</span>
          <strong>${escapeHtml(ch.short)}</strong>
        </div>
        <span class="vld-x">×</span>
      </button>`;
    }).join('');

    els.vaultLoadoutDock.innerHTML = `<div class="vld-row">${assistSlotHtml}${chipSlotsHtml}</div>`;
    els.vaultLoadoutDock.querySelector('[data-unequip="assist"]')?.addEventListener('click', () => {
      audio.uiClick();
      toySDK.equipAssist(null);
      renderGachaVaultTab();
      renderTitleGachaStatus();
    });
    els.vaultLoadoutDock.querySelectorAll('[data-unequip-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.uiClick();
        toySDK.toggleEquipChip(btn.dataset.unequipChip);
        renderGachaVaultTab();
        renderTitleGachaStatus();
      });
    });
  }

  els.vaultFilterRow?.querySelectorAll('.vf-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.vf === app.vaultFilter);
  });

  const sorted = [...GACHA_CARD_LIST].sort((a, b) => {
    const oa = g.owned?.[a.id] ? 1 : 0;
    const ob = g.owned?.[b.id] ? 1 : 0;
    if (oa !== ob) return ob - oa;
    return RARITY_META[b.rarity].order - RARITY_META[a.rarity].order;
  });

  const filtered = sorted.filter((c) => {
    if (app.vaultFilter === 'assist') return c.kind === 'assist' || c.kind === 'skin';
    if (app.vaultFilter === 'chip') return c.kind === 'chip';
    if (app.vaultFilter === 'owned') return Boolean(g.owned?.[c.id]);
    return true;
  });

  if (els.vaultGrid) {
    els.vaultGrid.innerHTML = filtered.map((c) => {
      const star = g.owned?.[c.id] || 0;
      const isEq = g.equipped?.assist === c.id || (g.equipped?.chips || []).includes(c.id);
      const isSel = app.vaultSelectedId === c.id;
      return `
        <button class="v-card r-${c.rarity} ${star > 0 ? 'owned' : 'unowned'} ${isEq ? 'equipped' : ''} ${isSel ? 'selected' : ''}" data-card="${c.id}" type="button">
          <span class="vc-rar">${c.rarity}</span>
          ${isEq ? '<span class="vc-eq-tag">出战</span>' : (c.kind === 'skin' ? '<span class="vc-skin-tag">皮肤</span>' : '')}
          <img class="vc-img" src="${getArtUrl(c.thumb || c.art)}" alt="" decoding="async" />
          <span class="vc-name">${escapeHtml(c.short)}</span>
          <span class="vc-star">${star > 0 ? `★${star}` : '未收录'}</span>
        </button>
      `;
    }).join('');

    els.vaultGrid.querySelectorAll('.v-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.uiClick();
        app.vaultSelectedId = btn.dataset.card;
        renderGachaVaultTab();
      });
    });
  }

  renderVaultInspect();
}

function renderVaultInspect() {
  if (!els.vaultInspect) return;
  const g = toySDK.getGacha();
  const card = app.vaultSelectedId ? getGachaCard(app.vaultSelectedId) : null;
  if (!card) {
    els.vaultInspect.innerHTML = '<div class="vi-placeholder">点击任意卡牌查看机制详情，已收录卡牌可一键装配出战。</div>';
    return;
  }
  const star = g.owned?.[card.id] || 0;
  const isEq = g.equipped?.assist === card.id || (g.equipped?.chips || []).includes(card.id);
  const meta = RARITY_META[card.rarity];
  const isSkinEquipped = card.kind === 'skin' && app.skin === card.skinId;

  const actionHtml = star > 0
    ? `<div class="vi-actions">
         <button class="vi-btn primary" id="btnViEquip" type="button">${isEq ? '卸下外挂' : (card.kind === 'chip' ? '装入芯片槽' : '设为助战')}</button>
         ${card.kind === 'skin' ? `<button class="vi-btn gold" id="btnViWearSkin" type="button">${isSkinEquipped ? '正穿戴此皮 ✓' : '穿戴此皮肤'}</button>` : ''}
       </div>`
    : `<div class="vi-actions">
         <button class="vi-btn gold" id="btnViGoShop" type="button">粉尘黑市直换 (${meta.exchangeCost}粉)</button>
       </div>`;

  els.vaultInspect.innerHTML = `
    <div class="vi-row">
      <img class="vi-thumb r-${card.rarity}" src="${getArtUrl(card.thumb || card.art)}" alt="" />
      <div class="vi-body">
        <div class="vi-head">
          <span class="vi-rar r-${card.rarity}">${card.rarity}</span>
          <strong>${escapeHtml(card.name)}</strong>
          <span class="vi-star">${star > 0 ? `★${star}/5` : '未收录'}</span>
        </div>
        <div class="vi-skill"><b>${escapeHtml(card.skillName)}：</b>${escapeHtml(card.describe(Math.max(1, star)))}</div>
        <div class="vi-quote">${escapeHtml(card.quote)}</div>
      </div>
    </div>
    ${actionHtml}
  `;

  document.getElementById('btnViEquip')?.addEventListener('click', () => {
    audio.uiClick();
    if (card.kind === 'chip') toySDK.toggleEquipChip(card.id);
    else toySDK.equipAssist(card.id);
    renderGachaVaultTab();
    renderTitleGachaStatus();
    showToast(isEq ? `已卸下「${card.short}」` : `已装配「${card.short}」出战！`, 1800);
  });

  document.getElementById('btnViWearSkin')?.addEventListener('click', () => {
    if (!card.skinId) return;
    audio.levelUp();
    selectSkin(card.skinId, true);
    renderGachaVaultTab();
    showToast(`已换上限定皮肤「${card.short}」！`, 2000);
  });

  document.getElementById('btnViGoShop')?.addEventListener('click', () => {
    audio.uiClick();
    app.gachaTab = 'shop';
    app.shopFilter = card.rarity;
    renderGachaModal();
  });
}

function renderGachaShopTab() {
  const g = toySDK.getGacha();
  els.shopFilterRow?.querySelectorAll('.vf-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.sf === app.shopFilter);
  });

  const list = [...GACHA_CARD_LIST]
    .filter((c) => app.shopFilter === 'all' || c.rarity === app.shopFilter)
    .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order);

  if (!els.shopList) return;
  els.shopList.innerHTML = list.map((c) => {
    const star = g.owned?.[c.id] || 0;
    const cost = RARITY_META[c.rarity].exchangeCost;
    const canBuy = star < 5 && (g.shards || 0) >= cost;
    const btnText = star >= 5 ? '已满 ★5' : (star === 0 ? `兑换 (${cost}粉)` : `升★${star + 1} (${cost}粉)`);
    return `
      <div class="shop-row r-${c.rarity}">
        <img class="sr-img" src="${getArtUrl(c.thumb || c.art)}" alt="" decoding="async" />
        <div class="sr-body">
          <div class="sr-top">
            <span class="vi-rar r-${c.rarity}">${c.rarity}</span>
            <strong>${escapeHtml(c.short)}</strong>
            <span class="sr-tag">${c.kind === 'skin' ? '皮肤+助战' : (c.kind === 'assist' ? '大模型助战' : '调参芯片')}</span>
            <span class="sr-star">${star > 0 ? `★${star}` : '未拥有'}</span>
          </div>
          <div class="sr-desc">${escapeHtml(c.describe(Math.max(1, star)))}</div>
        </div>
        <button class="sr-buy-btn ${canBuy ? 'ready' : ''}" data-buy="${c.id}" ${star >= 5 ? 'disabled' : ''} type="button">${btnText}</button>
      </div>
    `;
  }).join('');

  els.shopList.querySelectorAll('.sr-buy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buy;
      const res = toySDK.exchangeGachaCard(id);
      if (!res.ok) {
        audio.uiClick();
        showToast(res.reason || '兑换失败');
        return;
      }
      audio.gachaReveal(res.card.rarity);
      if (res.card.kind === 'skin' && res.isNew) {
        selectSkin(res.card.skinId, false);
        showToast(`粉尘兑换成功！已解锁限定皮肤「${res.card.short}」`, 2600);
      } else {
        showToast(res.isNew ? `已兑换解锁「${res.card.short}」！` : `「${res.card.short}」升星至 ★${res.newStar}！`, 2400);
      }
      renderGachaModal();
      renderSkinBar();
      renderTitleGachaStatus();
    });
  });
}

function clearRitualTimers() {
  (app.ritualTimers || []).forEach((t) => clearTimeout(t));
  app.ritualTimers = [];
}

function startGachaPull(count = 1) {
  const now = performance.now();
  if (now - (app.lastPullAt || 0) < 450) return;
  if (els.ritualChargeView && !els.ritualChargeView.classList.contains('hidden')
    && els.gachaRitualOverlay && !els.gachaRitualOverlay.classList.contains('hidden')) {
    return;
  }
  app.lastPullAt = now;
  const outcome = toySDK.pullGacha(app.gachaBannerId, count);
  if (!outcome.ok) {
    audio.uiClick();
    showToast(outcome.reason || '算力晶石不足，打一局或领免费福利吧！', 2600);
    return;
  }
  app.lastGachaOutcome = outcome;
  renderGachaModal();
  renderSkinBar();
  renderTitleGachaStatus();
  runGachaRitual(outcome);
}

function ensureRitualVfx() {
  if (!ritualVfx && els.ritualCanvas) {
    ritualVfx = new GachaRitualVFX(els.ritualCanvas);
  }
  return ritualVfx;
}

function renderSpotlightCard(rec, isSingle = false) {
  if (!els.rrSpotlight || !rec) return;
  const c = rec.card;
  const statusHtml = rec.isNew
    ? `<span class="rrs-new">${c.kind === 'skin' ? 'NEW 皮肤' : 'NEW!'}</span>`
    : `<span class="rrs-star">★${rec.newStar}${rec.shardsGained ? ` · +${rec.shardsGained}粉` : ''}</span>`;
  els.rrSpotlight.className = `rr-spotlight r-${rec.rarity}${isSingle ? ' is-single' : ''}`;
  els.rrSpotlight.style.setProperty('--spot-acc', c.accent || RARITY_META[rec.rarity]?.color || '#38BDF8');
  els.rrSpotlight.innerHTML = `
    <div class="rrs-hero-stage">
      <div class="rrs-aura"></div>
      <div class="rrs-halo"></div>
      <img class="rrs-hero-art" src="${getArtUrl(c.art || c.thumb)}" alt="${escapeHtml(c.short)}" />
    </div>
    <div class="rrs-plate">
      <div class="rrs-top">
        <span class="vi-rar r-${rec.rarity}">${rec.rarity}</span>
        <strong class="rrs-name">${escapeHtml(c.name)}</strong>
        <span class="rrs-status">${statusHtml}</span>
      </div>
      <div class="rrs-skill"><b>${escapeHtml(c.skillName)}</b>：${escapeHtml(c.describe(rec.newStar))}</div>
      ${isSingle && c.quote ? `<div class="rrs-quote">${escapeHtml(c.quote)}</div>` : ''}
    </div>
  `;
}

function runGachaRitual(outcome) {
  clearRitualTimers();
  const results = outcome.results || [];
  els.gachaRitualOverlay?.classList.remove('hidden');
  els.ritualChargeView?.classList.remove('hidden');
  els.ritualHeroView?.classList.add('hidden');
  els.ritualRevealView?.classList.add('hidden');
  els.ritualFakeoutBanner?.classList.add('hidden');
  els.ritualFakeoutBanner?.classList.remove('override');

  if (els.ritualCaptionText) {
    const temp = (1.12 + Math.random() * 0.28).toFixed(2);
    els.ritualCaptionText.textContent = `TEMP ${temp} // ${outcome.banner.short} · 算力星门跃迁中…`;
  }

  // Build Hero Arrival highlight queue: all UR then SSR for 10-pull, or single pulled card for 1-pull
  if (results.length === 1) {
    app.heroQueue = [results[0]];
  } else {
    app.heroQueue = results
      .filter((r) => r.rarity === 'UR' || r.rarity === 'SSR')
      .sort((a, b) => RARITY_META[b.rarity].order - RARITY_META[a.rarity].order);
  }
  app.heroIdx = 0;

  // Warm up highlight & card art while warp animation plays
  results.forEach((r) => {
    const slot = r.card?.art || r.card?.thumb;
    if (slot) loadArtImage(slot, { retries: 1, timeoutMs: 2500 });
  });

  audio.gachaCharge();

  const vfx = ensureRitualVfx();
  if (vfx) {
    vfx.startWarp({
      rarity: outcome.bestRarity,
      fakeout: outcome.triggerFakeout,
      count: results.length,
      onFakeoutCue() {
        if (els.rfbCode) els.rfbCode.textContent = 'HTTP 429 // SERVER BUSY';
        if (els.rfbMsg) els.rfbMsg.textContent = '服务器繁忙，请稍后再试…？';
        els.ritualFakeoutBanner?.classList.remove('hidden');
        if (els.ritualCaptionText) els.ritualCaptionText.textContent = 'WARN 429 // 推理限流降级检测…？';
        audio.gachaFakeout();
      },
      onCrackCue() {
        els.ritualFakeoutBanner?.classList.add('override');
        if (els.rfbCode) els.rfbCode.textContent = '[PTX OVERRIDE] 绕过 429 限流!!';
        if (els.rfbMsg) {
          els.rfbMsg.textContent = outcome.bestRarity === 'UR'
            ? '671B 虹彩奇点强制破壁降临！'
            : '鎏金满血权重强行拉满！';
        }
        if (els.ritualCaptionText) {
          els.ritualCaptionText.textContent = `[PTX OVERRIDE] ${outcome.bestRarity} 满血权重锁死!!`;
        }
      },
      onBurst() {
        audio.gachaReveal(outcome.bestRarity);
        if (els.ritualCaptionText && !outcome.triggerFakeout) {
          els.ritualCaptionText.textContent = outcome.bestRarity === 'UR'
            ? 'SINGULARITY // 671B 虹彩奇点降临!!'
            : (outcome.bestRarity === 'SSR' ? 'FULL PRECISION // 鎏金高能信号锁定!' : 'STREAM LOCKED // 模型权重解码完成');
        }
      },
      onComplete() {
        if (app.heroQueue.length > 0) {
          showHeroArrival(outcome, 0);
        } else {
          showRitualReveal(outcome);
        }
      }
    });
    requestAnimationFrame(() => vfx.resize());
  } else {
    showRitualReveal(outcome);
  }
}

function showHeroArrival(outcome, idx) {
  clearRitualTimers();
  const rec = app.heroQueue[idx];
  if (!rec) {
    showRitualReveal(outcome);
    return;
  }
  app.heroIdx = idx;
  app.heroShownAt = performance.now();

  const c = rec.card;
  els.ritualChargeView?.classList.add('hidden');
  els.ritualRevealView?.classList.add('hidden');
  if (els.ritualHeroView) {
    els.ritualHeroView.dataset.rarity = rec.rarity;
    els.ritualHeroView.classList.remove('hidden');
  }

  const vfx = ensureRitualVfx();
  if (vfx) {
    vfx.setAmbient(rec.rarity);
    vfx.pulseAmbient(rec.rarity);
  }
  audio.gachaReveal(rec.rarity);

  if (els.rhCounter) {
    const total = app.heroQueue.length;
    els.rhCounter.textContent = total > 1
      ? `${rec.rarity} ARRIVAL ${idx + 1}/${total}`
      : `${rec.rarity} // MODEL ARRIVAL`;
  }

  if (els.rhArtImg) {
    els.rhArtImg.style.animation = 'none';
    setSafeImgSrc(els.rhArtImg, c.art || c.thumb);
    void els.rhArtImg.offsetWidth;
    els.rhArtImg.style.animation = '';
  }
  if (els.rhPlate) {
    els.rhPlate.style.animation = 'none';
    void els.rhPlate.offsetWidth;
    els.rhPlate.style.animation = '';
  }
  if (els.rhRarSeal) els.rhRarSeal.textContent = rec.rarity;
  if (els.rhFaction) els.rhFaction.textContent = c.faction || (c.kind === 'skin' ? '限定皮肤' : '算力伙伴');
  if (els.rhStatusTag) {
    els.rhStatusTag.classList.toggle('dup', !rec.isNew);
    els.rhStatusTag.textContent = rec.isNew
      ? (c.kind === 'skin' ? 'NEW 皮肤!' : 'NEW!')
      : `★${rec.newStar}${rec.shardsGained ? ` · +${rec.shardsGained}粉` : ''}`;
  }
  if (els.rhName) els.rhName.textContent = c.name;
  if (els.rhSkill) {
    els.rhSkill.innerHTML = `<b>${escapeHtml(c.skillName)}</b>：${escapeHtml(c.describe(rec.newStar))}`;
  }
  if (els.rhQuote) els.rhQuote.textContent = c.quote || '';
}

function showRitualReveal(outcome) {
  clearRitualTimers();
  els.ritualChargeView?.classList.add('hidden');
  els.ritualHeroView?.classList.add('hidden');
  els.ritualRevealView?.classList.remove('hidden');

  const vfx = ensureRitualVfx();
  if (vfx) {
    vfx.setAmbient(outcome.bestRarity);
    requestAnimationFrame(() => vfx.resize());
  }

  const results = outcome.results || [];
  const isSingle = results.length === 1;
  const totalShards = results.reduce((sum, r) => sum + (r.shardsGained || 0), 0);
  if (els.rrBannerName) els.rrBannerName.textContent = `${outcome.banner.name} // ${isSingle ? '单抽' : '十连'}出货`;
  if (els.rrCountPill) {
    els.rrCountPill.textContent = isSingle
      ? '×1'
      : (totalShards > 0 ? `×${results.length} · +${totalShards}粉` : `×${results.length}`);
  }

  const urN = results.filter((r) => r.rarity === 'UR').length;
  const ssrN = results.filter((r) => r.rarity === 'SSR').length;
  if (els.rrTitle) {
    if (urN > 0) els.rrTitle.textContent = `虹彩奇点降临！(UR ×${urN}${ssrN ? ` · SSR ×${ssrN}` : ''})`;
    else if (ssrN > 0) els.rrTitle.textContent = `鎏金满血出货！(SSR ×${ssrN})`;
    else els.rrTitle.textContent = isSingle ? `炼丹出货 · ${results[0].card.short}` : '十连炼丹出货总览';
  }

  // Spotlight top pull by default (preferring NEW / skin on ties); clicking any tile swaps hero & poster star
  const bestIdx = pickDefaultFeaturedIndex(results);
  app.selectedRevealIdx = bestIdx;
  if (results[bestIdx]) {
    renderSpotlightCard(results[bestIdx], isSingle);
  } else {
    els.rrSpotlight?.classList.add('hidden');
  }

  if (els.rrGrid) {
    els.rrGrid.classList.toggle('hidden', isSingle);
    if (isSingle) {
      els.rrGrid.innerHTML = '';
    } else {
      els.rrGrid.innerHTML = results.map((rec, idx) => {
        const c = rec.card;
        const artClass = c.kind === 'skin' ? 'pc-art' : 'pc-art art-cutout';
        return `
          <button class="pull-card r-${rec.rarity} ${idx === bestIdx ? 'focused' : ''}" data-idx="${idx}" type="button" title="${escapeHtml(c.name)}" style="--enter-delay:${idx * 44}ms;--card-acc:${c.accent || '#38BDF8'}">
            <img class="${artClass}" src="${getArtUrl(c.art || c.thumb)}" alt="${escapeHtml(c.short)}" />
            <div class="pc-top">
              <span class="pc-rar">${rec.rarity}</span>
              ${rec.isNew ? '<span class="pc-new">NEW</span>' : ''}
            </div>
            <div class="pc-bar"></div>
          </button>
        `;
      }).join('');

      const cards = [...els.rrGrid.querySelectorAll('.pull-card')];
      cards.forEach((el, idx) => {
        el.addEventListener('click', () => {
          const rec = results[idx];
          if (!rec) return;
          app.selectedRevealIdx = idx;
          cards.forEach((cEl) => cEl.classList.toggle('focused', cEl === el));
          renderSpotlightCard(rec, false);
          audio.gachaFlip(rec.rarity);
          ritualVfx?.pulseAmbient(rec.rarity);
        });
      });

      // Subtle crisp chime accent as tiles stagger in
      app.ritualTimers.push(setTimeout(() => {
        audio.gachaFlip(outcome.bestRarity);
      }, 120));
    }
  }

  const againCount = isSingle ? 1 : 10;
  const g = toySDK.getGacha();
  const nextCost = getPullCostBreakdown(g, againCount);
  if (els.btnRitualPoster) {
    els.btnRitualPoster.textContent = isSingle ? '生成单抽晒卡图' : '生成十连晒卡图';
  }
  if (els.rrAgainText) {
    els.rrAgainText.textContent = `${isSingle ? '再来单抽' : '再来十连'} (${formatPullCostText(nextCost)})`;
  }
}

async function renderGachaPosterPreview(silent = false) {
  if (!app.lastGachaOutcome) return;
  const seq = (app.posterRenderSeq || 0) + 1;
  app.posterRenderSeq = seq;
  const isSingle = (app.lastGachaOutcome.results || []).length === 1;
  if (!silent) {
    showToast(isSingle ? '正在渲染高清单抽出货图…' : '正在渲染高清十连晒卡战报…', 1400);
  }
  try {
    const profile = toySDK.getUserProfile();
    const url = await withTimeout(
      renderGachaPosterDataURL(app.lastGachaOutcome, profile, toySDK.getGacha(), { featuredIndex: app.selectedRevealIdx }),
      8000,
      ''
    );
    if (seq !== app.posterRenderSeq) return;
    if (url) {
      app.lastGachaPosterUrl = url;
      if (els.gachaPosterImg) els.gachaPosterImg.src = url;
      clearTimeout(app.toastTimer);
      els.toast?.classList.add('hidden');
    } else {
      showToast('晒卡图生成超时，请关闭后重试');
    }
  } catch (err) {
    console.error('[DeepWhale Gacha Poster Error]', err);
    showToast('晒卡图生成失败，请重试');
  }
}

function renderGachaPosterPicker() {
  if (!els.gachaPosterPicker || !app.lastGachaOutcome) return;
  const results = app.lastGachaOutcome.results || [];
  if (results.length <= 1) {
    els.gachaPosterPicker.classList.add('hidden');
    els.gachaPosterPicker.innerHTML = '';
    return;
  }
  els.gachaPosterPicker.classList.remove('hidden');
  els.gachaPosterPicker.innerHTML = results.map((rec, idx) => `
    <button class="gp-pick-btn r-${rec.rarity} ${idx === app.selectedRevealIdx ? 'active' : ''}" data-idx="${idx}" type="button" title="切换 C 位：${escapeHtml(rec.card.name)}">
      <img src="${getArtUrl(rec.card.thumb || rec.card.art)}" alt="${escapeHtml(rec.card.short)}" />
    </button>
  `).join('');

  els.gachaPosterPicker.querySelectorAll('.gp-pick-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (Number.isNaN(idx) || idx === app.selectedRevealIdx) return;
      audio.uiClick();
      app.selectedRevealIdx = idx;
      // Sync live reveal selection behind modal too
      const rec = results[idx];
      if (rec) {
        renderSpotlightCard(rec, false);
        els.rrGrid?.querySelectorAll('.pull-card').forEach((el, i) => el.classList.toggle('focused', i === idx));
      }
      els.gachaPosterPicker.querySelectorAll('.gp-pick-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
      renderGachaPosterPreview(true);
    });
  });
}

async function openGachaPoster() {
  if (!app.lastGachaOutcome) return;
  const isSingle = (app.lastGachaOutcome.results || []).length === 1;
  if (els.gachaPosterTitle) {
    els.gachaPosterTitle.textContent = isSingle ? '单抽出货长图' : '十连晒卡长图';
  }
  els.gachaPosterModal?.classList.remove('hidden');
  renderGachaPosterPicker();
  await renderGachaPosterPreview(false);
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
  if (ritualVfx && els.gachaRitualOverlay && !els.gachaRitualOverlay.classList.contains('hidden')) {
    ritualVfx.resize();
  }
}

async function boot() {
  installGlobalImageGuard();
  fitViewport();
  window.addEventListener('resize', fitViewport);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);

  const bootLoader = document.getElementById('bootLoader');
  const bootBarFill = document.getElementById('bootBarFill');
  const bootPct = document.getElementById('bootPct');
  const bootStatus = document.getElementById('bootStatus');
  const setBootProgress = (pct, msg) => {
    const p = Math.max(5, Math.min(100, Math.round(pct)));
    if (bootBarFill) bootBarFill.style.width = `${p}%`;
    if (bootPct) bootPct.textContent = `${p}%`;
    if (msg && bootStatus) bootStatus.textContent = msg;
  };

  const diffBar = document.getElementById('diffBar');
  const syncDifficultyPills = () => {
    diffBar?.querySelectorAll('.diff-pill').forEach((b) => {
      b.classList.toggle('active', (b.dataset.diff || 'normal') === app.difficulty);
    });
  };
  const applySavePreferencesToApp = () => {
    app.skin = toySDK.getSkin();
    app.difficulty = toySDK.getDifficulty();
    audio.setMuted(toySDK.getMuted(), false);
    const cloudCustom = toySDK.getCustomStarter();
    if (Array.isArray(cloudCustom) && cloudCustom.length === 3 && cloudCustom.every((id) => RUNE_DEFS[id] && RUNE_DEFS[id].kind !== 'relic') && cloudCustom.some((id) => RUNE_DEFS[id]?.kind === 'core')) {
      app.customStarterRunes = cloudCustom;
      app.customDraftRunes = [...cloudCustom];
    }
    const savedStarterId = toySDK.getStarterId(STARTER_LOADOUTS[0].id);
    if (savedStarterId === 'custom' || STARTER_LOADOUTS.some((s) => s.id === savedStarterId)) {
      app.starterId = savedStarterId;
    }
  };
  let bootFinished = false;
  toySDK.onHydrated(() => {
    if (!bootFinished) return;
    applySavePreferencesToApp();
    syncDifficultyPills();
    syncMuteIcons();
    if (!engine?.running) {
      renderSkinBar();
      applySkinVisuals(false);
      renderTitleGachaStatus();
      renderTitleStarters();
    }
    if (els.gachaModal && !els.gachaModal.classList.contains('hidden')) {
      renderGachaModal();
    }
    if (els.skinRevealModal && !els.skinRevealModal.classList.contains('hidden')) {
      renderRevealPoster(app.revealedSkin || 'ascend');
    }
  });

  try {
    setBootProgress(12, '正在连接平台环境…');
    await withTimeout(toySDK.init(), 3500, null);
    await withTimeout(toySDK.checkFollowUp(), 2000, false);
    applySavePreferencesToApp();

    setBootProgress(20, '正在加载首屏核心美术…');
    await withTimeout(
      preloadBootArt(app.skin, (ratio, done, total) => {
        setBootProgress(20 + ratio * 75, `正在加载首屏核心美术 (${done}/${total})…`);
      }),
      6000,
      null
    );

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
    renderTitleGachaStatus();
    renderTitleStarters();
    syncDifficultyPills();
    syncMuteIcons();
    audio.setBgmMode('title');

    // Ensure hero standing image is decoded before revealing title screen (bounded timeout)
    await withTimeout(loadArtImage(getSkinDef(app.skin).standing, { retries: 1, timeoutMs: 2500 }), 2600, null);
  } finally {
    bootFinished = true;
    setBootProgress(100, '算力回路就绪！');
    if (bootLoader) {
      bootLoader.classList.add('leaving');
      setTimeout(() => bootLoader.classList.add('hidden'), 380);
    }
  }
  // Gently preload battle & remaining art in background with low concurrency
  startBackgroundArtPreload(app.skin);

  // Difficulty Selector
  diffBar?.querySelectorAll('.diff-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.difficulty = btn.dataset.diff || 'normal';
      toySDK.setDifficulty(app.difficulty);
      syncDifficultyPills();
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
      setSafeImgSrc(els.cutinImg, getSkinDef(app.skin).cutin);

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
      if (els.hudShieldPill) {
        const maxS = h.maxShields || 0;
        const curS = h.shields || 0;
        const showShield = maxS > 0 || curS > 0;
        els.hudShieldPill.classList.toggle('hidden', !showShield);
        if (showShield) {
          els.hudShieldPill.dataset.lv = String(Math.min(3, curS));
          const cooling = curS > 0 && (h.shieldCd || 0) > 0.05;
          els.hudShieldPill.classList.toggle('cooling', cooling);
          els.hudShieldPill.textContent = cooling
            ? `盾${curS}·${Math.ceil(h.shieldCd)}s`
            : `盾${curS}/${Math.max(1, maxS)}`;
        }
      }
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
          setSafeImgSrc(els.bossPortrait, h.boss.sprite);
        }
      } else {
        els.bossHud.classList.add('hidden');
        els.bossHud.classList.remove('enraged');
      }
    },
    shouldAutoConvertUpgrade({ isBossMajor = false } = {}) {
      const st = getUpgradePoolState({
        wave: engine?.wave || 1,
        maxSlots: app.maxSlots,
        currentSlots: app.wandSlots,
        backpack: app.backpack,
        shieldGenLv: engine?.shieldGenLv || 0
      });
      if (isBossMajor && app.maxSlots < 10) return false;
      if (st.fullyExhausted) return true;
      if (app.autoConvertUpgrades && st.wandAllMaxed) return true;
      return false;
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
      app.returnToUpgradeAfterWorkshop = false;
      els.upgradeModal.classList.add('hidden');
      els.workshopModal.classList.add('hidden');
      els.pauseModal.classList.add('hidden');
      els.codexModal.classList.add('hidden');
      els.guideModal.classList.add('hidden');
      els.cutinOverlay.classList.add('hidden');
    },
    onAutoPause() {
      openPauseMenu();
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
      if (els.eggCodeInput) els.eggCodeInput.value = '';
      if (res.isDemo) {
        audio.gachaReveal('UR');
        showToast(`畅玩演示包生效！+${res.tokens.toLocaleString()} 算力 · +${res.tickets} 券 · +${res.shards} 粉尘`, 3000);
      } else {
        audio.gachaTicket();
        const pulls = Math.round(res.tokens / PULL_COST);
        showToast(`暗号「${res.code}」生效！+${res.tokens} 算力 (${pulls}连) 已入账（已兑 ${res.claimedCount} 个）`, 2800);
      }
      renderRevealPoster(app.revealedSkin || 'ascend');
      renderTitleGachaStatus();
      renderGachaModal();
    } else if (res.already) {
      showToast(`暗号「${res.code}」已经领过啦，换一个不同暗号还能继续领！`, 2400);
    } else {
      showToast('暗号没对上，试试视频置顶评论里的关键词（如 950 / 梁圣 / PTX）', 2400);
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
      audio.gachaReveal('UR');
      renderRevealPoster(app.revealedSkin || 'ascend');
      renderTitleGachaStatus();
      renderGachaModal();
      showToast('感谢关注！大气 50 抽大礼包 (+8000 算力，必出 UR) 已入账！', 3000);
    } else {
      showToast('关注 UP 主就能白嫖 50 抽免费大礼包（稳出 UR）哦～');
    }
  });
  els.btnCheckFollowUp?.addEventListener('click', async () => {
    audio.uiClick();
    const alreadyClaimed = Boolean(toySDK.getGacha().claimedGifts?.follow);
    let ok = await toySDK.checkFollowUp();
    if (!ok && toySDK.isMock) {
      toySDK.setFollowedUp(true);
      ok = true;
    }
    if (ok) {
      toySDK.claimFollowGift();
      audio.gachaTicket();
      renderRevealPoster(app.revealedSkin || 'ascend');
      renderTitleGachaStatus();
      renderGachaModal();
      showToast(alreadyClaimed ? '关注 50 抽礼包已入账，快去炼丹池开抽吧！' : '刷到关注啦！50 抽大礼包 (+8000 算力，必出 UR) 已发放！', 2800);
    } else {
      showToast('还没刷到关注呢，也可以输入暗号领连抽哦～');
    }
  });
  els.btnRevealGoGacha?.addEventListener('click', () => {
    audio.uiClick();
    els.skinRevealModal?.classList.add('hidden');
    openGachaModal('pull', 'open_meme');
  });

  // Gacha Hub, Ritual, Loadout & Poster Event Wiring
  els.btnTitleGacha?.addEventListener('click', () => {
    audio.uiClick();
    openGachaModal('pull');
  });
  els.gachaLoadoutStrip?.addEventListener('click', () => {
    audio.uiClick();
    const hasOwned = Object.keys(toySDK.getGacha().owned || {}).length > 0;
    openGachaModal(hasOwned ? 'vault' : 'pull');
  });
  els.btnResultGoGacha?.addEventListener('click', () => {
    audio.uiClick();
    openGachaModal('pull');
  });
  els.btnCloseGacha?.addEventListener('click', () => {
    audio.uiClick();
    closeGachaModal();
  });
  els.btnGachaOpenGifts?.addEventListener('click', () => {
    audio.uiClick();
    openSkinRevealModal('ascend');
  });
  els.gachaMainTabs?.querySelectorAll('.gacha-mtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.gachaTab = btn.dataset.gtab || 'pull';
      renderGachaModal();
    });
  });
  els.btnGachaRates?.addEventListener('click', () => {
    audio.uiClick();
    els.gachaRatesDrawer?.classList.toggle('hidden');
  });
  els.btnPullOne?.addEventListener('click', () => startGachaPull(1));
  els.btnPullTen?.addEventListener('click', () => startGachaPull(10));
  els.vaultFilterRow?.querySelectorAll('.vf-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.vaultFilter = btn.dataset.vf || 'all';
      renderGachaVaultTab();
    });
  });
  els.shopFilterRow?.querySelectorAll('.vf-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.uiClick();
      app.shopFilter = btn.dataset.sf || 'all';
      renderGachaShopTab();
    });
  });
  els.btnRitualSkip?.addEventListener('click', () => {
    if (!app.lastGachaOutcome) return;
    audio.uiClick();
    showRitualReveal(app.lastGachaOutcome);
  });
  els.btnHeroSkipAll?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!app.lastGachaOutcome) return;
    audio.uiClick();
    showRitualReveal(app.lastGachaOutcome);
  });
  els.ritualHeroView?.addEventListener('click', () => {
    if (!app.lastGachaOutcome) return;
    if (performance.now() - (app.heroShownAt || 0) < 220) return;
    audio.uiClick();
    const nextIdx = (app.heroIdx || 0) + 1;
    if (nextIdx < (app.heroQueue?.length || 0)) {
      showHeroArrival(app.lastGachaOutcome, nextIdx);
    } else {
      showRitualReveal(app.lastGachaOutcome);
    }
  });
  els.btnRitualBack?.addEventListener('click', () => {
    clearRitualTimers();
    ritualVfx?.stop();
    audio.uiClick();
    els.gachaRitualOverlay?.classList.add('hidden');
    renderGachaModal();
    renderSkinBar();
    renderTitleGachaStatus();
  });
  els.btnRitualAgain?.addEventListener('click', () => {
    const cnt = app.lastGachaOutcome?.results?.length === 1 ? 1 : 10;
    startGachaPull(cnt);
  });
  els.btnRitualPoster?.addEventListener('click', () => {
    audio.uiClick();
    openGachaPoster();
  });
  els.btnCloseGachaPoster?.addEventListener('click', () => {
    audio.uiClick();
    els.gachaPosterModal?.classList.add('hidden');
  });
  els.btnCopyGachaText?.addEventListener('click', async () => {
    if (!app.lastGachaOutcome) return;
    audio.uiClick();
    const res = app.lastGachaOutcome.results || [];
    const isSingle = res.length === 1;
    const urList = res.filter((r) => r.rarity === 'UR').map((r) => r.card.short);
    const ssrList = res.filter((r) => r.rarity === 'SSR').map((r) => r.card.short);
    const summary = urList.length
      ? `${isSingle ? '单抽奇迹！' : ''}虹彩 UR 降临：${urList.join('、')}${ssrList.length ? ` + SSR ${ssrList.join('、')}` : ''}！`
      : (ssrList.length
        ? `${isSingle ? '单抽出金！' : ''}鎏金出货：${ssrList.join('、')}！`
        : (isSingle
          ? `单抽收获 ${res[0]?.rarity || 'R'}「${res[0]?.card?.short || ''}」，保底正在路上！`
          : '十连保底紫气东来，下次必出虹彩 B200！'));
    const txt = `《深度拼装：大肥鱼单挑大模型》炼丹${isSingle ? '单抽' : '十连'}战报\n${summary}\n卡池：${app.lastGachaOutcome.banner.name} | 累计 ${toySDK.getGacha().totalPulls} 抽\n#深度拼装 #大肥鱼 #大模型炼丹抽卡 #BilibiliToy`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast(isSingle ? '已复制单抽欧气文案！' : '已复制十连欧气战报文案！');
    } catch (_) {
      showToast('长按上方晒卡图即可保存分享');
    }
  });
  els.btnDownloadGachaPoster?.addEventListener('click', () => {
    if (!app.lastGachaPosterUrl) return;
    audio.uiClick();
    const results = app.lastGachaOutcome?.results || [];
    const isSingle = results.length === 1;
    const heroName = results[app.selectedRevealIdx]?.card?.short || app.lastGachaOutcome?.bestRarity || 'SSR';
    const a = document.createElement('a');
    a.href = app.lastGachaPosterUrl;
    a.download = `大肥鱼炼丹${isSingle ? '单抽' : '十连'}战报_${heroName}.png`;
    a.click();
  });

  // Cursor Assist: Tab Free Reroll button inside Upgrade Modal
  els.btnUpgradeReroll?.addEventListener('click', () => {
    if ((app.upgradeRerollsLeft || 0) <= 0) return;
    app.upgradeRerollsLeft -= 1;
    audio.gachaFlip('SSR');
    renderUpgradeChoices();
    showToast('Cursor Tab 自动补全 · 已刷新三选一词条！', 1800);
  });

  // Max-Star Upgrade Overflow Convert + Auto-Skip Toggle
  els.btnUpgradeConvert?.addEventListener('click', () => {
    if (els.upgradeModal.classList.contains('hidden')) return;
    const res = engine.applyOverflowSupply('跳过转化');
    els.upgradeModal.classList.add('hidden');
    engine.setPaused(false);
    showToast(res.dmgAdded
      ? `已转化为补给：全伤 +3% (${res.stacks}/${res.maxStacks}) · 奥义 +25% · +50算力`
      : '已转化为补给：防线 +10 HP · 奥义 +25% · +50算力', 2200);
  });
  els.btnToggleAutoConvert?.addEventListener('click', () => {
    audio.uiClick();
    app.autoConvertUpgrades = !app.autoConvertUpgrades;
    syncAutoConvertButtons();
    showToast(app.autoConvertUpgrades
      ? '已开启自动转化：后续宝箱/升级直接转补给不再弹窗（暂停菜单可关闭）'
      : '已关闭自动转化：恢复正常三选一弹窗', 2400);
  });
  els.btnPauseAutoConvert?.addEventListener('click', () => {
    audio.uiClick();
    app.autoConvertUpgrades = !app.autoConvertUpgrades;
    syncAutoConvertButtons();
    showToast(app.autoConvertUpgrades
      ? '已开启满星自动转化（免弹窗）'
      : '已关闭自动转化，下次升级/宝箱将恢复选卡', 2200);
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
    if (e.target.closest('#skinBar, #starterGrid, #diffBar, #gachaLoadoutStrip, button, input')) {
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

  // Hidden Easter Egg: Tap the cover character 5 times to claim 5-pull bonus Tokens!
  let heroTapCount = 0;
  let heroTapTimer = 0;
  els.titleHeroImg?.addEventListener('click', () => {
    if (toySDK.getGacha().claimedGifts?.eggTap) return;
    heroTapCount += 1;
    clearTimeout(heroTapTimer);
    heroTapTimer = setTimeout(() => { heroTapCount = 0; }, 2200);
    if (heroTapCount === 3 || heroTapCount === 4) {
      audio.uiClick();
      showToast(`别戳了别戳了…要掉算力晶石了 (${heroTapCount}/5)`, 1100);
    } else if (heroTapCount >= 5) {
      heroTapCount = 0;
      const gRes = toySDK.claimEggTapGift();
      if (gRes.ok) {
        audio.gachaTicket();
        renderTitleGachaStatus();
        showToast(`隐藏彩蛋触发！白嫖 5 连 (+${gRes.tokens} 算力晶石) 已入账！`, 2800);
      }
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

  const onMute = () => {
    audio.toggleMute();
    toySDK.setMuted(audio.muted);
    syncMuteIcons();
  };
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
    toySDK.setCustomStarter(first3);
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
    toySDK.setCustomStarter(app.customStarterRunes);
    renderTitleStarters();
    els.customStarterModal?.classList.add('hidden');
    showToast('已保存自选初始流派！');
  });

  // Defeat & Result actions
  els.btnDefeatQuickRetry.addEventListener('click', () => { audio.uiClick(); els.defeatModal.classList.add('hidden'); startBattle(); });
  els.btnResultQuickRetry?.addEventListener('click', () => { audio.uiClick(); els.resultScreen.classList.add('hidden'); startBattle(); });
  els.btnDefeatReport.addEventListener('click', () => { audio.uiClick(); showResultPoster(app.lastRunResult || { victory: false }, app.lastRunEval); });
  els.btnDefeatBackTitle.addEventListener('click', () => {
    audio.uiClick();
    engine.stop();
    audio.setBgmMode('title');
    els.defeatModal.classList.add('hidden');
    els.battleScreen.classList.add('hidden');
    els.titleScreen.classList.remove('hidden');
    renderSkinBar();
    applySkinVisuals(false);
    renderTitleGachaStatus();
  });

  els.btnToggleRename?.addEventListener('click', () => {
    audio.uiClick();
    const opening = els.resultRenameRow?.classList.contains('hidden');
    els.resultRenameRow?.classList.toggle('hidden', !opening);
    els.btnToggleRename?.classList.toggle('active', Boolean(opening));
    if (opening) {
      els.playerNameInput?.focus();
      els.resultRenameRow?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  const applyPosterRename = async () => {
    audio.uiClick();
    toySDK.setPlayerName(els.playerNameInput.value);
    await refreshBDPoster();
    els.resultRenameRow?.classList.add('hidden');
    els.btnToggleRename?.classList.remove('active');
    showToast('已更新署名并重新盖章');
  };
  els.btnRenamePoster.addEventListener('click', applyPosterRename);
  els.playerNameInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyPosterRename();
    }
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
    if (engine?.running) return;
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
    renderSkinBar();
    applySkinVisuals(false);
    renderTitleGachaStatus();
  });
}

boot();
