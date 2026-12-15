/* Belajar QA: kaunter pelawat gaya TV lama (pixel art), untuk homepage.
   - Kiraan dari BQA.visitors() dalam main.js (Abacus, sekali bagi setiap browser).
   - Mula-mula skrin "semut" (static), lepas tu nombor naik sampai jumlah sebenar.
   - Kalau servis kaunter tak dapat dicapai: skrin tunjuk "NO SIGNAL".
   - prefers-reduced-motion: terus tunjuk nombor, tanpa animasi. */
(function () {
  'use strict';
  var BQA = window.BQA || {};
  var el = document.querySelector('[data-visitors]');
  if (!el) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Grid 80 x 62 unit (1 unit = 1 "pixel" besar) */
  var W = 80, H = 62;
  var SCR = { x: 8, y: 16, w: 53, h: 32 };   // kaca skrin
  var GLOW = '#8DF0B0';

  /* Font pixel 3x5 */
  var F = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '001', '010', '010'], '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'], '-': ['000', '000', '111', '000', '000'], ' ': ['000', '000', '000', '000', '000'],
    'N': ['111', '101', '101', '101', '101'], 'O': ['111', '101', '101', '101', '111'], 'S': ['111', '100', '111', '001', '111'],
    'I': ['111', '010', '010', '010', '111'], 'G': ['111', '100', '101', '101', '111'], 'A': ['111', '101', '111', '101', '101'],
    'L': ['100', '100', '100', '100', '111']
  };

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function px(g, x, y, w, h, fill, op) {
    var a = { x: x, y: y, width: w || 1, height: h || 1, fill: fill };
    if (op != null) a.opacity = op;
    return node('rect', a, g);
  }

  /* ---------- lukis TV ---------- */
  var svg = node('svg', { viewBox: '0 0 ' + W + ' ' + H, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true', focusable: 'false' });
  var defs = node('defs', {}, svg);
  var f = node('filter', { id: 'tv-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  node('feGaussianBlur', { stdDeviation: '0.7', result: 'b' }, f);
  var m = node('feMerge', {}, f);
  node('feMergeNode', { in: 'b' }, m); node('feMergeNode', { in: 'SourceGraphic' }, m);

  var g = node('g', {}, svg);
  var INK = '#2A120E', RED = '#D8432F', RED_HI = '#F0694F', RED_LO = '#A82E20';
  var WOOD = '#B07A43', WOOD_LO = '#7A4E26', CREAM = '#E9D7B5', DARK = '#2B211C';

  // antena (telinga arnab)
  var ANT = '#8E8279';
  for (var i = 0; i < 9; i++) { px(g, 31 - i, 9 - i, 1, 1, ANT); px(g, 48 + i, 9 - i, 1, 1, ANT); }
  px(g, 21, 0, 2, 2, '#D9D2C5'); px(g, 57, 0, 2, 2, '#D9D2C5');
  px(g, 35, 7, 10, 1, INK); px(g, 34, 8, 12, 2, INK); px(g, 36, 8, 8, 1, '#5A4A40');

  // badan merah, bucu "bulat" ikut pixel
  px(g, 4, 10, 72, 1, INK); px(g, 4, 53, 72, 1, INK);
  px(g, 2, 12, 1, 40, INK); px(g, 77, 12, 1, 40, INK);
  px(g, 3, 11, 1, 1, INK); px(g, 76, 11, 1, 1, INK); px(g, 3, 52, 1, 1, INK); px(g, 76, 52, 1, 1, INK);
  px(g, 4, 11, 72, 42, RED); px(g, 3, 12, 74, 40, RED);
  px(g, 4, 11, 72, 1, RED_HI); px(g, 3, 12, 1, 38, RED_HI);          // cahaya atas/kiri
  px(g, 4, 52, 72, 1, RED_LO); px(g, 76, 13, 1, 39, RED_LO);         // bayang bawah/kanan

  // panel kayu dalam
  px(g, 5, 13, 70, 38, WOOD_LO); px(g, 6, 14, 68, 36, WOOD);
  for (var r = 16; r < 50; r += 4) px(g, 63, r, 10, 1, WOOD_LO, 0.35);  // urat kayu panel kanan

  // bingkai skrin + kaca
  px(g, 7, 15, 55, 34, CREAM); px(g, 8, 16, 53, 32, DARK);
  var glass = node('g', {}, g);
  px(glass, 9, 16, 51, 32, '#14241B'); px(glass, 8, 17, 53, 30, '#14241B');
  px(glass, 18, 22, 33, 20, '#1A3024', 0.9);                        // tengah skrin lebih terang
  // kesan kaca (silau)
  px(glass, 11, 19, 6, 1, '#FFFFFF', 0.10); px(glass, 11, 20, 1, 4, '#FFFFFF', 0.10); px(glass, 12, 20, 3, 1, '#FFFFFF', 0.06);

  var screen = node('g', {}, g);           // nombor / static
  var lines = node('g', { opacity: '0.22' }, g);
  for (var y = SCR.y; y < SCR.y + SCR.h; y += 2) px(lines, SCR.x, y, SCR.w, 1, '#000');

  // panel kanan: tombol, butang, speaker
  var K = [[66, 17, 4], [65, 18, 6], [65, 19, 6], [65, 20, 6], [65, 21, 6], [66, 22, 4]];
  K.forEach(function (k) { px(g, k[0], k[1], k[2], 1, INK); });
  px(g, 66, 18, 4, 4, CREAM); px(g, 67, 19, 2, 2, '#C9A27A'); px(g, 67, 18, 1, 1, '#FFFFFF', 0.7);
  px(g, 65, 25, 2, 2, INK); px(g, 69, 25, 2, 2, INK); px(g, 65, 25, 1, 1, '#E9D7B5', 0.5);
  var led = px(g, 72, 25, 1, 1, '#FF5A3D');
  for (var s = 29; s < 48; s += 2) px(g, 64, s, 9, 1, DARK);

  // kaki kayu
  [[11, -1], [66, 1]].forEach(function (l) {
    for (var j = 0; j < 8; j++) {
      var x = l[0] + l[1] * Math.floor(j / 3);
      px(g, x, 54 + j, 3, 1, WOOD);
      px(g, l[1] > 0 ? x + 2 : x, 54 + j, 1, 1, WOOD_LO);
    }
    px(g, l[0] + l[1] * 2 - (l[1] < 0 ? 1 : 0), 61, 4, 1, WOOD_LO);   // tapak kaki
  });
  px(g, 10, 54, 60, 1, INK, 0.35);  // bayang bawah badan

  el.querySelector('.tv-art').appendChild(svg);
  var label = el.querySelector('.tv-count');

  /* ---------- isi skrin ---------- */
  function clear() { while (screen.firstChild) screen.removeChild(screen.firstChild); }
  function text(str, scale, yOff) {
    var cw = 3 * scale, gap = scale, wTot = str.length * (cw + gap) - gap;
    var x0 = SCR.x + Math.round((SCR.w - wTot) / 2), y0 = SCR.y + Math.round((SCR.h - 5 * scale) / 2) + (yOff || 0);
    var grp = node('g', { fill: GLOW, filter: 'url(#tv-glow)' }, screen);
    for (var c = 0; c < str.length; c++) {
      var glyph = F[str[c]] || F[' '];
      for (var yy = 0; yy < 5; yy++) for (var xx = 0; xx < 3; xx++)
        if (glyph[yy][xx] === '1') node('rect', { x: x0 + c * (cw + gap) + xx * scale, y: y0 + yy * scale, width: scale, height: scale }, grp);
    }
  }
  function showNumber(n) {
    clear();
    var s = String(Math.max(0, Math.floor(n)));
    while (s.length < 6) s = '0' + s;
    text(s, s.length <= 6 ? 2 : 1);
  }
  function noise() {
    clear();
    var grp = node('g', {}, screen);
    for (var k = 0; k < 170; k++) {
      var gx = SCR.x + Math.floor(Math.random() * SCR.w), gy = SCR.y + Math.floor(Math.random() * SCR.h);
      px(grp, gx, gy, 1 + (Math.random() < 0.3 ? 1 : 0), 1, Math.random() < 0.5 ? '#D9E6DD' : '#6E8577', 0.35 + Math.random() * 0.5);
    }
  }
  function noSignal() {
    clear(); text('NO', 2, -7); text('SIGNAL', 2, 6);
    el.classList.add('is-off');
    label.textContent = el.getAttribute('data-off');
  }
  function fmt(n) { try { return n.toLocaleString(BQA.lang === 'en' ? 'en-MY' : 'ms-MY'); } catch (e) { return String(n); } }

  // static sampai data sampai (paling kurang sekejap, macam TV baru dibuka)
  var t0 = Date.now(), timer = null;
  if (!reduce) { noise(); timer = setInterval(noise, 70); }
  else text('------', 2);

  function stopNoise() { if (timer) { clearInterval(timer); timer = null; } }
  function roll(n, stale) {
    label.textContent = fmt(n) + (stale ? '+' : '');
    if (stale) el.classList.add('is-stale');
    el.setAttribute('data-count', String(n));
    if (reduce || n < 1) { showNumber(n); return; }
    var start = performance.now(), dur = 1100;
    (function step(now) {
      var p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      showNumber(Math.round(n * e));
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  if (!BQA.visitors) { stopNoise(); noSignal(); return; }
  BQA.visitors().then(function (n) {
    var wait = reduce ? 0 : Math.max(0, 650 - (Date.now() - t0));
    setTimeout(function () { stopNoise(); roll(n); }, wait);
  }, function () {
    /* Kaunter down: tunjuk kiraan terakhir yang browser ni nampak (dengan "+"), kalau tak ada baru "NO SIGNAL" */
    var last = BQA.visitorsCached && BQA.visitorsCached();
    setTimeout(function () { stopNoise(); if (last) roll(last, true); else { noSignal(); led.setAttribute('fill', '#5A4A40'); } }, reduce ? 0 : 650);
  });
})();
