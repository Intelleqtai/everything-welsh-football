/* 2026 Full Time · "Type as stadium". renderCard(container, clubData, cardId, fmt) -> Promise
   Each card is one fixed 1080x1350 (feed) or 1080x1920 (story) DOM node: container.firstChild */
(function () {
'use strict';
var W = 1080, M = 54;
var PAPER = '#F3EFE4', BLACK = '#0C0C14';

/* ---------- colour ---------- */
function hx(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
function toHex(a) { return '#' + a.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join(''); }
function mix(a, b, t) { var A = hx(a), B = hx(b); return toHex(A.map(function (v, i) { return v + (B[i] - v) * t; })); }
function lum(h) { var c = hx(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
function con(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function pick(bg) { return con(bg, PAPER) >= con(bg, BLACK) ? PAPER : BLACK; }
function fixAcc(c, bg) { return con(c, bg) >= 2 ? c : (lum(bg) < .3 ? PAPER : BLACK); }

function palette(key, club) {
  var cl = club.colours || {}, P = cl.primary || '#1D4ED8', S = cl.secondary, DARK, ACC;
  if (key === 'penybont') { DARK = '#151548'; ACC = '#E3262F'; }
  else if (S && lum(S) < .12 && S !== P) { DARK = S; ACC = lum(P) > .35 ? P : PAPER; }
  else { DARK = mix(P, '#000000', lum(P) > .3 ? .8 : .62); ACC = (S && lum(S) > .12 && lum(S) < .9) ? S : PAPER; }
  if (lum(P) < .02) { DARK = '#000000'; }
  var ACC2;
  if (ACC !== PAPER && lum(ACC) < .9 && con(ACC, P) > 1.25) ACC2 = ACC;
  else ACC2 = lum(P) < .03 ? '#FFFFFF' : (lum(P) > .4 ? DARK : P);
  var SH = lum(P) < .03 ? '#2E2E2E' : mix(P, '#000000', lum(P) > .3 ? .2 : .42);
  var T = {};
  T.P = { bg: P, fg: pick(P), hi: pick(P), shape: SH, acc: fixAcc(ACC, SH), ghost: SH };
  T.D = { bg: DARK, fg: pick(DARK), hi: fixAcc(ACC, DARK), shape: P, acc: fixAcc(ACC, DARK), ghost: con(P, DARK) >= 1.6 ? P : mix(DARK, PAPER, .22) };
  var pi = con(P, PAPER) >= 3 ? P : DARK;
  T.Pa = { bg: PAPER, fg: DARK, hi: pi, shape: pi, acc: fixAcc(ACC, pi), ghost: mix(PAPER, pi, .14) };
  var f2 = pick(ACC2), g2 = con(DARK, ACC2) >= 4.5 ? DARK : (lum(ACC2) > .4 ? BLACK : PAPER);
  T.A = { bg: ACC2, fg: f2, hi: g2, shape: g2, acc: f2, ghost: g2 };
  T.raw = { P: P, DARK: DARK, ACC: ACC, ACC2: ACC2 };
  return T;
}

/* ---------- helpers ---------- */
function fmtN(n) { return Number(n).toLocaleString('en-GB'); }
function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function dshort(s) { var d = new Date(s + 'T12:00:00Z'); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function shield(x, y, w) {
  var s = w / 100, p = function (a, b) { return (x + a * s).toFixed(1) + ' ' + (y + b * s).toFixed(1); };
  return 'M' + p(0, 0) + ' L' + p(100, 0) + ' L' + p(100, 70) + ' C' + p(100, 100) + ' ' + p(70, 115) + ' ' + p(50, 125) + ' C' + p(30, 115) + ' ' + p(0, 100) + ' ' + p(0, 70) + ' Z';
}
function rectPath(x, y, w, h) { return 'M' + x + ' ' + y + ' H' + (x + w) + ' V' + (y + h) + ' H' + x + ' Z'; }
function knock(inner, path, col) {
  return '<div class="L">' + inner + '</div><div class="L" style="clip-path:path(\'' + path + '\');--num:' + col + '">' + inner + '</div>';
}
function fig(t, g, w, o) {
  o = o || {};
  return '<span class="num fit" data-g="' + g + '" data-w="' + w + '" data-max="' + (o.max || 520) + '" style="' + (o.style || '') + '">' + t + '</span>';
}
function box(x, y, w, h, bg, extra) { return '<div class="abs" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:' + bg + ';' + (extra || '') + '"></div>'; }
function fitAll(root) {
  var groups = {};
  root.querySelectorAll('.fit').forEach(function (e) { (groups[e.dataset.g] = groups[e.dataset.g] || []).push(e); });
  Object.keys(groups).forEach(function (g) {
    var els = groups[g], w = +els[0].dataset.w, mx = +els[0].dataset.max;
    els.forEach(function (e) { e.style.fontSize = '100px'; });
    var ow = Math.max.apply(null, els.map(function (e) { return e.offsetWidth; }));
    var f = Math.min(100 * w / ow, mx);
    els.forEach(function (e) { e.style.fontSize = f + 'px'; });
  });
  root.querySelectorAll('[data-below]').forEach(function (e) { var f = root.querySelector('.fit[data-g="' + e.dataset.below + '"]'); e.style.top = (parseFloat(e.style.top) + 0.73 * parseFloat(f.style.fontSize) - 125 + 125) + 'px'; });
  root.querySelectorAll('[data-cropb]').forEach(function (e) { e.style.bottom = (-parseFloat(e.dataset.cropb) * e.offsetHeight) + 'px'; });
  root.querySelectorAll('[data-rank]').forEach(function (e) { e.style.left = (W - e.offsetWidth * .78) + 'px'; });
}

/* ---------- main ---------- */
window.renderCard = function (container, club, cardId, fmt) {
  fmt = fmt || 'feed';
  var key = club.short ? club.short.toLowerCase().replace(/[^a-z]+/g, '-') : '';
  if (club.name === 'Penybont FC') key = 'penybont';
  var H = fmt === 'story' ? 1920 : 1350, story = fmt === 'story';
  var C = club.cards, order = club.order || Object.keys(C), idx = order.indexOf(cardId), total = order.length;
  var pal = palette(key, club), raw = pal.T || pal;
  var SUM = cardId === 'summary';
  var headY = story ? 200 : 54, footY = story ? H - 250 : H - 78;
  var R0 = story ? 330 : 222, Bt = SUM ? footY - 24 : (story ? H - 210 : H - 62);
  var th, html = '', c = C[cardId];
  var CF = { supporters: 'P', biggest_crowd: 'D', average: 'Pa', watched_everywhere: 'A', biggest_away: 'P', best_month: 'Pa', league_rank: 'D', unique_1: 'P', unique_2: 'Pa', summary: 'A' };
  th = pal[CF[cardId]];
  var P = pal.raw.P, DARK = pal.raw.DARK, ACC = pal.raw.ACC;
  var nm = club.name.length > 24 ? club.short : club.name, short = club.short;

  function chrome() {
    var crest = club.crest ? '<img src="' + club.crest + '" style="position:absolute;left:12px;top:10px;width:60px;height:80px;object-fit:contain" alt="">' : '';
    var plateBg = th.bg === PAPER ? DARK : PAPER;
    var nfs = nm.length > 24 ? 28 : 34;
    return box(M, headY, 84, 105, plateBg, "clip-path:path('" + shield(0, 0, 84) + "')") +
      box(M + 3, headY + 3, 78, 98, PAPER, "clip-path:path('" + shield(0, 0, 78) + "')") +
      '<div class="abs" style="left:' + M + 'px;top:' + headY + 'px;width:84px;height:105px">' + crest + '</div>' +
      '<div class="abs" style="left:' + (M + 104) + 'px;top:' + (headY + 8) + 'px;width:640px;color:' + th.fg + '">' +
      '<div class="h" style="font-size:' + nfs + 'px">' + nm + '</div><div class="mono" style="margin-top:6px;opacity:.85">' + club.venue + '</div></div>' +
      '<div class="abs mono" style="right:' + M + 'px;top:' + (headY + 8) + 'px;text-align:right;color:' + th.fg + '"><b style="font-size:27px">2026 Full Time</b><br><span style="opacity:.85">' + String(idx + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0') + '</span></div>' +
      (SUM ? '<div class="abs mono" style="left:' + M + 'px;top:' + footY + 'px;color:' + th.fg + ';opacity:.9;font-size:21px">everythingwelshfootball.club · data to 9 Dec 2026</div>' : '');
  }
  function bg() { return '<div class="L" style="background:' + th.bg + '"></div>'; }
  function label(t, extra) { return '<div class="mono" style="color:' + th.fg + ';' + (extra || '') + '">' + t + '</div>'; }

  /* ===== 1 supporters ===== */
  if (cardId === 'supporters') {
    var n = c.headline_number, pf = c.headline_prefix ? 46 : 0, sR = R0 + pf, sp = shield(330, sR + (story ? 170 : 100), story ? 760 : 720);
    var figH = '<div class="abs" style="left:' + (M - 4) + 'px;top:' + sR + 'px">' + fig(fmtN(n), 's', 1000, { max: 440 }) + '</div>';
    var m = club.matches, mx = Math.max.apply(null, m), sh = story ? 230 : 130, bw = Math.min(60, (W - 2 * M - (m.length - 1) * 17) / m.length), gp = (W - 2 * M - m.length * bw) / Math.max(1, m.length - 1);
    var ticks = m.map(function (v, i) { var hh = Math.max(8, v / mx * sh); return box(M + i * (bw + gp), Bt - hh, bw, hh, v === mx ? th.acc : th.fg); }).join('');
    html = bg() + '<div class="L" style="background:' + th.shape + ";clip-path:path('" + sp + "')\"></div>" +
      '<div style="--num:' + th.fg + '">' + knock(figH, sp, th.acc) + '</div>' +
      (pf ? '<div class="abs mono" style="left:' + M + 'px;top:' + (R0 - 6) + 'px;color:' + th.fg + '"><b>' + cap(c.headline_prefix) + '</b></div>' : '') + '<div class="abs" data-below="s" style="left:' + M + 'px;top:' + sR + 'px;width:270px;color:' + th.fg + '"><div class="h" style="font-size:46px;margin-top:125px">' + cap(c.headline_unit) + '</div></div>' +
      '<div class="abs mono" style="left:' + M + 'px;top:' + (Bt - sh - 52) + 'px;color:' + th.fg + '">' + c.supporting.home_games + ' home games, one bar each</div>' + ticks;
  }

  /* ===== 2 biggest crowd ===== */
  if (cardId === 'biggest_crowd') {
    var rank = c.supporting.rank_shown ? c.supporting.league_game_rank : null, tiers = '';
    for (var i = 0; i < 5; i++) { var w = 260 + i * 200; tiers += '<path d="' + shield(W - 130 - w / 2, Bt - 60 - w * .5, w) + '" fill="none" stroke="' + th.shape + '" stroke-width="3"/>'; }
    var ct = rank === 1 ? 'Biggest crowd in the Cymru Premier in 2026' : rank ? ord(rank) + ' biggest crowd in the Cymru Premier in 2026' : 'Biggest home crowd of 2026';
    var rn = rank ? '<div class="abs num" data-rank="1" style="--num:' + th.shape + ';font-size:' + ((Bt - R0) * 1.45) + 'px;top:' + (R0 + (story ? 330 : 250)) + 'px;left:0">' + rank + '</div>' : '';
    html = bg() + '<svg width="' + W + '" height="' + H + '">' + tiers + '</svg>' + rn +
      '<div class="abs" style="left:' + (M - 6) + 'px;top:' + R0 + 'px;--num:' + th.hi + '">' + fig(fmtN(c.headline_number), 'b', W - 2 * M + 6, { max: 440 }) + '</div>' +
      '<div class="abs" style="left:' + M + 'px;bottom:' + (H - Bt) + 'px;width:960px;color:' + th.fg + '">' +
      (c.note ? '<div class="mono" style="display:inline-block;background:' + PAPER + ';color:' + DARK + ';padding:8px 14px;margin-bottom:26px"><b>' + c.note + '</b></div>' : '') +
      '<div class="h" style="font-size:' + (story ? 84 : 72) + 'px;max-width:' + (story ? 960 : 820) + 'px">' + ct + '</div>' +
      '<div class="mono" style="margin-top:22px">v ' + c.supporting.opponent + ', ' + dshort(c.supporting.date) + '</div></div>';
  }

  /* ===== 3 average ===== */
  if (cardId === 'average') {
    var colX = story ? 640 : 560, Lng = Bt - R0 - (story ? 0 : 20), sw = W - M - colX, sx = colX, sy = R0 + (story ? 300 : 200), shp = shield(sx, sy, sw), shh = sw * 1.25;
    var g = c.growth_pct, show = c.supporting.growth_shown && g > 0;
    var shBody = show ?
      '<div class="mono" style="margin-bottom:20px"><b>2026/27 so far</b></div><div class="h" style="font-size:44px;margin-bottom:16px">Up</div>' + fig(g + '%', 'g', sw * .8, { max: 260 }) +
      '<div class="mono" style="margin-top:22px;font-size:21px;line-height:1.3">on 2025/26' + (c.supporting.includes_free_entry_event ? ', not counting the free-entry Big Bont Bash' : '') + '</div>' :
      '<div class="mono" style="margin-bottom:20px"><b>2026 so far</b></div>' + fig(String(c.supporting.games), 'g', sw * .5, { max: 260 }) + '<div class="mono" style="margin-top:22px;font-size:21px;line-height:1.3">home games with a published crowd</div>';
    html = bg() +
      '<div class="abs" style="left:-48px;top:' + (R0 + Lng) + 'px;transform-origin:0 0;transform:rotate(-90deg);--num:' + th.hi + '">' + fig(fmtN(c.headline_number), 'a', Lng, { max: 800 }) + '</div>' +
      '<div class="abs" style="left:' + colX + 'px;top:' + R0 + 'px;width:' + sw + 'px;color:' + th.fg + '"><div class="h" style="font-size:' + (story ? 66 : 58) + 'px">' + cap(c.headline_unit) + '</div><div class="mono" style="margin-top:14px">' + c.supporting.games + ' home games, 2026</div></div>' +
      '<div class="L" style="background:' + th.shape + ";clip-path:path('" + shp + "')\"></div>" +
      '<div class="abs" style="left:' + (sx + sw * .1) + 'px;top:' + (sy + shh * .17) + 'px;width:' + (sw * .8) + 'px;color:' + pick(th.shape) + ';--num:' + pick(th.shape) + '">' + shBody + '</div>';
  }

  /* ===== 4 watched everywhere ===== */
  if (cardId === 'watched_everywhere') {
    var s = c.supporting, tot = s.home_total + s.away_total, hw = Math.round(W * s.home_total / tot), by = R0 + (story ? 420 : 330), bh = story ? 420 : 330;
    var onP = pick(P), onD = pick(DARK);
    html = bg() +
      (c.headline_prefix ? '<div class="abs mono" style="left:' + M + 'px;top:' + (R0 - 4) + 'px;color:' + th.fg + '"><b>' + cap(c.headline_prefix) + '</b></div>' : '') +
      '<div class="abs" style="left:' + (M - 4) + 'px;top:' + (R0 + (c.headline_prefix ? 40 : 0)) + 'px;--num:' + th.fg + '">' + fig(fmtN(c.headline_number), 'w', 1000, { max: 400 }) + '</div>' +
      box(0, by, hw, bh, P) + box(hw, by, W - hw, bh, DARK) +
      '<div class="abs" style="left:' + M + 'px;top:' + (by + 30) + 'px;color:' + onP + '"><div class="mono"><b>At home</b></div><div class="h" style="font-size:84px;margin-top:10px;letter-spacing:-.05em;font-weight:900">' + fmtN(s.home_total) + '</div></div>' +
      '<div class="abs" style="left:' + (hw + 28) + 'px;top:' + (by + 30) + 'px;color:' + onD + '"><div class="mono"><b>Away</b></div><div class="h" style="font-size:84px;margin-top:10px;letter-spacing:-.05em;font-weight:900">' + fmtN(s.away_total) + '</div></div>' +
      '<div class="abs h" style="left:' + M + 'px;top:' + (by + bh + 44) + 'px;width:900px;font-size:' + (story ? 70 : 60) + 'px;color:' + th.fg + '">' + cap(c.headline_unit) + '</div>' +
      '<div class="abs mono" style="left:' + M + 'px;bottom:' + (H - Bt) + 'px;color:' + th.fg + '">' + s.games + ' games, 2026</div>';
  }

  /* ===== 5 biggest away ===== */
  if (cardId === 'biggest_away') {
    var sa = c.supporting;
    html = bg() +
      '<div class="abs" style="left:-30px;bottom:' + 0 + 'px;--num:' + th.shape + '"><span class="num fit" data-g="aw" data-w="1120" data-max="700" data-cropb=".16" style="">Away</span></div>' +
      '<div class="abs" style="left:' + (M - 4) + 'px;top:' + R0 + 'px;--num:' + th.fg + '">' + fig(fmtN(c.headline_number), 'v', 1000, { max: 440 }) + '</div>' +
      '<div class="abs" style="left:' + M + 'px;top:' + (R0 + (story ? 520 : 400)) + 'px;width:900px;color:' + th.fg + '"><div class="h" style="font-size:' + (story ? 78 : 64) + 'px">Biggest crowd we played in front of away</div><div class="mono" style="margin-top:22px">at ' + sa.opponent + ', ' + dshort(sa.date) + '</div></div>';
    html = html.replace('data-cropb=".16" style=""', 'data-cropb=".16" style="position:relative"');
  }

  /* ===== 6 best month ===== */
  if (cardId === 'best_month') {
    var bm = c.supporting, mi = MONF.indexOf(bm.month), am = bm.all_months, ms = Object.keys(am).sort(function (a, b) { return MONF.indexOf(a) - MONF.indexOf(b); });
    var mxv = Math.max.apply(null, ms.map(function (k) { return am[k].average; })), bh2 = story ? 300 : 210, bwid = Math.min(120, (W - 2 * M - (ms.length - 1) * 16) / ms.length);
    var bars = ms.map(function (k, i) {
      var hh = Math.max(10, am[k].average / mxv * bh2), x = M + i * (bwid + 16), best = k === bm.month;
      return box(x, Bt - 34 - hh, bwid, hh, best ? th.hi : mix(PAPER, DARK, .2)) +
        '<div class="abs mono" style="left:' + x + 'px;top:' + (Bt - 28) + 'px;color:' + th.fg + ';font-size:21px">' + MON[MONF.indexOf(k)] + '</div>';
    }).join('');
    html = bg() +
      '<div class="abs" style="left:' + (M - 8) + 'px;top:' + R0 + 'px;--num:' + th.hi + '">' + fig(MON[mi], 'mo', 1000, { max: 480 }) + '</div>' +
      '<div class="abs" style="left:' + (M - 4) + 'px;top:' + (R0 + (story ? 580 : 405)) + 'px;--num:' + th.fg + '">' + fig(fmtN(c.headline_number), 'mn', 520, { max: 330 }) + '</div>' +
      '<div class="abs" style="left:640px;top:' + (R0 + (story ? 580 : 405)) + 'px;width:386px;color:' + th.fg + '"><div class="h" style="font-size:44px">per game in ' + bm.month + '</div><div class="mono" style="margin-top:14px">Our busiest month at home, ' + bm.games + ' games</div></div>' + bars;
  }

  /* ===== 7 league rank ===== */
  if (cardId === 'league_rank') {
    var v = c.variant, bigHtml, kick = '', sent = c.copy;
    var pct = (c.copy.match(/up (\d+)%/) || [])[1];
    if (v === 'average_top3') { bigHtml = fig(String(c.headline_number) + '<span style="font-size:.38em;letter-spacing:0;vertical-align:top;position:relative;top:.05em">' + (ord(c.headline_number).replace(/\d+/, '')) + '</span>', 'r', 900, { max: 1100 }); kick = 'Average home crowd, 2026'; }
    else if (v === 'growth_top3') { bigHtml = fig(pct + '%', 'r', 1000, { max: 700 }); kick = 'Biggest rise in average home crowd, ' + ord(c.headline_number) + ' of 16'; kick = c.headline_number === 1 ? 'Biggest rise in average home crowd' : kick; }
    else if (v === 'average_top_half') { bigHtml = fig('Top', 'r', 900, { max: 520 }) + '<div style="height:24px"></div>' + fig('half', 'r', 900, { max: 520 }); kick = 'Average home crowd, 2026'; }
    else if (v === 'growth_top_half') { bigHtml = fig('Top', 'r', 900, { max: 520 }) + '<div style="height:24px"></div>' + fig('half', 'r', 900, { max: 520 }); kick = 'Growth in average home crowd'; }
    else { bigHtml = fig(fmtN(c.headline_number), 'r', 1000, { max: 560 }); kick = 'Supporters at ' + short + ' home games in 2026'; }
    html = bg() +
      '<div class="abs" style="left:' + (M - 8) + 'px;top:' + R0 + 'px;width:900px;color:' + th.fg + '"><div class="mono"><b>' + kick + '</b></div><div class="h" style="font-size:' + (story ? 66 : 54) + 'px;margin-top:20px;font-weight:800">' + sent + '</div></div>' +
      '<div class="abs" data-cropb="' + (v === 'part_of_the_total' ? '0.02' : '0.2') + '" style="left:-24px;bottom:0;--num:' + th.hi + '">' + bigHtml + '</div>';
  }

  /* ===== 8/9 unique ===== */
  if (cardId === 'unique_1' || cardId === 'unique_2') {
    var big = fmtN(c.headline_number), unit = c.headline_unit, sent2 = c.copy, kick2 = '';
    if (unit.charAt(0) === '%') { big = c.headline_number + '%'; unit = unit.slice(1).trim(); }
    if (c.family === 'peak') { big = c.headline_number + 'x'; }
    if (c.family === 'record_avg') {
      var yr = (c.copy.match(/\((\d{4})\/\d\d onwards\)/) || [])[1];
      if (key === 'penybont') { sent2 = 'Even without the Big Bont Bash, 785 a game. Our best season since 2019.'; kick2 = 'Best Cymru Premier average since 2019 (season so far)'; }
      else { sent2 = 'Our best home average since ' + yr + ' (season so far).'; kick2 = 'Best Cymru Premier average since ' + yr + ' (season so far)'; }
      unit = 'a game';
    } else if (c.rank_shown) { kick2 = (c.rank_shown === 1 ? 'Best' : ord(c.rank_shown) + ' best') + ' of the 16 clubs'; if (c.family === 'bankhol' || c.family === 'friday' || c.family === 'holiday') kick2 = (c.rank_shown === 1 ? 'Best' : ord(c.rank_shown) + ' best') + ' in the Cymru Premier'; }
    if (cardId === 'unique_1') {
      var spp = shield(40, R0 + (story ? 420 : 330), 1000);
      html = bg() +
        '<div class="abs t" style="left:' + M + 'px;top:' + R0 + 'px;width:930px;font-size:' + (story ? 48 : 42) + 'px;font-weight:800;letter-spacing:-.02em;line-height:1.12;color:' + th.fg + '">' + sent2 + '</div>' +
        '<div class="L" style="background:' + th.shape + ";clip-path:path('" + spp + "')\"></div>" +
        '<div class="abs" style="left:' + (M + 70) + 'px;top:' + (R0 + (story ? 520 : 440)) + 'px;--num:' + th.acc + '">' + fig(big, 'u', 800, { max: 520 }) + '</div>' +
        '<div class="abs h" style="left:' + (M + 70) + 'px;top:' + (R0 + (story ? 520 : 440) + 400) + 'px;width:760px;font-size:56px;color:' + pick(th.shape) + '">' + cap(unit) + '</div>' +
        (kick2 ? '<div class="abs mono" style="left:' + (M + 70) + 'px;top:' + (R0 + (story ? 520 : 440) + 520) + 'px;width:760px;color:' + pick(th.shape) + '"><b>' + kick2 + '</b></div>' : '');
    } else {
      var split = R0 + (story ? 640 : 520), bx = rectPath(0, split, W, H - split);
      var fg2 = '<div class="abs" style="left:' + (M - 4) + 'px;top:' + (split - (story ? 320 : 262)) + 'px">' + fig(big, 'u', 1000, { max: 380 }) + '</div>';
      html = bg() + box(0, split, W, H - split, th.shape) +
        '<div style="--num:' + th.hi + '">' + knock(fg2, bx, PAPER) + '</div>' +
        '<div class="abs h" style="left:' + M + 'px;top:' + (split + 60) + 'px;width:960px;font-size:' + (story ? 70 : 60) + 'px;color:' + pick(th.shape) + '">' + cap(unit) + '</div>' +
        '<div class="abs t" style="left:' + M + 'px;top:' + (split + (story ? 290 : 230)) + 'px;width:900px;font-size:32px;color:' + pick(th.shape) + '">' + sent2 + '</div>' +
        (kick2 ? '<div class="abs mono" style="left:' + M + 'px;top:' + (R0) + 'px;color:' + th.fg + '"><b>' + kick2 + '</b></div>' : '');
    }
  }

  /* ===== summary ===== */
  if (cardId === 'summary') {
    var rows = [['Supporters at home', C.supporters.headline_number, C.supporters.headline_prefix || ''], ['Biggest crowd', C.biggest_crowd.headline_number, ''], ['Average per home game', C.average.headline_number, ''], ['Watched them home and away', C.watched_everywhere.headline_number, C.watched_everywhere.headline_prefix || '']];
    var colW = story ? 640 : 600, rowH = (Bt - R0) / 4;
    var lines = rows.map(function (r, i) {
      return '<div class="abs" style="left:' + M + 'px;top:' + (R0 + i * rowH) + 'px;width:' + (colW + 40) + 'px;height:' + rowH + 'px;border-top:4px solid ' + th.fg + '"><div class="mono" style="margin-top:14px;color:' + th.fg + '"><b>' + (r[2] ? cap(r[2]) + ' ' : '') + (r[2] ? r[0].toLowerCase() : r[0]) + '</b></div><div style="margin-top:' + (story ? 36 : 22) + 'px;--num:' + th.fg + '">' + fig(fmtN(r[1]), 'r', colW, { max: 300 }) + '</div></div>';
    }).join('');
    html = bg() +
      '<div class="abs" style="left:' + (W + 50) + 'px;top:' + R0 + 'px;transform-origin:0 0;transform:rotate(90deg);--num:' + th.hi + '">' + fig('2026', 'y', Bt - R0 + (story ? 0 : 10), { max: 800 }) + '</div>' + lines;
  }

  container.innerHTML = '';
  var node = document.createElement('div');
  node.className = 'yd-card'; node.style.height = H + 'px'; node.style.width = W + 'px'; node.dataset.club = key; node.dataset.card = cardId;
  node.innerHTML = html + chrome();
  container.appendChild(node);
  var ready = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('900 100px Inter'), document.fonts.load('800 20px Inter'), document.fonts.load('500 20px Inter'), document.fonts.load('500 20px "JetBrains Mono"')]) : Promise.resolve();
  return ready.then(function () { fitAll(node); });
};
})();
