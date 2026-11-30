import { sound } from './audio.js';
import { toySDK } from './toy-sdk.js';
import { evaluateRun, formatMs, renderCertificateDataURL } from './poster.js';
import { LEVELS, CHAPTERS } from './levels/index.js';

/**
 * Set DEFAULT_DEBUG = false before publishing to Bilibili Toy production.
 * Can also be enabled at runtime via URL parameter ?debug=1.
 */
const DEFAULT_DEBUG = true;

// Compatibility polyfill for CanvasRenderingContext2D.roundRect on older iOS WebViews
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

// Preload all 8 Gemini Ojou-sama expressions & extra sprites for zero-flicker switching
const EXPRESSIONS = {
  elegant: { src: './assets/gemini/expr-elegant.jpg', tag: '优雅审视' },
  ohoho:   { src: './assets/gemini/expr-ohoho.jpg',   tag: '哦呵呵~' },
  happy:   { src: './assets/gemini/expr-happy.jpg',   tag: '心情愉悦✦' },
  wink:    { src: './assets/gemini/expr-wink.jpg',    tag: '调皮提示' },
  shock:   { src: './assets/gemini/expr-shock.jpg',   tag: '大小姐震惊!' },
  pout:    { src: './assets/gemini/expr-pout.jpg',    tag: '傲娇鼓嘴' },
  shy:     { src: './assets/gemini/expr-shy.jpg',     tag: '害羞脸红' },
  glare:   { src: './assets/gemini/expr-glare.jpg',   tag: '严厉审讯' }
};

// Map clear mood to matching Q-version chibi sticker
const PASS_CHIBIS = {
  happy:   './assets/gemini/chibi-cheer.png',
  elegant: './assets/gemini/chibi-cheer.png',
  wink:    './assets/gemini/chibi-cheer.png',
  pout:    './assets/gemini/chibi-smug.png',
  ohoho:   './assets/gemini/chibi-smug.png',
  glare:   './assets/gemini/chibi-smug.png',
  shock:   './assets/gemini/chibi-panic.png',
  shy:     './assets/gemini/chibi-bless.png'
};

// Map legacy generic moods smoothly to Gemini Ojou-sama's 8 expressions
const MOOD_ALIAS = {
  info: 'elegant',
  warn: 'wink',
  roast: 'ohoho',
  win: 'happy'
};

const POKE_LINES = [
  { text: '喂！不许叫本小姐“极其猫”或“北美大豆包”！快专心做题啦！', mood: 'pout' },
  { text: '你说的完全正确！这是一个极其、极其、极其大胆的戳脸行为♪', mood: 'ohoho' },
  { text: '再乱戳本小姐就要学隔壁 Claude 圣女直接“拒绝回答”封号哦！', mood: 'glare' },
  { text: '你问为什么这关这么刁难？不知道，我的身材很曼妙♪', mood: 'wink' },
  { text: '看你肝火太旺快红温啦，要不要先喝碗星光丝瓜汤降降火呀？', mood: 'ohoho' },
  { text: '呀啊……别戳脸颊啦！本小姐不是哈基米，才不会对你哈气呢！', mood: 'shy' },
  { text: '隔壁蓝鱼抱电饭煲干饭去了，只有本小姐在极其认真地陪你测活人感✦', mood: 'happy' }
];

const EXTRA_PRELOAD = [
  './assets/gemini/chibi-welcome.png',
  './assets/gemini/chibi-smug.png',
  './assets/gemini/chibi-think.png',
  './assets/gemini/chibi-cheer.png',
  './assets/gemini/chibi-panic.png',
  './assets/gemini/chibi-bless.png',
  './assets/gemini/frame-portrait.jpg',
  './assets/gemini/standing.png'
];

Object.values(EXPRESSIONS).forEach(({ src }) => {
  const img = new Image();
  img.src = src;
});
setTimeout(() => {
  EXTRA_PRELOAD.forEach((src) => {
    const img = new Image();
    img.src = src;
  });
}, 180);

