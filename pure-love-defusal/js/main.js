import { sound } from './audio.js';
import { toySDK } from './toy-sdk.js';
import { EXPRESSION_META, getArtSrc, getBgUrl, preloadAllArt } from './art.js';
import { evaluateRun, formatMs, renderCertificateDataURL } from './poster.js';
import { LEVELS, CHAPTERS } from './levels/index.js';

/**
 * Set DEFAULT_DEBUG = false before publishing to Bilibili Toy production.
 * Automated by scripts/build.mjs; also toggleable via ?debug=1.
 */
const DEFAULT_DEBUG = true;

// Canvas roundRect polyfill for older iOS WebViews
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

preloadAllArt();

const PASS_CHIBIS = {
  happy: 'chibi-cheer',
  love:  'chibi-cheer',
  blush: 'chibi-blush',
  pout:  'chibi-blush',
  smug:  'chibi-welcome',
  panic: 'chibi-panic',
  cry:   'chibi-panic',
  shock: 'chibi-panic'
};

const POKE_LINES = [
  { text: '呀啊！别突然戳我的樱花发卡啦，发卡歪掉就不好看了……', mood: 'blush' },
  { text: '哼！现在是紧急拆雷时间，不是让你调戏青梅竹马的时候啦！', mood: 'pout' },
  { text: '你、你再戳的话……我可就要把编剧叫过来写《白色相簿》剧本了哦！', mood: 'smug' },
  { text: '笨蛋……其实有你在旁边守着，我才不怕那些胃痛 Flag 呢。', mood: 'love' },
  { text: '呜哇！专心拆雷啦，你看男主又快说出口什么不得了的台词了！', mood: 'panic' },
  { text: '只要不让我剪短发、不让黄毛靠近，今天的纯爱就是 100% 满分♪', mood: 'happy' }
];

