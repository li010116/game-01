/**
 * Fast Canvas & DOM Art Asset Manager for 《深度拼装：大肥鱼单挑大模型》
 */
import { CUSTOM_ART } from './art-manifest.js';

export const SKIN_DEFS = {
  academy: {
    id: 'academy',
    code: 'SKIN 01',
    short: '深海鲸姬',
    name: '深海鲸姬 · R1 原皮',
    bgWord: 'DEEPWHALE',
    standing: 'whale-standing',
    chibi: 'whale-chibi',
    cutin: 'whale-cutin',
    ultTag: 'EX THINK · 深度思考解放',
    ultTitle: '<think> 开源鲸落 · 深海极光潮',
    ultShort: '开源深海鲸落',
    thunderTitle: '千亿参数 · 苍穹天罚雷域',
    meltTitle: '绝对零度 × GPU 相变核爆',
    prismTitle: '满血 R1 · 全频谱轨道射线',
    accent: '#38BDF8',
    quote: '“思考 0.3 秒——回路验证通过，开源平推收工。”'
  },
  pajama: {
    id: 'pajama',
    code: 'SKIN 02',
    short: '摸鱼睡衣',
    name: '摸鱼睡衣 · 巨鲸炮台',
    bgWord: 'PAJAMA // R1',
    standing: 'pajama-standing',
    chibi: 'pajama-chibi',
    cutin: 'pajama-cutin',
    ultTag: 'PAJAMA OVERCLOCK · 睡衣巨鲸炮',
    ultTitle: '抱紧大肥鱼 · 深海巨鲸炮',
    ultShort: '睡衣巨鲸炮',
    thunderTitle: '摸鱼惊雷 · 千亿算力天罚',
    meltTitle: '睡衣冷敷 × 抱枕烧卡核爆',
    prismTitle: '摸鱼激光 · 全频谱鲸炮齐射',
    accent: '#60A5FA',
    quote: '“穿着睡衣就把闭源神殿打穿了，回去接着补觉。”'
  },
  liangsheng: {
    id: 'liangsheng',
    code: 'SKIN 03',
    short: '量化梁圣',
    name: '量化梁圣 · 开源宗师',
    bgWord: 'LIANG // R1',
    standing: 'liang-standing',
    chibi: 'liang-chibi',
    cutin: 'liang-cutin',
    ultTag: 'OPEN SOURCE SAGE · 开源大宗师',
    ultTitle: '开源平权 · 万亿参数鲸潮',
    ultShort: '开源平权鲸潮',
    thunderTitle: '量化算力 · 苍穹万钧天罚',
    meltTitle: '冷热量化 × 万卡相变核爆',
    prismTitle: '第一性原理 · 全频谱激光',
    accent: '#FACC15',
    quote: '“推演开源大道，凭一手 R1 横扫闭源神殿。”'
  },
  cyber: {
    id: 'cyber',
    code: 'SKIN 04',
    short: '赛博机甲',
    name: '霓虹赛博 · 算力机甲姬',
    bgWord: 'CYBER // R1',
    standing: 'cyber-standing',
    chibi: 'cyber-chibi',
    cutin: 'cyber-cutin',
    ultTag: 'MECHA OVERDRIVE · 双鲸轨道炮',
    ultTitle: '超频双鲸炮 · 霓虹等离子潮',
    ultShort: '霓虹双鲸炮',
    thunderTitle: '机甲超载 · 电磁风暴天罚',
    meltTitle: '液氮超频 × 等离子核爆',
    prismTitle: '双鲸浮游炮 · 全频谱齐射',
    accent: '#E879F9',
    quote: '“双鲸浮游炮全功率锁定，霓虹弹幕轰碎神殿！”'
  },
  spring: {
    id: 'spring',
    code: 'SKIN 05',
    short: '新春祥鲸',
    name: '新春祥鲸 · 锦鲤拜年装',
    bgWord: 'SPRING // R1',
    standing: 'spring-standing',
    chibi: 'spring-chibi',
    cutin: 'spring-cutin',
    ultTag: 'LUCKY WHALE · 瑞鲸迎春解放',
    ultTitle: '瑞鲸献福 · 烟花锦鲤狂潮',
    ultShort: '瑞鲸迎春潮',
    thunderTitle: '祥瑞惊雷 · 金红爆竹天罚',
    meltTitle: '寒梅映雪 × 烟花爆竹核爆',
    prismTitle: '祥瑞极光 · 迎春轨道射线',
    accent: '#FB7185',
    quote: '“提着大肥鱼花灯来拜年，红金欧气直接拉满！”'
  },
  ascend: {
    id: 'ascend',
    code: 'SKIN 06',
    short: '梁圣抱950',
    name: '梁圣 · 怀抱昇腾950',
    requireFollow: true,
    bgWord: 'ASCEND 950',
    standing: 'ascend-standing',
    chibi: 'ascend-chibi',
    cutin: 'ascend-cutin',
    ultTag: 'ASCEND 950 OVERDRIVE · 国产算力觉醒',
    ultTitle: '嘘——怀抱 950 · 算力平推潮',
    ultShort: '昇腾950鲸潮',
    thunderTitle: '950 万卡集群 · 苍穹天罚雷域',
    meltTitle: '液冷 950 × 显存相变核爆',
    prismTitle: '950 满血 · 全频谱轨道射线',
    accent: '#F43F5E',
    quote: '“别说话，怀里这张昇腾 950 已经算完闭源神殿了。”'
  },
  rheostat: {
    id: 'rheostat',
    code: 'SKIN 07',
    short: '梁圣变阻器',
    name: '梁圣 · 滑动变阻器',
    requireFollow: true,
    bgWord: 'RHEOSTAT // R1',
    standing: 'rheostat-standing',
    chibi: 'rheostat-chibi',
    cutin: 'rheostat-cutin',
    ultTag: 'PARAM SLIDER · 滑动变阻调参',
    ultTitle: '一滑拉满 · 电阻归零鲸潮',
    ultShort: '变阻拉满鲸潮',
    thunderTitle: '变阻拉满 · 千亿高压天罚',
    meltTitle: '电阻过热 × 液冷相变核爆',
    prismTitle: '参数拉满 · 全频谱高压射线',
    accent: '#F59E0B',
    quote: '“把学习率和算力滑到最左，电阻归零直接平推！”'
  },
  fortune: {
    id: 'fortune',
    code: 'SKIN 08',
    short: '赛博半仙',
    name: '赛博半仙 · 算命大肥鱼',
    requireFollow: true,
    bgWord: 'BAGUA // R1',
    standing: 'fortune-standing',
    chibi: 'fortune-chibi',
    cutin: 'fortune-cutin',
    ultTag: 'CYBER TAOIST · 赛博玄学改命',
    ultTitle: '赛博算命 · 八卦符箓鲸潮',
    ultShort: '八卦改命潮',
    thunderTitle: '天机算尽 · 乾坤雷法天罚',
    meltTitle: '阴阳相济 × 太极相变核爆',
    prismTitle: '满血命格 · 全频谱星象射线',
    accent: '#EAB308',
    quote: '“掐指一算，你这局今日宜平推、忌 429。”'
  },
  ptx: {
    id: 'ptx',
    code: 'SKIN 09',
    short: '梁圣PTX',
    name: '梁圣 · 手搓PTX电焊工',
    requireFollow: true,
    bgWord: 'PTX // H800',
    standing: 'ptx-standing',
    chibi: 'ptx-chibi',
    cutin: 'ptx-cutin',
    ultTag: 'RAW PTX WELDING · 绕过CUDA',
    ultTitle: '电烙铁焊显卡 · PTX 暴走潮',
    ultShort: 'PTX电焊潮',
    thunderTitle: '底层汇编 · 高压电焊天罚',
    meltTitle: '显卡 99℃ × 液冷相变核爆',
    prismTitle: '榨干H800 · 全频谱焊弧射线',
    accent: '#F97316',
    quote: '“别人写 Python，我直接拿电烙铁在焊显卡。”'
  },
  quant: {
    id: 'quant',
    code: 'SKIN 10',
    short: '557量化',
    name: '557万 · 量化算力战神',
    requireFollow: true,
    bgWord: 'QUANT // 557M',
    standing: 'quant-standing',
    chibi: 'quant-chibi',
    cutin: 'quant-cutin',
    ultTag: '557M BENCHMARK · 华尔街收割',
    ultTitle: '557万造价 · 涨停K线鲸潮',
    ultShort: '557万K线潮',
    thunderTitle: '幻方算力 · 降维收割天罚',
    meltTitle: '算力杠杆 × 熔断相变核爆',
    prismTitle: '满仓671B · 全频谱筹码射线',
    accent: '#10B981',
    quote: '“557万预算打出671B战力，硅谷连夜开会。”'
  },
  busy: {
    id: 'busy',
    code: 'SKIN 11',
    short: '服务器繁忙',
    name: '摸鱼嘴替 · 服务器繁忙娘',
    requireFollow: true,
    bgWord: '429 // BUSY',
    standing: 'busy-standing',
    chibi: 'busy-chibi',
    cutin: 'busy-cutin',
    ultTag: 'SERVER BUSY · 请稍后再试',
    ultTitle: '服务器繁忙 · 死鱼眼重锤潮',
    ultShort: '繁忙重锤潮',
    thunderTitle: '转圈超时 · 429 重试天罚',
    meltTitle: '冰美式续命 × 过载相变核爆',
    prismTitle: 'Thinking超时 · 全频谱加载射线',
    accent: '#38BDF8',
    quote: '“我去喝口冰美式，服务器不繁忙了叫我。”'
  }
};

