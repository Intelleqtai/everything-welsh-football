/* Render gate: opens the REAL 2026 Full Time page in headless Chrome, renders every card of every club in every style
   through the page's own code (iframe + ydExport), and fails on bad text, missing display strings, overflow or wrong PNG size.
   Usage: node render_gate.js [siteDir] [outDir]   (run via render_gate.sh for the shared Chrome lock) */
const fs = require('fs'), path = require('path'), http = require('http');
const puppeteer = require(process.env.PUPPETEER_PATH || path.join(process.env.HOME, 'Penybont_Socials/_engine/node_modules/puppeteer-core'));
const SITE = path.resolve(process.argv[2] || path.join(__dirname, '../../_site'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, 'gate-out'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = +(process.env.GATE_PORT || 2599), BASE = `http://localhost:${PORT}/2026-full-time/`;
const STYLES = ['matchday', 'stadium', 'terrace'];
const review = JSON.parse(fs.readFileSync(path.join(SITE, '2026-full-time/review.json')));
const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, p); if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const FIELDS = ['value', 'prefix', 'label', 'comparison', 'note', 'home_value', 'away_value', 'home_prefix', 'away_prefix']; /* must always be printed */
/* prose fields: kits choose which of these to print, but at least one must appear */
const PROSE = ['unit', 'sentence', 'detail', 'label'];
const allowedFor = club => { const set = new Set(); (JSON.stringify(club).match(/\d[\d,]*(?:\.\d+)?/g) || []).forEach(t => { const n = t.replace(/,/g, ''); const v = parseFloat(n); set.add(n); set.add(String(v)); if (n.includes('.')) { set.add(String(Math.round(v))); set.add(String(Math.floor(v))); set.add(String(Math.ceil(v))); } }); (JSON.stringify(review.league || {}).match(/\d[\d,]*(?:\.\d+)?/g) || []).forEach(t => { const n = t.replace(/,/g, ''); set.add(n); set.add(String(parseFloat(n))); }); return [...set]; };
const BAD = /undefined|NaN|null|\[object|\u2014/i;

async function inFrame(pg, i, want, H, allowed) {
  return pg.evaluate(async (i, want, H, FIELDS, PROSE, allowed) => {
    const fr = document.querySelectorAll('.frame')[i]; fr.scrollIntoView();
    const f = fr.querySelector('iframe');
    for (let t = 0; t < 150 && !(f.contentWindow && f.contentWindow.ydExport); t++) await new Promise(r => setTimeout(r, 200));
    const w = f.contentWindow; if (!w || !w.ydExport) return { fatal: 'no export fn' };
    let blob; try { blob = await w.ydExport(); } catch (e) { return { fatal: 'export failed ' + e }; }
    const doc = f.contentDocument, node = doc.getElementById('root').firstElementChild, nr = node.getBoundingClientRect();
    const norm = s => String(s).toLowerCase().replace(/\s+/g, '');
    const text = node.innerText || '', ntext = norm(text);
    const missing = [];
    FIELDS.forEach(k => { const v = want[k]; if (v == null || v === '') return; if (ntext.includes(norm(v))) return;
      /* a comparison may be restyled (1.8 times -> 1.8x, up 84% -> +84%): accept when its numbers and key words are all printed */
      if (k === 'comparison') { const lt = text.toLowerCase(), nums = String(v).match(/\d+(?:\.\d+)?/g) || [], words = (String(v).toLowerCase().match(/[a-z]+/g) || []).filter(x => !['times', 'up', 'on', 'x'].includes(x));
        if (nums.every(n => lt.includes(n)) && words.every(x => lt.includes(x))) return; }
      missing.push(k + ': ' + v); });
    const prose = PROSE.filter(k => want[k]); if (!want.__summary && prose.length && !prose.some(k => ntext.includes(norm(want[k])))) missing.push('none of ' + prose.join('/') + ' shown');
    /* every number printed must come from this club's data (stale or invented figures fail) */
    const okNum = new Set(allowed), strayNums = [];
    (text.match(/\d[\d,]*(?:\.\d+)?/g) || []).forEach(t => { const n = t.replace(/,/g, ''); const v = parseFloat(n); if (okNum.has(n) || okNum.has(String(v)) || (Number.isInteger(v) && v <= 40 && !t.includes(',')) || (v >= 2019 && v <= 2027 && Number.isInteger(v))) return; strayNums.push(t); });
    /* overflow: the smallest element containing each shown display string must sit inside the card */
    const over = [];
    FIELDS.forEach(k => {
      const v = want[k]; if (v == null || v === '' || !ntext.includes(norm(v))) return;
      let best = null; node.querySelectorAll('*').forEach(e => { if (norm(e.innerText || '').includes(norm(v)) && (!best || (e.innerText || '').length < (best.innerText || '').length)) best = e; });
      if (!best) return; const r = best.getBoundingClientRect();
      if (getComputedStyle(best).transform !== 'none' || (best.parentElement && getComputedStyle(best.parentElement).transform !== 'none')) return; /* rotated stickers: bounding box is not the glyph box */
      const big = parseFloat(getComputedStyle(best).fontSize) >= 200 || r.height >= 200; /* giant numerals are deliberately cropped by the frame: bottom bleed allowed, sides must stay in */
      if (r.width && (r.left < nr.left - (big ? 30 : 2) || r.right > nr.right + (big ? 30 : 2) || r.top < nr.top - 2 || (!big && r.bottom > nr.bottom + 2))) over.push(k + ' L' + Math.round(r.left - nr.left) + ' R' + Math.round(r.right - nr.left) + ' T' + Math.round(r.top - nr.top) + ' B' + Math.round(r.bottom - nr.top));
    });
    const buf = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let j = 0; j < buf.length; j += 8192) s += String.fromCharCode.apply(null, buf.subarray(j, j + 8192));
    const img = new Image(); img.src = URL.createObjectURL(blob); await img.decode();
    return { text, missing, over, strayNums, w: img.naturalWidth, h: img.naturalHeight, nw: Math.round(nr.width), nh: Math.round(nr.height), b64: btoa(s) };
  }, i, want, H, FIELDS, PROSE, allowed);
}

(async () => {
  await new Promise(r => server.listen(PORT, r));
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: path.join(OUT, '.prof'), args: ['--no-sandbox', '--headless=new'] });
  const pg = await browser.newPage(); await pg.setViewport({ width: 1280, height: 900 });
  const consoleErrs = []; pg.on('console', m => { if (m.type() === 'error') consoleErrs.push(m.text()); }); pg.on('pageerror', e => consoleErrs.push('PAGEERR ' + e.message));
  let checked = 0; const fails = [];
  const fail = (...a) => { fails.push(a.join(' ')); console.log('FAIL', a.join(' ')); };
  for (const style of STYLES) {
    const dir = path.join(OUT, 'final', style); fs.mkdirSync(dir, { recursive: true });
    for (const club of review.clubs) {
      const ids = club.cards.map(k => k.id).filter(i => i !== 'summary').concat(['summary']);
      for (const fmt of ['feed', 'story']) {
        const only = fmt === 'story' ? ['supporters', 'summary'] : ids;
        await pg.goto(`${BASE}?club=${slug(club.short)}&style=${style}&fmt=${fmt}`, { waitUntil: 'load' });
        await pg.waitForSelector('.frame');
        for (const id of only) {
          const i = ids.indexOf(id), card = club.cards.find(k => k.id === id), label = `${style}/${club.short}/${id}/${fmt}`;
          if (i < 0) { fail(label, 'card missing from page order'); continue; }
          const H = fmt === 'story' ? 1920 : 1350;
          const r = await inFrame(pg, i, Object.assign({ __summary: id === 'summary' }, card.display || {}), H, allowedFor(club)); checked++;
          if (r.fatal) { fail(label, r.fatal); continue; }
          if (r.w !== 1080 || r.h !== H) fail(label, `PNG ${r.w}x${r.h}`);
          if (r.nw !== 1080 || r.nh !== H) fail(label, `node ${r.nw}x${r.nh}`);
          const bad = r.text.match(BAD); if (bad) fail(label, 'bad text "' + bad[0] + '" in: ' + r.text.replace(/\s+/g, ' ').slice(0, 200));
          if (r.missing.length) fail(label, 'display not shown: ' + r.missing.join(' | '));
          if (r.strayNums.length) fail(label, 'number not in data: ' + r.strayNums.join(' '));
          if (r.over.length) fail(label, 'overflow: ' + r.over.join(' | '));
          const nn = String(i + 1).padStart(2, '0');
          fs.writeFileSync(path.join(dir, `${slug(club.short)}_${nn}_${id}${fmt === 'story' ? '_story' : ''}.png`), Buffer.from(r.b64, 'base64'));
        }
      }
    }
    console.log('done style', style, 'checked so far', checked, 'fails', fails.length);
  }
  if (consoleErrs.length) fail('console errors:', JSON.stringify(consoleErrs.slice(0, 5)));
  fs.writeFileSync(path.join(OUT, 'gate-result.json'), JSON.stringify({ checked, failures: fails }, null, 1));
  console.log(`GATE ${fails.length ? 'FAILED' : 'PASSED'}: ${checked} cards checked, ${fails.length} failures`);
  await browser.close(); server.close();
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); try { server.close(); } catch (x) {} process.exit(2); });
