// Proof of Walk combined card (statue + rank + quote), design 2. Hand-written; the single renderer for every
// surface: the card reveal right after a check-in (checkin.js), "Your cards" on /proof-of-walk/, the foil-print order and
// the generic share images (tools/render_combined_cards.mjs runs this same file in headless Chrome).
// Data: /proof-of-walk/card-data.js (built by build.py from statues.json + the 21 sayings). QR: /vendor/qrcode.js
// (MIT, Kazuhiko Arase). Fonts: Inter (site), IBM Plex Serif Medium Italic + IBM Plex Mono (OFL), all self-hosted.
// Layout: 1000 x 1400 units (5:7 = the 2.5 x 3.5 in trim). Print: 1650 x 2250 px = trim 1500 x 2100 at 600 dpi plus
// 1/8 in (75 px) bleed per side; all text and the QR stay inside the 1/8 in safe zone (50 units in from the trim).
// Per-check-in cards (passport-cards; Noah 2026-10-31 4:05 PM ET): every GPS-verified check-in is a full card with the
// same front and back. card.rank = the walker's rank as of that check-in; card.earns = false when the check-in didn't
// earn the rank itself (then the reveal header names the city and the share text says "collected its card").
// Card copy rules (spec §3.3 / Grant): no odds, luck, win, bet, worth, value, prize, "limited edition"; the card and
// the share text never mention the giveaway, tips or sats.
(function () {
  'use strict';
  var W = 1000, H = 1400, ORANGE = '#f7931a';
  var RANKS = { confirmed: 'confirmed', 'genesis-block': 'genesis', genesis: 'genesis', order: 'order', 'grand-high-order': 'order' };
  var V = (document.currentScript && (document.currentScript.src.split('?')[1] || '')) || '';
  // BASE: where the card's data, fonts, art and QR script live. '' on satoshistatues.com; the per-card share page on the
  // API host (/c/PW-XXXX-XXXX) sets window.POW_CARD_BASE = 'https://www.satoshistatues.com' before loading this file.
  var BASE = String(window.POW_CARD_BASE || '').replace(/\/+$/, '');
  var loaded = null, artCache = {};
  function D() { return window.POW_CARD_DATA; }
  function script(src) {
    return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
  }
  function font(fam, url, desc) { try { var f = new FontFace(fam, 'url(' + url + ')', desc); document.fonts.add(f); return f.load().catch(function () {}); } catch (e) { return Promise.resolve(); } }
  var CSS = '.pc{display:block;margin:12px 0}.pc-rank{text-align:center;font-size:.95rem;color:#e6edf3;margin:0 0 8px}.pc-rank strong{color:#f7931a}.pc-stage{max-width:420px;margin:0 auto}.pc-face{display:block;width:100%;height:auto;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.45)}.pc-face[hidden]{display:none}.pc-flip{display:flex;justify-content:center;gap:0;margin:10px auto 4px;width:max-content;border:1px solid #30363d;border-radius:999px;overflow:hidden}.pc-flip button{min-height:40px;padding:6px 18px;border:0;background:#161b22;color:#c9d1d9;font:600 .88rem inherit;font-family:inherit;cursor:pointer}.pc-flip button[aria-pressed=true]{background:#f7931a;color:#0d1117}.pc-share{max-width:420px;margin:10px auto 0;display:grid;gap:8px}.pc-main{width:100%;min-height:48px;font-size:1rem}.pc-fb{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pc-fb .btn{justify-content:center;text-align:center;min-height:44px;font-size:.84rem;padding:8px 6px}.pc-xrow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.pc-xrow .btn{justify-content:center;text-align:center;min-height:48px;font-size:.9rem;padding:8px 6px;white-space:nowrap}.pc-fb2{grid-template-columns:repeat(2,minmax(0,1fr))}.pc .btn.pc-stamp{background:#e7e9ea;color:#0d1117;border-color:#e7e9ea;font-weight:800}.pc .btn.pc-stamp:disabled{opacity:.7;cursor:wait}.pc-stamp-v{color:#1d9bf0;font-weight:900;margin-right:4px}.pc-xmsg{color:#f0883e}@media (max-width:370px){.pc-xrow .btn{font-size:.8rem;padding:8px 4px}}.pc-hint{font-size:.78rem;color:#8b949e;margin:0;text-align:center}.pc-toast{display:block;color:#3fb950;font-weight:600;min-height:1em}.pc button.btn{font-family:inherit;cursor:pointer}.pc .btn.primary{background:#f7931a;color:#0d1117;border-color:#f7931a}.pc-print{max-width:420px;margin:14px auto 0;background:#161b22;border:1px solid #30363d;border-radius:10px;padding:12px 14px}.pc-print h3{font-size:1rem;color:#e6edf3;margin:0 0 4px}.pc-sub{font-size:.84rem;color:#c9d1d9;margin:0 0 8px}.pc-row{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}.pc-row .btn{justify-content:center;text-align:center;min-height:44px;font-size:.84rem}.pc-row .pc-soon{grid-column:1/-1;opacity:.55;cursor:not-allowed;border-style:dashed}.pc-fine{font-size:.74rem;color:#8b949e;margin:6px 0 0}.pc-order{grid-column:1/-1;width:100%;font-weight:800}.pc-ordered{grid-column:1/-1;width:100%;background:#161b22;color:#3fb950;border:1px solid #238636;font-weight:800;opacity:1;cursor:default}.pc-banner{background:#12301c;border:1px solid #238636;color:#3fb950;border-radius:8px;padding:10px 12px;margin:0 0 10px;font-size:.9rem;font-weight:600}.pc-modal{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.62)}.pc-modal[hidden]{display:none}.pc-md{background:#161b22;border:1px solid #30363d;border-radius:12px;max-width:420px;width:100%;padding:18px 16px;color:#e6edf3;box-shadow:0 16px 40px rgba(0,0,0,.5)}.pc-md h3{margin:0 0 8px;font-size:1.05rem;color:#e6edf3}.pc-md p{margin:0 0 8px;font-size:.9rem;color:#c9d1d9;line-height:1.45}.pc-md ul{margin:0 0 12px;padding:0 0 0 1.1em;color:#c9d1d9;font-size:.9rem;line-height:1.45}.pc-md li{margin:0 0 4px}.pc-md .pc-row{margin-top:12px}';
  function load() {
    if (loaded) return loaded;
    if (!document.getElementById('pc-css')) { var st = document.createElement('style'); st.id = 'pc-css'; st.textContent = CSS; document.head.appendChild(st); }
    loaded = Promise.all([
      window.POW_CARD_DATA ? 0 : script(BASE + '/proof-of-walk/card-data.js' + (V ? '?' + V : '')),
      window.qrcode ? 0 : script(BASE + '/vendor/qrcode.js'),
      font('PCInter', BASE + '/fonts/inter-500.woff', { weight: '500' }), font('PCInter', BASE + '/fonts/inter-800.woff', { weight: '800' }),
      font('PCSerif', BASE + '/fonts/plex-serif-500i.woff2', { style: 'italic', weight: '500' }),
      font('PCMono', BASE + '/fonts/plex-mono-500.woff2', { weight: '500' }), font('PCMono', BASE + '/fonts/plex-mono-600.woff2', { weight: '600' }),
    ]);
    return loaded;
  }
  // print: the 1650x2250 print files use the upscaled art (img/cards/art/print/<page>.jpg, 1290x1720 = the print art
  // window at 1.5x); every on-screen card, share and OG image keeps the lighter 1200x1600 art.
  function art(page, print) {
    var key = (print ? 'print/' : '') + page;
    if (!artCache[key]) artCache[key] = new Promise(function (ok) {
      var im = new Image(); im.decoding = 'async'; if (BASE) im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); };
      im.onerror = function () { if (print) art(page).then(ok); else ok(null); };
      im.src = BASE + '/img/cards/art/' + key + '.jpg';
    });
    return artCache[key];
  }
  // ---------- data helpers ----------
  function rankKey(r) { return RANKS[r] || 'confirmed'; }
  function siteOrigin() { return BASE || /(^|\.)satoshistatues\.(com|workers\.dev)$/.test(location.hostname) || location.protocol === 'file:' ? D().site : location.origin; }
  function verifyUrl(code) { return siteOrigin() + '/v/?c=' + encodeURIComponent(code); }
  // Per-card share page (Noah 2026-10-31 4:49 PM ET): every card with a verify code links to its own page on the API host,
  // /c/PW-XXXX-XXXX, whose og:/twitter: tags show that exact card (statue, rank at the check-in, quote and tier). Cards
  // without a code keep the old static page /proof-of-walk/share/<rank>/<statue>/ (those URLs stay unchanged).
  function cardPage(code) { return D().card_page && code ? D().card_page + encodeURIComponent(code) : ''; }
  function shareUrl(card) { var st = D().statues[card.slug]; return cardPage(card.code) || siteOrigin() + '/proof-of-walk/share/' + D().ranks[rankKey(card.rank)].share + '/' + st.page + '/'; }
  // "Post on X" tags (PREVIEW, Noah approved 2026-11-27): always @satoshistatue21, plus the statue's verified official
  // local host from statues.json local_host_x (card-data.js host_x) when there is one. Never a guessed handle.
  var SITE_X = '@satoshistatue21';
  function xTags(text, slug) {
    var st = D() && D().statues[slug], h = st && /^@[A-Za-z0-9_]{1,15}$/.test(st.host_x || '') ? st.host_x : '', out = text;
    if (!/@satoshistatue21\b/i.test(out)) out += ' ' + SITE_X;
    if (h && out.toLowerCase().indexOf(h.toLowerCase()) < 0) out += ' ' + h;
    return out;
  }
  function serialOf(card) { return card && Number.isInteger(Number(card.walker)) && Number(card.walker) >= 1 ? Number(card.walker) : 0; }
  function walkerLine(card) { var n = serialOf(card), st = n && D().statues[card.slug]; return st ? 'Walker #' + n + ' in ' + st.subtitle.split(',')[0] : ''; }
  function shareText(card) {
    var st = D().statues[card.slug], k = rankKey(card.rank), wl = walkerLine(card);
    var tail = wl ? ' · ' + wl : '';
    if (card.earns === false) return xTags('I walked to ' + st.phrase + ' and collected its Proof of Walk card (rank at check-in: ' + D().ranks[k].label + ')' + tail + ' 🟧 #ProofOfWalk #Bitcoin', card.slug);
    var verb = { confirmed: 'got my first Proof of Walk card', genesis: 'earned Genesis Block', order: 'reached Full Node' }[k];
    return xTags('I walked to ' + st.phrase + ' and ' + verb + tail + ' 🟧 #ProofOfWalk #Bitcoin' + (card.code ? '' : ' satoshistatues.com'), card.slug);
  }
  function fileName(card) { return 'proof-of-walk-' + D().statues[card.slug].page + '-' + D().ranks[rankKey(card.rank)].share + (card.earns === false ? '-' + (card.n < 10 ? '0' : '') + card.n : '') + '.png'; }
  var TZ_ABBR = { 'Europe/': { 'GMT+1': 'CET', 'GMT+2': 'CEST' }, 'Asia/Tokyo': { 'GMT+9': 'JST' }, 'Asia/Ho_Chi_Minh': { 'GMT+7': 'ICT' },
    'Asia/Hong_Kong': { 'GMT+8': 'HKT' }, 'America/New_York': { 'GMT-5': 'EST', 'GMT-4': 'EDT' }, 'America/El_Salvador': { 'GMT-6': 'CST' },
    'America/Argentina/Buenos_Aires': { 'GMT-3': 'ART' } };
  // Statue-local date/time (spec §2.10): { day: "31", mon: "Oct", year: "2026", hm: "14:22", tz: "CET" }
  function localParts(iso, tz) {
    var d = new Date(iso), o = {};
    try {
      new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    } catch (e) { tz = 'UTC'; return localParts(iso, 'UTC'); }
    var off = 'UTC';
    try { off = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(d).filter(function (p) { return p.type === 'timeZoneName'; })[0].value; } catch (e) {}
    var key = Object.keys(TZ_ABBR).filter(function (k) { return tz === k || (k.slice(-1) === '/' && tz.indexOf(k) === 0); })[0];
    var ab = key && TZ_ABBR[key][off] || off;
    return { day: o.day, mon: (o.month || '').replace('.', '').slice(0, 3), year: o.year, hm: o.hour + ':' + o.minute, tz: ab };
  }
  // ---------- drawing helpers ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function f(c, w, size, fam) { c.font = (fam === 'PCSerif' ? 'italic ' : '') + w + ' ' + size + 'px ' + fam + ', ' + (fam === 'PCMono' ? 'ui-monospace, Menlo, monospace' : fam === 'PCSerif' ? 'Georgia, serif' : 'Inter, system-ui, sans-serif'); }
  function spaced(c, text, x, y, sp, align) {   // letter-spaced text (canvas letterSpacing isn't everywhere yet)
    var ws = text.split('').map(function (ch) { return c.measureText(ch).width; });
    var tw = ws.reduce(function (a, b) { return a + b; }, 0) + sp * (text.length - 1);
    var sx = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x, ta = c.textAlign; c.textAlign = 'left';
    text.split('').forEach(function (ch, i) { c.fillText(ch, sx, y); sx += ws[i] + sp; }); c.textAlign = ta; return tw;
  }
  function fit(c, text, maxW, size, w, fam, min) { for (; size > (min || 10); size -= 2) { f(c, w, size, fam); if (c.measureText(text).width <= maxW) break; } return size; }
  function wrap(c, text, maxW) {
    var words = String(text).split(' '), lines = [], cur = '';
    words.forEach(function (wd) { var t = cur ? cur + ' ' + wd : wd; if (c.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = wd; } });
    if (cur) lines.push(cur); return lines;
  }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function hsl(h, s, l, a) { return 'hsla(' + Math.round(h * 360) + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; }
  var RAINBOW = ['#ff4d4d', '#ffb84d', '#f9ff4d', '#4dff88', '#4dc3ff', '#a64dff', '#ff4dd2'];
  function rainbow(c, x0, y0, x1, y1, a) { var g = c.createLinearGradient(x0, y0, x1, y1); RAINBOW.concat(RAINBOW[0]).forEach(function (col, i, arr) { g.addColorStop(i / (arr.length - 1), col); }); return g; }
  // Tier finish (spec §3.3): border fill + what goes over the art.
  function tierOf(n) { return n === 21 ? 'Legendary' : n === 20 ? 'Ultra rare' : n >= 17 ? 'Rare' : n >= 11 ? 'Uncommon' : 'Common'; }
  function borderFill(c, card, x, y, w, h) {
    var q = card.n ? D().quotes[card.n - 1] : null, t = card.n ? tierOf(card.n) : 'Generic', hue = q ? q.hue : 0.08, g;
    if (t === 'Generic') { g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#6b3d0a'); g.addColorStop(.5, '#f2a541'); g.addColorStop(1, '#6b3d0a'); return g; }
    if (t === 'Common') { g = c.createLinearGradient(x, y, x + w, y + h); [[0, 28], [.22, 62], [.4, 36], [.6, 70], [.8, 34], [1, 58]].forEach(function (s) { g.addColorStop(s[0], hsl(hue, 38, s[1])); }); return g; }
    if (t === 'Uncommon') { g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, hsl(hue, 65, 32)); g.addColorStop(.45, hsl(hue + .12, 80, 74)); g.addColorStop(.7, hsl(hue, 60, 42)); g.addColorStop(1, hsl(hue + .2, 70, 70)); return g; }
    return rainbow(c, x, y, x + w, y + h);
  }
  function sparkles(c, n, x, y, w, h, count) {
    var r = rng(n * 977 + 13); c.save(); c.fillStyle = '#fff';
    for (var i = 0; i < count; i++) {
      var sx = x + r() * w, sy = y + r() * h, s = 4 + r() * 10; c.globalAlpha = .5 + r() * .5;
      c.beginPath(); c.moveTo(sx, sy - s); c.lineTo(sx + s * .22, sy - s * .22); c.lineTo(sx + s, sy); c.lineTo(sx + s * .22, sy + s * .22);
      c.lineTo(sx, sy + s); c.lineTo(sx - s * .22, sy + s * .22); c.lineTo(sx - s, sy); c.lineTo(sx - s * .22, sy - s * .22); c.closePath(); c.fill();
    }
    c.restore();
  }
  function holo(c, card, x, y, w, h) {   // overlay on the art window
    var t = card.n ? tierOf(card.n) : 'Generic'; if (t === 'Generic' || t === 'Common') return;
    c.save(); c.globalCompositeOperation = 'screen';
    if (t === 'Uncommon') { var g = c.createLinearGradient(x, y + h * .2, x + w, y + h * .7); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.48, 'rgba(255,255,255,0)'); g.addColorStop(.52, 'rgba(255,255,255,.28)'); g.addColorStop(.56, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
    else {
      var a = t === 'Rare' ? .11 : t === 'Ultra rare' ? .15 : .19, bands = t === 'Rare' ? 3 : 5;
      for (var i = 0; i < bands; i++) { c.globalAlpha = a; var ox = x - w + (i / bands) * w * 2.4; c.fillStyle = rainbow(c, ox, y, ox + w * .9, y + h); c.beginPath(); c.moveTo(ox, y); c.lineTo(ox + w * .35, y); c.lineTo(ox + w * .95, y + h); c.lineTo(ox + w * .6, y + h); c.closePath(); c.fill(); }
    }
    c.restore();
    if (t === 'Ultra rare') sparkles(c, card.n, x, y, w, h * .55, 14);
    if (t === 'Legendary') sparkles(c, card.n, x, y, w, h * .6, 24);
  }
  function frame(c, card, print) {
    // outer foil border (to the bleed edge on print) + dark panel + orange circuit frame
    c.fillStyle = borderFill(c, card, 0, 0, W, H);
    if (print) c.fillRect(-50, -50, W + 100, H + 100); else { rr(c, 0, 0, W, H, 36); c.fill(); }
    var t = card.n ? tierOf(card.n) : 'Generic';
    if (t === 'Ultra rare' || t === 'Legendary') {   // ripples
      c.save(); c.globalAlpha = .35; c.strokeStyle = '#fff'; c.lineWidth = 1.5;
      for (var i = -H; i < W + H; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i - H * .6, H); c.stroke(); }
      c.restore();
    }
    c.fillStyle = '#101217'; rr(c, 18, 18, W - 36, H - 36, 24); c.fill();
    if (t === 'Legendary') { c.strokeStyle = rainbow(c, W, 0, 0, H); c.lineWidth = 8; rr(c, 30, 30, W - 60, H - 60, 20); c.stroke();
      c.strokeStyle = '#e8c35a'; c.lineWidth = 3; rr(c, 42, 42, W - 84, H - 84, 16); c.stroke(); }
    c.strokeStyle = 'rgba(247,147,26,.85)'; c.lineWidth = 2.5;
    var m = t === 'Legendary' ? 54 : 44; rr(c, m, m, W - 2 * m, H - 2 * m, 14); c.stroke();
    c.lineWidth = 2; [[m + 14, m + 14, 1, 1], [W - m - 14, m + 14, -1, 1], [m + 14, H - m - 14, 1, -1], [W - m - 14, H - m - 14, -1, -1]].forEach(function (p) {
      c.beginPath(); c.moveTo(p[0], p[1] + p[3] * 70); c.lineTo(p[0], p[1]); c.lineTo(p[0] + p[2] * 70, p[1]); c.stroke();
      c.beginPath(); c.arc(p[0] + p[2] * 70, p[1], 4, 0, 7); c.fillStyle = ORANGE; c.fill();
    });
  }
  function pinGlyph(c, x, y, s) {
    c.save(); c.fillStyle = ORANGE; c.beginPath(); c.arc(x, y, s, Math.PI * .8, Math.PI * 2.2); c.lineTo(x, y + s * 1.7); c.closePath(); c.fill();
    c.fillStyle = '#fff'; f(c, 800, s * 1.15, 'PCInter'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₿', x, y + 2); c.restore();
  }
  function shield(c, k, x, y, w, h) {
    var col = { confirmed: ['#4d74ad', '#26405f'], genesis: ['#3f8a4c', '#1d4a26'], order: ['#7a45ad', '#3a1a57'] }[k];
    var label = D().ranks[k].badge.split(' ');
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    c.beginPath(); c.moveTo(x, y + 18); c.quadraticCurveTo(x + w / 2, y - 10, x + w, y + 18); c.lineTo(x + w, y + h * .58); c.quadraticCurveTo(x + w, y + h * .86, x + w / 2, y + h); c.quadraticCurveTo(x, y + h * .86, x, y + h * .58); c.closePath();
    var g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); c.fillStyle = g; c.fill(); c.restore();
    c.save(); c.strokeStyle = '#e0a94a'; c.lineWidth = 5; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,230,170,.6)';
    c.beginPath(); c.moveTo(x + 10, y + 26); c.quadraticCurveTo(x + w / 2, y + 2, x + w - 10, y + 26); c.stroke(); c.restore();
    var cx = x + w / 2; c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#fff';
    if (k === 'genesis') { c.lineWidth = 13; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(cx - 34, y + 62); c.lineTo(cx - 8, y + 88); c.lineTo(cx + 38, y + 38); c.stroke(); }
    if (k === 'confirmed') { [[-20, 0], [18, -14]].forEach(function (p) { c.beginPath(); c.ellipse(cx + p[0], y + 72 + p[1], 12, 20, 0, 0, 7); c.fill(); [-8, -1, 6].forEach(function (t, i) { c.beginPath(); c.arc(cx + p[0] + t, y + 46 + p[1] - (i === 1 ? 4 : 0), 4.5, 0, 7); c.fill(); }); }); }
    if (k === 'order') { c.fillStyle = '#f2cc60'; c.beginPath(); c.moveTo(cx + 10, y + 30); c.lineTo(cx - 22, y + 72); c.lineTo(cx - 2, y + 72); c.lineTo(cx - 20, y + 112); c.lineTo(cx + 28, y + 60); c.lineTo(cx + 6, y + 60); c.lineTo(cx + 26, y + 30); c.closePath(); c.fill(); }
    c.restore();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    var ty = y + 138, sz = label.length > 2 ? 26 : 30;
    label.forEach(function (wd, i) { fit(c, wd, w - 34, sz, 800, 'PCInter', 16); c.fillText(wd, cx, ty + i * (sz + 4)); });
    if (k === 'genesis') { c.fillStyle = '#e8763a'; for (var r = 0; r < 2; r++) for (var i = 0; i < 3 - r; i++) c.fillRect(cx - 34 + r * 12 + i * 24, y + h - 56 - r * 13, 21, 10); }
  }
  function seal(c, cx, cy, r) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
    var g = c.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, '#f6d27a'); g.addColorStop(.7, '#c98a2c'); g.addColorStop(1, '#8a5a17');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.restore();
    c.strokeStyle = '#5a3a0c'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r - 8, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, r * .52, 0, 7); c.stroke();
    c.fillStyle = '#3d2706'; f(c, 800, r * .2, 'PCInter'); c.textBaseline = 'middle';
    function arcText(text, start, end, rad, inv) {
      var n = text.length, step = (end - start) / (n - 1);
      for (var i = 0; i < n; i++) { var a = start + step * i; c.save(); c.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); c.rotate(a + (inv ? -Math.PI / 2 : Math.PI / 2)); c.textAlign = 'center'; c.fillText(text[i], 0, 0); c.restore(); }
    }
    arcText('GPS VERIFIED', Math.PI * 1.2, Math.PI * 1.8, r * .73, false);
    arcText('PROOF OF WALK', Math.PI * .83, Math.PI * .17, r * .73, true);
    c.fillStyle = '#3d2706'; c.beginPath(); c.arc(cx, cy - r * .1, r * .26, Math.PI * .8, Math.PI * 2.2); c.lineTo(cx, cy + r * .36); c.closePath(); c.fill();
    c.strokeStyle = '#f6d27a'; c.lineWidth = r * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - r * .12, cy - r * .1); c.lineTo(cx - r * .02, cy); c.lineTo(cx + r * .14, cy - r * .2); c.stroke();
  }
  // "Link your X" (PREVIEW, Noah 2026-11-01 11:04 AM ET via Matt): card.x = the walker's linked X handle (no "@"),
  // only when they linked X with X's own sign-in. Then the front and back show "@handle" with a small blue check and
  // a plain blue ✓ "Verified" (Noah 2026-11-01 11:36 AM ET; never X's badge shape). Cards of walkers who didn't link X are drawn exactly as before.
  function xHandle(card) { return card && typeof card.x === 'string' && /^[A-Za-z0-9_]{1,15}$/.test(card.x) ? '@' + card.x : ''; }
  function xCheck(c, x, y, r) {
    // a plain blue tick (like the ✓ character), no circle or badge shape behind it
    c.save(); c.strokeStyle = '#1d9bf0'; c.lineWidth = r * .34; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - r * .45, y + r * .02); c.lineTo(x - r * .1, y + r * .36); c.lineTo(x + r * .48, y - r * .34); c.stroke(); c.restore();
  }
  // the handle pill on the front, between the rank shield and the GPS seal
  function xPill(c, h) {
    var cx = W / 2, y = 1168, ph = 62, maxW = 384;
    var sz = fit(c, h, maxW - 40 - 70, 34, 800, 'PCInter', 18), tw = c.measureText(h).width, pw = Math.min(maxW, tw + 40 + 62);
    c.save(); c.fillStyle = 'rgba(10,12,16,.82)'; rr(c, cx - pw / 2, y, pw, ph, ph / 2); c.fill();
    c.strokeStyle = 'rgba(29,155,240,.9)'; c.lineWidth = 2.5; c.stroke(); c.restore();
    xCheck(c, cx - pw / 2 + 20 + 17, y + ph / 2, 17);
    c.fillStyle = '#fff'; f(c, 800, sz, 'PCInter'); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(h, cx - pw / 2 + 20 + 34 + 12, y + ph / 2 + 1);
    c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.fillStyle = '#8ecdf8'; f(c, 800, 18, 'PCInter'); spaced(c, '✓ VERIFIED', cx, y - 10, 4, 'center');
  }
  // Walker serial (PREVIEW) prints on the BACK only (GPS box line); the front stays clean
  // (Noah 2026-11-27 8:37 AM ET: "I want the front of card as clean as possible").
  // ---------- the two sides ----------
  async function front(c, card, o) {
    var d = D(), st = d.statues[card.slug], k = rankKey(card.rank), im = await art(st.page, o.print);
    frame(c, card, o.print);
    pinGlyph(c, W / 2, 86, 22);
    c.fillStyle = ORANGE; f(c, 800, 28, 'PCInter'); c.textBaseline = 'alphabetic'; spaced(c, 'SATOSHI STATUES', W / 2, 160, 7, 'center');
    c.fillStyle = '#f5f1e6'; var sz = fit(c, st.title, 820, 128, 800, 'PCInter', 60); c.textAlign = 'center'; c.fillText(st.title, W / 2, 160 + sz * .95 + 8);
    f(c, 500, 34, 'PCInter'); fit(c, st.subtitle, 640, 34, 500, 'PCInter', 22); c.fillStyle = '#e6edf3'; var sw = c.measureText(st.subtitle).width; c.fillText(st.subtitle, W / 2, 340);
    c.strokeStyle = 'rgba(247,147,26,.8)'; c.lineWidth = 2; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(W / 2 + s * (sw / 2 + 22), 328); c.lineTo(W / 2 + s * (sw / 2 + 110), 328); c.stroke(); c.beginPath(); c.arc(W / 2 + s * (sw / 2 + 22), 328, 4, 0, 7); c.fillStyle = ORANGE; c.fill(); });
    var ax = 70, ay = 372, aw = 860, ah = 868;
    c.save(); rr(c, ax, ay, aw, ah, 18); c.clip();
    if (im) { var s = Math.max(aw / im.naturalWidth, ah / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; c.drawImage(im, ax + (aw - iw) / 2, ay + ah - ih, iw, ih); }
    else { var gg = c.createLinearGradient(0, ay, 0, ay + ah); gg.addColorStop(0, '#3a2a4a'); gg.addColorStop(1, '#0d1117'); c.fillStyle = gg; c.fillRect(ax, ay, aw, ah); }
    holo(c, card, ax, ay, aw, ah);
    var sh = c.createLinearGradient(0, ay + ah * .62, 0, ay + ah); sh.addColorStop(0, 'rgba(10,12,16,0)'); sh.addColorStop(1, 'rgba(10,12,16,.55)'); c.fillStyle = sh; c.fillRect(ax, ay, aw, ah);
    c.restore();
    c.strokeStyle = 'rgba(247,147,26,.9)'; c.lineWidth = 3; rr(c, ax, ay, aw, ah, 18); c.stroke();
    shield(c, k, 92, 1004, 196, 248);
    seal(c, 812, 1128, 112);
    if (xHandle(card) && !o.generic) xPill(c, xHandle(card));
    c.textAlign = 'center'; c.fillStyle = '#e6edf3'; f(c, 500, 28, 'PCInter');
    if (card.at && !o.generic) { var p = localParts(card.at, st.tz); spaced(c, 'CHECKED IN ' + p.day + ' ' + p.mon.toUpperCase() + ' ' + p.year, W / 2, 1290, 3, 'center'); }
    else spaced(c, 'A REAL WALK TO A REAL STATUE', W / 2, 1290, 3, 'center');
    c.fillStyle = ORANGE; f(c, 800, 32, 'PCInter'); c.fillText('satoshistatues.com', W / 2, 1338);
  }
  async function back(c, card, o) {
    var d = D(), st = d.statues[card.slug], q = d.quotes[(card.n || 1) - 1], t = tierOf(card.n || 1);
    frame(c, card, o.print);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = ORANGE; f(c, 800, 30, 'PCInter'); var hw = spaced(c, 'PROOF OF WALK', W / 2, 118, 6, 'center');
    c.strokeStyle = 'rgba(247,147,26,.8)'; c.lineWidth = 2; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(W / 2 + s * (hw / 2 + 24), 108); c.lineTo(W / 2 + s * (hw / 2 + 150), 108); c.stroke(); });
    // quote: auto-size into the 170..490 box; card 21 in monospace like the raw coinbase text
    var mono = card.n === 21, fam = mono ? 'PCMono' : 'PCSerif', wgt = mono ? 600 : 500, size = mono ? 50 : 72, lines, lh;
    for (; size >= 26; size -= 2) { f(c, wgt, size, fam); lines = wrap(c, mono ? q.q : '“' + q.q + '”', 790); lh = size * 1.22; if (lines.length * lh <= 310) break; }
    c.fillStyle = mono ? '#ffdf80' : '#f2ead8'; var y0 = 170 + (310 - lines.length * lh) / 2 + size * .9;
    lines.forEach(function (l, i) { c.fillText(l, W / 2, y0 + i * lh); });
    c.fillStyle = ORANGE; fit(c, '— ' + q.by, 800, 28, 500, 'PCInter', 18); c.fillText('— ' + q.by, W / 2, 536);
    // card-number box: NN / 21 · TIER + diamonds
    var nn = (card.n < 10 ? '0' : '') + card.n, dia = { Common: 1, Uncommon: 2, Rare: 3, 'Ultra rare': 4, Legendary: 5 }[t];
    f(c, 600, 26, 'PCMono'); var label = nn + ' / 21 · ' + t.toUpperCase(), lw = c.measureText(label).width, bw = lw + 40 + dia * 26 + 24;
    c.strokeStyle = 'rgba(247,147,26,.7)'; c.lineWidth = 2; rr(c, W / 2 - bw / 2, 566, bw, 54, 27); c.stroke();
    c.fillStyle = '#f5f1e6'; c.textAlign = 'left'; c.fillText(label, W / 2 - bw / 2 + 22, 602);
    c.fillStyle = t === 'Common' ? hsl(q.hue, 55, 62) : rainbow(c, 0, 0, W, 0);
    for (var i = 0; i < dia; i++) { var dx = W / 2 - bw / 2 + 22 + lw + 26 + i * 26, dy = 593; c.beginPath(); c.moveTo(dx, dy - 10); c.lineTo(dx + 9, dy); c.lineTo(dx, dy + 10); c.lineTo(dx - 9, dy); c.closePath(); c.fill(); }
    // GPS-verified check-in box
    // with a linked X handle the box gains one line ("✓ @handle · Verified") and the QR tile is 10 units smaller
    var xh = xHandle(card), bh = xh ? 232 : 206, ly = xh ? [690, 734, 776, 816] : [694, 744, 790, 834];
    c.textAlign = 'center'; c.strokeStyle = 'rgba(247,147,26,.9)'; c.lineWidth = 2.5; rr(c, 150, 648, 700, bh, 18); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); c.stroke();
    c.fillStyle = ORANGE; f(c, 800, 26, 'PCInter'); spaced(c, 'GPS-VERIFIED CHECK-IN', W / 2, ly[0], 4, 'center');
    // walker number lives here on the back (never on the front); if the line would shrink below 24, the statue label
    // drops its "Satoshi Statue " prefix so it stays legible ("Tokyo · Walker #1")
    var mk = serialOf(card) && !o.generic ? ' · Walker #' + serialOf(card) : '', lbl = st.label + mk;
    if (mk && fit(c, lbl, 640, 32, 500, 'PCMono', 18) < 24) lbl = st.subtitle.split(',')[0] + mk;
    c.fillStyle = '#f5f1e6'; fit(c, lbl, 640, 32, 500, 'PCMono', 18); c.fillText(lbl, W / 2, ly[1]);
    var p = card.at ? localParts(card.at, st.tz) : null;
    if (o.generic) {   // static share images (one per statue x rank x number): no date, no code; the QR opens the verify page
      f(c, 500, 30, 'PCMono'); fit(c, st.subtitle, 640, 30, 500, 'PCMono', 18); c.fillText(st.subtitle, W / 2, ly[2]);
      fit(c, 'Verify at satoshistatues.com/v', 640, 30, 500, 'PCMono', 18); c.fillText('Verify at satoshistatues.com/v', W / 2, ly[3]);
    } else {
    f(c, 500, 30, 'PCMono'); c.fillText(p ? p.day + ' ' + p.mon + ' ' + p.year + (card.dateOnly ? '' : ' · ' + p.hm + ' ' + p.tz) : 'Date shown on your card', W / 2, ly[2]);   // dateOnly: public share page (date, no time)
    fit(c, 'Verify code: ' + (card.code || 'PW-XXXX-XXXX'), 640, 30, 500, 'PCMono', 18); c.fillText('Verify code: ' + (card.code || 'PW-XXXX-XXXX'), W / 2, ly[3]);
    }
    if (xh) {
      var xt = xh + ' · Verified', xs = fit(c, xt, 560, 30, 800, 'PCInter', 18), xw = c.measureText(xt).width, x0 = W / 2 - (xw + 40) / 2;
      xCheck(c, x0 + 14, 849, 14); c.fillStyle = '#8ecdf8'; c.textAlign = 'left'; c.fillText(xt, x0 + 40, 849 + xs * .36); c.textAlign = 'center';
    }
    // QR (EC level M, 4-module quiet zone) on a light tile: 300 units = 450 px on the print file
    var qx = xh ? 355 : 350, qy = xh ? 896 : 878, qs = xh ? 290 : 300; c.fillStyle = '#f5f1e6'; rr(c, qx, qy, qs, qs, 14); c.fill();
    if (window.qrcode) {
      var qr = window.qrcode(0, 'M'); qr.addData(o.generic ? siteOrigin() + '/v/' : verifyUrl(card.code || 'PW-XXXX-XXXX')); qr.make();
      var n = qr.getModuleCount(), m = qs / (n + 8); c.fillStyle = '#101217';
      for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) if (qr.isDark(r, col)) c.fillRect(qx + (col + 4) * m, qy + (r + 4) * m, m + .3, m + .3);
    }
    c.fillStyle = '#e6edf3'; f(c, 500, 26, 'PCInter'); c.fillText(o.generic ? 'Scan to verify a card' : 'Scan to verify this card', W / 2, 1214);
    c.fillStyle = '#9aa3ad'; f(c, 500, 19, 'PCInter'); wrap(c, d.credit, 820).forEach(function (l, i) { c.fillText(l, W / 2, 1258 + i * 26); });
    if (o.sample) { c.save(); c.translate(W / 2, H / 2); c.rotate(-.5); c.fillStyle = 'rgba(247,147,26,.18)'; f(c, 800, 150, 'PCInter'); c.fillText('SAMPLE', 0, 50); c.restore(); }
  }
  // Render one side. size: 'portrait' (1000x1400), 'hd' (2000x2800), 'print' (1650x2250, 1/8 in bleed),
  // 'tcg' (1630x2220, TCGPrintery Standard 63x88 mm at 600 dpi plus 3 mm bleed), or a number (width).
  async function render(canvas, side, card, o) {
    o = o || {}; await load();
    var print = o.size === 'print', tcg = o.size === 'tcg';
    var scale = print ? 1.5 : tcg ? 1 : o.size === 'hd' ? 2 : typeof o.size === 'number' ? o.size / W : 1;
    canvas.width = tcg ? 1630 : print ? 1650 : Math.round(W * scale);
    canvas.height = tcg ? 2220 : print ? 2250 : Math.round(H * scale);
    var c = canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    if (tcg) { c.translate(71, 71); c.scale(1488 / W, 2078 / H); }
    else { if (print) c.translate(75, 75); c.scale(scale, scale); }
    await (side === 'back' ? back : front)(c, card, { print: print || tcg, generic: o.generic, sample: o.sample });
    return canvas;
  }
  function blob(canvas) { return new Promise(function (ok) { canvas.toBlob(ok, 'image/png'); }); }
  async function png(side, card, o) { return blob(await render(document.createElement('canvas'), side, card, o)); }
  // Generic share image (1200x630): the card front (no date, no code, no quote) over the blurred art.
  async function og(canvas, card) {
    await load(); var d = D(), st = d.statues[card.slug], k = rankKey(card.rank), im = await art(st.page);
    canvas.width = 1200; canvas.height = 630; var c = canvas.getContext('2d');
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, 1200, 630);
    if (im) { c.save(); c.filter = 'blur(26px) brightness(.45)'; c.drawImage(im, -60, -400, 1320, 1760); c.restore(); }
    var fc = await render(document.createElement('canvas'), 'front', { slug: card.slug, rank: card.rank }, { size: 430, generic: true });
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.drawImage(fc, 64, 14, 430, 602); c.restore();
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = ORANGE; f(c, 800, 24, 'PCInter'); spaced(c, 'PROOF OF WALK', 548, 150, 5);
    c.fillStyle = '#fff'; var t1 = d.ranks[k].label; fit(c, t1, 600, 64, 800, 'PCInter', 36); c.fillText(t1, 546, 228);
    var t2 = 'at ' + st.og_place; fit(c, t2, 600, 40, 800, 'PCInter', 26); c.fillStyle = '#f2cc60'; c.fillText(t2, 548, 284);
    c.fillStyle = '#e6edf3'; f(c, 500, 30, 'PCInter'); wrap(c, 'A real walk to a real statue, verified by GPS.', 590).forEach(function (l, i) { c.fillText(l, 548, 352 + i * 40); });
    c.fillStyle = '#c9d1d9'; f(c, 500, 26, 'PCInter'); wrap(c, 'Start your Proof of Walk passport. Free, no sign-up.', 590).forEach(function (l, i) { c.fillText(l, 548, 446 + i * 36); });
    c.fillStyle = ORANGE; f(c, 800, 34, 'PCInter'); c.fillText('satoshistatues.com', 548, 570);
    return canvas;
  }
  // Per-card share image (1200x630) for /c/CODE: that card's front (its tier finish, no date or code) beside its quote,
  // card number + tier and the rank at the check-in. One image per statue x rank x card number, rendered by
  // tools/render_combined_cards.mjs to img/cards/og/card/<rank>/<statue>/NN.<ver>.jpg; the date stays in the page text.
  async function ogCard(canvas, card) {
    await load(); var d = D(), st = d.statues[card.slug], k = rankKey(card.rank), n = card.n, q = d.quotes[n - 1], t = tierOf(n), im = await art(st.page);
    canvas.width = 1200; canvas.height = 630; var c = canvas.getContext('2d');
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, 1200, 630);
    if (im) { c.save(); c.filter = 'blur(26px) brightness(.4)'; c.drawImage(im, -60, -400, 1320, 1760); c.restore(); }
    var fc = await render(document.createElement('canvas'), 'front', { slug: card.slug, rank: card.rank, n: n }, { size: 430, generic: true });
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 30; c.drawImage(fc, 56, 14, 430, 602); c.restore();
    var X = 532, MW = 620; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = ORANGE; f(c, 800, 22, 'PCInter'); spaced(c, 'PROOF OF WALK · GPS-VERIFIED CHECK-IN', X, 78, 3);
    var city = st.subtitle.split(',')[0], t1 = city + ' card'; c.fillStyle = '#fff'; fit(c, t1, MW, 60, 800, 'PCInter', 34); c.fillText(t1, X, 146);
    var t2 = 'Rank at check-in: ' + d.ranks[k].label; c.fillStyle = '#f2cc60'; fit(c, t2, MW, 32, 800, 'PCInter', 22); c.fillText(t2, X, 194);
    var mono = n === 21, fam = mono ? 'PCMono' : 'PCSerif', wgt = mono ? 600 : 500, size = mono ? 30 : 40, lines, lh;
    for (; size >= 20; size -= 2) { f(c, wgt, size, fam); lines = wrap(c, mono ? q.q : '“' + q.q + '”', MW); lh = size * 1.25; if (lines.length * lh <= 200 && lines.length <= 5) break; }
    c.fillStyle = mono ? '#ffdf80' : '#f2ead8'; lines.forEach(function (l, i) { c.fillText(l, X, 252 + size * .9 + i * lh); });
    var by = '— ' + q.by; c.fillStyle = ORANGE; fit(c, by, MW, 22, 500, 'PCInter', 14); c.fillText(by, X, 252 + lines.length * lh + 30);
    var nn = (n < 10 ? '0' : '') + n, dia = { Common: 1, Uncommon: 2, Rare: 3, 'Ultra rare': 4, Legendary: 5 }[t];
    f(c, 600, 24, 'PCMono'); var label = 'No. ' + nn + ' / 21 · ' + t.toUpperCase(), lw = c.measureText(label).width, bw = lw + 36 + dia * 24 + 18, by0 = 500;
    c.strokeStyle = 'rgba(247,147,26,.75)'; c.lineWidth = 2; rr(c, X, by0, bw, 48, 24); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); c.stroke();
    c.fillStyle = '#f5f1e6'; c.fillText(label, X + 20, by0 + 32);
    c.fillStyle = t === 'Common' ? hsl(q.hue, 55, 62) : rainbow(c, X, 0, X + bw, 0);
    for (var i = 0; i < dia; i++) { var dx = X + 20 + lw + 22 + i * 24, dy = by0 + 24; c.beginPath(); c.moveTo(dx, dy - 9); c.lineTo(dx + 8, dy); c.lineTo(dx, dy + 9); c.lineTo(dx - 8, dy); c.closePath(); c.fill(); }
    c.fillStyle = ORANGE; f(c, 800, 30, 'PCInter'); c.fillText('satoshistatues.com', X, 596);
    return canvas;
  }
  // Front + back side by side in one landscape image (Noah 2026-11-20 4:09 PM ET: "It should show the front and back
  // of card"). Used for Share / Save image. The back shows the check-in date only (no time), like the public /c/CODE page.
  // 2170 x 1540: 70 px margin, 50 px gap, both faces at full 1000 x 1400, over the statue art blurred and darkened.
  async function pair(canvas, card) {
    await load(); var st = D().statues[card.slug], im = await art(st.page), M = 70, G = 50;
    canvas.width = M * 2 + W * 2 + G; canvas.height = M * 2 + H; var c = canvas.getContext('2d');
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, canvas.width, canvas.height);
    if (im) { c.save(); c.filter = 'blur(40px) brightness(.38)'; var s = Math.max(canvas.width / im.naturalWidth, canvas.height / im.naturalHeight) * 1.1;
      c.drawImage(im, (canvas.width - im.naturalWidth * s) / 2, (canvas.height - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); c.restore(); }
    var fc = await render(document.createElement('canvas'), 'front', card, { size: 'portrait' });
    var bc = await render(document.createElement('canvas'), 'back', Object.assign({}, card, { dateOnly: true }), { size: 'portrait' });
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; c.shadowOffsetY = 12;
    c.drawImage(fc, M, M); c.drawImage(bc, M + W + G, M); c.restore();
    return canvas;
  }
  async function pngPair(card) { return blob(await pair(document.createElement('canvas'), card)); }
  // Per-card share image with front + back (1200x630) for /c/CODE: one per statue x rank x card number like ogCard,
  // so nothing private: front without date, back without date, code or the card's QR (its QR opens the verify page).
  // Rendered by tools/render_combined_cards.mjs --pair to img/cards/og/card/<rank>/<statue>/NN.<CARD_PAIR_OG_VER>.jpg.
  async function ogPair(canvas, card) {
    await load(); var d = D(), st = d.statues[card.slug], k = rankKey(card.rank), n = card.n, t = tierOf(n), im = await art(st.page);
    canvas.width = 1200; canvas.height = 630; var c = canvas.getContext('2d');
    c.fillStyle = '#0d1117'; c.fillRect(0, 0, 1200, 630);
    if (im) { c.save(); c.filter = 'blur(26px) brightness(.4)'; c.drawImage(im, -60, -400, 1320, 1760); c.restore(); }
    var gc = { slug: card.slug, rank: card.rank, n: n }, CW = 410, CH = 574, Y = 28;
    var fc = await render(document.createElement('canvas'), 'front', gc, { size: CW, generic: true });
    var bc = await render(document.createElement('canvas'), 'back', gc, { size: CW, generic: true });
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 26; c.drawImage(fc, 36, Y, CW, CH); c.drawImage(bc, 36 + CW + 24, Y, CW, CH); c.restore();
    var X = 36 + CW * 2 + 24 + 34, MW = 1200 - X - 30; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = ORANGE; f(c, 800, 18, 'PCInter'); spaced(c, 'PROOF OF WALK', X, 92, 3);
    var city = st.subtitle.split(',')[0]; c.fillStyle = '#fff'; fit(c, city, MW, 46, 800, 'PCInter', 24); c.fillText(city, X, 150);
    c.fillStyle = '#e6edf3'; f(c, 700, 22, 'PCInter'); c.fillText('card', X, 180);
    c.fillStyle = '#c9d1d9'; f(c, 500, 18, 'PCInter'); c.fillText('Rank at check-in', X, 238);
    c.fillStyle = '#f2cc60'; f(c, 800, 24, 'PCInter');
    wrap(c, d.ranks[k].label, MW).forEach(function (l, i) { c.fillText(l, X, 268 + i * 30); });
    var nn = (n < 10 ? '0' : '') + n;
    c.fillStyle = '#c9d1d9'; f(c, 500, 18, 'PCInter'); c.fillText('Card', X, 356);
    c.fillStyle = '#f5f1e6'; f(c, 600, 26, 'PCMono'); c.fillText('No. ' + nn + ' / 21', X, 388);
    c.fillStyle = t === 'Common' ? hsl(d.quotes[n - 1].hue, 55, 62) : rainbow(c, X, 0, X + MW, 0); f(c, 800, 20, 'PCInter'); c.fillText(t.toUpperCase(), X, 418);
    c.fillStyle = '#e6edf3'; f(c, 500, 18, 'PCInter'); wrap(c, 'A real walk to a real statue, verified by GPS.', MW).forEach(function (l, i) { c.fillText(l, X, 476 + i * 24); });
    c.fillStyle = ORANGE; f(c, 800, 20, 'PCInter'); c.fillText('satoshistatues.com', X, 586);
    return canvas;
  }
  // City-free rank share image (1200x630) for the launch rank pages /proof-of-walk/share/<rank>/ (and their old NN
  // links): the rank badge and seal, the rank name and its rule, no statue. img/cards/og/rank/<rank>.<ver>.jpg.
  async function ogRank(canvas, rank) {
    await load(); var d = D(), k = rankKey(rank), r = d.ranks[k];
    canvas.width = 1200; canvas.height = 630; var c = canvas.getContext('2d');
    var g = c.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, '#161b22'); g.addColorStop(1, '#0d1117'); c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
    var rg = c.createRadialGradient(270, 315, 20, 270, 315, 420); rg.addColorStop(0, 'rgba(247,147,26,.22)'); rg.addColorStop(1, 'rgba(247,147,26,0)'); c.fillStyle = rg; c.fillRect(0, 0, 1200, 630);
    c.save(); c.translate(130, 110); c.scale(1.45, 1.45); shield(c, k, 0, 0, 196, 248); c.restore();
    seal(c, 430, 470, 86);
    var X = 600, MW = 540; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = ORANGE; f(c, 800, 26, 'PCInter'); spaced(c, 'PROOF OF WALK', X, 150, 6);
    c.fillStyle = '#fff'; fit(c, r.label, MW, 76, 800, 'PCInter', 40); c.fillText(r.label, X, 240);
    c.fillStyle = '#f2cc60'; f(c, 800, 32, 'PCInter'); wrap(c, r.rule || '', MW).forEach(function (l, i) { c.fillText(l, X, 300 + i * 42); });
    c.fillStyle = '#e6edf3'; f(c, 500, 28, 'PCInter'); wrap(c, 'Walk to a Satoshi statue, tap “Check in here” and collect that city’s card. Free, no sign-up.', MW).forEach(function (l, i) { c.fillText(l, X, 410 + i * 38); });
    c.fillStyle = ORANGE; f(c, 800, 34, 'PCInter'); c.fillText('satoshistatues.com', X, 570);
    return canvas;
  }
  // ---------- UI: card view with flip, Share (Web Share API Level 2 + fallbacks) and Order 1-of-1 Foil Card ----------
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); };
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function toast(el, msg) { var t = el.querySelector('.pc-toast'); if (!t) return; t.textContent = msg; clearTimeout(t._t); t._t = setTimeout(function () { t.textContent = ''; }, 2200); }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px'; document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); return Promise.resolve(ok);
  }
  function analytics(method) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'pow-share-' + method, title: 'Proof of Walk share: ' + method, event: true }); } catch (e) {} }
  // ---------- "Stamp your @handle": the existing Link your X flow (POST /api/x/start -> X sign-in -> Worker callback ->
  // /proof-of-walk/?xt=...#xlink, where the passport page finishes the link). Before leaving, remember which card was open
  // (sessionStorage satoshiXReturnCard) so the passport page reopens that card, now printed with the verified @handle.
  var STAMP_KEY = 'satoshiXReturnCard', XMODE = 'satoshiXMode';
  function stampDevice() { try { return localStorage.getItem('satoshiDevice.v1') || ''; } catch (e) { return ''; } }
  function stampHandle(btn, card, el) {
    var dev = stampDevice(), api = window.SS_API || '', msg = function (t) { var m = el.querySelector('.pc-xmsg'); if (m) m.textContent = t; };
    if (!dev || !window.fetch) { msg('Couldn’t open X here. Try from your passport page.'); return; }
    var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Opening X…'; msg('');
    try { sessionStorage.setItem(STAMP_KEY, JSON.stringify({ slug: card.slug, from: location.pathname, at: Date.now() })); sessionStorage.setItem(XMODE, 'link'); } catch (e) {}
    fetch(api + '/api/x/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device_id: dev }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.ok && j.url) { location.href = j.url; return; }
        btn.disabled = false; btn.innerHTML = label; msg((j && j.message) || 'Couldn’t open X. Please try again.');
        try { sessionStorage.removeItem(STAMP_KEY); } catch (e) {}
      }).catch(function () { btn.disabled = false; btn.innerHTML = label; msg('Couldn’t reach the server. Please try again.'); try { sessionStorage.removeItem(STAMP_KEY); } catch (e) {} });
  }
  // Print finish by card number (Noah 2026-11-28): holographic foil for cards 17-21 (Rare, Ultra rare, Legendary);
  // cards 1-16 (Common, Uncommon) print on standard card stock without foil. Same $21 shipped. The Worker (src/print.js printFinish) mirrors this.
  function isFoil(card) { return Number(card && card.n) >= 17; }
  function kindOf(card) { return isFoil(card) ? 'Foil Card' : 'Printed Card'; }
  function printedAs(card) { return isFoil(card) ? 'foil print' : 'printed card'; }
  function orderBtnHtml(card, opt) {
    if (!card.code || !stampDevice() || (opt && opt.noOrder)) return '';
    return '<button class="btn primary pc-order" type="button" data-pc="order">Order 1-of-1 ' + kindOf(card) + ' · $21 shipped</button>';
  }
  function markOrdered(el, card) {
    var row = el.querySelector('[id^="pc-order-row-"]'); if (!row) return;
    row.innerHTML = '<button class="btn pc-ordered" type="button" disabled aria-disabled="true">1-of-1 ' + kindOf(card) + ' Ordered ✓</button>';
  }
  function showPrintBanner(el, msg) {
    var sec = el.querySelector('.pc-print'); if (!sec || el.querySelector('.pc-banner')) return;
    var b = document.createElement('p'); b.className = 'pc-banner'; b.setAttribute('role', 'status'); b.textContent = msg;
    sec.insertBefore(b, sec.firstChild);
  }
  function orderedParam() {
    try { return new URLSearchParams(location.search).get('print_ordered') || ''; } catch (e) { return ''; }
  }
  function closePrintModal() { var m = document.getElementById('pc-print-modal'); if (m) m.remove(); }
  function openPrintModal(card, el) {
    closePrintModal();
    var d = D(), st = d.statues[card.slug], city = st ? st.subtitle.split(',')[0] : '', n = serialOf(card);
    var bits = [];
    if (n) bits.push('Walker #' + n + (city ? ' in ' + city : ''));
    if (xHandle(card)) bits.push(xHandle(card) + ' with a blue ✓ Verified');
    bits.push('the /v/ QR on the back');
    var of = bits.join(', ');
    var modal = document.createElement('div');
    modal.id = 'pc-print-modal'; modal.className = 'pc-modal'; modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'pc-md-h');
    modal.innerHTML = '<div class="pc-md"><h3 id="pc-md-h">Order a commemorative ' + printedAs(card) + '</h3>' +
      '<p>' + (isFoil(card) ? 'A standard 2.5″ × 3.5″ holographic foil trading card.' : 'A standard 2.5″ × 3.5″ trading card printed on regular card stock, without foil.') + ' This is a strict 1-of-1 print of your exact card' +
      (of ? ' (' + esc(of) + ')' : '') + '.</p>' +
      '<ul><li>$21 shipped worldwide.</li>' +
      '<li>Printed in weekly batches. Ships in about 1–2 weeks.</li>' +
      '<li>Optional commemorative keepsake of the card you already earned. Ordering does not change your rank or your card.</li></ul>' +
      '<div class="pc-row"><button class="btn" type="button" data-pc="md-cancel">Cancel</button>' +
      '<button class="btn primary" type="button" data-pc="md-go">Continue to checkout</button></div></div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (ev) { if (ev.target === modal) closePrintModal(); });
    modal.querySelector('[data-pc="md-cancel"]').addEventListener('click', closePrintModal);
    modal.querySelector('[data-pc="md-go"]').addEventListener('click', function () { startPrintCheckout(card, el, modal.querySelector('[data-pc="md-go"]')); });
    modal.querySelector('[data-pc="md-go"]').focus();
  }
  function startPrintCheckout(card, el, btn) {
    var dev = stampDevice(), api = window.SS_API || '', idle = btn && btn.textContent;
    if (!dev || !window.fetch || !api) { toast(el, 'Couldn’t start checkout on this device.'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Opening checkout…'; }
    var success = location.origin + '/proof-of-walk/?print_ordered=' + encodeURIComponent(card.code);
    var cancel = location.origin + (location.pathname || '/') + (location.search || '');
    fetch(api + '/api/pow/print/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: dev, card_id: card.code, success_url: success, cancel_url: cancel }) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (x) {
        if (x.j && x.j.ok && x.j.checkout_url) { location.href = x.j.checkout_url; return; }
        if (btn) { btn.disabled = false; btn.textContent = idle; }
        if (x.j && x.j.error === 'already_ordered') { closePrintModal(); markOrdered(el, card); toast(el, 'A print of this card has already been ordered.'); return; }
        toast(el, (x.j && x.j.message) || 'Couldn’t start checkout. Please try again.');
      })
      .catch(function () { if (btn) { btn.disabled = false; btn.textContent = idle; } toast(el, 'Couldn’t reach the server. Please try again.'); });
  }
  function refreshOrderState(el, card, opt) {
    if (!card.code || !stampDevice() || (opt && opt.noOrder)) return;
    var returned = orderedParam() && orderedParam().toUpperCase() === String(card.code).toUpperCase();
    var confirmed = 'Your commemorative ' + printedAs(card) + ' is confirmed. It’s a 1-of-1 keepsake of this card, $21 shipped, and goes out in the next weekly batch.';
    if (returned) { markOrdered(el, card); showPrintBanner(el, confirmed); }
    var api = window.SS_API || ''; if (!api || !window.fetch) return;
    fetch(api + '/api/pow/print/status?card_id=' + encodeURIComponent(card.code))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ordered) { markOrdered(el, card); if (returned) showPrintBanner(el, confirmed); }
      }).catch(function () {});
  }
    async function mount(el, card, opt) {
    opt = opt || {}; await load(); var d = D(); if (!d.statues[card.slug]) { el.hidden = true; return; }
    var k = rankKey(card.rank), url = shareUrl(card), text = shareText(card), name = fileName(card);
    el.classList.add('pc');
    var city = esc(d.statues[card.slug].subtitle.split(',')[0]);
    // "Stamp your @handle" (PREVIEW, Noah via Matt 2026-11-27): next to Post on X, only for a real card (verify code) of a
    // walker who hasn't linked X yet; hidden once linked (card.x set) or when the host page opts out (opt.noStamp).
    var stampable = !xHandle(card) && !opt.noStamp && !!card.code && !!stampDevice();
    var xBtn = '<a class="btn" data-pc="x" href="' + esc('https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url)) + '" target="_blank" rel="noopener noreferrer">Post on X</a>';
    var saveBtn = '<a class="btn" data-pc="save" href="#" download="' + esc(name) + '">⬇️ Save image</a>', copyBtn = '<button class="btn" type="button" data-pc="copy">🔗 Copy link</button>';
    el.innerHTML = '<p class="pc-rank">' + (card.earns === false ? '🗺️ <strong>' + city + ' card ✓</strong> · ' + d.ranks[k].emoji + ' ' + esc(d.ranks[k].label)
      : d.ranks[k].emoji + ' <strong>' + esc(d.ranks[k].label) + ' ✓</strong> · ' + esc(d.statues[card.slug].label)) + '</p><div class="pc-stage"><canvas class="pc-face" data-side="front" role="img" aria-label="Your ' + esc(d.ranks[k].label) + ' card, front: ' + esc(d.statues[card.slug].label) + (xHandle(card) ? ', ' + esc(xHandle(card)) + ', verified' : '') + '"></canvas>' +
      '<canvas class="pc-face" data-side="back" hidden role="img" aria-label="Your card, back: card ' + card.n + ' of 21, verify code ' + esc(card.code || '') + '"></canvas></div>' +
      '<div class="pc-flip" role="group" aria-label="Card side"><button type="button" data-flip="front" aria-pressed="true">Front</button><button type="button" data-flip="back" aria-pressed="false">Back</button></div>' +
      '<div class="pc-share"><button class="btn primary pc-main" type="button" data-pc="share">📤 Share</button>' +
      (stampable ? '<div class="pc-xrow">' + xBtn + '<button class="btn pc-stamp" type="button" data-pc="stamp" aria-describedby="pc-stamp-why"><span class="pc-stamp-v" aria-hidden="true">✓</span>Stamp your @handle</button></div>' +
        '<div class="pc-fb pc-fb2">' + saveBtn + copyBtn + '</div>' +
        '<p class="pc-hint" id="pc-stamp-why">Sign in on X to print your @handle on this card with a blue ✓ Verified. Optional. We only read your handle; we never post. <span class="pc-xmsg" role="status" aria-live="polite"></span></p>'
      : '<div class="pc-fb">' + xBtn + saveBtn + copyBtn + '</div>') +
      (walkerLine(card) ? '<p class="pc-hint" style="color:#f7931a;font-weight:700">🚶 ' + esc(walkerLine(card)) + '</p>' : '') +
      '<p class="pc-hint">Your card shows your check-in date' + (xHandle(card) ? ', verify code and your ' + esc(xHandle(card)) + ' with a blue ✓ Verified' : ' and verify code') + '. <span class="pc-toast" role="status" aria-live="polite"></span></p></div>' +
      '<section class="pc-print" aria-label="Card print">' +
      '<div class="pc-row" id="pc-order-row-' + k + '">' + orderBtnHtml(card, opt) + '</div>' +
      (d.print_note ? '<p class="pc-fine">' + esc(d.print_note) + '</p>' : '') + '<p class="pc-fine">' + esc(d.not_affiliated) + '</p></section>';
    var faces = el.querySelectorAll('.pc-face');
    await Promise.all([render(faces[0], 'front', card, { size: 'portrait' }), render(faces[1], 'back', card, { size: 'portrait' })]);
    el.querySelectorAll('[data-flip]').forEach(function (b) {
      b.addEventListener('click', function () { var s = b.getAttribute('data-flip'); faces[0].hidden = s !== 'front'; faces[1].hidden = s !== 'back';
        el.querySelectorAll('[data-flip]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
    });
    // Pre-render the PNG now so navigator.share runs inside the tap's user activation (iOS drops it after a slow fetch).
    // Share / Save image: front and back side by side (Noah 2026-11-20). DIY print-file buttons removed (Noah 2026-11-27: foil order replaces them). High-res render() / png() stay for the TCGPrintery batch script.
    var fileBlob = await pngPair(card), file = null, blobUrl = URL.createObjectURL(fileBlob);
    try { file = new File([fileBlob], name, { type: 'image/png' }); } catch (e) {}
    var save = el.querySelector('[data-pc="save"]'); save.href = blobUrl;
    save.addEventListener('click', function (ev) { analytics('save'); if (IOS) { ev.preventDefault(); var w = window.open(blobUrl, '_blank'); if (!w) location.href = blobUrl; toast(el, 'Press and hold the image to save it.'); } });
    el.querySelector('[data-pc="x"]').addEventListener('click', function () { analytics('x-intent'); });
    var sb = el.querySelector('[data-pc="stamp"]'); if (sb) sb.addEventListener('click', function () { analytics('x-stamp'); stampHandle(sb, card, el); });
    el.querySelector('[data-pc="copy"]').addEventListener('click', function () { analytics('copy'); copy(url).then(function (ok) { toast(el, ok ? 'Link copied' : url); }); });
    el.querySelector('[data-pc="share"]').addEventListener('click', function () {
      var p = null;
      try {
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) { p = navigator.share({ files: [file], text: text + ' ' + url, title: 'Proof of Walk' }).then(function () { analytics('shared-file'); }); }
        else if (navigator.share) { p = navigator.share({ text: text, url: url, title: 'Proof of Walk' }).then(function () { analytics('shared-link'); }); }
      } catch (e) { p = Promise.reject(e); }
      if (!p) { el.classList.add('pc-nofile'); toast(el, 'Sharing isn’t available in this browser. Use the buttons below.'); return; }
      p.catch(function (e) { if (!e || e.name !== 'AbortError') { el.classList.add('pc-nofile'); toast(el, 'Use the buttons below to share.'); } });
    });
    var ob = el.querySelector('[data-pc="order"]');
    if (ob) ob.addEventListener('click', function () { analytics('print-order'); openPrintModal(card, el); });
    refreshOrderState(el, card, opt);
    return el;
  }
  window.PowCard = { load: load, render: render, png: png, og: og, ogCard: ogCard, ogPair: ogPair, pair: pair, pngPair: pngPair, ogRank: ogRank, mount: mount, cardPage: cardPage, shareUrl: shareUrl, shareText: shareText, xTags: xTags, walkerLine: walkerLine, localParts: localParts, rankKey: rankKey };
})();