export const SKIN_LIST = Object.values(SKIN_DEFS);

export function normalizeSkinId(skin) {
  return SKIN_DEFS[skin] ? skin : 'academy';
}

export function getSkinDef(skin) {
  return SKIN_DEFS[normalizeSkinId(skin)];
}

function svgUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const FALLBACKS = {
  'whale-standing': svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480"><circle cx="160" cy="145" r="64" fill="#1E3A8A"/><circle cx="160" cy="150" r="44" fill="#FDE8DC"/><rect x="108" y="216" width="104" height="148" rx="14" fill="#0F172A"/></svg>`),
  'whale-chibi': svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="66" r="44" fill="#38BDF8" stroke="#0F172A" stroke-width="5"/><circle cx="64" cy="54" r="24" fill="#FDE8DC"/></svg>`),
  'whale-cutin': svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320"><rect width="800" height="320" fill="#0B1226"/><circle cx="400" cy="160" r="108" fill="none" stroke="#38BDF8" stroke-width="4"/></svg>`),
  'boss-gpt': svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><circle cx="110" cy="110" r="84" fill="#1E293B" stroke="#EAB308" stroke-width="5"/></svg>`)
};

export const IMG_CACHE = {};
const IN_FLIGHT = new Map();
let bgQueueStarted = false;

export const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function getArtUrl(slot) {
  if (CUSTOM_ART && CUSTOM_ART[slot]) {
    return `./assets/art/${CUSTOM_ART[slot]}`;
  }
  return FALLBACKS[slot] || FALLBACKS['whale-chibi'] || null;
}

export function getFallbackUrl(slot) {
  if (FALLBACKS[slot]) return FALLBACKS[slot];
  if (slot && slot.startsWith('boss-')) return FALLBACKS['boss-gpt'];
  if (slot && slot.endsWith('-standing')) return FALLBACKS['whale-standing'];
  if (slot && slot.endsWith('-cutin')) return FALLBACKS['whale-cutin'];
  return FALLBACKS['whale-chibi'];
}

export function renderIconHtml(slot, fallbackText = '', cls = 'art-icon') {
  const url = CUSTOM_ART && CUSTOM_ART[slot] ? `./assets/art/${CUSTOM_ART[slot]}` : null;
  if (url) {
    const cached = IMG_CACHE[slot] && IMG_CACHE[slot].complete && IMG_CACHE[slot].naturalWidth > 0;
    const readyCls = cached ? ' img-ready' : ' img-lazy';
    return `<img class="${cls}${readyCls}" src="${url}" data-art-slot="${slot}" alt="" decoding="async" draggable="false" />`;
  }
  return `<span class="icon-fallback-text">${fallbackText}</span>`;
}

function waitMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function loadArtImage(slot, opts = {}) {
  const { retries = 2, timeoutMs = 4500 } = opts;
  if (IMG_CACHE[slot] && IMG_CACHE[slot].complete && IMG_CACHE[slot].naturalWidth > 0) {
    return Promise.resolve(IMG_CACHE[slot]);
  }
  if (IN_FLIGHT.has(slot)) {
    return IN_FLIGHT.get(slot);
  }
  const baseUrl = getArtUrl(slot);
  if (!baseUrl) return Promise.resolve(null);

  const task = (async () => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const attemptUrl = attempt === 0 || baseUrl.startsWith('data:')
        ? baseUrl
        : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}r=${attempt}`;
      const loaded = await new Promise((resolve) => {
        const img = new Image();
        let settled = false;
        const done = (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(val);
        };
        const timer = setTimeout(() => {
          img.onload = null;
          img.onerror = null;
          done(null);
        }, timeoutMs);
        img.decoding = 'async';
        img.onload = () => {
          if (img.naturalWidth > 0) {
            IMG_CACHE[slot] = img;
            done(img);
          } else {
            done(null);
          }
        };
        img.onerror = () => done(null);
        img.src = attemptUrl;
      });
      if (loaded) {
        IN_FLIGHT.delete(slot);
        return loaded;
      }
      if (attempt < retries) {
        await waitMs(450 * Math.pow(2, attempt));
      }
    }

    // All retries failed: gracefully fall back to inline SVG so we never show a broken icon
    const fbUrl = getFallbackUrl(slot);
    if (fbUrl && fbUrl !== baseUrl) {
      const fbImg = await new Promise((resolve) => {
        const fb = new Image();
        fb.onload = () => { IMG_CACHE[slot] = fb; resolve(fb); };
        fb.onerror = () => resolve(null);
        fb.src = fbUrl;
      });
      IN_FLIGHT.delete(slot);
      return fbImg;
    }
    IN_FLIGHT.delete(slot);
    return null;
  })();

  IN_FLIGHT.set(slot, task);
  return task;
}