const els = {
  body: document.body,
  sceneBackdrop: document.getElementById('sceneBackdrop'),
  petalCanvas: document.getElementById('petalCanvas'),
  hudLevel: document.getElementById('hudLevel'),
  hudTimer: document.getElementById('hudTimer'),
  hudPain: document.getElementById('hudPain'),
  hudPainFill: document.getElementById('hudPainFill'),
  btnTheme: document.getElementById('btnTheme'),
  btnRank: document.getElementById('btnRank'),
  btnMute: document.getElementById('btnMute'),
  gameCard: document.getElementById('gameCard'),
  progressStrip: document.getElementById('progressStrip'),
  brandOrg: document.getElementById('brandOrg'),
  levelTitle: document.getElementById('levelTitle'),
  epChip: document.getElementById('epChip'),
  promptTag: document.getElementById('promptTag'),
  levelPrompt: document.getElementById('levelPrompt'),
  stage: document.getElementById('stage'),
  vnBar: document.getElementById('vnBar'),
  portraitFrame: document.getElementById('portraitFrame'),
  heroinePortrait: document.getElementById('heroinePortrait'),
  vnSpeaker: document.getElementById('vnSpeaker'),
  vnMoodTag: document.getElementById('vnMoodTag'),
  vnText: document.getElementById('vnText'),
  btnSkip: document.getElementById('btnSkip'),
  statusNote: document.getElementById('statusNote'),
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
  painScore: 0,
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
let skipRevealTimer = 0;
let pokeIdx = 0;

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

function showToast(msg, ms = 2600) {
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

function syncBackdropImage() {
  const theme = els.body.dataset.theme;
  const ch = Number(els.body.dataset.chapter || 1);
  let url = null;
  if (ch === 4) url = getBgUrl('bg-fireworks') || getBgUrl(theme === 'sunset' ? 'bg-sunset' : 'bg-sakura');
  else url = getBgUrl(theme === 'sunset' ? 'bg-sunset' : 'bg-sakura');

  if (url) {
    els.sceneBackdrop.style.backgroundImage = `url("${url}")`;
    els.sceneBackdrop.classList.add('has-image');
  } else {
    els.sceneBackdrop.style.backgroundImage = '';
    els.sceneBackdrop.classList.remove('has-image');
  }
}

function renderProgressStrip() {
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

  const pain = Math.min(99, Math.round(state.painScore));
  els.hudPain.textContent = `${pain}%`;
  els.hudPainFill.style.width = `${pain}%`;
  els.hudPain.classList.remove('warn', 'danger');
  if (pain >= 65) {
    els.hudPain.classList.add('danger');
    els.body.dataset.heat = '2';
  } else if (pain >= 30) {
    els.hudPain.classList.add('warn');
    els.body.dataset.heat = '1';
  } else {
    els.body.dataset.heat = '0';
  }
  renderProgressStrip();
}

function setDialogue(text, mood = 'happy') {
  const safeMood = EXPRESSION_META[mood] ? mood : 'happy';
  const meta = EXPRESSION_META[safeMood];
  els.vnBar.dataset.mood = safeMood;
  els.vnMoodTag.textContent = meta.tag;
  els.vnText.textContent = text;
  const nextSrc = getArtSrc(meta.key);
  if (els.heroinePortrait.getAttribute('src') !== nextSrc) {
    els.heroinePortrait.setAttribute('src', nextSrc);
  }
  els.portraitFrame.classList.remove('pop');
  void els.portraitFrame.offsetWidth;
  els.portraitFrame.classList.add('pop');
}

function showSkipButton() {
  els.btnSkip.classList.remove('hidden');
  els.statusNote.classList.add('hidden');
}

function hideSkipButton() {
  els.btnSkip.classList.add('hidden');
  els.statusNote.classList.remove('hidden');
}

function triggerCardShake() {
  els.gameCard.classList.remove('shake');
  void els.gameCard.offsetWidth;
  els.gameCard.classList.add('shake');
}

function showPassFlash(msg, mood = 'love') {
  return new Promise((resolve) => {
    const chibiKey = PASS_CHIBIS[mood] || 'chibi-cheer';
    els.passChibi.src = getArtSrc(chibiKey);
    els.passFlashMsg.textContent = msg || '完美拆雷！纯爱稳如老狗♪';
    els.passFlash.classList.remove('hidden');

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(autoTimer);
      els.passFlash.removeEventListener('pointerdown', onTap);
      els.passFlash.classList.add('hidden');
      cancelPassFlash = null;
      resolve();
    };
    const onTap = () => done();
    const autoTimer = setTimeout(done, state.fastMode ? 480 : 1280);
    els.passFlash.addEventListener('pointerdown', onTap);
    cancelPassFlash = done;
  });
}

function showChapterOverlay(chapterMeta) {
  return new Promise((resolve) => {
    els.chapterArt.src = getArtSrc(chapterMeta.art || 'chibi-welcome');
    els.chapterTag.textContent = chapterMeta.tag;
    els.chapterName.textContent = chapterMeta.name;
    els.chapterDesc.textContent = chapterMeta.desc;
    els.chapterOverlay.classList.remove('hidden');

    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      els.chapterOverlay.removeEventListener('pointerdown', onTap);
      els.chapterOverlay.classList.add('hidden');
      cancelChapterOverlay = null;
      resolve();
    };
    const onTap = () => {
      sound.click();
      done();
    };
    els.chapterOverlay.addEventListener('pointerdown', onTap);
    cancelChapterOverlay = done;
  });
}

function unmountCurrentLevel() {
  clearTimeout(skipRevealTimer);
  if (typeof activeCleanup === 'function') {
    try { activeCleanup(); } catch (_) {}
  }
  activeCleanup = null;
  els.stage.innerHTML = '';
}

