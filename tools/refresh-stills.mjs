/* Replace the still gallery with real frames from each trailer (YouTube sd1-3) plus key art. */
import { readFile, writeFile, readdir, unlink, mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SHOTS = path.join(ROOT, 'img', 'shots');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

await mkdir(SHOTS, { recursive: true });
for (const f of await readdir(SHOTS)) await unlink(path.join(SHOTS, f));

let total = 0;
for (const [id, entry] of Object.entries(media)) {
  const plan = [
    ['maxresdefault', 'sddefault'],
    ['sd1', 'hq1'],
    ['sd2', 'hq2'],
    ['sd3', 'hq3']
  ];
  const gallery = [];
  for (let i = 0; i < plan.length; i++) {
    const buf = await grab(entry.trailer, plan[i]);
    if (!buf) continue;
    const file = `${id}-${i + 1}.jpg`;
    await writeFile(path.join(SHOTS, file), buf);
    gallery.push(`img/shots/${file}`);
    total++;
  }
  entry.gallery = gallery;
  console.log(`${id.padEnd(24)} ${gallery.length} ảnh`);
  await sleep(120);
}

await writeFile(path.join(ROOT, 'js', 'media.js'),
  '/* trailers + stills gathered by tools/fetch-media.mjs */\n' +
  'window.VaultMedia = ' + JSON.stringify(media, null, 2) + ';\n');
console.log(`\n${total} ảnh cho ${Object.keys(media).length} mục`);
