/**
 * Scans assets/art/ for custom AI-generated PNG/JPG/WEBP images and updates js/art-manifest.js.
 * Usage: node scripts/sync-art.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'assets', 'art');
const MANIFEST_PATH = path.join(ROOT, 'js', 'art-manifest.js');

export const KNOWN_ART_SLOTS = [
  'expr-happy',
  'expr-blush',
  'expr-pout',
  'expr-panic',
  'expr-cry',
  'expr-shock',
  'expr-smug',
  'expr-love',
  'chibi-welcome',
  'chibi-cheer',
  'chibi-panic',
  'chibi-blush',
  'standing',
  'rival-blonde',
  'bg-sakura',
  'bg-sunset',
  'bg-fireworks'
];

const EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];

export function syncArtManifest() {
  const found = {};
  if (fs.existsSync(ART_DIR)) {
    const files = fs.readdirSync(ART_DIR).sort();
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (!EXTS.includes(ext)) continue;
      const base = file.slice(0, -ext.length);
      if (KNOWN_ART_SLOTS.includes(base) && !found[base]) {
        found[base] = file;
      }
    }
  }

  const lines = [
    '/**',
    ' * Auto-generated custom art manifest.',
    ' * Put your AI-generated PNG/JPG/WEBP images into assets/art/ (see ART_PROMPTS.md),',
    ' * then run `node scripts/sync-art.mjs` to automatically register them here.',
    ' */',
    `export const CUSTOM_ART = ${JSON.stringify(found, null, 2)};`,
    ''
  ];
  fs.writeFileSync(MANIFEST_PATH, lines.join('\n'), 'utf8');
  return found;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = syncArtManifest();
  const keys = Object.keys(found);
  console.log(`Synced js/art-manifest.js (${keys.length}/${KNOWN_ART_SLOTS.length} custom art slots active).`);
  if (keys.length) {
    keys.forEach((k) => console.log(`  ✓ ${k} -> assets/art/${found[k]}`));
  } else {
    console.log('  (No custom images in assets/art/ yet — using built-in high-craft SVG anime artwork.)');
  }
}
