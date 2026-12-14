/* Re-grab the still gallery for a few items only (after changing their trailer).
   Usage: node tools/refresh-item-stills.mjs frieren perfect-days */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'img', 'shots');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0';
const ids = process.argv.slice(2);
if (!ids.length) {
  console.error('usage: node tools/refresh-item-stills.mjs <item-id...>');
  process.exit(1);
}

const code = await readFile(path.join(ROOT, 'js', 'media.js'), 'utf8');
const media = JSON.parse(code.slice(code.indexOf('{')).replace(/;\s*$/, ''));

async function grab(videoId, names) {
  for (const name of names) {
    const res = await fetch(`https://i.ytimg.com/vi/${videoId}/${name}.jpg`, { headers: { 'User-Agent': UA } });
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 8000) continue;
    return buf;
  }
  return null;
}

const plan = [['maxresdefault', 'sddefault'], ['sd1', 'hq1'], ['sd2', 'hq2'], ['sd3', 'hq3']];

for (const id of ids) {
  const entry = media[id];
  if (!entry) { console.log(`MISS ${id}`); continue; }
  const gallery = [];
  for (let i = 0; i < plan.length; i++) {
    const buf = await grab(entry.trailer, plan[i]);
    if (!buf) continue;
    const file = `${id}-${i + 1}.jpg`;
    await writeFile(path.join(SHOTS, file), buf);
    gallery.push(`img/shots/${file}`);
    console.log(`  ${file} ${(buf.length / 1024 | 0)} KB`);
  }
  entry.gallery = gallery;
  console.log(`${id} -> ${gallery.length} ảnh (${entry.trailer})`);
}

await writeFile(path.join(ROOT, 'js', 'media.js'),
  '/* trailers + stills gathered by tools/fetch-media.mjs */\n' +
  'window.VaultMedia = ' + JSON.stringify(media, null, 2) + ';\n');
