/* 2026 Full Time page: club picker, style picker, gallery of iframe-rendered cards, PNG/zip export. */
(function () {
  'use strict';
  var CREST = { 'Airbus UK Broughton': 'airbus-uk-broughton-fc.svg', 'Ammanford AFC': 'ammanford-afc.svg', 'Barry Town United': 'barry-town-united-afc-t.png',
    'Briton Ferry Llansawel': 'briton-ferry-llansawel-fc.svg', 'Caernarfon Town': 'caernarfon-town-fc.svg', 'Cambrian United': 'cambrian-united-fc.svg',
    'Cardiff Metropolitan University': 'cardiff-met-fc.svg', 'Colwyn Bay': 'colwyn-bay-fc.svg', "Connah's Quay Nomads": 'connahs-quay-nomads-fc.svg',
    'Flint Town United': 'flint-town-united-fc.svg', 'Haverfordwest County': 'haverfordwest-county-afc.svg', 'Holywell Town': 'holywell-town-fc.svg',
    'Llandudno FC': 'llandudno-fc-t.png', 'Penybont FC': 'penybont-fc.png', 'The New Saints': 'the-new-saints-fc.svg', 'Trefelin Boys & Girls Club': 'trefelin-bgc.svg' };
  var STYLES = [
    { id: 'matchday', name: 'Matchday', blurb: 'Turnstiles, tickets and scoreboards in your kit colours.' },
    { id: 'stadium', name: 'Stadium', blurb: 'Huge numbers cut by your crest. Bold and flat.' },
    { id: 'terrace', name: 'Terrace', blurb: 'Printed fan-zine look with two-ink overprint.' }];
  var LABEL = { supporters: 'Supporters', biggest_crowd: 'Biggest crowd', average: 'Average crowd', watched_everywhere: 'Watched everywhere', biggest_away: 'Biggest away crowd',
    best_month: 'Best month', league_rank: 'League rank', summary: 'Summary', unique_1: 'Standout fact', unique_2: 'Standout fact 2' };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var $ = function (s) { return document.querySelector(s); };
  var slug = function (s) { return String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var state = { club: null, style: 'matchday', fmt: 'feed' };
  var review, scaleObs, lazyObs, busy = false;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function order(club) { return club.cards.map(function (k) { return k.id; }).filter(function (i) { return i !== 'summary'; }).concat(['summary']); }
  function find(v) { if (!v) return null; var s = slug(v); return review.clubs.filter(function (c) { return slug(c.name) === s || slug(c.short) === s; })[0] || null; }
  function H() { return state.fmt === 'story' ? 1920 : 1350; }
  function fileName(club, style, idx, id, fmt) { return 'fulltime-2026_' + slug(club.short) + '_' + style + '_' + String(idx + 1).padStart(2, '0') + '_' + slug(id).replace(/-/g, '_') + '_' + fmt + '.png'; }
  function hostUrl(club, style, id, fmt) { return 'host.html?' + new URLSearchParams({ style: style, club: club.name, card: id, fmt: fmt }); }

  function syncUrl() {
    var p = new URLSearchParams();
    if (state.club) p.set('club', slug(state.club.short));
    p.set('style', state.style); if (state.fmt !== 'feed') p.set('fmt', state.fmt);
    history.replaceState(null, '', location.pathname + '?' + p);
  }

  function buildClubs() {
    var box = $('#clubs');
    review.clubs.forEach(function (c) {
      var b = el('button', { type: 'button', 'class': 'club', 'aria-pressed': 'false', 'data-club': c.name }, [
        el('img', { src: 'crests/' + CREST[c.name], alt: '', width: '34', height: '34', loading: 'lazy' }), el('span', { text: c.short })]);
      b.setAttribute('aria-label', c.name);
      b.addEventListener('click', function () { state.club = c; render(true); });
      box.appendChild(b);
    });
  }
  function buildStyles() {
    var box = $('#styles');
    STYLES.forEach(function (s) {
      var b = el('button', { type: 'button', 'class': 'style', 'aria-pressed': 'false', 'data-style': s.id }, [el('b', { text: s.name }), el('span', { text: s.blurb })]);
      b.addEventListener('click', function () { state.style = s.id; render(false); });
      box.appendChild(b);
    });
    document.querySelectorAll('.fmt button').forEach(function (b) { b.addEventListener('click', function () { state.fmt = b.dataset.fmt; render(false); }); });
  }

  function fitFrame(frame) {
    var f = frame.querySelector('iframe'); if (!f) return;
    f.style.transform = 'scale(' + (frame.clientWidth / 1080) + ')';
  }

  function exportFrom(win) { return win.ydExport(); }
  function save(blob, name) {
    var a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function loadFrame(fr) {
    if (fr.dataset.loaded) return; fr.dataset.loaded = '1';
    var f = fr.querySelector('iframe'); f.src = f.dataset.src;
    f.addEventListener('load', function () { var ph = fr.querySelector('.ph'); try { f.contentWindow.ydReady.then(function () { if (ph) ph.remove(); }, function () { if (ph) ph.textContent = 'Could not draw this card'; }); } catch (e) {} });
  }

  function render(scroll) {
    if (!review) return;
    var club = state.club;
    document.querySelectorAll('.club').forEach(function (b) { b.setAttribute('aria-pressed', String(!!club && b.dataset.club === club.name)); });
    document.querySelectorAll('.style').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.style === state.style)); });
    document.querySelectorAll('.fmt button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fmt === state.fmt)); });
    syncUrl();
    var sec = $('#stepGallery'), gal = $('#gallery');
    if (scaleObs) scaleObs.disconnect(); if (lazyObs) lazyObs.disconnect();
    gal.textContent = '';
    if (!club) { sec.hidden = true; return; }
    sec.hidden = false;
    var sty = STYLES.filter(function (s) { return s.id === state.style; })[0];
    $('#galTitle').textContent = club.short + ', ' + sty.name + ' style';
    $('#dlStatus').textContent = '';
    scaleObs = new ResizeObserver(function (es) { es.forEach(function (e) { fitFrame(e.target); }); });
    lazyObs = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { loadFrame(e.target); lazyObs.unobserve(e.target); } }); }, { rootMargin: '500px 0px' });
    order(club).forEach(function (id, i) {
      var url = hostUrl(club, state.style, id, state.fmt);
      var f = el('iframe', { title: (LABEL[id] || id) + ' card preview', width: '1080', height: String(H()), 'data-src': url, tabindex: '-1', 'aria-hidden': 'true' });
      f.style.width = '1080px'; f.style.height = H() + 'px';
      var fr = el('div', { 'class': 'frame ' + state.fmt }, [f, el('div', { 'class': 'ph', text: 'Drawing card' })]);
      var btn = el('button', { type: 'button', 'class': 'btn', text: 'Download PNG' });
      btn.setAttribute('aria-label', 'Download PNG: ' + (LABEL[id] || id));
      btn.addEventListener('click', function () {
        btn.disabled = true; var old = btn.textContent; btn.textContent = 'Saving';
        loadFrame(fr);
        (function wait() { var w = f.contentWindow; if (!w || !w.ydExport) return setTimeout(wait, 150); exportFrom(w).then(function (b) { save(b, fileName(club, state.style, i, id, state.fmt)); }).catch(function () { $('#dlStatus').textContent = 'Could not save that card. Try again.'; }).then(function () { btn.disabled = false; btn.textContent = old; }); })();
      });
      gal.appendChild(el('div', { 'class': 'item' }, [fr, el('div', { 'class': 'cap' }, [el('span', { text: String(i + 1).padStart(2, '0') + ' ' + (LABEL[id] || id) }), btn])]));
      scaleObs.observe(fr); lazyObs.observe(fr);
    });
    if (scroll) { var t = $('#stepStyle'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  }

  /* render every card of the current selection one at a time in a hidden iframe, zip the PNGs */
  function renderOffscreen(url) {
    return new Promise(function (ok, no) {
      var f = el('iframe', { src: url, width: '1080', height: String(H()), 'aria-hidden': 'true', tabindex: '-1' });
      f.style.cssText = 'position:fixed;left:-20000px;top:0;width:1080px;height:' + H() + 'px;border:0';
      f.addEventListener('load', function () { f.contentWindow.ydExport().then(function (b) { return b.arrayBuffer(); }).then(function (buf) { f.remove(); ok(buf); }, function (e) { f.remove(); no(e); }); });
      document.body.appendChild(f);
    });
  }
  function downloadAll() {
    if (busy || !state.club) return; busy = true;
    var club = state.club, style = state.style, fmt = state.fmt, ids = order(club), btn = $('#dlAll'), st = $('#dlStatus'), files = {};
    btn.disabled = true;
    var chain = Promise.resolve();
    ids.forEach(function (id, i) {
      chain = chain.then(function () { st.textContent = 'Drawing ' + (i + 1) + ' of ' + ids.length; return renderOffscreen(hostUrl(club, style, id, fmt)); })
        .then(function (buf) { files[fileName(club, style, i, id, fmt)] = [new Uint8Array(buf), { level: 0 }]; });
    });
    chain.then(function () {
      var zip = fflate.zipSync(files);
      save(new Blob([zip], { type: 'application/zip' }), 'fulltime-2026_' + slug(club.short) + '_' + style + '_' + fmt + '.zip');
      st.textContent = ids.length + ' PNGs saved in one zip';
    }).catch(function () { st.textContent = 'Could not build the zip. Try again.'; }).then(function () { busy = false; btn.disabled = false; });
  }

  function prettyDate(iso) { var p = iso.split('-').map(Number); return p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0]; }

  fetch('review.json').then(function (r) { return r.json(); }).then(function (d) {
    review = d;
    $('#note').textContent = 'Data to ' + prettyDate(d.data_through) + '. Source: everythingwelshfootball.club';
    buildClubs(); buildStyles();
    var q = new URLSearchParams(location.search);
    state.club = find(q.get('club'));
    if (STYLES.some(function (s) { return s.id === q.get('style'); })) state.style = q.get('style');
    if (q.get('fmt') === 'story') state.fmt = 'story';
    $('#dlAll').addEventListener('click', downloadAll);
    render(false);
  }).catch(function () { $('#note').textContent = 'Could not load the data. Please refresh the page.'; });
})();