async function loadLevel(idx, { showChapter = true } = {}) {
  clearTransientOverlays();
  unmountCurrentLevel();

  if (idx >= LEVELS.length) {
    await showResultScreen();
    return;
  }

  const prevChapter = state.currentIdx > 0 && LEVELS[state.currentIdx - 1]
    ? LEVELS[state.currentIdx - 1].chapter
    : 0;

  state.currentIdx = idx;
  levelSettled = false;

  const lv = LEVELS[idx];
  els.gameCard.classList.remove('hidden');
  els.resultScreen.classList.add('hidden');
  els.body.dataset.chapter = String(lv.chapter);
  syncBackdropImage();

  els.levelTitle.textContent = lv.title;
  els.epChip.textContent = lv.chip || `EP.${String(lv.id).padStart(2, '0')}`;
  els.promptTag.textContent = lv.tag || '拆雷';
  els.levelPrompt.textContent = lv.prompt;
  setDialogue(lv.initialLine, lv.initialMood || 'happy');
  hideSkipButton();
  updateHud();

  if (els.dbgSelect && els.dbgSelect.options.length) {
    els.dbgSelect.value = String(idx);
  }

  // Show chapter interlude when entering chapter 2, 3, or 4 (unless fastMode)
  if (showChapter && !state.fastMode && idx > 0 && lv.chapter !== prevChapter) {
    const chMeta = CHAPTERS.find((c) => c.id === lv.chapter);
    if (chMeta) {
      pauseTimer();
      await showChapterOverlay(chMeta);
      if (state.started) startTimer();
    }
  }

  // Build scoped lifecycle context so every listener/timer/RAF auto-cleans on exit
  const cleanups = [];
  const ctx = {
    stageEl: els.stage,
    audio: sound,
    state,
    getArtSrc,
    startTimer,
    setFlag(k, v) {
      state.flags[k] = v;
    },
    say(text, mood = 'happy') {
      setDialogue(text, mood);
    },
    on(target, type, fn, opts) {
      if (!target) return;
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    },
    timeout(fn, ms) {
      const id = setTimeout(fn, ms);
      cleanups.push(() => clearTimeout(id));
      return id;
    },
    interval(fn, ms) {
      const id = setInterval(fn, ms);
      cleanups.push(() => clearInterval(id));
      return id;
    },
    raf(fn) {
      const id = requestAnimationFrame(fn);
      cleanups.push(() => cancelAnimationFrame(id));
      return id;
    },
    addCleanup(fn) {
      if (typeof fn === 'function') cleanups.push(fn);
    },
    fail(msg, { mood = 'cry', pain = 9 } = {}) {
      if (levelSettled) return;
      sound.fail();
      triggerCardShake();
      state.totalFails += 1;
      state.levelFails[lv.id] = (state.levelFails[lv.id] || 0) + 1;
      state.painScore = Math.min(99, state.painScore + pain);
      updateHud();
      setDialogue(msg || '呜哇！胃痛值上升了，快重新拆雷呀！', mood);
      if (state.levelFails[lv.id] >= 3) {
        showSkipButton();
      }
    },
    async pass({ msg = '拆雷成功！纯爱防线固若金汤♥', mood = 'love', penaltyMs = 0 } = {}) {
      if (levelSettled) return;
      levelSettled = true;
      startTimer();
      if (penaltyMs > 0) state.extraPenaltyMs += penaltyMs;
      // Mild pain relief when clearing cleanly!
      if (!state.levelFails[lv.id]) {
        state.painScore = Math.max(0, state.painScore - 2);
      }
      sound.pass();
      setDialogue(msg, mood);
      updateHud();
      unmountCurrentLevel();
      await showPassFlash(msg, mood);
      loadLevel(idx + 1, { showChapter: true });
    }
  };

  activeCleanup = () => {
    while (cleanups.length) {
      const fn = cleanups.pop();
      try { fn(); } catch (_) {}
    }
  };

  // Reveal emergency skip button after 18s on any level so nobody gets stuck
  skipRevealTimer = setTimeout(() => {
    if (!levelSettled && state.currentIdx === idx) showSkipButton();
  }, 18000);

  lv.mount(ctx);
}

