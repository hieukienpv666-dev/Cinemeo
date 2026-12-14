/* Second pass: Wikipedia lead images for titles that are not on Steam. */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'img');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VaultDemo/1.0 (local demo)';

const TARGETS = [
  ['zelda-totk', ['The Legend of Zelda: Tears of the Kingdom']],
  ['alan-wake-2', ['Alan Wake 2']],
  ['death-stranding-2', ['Death Stranding 2: On the Beach', 'Death Stranding 2']],
  ['blue-eye-samurai', ['Blue Eye Samurai']],
  ['severance', ['Severance (TV series)', 'Severance (season 1)']],
  ['dune-part-two', ['Dune: Part Two']],
  ['arcane-s2', ['Arcane (TV series)']],
  ['past-lives', ['Past Lives (film)']],
  ['frieren', ["Frieren: Beyond Journey's End"]],
  ['the-bear', ['The Bear (TV series)']],
  ['scavengers-reign', ['Scavengers Reign']],
  ['perfect-days', ['Perfect Days']],
  ['pluto', ['Pluto (manga)']]
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function dims(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
  }
  return null;
}

async function imageUrl(title) {
  const url = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_'));
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) return null;
  const html = await res.text();
  let m = html.match(/property="og:image" content="([^"]+)"/);
  if (!m) {
    const tag = html.match(/<img[^>]+src="(\/\/upload\.wikimedia\.org\/wikipedia\/en\/[^"]+)"/);
    if (tag) m = [null, tag[1]];
  }
  if (!m) return null;
  let src = m[1].replace(/&amp;/g, '&').split('?')[0];
  if (src.startsWith('//')) src = 'https:' + src;
  return src;
}

async function download(src) {
  const res = await fetch(src, { headers: { 'User-Agent': UA, Referer: 'https://en.wikipedia.org/' } });
  if (!res.ok) return null;
  const type = res.headers.get('content-type') || '';
  if (!type.startsWith('image/')) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 9000) return null;
  const size = dims(buf);
  if (size && (size.w / size.h < 0.5 || size.w / size.h > 1.15)) return null;
  const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
  return { buf, ext, size };
}

await mkdir(DIR, { recursive: true });

const mapPath = path.join(ROOT, 'js', 'images.js');
let map = {};
try {
  const current = await readFile(mapPath, 'utf8');
  map = JSON.parse(current.slice(current.indexOf('{')).replace(/;\s*$/, ''));
} catch (e) { /* first run */ }

for (const [id, titles] of TARGETS) {
  let done = false;
  for (const title of titles) {
    try {
      const src = await imageUrl(title);
      if (!src) { console.log(`  no image url for ${title}`); await sleep(350); continue; }
      const out = await download(src);
      if (!out) { console.log(`  download rejected for ${title}: ${src.slice(0, 80)}`); await sleep(350); continue; }
      const file = `${id}.${out.ext}`;
      await writeFile(path.join(DIR, file), out.buf);
      map[id] = `img/${file}`;
      console.log(`OK   ${id.padEnd(20)} ${String(Math.round(out.buf.length / 1024)).padStart(4)}KB ${out.size ? out.size.w + 'x' + out.size.h : ''} ${file}`);
      done = true;
      break;
    } catch (e) {
      console.log(`ERR  ${id}: ${e.message}`);
    }
    await sleep(350);
  }
  if (!done) console.log(`MISS ${id} (${titles[0]})`);
  await sleep(450);
}

await writeFile(mapPath,
  '/* cover art files downloaded by tools/fetch-images.mjs */\n' +
  'window.VaultImages = ' + JSON.stringify(map, null, 2) + ';\n');

console.log(`\ntotal mapped: ${Object.keys(map).length}`);