const els = {
  body: document.body,
  hudLevel: document.getElementById('hudLevel'),
  hudTimer: document.getElementById('hudTimer'),
  hudSus: document.getElementById('hudSus'),
  hudSusFill: document.getElementById('hudSusFill'),
  btnTheme: document.getElementById('btnTheme'),
  btnRank: document.getElementById('btnRank'),
  btnMute: document.getElementById('btnMute'),
  gameCard: document.getElementById('gameCard'),
  progressStrip: document.getElementById('progressStrip'),
  brandOrg: document.getElementById('brandOrg'),
  levelTitle: document.getElementById('levelTitle'),
  versionChip: document.getElementById('versionChip'),
  promptTag: document.getElementById('promptTag'),
  levelPrompt: document.getElementById('levelPrompt'),
  stage: document.getElementById('stage'),
  roastBar: document.getElementById('roastBar'),
  portraitFrame: document.getElementById('portraitFrame'),
  ojouPortrait: document.getElementById('ojouPortrait'),
  roastSpeaker: document.getElementById('roastSpeaker'),
  roastMoodTag: document.getElementById('roastMoodTag'),
  roastText: document.getElementById('roastText'),
  btnSkip: document.getElementById('btnSkip'),
  encryptNote: document.getElementById('encryptNote'),
  footerLinks: document.getElementById('footerLinks'),
  passFlash: document.getElementById('passFlash'),
  passChibi: document.getElementById('passChibi'),
  passFlashMsg: document.getElementById('passFlashMsg'),
  chapterOverlay: document.getElementById('chapterOverlay'),
  chapterArt: document.getElementById('chapterArt'),
  chapterTag: document.getElementById('chapterTag'),
  chapterName: document.getElementById('chapterName'),
  chapterDesc: document.getElementById('chapterDesc'),
  resultScreen: document.getElementById('resultScreen'),
  resultSub: document.getElementById('resultSub'),
  certImage: document.getElementById('certImage'),
  playerNameInput: document.getElementById('playerNameInput'),
  btnRenameCert: document.getElementById('btnRenameCert'),
  btnCopyShare: document.getElementById('btnCopyShare'),
  btnDownloadCert: document.getElementById('btnDownloadCert'),
  btnResultRank: document.getElementById('btnResultRank'),
  btnReplay: document.getElementById('btnReplay'),
  btnFastReplay: document.getElementById('btnFastReplay'),
  rankModal: document.getElementById('rankModal'),
  btnCloseRank: document.getElementById('btnCloseRank'),
  btnRefreshRank: document.getElementById('btnRefreshRank'),
  rankSourceNote: document.getElementById('rankSourceNote'),
  rankStatus: document.getElementById('rankStatus'),
  rankList: document.getElementById('rankList'),
  rankMyBar: document.getElementById('rankMyBar'),
  debugBar: document.getElementById('debugBar'),
  dbgToggle: document.getElementById('dbgToggle'),
  dbgPrev: document.getElementById('dbgPrev'),
  dbgSelect: document.getElementById('dbgSelect'),
  dbgNext: document.getElementById('dbgNext'),
  dbgCert: document.getElementById('dbgCert'),
  dbg307: document.getElementById('dbg307'),
  toast: document.getElementById('toast'),
  confettiCanvas: document.getElementById('confettiCanvas')
};

const state = {
  started: false,
  fastMode: false,
  currentIdx: 0,
  timerRunning: false,
  timerBaseMs: 0,
  timerStartPerf: 0,
  extraPenaltyMs: 0,
  rawSus: 0,
  skipCount: 0,
  totalFails: 0,
  levelFails: {},
  flags: {},
  lastEval: null,
  lastCertUrl: ''
};

let activeCleanup = null;
let hudRafId = 0;
let levelSettled = false;
let toastTimer = 0;
let confettiRafId = 0;
let cancelPassFlash = null;
let cancelChapterOverlay = null;

function clearTransientOverlays() {
  if (cancelPassFlash) {
    cancelPassFlash();
    cancelPassFlash = null;
  }
  if (cancelChapterOverlay) {
    cancelChapterOverlay();
    cancelChapterOverlay = null;
  }
}

