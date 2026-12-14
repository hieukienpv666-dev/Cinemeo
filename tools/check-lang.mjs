// Read language metadata for every trailer from the watch page.
import { readFile } from 'node:fs/promises';

const mediaSrc = await readFile(new URL('../js/media.js', import.meta.url), 'utf8');
const media = [...mediaSrc.matchAll(/"([a-z0-9-]+)":\s*\{\s*"trailer":\s*"([A-Za-z0-9_-]{11})"/g)].map((m) => [m[1], m[2]]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function look(id) {
  const res = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en&gl=US`, {
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      'accept-language': 'en-US,en;q=0.9',
    },
  });
  const html = await res.text();
  const audio = html.match(/"defaultAudioLanguage":"([^"]+)"/);
  const audioTrack = html.match(/"audioTrack":\{[^}]*"displayName":"([^"]+)"/);
  const captions = html.match(/"captionTracks":\[\{"baseUrl":"[^"]*","name":\{"simpleText":"([^"]+)"[^}]*\},"vssId":"[^"]*","languageCode":"([^"]+)"/);
  const title = html.match(/<meta name="title" content="([^"]+)"/);
  return {
    id,
    audio: audio ? audio[1] : '',
    track: audioTrack ? audioTrack[1] : '',
    capName: captions ? captions[1] : '',
    capLang: captions ? captions[2] : '',
    title: title ? title[1] : '',
  };
}

const rows = [];
for (let i = 0; i < media.length; i += 4) {
  const batch = media.slice(i, i + 4);
  rows.push(...(await Promise.all(batch.map(([id, yt]) => look(yt).then((r) => ({ item: id, ...r }))))));
  await sleep(300);
}

for (const r of rows) console.log(`${r.item}\t${r.audio || '-'}\t${r.capLang || '-'}\t${r.capName || '-'}\t${r.title}`);
