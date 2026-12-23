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

  /* ---------- phone-safe previews: few live iframes, built one at a time, destroyed when far away ---------- */
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isPhone = function () { return matchMedia('(max-width:767px)').matches; };
  var maxLive = function () { return isPhone() ? 4 : 8; };
  var live = [], queue = [], loading = null, frames = [];
  function say(msg, bad) { var st = $('#dlStatus'); st.textContent = msg || ''; st.className = 'status' + (bad ? ' err' : ''); }

  function fitFrame(frame) {
    var f = frame.querySelector('iframe'); if (!f) return;
    f.style.transform = 'scale(' + (frame.clientWidth / 1080) + ')';
  }
  function dist(fr) { var r = fr.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - innerHeight / 2); }
  function destroy(fr) {
    fr._token = (fr._token || 0) + 1; /* cancels any pending load/timeout for this frame */
    var f = fr.querySelector('iframe');
    if (f) { try { f.src = 'about:blank'; } catch (e) {} f.remove(); }
    fr._live = false; live = live.filter(function (x) { return x !== fr; });
    queue = queue.filter(function (x) { return x !== fr; });
    var ph = fr.querySelector('.ph'); if (!ph) { ph = el('div', { 'class': 'ph' }); fr.appendChild(ph); } ph.textContent = 'Card preview';
    if (loading === fr) loading = null;
  }
  function pump() {
    if (loading) return;
    queue.sort(function (a, b) { return dist(a) - dist(b); });
    var fr = queue.shift(); if (!fr) return;
    if (live.length >= maxLive()) {
      /* free the live card furthest from the middle of the screen, as long as it's further away than the one we want */
      var victims = live.slice().sort(function (a, b) { return dist(b) - dist(a); });
      if (!victims.length || dist(victims[0]) <= dist(fr)) { queue.unshift(fr); return; }
      var v = victims[0]; destroy(v);
      if (v._vis) queue.push(v);  /* still near the screen: it will come back when it's closer than the others */
    }
    var f = el('iframe', { title: fr._label + ' card preview', width: '1080', height: String(H()), tabindex: '-1', 'aria-hidden': 'true', src: fr._url + '&preview=1' });
    f.style.width = '1080px'; f.style.height = H() + 'px';
    fr.insertBefore(f, fr.firstChild); fitFrame(fr); fr._live = true; live.push(fr); loading = fr;
    var token = fr._token = (fr._token || 0) + 1;
    var ph = fr.querySelector('.ph'); if (ph) ph.textContent = 'Drawing card';
    var settled = false;
    var done = function (okay) {
      if (settled) return; settled = true; clearTimeout(to);
      if (fr._token !== token) { if (loading === fr) loading = null; pump(); return; } /* stale: frame was destroyed or reloaded since */
      if (loading === fr) loading = null;
      var p2 = fr.querySelector('.ph');
      if (okay) { fr._tries = 0; if (p2) p2.remove(); }
      else {
        destroyIframeOnly(fr);
        fr._tries = (fr._tries || 0) + 1;
        if (fr._vis && fr._tries < 3) { if (p2) p2.textContent = 'Drawing card'; queue.push(fr); }  /* retry automatically */
        else { if (p2) p2.textContent = 'Could not draw this card. Tap to retry.'; fr._failed = true; }
      }
      pump();
    };
    var to = setTimeout(function () { done(false); }, IOS ? 45000 : 20000);
    f.addEventListener('load', function () {
      if (fr._token !== token) return;
      try { f.contentWindow.ydReady.then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });
  }
  function destroyIframeOnly(fr) { var f = fr.querySelector('iframe'); if (f) { try { f.src = 'about:blank'; } catch (e) {} f.remove(); } fr._live = false; live = live.filter(function (x) { return x !== fr; }); }
  var scrollT = null;
  addEventListener('scroll', function () { clearTimeout(scrollT); scrollT = setTimeout(pump, 150); }, { passive: true });
  function want(fr) { if (!fr._live && queue.indexOf(fr) < 0) { fr._failed = false; queue.push(fr); } pump(); }

  /* ---------- export: one hidden full-size iframe, reused card by card and torn down afterwards ---------- */
  var xf = null, lock = Promise.resolve();
  function dropExportFrame() { if (xf) { try { xf.src = 'about:blank'; } catch (e) {} xf.remove(); xf = null; } }
  function exportCard(url) {
    var job = lock.then(function () {
      return new Promise(function (ok, no) {
        if (!xf) { xf = el('iframe', { 'aria-hidden': 'true', tabindex: '-1', title: 'export' }); xf.style.cssText = 'position:fixed;left:-20000px;top:0;border:0;visibility:hidden'; document.body.appendChild(xf); }
        var f = xf, h = /fmt=story/.test(url) ? 1920 : 1350; f.style.width = '1080px'; f.style.height = h + 'px';
        var to = setTimeout(function () { no(new Error('timeout')); }, 45000);
        f.onload = function () {
          if (f.src === 'about:blank' || !f.contentWindow || !f.contentWindow.ydExport) return;
          f.onload = null;
          f.contentWindow.ydExport().then(function (b) { return b.arrayBuffer(); }).then(function (buf) { clearTimeout(to); ok(buf); }, function (e) { clearTimeout(to); no(e); });
        };
        f.src = url;
      });
    });
    lock = job.then(function () { if (xf) xf.src = 'about:blank'; return new Promise(function (r) { setTimeout(r, 60); }); }, function () { dropExportFrame(); });
    return job;
  }

  /* ---------- delivering a file: normal download, or a save sheet on iPhone/iPad ---------- */
  function fileObj(buf, name, type) { var blob = new Blob([buf], { type: type }); try { return { blob: blob, file: new File([blob], name, { type: type }) }; } catch (e) { return { blob: blob, file: null }; } }
  function anchorSave(blob, name) {
    var a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
  }
  var sheetOpener = null;
  function openSheet(o, name, isZip) {
    closeSheet(); sheetOpener = document.activeElement;
    var url = URL.createObjectURL(o.blob), canShare = !!(o.file && navigator.canShare && navigator.canShare({ files: [o.file] }));
    var kids = [el('h3', { text: isZip ? 'Your zip is ready' : 'Your card is ready' })];
    if (!isZip) { kids.push(el('img', { src: url, alt: 'Finished card. Press and hold to save.' })); kids.push(el('p', { text: 'Press and hold the picture, then choose Save to Photos.' })); }
    else kids.push(el('p', { text: 'Tap Save to put the zip in Files.' }));
    var row = el('div', { 'class': 'row' });
    var save = el('button', { type: 'button', 'class': 'btn primary', text: canShare ? 'Share or save' : 'Save' });
    save.addEventListener('click', function () {
      if (canShare) navigator.share({ files: [o.file] }).catch(function () {}); else anchorSave(o.blob, name);
    });
    var close = el('button', { type: 'button', 'class': 'btn', text: 'Close' }); close.addEventListener('click', closeSheet);
    row.appendChild(save); row.appendChild(close); kids.push(row);
    var box = el('div', { 'class': 'sheet-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Save' }, kids);
    var sh = el('div', { 'class': 'sheet', id: 'sheet' }, [box]); sh._url = url;
    sh.addEventListener('click', function (e) { if (e.target === sh) closeSheet(); });
    document.body.appendChild(sh); close.focus();
  }
  function closeSheet() { var sh = $('#sheet'); if (!sh) return; URL.revokeObjectURL(sh._url); sh.remove(); if (sheetOpener && sheetOpener.focus) sheetOpener.focus(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  function deliver(buf, name, isZip) {
    var o = fileObj(buf, name, isZip ? 'application/zip' : 'image/png');
    if (IOS) openSheet(o, name, isZip); else anchorSave(o.blob, name);
  }

  function friendly(e) { return /timeout/.test(String(e && e.message || e)) ? 'That took too long. Close other tabs and try again.' : 'Could not make that file. Please try again, or pick another style.'; }

  function render(scroll) {
    if (!review) return;
    var club = state.club;
    document.querySelectorAll('.club').forEach(function (b) { b.setAttribute('aria-pressed', String(!!club && b.dataset.club === club.name)); });
    document.querySelectorAll('.style').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.style === state.style)); });
    document.querySelectorAll('.fmt button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fmt === state.fmt)); });
    syncUrl();
    var sec = $('#stepGallery'), gal = $('#gallery');
    if (scaleObs) scaleObs.disconnect(); if (lazyObs) lazyObs.disconnect();
    frames.forEach(destroy); frames = []; live = []; queue = []; loading = null;
    gal.textContent = ''; dropExportFrame();
    if (!club) { sec.hidden = true; return; }
    sec.hidden = false;
    var sty = STYLES.filter(function (s) { return s.id === state.style; })[0];
    $('#galTitle').textContent = club.short + ', ' + sty.name + ' style';
    say('');
    scaleObs = new ResizeObserver(function (es) { es.forEach(function (e) { fitFrame(e.target); }); });
    lazyObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var fr = e.target; fr._vis = e.isIntersecting; if (e.isIntersecting) want(fr); else if (fr._live || queue.indexOf(fr) >= 0) destroy(fr); });
      pump();
    }, { rootMargin: isPhone() ? '50% 0px' : '100% 0px' });
    order(club).forEach(function (id, i) {
      var label = LABEL[id] || id;
      var fr = el('div', { 'class': 'frame ' + state.fmt, role: 'img', 'aria-label': label + ' card preview' }, [el('div', { 'class': 'ph', text: 'Card preview' })]);
      fr._url = hostUrl(club, state.style, id, state.fmt); fr._label = label;
      fr.addEventListener('click', function () { if (fr._failed) want(fr); });
      var btn = el('button', { type: 'button', 'class': 'btn', text: 'Download PNG' });
      btn.setAttribute('aria-label', 'Download PNG: ' + label);
      btn.addEventListener('click', function () {
        if (busy) return; busy = true; btn.disabled = true; var old = btn.textContent; btn.textContent = 'Saving'; say('');
        exportCard(fr._url).then(function (buf) { deliver(buf, fileName(club, state.style, i, id, state.fmt), false); })
          .catch(function (e) { say(friendly(e), true); })
          .then(function () { dropExportFrame(); busy = false; btn.disabled = false; btn.textContent = old; });
      });
      frames.push(fr);
      gal.appendChild(el('div', { 'class': 'item' }, [fr, el('div', { 'class': 'cap' }, [el('span', { text: String(i + 1).padStart(2, '0') + ' ' + label }), btn])]));
      scaleObs.observe(fr); lazyObs.observe(fr);
    });
    if (scroll) { var t = $('#stepStyle'); if (t && t.scrollIntoView) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
  }

  function downloadAll() {
    if (busy || !state.club) return; busy = true;
    var club = state.club, style = state.style, fmt = state.fmt, ids = order(club), btn = $('#dlAll'), files = {};
    btn.disabled = true;
    var chain = Promise.resolve();
    ids.forEach(function (id, i) {
      chain = chain.then(function () { say('Drawing ' + (i + 1) + ' of ' + ids.length); return exportCard(hostUrl(club, style, id, fmt)); })
        .then(function (buf) { files[fileName(club, style, i, id, fmt)] = [new Uint8Array(buf), { level: 0 }]; });
    });
    chain.then(function () {
      dropExportFrame();
      var zip = fflate.zipSync(files);
      deliver(zip, 'fulltime-2026_' + slug(club.short) + '_' + style + '_' + fmt + '.zip', true);
      say(ids.length + ' PNGs in one zip');
    }).catch(function (e) { say(friendly(e), true); }).then(function () { dropExportFrame(); busy = false; btn.disabled = false; });
  }

  window.addEventListener('unhandledrejection', function () { say('Something went wrong. Please try again.', true); });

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