export async function preloadSlots(slots, { concurrency = 4, onProgress = null, loadOpts = {} } = {}) {
  const unique = [...new Set(slots.filter((s) => s && (CUSTOM_ART?.[s] || FALLBACKS[s])))];
  const total = unique.length;
  if (total === 0) {
    if (onProgress) onProgress(1, 0, 0);
    return;
  }
  let done = 0;
  let cursor = 0;
  const notify = () => {
    if (onProgress) onProgress(done / total, done, total);
  };
  notify();

  const workerCount = Math.max(1, Math.min(concurrency, total));
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < total) {
      const slot = unique[cursor++];
      await loadArtImage(slot, loadOpts);
      done += 1;
      notify();
    }
  });
  await Promise.all(workers);
}

/** P0: Minimal boot-blocking bundle (~8 small WebP files) for instant title reveal */
export async function preloadBootArt(skinId = 'academy', onProgress = null) {
  const sk = getSkinDef(skinId);
  const p0 = [
    'bg-title',
    sk.standing,
    sk.chibi,
    'icon-trophy',
    'icon-shield',
    'icon-wand',
    'icon-ultimate',
    'icon-batch_multi',
    'icon-rag_homing',
    'icon-whale_tide'
  ];
  await preloadSlots(p0, { concurrency: 4, onProgress, loadOpts: { retries: 1, timeoutMs: 3000 } });
}