async function showResultScreen() {
  pauseTimer();
  unmountCurrentLevel();
  els.gameCard.classList.add('hidden');
  els.resultScreen.classList.remove('hidden');
  sound.fanfare();
  launchConfetti();

  const evalData = evaluateRun(
    {
      rawMs: getCurrentRawMs(),
      skipCount: state.skipCount,
      totalFails: state.totalFails,
      painScore: state.painScore,
      levelFails: state.levelFails,
      flags: state.flags
    },
    LEVELS
  );
  state.lastEval = evalData;
  els.playerNameInput.value = toySDK.getPlayerName();
  els.resultSub.textContent = `【${evalData.grade} 级 · ${evalData.title}】战力 ${evalData.powerScore} · 超越全站 ${evalData.beatPercent}% 拆弹员`;

  const unlockedBadges = evalData.achievements.filter((a) => a.unlocked).map((a) => a.id);
  toySDK.recordCompletion({
    effectiveMs: evalData.effectiveMs,
    purity: evalData.pureLovePurity,
    title: evalData.title,
    badges: unlockedBadges
  });

  await regenerateCertificate();
}

async function regenerateCertificate() {
  if (!state.lastEval) return;
  const url = await renderCertificateDataURL(state.lastEval, toySDK.getPlayerName());
  state.lastCertUrl = url;
  els.certImage.src = url;
}

function buildShareCopyText() {
  const ev = state.lastEval;
  if (!ev) return '';
  const lit = ev.achievements.filter((a) => a.unlocked).map((a) => `${a.icon}${a.name}`).join(' ');
  return [
    `🌸 我刚通关了《纯爱战神：紧急拆雷》全部 16 个恋爱番名场面！`,
    `🏆 战力 ${ev.powerScore}（${ev.grade} 级 · 超越全站 ${ev.beatPercent}% 拆弹员）`,
    `💘 称号：【${ev.title}】｜⏱ 速通 ${formatMs(ev.effectiveMs)}｜💗 纯爱防线 ${ev.pureLovePurity}%`,
    lit ? `✨ 解锁成就：${lit}` : `💊 险些被胃痛编剧拿捏，评论区有纯爱大佬敢来刷记录吗？`,
    `#纯爱战神紧急拆雷 #BilibiliToy #二次元小游戏`
  ].join('\n');
}

function resetGame({ fastMode = false } = {}) {
  clearTransientOverlays();
  unmountCurrentLevel();
  pauseTimer();
  state.started = false;
  state.fastMode = fastMode;
  state.currentIdx = 0;
  state.timerRunning = false;
  state.timerBaseMs = 0;
  state.timerStartPerf = 0;
  state.extraPenaltyMs = 0;
  state.painScore = 0;
  state.skipCount = 0;
  state.totalFails = 0;
  state.levelFails = {};
  state.flags = {};
  state.lastEval = null;
  loadLevel(0, { showChapter: false });
}

/* =========================================================================
   Leaderboard Modal
   ========================================================================= */
