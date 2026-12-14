/* Cinemeo — app shell, views, recommendation engine */
(function () {
  'use strict';

  const { PLATFORMS, TAGS, GENRES, MOODS, STATUSES, CATALOG } = window.VaultData;
  const Cover = window.CoverArt.cover;
  const Charts = window.VaultCharts;
  const KEY = 'vault.state.v2';
  const ACCOUNT_KEY = 'cinemeo.account';
  const ACCOUNTS_KEY = 'cinemeo.accounts';

  const PLATFORM_SHORT = {
    pc: 'PC', ps5: 'PlayStation', xbox: 'Xbox', switch: 'Switch', mobile: 'Mobile',
    netflix: 'Netflix', appletv: 'Apple TV+', max: 'Max', disney: 'Disney+', vod: 'Thuê số'
  };
  const TYPE_LABEL = { game: 'Game', film: 'Phim', series: 'Series', anime: 'Anime' };
  const VIEW_META = {
    discover: { eyebrow: 'Khám phá', title: 'Hôm nay xem gì?' },
    library: { eyebrow: 'Bộ sưu tập', title: 'Thư viện của Minh Anh' },
    foryou: { eyebrow: 'Cá nhân hóa', title: 'Dành riêng cho bạn' },
    insights: { eyebrow: 'Nhìn lại', title: 'Gu của bạn, bằng số liệu' }
  };
  const MONTHS = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];

  const byId = new Map(CATALOG.map((i) => [i.id, i]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function fmtHours(n) { if (!n) return '0'; return n >= 10 ? String(Math.round(n)) : n.toFixed(1).replace('.0', ''); }
  function lengthOf(item) {
    if (item.type === 'game') return `${Math.round(item.minutes / 60)} giờ`;
    if (item.type === 'film') return `${item.minutes} phút`;
    return `${Math.round(item.minutes / 50)} tập`;
  }
  function platformsText(item) {
    return item.platforms.map((p) => PLATFORM_SHORT[p] || p).slice(0, 3).join(' · ');
  }
  function debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }

  /* ---------------- state ---------------- */

  function seedLibrary() {
    return {
      'elden-ring': { status: 'playing', progress: 62, rating: 5, hours: 74, addedAt: '2025-09-14', finishedAt: null, note: 'Đang ở Mountaintops. Mỗi tối một dungeon, không vội.' },
      'bg3': { status: 'finished', progress: 100, rating: 5, hours: 112, addedAt: '2026-01-05', finishedAt: '2026-02-11', note: 'Chơi full co-op với Nam. Phần cuối vẫn ám ảnh.' },
      'hollow-knight': { status: 'finished', progress: 100, rating: 5, hours: 46, addedAt: '2025-12-20', finishedAt: '2026-03-19', note: '' },
      'pentiment': { status: 'finished', progress: 100, rating: 4, hours: 20, addedAt: '2026-02-02', finishedAt: '2026-04-04', note: '' },
      'it-takes-two': { status: 'finished', progress: 100, rating: 4, hours: 14, addedAt: '2026-04-01', finishedAt: '2026-05-16', note: '' },
      'blue-eye-samurai': { status: 'finished', progress: 100, rating: 5, hours: 6.5, addedAt: '2026-05-02', finishedAt: '2026-06-08', note: 'Tuyệt phẩm hoạt hình. Xem lại phần cuối hai lần.' },
      'severance': { status: 'finished', progress: 100, rating: 5, hours: 18, addedAt: '2026-05-20', finishedAt: '2026-07-08', note: '' },
      'hades-2': { status: 'playing', progress: 34, rating: 4, hours: 22, addedAt: '2026-11-20', finishedAt: null, note: 'Đang mở khóa vũ khí thứ ba.' },
      'balatro': { status: 'playing', progress: 48, rating: 4, hours: 19, addedAt: '2026-10-11', finishedAt: null, note: '' },
      'disco-elysium': { status: 'paused', progress: 41, rating: 4, hours: 12, addedAt: '2026-06-12', finishedAt: null, note: 'Tạm dừng ở ngày thứ ba.' },
      'dune-part-two': { status: 'finished', progress: 100, rating: 4, hours: 2.8, addedAt: '2026-09-02', finishedAt: '2026-09-27', note: '' },
      'the-bear': { status: 'finished', progress: 100, rating: 4, hours: 12, addedAt: '2026-08-09', finishedAt: '2026-10-16', note: '' },
      'perfect-days': { status: 'finished', progress: 100, rating: 4, hours: 2.1, addedAt: '2026-10-29', finishedAt: '2026-11-02', note: '' },
      'frieren': { status: 'wishlist', progress: 0, rating: 0, hours: 0, addedAt: '2026-11-08', finishedAt: null, note: '' },
      'zelda-totk': { status: 'wishlist', progress: 0, rating: 0, hours: 0, addedAt: '2026-11-26', finishedAt: null, note: '' }
    };
  }

  const defaultFilters = () => ({ q: '', type: 'all', platform: 'all', genre: 'all', sort: 'trending' });
  const defaultLibFilters = () => ({ platform: 'all', genre: 'all' });

  const defaultState = () => ({
    library: seedLibrary(),
    filters: defaultFilters(),
    libFilters: defaultLibFilters(),
    prefs: { mood: 'any', minutes: 120, platform: 'any', genres: [] },
    seen: false
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        library: parsed.library || base.library,
        filters: Object.assign(base.filters, parsed.filters || {}),
        libFilters: Object.assign(base.libFilters, parsed.libFilters || {}),
        prefs: Object.assign(base.prefs, parsed.prefs || {}),
        seen: true
      };
    } catch (e) { return defaultState(); }
  }

  const state = load();
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        library: state.library, filters: state.filters, libFilters: state.libFilters, prefs: state.prefs
      }));
    } catch (e) { /* storage full */ }
  }

  function entry(id) { return state.library[id]; }
  function isSaved(id) { return !!state.library[id]; }

  /* ---------------- queries ---------------- */

  function matchesFilters(item) {
    const f = state.filters;
    if (f.type !== 'all' && item.type !== f.type) return false;
    if (f.platform !== 'all' && !item.platforms.includes(f.platform)) return false;
    if (f.genre !== 'all' && !item.genres.includes(f.genre)) return false;
    if (f.q) {
      const hay = [item.title, item.creator, ...item.tags.map((t) => TAGS[t] || t)].join(' ').toLowerCase();
      if (!hay.includes(f.q.toLowerCase())) return false;
    }
    return true;
  }

  function visibleCatalog() {
    const sort = state.filters.sort;
    const list = CATALOG.filter(matchesFilters);
    const cmp = {
      trending: (a, b) => b.score - a.score,
      score: (a, b) => b.score - a.score,
      newest: (a, b) => b.year - a.year,
      shortest: (a, b) => a.minutes - b.minutes,
      title: (a, b) => a.title.localeCompare(b.title, 'vi')
    }[sort] || ((a, b) => b.score - a.score);
    return list.sort(cmp);
  }

  function libraryItems() {
    return Object.keys(state.library)
      .map((id) => (byId.get(id) ? { item: byId.get(id), entry: state.library[id] } : null))
      .filter(Boolean)
      .sort((a, b) => (b.entry.addedAt || '').localeCompare(a.entry.addedAt || ''));
  }

  /* ---------------- recommendation engine ---------------- */

  function tasteProfile() {
    const tags = {};
    const platforms = {};
    let hoursByType = { game: 0, watch: 0 };
    libraryItems().forEach(({ item, entry: e }) => {
      const w = (e.rating >= 4 ? 1.7 : e.rating === 3 ? 1 : 1.15) *
        ({ finished: 1.5, playing: 1.2, paused: 0.7, wishlist: 0.5 }[e.status] || 1);
      item.tags.forEach((t) => { tags[t] = (tags[t] || 0) + w; });
      item.platforms.forEach((p) => { platforms[p] = (platforms[p] || 0) + w * 0.5; });
      if (item.type === 'game') hoursByType.game += e.hours || 0; else hoursByType.watch += e.hours || 0;
    });
    const top = Object.entries(tags).sort((a, b) => b[1] - a[1]);
    const max = top.length ? top[0][1] : 1;
    return { tags, top, max, platforms, hoursByType };
  }

  function recommend() {
    const prefs = state.prefs;
    const profile = tasteProfile();
    const rows = [];

    CATALOG.forEach((item) => {
      const existing = entry(item.id);
      if (existing && (existing.status === 'finished' || existing.status === 'playing')) return;

      let tagHits = 0;
      profile.top.forEach(([tag, w]) => {
        if (item.tags.includes(tag)) tagHits += (w / profile.max) * (tag === profile.top[0][0] ? 1.25 : 1);
      });
      const tagNorm = clamp(tagHits / 2.1, 0, 1);

      const likedGenres = prefs.genres || [];
      const genreHits = item.genres.filter((g) => likedGenres.includes(g));
      const genreFit = likedGenres.length ? clamp(genreHits.length / Math.min(2, likedGenres.length), 0, 1) : 0.45;

      const moodFit = prefs.mood === 'any' ? 0.55 : (item.mood.includes(prefs.mood) ? 1 : 0);
      const timeFit = prefs.minutes >= 999 ? 0.9
        : item.minutes <= prefs.minutes ? 1
        : item.minutes <= prefs.minutes * 1.8 ? 0.55 : 0.1;
      const platFit = prefs.platform === 'any' ? 0.8 : (item.platforms.includes(prefs.platform) ? 1 : 0.15);

      const raw = tagNorm * 0.4 + genreFit * 0.2 + moodFit * 0.15 + timeFit * 0.15 + platFit * 0.1;
      let match = Math.round(46 + raw * 52);
      if (existing) match -= 6;
      match = clamp(match, 41, 98);

      const reasons = [];
      if (genreHits.length && likedGenres.length) reasons.push(`Hợp gu: ${GENRES[genreHits[0]]}`);
      profile.top.filter(([tag]) => item.tags.includes(tag)).slice(0, 2)
        .forEach(([tag]) => reasons.push(TAGS[tag] || tag));
      if (prefs.mood !== 'any' && item.mood.includes(prefs.mood)) reasons.push('Hợp tâm trạng hôm nay');
      if (timeFit === 1) reasons.push(prefs.minutes >= 999 ? 'Thoải mái thời lượng' : `Vừa ${prefs.minutes >= 60 ? Math.round(prefs.minutes / 60) + ' giờ' : prefs.minutes + ' phút'}`);
      if (item.score >= 92) reasons.push('Được đánh giá cao');

      rows.push({ item, match, reasons: reasons.slice(0, 4) });
    });

    return rows.sort((a, b) => (b.match - a.match) || (b.item.score - a.item.score));
  }

  /* ---------------- shared markup ---------------- */

  function Art(item, opts) {
    const src = (window.VaultImages || {})[item.id];
    const photo = src
      ? `<img class="cover cover--photo" src="${esc(src)}" alt="Bìa ${esc(item.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
      : '';
    return `<span class="art">${Cover(item, opts)}${photo}</span>`;
  }

  function mediaOf(item) {
    return (window.VaultMedia || {})[item.id] || {};
  }

  function playIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" class="playicon"><path d="M8 5.5v13l11-6.5z"/></svg>';
  }

  function galleryBlock(item) {
    const m = mediaOf(item);
    if (!m.gallery || !m.gallery.length) return '';
    return `<div class="gallery">
      <div class="gallery__head"><span>Ảnh giới thiệu</span><em>${m.gallery.length} ảnh</em></div>
      <div class="gallery__row">${m.gallery.map((src, i) => `
        <button class="shot" data-action="photo" data-id="${item.id}" data-index="${i}" aria-label="Xem ảnh ${i + 1}">
          <img src="${esc(src)}" alt="Ảnh ${i + 1} của ${esc(item.title)}" loading="lazy" />
        </button>`).join('')}</div>
    </div>`;
  }

  function starRow(rating, interactive) {
    let out = '<div class="stars' + (interactive ? ' stars--input' : '') + '">';
    for (let i = 1; i <= 5; i++) {
      out += interactive
        ? `<button type="button" class="star${i <= rating ? ' is-on' : ''}" data-action="rate" data-rate="${i}" aria-label="${i} sao">★</button>`
        : `<span class="star${i <= rating ? ' is-on' : ''}">★</span>`;
    }
    return out + '</div>';
  }

  function platformRow(item) {
    return `<div class="platrow">${item.platforms.map((p) => `<span class="plat">${esc(PLATFORM_SHORT[p] || p)}</span>`).join('')}</div>`;
  }

  function tagRow(item, limit) {
    return `<div class="tagrow">${item.tags.slice(0, limit || 3).map((t) => `<span class="tag">${esc(TAGS[t] || t)}</span>`).join('')}</div>`;
  }

  function discoverCard(item) {
    const saved = isSaved(item.id);
    return `<article class="card" data-id="${item.id}" data-action="open">
      <div class="card__art">
        ${Art(item)}
        <span class="card__score" title="Điểm đánh giá tổng hợp">${item.score}</span>
        ${mediaOf(item).trailer ? `<button class="card__trailer" data-action="trailer" data-id="${item.id}" aria-label="Xem trailer ${esc(item.title)}">${playIcon()}<span>Trailer</span></button>` : ''}
        <button class="card__add${saved ? ' is-saved' : ''}" data-action="quick-add" aria-label="Thêm ${esc(item.title)} vào thư viện">${saved ? '✓' : '+'}</button>
        <button class="card__open" data-action="open">Xem chi tiết</button>
      </div>
      <div class="card__body">
        <h3 class="card__title">${esc(item.title)}</h3>
        <p class="card__meta">${esc(item.creator)} · ${item.year} · ${lengthOf(item)}</p>
        <div class="tagrow">
          <span class="tag tag--genre">${esc(GENRES[item.genres[0]] || item.genres[0])}</span>
          ${item.tags.filter((t) => TAGS[t]).slice(0, 2).map((t) => `<span class="tag">${esc(TAGS[t])}</span>`).join('')}
        </div>
      </div>
    </article>`;
  }

  function libraryCard(item, e) {
    return `<article class="libcard" data-id="${item.id}" data-action="open">
      <div class="libcard__art">
        ${Art(item)}
        <span class="pill pill--${e.status}">${STATUSES[e.status].label}</span>
        <button class="libcard__open" data-action="open">Mở</button>
      </div>
      <div class="libcard__body">
        <h3 class="libcard__title">${esc(item.title)}</h3>
        <p class="libcard__meta">${esc(platformsText(item))} · ${lengthOf(item)}</p>
        ${(e.status === 'playing' || e.status === 'paused')
          ? `<div class="progress"><span style="width:${e.progress || 0}%"></span></div>`
          : '<div class="progress progress--empty"></div>'}
        <div class="libcard__foot">
          ${e.rating ? starRow(e.rating, false) : '<span class="muted small">Chưa chấm</span>'}
          <span class="libcard__hours">${e.hours ? fmtHours(e.hours) + (item.type === 'game' ? ' giờ' : ' giờ xem') : '—'}</span>
        </div>
      </div>
    </article>`;
  }

  function emptyState(title, body, action) {
    return `<div class="empty">
      <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="20" width="44" height="32" rx="3"/><path d="M10 28h44M22 20V12h20v8"/></svg>
      <h3>${esc(title)}</h3><p>${esc(body)}</p>${action || ''}
    </div>`;
  }

  /* ---------------- views ---------------- */

  function viewDiscover() {
    const featured = byId.get('clair-obscur');
    const list = visibleCatalog();
    const f = state.filters;
    const typeChips = [['all', 'Tất cả'], ['game', 'Game'], ['film', 'Phim'], ['series', 'Series'], ['anime', 'Anime']];
    const platChips = [['all', 'Mọi nền tảng'], ...Object.keys(PLATFORMS).map((p) => [p, PLATFORMS[p].label])];
    const genreChips = [['all', 'Mọi thể loại'], ...Object.keys(GENRES).map((g) => [g, GENRES[g]])];

    return `
    <section class="spotlight">
      <div class="spotlight__copy">
        <p class="eyebrow">Biên tập chọn · Tuần này</p>
        <h2 class="display">${esc(featured.title)}</h2>
        <p class="spotlight__blurb">${esc(featured.blurb)}</p>
        <div class="spotlight__meta">
          <span class="spotlight__grade">${featured.score} điểm tổng hợp</span><i></i>
          <span>${esc(featured.creator)}</span><i></i><span>${featured.year}</span><i></i><span>${lengthOf(featured)}</span><i></i><span>${esc(platformsText(featured))}</span>
        </div>
        <div class="spotlight__actions">
          ${mediaOf(featured).trailer ? `<button class="btn btn--play" data-action="trailer" data-id="${featured.id}">${playIcon()}Xem trailer</button>` : ''}
          <button class="btn btn--primary" data-action="open" data-id="${featured.id}">Xem chi tiết</button>
          <button class="btn btn--ghost" data-action="quick-add" data-id="${featured.id}">${isSaved(featured.id) ? 'Đã có trong thư viện' : '+ Thêm vào thư viện'}</button>
        </div>
      </div>
      <div class="spotlight__art">
        <div class="spotlight__cover">${Art(featured, { seed: 3 })}</div>
        <div class="spotlight__tags">${featured.tags.slice(0, 3).map((t) => `<span>${esc(TAGS[t] || t)}</span>`).join('')}</div>
      </div>
    </section>

    <section class="section">
      <div class="section__head">
        <div>
          <h2 class="section__title">Toàn bộ danh mục</h2>
          <p class="section__sub">${list.length} nội dung khớp bộ lọc · cập nhật 12/2026</p>
        </div>
        <label class="selectbox">
          <span>Sắp xếp</span>
          <select data-sort>
            <option value="trending"${f.sort === 'trending' ? ' selected' : ''}>Thịnh hành</option>
            <option value="newest"${f.sort === 'newest' ? ' selected' : ''}>Mới nhất</option>
            <option value="score"${f.sort === 'score' ? ' selected' : ''}>Điểm cao</option>
            <option value="shortest"${f.sort === 'shortest' ? ' selected' : ''}>Ngắn nhất</option>
            <option value="title"${f.sort === 'title' ? ' selected' : ''}>A → Z</option>
          </select>
        </label>
      </div>

      <div class="filters">
        <div class="chiprow">
          <span class="chiplabel">Loại</span>
          ${typeChips.map(([v, l]) => `<button class="chip${f.type === v ? ' is-on' : ''}" data-filter="type" data-value="${v}">${l}</button>`).join('')}
        </div>
        <div class="chiprow">
          <span class="chiplabel">Thể loại</span>
          ${genreChips.map(([v, l]) => `<button class="chip${f.genre === v ? ' is-on' : ''}" data-filter="genre" data-value="${v}">${l}</button>`).join('')}
        </div>
        <div class="chiprow">
          <span class="chiplabel">Nền tảng</span>
          ${platChips.map(([v, l]) => `<button class="chip${f.platform === v ? ' is-on' : ''}" data-filter="platform" data-value="${v}">${l}</button>`).join('')}
        </div>
      </div>

      ${list.length ? `<div class="grid">${list.map(discoverCard).join('')}</div>`
        : emptyState('Không tìm thấy nội dung', 'Thử bỏ một vài bộ lọc hoặc tìm bằng từ khóa khác.', '<button class="btn btn--ghost" data-action="reset-filters">Xóa bộ lọc</button>')}
    </section>`;
  }

  function viewLibrary() {
    const items = libraryItems();
    const totals = items.reduce((acc, { entry: e }) => {
      acc.hours += e.hours || 0;
      if (e.status === 'finished') acc.finished += 1;
      if (e.rating) { acc.ratingSum += e.rating; acc.ratingCount += 1; }
      return acc;
    }, { hours: 0, finished: 0, ratingSum: 0, ratingCount: 0 });
    const active = state.libraryTab || 'all';
    const lf = state.libFilters;
    const q = state.filters.q.trim().toLowerCase();
    const shown = items.filter(({ item, entry: e }) =>
      (active === 'all' || e.status === active) &&
      (lf.platform === 'all' || item.platforms.includes(lf.platform)) &&
      (lf.genre === 'all' || item.genres.includes(lf.genre)) &&
      (!q || (item.title + ' ' + item.creator).toLowerCase().includes(q))
    );
    const counts = { all: items.length };
    Object.keys(STATUSES).forEach((s) => { counts[s] = items.filter(({ entry: e }) => e.status === s).length; });
    const libPlatforms = Object.keys(PLATFORMS).filter((p) => items.some(({ item }) => item.platforms.includes(p)));
    const libGenres = Object.keys(GENRES).filter((g) => items.some(({ item }) => item.genres.includes(g)));
    const filtering = lf.platform !== 'all' || lf.genre !== 'all';

    return `
    <section class="kpis">
      <div class="kpi"><span class="kpi__label">Trong thư viện</span><b class="kpi__value">${items.length}</b><span class="kpi__sub">nội dung</span></div>
      <div class="kpi"><span class="kpi__label">Tổng thời gian</span><b class="kpi__value">${fmtHours(Math.round(totals.hours))}<em>giờ</em></b><span class="kpi__sub">đã chơi &amp; đã xem</span></div>
      <div class="kpi"><span class="kpi__label">Đã hoàn thành</span><b class="kpi__value">${totals.finished}</b><span class="kpi__sub">${items.length ? Math.round((totals.finished / items.length) * 100) : 0}% thư viện</span></div>
      <div class="kpi"><span class="kpi__label">Điểm bạn chấm</span><b class="kpi__value">${totals.ratingCount ? (totals.ratingSum / totals.ratingCount).toFixed(1).replace('.', ',') : '—'}<em>/5</em></b><span class="kpi__sub">${totals.ratingCount} mục đã chấm</span></div>
    </section>

    <section class="section">
      <div class="section__head">
        <div>
          <h2 class="section__title">Bộ sưu tập</h2>
          <p class="section__sub">Theo dõi tiến độ, chấm điểm và ghi chú của bạn</p>
        </div>
        <div class="toolrow">
          <button class="btn btn--tiny" data-action="export">Xuất dữ liệu</button>
          <button class="btn btn--tiny" data-action="import">Nhập dữ liệu</button>
          <button class="btn btn--tiny btn--quiet" data-action="reset">Dữ liệu mẫu</button>
        </div>
      </div>

      <div class="tabs">
        ${[['all', 'Tất cả']].concat(Object.keys(STATUSES).map((s) => [s, STATUSES[s].label]))
          .map(([v, l]) => `<button class="tab${active === v ? ' is-on' : ''}" data-tab="${v}">${l}<em>${counts[v] || 0}</em></button>`).join('')}
      </div>

      <div class="filters filters--inline">
        <label class="selectbox">
          <span>Thể loại</span>
          <select data-lib-filter="genre">
            <option value="all"${lf.genre === 'all' ? ' selected' : ''}>Mọi thể loại</option>
            ${libGenres.map((g) => `<option value="${g}"${lf.genre === g ? ' selected' : ''}>${GENRES[g]}</option>`).join('')}
          </select>
        </label>
        <label class="selectbox">
          <span>Nền tảng</span>
          <select data-lib-filter="platform">
            <option value="all"${lf.platform === 'all' ? ' selected' : ''}>Mọi nền tảng</option>
            ${libPlatforms.map((p) => `<option value="${p}"${lf.platform === p ? ' selected' : ''}>${PLATFORMS[p].label}</option>`).join('')}
          </select>
        </label>
        ${filtering ? `<button class="btn btn--tiny" data-action="reset-lib-filters">Xóa lọc</button>` : ''}
        <span class="filters__count">${shown.length} / ${items.length} mục</span>
      </div>

      ${shown.length ? `<div class="grid grid--lib">${shown.map(({ item, entry: e }) => libraryCard(item, e)).join('')}</div>`
        : emptyState('Chưa có gì ở đây', filtering ? 'Không mục nào khớp bộ lọc thể loại và nền tảng đang chọn.' : 'Thêm nội dung từ Khám phá hoặc Dành cho bạn để bắt đầu theo dõi.', filtering ? '<button class="btn btn--ghost" data-action="reset-lib-filters">Xóa bộ lọc</button>' : '<a class="btn btn--primary" href="#/discover" data-nav>Đi tới Khám phá</a>')}
    </section>`;
  }

  function viewForYou() {
    const rows = recommend();
    const top = rows[0];
    const rest = rows.slice(1, 7);
    const p = state.prefs;
    const moodChips = [['any', 'Mọi tâm trạng'], ...Object.keys(MOODS).map((m) => [m, MOODS[m]])];
    const times = [[30, '30 phút'], [60, '1 giờ'], [120, '2 giờ'], [240, '4 giờ'], [999, 'Không giới hạn']];
    const platChips = [['any', 'Nền tảng nào cũng được'], ...Object.keys(PLATFORMS).map((x) => [x, PLATFORMS[x].label])];

    if (!top) {
      return emptyState('Cần thêm dữ liệu', 'Hãy thêm vài nội dung bạn thích vào thư viện — Cinemeo sẽ dựa vào đó để gợi ý.', '<a class="btn btn--primary" href="#/discover" data-nav>Khám phá ngay</a>');
    }

    return `
    <section class="prefs">
      <div class="prefs__intro">
        <h2 class="display display--sm">Chọn theo cách bạn đang có</h2>
        <p>Cinemeo đối chiếu gu của bạn trong thư viện với thời gian rảnh và tâm trạng hiện tại.</p>
      </div>
      <div class="prefs__controls">
        <div class="chiprow">
          <span class="chiplabel">Tâm trạng</span>
          ${moodChips.map(([v, l]) => `<button class="chip${p.mood === v ? ' is-on' : ''}" data-pref="mood" data-value="${v}">${l}</button>`).join('')}
        </div>
        <div class="chiprow">
          <span class="chiplabel">Thời gian</span>
          ${times.map(([v, l]) => `<button class="chip${p.minutes === v ? ' is-on' : ''}" data-pref="minutes" data-value="${v}">${l}</button>`).join('')}
        </div>
        <div class="chiprow">
          <span class="chiplabel">Nền tảng</span>
          ${platChips.map(([v, l]) => `<button class="chip${p.platform === v ? ' is-on' : ''}" data-pref="platform" data-value="${v}">${l}</button>`).join('')}
        </div>
        <div class="chiprow">
          <span class="chiplabel">Gu thể loại</span>
          ${Object.keys(GENRES).map((g) => `<button class="chip${(p.genres || []).includes(g) ? ' is-on' : ''}" data-genre="${g}">${GENRES[g]}</button>`).join('')}
          ${(p.genres || []).length ? '<button class="chip chip--clear" data-action="clear-genres">Bỏ chọn</button>' : ''}
        </div>
      </div>
    </section>
    <p class="algo">Cách chấm điểm: thể loại trong thư viện 40% · gu thể loại bạn chọn 20% · tâm trạng 15% · thời lượng 15% · nền tảng 10%.</p>

    <section class="pick">
      <div class="pick__art">${Art(top.item, { seed: 9 })}</div>
      <div class="pick__body">
        <p class="eyebrow">Phù hợp nhất · ${top.match}%</p>
        <h2 class="display">${esc(top.item.title)}</h2>
        <p class="pick__blurb">${esc(top.item.blurb)}</p>
        <div class="pick__meta">
          <span>${esc(top.item.creator)}</span><i></i><span>${top.item.year}</span><i></i><span>${lengthOf(top.item)}</span><i></i><span>${esc(platformsText(top.item))}</span>
        </div>
        <div class="why">
          <span class="why__label">Vì sao</span>
          ${top.reasons.map((r) => `<span class="why__chip">${esc(r)}</span>`).join('')}
        </div>
        ${platformRow(top.item)}
        <div class="pick__actions">
          <button class="btn btn--primary" data-action="quick-add" data-id="${top.item.id}">${isSaved(top.item.id) ? 'Mở trong thư viện' : 'Thêm vào thư viện'}</button>
          <button class="btn btn--ghost" data-action="open" data-id="${top.item.id}">Xem chi tiết</button>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section__head">
        <div><h2 class="section__title">Sau đó, thử những cái này</h2><p class="section__sub">Điểm phù hợp tính từ gu, thời lượng và nền tảng bạn chọn</p></div>
      </div>
      <div class="matchgrid">
        ${rest.map(({ item, match, reasons }) => `
          <article class="matchcard" data-id="${item.id}">
            <div class="matchcard__art">${Art(item)}<span class="matchcard__score">${match}%</span></div>
            <div class="matchcard__body">
              <h3>${esc(item.title)}</h3>
              <p>${esc(TYPE_LABEL[item.type])} · ${lengthOf(item)} · ${esc(platformsText(item))}</p>
              <div class="matchcard__why">${reasons.slice(0, 2).map((r) => `<span>${esc(r)}</span>`).join('')}</div>
              <button class="linkbtn" data-action="open">Xem chi tiết →</button>
            </div>
          </article>`).join('')}
      </div>
    </section>`;
  }

  function viewInsights() {
    const items = libraryItems();
    if (!items.length) {
      return emptyState('Chưa có số liệu', 'Thêm nội dung vào thư viện để xem thống kê gu của bạn.', '<a class="btn btn--primary" href="#/discover" data-nav>Khám phá</a>');
    }
    const profile = tasteProfile();
    const totalHours = items.reduce((s, { entry: e }) => s + (e.hours || 0), 0);
    const finished = items.filter(({ entry: e }) => e.status === 'finished');
    const rated = items.filter(({ entry: e }) => e.rating > 0);
    const avg = rated.length ? (rated.reduce((s, { entry: e }) => s + e.rating, 0) / rated.length).toFixed(1) : '—';
    const avgLen = finished.length ? Math.round(finished.reduce((s, { item }) => s + item.minutes, 0) / finished.length / 60) : 0;

    const platCount = {};
    items.forEach(({ item }) => { const key = item.platforms[0]; platCount[key] = (platCount[key] || 0) + 1; });
    const platSegments = Object.entries(platCount).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => ({ label: PLATFORM_SHORT[k] || k, value: v }));

    const topTags = profile.top.slice(0, 6).map(([k, v]) => ({ label: TAGS[k] || k, value: Math.round(v * 10) / 10 }));

    const now = new Date(2026, 11, 14);
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ y: d.getFullYear(), m: d.getMonth() });
    }
    const monthHours = months.map(({ y, m }) => finished.reduce((s, { item, entry: e }) => {
      if (!e.finishedAt) return s;
      const d = new Date(e.finishedAt);
      return d.getFullYear() === y && d.getMonth() === m ? s + (item.type === 'game' ? (e.hours || item.minutes / 60) : e.hours || 0) : s;
    }, 0));
    const monthLabels = months.map(({ m }) => MONTHS[m]);

    const ratingDist = [5, 4, 3, 2, 1].map((r) => ({ label: `${r} sao`, value: rated.filter(({ entry: e }) => e.rating === r).length }));
    const maxRating = Math.max(1, ...ratingDist.map((r) => r.value));

    const favTags = profile.top.slice(0, 3).map(([t]) => (TAGS[t] || t).toLowerCase()).join(', ');
    const topPlatform = platSegments[0];
    const summary = `Bạn nghiêng về ${favTags || 'nhiều thể loại khác nhau'}. ` +
      `${topPlatform ? `Phần lớn thư viện nằm trên ${topPlatform.label}, ` : ''}` +
      `và bạn thường hoàn thành một tựa game trong khoảng ${avgLen || 20} giờ. ` +
      `Những gì bạn chấm 5 sao đều có điểm chung: cốt truyện chặt và nhịp chậm có chủ đích.`;

    return `
    <section class="kpis">
      <div class="kpi"><span class="kpi__label">Tổng thời gian</span><b class="kpi__value">${Math.round(totalHours)}<em>giờ</em></b><span class="kpi__sub">tích lũy</span></div>
      <div class="kpi"><span class="kpi__label">Đã hoàn thành</span><b class="kpi__value">${finished.length}</b><span class="kpi__sub">trong ${items.length} mục</span></div>
      <div class="kpi"><span class="kpi__label">Điểm trung bình</span><b class="kpi__value">${avg.replace('.', ',')}<em>/5</em></b><span class="kpi__sub">${rated.length} mục đã chấm</span></div>
      <div class="kpi"><span class="kpi__label">Độ dài trung bình</span><b class="kpi__value">${avgLen}<em>giờ</em></b><span class="kpi__sub">mỗi mục đã xong</span></div>
    </section>

    <section class="section">
      <div class="panel panel--wide">
        <div class="panel__head"><h3>Nhịp hoàn thành · 6 tháng gần nhất</h3><span class="panel__hint">giờ nội dung đã xong mỗi tháng</span></div>
        ${Charts.areaChart(monthHours, monthLabels)}
      </div>
    </section>

    <div class="split">
      <section class="panel">
        <div class="panel__head"><h3>Nền tảng bạn dùng</h3><span class="panel__hint">theo mục đầu tiên</span></div>
        ${Charts.donut(platSegments, String(items.length), 'mục')}
      </section>
      <section class="panel">
        <div class="panel__head"><h3>Thể loại nổi bật</h3><span class="panel__hint">trọng số theo điểm chấm</span></div>
        ${Charts.barList(topTags)}
      </section>
      <section class="panel">
        <div class="panel__head"><h3>Bạn chấm thế nào</h3><span class="panel__hint">phân bố số sao</span></div>
        ${Charts.barList(ratingDist, maxRating)}
      </section>
    </div>

    <section class="section">
      <div class="panel panel--taste">
        <p class="eyebrow">Gu của bạn</p>
        <p class="taste__text">${esc(summary)}</p>
        <p class="taste__note">Số liệu tính trực tiếp từ thư viện của bạn, không phải dữ liệu mẫu.</p>
      </div>
    </section>`;
  }

  /* ---------------- drawer ---------------- */

  let drawerId = null;

  function openDrawer(id) {
    const item = byId.get(id);
    if (!item) return;
    drawerId = id;
    const e = entry(id);
    const drawer = $('#drawer');
    const scrim = $('#scrim');
    drawer.innerHTML = `
      <div class="drawer__art">
        ${Art(item, { seed: 12 })}
        <button class="drawer__close" data-action="close-drawer" aria-label="Đóng">✕</button>
        <span class="drawer__type">${TYPE_LABEL[item.type]}</span>
        ${mediaOf(item).trailer ? `<button class="drawer__play" data-action="trailer" data-id="${item.id}">${playIcon()}Trailer</button>` : ''}
      </div>
      <div class="drawer__body">
        <div class="drawer__title">
          <h2>${esc(item.title)}</h2>
          <span class="drawer__score">${item.score}</span>
        </div>
        <p class="drawer__meta">${esc(item.creator)} · ${item.year} · ${lengthOf(item)}</p>
        ${platformRow(item)}
        <p class="drawer__blurb">${esc(item.blurb)}</p>
        <div class="tagrow">
          ${item.genres.map((g) => `<span class="tag tag--genre">${esc(GENRES[g] || g)}</span>`).join('')}
          ${item.tags.filter((t) => TAGS[t]).slice(0, 4).map((t) => `<span class="tag">${esc(TAGS[t])}</span>`).join('')}
        </div>

        ${galleryBlock(item)}

        <div class="drawer__rule"></div>

        ${e ? `
          <div class="field">
            <span class="field__label">Trạng thái</span>
            <div class="segmented">
              ${Object.keys(STATUSES).map((s) => `<button class="seg${e.status === s ? ' is-on' : ''}" data-action="status" data-status="${s}">${STATUSES[s].label}</button>`).join('')}
            </div>
          </div>
          <div class="field">
            <span class="field__label">Bạn chấm</span>
            ${starRow(e.rating, true)}
          </div>
          <div class="field">
            <div class="field__row"><span class="field__label">${item.type === 'game' ? 'Tiến độ' : 'Đã xem'}</span><span class="field__value" id="progress-label">${e.progress || 0}%</span></div>
            <input class="range" type="range" min="0" max="100" step="1" value="${e.progress || 0}" data-progress aria-label="Tiến độ" />
          </div>
          <div class="field">
            <div class="field__row"><span class="field__label">${item.type === 'game' ? 'Giờ đã chơi' : 'Giờ đã xem'}</span></div>
            <input class="textinput" type="number" min="0" step="0.5" value="${e.hours || 0}" data-hours aria-label="Số giờ" />
          </div>
          <div class="field">
            <span class="field__label">Ghi chú riêng</span>
            <textarea class="textarea" rows="3" data-note placeholder="Cảm nhận, tiến trình, lý do bỏ dở…">${esc(e.note || '')}</textarea>
          </div>
          <button class="btn btn--danger btn--full" data-action="remove">Xóa khỏi thư viện</button>
          <p class="drawer__saved" id="saved-note">Đã lưu vào thư viện · ${e.addedAt || ''}</p>
        ` : `
          <div class="field">
            <span class="field__label">Thêm vào thư viện với trạng thái</span>
            <div class="segmented segmented--wrap">
              ${Object.keys(STATUSES).map((s) => `<button class="seg" data-action="add-status" data-status="${s}">${STATUSES[s].label}</button>`).join('')}
            </div>
          </div>
          <p class="drawer__hint">Bạn có thể đổi trạng thái, chấm điểm và ghi chú bất cứ lúc nào.</p>
        `}
      </div>`;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    requestAnimationFrame(() => scrim.classList.add('is-on'));
  }

  function closeDrawer() {
    drawerId = null;
    const drawer = $('#drawer');
    const scrim = $('#scrim');
    if (drawer.contains(document.activeElement)) document.activeElement.blur();
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-on');
    setTimeout(() => { if (!drawerId) scrim.hidden = true; }, 260);
  }

  function refreshDrawer() { if (drawerId) openDrawer(drawerId); }

  /* ---------------- toast ---------------- */

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-on'));
    setTimeout(() => {
      el.classList.remove('is-on');
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  /* ---------------- lightbox ---------------- */

  let lightboxState = null;
  let lbPlayState = 'playing';
  let lbMuted = false;
  let lbVolume = 75;
  let lbVolumeApplied = 0;
  let lbVolBusy = false;

  const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
  const ICON_VOL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.5L13 5v14L7.5 15H4z"/><path class="lbstroke" d="M16 8.6a4.8 4.8 0 0 1 0 6.8M18.6 6a8.4 8.4 0 0 1 0 12"/></svg>';
  const ICON_MUTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.5L13 5v14L7.5 15H4z"/><path class="lbstroke" d="M17 9.5l5 5M22 9.5l-5 5"/></svg>';

  function ytPost(func, args) {
    const frame = document.querySelector('#lightbox-media iframe');
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*');
  }

  function lbControlsHTML() {
    const vol = lbMuted ? 0 : lbVolume;
    return `<button class="lb-ctl" data-action="lb-toggle" aria-label="${lbPlayState === 'playing' ? 'Tạm dừng' : 'Phát'}">${lbPlayState === 'playing' ? ICON_PAUSE : ICON_PLAY}</button>
      <button class="lb-ctl${lbMuted ? ' is-muted' : ''}" data-action="lb-mute" aria-label="${lbMuted ? 'Bật tiếng' : 'Tắt tiếng'}">${lbMuted ? ICON_MUTE : ICON_VOL}</button>
      <input class="lb-vol" id="lb-vol" type="range" min="0" max="100" step="1" value="${vol}" autocomplete="off" aria-label="Âm lượng trailer" />`;
  }

  function updateLbToggle() {
    const btn = document.querySelector('[data-action="lb-toggle"]');
    if (!btn) return;
    btn.innerHTML = lbPlayState === 'playing' ? ICON_PAUSE : ICON_PLAY;
    btn.setAttribute('aria-label', lbPlayState === 'playing' ? 'Tạm dừng' : 'Phát');
  }

  function updateLbMute() {
    const btn = document.querySelector('[data-action="lb-mute"]');
    const vol = $('#lb-vol');
    if (btn) {
      btn.innerHTML = lbMuted ? ICON_MUTE : ICON_VOL;
      btn.classList.toggle('is-muted', lbMuted);
      btn.setAttribute('aria-label', lbMuted ? 'Bật tiếng' : 'Tắt tiếng');
    }
    if (vol) vol.value = String(lbMuted ? 0 : lbVolume);
  }

  function syncLbVolume() {
    const v = lbMuted ? 0 : lbVolume;
    ytPost('setVolume', [v]);
  }

  function renderLightbox() {
    if (!lightboxState) return;
    const item = byId.get(lightboxState.id);
    if (!item) return;
    const m = mediaOf(item);
    const box = $('#lightbox-media');
    const caption = $('#lightbox-caption');
    const nav = $('#lightbox-nav');
    const controls = $('#lightbox-controls');

    if (lightboxState.type === 'video') {
      box.className = 'lightbox__media is-video';
      box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${m.trailer}?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&hl=vi&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"
        title="Trailer ${esc(item.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      caption.innerHTML = `<b>${esc(item.title)}</b> · Trailer chính thức`;
      nav.innerHTML = `<a class="lb-link" href="https://www.youtube.com/watch?v=${m.trailer}" target="_blank" rel="noopener">Mở trên YouTube ↗</a>`;
      controls.innerHTML = lbControlsHTML();
      const volEl = $('#lb-vol');
      if (volEl) volEl.value = String(lbMuted ? 0 : lbVolume);
      lbVolumeApplied = 0;
      const frame = box.querySelector('iframe');
      if (frame) {
        frame.addEventListener('load', () => {
          // Handshake + retries: YouTube drops commands sent before the player is ready.
          [0, 350, 900, 1800].forEach((delay) => setTimeout(() => {
            if (!lightboxState || lightboxState.type !== 'video') return;
            try {
              frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'vault-lightbox' }), '*');
            } catch (e) { /* ignore */ }
            syncLbVolume();
          }, delay));
        });
      }
    } else {
      const list = m.gallery || [];
      const i = lightboxState.index;
      box.className = 'lightbox__media is-photo';
      box.innerHTML = `<img src="${esc(list[i])}" alt="Ảnh ${i + 1} của ${esc(item.title)}" />`;
      caption.innerHTML = `<b>${esc(item.title)}</b> · Ảnh ${i + 1}/${list.length}`;
      nav.innerHTML = `<button class="lb-nav" data-action="lightbox-prev" ${i === 0 ? 'disabled' : ''} aria-label="Ảnh trước">←</button>
        <button class="lb-nav" data-action="lightbox-next" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Ảnh sau">→</button>`;
      controls.innerHTML = '';
    }
  }

  function openLightbox(type, id, index) {
    const item = byId.get(id);
    if (!item) return;
    const m = mediaOf(item);
    if (type === 'video' && !m.trailer) return;
    if (type === 'photo' && !(m.gallery || []).length) return;
    if (type === 'video') lbPlayState = 'playing';
    lightboxState = { type, id, index: index || 0 };
    const lb = $('#lightbox');
    lb.hidden = false;
    renderLightbox();
    document.body.classList.add('is-locked');
    requestAnimationFrame(() => lb.classList.add('is-on'));
  }

  function closeLightbox() {
    const lb = $('#lightbox');
    lb.classList.remove('is-on');
    lb.hidden = true;
    $('#lightbox-media').innerHTML = '';
    $('#lightbox-controls').innerHTML = '';
    document.body.classList.remove('is-locked');
    lightboxState = null;
  }

  /* ---------------- routing & render ---------------- */

  function currentRoute() {
    const h = location.hash.replace(/^#\/?/, '').split('/')[0];
    return VIEW_META[h] ? h : 'discover';
  }

  function renderRail() {
    const nav = currentRoute();
    $$('.navitem').forEach((a) => a.classList.toggle('is-active', a.dataset.route === nav));
    $('#nav-library-count').textContent = String(Object.keys(state.library).length);
    const playing = libraryItems().filter(({ entry: e }) => e.status === 'playing').slice(0, 2);
    $('#rail-now').innerHTML = playing.length ? playing.map(({ item }) => `
      <button class="mini" data-action="open" data-id="${item.id}">
        <span class="mini__art">${Art(item)}</span>
        <span class="mini__txt"><b>${esc(item.title)}</b><em>${esc(PLAYING_META(item))}</em></span>
      </button>`).join('') : '<p class="mini__empty">Chưa có gì đang chơi.</p>';
  }

  function PLAYING_META(item) {
    const e = state.library[item.id];
    if (!e) return '';
    return e.progress ? `${e.progress}% · ${fmtHours(e.hours)} giờ` : 'Đang chơi';
  }

  function render() {
    const route = currentRoute();
    const meta = VIEW_META[route];
    $('#view-eyebrow').textContent = meta.eyebrow;
    $('#view-title').textContent = meta.title;
    document.body.dataset.view = route;
    const view = $('#view');
    view.classList.remove('is-in');

    let html = '';
    if (route === 'discover') html = viewDiscover();
    else if (route === 'library') html = viewLibrary();
    else if (route === 'foryou') html = viewForYou();
    else html = viewInsights();
    view.innerHTML = html;

    renderRail();
    requestAnimationFrame(() => view.classList.add('is-in'));
    view.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' in document.body.style ? 'instant' : 'auto' });
  }

  /* ---------------- palette ---------------- */

  let paletteIndex = 0;
  let paletteRows = [];

  function paletteItems(q) {
    const navs = [
      { kind: 'nav', label: 'Đi tới Khám phá', route: 'discover' },
      { kind: 'nav', label: 'Đi tới Thư viện', route: 'library' },
      { kind: 'nav', label: 'Đi tới Dành cho bạn', route: 'foryou' },
      { kind: 'nav', label: 'Đi tới Thống kê', route: 'insights' }
    ].filter((n) => !q || n.label.toLowerCase().includes(q.toLowerCase()));
    const items = CATALOG.filter((i) => !q || (i.title + ' ' + i.creator).toLowerCase().includes(q.toLowerCase()))
      .slice(0, 7)
      .map((i) => ({ kind: 'item', id: i.id, label: i.title, sub: `${TYPE_LABEL[i.type]} · ${i.year} · ${platformsText(i)}` }));
    return navs.concat(items).slice(0, 10);
  }

  function renderPalette() {
    const input = $('#palette-input');
    const q = input.value.trim();
    paletteRows = paletteItems(q);
    paletteIndex = Math.min(paletteIndex, Math.max(0, paletteRows.length - 1));
    $('#palette-list').innerHTML = paletteRows.length ? paletteRows.map((r, i) => `
      <button class="pal__row${i === paletteIndex ? ' is-on' : ''}" data-pal-index="${i}">
        <span class="pal__kind">${r.kind === 'nav' ? '↗' : '◆'}</span>
        <span class="pal__label">${esc(r.label)}${r.sub ? `<em>${esc(r.sub)}</em>` : ''}</span>
        ${r.kind === 'item' ? `<span class="pal__go">↵</span>` : ''}
      </button>`).join('') : '<p class="pal__empty">Không có kết quả.</p>';
  }

  function openPalette() {
    $('#palette').hidden = false;
    const input = $('#palette-input');
    input.value = '';
    paletteIndex = 0;
    renderPalette();
    setTimeout(() => input.focus(), 20);
  }
  function closePalette() { $('#palette').hidden = true; }

  function choosePaletteRow(i) {
    const row = paletteRows[i];
    if (!row) return;
    closePalette();
    if (row.kind === 'nav') location.hash = '#/' + row.route;
    else openDrawer(row.id);
  }

  /* ---------------- account ---------------- */

  function getAccount() {
    try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || null; }
    catch (_) { return null; }
  }

  function getAccounts() {
    try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || []; }
    catch (_) { return []; }
  }

  async function hashPassword(password) {
    if (window.crypto && window.crypto.subtle) {
      const bytes = new TextEncoder().encode(password);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return btoa(unescape(encodeURIComponent(password)));
  }

  function accountInitials(name) {
    const words = name.trim().split(/\s+/).filter(Boolean);
    return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('');
  }

  function renderAccount() {
    const account = getAccount();
    $('#account-name').textContent = account ? account.name : 'Đăng nhập';
    $('#account-avatar').textContent = account ? accountInitials(account.name) : '→';
    $('#account-status').textContent = account ? account.email : 'Tài khoản Cinemeo';
  }

  let accountMode = 'login';

  function setAccountMode(mode) {
    accountMode = mode;
    $$('.account-tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.accountMode === mode));
    $('#register-name-field').hidden = mode !== 'register';
    $('#register-name').required = mode === 'register';
    $('#account-submit').textContent = mode === 'register' ? 'Tạo tài khoản' : 'Đăng nhập';
    $('#account-title').textContent = mode === 'register' ? 'Đăng ký tài khoản' : 'Đăng nhập tài khoản';
    $('#account-error').hidden = true;
  }

  function openAccount() {
    const modal = $('#account-modal');
    const account = getAccount();
    $('.account-modal__sub').textContent = account
      ? 'Phiên đăng nhập demo đang hoạt động trên thiết bị này.'
      : 'Lưu và đồng bộ thú vui xem, chơi của bạn.';
    $('#login-form').hidden = Boolean(account);
    $('#account-tabs').hidden = Boolean(account);
    $('#account-logout').hidden = !account;
    if (account) $('#account-title').textContent = 'Tài khoản của bạn';
    else setAccountMode(accountMode);
    modal.hidden = false;
  }

  function closeAccount() { $('#account-modal').hidden = true; }

  /* ---------------- actions ---------------- */

  function addItem(id, status) {
    const item = byId.get(id);
    if (!item) return;
    if (state.library[id]) { refreshDrawer(); render(); return; }
    const today = '2026-12-14';
    state.library[id] = {
      status, progress: status === 'finished' ? 100 : 0, rating: 0, hours: 0,
      addedAt: today, finishedAt: status === 'finished' ? today : null, note: ''
    };
    save();
    toast(`Đã thêm “${item.title}” vào ${STATUSES[status].label.toLowerCase()}`, 'ok');
    render();
    refreshDrawer();
  }

  function setStatus(id, status) {
    const e = state.library[id];
    if (!e) return;
    e.status = status;
    if (status === 'finished') { e.progress = 100; if (!e.finishedAt) e.finishedAt = '2026-12-14'; }
    if (status !== 'finished') e.finishedAt = null;
    save(); render(); refreshDrawer();
  }

  function removeItem(id) {
    const item = byId.get(id);
    delete state.library[id];
    save(); render(); closeDrawer();
    if (item) toast(`Đã bỏ “${item.title}” khỏi thư viện`);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify({ library: state.library, prefs: state.prefs }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cinemeo-thu-vien.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Đã xuất tệp JSON', 'ok');
  }

  function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (!data || typeof data.library !== 'object') throw new Error('bad');
          const clean = {};
          Object.keys(data.library).forEach((k) => { if (byId.get(k)) clean[k] = data.library[k]; });
          state.library = clean;
          if (data.prefs) state.prefs = Object.assign(state.prefs, data.prefs);
          save(); render();
          toast(`Đã nhập ${Object.keys(clean).length} mục`, 'ok');
        } catch (err) { toast('Tệp không hợp lệ', 'err'); }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  function resetData() {
    if (!window.confirm('Khôi phục thư viện mẫu? Dữ liệu hiện tại sẽ bị thay thế.')) return;
    state.library = seedLibrary();
    state.filters = defaultFilters();
    state.libFilters = defaultLibFilters();
    save(); render();
    toast('Đã khôi phục dữ liệu mẫu', 'ok');
  }

  /* ---------------- events ---------------- */

  document.addEventListener('click', (ev) => {
    const nav = ev.target.closest('[data-nav]');
    if (nav && nav.getAttribute('href') && nav.getAttribute('href').startsWith('#')) { closeDrawer(); }

    const palRow = ev.target.closest('[data-pal-index]');
    if (palRow) { choosePaletteRow(Number(palRow.dataset.palIndex)); return; }

    const filter = ev.target.closest('[data-filter]');
    if (filter) {
      state.filters[filter.dataset.filter] = filter.dataset.value;
      save(); render(); return;
    }

    const genreChip = ev.target.closest('[data-genre]');
    if (genreChip) {
      const g = genreChip.dataset.genre;
      const list = state.prefs.genres || [];
      state.prefs.genres = list.includes(g) ? list.filter((x) => x !== g) : list.concat(g).slice(0, 3);
      save(); render(); return;
    }

    const tab = ev.target.closest('[data-tab]');
    if (tab) { state.libraryTab = tab.dataset.tab; render(); return; }

    const pref = ev.target.closest('[data-pref]');
    if (pref) {
      const key = pref.dataset.pref;
      state.prefs[key] = key === 'minutes' ? Number(pref.dataset.value) : pref.dataset.value;
      save(); render(); return;
    }

    const rate = ev.target.closest('[data-rate]');
    if (rate && drawerId) {
      state.library[drawerId].rating = Number(rate.dataset.rate);
      save(); refreshDrawer(); render(); return;
    }

    const accountTab = ev.target.closest('[data-account-mode]');
    if (accountTab) { setAccountMode(accountTab.dataset.accountMode); return; }

    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id || drawerId;

    switch (action) {
      case 'open': if (id && byId.get(id)) openDrawer(id); break;
      case 'trailer': if (id) openLightbox('video', id); break;
      case 'photo': if (id) openLightbox('photo', id, Number(el.dataset.index) || 0); break;
      case 'lightbox-close': closeLightbox(); break;
      case 'lightbox-prev': if (lightboxState) { lightboxState.index = Math.max(0, lightboxState.index - 1); renderLightbox(); } break;
      case 'lightbox-next': if (lightboxState) { lightboxState.index += 1; renderLightbox(); } break;
      case 'lb-toggle': {
        lbPlayState = lbPlayState === 'playing' ? 'paused' : 'playing';
        ytPost(lbPlayState === 'playing' ? 'playVideo' : 'pauseVideo');
        updateLbToggle();
        break;
      }
      case 'lb-mute':
        lbMuted = !lbMuted;
        if (!lbMuted && !(lbVolume > 0)) lbVolume = 75;
        syncLbVolume();
        updateLbMute();
        break;
      case 'close-drawer': closeDrawer(); break;
      case 'quick-add': if (id) addItem(id, isSaved(id) ? state.library[id].status : 'wishlist'); break;
      case 'add-status': if (drawerId) addItem(drawerId, el.dataset.status); break;
      case 'status': if (drawerId) setStatus(drawerId, el.dataset.status); break;
      case 'remove': if (drawerId) removeItem(drawerId); break;
      case 'reset-filters': state.filters = defaultFilters(); $('#search').value = ''; save(); render(); break;
      case 'reset-lib-filters': state.libFilters = defaultLibFilters(); save(); render(); break;
      case 'clear-genres': state.prefs.genres = []; save(); render(); break;
      case 'export': exportData(); break;
      case 'import': importData(); break;
      case 'reset': resetData(); break;
      case 'palette': openPalette(); break;
      case 'account': openAccount(); break;
      case 'account-close': closeAccount(); break;
    }
  });

  document.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-sort]')) {
      state.filters.sort = ev.target.value; save(); render();
    }
    if (ev.target.matches('[data-lib-filter]')) {
      state.libFilters[ev.target.dataset.libFilter] = ev.target.value;
      save(); render();
    }
    if (ev.target.matches('[data-progress]') && drawerId) {
      state.library[drawerId].progress = Number(ev.target.value);
      save();
    }
    if (ev.target.matches('[data-hours]') && drawerId) {
      state.library[drawerId].hours = Math.max(0, Number(ev.target.value) || 0);
      save(); render();
    }
  });

  $('#login-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = $('#login-email').value.trim().toLowerCase();
    const password = $('#login-password').value;
    const error = $('#account-error');

    if (password.length < 6) {
      error.textContent = 'Mật khẩu phải có ít nhất 6 ký tự.';
      error.hidden = false;
      return;
    }

    const passwordHash = await hashPassword(password);
    const accounts = getAccounts();
    const existing = accounts.find((account) => account.email === email);

    if (accountMode === 'register') {
      const name = $('#register-name').value.trim();
      if (!name) {
        error.textContent = 'Vui lòng nhập họ và tên.';
        error.hidden = false;
        return;
      }
      if (existing) {
        error.textContent = 'Email này đã được đăng ký. Vui lòng đăng nhập.';
        error.hidden = false;
        return;
      }
      const account = { name, email, passwordHash };
      accounts.push(account);
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ name, email }));
    } else {
      if (!existing) {
        error.textContent = 'Tài khoản không tồn tại.';
        error.hidden = false;
        return;
      }
      if (existing.passwordHash !== passwordHash) {
        error.textContent = 'Mật khẩu không đúng.';
        error.hidden = false;
        return;
      }
      localStorage.setItem(ACCOUNT_KEY, JSON.stringify({ name: existing.name, email: existing.email }));
    }

    $('#login-password').value = '';
    $('#register-name').value = '';
    renderAccount();
    closeAccount();
    toast('Đã đăng nhập tài khoản', 'ok');
  });

  $('#account-logout').addEventListener('click', () => {
    localStorage.removeItem(ACCOUNT_KEY);
    renderAccount();
    closeAccount();
    toast('Đã đăng xuất');
  });

  $('#account-modal').addEventListener('click', (ev) => {
    if (ev.target.id === 'account-modal') closeAccount();
  });

  document.addEventListener('pointerdown', (ev) => {
    if (ev.target.id === 'lb-vol') lbVolBusy = true;
  });
  document.addEventListener('pointerup', () => {
    if (lbVolBusy) setTimeout(() => { lbVolBusy = false; }, 300);
  });

  document.addEventListener('input', (ev) => {
    if (ev.target.id === 'search') {
      state.filters.q = ev.target.value;
      save();
      const view = $('#view');
      if (currentRoute() === 'discover' || currentRoute() === 'library') {
        const route = currentRoute();
        view.innerHTML = route === 'discover' ? viewDiscover() : viewLibrary();
      }
    }
    if (ev.target.matches('[data-progress]') && drawerId) {
      const val = Number(ev.target.value);
      const label = $('#progress-label');
      if (label) label.textContent = val + '%';
      const bar = ev.target.style;
      bar.setProperty('--p', val + '%');
    }
    if (ev.target.id === 'lb-vol' && ev.isTrusted) {
      const v = Number(ev.target.value);
      if (v > 0) lbVolume = v;
      lbMuted = v === 0;
      syncLbVolume();
    }
    if (ev.target.id === 'palette-input') { paletteIndex = 0; renderPalette(); }
  });

  const saveNote = debounce(() => { save(); toast('Đã lưu ghi chú', 'ok'); }, 700);
  document.addEventListener('input', (ev) => {
    if (ev.target.matches('[data-note]') && drawerId) {
      state.library[drawerId].note = ev.target.value;
      saveNote();
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (!$('#account-modal').hidden) {
      if (ev.key === 'Escape') closeAccount();
      return;
    }
    if (lightboxState) {
      if (ev.key === 'Escape') { closeLightbox(); }
      else if (ev.key === 'ArrowLeft' && lightboxState.type === 'photo') { ev.preventDefault(); lightboxState.index = Math.max(0, lightboxState.index - 1); renderLightbox(); }
      else if (ev.key === 'ArrowRight' && lightboxState.type === 'photo') { ev.preventDefault(); lightboxState.index += 1; renderLightbox(); }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      if ($('#palette').hidden) openPalette(); else closePalette();
      return;
    }
    if (!$('#palette').hidden) {
      if (ev.key === 'Escape') { closePalette(); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); paletteIndex = Math.min(paletteIndex + 1, paletteRows.length - 1); renderPalette(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); paletteIndex = Math.max(paletteIndex - 1, 0); renderPalette(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); choosePaletteRow(paletteIndex); }
      return;
    }
    if (ev.key === 'Escape' && drawerId) closeDrawer();
  });

  $('#scrim').addEventListener('click', closeDrawer);
  $('#lightbox').addEventListener('click', (ev) => { if (ev.target.id === 'lightbox') closeLightbox(); });

  // Keep our play/pause button in sync when the video is paused from inside the player.
  window.addEventListener('message', (ev) => {
    if (ev.origin !== 'https://www.youtube-nocookie.com') return;
    if (!lightboxState || lightboxState.type !== 'video') return;
    let data = ev.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { return; }
    }
    if (!data) return;
    // Apply our volume once the player answers; commands sent before that are dropped.
    if (lbVolumeApplied < 8 && data.event) {
      lbVolumeApplied += 1;
      if (!lbVolBusy) syncLbVolume();
    }
    // Keep the slider and the icon equal to the real player volume.
    const reported = data.info && typeof data.info === 'object' ? data.info.volume : undefined;
    if (typeof reported === 'number' && !lbVolBusy) {
      if (reported > 0) { lbVolume = reported; lbMuted = false; }
      else { lbMuted = true; }
      const el = $('#lb-vol');
      if (el && document.activeElement !== el) el.value = String(reported);
      updateLbMute();
    }
    if (data.event !== 'onStateChange') return;
    const info = data.info && typeof data.info === 'object' ? data.info.playerState : data.info;
    const s = Number(info !== undefined ? info : data.data);
    if (s === 1) lbPlayState = 'playing';
    else if (s === 2 || s === 0) lbPlayState = 'paused';
    else return;
    updateLbToggle();
  });

  window.addEventListener('hashchange', () => { closeDrawer(); render(); });

  /* ---------------- init ---------------- */

  if (!location.hash) location.hash = '#/discover';
  render();
  renderAccount();

  // Mark the very first visit so the search hint makes sense.
  if (!state.seen) { state.seen = true; save(); }
})();
