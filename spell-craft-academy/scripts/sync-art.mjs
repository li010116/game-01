/**
 * Scans assets/art/ and updates js/art-manifest.js automatically.
 * Usage: node scripts/sync-art.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'assets', 'art');
const MANIFEST_PATH = path.join(ROOT, 'js', 'art-manifest.js');

export const KNOWN_SLOTS = [
  'rin-standing',
  'rin-chibi',
  'rin-cutin',
  'boss-witch',
  'boss-slimeking',
  'boss-vampire',
  'boss-alice',
  'boss-pumpkin',
  'boss-golem',
  'boss-void',
  'boss-thunder',
  'boss-reaper',
  'boss-valkyrie',
  'boss-frostqueen',
  'boss-seraph',
  'boss-twins',
  'boss-dragon',
  'boss-chronos',
  'bg-arena',
  'bg-title',
  'enemy-slime',
  'enemy-bat',
  'enemy-knight',
  'enemy-caster',
  'enemy-imp',
  'icon-sakura_bolt',
  'icon-thunder_lance',
  'icon-flame_orb',
  'icon-frost_prism',
  'icon-star_blade',
  'icon-prism_beam',
  'icon-on_hit',
  'icon-ultimate',
  'icon-multishot',
  'icon-homing',
  'icon-split',
  'icon-bounce',
  'icon-rapid',
  'icon-giant',
  'icon-chain',
  'icon-wand',
  'icon-relic-heal',
  'icon-relic-slot',
  'icon-relic-magnet',
  'icon-relic-haste',
  'icon-relic-ult',
  'icon-exp-gem',
  'icon-shield',
  'icon-trophy'
];

const EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.svg'];

export function syncArtManifest() {
  const found = {};
  if (fs.existsSync(ART_DIR)) {
    for (const file of fs.readdirSync(ART_DIR).sort()) {
      const ext = path.extname(file).toLowerCase();
      if (!EXTS.includes(ext)) continue;
      const base = file.slice(0, -ext.length);
      if (KNOWN_SLOTS.includes(base) && !found[base]) {
        found[base] = file;
      }
    }
  }
  const content = [
    '/**',
    ' * Auto-generated custom art manifest for 《魔导拼装：放学后的弹幕无双》.',
    ' */',
    `export const CUSTOM_ART = ${JSON.stringify(found, null, 2)};`,
    ''
  ].join('\n');
  fs.writeFileSync(MANIFEST_PATH, content, 'utf8');
  return found;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const found = syncArtManifest();
  console.log(`Synced js/art-manifest.js (${Object.keys(found).length}/${KNOWN_SLOTS.length} art slots active).`);
  for (const [k, v] of Object.entries(found)) console.log(`  ✓ ${k} -> assets/art/${v}`);
}