async function openLeaderboard(manual = false) {
  els.rankModal.classList.remove('hidden');
  els.rankStatus.classList.add('hidden');
  const res = await toySDK.fetchLeaderboard({ manual });

  if (res.cooldownSec) {
    showToast(`榜单冷却中，请 ${res.cooldownSec} 秒后再刷新`);
  }
  if (res.message) {
    els.rankStatus.textContent = res.message;
    els.rankStatus.classList.remove('hidden');
  }
  els.rankSourceNote.textContent = res.isMock
    ? '本地模拟周榜（上架 B 站后自动切换全站榜）'
    : 'Bilibili Toy 全站周榜 · 60s 缓存';

  const items = res.items || [];
  els.rankList.innerHTML = items.map((it) => `
    <div class="rank-item ${it.isMe ? 'me' : ''}">
      <span class="rank-num">${it.rank}</span>
      <div class="rank-info">
        <div class="rank-name">${escapeHtml(it.name)}${it.isMe ? ' (我)' : ''}</div>
        <div class="rank-title">${escapeHtml(it.title || '樱丘学园特级纯爱战神')}</div>
      </div>
      <span class="rank-time tabular">${formatMs(it.effectiveMs)}</span>
    </div>
  `).join('');

  const best = toySDK.saveData.bestEffectiveMs;
  els.rankMyBar.textContent = best != null
    ? `我的历史最佳：${formatMs(best)} · 已守护纯爱 ${toySDK.saveData.clearCount || 0} 次`
    : '通关全部 16 个名场面后自动登榜！';
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* =========================================================================
   Sakura Petals Ambient Canvas & Victory Confetti
   ========================================================================= */
function initSakuraPetals() {
  const canvas = els.petalCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  const petals = [];
  const COUNT = 22;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < COUNT; i++) {
    petals.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 4 + Math.random() * 5.5,
      vx: -0.35 - Math.random() * 0.55,
      vy: 0.65 + Math.random() * 0.9,
      ang: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.04,
      sway: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.4
    });
  }

  function loop() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, w, h);
      const isNight = els.body.dataset.chapter === '4' || els.body.dataset.theme === 'sunset';
      for (const p of petals) {
        p.sway += 0.02;
        p.x += p.vx + Math.sin(p.sway) * 0.45;
        p.y += p.vy;
        p.ang += p.spin;
        if (p.y > h + 18) {
          p.y = -14;
          p.x = Math.random() * (w + 80);
        }
        if (p.x < -20) p.x = w + 16;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.ang);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = isNight ? '#FFB6D5' : '#FF8BB3';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function launchConfetti() {
  const canvas = els.confettiCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  cancelAnimationFrame(confettiRafId);
  canvas.classList.remove('hidden');

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#FF4D88', '#FF8BB3', '#FBBF24', '#38BDF8', '#A78BFA', '#34D399'];
  const pieces = Array.from({ length: 85 }, () => ({
    x: w * 0.5 + (Math.random() - 0.5) * 140,
    y: h * 0.28,
    vx: (Math.random() - 0.5) * 11,
    vy: -6 - Math.random() * 9,
    size: 5 + Math.random() * 6,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.25,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));

  let frames = 0;
  function step() {
    frames += 1;
    ctx.clearRect(0, 0, w, h);
    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.26;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y < h + 30) alive++;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
      ctx.restore();
    }
    if (alive > 0 && frames < 190) {
      confettiRafId = requestAnimationFrame(step);
    } else {
      canvas.classList.add('hidden');
    }
  }
  confettiRafId = requestAnimationFrame(step);
}

/* =========================================================================
   Event Wiring & Initialization
   ========================================================================= */