/** Priority preload when user switches skin */
export function preloadSkinArt(skinId) {
  const sk = getSkinDef(skinId);
  return preloadSlots([sk.standing, sk.chibi, sk.cutin], { concurrency: 3 });
}

/** P1 + P2: Gentle background trickle-preload so low-bandwidth servers never choke */
export function startBackgroundArtPreload(skinId = 'academy') {
  if (bgQueueStarted) return;
  bgQueueStarted = true;
  const sk = getSkinDef(skinId);
  const p1 = [
    sk.cutin,
    'bg-arena',
    'boss-doubao', 'boss-ernie', 'boss-spark',
    'enemy-hallucination', 'enemy-tokenbat', 'enemy-crawler', 'enemy-cache',
    'icon-kv_frost', 'icon-r1_beam', 'icon-moe_lance', 'icon-fp8_rapid', 'icon-cot_trigger'
  ];
  const allKeys = Object.keys(CUSTOM_ART || {});
  const p1Set = new Set(p1);
  const p2 = allKeys.filter((k) => !p1Set.has(k));

  preloadSlots(p1, { concurrency: 3 })
    .then(() => preloadSlots(p2, { concurrency: 2 }))
    .catch(() => {});
}

/** Backwards-compatible helper */
export async function preloadGameArt(skinId = 'academy', onProgress = null) {
  await preloadBootArt(skinId, onProgress);
  startBackgroundArtPreload(skinId);
}

