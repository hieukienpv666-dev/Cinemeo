/* Find YouTube trailers + collect stills (video thumbnails) for every catalogue item.
   Writes js/media.js and img/shots/*.jpg */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'img', 'shots');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const code = await readFile(path.join(ROOT, 'js', 'data.js'), 'utf8');
const sandbox = {};
new Function('window', code)(sandbox);
const CATALOG = sandbox.VaultData.CATALOG;

async function searchIds(query) {
  const url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' } });
  if (res.status === 429) { await sleep(6000); return searchIds(query); }
  if (!res.ok) return [];
  const html = await res.text();
  const ids = [];
  for (const m of html.matchAll(/"videoId":"([A-Za-z0-9_-]{11})"/g)) {
    if (!ids.includes(m[1])) ids.push(m[1]);
    if (ids.length >= 6) break;
  }
  return ids;
}

async function shot(id, name) {
  for (const q of ['maxresdefault', 'sddefault', 'hqdefault']) {
    const url = `https://i.ytimg.com/vi/${id}/${q}.jpg`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 12000) continue;
    const file = `${name}.jpg`;
    await writeFile(path.join(SHOTS, file), buf);
    return `img/shots/${file}`;
  }
  return null;
}

await mkdir(SHOTS, { recursive: true });

const media = {};
for (const item of CATALOG) {
  const query = `${item.title} ${item.year} official trailer`;
  let ids = [];
  try { ids = await searchIds(query); } catch (e) { ids = []; }
  if (!ids.length) { console.log(`MISS ${item.id}`); await sleep(1500); continue; }

  const trailer = ids[0];
  const gallery = [];
  const picks = ids.slice(0, 4);
  for (let i = 0; i < picks.length; i++) {
    const src = await shot(picks[i], `${item.id}-${i + 1}`);
    if (src) gallery.push(src);
    await sleep(180);
  }
  media[item.id] = { trailer, gallery };
  console.log(`OK   ${item.id.padEnd(20)} ${trailer} · ${gallery.length} ảnh`);
  await sleep(1100);
}

await writeFile(path.join(ROOT, 'js', 'media.js'),
  '/* trailers + stills gathered by tools/fetch-media.mjs */\n' +
  'window.VaultMedia = ' + JSON.stringify(media, null, 2) + ';\n');
console.log(`\n${Object.keys(media).length} trailers`);
