// Search YouTube and list candidate videos (id, title, channel) for a query.
// Usage: node tools/find-trailer.mjs "query" [count]
const query = process.argv[2];
const count = Number(process.argv[3] || 8);
if (!query) {
  console.error('usage: node tools/find-trailer.mjs "query" [count]');
  process.exit(1);
}

const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en&gl=US`;
const res = await fetch(url, {
  headers: {
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    'accept-language': 'en-US,en;q=0.9',
  },
});
const html = await res.text();
const data = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
if (!data) {
  console.error('no ytInitialData');
  process.exit(2);
}
const json = JSON.parse(data[1]);
const out = [];
function walk(node) {
  if (!node || typeof node !== 'object') return;
  if (node.videoRenderer && node.videoRenderer.videoId) {
    const v = node.videoRenderer;
    const title = v.title?.runs?.map((r) => r.text).join('') || '';
    const channel = v.ownerText?.runs?.[0]?.text || '';
    const len = v.lengthText?.simpleText || '';
    out.push({ id: v.videoId, title, channel, len });
  }
  for (const k of Object.keys(node)) walk(node[k]);
}
walk(json);
for (const v of out.slice(0, count)) console.log(`${v.id}\t${v.channel}\t${v.len}\t${v.title}`);
