/**
 * Fast Canvas & DOM Art Asset Manager for 《梁圣驭鲸：大肥鱼狂轰大模型》
 */
import { SKIN_DEFS, SKIN_LIST, getSkinDef, normalizeSkinId } from '@/data/skins';
import { FALLBACKS } from './svg-fallbacks';

export { SKIN_DEFS, SKIN_LIST, getSkinDef, normalizeSkinId };

export interface LoadArtImageOptions {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
}

export interface PreloadSlotsOptions {
  concurrency?: number;
  onProgress?: ((loaded: number, total: number) => void) | null;
  loadOpts?: LoadArtImageOptions;
}

const rawArtModules = import.meta.glob<string>(
  '../../../assets/art/*.{png,jpg,jpeg,webp,gif}',
  { eager: true, query: '?url', import: 'default' },
);

export const CUSTOM_ART_URLS: Record<string, string> = {};
for (const [filePath, resolvedUrl] of Object.entries(rawArtModules)) {
  const match = filePath.match(/([^/\\]+)\.[^.]+$/);
  if (match?.[1]) {
    CUSTOM_ART_URLS[match[1]] = resolvedUrl;
  }
}

export const IMG_CACHE: Record<string, HTMLImageElement> = {};
const IN_FLIGHT = new Map<string, Promise<HTMLImageElement | null>>();
let bgQueueStarted = false;

export const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function getFallbackUrl(slot: string): string {
  if (FALLBACKS[slot]) return FALLBACKS[slot];
  if (slot && slot.startsWith('boss-')) return FALLBACKS['boss-gpt'] ?? TRANSPARENT_PIXEL;
  if (slot && slot.endsWith('-standing')) return FALLBACKS['whale-standing'] ?? TRANSPARENT_PIXEL;
  if (slot && slot.endsWith('-cutin')) return FALLBACKS['whale-cutin'] ?? TRANSPARENT_PIXEL;
  return FALLBACKS['whale-chibi'] ?? TRANSPARENT_PIXEL;
}

export function getArtUrl(slot: string): string {
  const custom = CUSTOM_ART_URLS[slot];
  if (custom) {
    return custom;
  }
  return getFallbackUrl(slot);
}

