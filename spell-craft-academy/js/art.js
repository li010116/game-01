/**
 * Fast Canvas & DOM Art Asset Manager for 《魔导拼装：放学后的弹幕无双》
 * Loads Codex-generated PNG/JPG assets from assets/art/ via art-manifest.js,
 * with clean procedural SVG fallbacks if any slot isn't present yet.
 */
import { CUSTOM_ART } from './art-manifest.js';

function svgUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const FALLBACKS = {
  'rin-standing': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 480">
      <circle cx="160" cy="140" r="68" fill="#E2E8F0"/>
      <path d="M100 220 L220 220 L240 360 L80 360 Z" fill="#312E81"/>
      <circle cx="160" cy="145" r="46" fill="#FFE8DC"/>
      <circle cx="144" cy="144" r="7" fill="#E11D48"/><circle cx="176" cy="144" r="7" fill="#E11D48"/>
    </svg>
  `),
  'rin-chibi': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r="50" fill="#E2E8F0" stroke="#312E81" stroke-width="6"/>
      <circle cx="64" cy="68" r="32" fill="#FFE8DC"/>
      <circle cx="52" cy="66" r="5" fill="#E11D48"/><circle cx="76" cy="66" r="5" fill="#E11D48"/>
      <path d="M98 20 L110 46" stroke="#38BDF8" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `),
  'rin-cutin': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E1B4B"/><stop offset="100%" stop-color="#BE185D"/></linearGradient></defs>
      <rect width="800" height="320" fill="url(#g)"/>
      <circle cx="400" cy="160" r="110" fill="none" stroke="#FBBF24" stroke-width="5" stroke-dasharray="12 8"/>
    </svg>
  `),
  'boss-witch': svgUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <circle cx="110" cy="110" r="88" fill="#4C0519" stroke="#F43F5E" stroke-width="6"/>
      <circle cx="88" cy="108" r="9" fill="#FB7185"/><circle cx="132" cy="108" r="9" fill="#FB7185"/>
    </svg>
  `)
};

export const IMG_CACHE = {};

export function getArtUrl(slot) {
  if (CUSTOM_ART && CUSTOM_ART[slot]) {
    return `./assets/art/${CUSTOM_ART[slot]}`;
  }
  return FALLBACKS[slot] || null;
}

export function renderIconHtml(slot, fallbackEmoji = '✨', cls = 'art-icon') {
  const url = getArtUrl(slot);
  if (url) {
    return `<img class="${cls}" src="${url}" alt="" draggable="false" />`;
  }
  return `<span class="emoji-fallback">${fallbackEmoji}</span>`;
}

export function loadArtImage(slot) {
  if (IMG_CACHE[slot] && IMG_CACHE[slot].complete && IMG_CACHE[slot].naturalWidth > 0) {
    return Promise.resolve(IMG_CACHE[slot]);
  }
  const url = getArtUrl(slot);
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      IMG_CACHE[slot] = img;
      resolve(img);
    };
    img.onerror = () => {
      if (FALLBACKS[slot] && url !== FALLBACKS[slot]) {
        const fb = new Image();
        fb.onload = () => { IMG_CACHE[slot] = fb; resolve(fb); };
        fb.onerror = () => resolve(null);
        fb.src = FALLBACKS[slot];
      } else {
        resolve(null);
      }
    };
    img.src = url;
  });
}

export async function preloadGameArt() {
  const coreSlots = [
    'rin-standing', 'rin-chibi', 'rin-cutin', 'boss-witch',
    'bg-arena', 'bg-title',
    'enemy-slime', 'enemy-bat', 'enemy-knight', 'enemy-caster', 'enemy-imp'
  ];
  const dynamicSlots = Object.keys(CUSTOM_ART || {}).filter((k) => k.startsWith('icon-') || k.startsWith('boss-'));
  await Promise.all([...new Set([...coreSlots, ...dynamicSlots])].map((s) => loadArtImage(s)));
}
