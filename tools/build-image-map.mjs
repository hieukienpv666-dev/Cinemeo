/* Rebuild js/images.js from whatever files exist in img/. */
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'img');

const files = (await readdir(DIR)).filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f));
const map = {};
files.forEach((f) => {
  const id = f.replace(/\.[^.]+$/, '');
  map[id] = `img/${f}`;
});

await writeFile(path.join(ROOT, 'js', 'images.js'),
  '/* cover art files downloaded by tools/fetch-images.mjs */\n' +
  'window.VaultImages = ' + JSON.stringify(map, null, 2) + ';\n');

console.log(`${files.length} images mapped`);