export function renderIconHtml(
  slot: string,
  fallbackText = '',
  cls = 'art-icon',
): string {
  const url = CUSTOM_ART_URLS[slot] ?? null;
  if (url) {
    const cachedImg = IMG_CACHE[slot];
    const cached = Boolean(cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0);
    const readyCls = cached ? ' img-ready' : ' img-lazy';
    return `<img class="${cls}${readyCls}" src="${url}" data-art-slot="${slot}" alt="" decoding="async" draggable="false" />`;
  }
  return `<span class="icon-fallback-text">${fallbackText}</span>`;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function loadArtImage(
  slot: string,
  opts: LoadArtImageOptions = {},
): Promise<HTMLImageElement | null> {
  const { retries = 2, timeoutMs = 4500, retryDelayMs = 450 } = opts;
  const cached = IMG_CACHE[slot];
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const existing = IN_FLIGHT.get(slot);
  if (existing) {
    return existing;
  }
  const baseUrl = getArtUrl(slot);
  if (!baseUrl) return Promise.resolve(null);

  const task: Promise<HTMLImageElement | null> = (async () => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const attemptUrl =
        attempt === 0 || baseUrl.startsWith('data:')
          ? baseUrl
          : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}r=${attempt}`;

      const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        let settled = false;
        const done = (val: HTMLImageElement | null) => {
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
        await waitMs(retryDelayMs * Math.pow(2, attempt));
      }
    }

    // All retries failed: gracefully fall back to inline SVG so we never show a broken icon
    const fbUrl = getFallbackUrl(slot);
    if (fbUrl && fbUrl !== baseUrl) {
      const fbImg = await new Promise<HTMLImageElement | null>((resolve) => {
        const fb = new Image();
        fb.onload = () => {
          IMG_CACHE[slot] = fb;
          resolve(fb);
        };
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

export async function preloadSlots(
  slots: string[],
  opts: PreloadSlotsOptions = {},
): Promise<void> {
  const { concurrency = 4, onProgress = null, loadOpts = {} } = opts;
  const unique = [
    ...new Set(slots.filter((s) => Boolean(s && (CUSTOM_ART_URLS[s] || FALLBACKS[s])))),
  ];
  const total = unique.length;
  if (total === 0) {
    if (onProgress) onProgress(0, 0);
    return;
  }

  let done = 0;
  let cursor = 0;
  const notify = () => {
    if (onProgress) onProgress(done, total);
  };
  notify();

  const workerCount = Math.max(1, Math.min(concurrency, total));
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < total) {
      const slot = unique[cursor++];
      if (!slot) continue;
      await loadArtImage(slot, loadOpts);
      done += 1;
      notify();
    }
  });
  await Promise.all(workers);
}

/** P0: Minimal boot-blocking bundle (~10 small WebP files) for instant title reveal */
export async function preloadBootArt(
  skinId: string = 'academy',
  onProgress: ((loaded: number, total: number) => void) | null = null,
): Promise<void> {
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
    'icon-whale_tide',
  ];
  await preloadSlots(p0, {
    concurrency: 4,
    onProgress,
    loadOpts: { retries: 1, timeoutMs: 3000 },
  });
}

/** Priority preload when user switches skin */
export function preloadSkinArt(skinId: string = 'academy'): void {
  const sk = getSkinDef(skinId);
  void preloadSlots([sk.standing, sk.chibi, sk.cutin], { concurrency: 3 }).catch(() => {});
}

/** P1 + P2: Gentle background trickle-preload so low-bandwidth servers never choke */
export function startBackgroundArtPreload(skinId: string = 'academy'): void {
  if (bgQueueStarted) return;
  bgQueueStarted = true;
  const sk = getSkinDef(skinId);
  const p1 = [
    sk.cutin,
    'bg-arena',
    'boss-doubao',
    'boss-ernie',
    'boss-spark',
    'enemy-hallucination',
    'enemy-tokenbat',
    'enemy-crawler',
    'enemy-cache',
    'icon-kv_frost',
    'icon-r1_beam',
    'icon-moe_lance',
    'icon-fp8_rapid',
    'icon-cot_trigger',
  ];
  const allKeys = Object.keys(CUSTOM_ART_URLS);
  const p1Set = new Set(p1);
  const p2 = allKeys.filter((k) => !p1Set.has(k));

  void preloadSlots(p1, { concurrency: 3 })
    .then(() => preloadSlots(p2, { concurrency: 2 }))
    .catch(() => {});
}

/** Backwards-compatible helper */
export async function preloadGameArt(
  skinId: string = 'academy',
  onProgress: ((loaded: number, total: number) => void) | null = null,
): Promise<void> {
  await preloadBootArt(skinId, onProgress);
  startBackgroundArtPreload(skinId);
}

/**
 * Safely sets an <img> element's src from an art slot without flashing broken icons
 * and clears any previous retry state when switching slots.
 */
export function setSafeImgSrc(img: HTMLImageElement | null, slot: string): void {
  if (!img || !slot) return;
  const url = getArtUrl(slot);
  if (!url) return;
  img.dataset.artSlot = slot;
  delete img.dataset.origSrc;
  delete img.dataset.imgRetry;
  const cachedImg = IMG_CACHE[slot];
  const cached = Boolean(cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0);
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

interface GuardedDocument extends Document {
  __artGuardInstalled?: boolean;
}

function isImgElement(target: EventTarget | null): target is HTMLImageElement {
  return Boolean(
    target &&
      typeof (target as HTMLElement).tagName === 'string' &&
      (target as HTMLElement).tagName === 'IMG',
  );
}

/**
 * Global DOM <img> guard:
 * - Smoothly fades in images once loaded (never flashes broken photo icons)
 * - Auto-retries failed images up to 3x with backoff on low-bandwidth servers
 * - Falls back cleanly to inline SVG if completely unreachable
 */
export function installGlobalImageGuard(): void {
  if (typeof document === 'undefined') return;
  const doc = document as GuardedDocument;
  if (doc.__artGuardInstalled) return;
  doc.__artGuardInstalled = true;

  const markReady = (img: HTMLImageElement) => {
    if (img.src && img.src.startsWith('data:image/gif')) return;
    img.classList.remove('img-lazy', 'img-retrying');
    img.classList.add('img-ready');
  };

  document.addEventListener(
    'load',
    (e: Event) => {
      if (isImgElement(e.target)) {
        if (e.target.dataset.artManaged === 'react') return;
        markReady(e.target);
      }
    },
    true,
  );

  document.addEventListener(
    'error',
    (e: Event) => {
      if (!isImgElement(e.target)) return;
      const img = e.target;
      if (img.dataset.artManaged === 'react') return;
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
    },
    true,
  );
}