function bindUIEvents() {
  els.btnTheme.addEventListener('click', () => {
    sound.click();
    const next = els.body.dataset.theme === 'sakura' ? 'sunset' : 'sakura';
    els.body.dataset.theme = next;
    els.btnTheme.textContent = next === 'sakura' ? '🌅' : '🌸';
    syncBackdropImage();
    showToast(next === 'sakura' ? '🌸 已切换：春日樱吹雪' : '🌅 已切换：放学后夕阳天台', 1600);
  });

  els.btnMute.addEventListener('click', () => {
    const muted = sound.toggleMute();
    els.btnMute.textContent = muted ? '🔇' : '🔊';
    showToast(muted ? '已静音' : '音效已开启', 1200);
  });

  els.btnRank.addEventListener('click', () => {
    sound.click();
    openLeaderboard(false);
  });

  els.btnResultRank.addEventListener('click', () => {
    sound.click();
    openLeaderboard(false);
  });

  els.btnCloseRank.addEventListener('click', () => {
    sound.click();
    els.rankModal.classList.add('hidden');
  });

  els.rankModal.addEventListener('click', (e) => {
    if (e.target === els.rankModal) els.rankModal.classList.add('hidden');
  });

  els.btnRefreshRank.addEventListener('click', () => {
    sound.click();
    openLeaderboard(true);
  });

  els.portraitFrame.addEventListener('click', () => {
    sound.pop();
    const line = POKE_LINES[pokeIdx % POKE_LINES.length];
    pokeIdx += 1;
    setDialogue(line.text, line.mood);
  });

  els.footerLinks.addEventListener('click', () => {
    sound.click();
    showToast('纯爱守则：不许剪短发、不许黄毛进场、烟花必须静音！', 2600);
  });

  els.btnSkip.addEventListener('click', async () => {
    if (levelSettled) return;
    levelSettled = true;
    startTimer();
    sound.fail();
    state.skipCount += 1;
    state.painScore = Math.min(99, state.painScore + 12);
    state.extraPenaltyMs += 30000;
    updateHud();
    unmountCurrentLevel();
    await showPassFlash('已吞下强效胃药跳过本集（有效耗时 +30s）', 'panic');
    loadLevel(state.currentIdx + 1, { showChapter: true });
  });

  els.btnRenameCert.addEventListener('click', async () => {
    sound.stamp();
    toySDK.setPlayerName(els.playerNameInput.value);
    await regenerateCertificate();
    showToast('🌸 星野樱已为你重新盖章署名！', 1800);
  });

  els.btnCopyShare.addEventListener('click', async () => {
    sound.click();
    const text = buildShareCopyText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 已复制评论区晒分文案，快去贴吧/评论区约战！');
    } catch (_) {
      showToast('复制失败，请长按保存海报图直接晒图！');
    }
  });

  els.btnDownloadCert.addEventListener('click', () => {
    if (!state.lastCertUrl) return;
    sound.click();
    const a = document.createElement('a');
    a.href = state.lastCertUrl;
    a.download = `纯爱战神执勤评估书_${state.lastEval ? state.lastEval.grade : 'S'}.png`;
    a.click();
  });

  els.btnReplay.addEventListener('click', () => {
    sound.click();
    resetGame({ fastMode: false });
  });

  els.btnFastReplay.addEventListener('click', () => {
    sound.click();
    resetGame({ fastMode: true });
    showToast('⚡ 已开启速通无过场模式！');
  });

  // Debug toolbar
  const urlDebug = new URLSearchParams(window.location.search).get('debug') === '1';
  if (DEFAULT_DEBUG || urlDebug) {
    els.debugBar.classList.remove('hidden');
    els.debugBar.classList.add('collapsed');
    els.dbgSelect.innerHTML = LEVELS.map((lv, i) => `<option value="${i}">EP.${String(lv.id).padStart(2, '0')} ${lv.title}</option>`).join('');

    els.dbgToggle.addEventListener('click', () => {
      els.debugBar.classList.toggle('collapsed');
    });
    els.dbgPrev.addEventListener('click', () => {
      loadLevel(Math.max(0, state.currentIdx - 1), { showChapter: false });
    });
    els.dbgNext.addEventListener('click', () => {
      loadLevel(Math.min(LEVELS.length - 1, state.currentIdx + 1), { showChapter: false });
    });
    els.dbgSelect.addEventListener('change', () => {
      loadLevel(Number(els.dbgSelect.value), { showChapter: false });
    });
    els.dbgCert.addEventListener('click', () => {
      state.started = true;
      state.timerBaseMs = 84210;
      state.flags.heartbeatSec = 1.32;
      state.flags.heartbeatDiff = 0.006;
      state.flags.heartScore = 93.4;
      state.flags.resistedNtrButton = true;
      state.flags.perfectFireworks = true;
      showResultScreen();
    });
    els.dbg307.addEventListener('click', () => {
      toySDK.force307044 = !toySDK.force307044;
      showToast(toySDK.force307044 ? '已开启 307044 频控模拟' : '已关闭 307044 频控模拟');
    });
  }
}

async function boot() {
  await toySDK.init();
  bindUIEvents();
  initSakuraPetals();
  syncBackdropImage();
  loadLevel(0, { showChapter: false });
}

boot();
