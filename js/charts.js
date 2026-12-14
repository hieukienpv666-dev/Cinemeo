/* Cinemeo — hand-built SVG charts (no chart library) */
(function () {
  'use strict';

  function barList(rows, max) {
    const top = max || Math.max(1, ...rows.map((r) => r.value));
    return `<div class="bars">${rows.map((r) => {
      const pct = Math.round((r.value / top) * 100);
      return `<div class="bars__row">
        <span class="bars__label">${r.label}</span>
        <span class="bars__track"><span class="bars__fill" style="width:${Math.max(4, pct)}%"></span></span>
        <span class="bars__value">${r.display || r.value}</span>
      </div>`;
    }).join('')}</div>`;
  }

  function donut(segments, centerLabel, centerSub) {
    const total = segments.reduce((s, x) => s + x.value, 0) || 1;
    const R = 62, C = 2 * Math.PI * R;
    let offset = 0;
    const arcs = segments.map((s, i) => {
      const len = (s.value / total) * C;
      const dash = `${len} ${C - len}`;
      const el = `<circle class="donut__seg seg-${i % 5}" cx="80" cy="80" r="${R}"
        stroke-dasharray="${dash}" stroke-dashoffset="${-offset}"
        stroke-width="13" fill="none" stroke-linecap="butt"/>`;
      offset += len;
      return el;
    }).join('');
    return `<div class="donut">
      <svg viewBox="0 0 160 160" role="img" aria-label="Phân bổ theo nền tảng">
        <circle cx="80" cy="80" r="${R}" stroke="rgba(255,255,255,.06)" stroke-width="13" fill="none"/>
        <g transform="rotate(-90 80 80)">${arcs}</g>
        <text x="80" y="76" text-anchor="middle" class="donut__num">${centerLabel}</text>
        <text x="80" y="96" text-anchor="middle" class="donut__sub">${centerSub}</text>
      </svg>
      <ul class="legend">${segments.map((s, i) => `<li><span class="dot seg-${i % 5}"></span>${s.label}<b>${s.value}</b></li>`).join('')}</ul>
    </div>`;
  }

  function areaChart(points, labels) {
    const W = 560, H = 170, P = 18;
    const max = Math.max(1, ...points);
    const stepX = (W - P * 2) / Math.max(1, points.length - 1);
    const coords = points.map((v, i) => {
      const x = P + i * stepX;
      const y = H - P - (v / max) * (H - P * 2.6);
      return [x, y];
    });
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c[0].toFixed(1)} ${c[1].toFixed(1)}`).join(' ');
    const area = `${line} L${coords[coords.length - 1][0].toFixed(1)} ${H - P} L${coords[0][0].toFixed(1)} ${H - P} Z`;
    return `<div class="chart">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="chart__svg" role="img" aria-label="Giờ hoàn thành theo tháng">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d9364a" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#d9364a" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${[0.25, 0.5, 0.75].map((f) => `<line x1="${P}" x2="${W - P}" y1="${P + (H - P * 2) * f}" y2="${P + (H - P * 2) * f}" stroke="rgba(255,255,255,.055)" stroke-dasharray="3 5"/>`).join('')}
        <path d="${area}" fill="url(#areaFill)"/>
        <path d="${line}" fill="none" stroke="#d9364a" stroke-width="1.8" stroke-linejoin="round"/>
        ${coords.map((c) => `<circle cx="${c[0]}" cy="${c[1]}" r="2.6" fill="#0A0B0C" stroke="#d9364a" stroke-width="1.6"/>`).join('')}
      </svg>
      <div class="chart__x">${labels.map((l) => `<span>${l}</span>`).join('')}</div>
    </div>`;
  }

  window.VaultCharts = { barList, donut, areaChart };
})();