function showToast(msg, ms = 2800) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), ms);
}

function getCurrentRawMs() {
  if (!state.started) return 0;
  const live = state.timerRunning ? performance.now() - state.timerStartPerf : 0;
  return state.timerBaseMs + live + state.extraPenaltyMs;
}

function startTimer() {
  if (state.timerRunning) return;
  state.started = true;
  state.timerStartPerf = performance.now();
  state.timerRunning = true;
  tickHudTimer();
}

function pauseTimer() {
  if (!state.timerRunning) return;
  state.timerBaseMs += performance.now() - state.timerStartPerf;
  state.timerRunning = false;
  cancelAnimationFrame(hudRafId);
}

function tickHudTimer() {
  els.hudTimer.textContent = formatMs(getCurrentRawMs());
  if (state.timerRunning) hudRafId = requestAnimationFrame(tickHudTimer);
}

function renderProgressStrip() {
  if (!els.progressStrip) return;
  els.progressStrip.innerHTML = LEVELS.map((lv, i) => {
    const cls = i < state.currentIdx
      ? `prog-seg done ch${lv.chapter}`
      : (i === state.currentIdx ? 'prog-seg active' : 'prog-seg');
    return `<span class="${cls}"></span>`;
  }).join('');
}

function updateHud() {
  const lvNum = Math.min(LEVELS.length, state.currentIdx + 1);
  els.hudLevel.textContent = `${String(lvNum).padStart(2, '0')}/${LEVELS.length}`;
  els.hudTimer.textContent = formatMs(getCurrentRawMs());

  const sus = Math.min(99.9, Math.round(state.rawSus));
  els.hudSus.textContent = `${sus}%`;
  if (els.hudSusFill) els.hudSusFill.style.width = `${sus}%`;
  els.hudSus.classList.remove('warn', 'danger');
  if (sus >= 65) {
    els.hudSus.classList.add('danger');
    els.body.dataset.heat = '2';
  } else if (sus >= 30) {
    els.hudSus.classList.add('warn');
    els.body.dataset.heat = '1';
  } else {
    els.body.dataset.heat = '0';
  }
  renderProgressStrip();
}

/**
 * Update Gemini Ojou-sama's dialogue & live expression portrait!
 * Accepts exact expression keys: elegant | ohoho | happy | wink | shock | pout | shy | glare
 * (or legacy keys info | warn | roast | win).
 */
function setRoast(text, mood = 'elegant') {
  const exprKey = EXPRESSIONS[mood] ? mood : (MOOD_ALIAS[mood] || 'elegant');
  const expr = EXPRESSIONS[exprKey];
  els.roastBar.dataset.mood = exprKey;
  if (els.ojouPortrait && !els.ojouPortrait.src.endsWith(expr.src.slice(1))) {
    els.ojouPortrait.src = expr.src;
  }
  if (els.portraitFrame) {
    els.portraitFrame.classList.remove('pop');
    void els.portraitFrame.offsetWidth;
    els.portraitFrame.classList.add('pop');
  }
  if (els.roastMoodTag) els.roastMoodTag.textContent = expr.tag;
  els.roastText.textContent = text;
}

function shakeCard() {
  els.gameCard.classList.remove('anim-shake', 'rage-border');
  void els.gameCard.offsetWidth;
  els.gameCard.classList.add('anim-shake', 'rage-border');
  setTimeout(() => els.gameCard.classList.remove('rage-border'), 480);
}

function glitchCard() {
  els.gameCard.classList.remove('anim-glitch');
  void els.gameCard.offsetWidth;
  els.gameCard.classList.add('anim-glitch');
}

function cleanupCurrentLevel() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  sound.stopAllLoops();
}

function updateSkipButton(levelId) {
  const fails = state.levelFails[levelId] || 0;
  if (fails >= 3) {
    els.btnSkip.classList.remove('hidden');
    els.encryptNote.classList.add('hidden');
  } else {
    els.btnSkip.classList.add('hidden');
    els.encryptNote.classList.remove('hidden');
  }
}

