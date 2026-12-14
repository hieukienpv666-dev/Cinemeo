/* Cinemeo — procedural cover art: layered SVG so the catalogue feels edited, not stock */
(function () {
  'use strict';

  let uid = 0;

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let s = seed || 1;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function initials(title) {
    const words = title.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
    const pick = words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2);
    return pick.toUpperCase();
  }

  function titleLines(title, perLine) {
    const words = title.split(/\s+/);
    const lines = [];
    let line = '';
    const max = perLine || 16;
    words.forEach((w) => {
      if (!line) { line = w; return; }
      if ((line + ' ' + w).length <= max) line += ' ' + w;
      else { lines.push(line); line = w; }
    });
    if (line) lines.push(line);
    if (lines.length > 3) {
      lines.length = 3;
      lines[2] = lines[2].slice(0, max - 1) + '…';
    }
    return lines;
  }

  function motifMarkup(motif, pal, r) {
    const [dark, mid, light] = pal;
    const parts = [];
    parts.push(`<circle cx="${120 + r() * 60}" cy="${140 + r() * 40}" r="150" fill="${light}" opacity="0.07"/>`);

    if (motif === 0) {
      for (let i = 0; i < 7; i++) {
        parts.push(`<circle cx="90" cy="230" r="${40 + i * 34}" fill="none" stroke="${light}" stroke-width="0.8" opacity="${0.34 - i * 0.035}"/>`);
      }
      parts.push(`<circle cx="90" cy="230" r="26" fill="${light}" opacity="0.5"/>`);
    } else if (motif === 1) {
      for (let i = -6; i < 14; i++) {
        parts.push(`<line x1="${i * 30 - 40}" y1="460" x2="${i * 30 + 130}" y2="-40" stroke="${light}" stroke-width="${i % 4 === 0 ? 2.4 : 0.7}" opacity="${i % 4 === 0 ? 0.3 : 0.14}"/>`);
      }
    } else if (motif === 2) {
      for (let gx = 0; gx < 6; gx++) {
        for (let gy = 0; gy < 8; gy++) {
          const rad = 1 + r() * 2.4;
          parts.push(`<circle cx="${40 + gx * 46}" cy="${40 + gy * 46}" r="${rad.toFixed(1)}" fill="${light}" opacity="${(0.10 + r() * 0.3).toFixed(2)}"/>`);
        }
      }
    } else if (motif === 3) {
      parts.push(`<path d="M-20 330 C 70 240, 110 350, 210 250 S 330 200, 380 250 L 380 420 L -20 420 Z" fill="${mid}" opacity="0.55"/>`);
      parts.push(`<path d="M-20 370 C 80 300, 130 400, 230 320 S 330 290, 380 320 L 380 420 L -20 420 Z" fill="${dark}" opacity="0.7"/>`);
      parts.push(`<circle cx="228" cy="128" r="46" fill="none" stroke="${light}" stroke-width="1" opacity="0.45"/>`);
    } else if (motif === 4) {
      for (let i = 0; i < 9; i++) {
        const y = 70 + i * 38;
        parts.push(`<path d="M-30 ${y} Q ${60 + r() * 40} ${y - 26}, ${140 + r() * 30} ${y + 10} T 340 ${y - 6}" fill="none" stroke="${light}" stroke-width="0.8" opacity="${(0.30 - i * 0.018).toFixed(2)}"/>`);
      }
    } else {
      parts.push(`<circle cx="150" cy="215" r="118" fill="${light}" opacity="0.16"/>`);
      parts.push(`<circle cx="150" cy="215" r="118" fill="none" stroke="${light}" stroke-width="1" opacity="0.5"/>`);
      parts.push(`<rect x="0" y="300" width="300" height="100" fill="${dark}" opacity="0.45"/>`);
      parts.push(`<line x1="0" y1="300" x2="300" y2="300" stroke="${light}" stroke-width="0.9" opacity="0.55"/>`);
    }
    return parts.join('');
  }

  function cover(item, opts) {
    opts = opts || {};
    const id = 'c' + (++uid);
    const pal = item.palette || ['#15181c', '#3a4a5a', '#d8c8a8'];
    const seed = hashString(item.id) + (opts.seed || 0);
    const r = rng(seed);
    const mark = initials(item.title);
    const lines = titleLines(item.title);
    const titleStyle = lines.length >= 3
      ? { size: 17.5, start: 306, gap: 19 }
      : lines.length === 2
        ? { size: 20.5, start: 320, gap: 22 }
        : { size: 22, start: 330, gap: 22 };
    const label = item.type === 'game' ? 'GAME' :
      item.type === 'film' ? 'FILM' :
      item.type === 'anime' ? 'ANIME' : 'SERIES';

    return `
<svg class="cover" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${escapeAttr(item.title)}">
  <defs>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pal[1]}"/>
      <stop offset="58%" stop-color="${pal[0]}"/>
      <stop offset="100%" stop-color="${pal[0]}"/>
    </linearGradient>
    <radialGradient id="${id}-glow" cx="70%" cy="18%" r="70%">
      <stop offset="0%" stop-color="${pal[2]}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${pal[2]}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-veil" x1="0" y1="0.3" x2="0" y2="1">
      <stop offset="0%" stop-color="#050607" stop-opacity="0"/>
      <stop offset="100%" stop-color="#050607" stop-opacity="0.92"/>
    </linearGradient>
    <filter id="${id}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="${seed % 90}"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer><feFuncA type="linear" slope="0.14"/></feComponentTransfer>
    </filter>
    <filter id="${id}-soft"><feGaussianBlur stdDeviation="26"/></filter>
  </defs>

  <rect width="300" height="400" fill="url(#${id}-bg)"/>
  <ellipse cx="${190 + r() * 40}" cy="${70 + r() * 40}" rx="150" ry="120" fill="${pal[2]}" opacity="0.12" filter="url(#${id}-soft)"/>
  <g>${motifMarkup(item.motif, pal, r)}</g>
  <rect width="300" height="400" fill="#05070a" opacity="0.3"/>
  <rect width="300" height="400" fill="url(#${id}-veil)"/>

  <text x="26" y="46" font-family="'Inter', system-ui, sans-serif" font-size="8.5"
        letter-spacing="3.2" fill="${pal[2]}" opacity="0.8">${label}</text>
  <line x1="26" y1="296" x2="54" y2="296" stroke="${pal[2]}" stroke-width="1.2" opacity="0.75"/>
  ${lines.map((l, i) => `<text x="25" y="${titleStyle.start + i * titleStyle.gap}" font-family="'Instrument Serif', Georgia, serif"
        font-size="${titleStyle.size}" letter-spacing="-0.2" fill="#f5f1e7" opacity="0.94">${escapeAttr(l)}</text>`).join('')}
  <text x="26" y="378" font-family="'Inter', system-ui, sans-serif" font-size="8.5"
        letter-spacing="1.7" fill="#e9e6df" opacity="0.55">${escapeAttr(String(item.year))}</text>
  <rect width="300" height="400" filter="url(#${id}-grain)" opacity="0.26"/>
</svg>`;
  }

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  window.CoverArt = { cover: cover };
})();
