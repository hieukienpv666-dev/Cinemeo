// Check every trailer: is it public, embeddable, and does the title match the item?
import { readFile, writeFile } from 'node:fs/promises';

const mediaSrc = await readFile(new URL('../js/media.js', import.meta.url), 'utf8');
const dataSrc = await readFile(new URL('../js/data.js', import.meta.url), 'utf8');

const media = {};
for (const m of mediaSrc.matchAll(/"([a-z0-9-]+)":\s*\{\s*"trailer":\s*"([A-Za-z0-9_-]{11})"/g)) {
  media[m[1]] = m[2];
}

const titles = {};
for (const m of dataSrc.matchAll(/id:\s*'([a-z0-9-]+)'[\s\S]{0,120}?title:\s*'([^']+)'/g)) {
  titles[m[1]] = m[2];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function embedStatus(id) {
  const res = await fetch(`https://www.youtube.com/embed/${id}?autoplay=0`, {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'accept-language': 'en-US,en;q=0.9' },
  });
  const html = await res.text();
  const status = html.match(/"playabilityStatus":\{"status":"([A-Z_]+)"/);
  const reason = html.match(/"reason":\{"simpleText":"([^"]+)"/);
  const playable = html.includes('"playableInEmbed":true');
  return {
    http: res.status,
    status: status ? status[1] : 'UNKNOWN',
    reason: reason ? reason[1].slice(0, 90) : '',
    playableInEmbed: playable,
  };
}

async function oembed(id) {
  const res = await fetch(
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`,
    { headers: { 'user-agent': 'Mozilla/5.0' } },
  );
  if (!res.ok) return { http: res.status, title: '', author: '' };
  const j = await res.json();
  return { http: res.status, title: j.title, author: j.author_name };
}

const rows = [];
for (const [id, yt] of Object.entries(media)) {
  try {
    const [em, om] = await Promise.all([embedStatus(yt), oembed(yt)]);
    rows.push({ id, item: titles[id] || '', yt, ...em, ...om });
  } catch (err) {
    rows.push({ id, item: titles[id] || '', yt, status: 'FETCH_ERROR', error: String(err) });
  }
  await sleep(250);
}

await writeFile(new URL('./trailer-report.json', import.meta.url), JSON.stringify(rows, null, 2));
const bad = rows.filter((r) => r.status !== 'OK' || r.playableInEmbed === false || r.http !== 200);
console.log(JSON.stringify({ total: rows.length, bad: bad.map((r) => ({ id: r.id, yt: r.yt, status: r.status, reason: r.reason, embed: r.playableInEmbed, title: r.title })) }, null, 2));
console.log('---');
for (const r of rows) console.log(`${r.id}\t${r.yt}\t${r.status}\t${r.author}\t${r.title}`);
