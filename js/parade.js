/* Belajar QA: tema "Parade Hitam": pancaragam pixel berarak atas pentas bawah tajuk setiap page (hiasan sahaja).
   Pixel art asal: drum major dengan baton, dua pemain dram, pembawa bendera. Uniform hitam berjalur perak,
   tirai pentas merah. Watak ialah watak QA Belajar QA (muka manusia biasa), bukan watak atau ahli band sebenar.
   - Dimuat pada setiap page tapi hanya melukis bila tema Parade Hitam dipilih.
   - prefers-reduced-motion: satu frame statik.
   - Berhenti bila jalur tak kelihatan atau tab tersembunyi. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var P = 4;   // saiz 1 pixel (px CSS); 3 pada skrin kecil
  var COL = { K: '#141213', S: '#CFCBC5', T: '#77716B', F: '#F1E6DC', E: '#141213', R: '#9B111E', D: '#5E0A12', Q: '#C42A3B', P: '#2B2627', W: '#FFFFFF', B: '#3A3434' };

  /* Badan uniform (topi shako + bulu, muka, jaket berjalur perak). 6 lebar x 17 tinggi */
  var BODY = [
    '..PP..',
    '.PPPP.',
    '..PP..',
    '.KKKK.',
    '.KSSK.',
    '.KKKK.',
    'KKKKKK',
    '.FFFF.',
    '.EFFE.',
    '.FFFF.',
    'KSKKSK',
    'KSSSSK',
    'KKKKKK',
    'KSSSSK',
    'KKKKKK',
    'KSSSSK',
    '.KKKK.'
  ];
  var LEGS = [
    ['.K..K.', '.K..K.', 'KK.KK.'],
    ['..KK..', '.K..K.', 'K....K']
  ];
  var DRUM = ['SSSSSSSS', 'RDRRDRRD', 'RRDRRDRR', 'SSSSSSSS'];
  var BALL = ['.SS.', 'SSST', 'SSTT', '.TT.'];

  function draw(ctx, rows, x, y) {
    for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) {
      var k = rows[j][i];
      if (k === '.') continue;
      ctx.fillStyle = COL[k];
      ctx.fillRect(Math.round(x + i) * P, Math.round(y + j) * P, P, P);
    }
  }
  function px(ctx, k, x, y) { ctx.fillStyle = COL[k]; ctx.fillRect(Math.round(x) * P, Math.round(y) * P, P, P); }

  /* type: 'major' | 'drum' | 'flag' ; f: 0/1 langkah */
  function marcher(ctx, type, x, top, f) {
    var bob = f ? 1 : 0, y = top + bob;
    draw(ctx, BODY, x, y);
    draw(ctx, LEGS[f], x, y + 17);
    if (type === 'major') {                          // baton perak: diangkat tinggi / dihayun ke depan
      var by = f ? 4 : 0;
      draw(ctx, BALL, x + 6, y - 3 + by);
      for (var j = 1; j < 13 - by; j++) px(ctx, 'T', x + 7, y + by + j);
      px(ctx, 'K', x + 6, y + 11); px(ctx, 'W', x + 6, y + 10 + (f ? 0 : -1));
      px(ctx, 'W', x - 1, y + 12);                     // tangan kiri di pinggang
    } else if (type === 'drum') {                    // dram snare merah dengan rim perak, kayu dram bergilir
      draw(ctx, DRUM, x - 1, y + 13);
      px(ctx, 'W', x - 1, y + 12); px(ctx, 'W', x + 6, y + 12);
      if (f) { px(ctx, 'T', x, y + 11); px(ctx, 'T', x + 1, y + 10); px(ctx, 'T', x + 5, y + 12); }
      else { px(ctx, 'T', x + 5, y + 11); px(ctx, 'T', x + 4, y + 10); px(ctx, 'T', x, y + 12); }
    } else {                                         // bendera hitam berjalur perak, berkibar
      for (var k = -7; k < 16; k++) px(ctx, 'T', x + 6, y + k);
      px(ctx, 'S', x + 6, y - 8);
      px(ctx, 'W', x + 5, y + 11);
      var wave = f ? [0, 0, 1, 1, 1, 0, 0, 0, 1, 1] : [0, 1, 1, 0, 0, 0, 1, 1, 0, 0];
      for (var c = 0; c < 10; c++) for (var r = 0; r < 7; r++) {
        var edge = c === 9 && (r === 0 || r === 6);
        if (!edge) px(ctx, r === 0 || r === 6 ? 'S' : (r === 3 ? 'R' : 'K'), x + 7 + c, y - 7 + r + wave[c]);
      }
    }
  }

  function curtain(ctx, x0, w, rows, side) {
    var shades = ['D', 'R', 'Q', 'R'];
    for (var i = 0; i < w; i++) {
      var k = shades[i % 4], h = rows - 1 - (side < 0 ? Math.floor(i * i / 30) : Math.floor((w - 1 - i) * (w - 1 - i) / 30));
      for (var j = 0; j < Math.max(4, h); j++) px(ctx, k, x0 + i, j);
    }
  }
  function valance(ctx, cols) {
    for (var x = 0; x < cols; x++) {
      px(ctx, 'D', x, 0); px(ctx, 'R', x, 1);
      if (x % 8 > 0 && x % 8 < 7) px(ctx, 'R', x, 2);
      if (x % 8 > 1 && x % 8 < 6) px(ctx, 'Q', x, 3);
      if (x % 8 === 4) px(ctx, 'S', x, 4);         // jumbai perak
    }
  }

  function Strip(host) {
    var cv = doc.createElement('canvas');
    cv.className = 'parade-strip'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var ctx = cv.getContext('2d'), cols = 0, rows = 0, raf = 0, last = 0, f = 0, visible = true, dead = false;
    function fit() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = false;
      P = r.width < 640 ? 3 : 4;
      cols = Math.floor(r.width / P); rows = Math.floor(r.height / P);
    }
    var BAND = ['major', 'drum', 'drum', 'flag'];
    function paint(t) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      var floor = rows - 2, top = floor - 20, cw = Math.min(14, Math.floor(cols / 8));
      for (var x = 0; x < cols; x++) { px(ctx, 'K', x, floor); if (x % 6) px(ctx, 'B', x, floor + 1); }   // lantai pentas
      var span = cols + BAND.length * 16;
      var start = Math.floor(cols * 0.55) + BAND.length * 15;          // pancaragam dah atas pentas bila page dibuka
      var lead = mq.matches ? Math.floor(cols * 0.5) + 30 : ((start + t) % span);
      for (var i = 0; i < BAND.length; i++) {
        var mx = lead - i * 15 - 6;
        if (mx < -16 || mx > cols + 2) continue;
        marcher(ctx, BAND[i], mx, top, mq.matches ? 0 : (t + i) % 2);
      }
      curtain(ctx, 0, cw, floor, -1);
      curtain(ctx, cols - cw, cw, floor, 1);
      valance(ctx, cols);
    }
    function loop(now) {
      raf = 0;
      if (dead || !visible || doc.hidden) return;
      if (now - last > 140) { f++; paint(f); last = now; }
      raf = requestAnimationFrame(loop);
    }
    function go() { if (!dead && !mq.matches && !raf) raf = requestAnimationFrame(loop); }
    fit(); paint(f);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; go(); }).observe(cv);
    var onResize = function () { if (!dead) { fit(); paint(f); } };
    window.addEventListener('resize', onResize);
    doc.addEventListener('visibilitychange', go);
    go();
    return {
      remove: function () { dead = true; window.removeEventListener('resize', onResize); var row = cv.parentNode; cv.remove(); if (row && row.classList.contains('parade-row')) row.remove(); },
      recolor: function () { paint(f); }
    };
  }

  var strips = [];
  function apply() {
    var on = root.getAttribute('data-skin') === 'parade';
    if (!on) { strips.forEach(function (s) { s.remove(); }); strips = []; return; }
    if (strips.length) { strips.forEach(function (s) { s.recolor(); }); return; }
    var host = doc.querySelector('.page-hero .wrap'), hero = doc.querySelector('section.hero');
    if (!host && hero) {                      // homepage: .wrap ialah grid 2 lajur, jadi buat baris sendiri selebar page
      host = doc.createElement('div'); host.className = 'wrap parade-row'; hero.appendChild(host);
    }
    if (host) strips.push(Strip(host));
  }
  doc.addEventListener('bqa:theme', apply);
  if (doc.readyState !== 'loading') apply(); else doc.addEventListener('DOMContentLoaded', apply);
})();