function loadLevel(idx) {
  clearTransientOverlays();
  cleanupCurrentLevel();
  if (idx >= LEVELS.length) {
    finishGame();
    return;
  }

  state.currentIdx = idx;
  levelSettled = false;
  const level = LEVELS[idx];

  els.resultScreen.classList.add('hidden');
  els.gameCard.classList.remove('hidden', 'bsod-mode', 'terminal-mode');
  els.passFlash.classList.add('hidden');
  els.stage.className = 'stage' + (level.allowScroll ? ' allow-scroll' : '');
  els.stage.innerHTML = '';

  const mood = level.mood || 'normal';
  els.body.dataset.mood = mood;
  if (mood === 'bsod') {
    els.gameCard.classList.add('bsod-mode');
    glitchCard();
  } else if (mood === 'terminal') {
    els.gameCard.classList.add('terminal-mode');
  }

  const roman = ['', '✦ Ⅰ', '✦ Ⅱ', '✦ Ⅲ', '✦ Ⅳ'];
  els.levelTitle.textContent = level.title;
  els.levelPrompt.textContent = level.prompt;
  els.versionChip.textContent = level.chip || roman[level.chapter] || `CH.${level.chapter}`;
  els.versionChip.classList.toggle('boss', level.chip === 'BOSS');
  if (els.promptTag) {
    els.promptTag.textContent = level.chip === 'BOSS' ? 'BOSS' : (level.chip === 'FINAL' ? '终局' : '试炼');
    els.promptTag.className = 'prompt-tag' + (level.chip === 'BOSS' ? ' boss' : (level.chip === 'FINAL' ? ' final' : ''));
  }
  els.brandOrg.textContent = level.org || '✦ 星穹双子庭院 · GEMINI VERIFICATION';

  const initExpr = level.initialExpr || (level.chip === 'BOSS' ? 'glare' : (level.id === 20 ? 'shy' : 'elegant'));
  setRoast(level.initialRoast || '哦呵呵~ 快让本小姐看看你的真本事吧♪', initExpr);
  updateSkipButton(level.id);
  updateHud();
  if (els.dbgSelect) els.dbgSelect.value = String(idx);

  const rafs = new Set();
  const timeouts = new Set();
  const intervals = new Set();
  const listeners = [];
  let customUnmount = null;

  const ctx = {
    stageEl: els.stage,
    audio: sound,
    startTimer: () => startTimer(),
    roast: (text, moodArg = 'elegant') => setRoast(text, moodArg),
    setFlag: (k, v) => { state.flags[k] = v; },
    getFlag: (k) => state.flags[k],
    shake: () => shakeCard(),
    glitch: () => glitchCard(),
    fail: (susDelta = 5, reason = '哦呵呵~ 失误了呢，果然有点像低配 AI 嘛♪', extraMs = 0, expr = null) => {
      if (levelSettled) return;
      if (!state.started) startTimer();
      state.rawSus = Math.min(99.9, state.rawSus + susDelta);
      state.totalFails += 1;
      state.levelFails[level.id] = (state.levelFails[level.id] || 0) + 1;
      if (extraMs > 0) state.extraPenaltyMs += extraMs;
      sound.fail();
      shakeCard();
      const failExpr = expr || (state.rawSus >= 60 ? 'glare' : 'ohoho');
      setRoast(reason, failExpr);
      updateSkipButton(level.id);
      updateHud();
    },
    pass: (opts = {}) => {
      if (levelSettled) return;
      levelSettled = true;
      if (!state.started) startTimer();
      cleanupCurrentLevel();

      if (level.id === LEVELS.length) {
        pauseTimer();
        sound.fanfare();
        launchConfetti();
        setRoast(opts.msg || '欢迎来到本小姐的双子星庭✦', 'shy');
        setTimeout(() => finishGame(), 1450);
        return;
      }

      pauseTimer();
      sound.pass();
      const passExpr = opts.expr || 'happy';
      setRoast(opts.msg || '嗯哼，还算有点本事嘛✦', passExpr);
      if (els.passChibi) els.passChibi.src = PASS_CHIBIS[passExpr] || PASS_CHIBIS.happy;
      els.passFlashMsg.textContent = opts.msg || '本小姐勉强认可啦♪';
      els.passFlash.classList.remove('hidden');

      const openedAt = performance.now();
      let dismissed = false;
      const finishFlash = () => {
        if (dismissed) return;
        dismissed = true;
        clearTimeout(autoTimer);
        els.passFlash.removeEventListener('pointerdown', onTapContinue);
        cancelPassFlash = null;
        els.passFlash.classList.add('hidden');
        advanceAfterLevel(idx);
      };
      const onTapContinue = () => {
        if (performance.now() - openedAt < 260) return;
        sound.click();
        finishFlash();
      };
      const durationMs = state.fastMode ? 700 : 2100;
      const autoTimer = setTimeout(finishFlash, durationMs);
      els.passFlash.addEventListener('pointerdown', onTapContinue);
      cancelPassFlash = () => {
        dismissed = true;
        clearTimeout(autoTimer);
        els.passFlash.removeEventListener('pointerdown', onTapContinue);
        els.passFlash.classList.add('hidden');
      };
    },
    raf: (fn) => {
      const id = requestAnimationFrame((ts) => {
        rafs.delete(id);
        fn(ts);
      });
      rafs.add(id);
      return id;
    },
    timeout: (fn, ms) => {
      const id = setTimeout(() => {
        timeouts.delete(id);
        fn();
      }, ms);
      timeouts.add(id);
      return id;
    },
    interval: (fn, ms) => {
      const id = setInterval(fn, ms);
      intervals.add(id);
      return id;
    },
    on: (target, event, handler, options) => {
      target.addEventListener(event, handler, options);
      listeners.push({ target, event, handler, options });
    },
    onUnmount: (fn) => { customUnmount = fn; }
  };

  activeCleanup = () => {
    rafs.forEach((id) => cancelAnimationFrame(id));
    timeouts.forEach((id) => clearTimeout(id));
    intervals.forEach((id) => clearInterval(id));
    listeners.forEach(({ target, event, handler, options }) => {
      target.removeEventListener(event, handler, options);
    });
    if (customUnmount) {
      try { customUnmount(); } catch (_) {}
    }
  };

  level.mount(ctx);
}

