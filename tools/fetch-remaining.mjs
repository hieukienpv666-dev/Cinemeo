/* Third pass: the last few posters.
   TVmaze for series (no key needed), Wikipedia for films, with slow retries. */
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'img');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) VaultDemo/1.0 (local demo)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const JOBS = [
  { id: 'severance', tvmaze: 'severance' },
  { id: 'arcane-s2', tvmaze: 'arcane' },
  { id: 'the-bear', tvmaze: 'the bear' },
  { id: 'scavengers-reign', tvmaze: 'scavengers reign' },
  { id: 'pluto', tvmaze: 'pluto' },
  { id: 'dune-part-two', wiki: 'Dune: Part Two' }
];

function dims(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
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

async function dl(url, referer) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, ...(referer ? { Referer: referer } : {}) } });
  if (res.status === 429) { await sleep(8000); return dl(url, referer); }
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

async function tvmazePoster(query) {
  const res = await fetch('https://api.tvmaze.com/singlesearch/shows?q=' + encodeURIComponent(query));
  if (!res.ok) return null;
  const show = await res.json();
  const img = show.image && (show.image.original || show.image.medium);
  if (!img) return null;
  return dl(img, 'https://www.tvmaze.com/');
}

async function wikiPoster(title) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const url = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/ /g, '_'));
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status === 429) { await sleep(7000); continue; }
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/property="og:image" content="([^"]+)"/);
    if (!m) return null;
    let src = m[1].replace(/&amp;/g, '&').split('?')[0];
    if (src.startsWith('//')) src = 'https:' + src;
    const out = await dl(src, 'https://en.wikipedia.org/');
    if (out) return out;
    await sleep(6000);
  }
  return null;
}

await mkdir(DIR, { recursive: true });

for (const job of JOBS) {
  let out = null;
  if (job.tvmaze) out = await tvmazePoster(job.tvmaze);
  if (!out && job.wiki) out = await wikiPoster(job.wiki);
  if (!out) { console.log(`MISS ${job.id}`); await sleep(2000); continue; }
  const file = `${job.id}.${out.ext}`;
  await writeFile(path.join(DIR, file), out.buf);
  console.log(`OK   ${job.id.padEnd(20)} ${Math.round(out.buf.length / 1024)}KB ${out.size ? out.size.w + 'x' + out.size.h : ''}`);
  await sleep(1200);
}

const files = (await readdir(DIR)).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
const map = {};
files.forEach((f) => { map[f.replace(/\.[^.]+$/, '')] = `img/${f}`; });
await writeFile(path.join(ROOT, 'js', 'images.js'),
  '/* cover art files downloaded by tools/fetch-images.mjs */\n' +
  'window.VaultImages = ' + JSON.stringify(map, null, 2) + ';\n');
console.log(`\n${files.length} images mapped`);
