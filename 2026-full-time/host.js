/* Card host: renders ONE card of ONE style inside an iframe, so each kit keeps its own CSS and globals.
   host.html?style=matchday|stadium|terrace&club=<name>&card=<id>&fmt=feed|story
   Exposes: window.ydReady (Promise), window.ydExport() -> Promise<Blob> (exact 1080x1350 or 1080x1920 PNG). */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var style = Q.get('style') || 'matchday', fmt = Q.get('fmt') === 'story' ? 'story' : 'feed';
  var W = 1080, H = fmt === 'story' ? 1920 : 1350;
  var KIT = {
    matchday: { css: ['styles/matchday/y26.css', 'styles/matchday/fonts/fonts.css'], js: ['styles/matchday/fonts/fonts.js', 'styles/matchday/y26.js'] },
    stadium: { css: ['styles/stadium/card.css'], js: ['styles/stadium/meta.js', 'styles/stadium/card.js'] },
    terrace: { css: ['styles/terrace/ydorf.css'], js: ['styles/terrace/ydorf.js'] }
  }[style];
  var node = null;

  function loadCss(href) { return new Promise(function (ok, no) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = function () { no(new Error('css ' + href)); }; document.head.appendChild(l); }); }
  function loadJs(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('js ' + src)); }; document.head.appendChild(s); }); }
  function seq(list, fn) { return list.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }

  function adapt(club) {
    if (style !== 'stadium') return club;
    var meta = (window.STADIUM_META || {})[club.name] || {};
    var cards = {}; club.cards.forEach(function (k) { var o = {}; for (var f in k) if (f !== 'matches') o[f] = k[f]; cards[k.id] = o; });
    var ms = (club.cards[0] && club.cards[0].matches) || [];
    return { name: club.name, short: club.short, venue: club.venue, colours: meta.colours || {}, crest: meta.crest, cards: cards,
      matches: ms.map(function (x) { return x.attendance; }),
      order: club.cards.filter(function (k) { return k.id !== 'summary'; }).map(function (k) { return k.id; }).concat(['summary']) };
  }

  function imagesReady(root) {
    return Promise.all([].map.call(root.querySelectorAll('img'), function (i) {
      return (i.decode ? i.decode() : Promise.resolve()).catch(function () {});
    }));
  }

  window.ydReady = fetch('review.json', { cache: 'force-cache' }).then(function (r) { return r.json(); }).then(function (review) {
    review.through = review.through || review.data_through; /* kits read REVIEW.through */
    window.REVIEW = review; window.Y26_CRESTS = 'crests/';
    return seq(KIT.css, loadCss).then(function () { return seq(KIT.js, loadJs); }).then(function () {
      if (window.YDorf) window.YDorf.crestBase = 'crests/';
      var club = review.clubs.filter(function (c) { return c.name === Q.get('club'); })[0] || review.clubs[0];
      var el = document.getElementById('root');
      return Promise.resolve((style === 'terrace' ? window.YDorf.renderCard : window.renderCard)(el, adapt(club), Q.get('card') || 'supporters', fmt));
    });
  }).then(function () {
    node = document.getElementById('root').firstElementChild;
    /* Safari can leave fonts.ready / img.decode() pending in background iframes: never let that block the card. */
    return Promise.race([Promise.all([document.fonts.ready, imagesReady(node)]), new Promise(function (r) { setTimeout(r, 8000); })]);
  }).then(function () {
    document.title = 'ready'; document.body.dataset.ready = '1';
    return { w: node.offsetWidth, h: node.offsetHeight };
  }).catch(function (e) { document.title = 'error'; document.body.dataset.error = String(e && e.message || e); throw e; });

  /* Inline utf8 SVG data URIs that contain url(%23id) confuse html-to-image's url() scanner (it fetches "#id"): re-encode as base64. */
  function fixInlineSvg(root) {
    var all = [root].concat([].slice.call(root.querySelectorAll('*')));
    all.forEach(function (e) {
      var bg = getComputedStyle(e).backgroundImage;
      if (!bg || bg.indexOf('%23') < 0) return;
      var out = bg.replace(/url\("data:image\/svg\+xml;utf8,((?:[^"\\]|\\.)*)"\)/g, function (m, svg) {
        try { return 'url("data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(decodeURIComponent(svg)))) + '")'; } catch (x) { return m; }
      });
      if (out !== bg) e.style.backgroundImage = out;
    });
  }

  window.ydExport = function () {
    return window.ydReady.then(function () {
      return Promise.all([document.fonts.ready, imagesReady(node)]);
    }).then(function () {
      fixInlineSvg(node);
      var opts = { width: W, height: H, canvasWidth: W, canvasHeight: H, pixelRatio: 1, cacheBust: false, skipAutoScale: true,
        style: { margin: '0', transform: 'none' }, backgroundColor: null };
      var safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent);
      var run = function () { return htmlToImage.toBlob(node, opts); };
      return (safari ? run().then(run) : run());
    }).then(function (blob) {
      if (!blob) throw new Error('export failed');
      return blob;
    });
  };
})();