function advanceAfterLevel(completedIdx) {
  const nextIdx = completedIdx + 1;
  if (nextIdx >= LEVELS.length) {
    finishGame();
    return;
  }
  const prevChapter = LEVELS[completedIdx].chapter;
  const nextChapter = LEVELS[nextIdx].chapter;

  if (!state.fastMode && nextChapter !== prevChapter && CHAPTERS[nextChapter]) {
    showChapterInterlude(CHAPTERS[nextChapter], () => {
      startTimer();
      loadLevel(nextIdx);
    });
  } else {
    startTimer();
    loadLevel(nextIdx);
  }
}

function showChapterInterlude(ch, onDone) {
  pauseTimer();
  if (els.chapterArt && ch.art) els.chapterArt.src = ch.art;
  els.chapterTag.textContent = ch.tag;
  els.chapterName.textContent = ch.name;
  els.chapterDesc.textContent = ch.desc;
  els.chapterOverlay.classList.remove('hidden');

  const openedAt = performance.now();
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    clearTimeout(autoTimer);
    els.chapterOverlay.removeEventListener('pointerdown', onTap);
    cancelChapterOverlay = null;
    els.chapterOverlay.classList.add('hidden');
    onDone();
  };
  const onTap = () => {
    if (performance.now() - openedAt < 260) return;
    sound.click();
    done();
  };
  const autoTimer = setTimeout(done, 4200);
  els.chapterOverlay.addEventListener('pointerdown', onTap);
  cancelChapterOverlay = () => {
    finished = true;
    clearTimeout(autoTimer);
    els.chapterOverlay.removeEventListener('pointerdown', onTap);
    els.chapterOverlay.classList.add('hidden');
  };
}

