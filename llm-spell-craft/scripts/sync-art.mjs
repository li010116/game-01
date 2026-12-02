/**
 * Scans assets/art/ and writes js/art-manifest.js for 《深度拼装：大肥鱼单挑大模型》.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ART_DIR = path.join(ROOT, 'assets', 'art');
const MANIFEST_PATH = path.join(ROOT, 'js', 'art-manifest.js');

const EXTS = ['.png', '.jpg', '.jpeg', '.webp'];

export function syncArtManifest() {
  const map = {};
  if (fs.existsSync(ART_DIR)) {
    const files = fs.readdirSync(ART_DIR).sort();
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (!EXTS.includes(ext)) continue;
      const slot = file.slice(0, -ext.length);
      map[slot] = file;
    }
  }
  const code = [
    '/**',
    ' * Auto-generated custom art manifest for 《深度拼装：大肥鱼单挑大模型》.',
    ' */',
    `export const CUSTOM_ART = ${JSON.stringify(map, null, 2)};`,
    ''
  ].join('\n');
  fs.writeFileSync(MANIFEST_PATH, code, 'utf8');
  return map;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const map = syncArtManifest();
  console.log(`Synced ${Object.keys(map).length} custom art file(s) -> js/art-manifest.js`);
}
