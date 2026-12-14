/**
 * Bilibili Toy Post-Build Preflight Validator & Zero-Dependency ZIP Packager
 * Usage: node scripts/package-toy.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const RELEASE = path.join(ROOT, 'release');
const ZIP_PATH = path.join(RELEASE, 'llm-spell-craft-toy.zip');

const BINARY_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.woff2', '.mp3', '.ogg']);
const TEXT_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function createZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const { name, data, store } of entries) {
    const nameBuf = Buffer.from(name.replace(/\\/g, '/'), 'utf8');
    const rawBuf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const compBuf = store ? rawBuf : zlib.deflateRawSync(rawBuf, { level: 9 });
    const method = store ? 0 : 8;
    const crc = crc32(rawBuf);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(dosTime, 10);
    lh.writeUInt16LE(dosDate, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compBuf.length, 18);
    lh.writeUInt32LE(rawBuf.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    localParts.push(lh, nameBuf, compBuf);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(dosTime, 12);
    ch.writeUInt16LE(dosDate, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compBuf.length, 20);
    ch.writeUInt32LE(rawBuf.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, nameBuf);

    offset += lh.length + nameBuf.length + compBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function walkDir(dir, base = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${ent.name}` : ent.name;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkDir(full, rel));
    else if (ent.isFile()) out.push({ rel, full });
  }
  return out;
}

function main() {
  if (!fs.existsSync(DIST)) {
    throw new Error('dist/ not found. Run `pnpm build` first.');
  }
  fs.mkdirSync(RELEASE, { recursive: true });

  const files = walkDir(DIST).sort((a, b) => (a.rel === 'index.html' ? -1 : b.rel === 'index.html' ? 1 : a.rel.localeCompare(b.rel)));
  const entries = [];
  let rawTotal = 0;
  let htmlBytes = 0;
  const warnings = [];

  for (const { rel, full } of files) {
    const ext = path.extname(rel).toLowerCase();
    const data = fs.readFileSync(full);
    rawTotal += data.length;

    if (rel === 'index.html') {
      htmlBytes = data.length;
      if (htmlBytes >= 1024 * 1024) {
        throw new Error(`index.html exceeds Bilibili Toy 1MB hard limit (${htmlBytes} bytes)`);
      }
      const htmlText = data.toString('utf8');
      if (/(?:src|href)=["']\//.test(htmlText)) {
        throw new Error('Forbidden root-absolute src/href in dist/index.html (must use relative paths ./ for /toy/<slug>/)');
      }
    }

    if (TEXT_EXTS.has(ext) && rel === 'index.html') {
      const cleaned = data.toString('utf8')
        .replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')
        .replace(/https:\/\/s1\.hdslb\.com\/bfs\/seed\/toy\/app\/sdk\/toy-sdk\.js/g, '');
      if (/https?:\/\//.test(cleaned)) {
        warnings.push(`External URL detected in ${rel}`);
      }
    }

    entries.push({
      name: rel,
      data,
      store: BINARY_EXTS.has(ext),
    });
  }

  const zipBuf = createZip(entries);
  fs.writeFileSync(ZIP_PATH, zipBuf);

  console.log('=== 《梁圣驭鲸 v2》 Bilibili Toy Package Complete ===');
  console.log(`Files bundled : ${entries.length}`);
  console.log(`index.html    : ${(htmlBytes / 1024).toFixed(2)} KB`);
  console.log(`Unzipped size : ${(rawTotal / 1024).toFixed(2)} KB`);
  console.log(`ZIP archive   : ${(zipBuf.length / 1024).toFixed(2)} KB -> ${path.relative(ROOT, ZIP_PATH)}`);
  if (warnings.length) {
    console.warn('Warnings:\n  - ' + warnings.join('\n  - '));
  }
}

main();