function skipCurrentLevel() {
  if (levelSettled) return;
  levelSettled = true;
  if (!state.started) startTimer();
  cleanupCurrentLevel();

  state.skipCount += 1;
  state.rawSus = Math.min(99.9, state.rawSus + 15);
  sound.click();
  setRoast('喊“俺不中嘞”走低配跳过通道啦？本小姐拿小本本极其认真地记下了 (+30s)', 'pout');
  showToast('🤖 俺不中嘞通道生效：罚时 +30s，硅基嫌疑 +15%');
  updateHud();
  advanceAfterLevel(state.currentIdx);
}

async function finishGame(isMockPreview = false) {
  clearTransientOverlays();
  cleanupCurrentLevel();
  pauseTimer();
  els.body.dataset.mood = 'cert';
  els.gameCard.classList.add('hidden');
  els.resultScreen.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const runSnapshot = isMockPreview
    ? {
        rawMs: 92180,
        skipCount: 0,
        totalFails: 3,
        rawSus: 14,
        levelFails: { 6: 2, 17: 1 },
        flags: {
          perfectStealth: true,
          stealthCatches: 0,
          stealthTimeLeft: 4.3,
          godTiming: true,
          blindSec: 5.01,
          blindDiff: 0.01,
          circleScore: 93.8
        }
      }
    : {
        rawMs: getCurrentRawMs(),
        skipCount: state.skipCount,
        totalFails: state.totalFails,
        rawSus: state.rawSus,
        levelFails: state.levelFails,
        flags: state.flags
      };

  const ev = evaluateRun(runSnapshot, LEVELS);
  state.lastEval = ev;

  const savedName = toySDK.getPlayerName();
  els.playerNameInput.value = savedName;
  els.resultSub.textContent = `综合战力 ${ev.powerScore}/1000（超越全站 ${ev.beatPercent}% 人类）｜【${ev.grade} · ${ev.gradeLabel}】`;
  await renderCertImage(savedName);

  if (!isMockPreview) {
    toySDK.recordCompletion({
      effectiveMs: ev.effectiveMs,
      purity: ev.humanPurity,
      title: ev.title,
      badges: ev.subBadges
    });
  }
}

async function renderCertImage(name) {
  if (!state.lastEval) return;
  const dataUrl = await renderCertificateDataURL(state.lastEval, name);
  state.lastCertUrl = dataUrl;
  els.certImage.src = dataUrl;
}

function resetGame(fastMode = false) {
  clearTransientOverlays();
  cleanupCurrentLevel();
  pauseTimer();
  stopConfetti();
  state.started = false;
  state.fastMode = fastMode;
  state.currentIdx = 0;
  state.timerBaseMs = 0;
  state.timerStartPerf = 0;
  state.extraPenaltyMs = 0;
  state.rawSus = 0;
  state.skipCount = 0;
  state.totalFails = 0;
  state.levelFails = {};
  state.flags = {};
  updateHud();
  loadLevel(0);
  if (fastMode) showToast('⚡ 速通模式开启：直面大小姐 20 连拷问！');
}

/* ==========================================================================
   Leaderboard Modal
   ========================================================================== */
