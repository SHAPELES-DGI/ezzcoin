/* © 2026 Ezzcoins. All rights reserved. The home page layout: the market strip, the card wall, the short lists
   and the Players card grid. Reads the same files as the Trading tab; nothing here sets a price. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => Math.round(+n).toLocaleString('en-US');
  const cap = s => String(s || '').replace(/^./, c => c.toUpperCase());
  const times = t => String(t || '').replace(/\{\{t:([^}]+)\}\}/g, (_, iso) => {
    const d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString('en-GB', {weekday:'short', hour:'2-digit', minute:'2-digit'});
  });
  const TONES = ['buy', 'sell', 'hold', 'watch'];
  const coin = '<i class="coin" aria-hidden="true"></i>';
  const narrow = matchMedia('(max-width:760px)');
  const watch = (id, fn, opts = {childList: true}) => { const el = $(id); if (el) new MutationObserver(fn).observe(el, opts); };

  /* ---------- header: tabs open at the top; SBCs is a place on Home ---------- */
  const toTop = () => { if (scrollY > 0) scrollTo(0, 0); };
  document.querySelectorAll('.mainnav .tab').forEach(t => t.addEventListener('click', toTop));
  document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); $('tab-now').click(); toTop(); });
  const showSbcs = smooth => { $('tab-now').click(); $('sbcs').scrollIntoView({behavior: smooth ? 'smooth' : 'auto', block: 'start'}); };
  document.querySelector('[data-sbcs]').addEventListener('click', e => { e.preventDefault(); showSbcs(true); });
  if (location.hash === '#sbcs') showSbcs(false);

  /* ---------- market strip ---------- */
  function strip(snap, pulse) {
    const p = pulse?.momentum != null ? pulse : snap?.index, mom = Number(p?.momentum);
    $('hqHead').textContent = p?.momentumLabel || snap?.verdict?.label || 'Market read';
    $('hqText').textContent = times(snap?.verdict?.headline || '') || 'No market headline in this update.';
    const head = $('hqHead').textContent;
    $('hqHead').className = /fall|drop|dip/i.test(head) ? 'down' : /ris|climb/i.test(head) ? 'up' : '';
    if (p?.momentum != null && Number.isFinite(mom)) $('hqMom').textContent = `Momentum ${Math.round(mom)}/100`;
  }

  /* ---------- the three short lists ---------- */
  function calls(snap, ledger) {
    const moves = (snap?.moves || []).slice(0, 4);
    $('hqCalls').innerHTML = moves.length ? moves.map(m => {
      const tone = TONES.includes(m.tone) ? m.tone : 'watch';
      return `<li><a class="row" href="#trading"><span class="tag ${tone}">${esc(m.tone || 'watch')}</span><span><span class="row-t">${esc(times(m.title))}</span><span class="row-s">${esc(cap(m.confidence || 'low'))} confidence${m.when ? ' · ' + esc(times(m.when)) : ''}</span></span><span></span></a></li>`;
    }).join('') : '<li class="empty">No trade calls right now. New ones arrive with the next market read.</li>';
    const r = ledger?.record, n = r ? (+r.hit || 0) + (+r.miss || 0) : 0;
    $('hqRecord').textContent = n ? `${num(r.hit)} of ${num(n)} graded calls hit` : '';
  }
  function floors(snap) {
    const rows = (snap?.fodder || []).filter(f => +f.price > 0 && +f.score > 0 && +f.ovr >= 83 && +f.ovr <= 90)
      .map(f => ({...f, cpp: f.price / f.score}));
    if (!rows.length) { $('hqCells').innerHTML = '<li class="empty">No floor prices in this update.</li>'; return; }
    const best = rows.reduce((a, b) => b.cpp < a.cpp ? b : a);
    const pick = rows.slice(0, 5);
    if (!pick.includes(best)) pick[pick.length - 1] = best;
    $('hqCells').innerHTML = pick.map(f => `<li><a class="row" href="#trading"><span class="ovr-badge">${esc(f.ovr)}</span><span><span class="row-t">${esc(f.ovr)}-rated fodder${f === best ? '<span class="best-mark">Best value</span>' : ''}</span><span class="row-s">${f.cpp.toFixed(2)} coins per Item Score point</span></span><span class="row-r">${coin}${num(f.price)}</span></a></li>`).join('');
  }

  /* ---------- the card wall: one list at a time ---------- */
  const seg = [...document.querySelectorAll('[data-wall]')];
  const NOTES = {trHome: 'Most viewed right now, console prices.', ncHome: 'Latest additions to the database, console prices.', popHome: 'The cards people watch most, console prices.'};
  let current = 'trHome', chosen = false;
  const perRow = () => innerWidth <= 760 ? 3 : innerWidth <= 1180 ? 6 : 8;
  const rowsShown = () => innerWidth <= 760 ? 3 : 2;
  const cardsIn = id => $(id).querySelectorAll('.fcard').length;
  function wall() {
    const ready = seg.map(b => b.dataset.wall).filter(id => cardsIn(id) > 0);
    if (!chosen && ready.length) current = ready.includes('trHome') ? 'trHome' : ready[0];
    for (const b of seg) {
      const id = b.dataset.wall, on = id === current;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      b.disabled = !ready.includes(id) && ready.length > 0;
      // The page's own script shows a list once it has cards; only the chosen one stays on screen.
      const el = $(id), hide = !on || !cardsIn(id);
      if (el.hidden !== hide) el.hidden = hide;
    }
    const n = cardsIn(current), fit = perRow() * rowsShown();
    $('wallEmpty').hidden = ready.length > 0;
    $('wallSub').textContent = n ? NOTES[current] : '';
    const more = $('wallMore');
    more.hidden = n <= fit;
    more.textContent = $('wall').classList.contains('open') ? 'Show fewer' : `Show all ${n}`;
    more.setAttribute('aria-expanded', String($('wall').classList.contains('open')));
    const all = $('wallAll');
    if (current === 'ncHome') { all.dataset.cards = 'new'; all.textContent = 'View all new cards'; }
    else { delete all.dataset.cards; all.textContent = 'View all players'; }
  }
  for (const b of seg) b.addEventListener('click', () => { current = b.dataset.wall; chosen = true; $('wall').classList.remove('open'); wall(); });
  document.querySelector('.seg').addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const on = seg.filter(b => !b.disabled), i = on.indexOf(e.target);
    if (i < 0) return;
    e.preventDefault();
    const next = on[(i + (e.key === 'ArrowRight' ? 1 : -1) + on.length) % on.length];
    next.click(); next.focus();
  });
  $('wallMore').addEventListener('click', () => { $('wall').classList.toggle('open'); wall(); });
  let trend = null;
  function trendMarks() {
    if (!trend) return;
    for (const card of document.querySelectorAll('#trRow .fcard')) {
      const px = card.querySelector('.fc-px');
      if (!px || px.querySelector('.fc-chg')) continue;
      const name = (card.getAttribute('aria-label') || '').replace(/ player page$/, '');
      const hit = trend.find(t => +t.eaId === +card.dataset.id) || trend.find(t => name && (t.name === name || t.name.endsWith(' ' + name) || name.endsWith(' ' + t.name)));
      if (hit && +hit.chg > 0) px.insertAdjacentHTML('beforeend', `<span class="fc-chg">+${Math.round(+hit.chg)}%</span>`);
    }
  }
  for (const id of ['trRow', 'ncRow', 'popRow']) watch(id, () => { trendMarks(); wall(); });
  for (const id of ['trHome', 'ncHome', 'popHome']) watch(id, wall, {attributes: true, attributeFilter: ['hidden']});
  addEventListener('resize', wall);

  /* ---------- SBC tiles ---------- */
  function sbcMore() {
    const row = $('sbcRow'), n = row.querySelectorAll('.sbc-tile').length, btn = $('hqAll');
    btn.hidden = n <= (narrow.matches ? 6 : 12);
    btn.textContent = row.classList.contains('all') ? 'Show fewer' : `Show all ${n}`;
    btn.setAttribute('aria-expanded', String(row.classList.contains('all')));
  }
  watch('sbcRow', sbcMore);
  narrow.addEventListener('change', sbcMore);
  $('hqAll').addEventListener('click', () => { $('sbcRow').classList.toggle('all'); sbcMore(); });

  const ownSource = () => document.querySelectorAll('#news .src').forEach(s => s.classList.toggle('own', s.textContent.trim() === 'Ezzcoins'));
  watch('news', ownSource);

  /* ---------- page titles stay above the blocks the page adds to Trading and Tools ---------- */
  for (const [panel, title] of [['trading', 'trHead'], ['tools', 'toolHead']]) {
    const keep = () => { const p = $(panel), h = $(title); if (p.firstElementChild !== h) p.prepend(h); };
    watch(panel, keep); keep();
  }
  // The market read belongs on the Trading desk; drop its holding card once the desk has taken it.
  watch('trading', () => { const c = $('boardHome'); if (c && !c.querySelector('.board')) c.remove(); }, {childList: true, subtree: true});

  /* ---------- Players: card grid or list ---------- */
  const list = $('plList');
  let view = 'grid', ids = null, art = null;
  try { view = localStorage.getItem('ezzPlayerView') === 'list' ? 'list' : 'grid'; } catch {}
  function setView(v) {
    view = v;
    list.classList.toggle('grid', v === 'grid');
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
    try { localStorage.setItem('ezzPlayerView', v); } catch {}
    decorate();
  }
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  let photos = null, names = null, photosAsked = false, artAsked = false;
  const SIL = '<svg class="pl-sil" viewBox="0 0 96 106" aria-hidden="true"><path d="M48 6c12 0 20 9 20 22 0 8-3 15-8 19v6c3 4 12 6 20 10 9 5 13 14 14 43H2c1-29 5-38 14-43 8-4 17-6 20-10v-6c-5-4-8-11-8-19C28 15 36 6 48 6z"/></svg>';
  const artKey = row => { const id = +row.querySelector('.pl-px')?.dataset.id; return Number.isFinite(id) ? id : null; };
  function tile(row, forcePhoto = false) {
    const id = artKey(row), special = id >= 1e9, key = special ? id - 1e9 : id, item = ids?.[key] || key;
    const name = row.querySelector('.pl-name b')?.textContent || '';
    const asset = !forcePhoto && art && id != null ? art.get(item, key, special) : null;
    if (asset) return {html: art.html(asset, 'pl-render', name), render: true};
    // A special card without its own artwork still shows the player. The card list says which photo is theirs;
    // photos are filed under the base player id.
    const person = special ? names?.[id]?.ph : id;
    const photo = photos && photos[person] ? `<img class="pl-photo" src="photos/${person}.jpg" alt="" loading="lazy" decoding="async">` : '';
    return {html: photo || SIL, render: false};
  }
  function decorate() {
    if (view !== 'grid') return;
    for (const row of list.querySelectorAll('.pl-row')) {
      const ovr = row.querySelector('.pl-ovr');
      let box = row.querySelector('.pl-art');
      if (box && ['render','missing-photo'].includes(box.dataset.done)) continue;
      const t = tile(row, ['failed','missing-photo'].includes(box?.dataset.done));
      if (!box) {
        const link = row.querySelector('a.pl-name');
        box = document.createElement(link ? 'a' : 'div');
        box.className = 'pl-art';
        if (link) { box.href = link.getAttribute('href'); box.tabIndex = -1; box.setAttribute('aria-hidden', 'true'); }
        row.prepend(box);
        row.classList.add(ovr?.classList.contains('sp') ? 'is-special' : ovr?.classList.contains('silver') ? 'is-silver' : ovr?.classList.contains('bronze') ? 'is-bronze' : 'is-gold');
      }
      if (box.dataset.done && box.dataset.done !== 'failed' && !t.render) continue;
      if (box.innerHTML !== t.html) box.innerHTML = t.html;
      if (box.dataset.done !== 'failed') box.dataset.done = t.render ? 'render' : photos && names ? 'plain' : '';
      row.classList.toggle('has-render', t.render);
    }
  }
  // A failed card image falls back to the verified local player photograph. If even that photo
  // is unavailable, restore the rating and silhouette without an empty broken image.
  document.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const box = img.closest('.pl-art'), row = box?.closest('.pl-row');
    if (!row) return;
    if (img.matches('.pl-photo')) {
      box.innerHTML = SIL; box.dataset.done = 'missing-photo'; row.classList.remove('has-render'); return;
    }
    if (!img.matches('.pl-render,.pl-render .ea-frame,.pl-render .ea-face')) return;
    box.dataset.done = 'failed'; row.classList.remove('has-render');
    box.innerHTML = tile(row, true).html;
  }, true);
  // Card art and photo list load the first time the grid has rows to draw.
  function prepare() {
    if (!list.querySelector('.pl-row')) return;
    decorate();
    if (!photosAsked) {
      photosAsked = true;
      const load = file => fetch(file).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      Promise.all([load('p/photos.json'), load('p/cardnames.json')]).then(([p, n]) => { photos = p; names = n; decorate(); });
    }
    if (!artAsked && window.EzzcoinsCardArt) {
      artAsked = true;
      Promise.all([window.EzzcoinsMarket.fetchData('card-ids.json').catch(() => ({})), window.EzzcoinsCardArt.load()])
        .then(([c]) => { ids = c; art = window.EzzcoinsCardArt; decorate(); }).catch(() => {});
    }
  }
  watch('plList', prepare);
  addEventListener('ezzcoins:card-art', decorate);
  setView(view);

  /* ---------- data ---------- */
  async function load() {
    const get = async n => { try { return await window.EzzcoinsMarket.fetchData(n); } catch { return null; } };
    const [snap, pulse, ledger, tr] = await Promise.all(['snapshot.json', 'market.json', 'ledger.json', 'trending.json'].map(get));
    if (snap) { strip(snap, pulse); floors(snap); calls(snap, ledger); }
    else {
      $('hqHead').textContent = "Market data couldn't load";
      $('hqText').textContent = 'Check your connection, then press Refresh.';
    }
    trend = /rise/i.test(tr?.label || '') ? tr.cards : null;
    trendMarks();
  }
  ownSource(); sbcMore(); wall(); prepare();
  $('refreshBtn').addEventListener('click', load);
  load(); setInterval(load, 60000);
})();
