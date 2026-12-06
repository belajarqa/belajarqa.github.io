/* Belajar QA: "Belanja Ayam Gepuk" (sokongan sukarela).
   - Lukis set ayam gepuk pixel art dalam setiap [data-ayam-art].
   - Page sokong: pilih bilangan set, butang ke pautan bayaran (toyyibPay, diset dalam _src/build.py: AYAM).
     Kalau pautan belum diset, guna Buy Me a Coffee sementara.
   - ?terima=1 (pautan balik dari page bayaran): tunjuk ucapan terima kasih. */
(function () {
  'use strict';
  var BQA = window.BQA || {};
  var doc = document, NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var t = BQA.t || function (ms) { return ms; };

  /* ---------- pixel art: nasi, ayam gepuk + sambal, timun, tempe, atas pinggan ---------- */
  var W = 40, H = 28;
  var PAL = {
    k: '#3A2416', p: '#F6F1E7', P: '#D8CDBB', q: '#B9AC97',
    r: '#FFFFFF', R: '#E6E1D6',
    c: '#D9952B', C: '#A8661A', y: '#F5C65C',
    s: '#D7301F', S: '#9E1B12', h: '#FF7A5C',
    g: '#7CC46A', G: '#3E8C3A', v: '#D8F0C8',
    t: '#C9A46A', T: '#8E6B3A',
    w: '#FFFFFF'
  };
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function paint() {
    var g = [], i, x, y, rnd = rng(7);
    for (y = 0; y < H; y++) { g.push([]); for (x = 0; x < W; x++) g[y].push(''); }
    function ell(cx, cy, rx, ry, fn) {
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        var d = Math.pow((x + .5 - cx) / rx, 2) + Math.pow((y + .5 - cy) / ry, 2);
        if (d <= 1) { var c = fn(x, y, d); if (c) g[y][x] = c; }
      }
    }
    // pinggan
    ell(20, 20.5, 19, 6.6, function (x, y, d) { return d > .78 ? (y > 21 ? 'q' : 'P') : 'p'; });
    // nasi (kubah)
    ell(11, 15.5, 6.2, 5.6, function (x, y, d) { return y > 19 ? null : ((x > 12 && y > 14) || d > .8 && x > 11 ? 'R' : 'r'); });
    // timun
    [[6.5, 21, 2.4], [10.5, 22.3, 2.4]].forEach(function (o) {
      ell(o[0], o[1], o[2], o[2] * .75, function (x, y, d) { return d > .55 ? 'G' : (d < .12 ? 'v' : 'g'); });
    });
    // tempe
    for (y = 18; y < 21; y++) for (x = 31; x < 36; x++) g[y][x] = (x + y) % 3 === 0 ? 'T' : 't';
    // ayam gepuk (tepi tak rata, ada serbuk rangup)
    ell(24, 15.5, 8.6, 5.6, function (x, y, d) {
      if (d > .82 && rnd() < .35) return null;
      var n = rnd();
      return n < .14 ? 'y' : (n < .26 || (y > 17 && n < .5) ? 'C' : 'c');
    });
    // sambal atas ayam
    ell(24.5, 12.2, 5, 2.4, function (x, y, d) {
      if (d > .8 && rnd() < .3) return null;
      var n = rnd();
      return n < .18 ? 'S' : (n < .24 && y < 12 ? 'h' : 's');
    });
    // garis luar gelap (gaya pixel art)
    var out = [];
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (g[y][x]) continue;
      var near = (y > 0 && g[y - 1][x]) || (y < H - 1 && g[y + 1][x]) || (x > 0 && g[y][x - 1]) || (x < W - 1 && g[y][x + 1]);
      if (near) out.push([x, y]);
    }
    out.forEach(function (o) { g[o[1]][o[0]] = 'k'; });
    return g;
  }

  function art(el) {
    var g = paint();
    var svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (var y = 0; y < H; y++) {
      var x = 0;
      while (x < W) {
        var c = g[y][x];
        if (!c) { x++; continue; }
        var x0 = x;
        while (x < W && g[y][x] === c) x++;
        var r = doc.createElementNS(NS, 'rect');
        r.setAttribute('x', x0); r.setAttribute('y', y); r.setAttribute('width', x - x0); r.setAttribute('height', 1);
        r.setAttribute('fill', PAL[c]);
        svg.appendChild(r);
      }
    }
    // wap panas atas nasi
    var steam = doc.createElementNS(NS, 'g');
    steam.setAttribute('class', 'ayam-steam');
    [[8, 4], [11, 2], [14, 4]].forEach(function (s, n) {
      for (var k = 0; k < 5; k++) {
        var r = doc.createElementNS(NS, 'rect');
        r.setAttribute('x', s[0] + ((k + n) % 2)); r.setAttribute('y', s[1] + k); r.setAttribute('width', 1); r.setAttribute('height', 1);
        r.setAttribute('fill', '#CFC6E3'); r.setAttribute('opacity', String(.85 - k * .14));
        steam.appendChild(r);
      }
    });
    svg.appendChild(steam);
    el.appendChild(svg);
  }
  Array.prototype.forEach.call(doc.querySelectorAll('[data-ayam-art]'), art);

  /* ---------- pemilih set + butang bayar ---------- */
  var box = doc.querySelector('[data-ayam]');
  if (!box) return;
  var cfg = {};
  try { cfg = JSON.parse(box.getAttribute('data-ayam')); } catch (e) {}
  var links = cfg.links || {}, price = cfg.price || 10;
  var local = Object.keys(links).some(function (k) { return !!links[k]; });
  var fallback = box.getAttribute('data-fallback');
  var opts = box.querySelectorAll('[data-sets]');
  var total = box.querySelector('[data-total]');
  var pay = box.querySelector('[data-pay]');
  var note = box.querySelector('[data-pay-note]');
  var sets = 1;
  var methods = box.querySelector('.ayam-methods');
  if (methods) methods.hidden = !local;
  var intl = box.querySelector('[data-intl]');
  // Tiada pautan tempatan: butang utama dah pun Buy Me a Coffee, jadi sorok butang Antarabangsa
  if (intl) { if (!local) intl.parentNode.setAttribute('data-solo', ''); else intl.addEventListener('click', function () {
    if (BQA.track) BQA.track('donate_click', { sets: 'intl', amount: 0, via: 'bmc' });
  }); }

  function fmt(n) { return 'RM' + n; }
  function update() {
    Array.prototype.forEach.call(opts, function (b) {
      var on = b.getAttribute('data-sets') === String(sets);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var custom = sets === 'custom';
    total.textContent = custom ? t('Ikut korang', 'Your choice') : fmt(sets * price);
    var href = local ? (links[String(sets)] || '') : fallback;
    pay.href = href || '#';
    pay.classList.toggle('is-disabled', !href);
    pay.setAttribute('aria-disabled', href ? 'false' : 'true');
    pay.querySelector('[data-pay-label]').textContent = !local ? t('Sokong melalui Buy Me a Coffee', 'Support via Buy Me a Coffee')
      : custom ? t('Pilih jumlah sendiri', 'Choose your own amount')
      : t('Belanja ' + fmt(sets * price), 'Treat us ' + fmt(sets * price));
    note.textContent = !local
      ? t('Bayaran FPX, DuitNow dan e-wallet akan dibuka tak lama lagi. Buat masa ni, sokongan diterima melalui Buy Me a Coffee (kad atau PayPal).',
          'FPX, DuitNow and e-wallet payments are coming soon. For now, support goes through Buy Me a Coffee (card or PayPal).')
      : custom ? t('Masukkan jumlah di page bayaran.', 'Enter the amount on the payment page.')
      : (href ? t('Korang akan dibawa ke page bayaran yang selamat.', 'You will go to a secure payment page.')
              : t('Pilihan ni belum tersedia. Cuba pilihan lain.', 'This option is not available yet. Try another one.'));
  }
  Array.prototype.forEach.call(opts, function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-sets');
      sets = v === 'custom' ? 'custom' : parseInt(v, 10);
      update();
    });
  });
  pay.addEventListener('click', function (e) {
    if (pay.classList.contains('is-disabled')) { e.preventDefault(); return; }
    if (BQA.track) BQA.track('donate_click', { sets: String(sets), amount: sets === 'custom' ? 0 : sets * price, via: local ? 'local' : 'bmc' });
  });
  update();

  /* ---------- terima kasih (balik dari page bayaran) ---------- */
  if (/[?&]terima=1\b/.test(location.search)) {
    var thx = doc.querySelector('[data-ayam-thanks]');
    if (thx) {
      thx.hidden = false;
      if (BQA.track) BQA.track('donate_thanks', {});
      setTimeout(function () {
        thx.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
        if (BQA.px && BQA.px.burst) BQA.px.burst(thx, { n: 26, colors: ['#F5C65C', '#D7301F', '#7CC46A', 'W'] });
      }, 300);
    }
  }
})();
