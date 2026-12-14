/* Download cover art for the Vault catalogue into vault/img/.
   Steam library capsules for PC games, Wikipedia lead images for the rest. */
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'img');

const SOURCES = [
  { id: 'elden-ring', steam: '1245620' },
  { id: 'bg3', steam: '1086940' },
  { id: 'clair-obscur', steam: '1903340' },
  { id: 'hades-2', steam: '1145350' },
  { id: 'zelda-totk', wiki: 'The Legend of Zelda: Tears of the Kingdom' },
  { id: 'alan-wake-2', wiki: 'Alan Wake 2' },
  { id: 'disco-elysium', steam: '632470' },
  { id: 'balatro', steam: '2379780' },
  { id: 'hollow-knight', steam: '367520' },
  { id: 'outer-wilds', steam: '753640' },
  { id: 'god-of-war-ragnarok', steam: '2322010' },
  { id: 'it-takes-two', steam: '1426210' },
  { id: 'stardew-valley', steam: '413150' },
  { id: 'pentiment', steam: '1205520' },
  { id: 'dave-the-diver', steam: '1868140' },
  { id: 'sea-of-stars', steam: '1244090' },
  { id: 'vampire-survivors', steam: '1794680' },
  { id: 'return-obra-dinn', steam: '653530' },
  { id: 'death-stranding-2', wiki: 'Death Stranding 2: On the Beach' },
  { id: 'blue-eye-samurai', wiki: 'Blue Eye Samurai' },
  { id: 'severance', wiki: 'Severance (TV series)' },
  { id: 'dune-part-two', wiki: 'Dune: Part Two' },
  { id: 'arcane-s2', wiki: 'Arcane (TV series)' },
  { id: 'past-lives', wiki: 'Past Lives (film)' },
  { id: 'frieren', wiki: 'Frieren: Beyond Journey\'s End' },
  { id: 'the-bear', wiki: 'The Bear (TV series)' },
  { id: 'scavengers-reign', wiki: 'Scavengers Reign' },
  { id: 'perfect-days', wiki: 'Perfect Days' },
  { id: 'pluto', wiki: 'Pluto (manga)' },
  { id: 'sable', steam: '757310' },
  { id: 'slay-the-princess', steam: '1989270' },
  { id: 'golden-idol', steam: '1213420', wiki: 'The Case of the Golden Idol' }
];

const UA = 'VaultDemo/1.0 (local demo project; contact: none)';

function extFor(type) {
  if (!type) return 'jpg';
  if (type.includes('png')) return 'png';
  if (type.includes('webp')) return 'webp';
  if (type.includes('avif')) return 'avif';
  return 'jpg';
}

async function grab(url, referer) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, ...(referer ? { Referer: referer } : {}) },
    redirect: 'follow'
  });
  if (!res.ok) return null;
  const type = res.headers.get('content-type') || '';
  if (!type.startsWith('image/')) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) return null;
  return { buf, ext: extFor(type) };
}

async function steam(id) {
  const bases = [
    'https://cdn.cloudflare.steamstatic.com',
    'https://cdn.akamai.steamstatic.com'
  ];
  for (const base of bases) {
    for (const file of ['library_600x900.jpg', 'header.jpg', 'capsule_616x353.jpg']) {
      const out = await grab(`${base}/steam/apps/${id}/${file}`, 'https://store.steampowered.com/');
      if (out) return out;
    }
  }
  return null;
}

async function wiki(title) {
  const api = 'https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages' +
    '&piprop=original|thumbnail&pithumbsize=1000&titles=' + encodeURIComponent(title);
  const res = await fetch(api, { headers: { 'User-Agent': UA } });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
  const page = pages[0];
  if (!page) return null;
  const url = (page.originalimage && page.originalimage.source) || (page.thumbnail && page.thumbnail.source);
  if (!url) return null;
  return grab(url, 'https://en.wikipedia.org/');
}

await mkdir(DIR, { recursive: true });

const map = {};
const failures = [];

for (const src of SOURCES) {
  let out = null;
  if (src.steam) out = await steam(src.steam);
  if (!out && src.wiki) out = await wiki(src.wiki);
  if (!out) { failures.push(src.id); continue; }
  const file = `${src.id}.${out.ext}`;
  await writeFile(path.join(DIR, file), out.buf);
  map[src.id] = `img/${file}`;
  console.log(`OK   ${src.id.padEnd(22)} ${String(Math.round(out.buf.length / 1024)).padStart(4)} KB  ${file}`);
}

await writeFile(path.join(ROOT, 'js', 'images.js'),
  '/* cover art files downloaded by tools/fetch-images.mjs */\n' +
  'window.VaultImages = ' + JSON.stringify(map, null, 2) + ';\n');

console.log(`\n${Object.keys(map).length} images saved, ${failures.length} failed`);
if (failures.length) console.log('failed:', failures.join(', '));
const files = await readdir(DIR);
console.log('img/ files:', files.length);