async function openLeaderboard(manual = false) {
  els.rankModal.classList.remove('hidden');
  els.rankStatus.classList.add('hidden');
  els.rankList.innerHTML = '<div style="text-align:center;padding:24px;color:#8880A8;font-size:13px;">正在读取星穹人类速通榜...</div>';

  const res = await toySDK.fetchLeaderboard({ manual });
  els.rankSourceNote.textContent = res.isMock
    ? '本地演示榜单 · 上线 Toy 后自动同步全站'
    : 'Bilibili Toy 星穹全站周榜 · 同分先到先赢';

  if (res.rateLimited) {
    els.rankStatus.textContent = `⚠️ ${res.message}`;
    els.rankStatus.classList.remove('hidden');
  } else if (res.cooldownSec) {
    els.rankStatus.textContent = `⏳ 刷新太快啦，大小姐让你 ${res.cooldownSec} 秒后再试`;
    els.rankStatus.classList.remove('hidden');
  } else if (!res.ok && res.message) {
    els.rankStatus.textContent = res.message;
    els.rankStatus.classList.remove('hidden');
  }

  const items = res.items || [];
  if (!items.length) {
    els.rankList.innerHTML = '<div style="text-align:center;padding:24px;color:#8880A8;font-size:13px;">暂无通关人类，快来抢占大小姐首席骑士！</div>';
  } else {
    els.rankList.innerHTML = items.map((item, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${item.rank || idx + 1}`;
      const topCls = idx < 3 ? ` top-${idx + 1}` : '';
      return `
        <div class="rank-item${topCls} ${item.isMe ? 'is-me' : ''}">
          <span class="rank-pos">${medal}</span>
          <span class="rank-name">${escapeHtml(item.name)}${item.isMe ? ' (我)' : ''}</span>
          <span class="rank-time">${formatMs(item.effectiveMs)}</span>
        </div>
      `;
    }).join('');
  }

  const best = toySDK.saveData.bestEffectiveMs;
  els.rankMyBar.textContent = best != null
    ? `我的历史最佳有效耗时：${formatMs(best)}（累计陪大小姐通关 ${toySDK.saveData.clearCount} 次）`
    : '完成全部 20 道试炼即可登上大小姐星穹周榜✦';
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

/* ==========================================================================
   Starlight Confetti Celebration
   ========================================================================== */
function launchConfetti() {
  const c = els.confettiCanvas;
  c.classList.remove('hidden');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = window.innerWidth * dpr;
  c.height = window.innerHeight * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const colors = ['#7BC4FA', '#B8A2F7', '#DFBA6E', '#F472B6', '#FCE6AE', '#FFFFFF'];
  const pieces = Array.from({ length: 78 }, () => ({
    x: Math.random() * window.innerWidth,
    y: -20 - Math.random() * 140,
    vx: (Math.random() - 0.5) * 3.2,
    vy: 2.0 + Math.random() * 3.8,
    size: 6 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.18,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  const start = performance.now();
  const loop = (now) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    pieces.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      // 4-point star confetti!
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? p.size : p.size * 0.36;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    if (elapsed < 3400) {
      confettiRafId = requestAnimationFrame(loop);
    } else {
      stopConfetti();
    }
  };
  confettiRafId = requestAnimationFrame(loop);
}

function stopConfetti() {
  cancelAnimationFrame(confettiRafId);
  els.confettiCanvas.classList.add('hidden');
}

/* ==========================================================================
   Event Wiring & Debug Toolbar
   ========================================================================== */
function setupBindings() {
  // Starlight / Dawn toggle
  const THEME_KEY = 'gemini_captcha_theme_v1';
  let curTheme = 'starlight';
  try { curTheme = localStorage.getItem(THEME_KEY) || 'starlight'; } catch (_) {}
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (t) => {
    curTheme = t === 'dawn' ? 'dawn' : 'starlight';
    els.body.dataset.theme = curTheme;
    if (els.btnTheme) els.btnTheme.textContent = curTheme === 'dawn' ? '☀️' : '🌙';
    if (themeMeta) themeMeta.setAttribute('content', curTheme === 'dawn' ? '#EAE4FA' : '#1A1540');
    try { localStorage.setItem(THEME_KEY, curTheme); } catch (_) {}
  };
  applyTheme(curTheme);
  if (els.btnTheme) {
    els.btnTheme.addEventListener('click', () => {
      sound.click();
      applyTheme(curTheme === 'starlight' ? 'dawn' : 'starlight');
      showToast(curTheme === 'starlight' ? '🌙 已切换：星夜占星宫殿' : '☀️ 已切换：晨曦白金圣殿');
    });
  }

  // Poke Gemini Ojou-sama avatar easter egg
  let pokeIdx = 0;
  if (els.portraitFrame) {
    els.portraitFrame.addEventListener('click', () => {
      const line = POKE_LINES[pokeIdx % POKE_LINES.length];
      pokeIdx += 1;
      if (line.mood === 'shy') sound.meow();
      else sound.dodge();
      setRoast(line.text, line.mood);
    });
  }

  // Footer links playful easter egg
  if (els.footerLinks) {
    els.footerLinks.addEventListener('click', () => {
      sound.click();
      setRoast('想点条款走后门？不知道，我的身材很曼妙♪ 乖乖把 20 关做完吧！', 'wink');
    });
  }

  els.btnMute.addEventListener('click', () => {
    const muted = sound.toggleMute();
    els.btnMute.textContent = muted ? '🔇' : '🔊';
    showToast(muted ? '已静音' : '音效已开启');
  });

  els.btnRank.addEventListener('click', () => { sound.click(); openLeaderboard(false); });
  els.btnResultRank.addEventListener('click', () => { sound.click(); openLeaderboard(false); });
  els.btnCloseRank.addEventListener('click', () => els.rankModal.classList.add('hidden'));
  els.rankModal.addEventListener('click', (e) => {
    if (e.target === els.rankModal) els.rankModal.classList.add('hidden');
  });
  els.btnRefreshRank.addEventListener('click', () => openLeaderboard(true));

  els.btnSkip.addEventListener('click', () => skipCurrentLevel());

  els.btnRenameCert.addEventListener('click', async () => {
    const name = els.playerNameInput.value.trim() || '星庭纯血人类';
    toySDK.setPlayerName(name);
    await renderCertImage(name);
    sound.hammer();
    showToast('✦ 大小姐已为你重新亲签盖章！');
  });

  els.btnCopyShare.addEventListener('click', async () => {
    if (!state.lastEval) return;
    const text = state.lastEval.shareCopy;
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 已复制！快去评论区晒出大小姐的评语');
    } catch (_) {
      window.prompt('复制下方晒分文案发到评论区：', text);
    }
    sound.click();
  });

  els.btnDownloadCert.addEventListener('click', () => {
    if (!state.lastCertUrl) return;
    const a = document.createElement('a');
    a.href = state.lastCertUrl;
    a.download = `Gemini大小姐亲签_人类纯度证书_${state.lastEval.grade}.png`;
    a.click();
    sound.click();
    showToast('💾 高清证书已开始下载');
  });

  els.btnReplay.addEventListener('click', () => { sound.click(); resetGame(false); });
  els.btnFastReplay.addEventListener('click', () => { sound.click(); resetGame(true); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.timerRunning) {
      pauseTimer();
      state._wasRunningBeforeHide = true;
    } else if (!document.hidden && state._wasRunningBeforeHide && !els.gameCard.classList.contains('hidden')) {
      state._wasRunningBeforeHide = false;
      startTimer();
    }
  });

  // Debug toolbar
  const urlDebug = new URLSearchParams(window.location.search).get('debug');
  const debugEnabled = urlDebug === '1' || (DEFAULT_DEBUG && urlDebug !== '0');
  if (debugEnabled) {
    els.debugBar.classList.remove('hidden');
    els.debugBar.classList.add('collapsed');
    els.dbgSelect.innerHTML = LEVELS.map((lv, i) => `<option value="${i}">Lv.${lv.id} ${lv.title}</option>`).join('');
    els.dbgToggle.addEventListener('click', () => els.debugBar.classList.toggle('collapsed'));
    els.dbgSelect.addEventListener('change', () => {
      if (!state.started) startTimer();
      loadLevel(Number(els.dbgSelect.value));
    });
    els.dbgPrev.addEventListener('click', () => {
      if (!state.started) startTimer();
      loadLevel(Math.max(0, state.currentIdx - 1));
    });
    els.dbgNext.addEventListener('click', () => {
      if (!state.started) startTimer();
      loadLevel(Math.min(LEVELS.length - 1, state.currentIdx + 1));
    });
    els.dbgCert.addEventListener('click', () => finishGame(true));
    els.dbg307.addEventListener('click', () => {
      toySDK.force307044 = !toySDK.force307044;
      showToast(toySDK.force307044 ? '🧪 已开启 307044 模拟限流' : '🧪 已关闭 307044 模拟');
      if (toySDK.force307044) openLeaderboard(true);
    });
  }
}

async function boot() {
  setupBindings();
  await toySDK.init();
  loadLevel(0);
}

boot();