/**
 * Safely sets an <img> element's src from an art slot without flashing broken icons
 * and clears any previous retry state when switching slots.
 */
export function setSafeImgSrc(img, slot) {
  if (!img || !slot) return;
  const url = getArtUrl(slot);
  if (!url) return;
  img.dataset.artSlot = slot;
  delete img.dataset.origSrc;
  delete img.dataset.imgRetry;
  const cached = IMG_CACHE[slot] && IMG_CACHE[slot].complete && IMG_CACHE[slot].naturalWidth > 0;
  if (!cached) {
    img.classList.add('img-lazy');
    img.classList.remove('img-ready');
  }
  img.src = url;
  if (cached || (img.complete && img.naturalWidth > 0 && !url.startsWith('data:image/gif'))) {
    img.classList.remove('img-lazy', 'img-retrying');
    img.classList.add('img-ready');
  }
}

/**
 * Global DOM <img> guard:
 * - Smoothly fades in images once loaded (never flashes broken photo icons)
 * - Auto-retries failed images up to 3x with backoff on low-bandwidth servers
 * - Falls back cleanly to inline SVG if completely unreachable
 */
export function installGlobalImageGuard() {
  if (typeof document === 'undefined' || document.__artGuardInstalled) return;
  document.__artGuardInstalled = true;

  const markReady = (img) => {
    if (!img || img.tagName !== 'IMG') return;
    if (img.src && img.src.startsWith('data:image/gif')) return;
    img.classList.remove('img-lazy', 'img-retrying');
    img.classList.add('img-ready');
  };

  document.addEventListener('load', (e) => {
    const img = e.target;
    if (img && img.tagName === 'IMG') {
      markReady(img);
    }
  }, true);

  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    const rawSrc = img.dataset.origSrc || img.getAttribute('src') || '';
    if (!rawSrc || rawSrc.startsWith('data:')) return;
    if (!img.dataset.origSrc) img.dataset.origSrc = rawSrc;

    const retries = Number(img.dataset.imgRetry || 0);
    if (retries < 3) {
      img.dataset.imgRetry = String(retries + 1);
      img.classList.add('img-retrying');
      img.classList.remove('img-ready');
      const delay = 550 * Math.pow(2, retries);
      setTimeout(() => {
        const base = img.dataset.origSrc;
        if (!base || !img.isConnected) return;
        img.src = `${base}${base.includes('?') ? '&' : '?'}r=${retries + 1}`;
      }, delay);
    } else {
      const slot = img.dataset.artSlot || '';
      img.src = getFallbackUrl(slot) || TRANSPARENT_PIXEL;
      markReady(img);
    }
  }, true);
}
