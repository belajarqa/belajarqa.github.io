/* Belajar QA: pixel kit dikongsi (sprite, warna, canvas helper, percikan).
   Dipakai oleh pixel.js (homepage), 404, kuiz dan page progress.
   - Warna ikut tema light/dark (baca CSS variable).
   - prefers-reduced-motion: scene lukis frame akhir sahaja, burst tak dimainkan. */
(function () {
  'use strict';
  var BQA = window.BQA = window.BQA || {};
  var doc = document, C = {};
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function cssVar(n) { return getComputedStyle(doc.documentElement).getPropertyValue(n).trim(); }
  function isDark() {
    var bg = cssVar('--bg').replace('#', '');
    if (bg.length !== 6) return false;
    var r = parseInt(bg.slice(0, 2), 16), g = parseInt(bg.slice(2, 4), 16), b = parseInt(bg.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 100;
  }
  function readColors() {
    var dark = isDark();
    C = {
      dark: dark,
      sky1: cssVar('--lavender') || '#B79AF7',
      sky2: cssVar('--primary') || '#7954DB',
      H: dark ? '#C9A27A' : '#6B4426',   // rambut
      S: '#F2C29B',                       // kulit
      E: '#21143F',                       // mata
      B: cssVar('--primary') || '#7954DB',// baju
      P: dark ? '#8E80D6' : '#3D3270',    // seluar
      F: dark ? '#EEEAF7' : '#21143F',    // bingkai kanta / outline
      L: dark ? 'rgba(183,154,247,.55)' : 'rgba(121,84,219,.28)', // kanta
      R: cssVar('--bad') || '#B42318',    // bug
      k: dark ? '#EEEAF7' : '#21143F',    // kaki/antena bug
      G: cssVar('--ok') || '#157F3B',     // tick
      W: cssVar('--lavender') || '#B79AF7',// sparkle
      Y: '#F5B83D',                       // emas (mahkota, pingat)
      O: dark ? '#C98A1E' : '#A86A10',    // emas gelap
      X: dark ? '#4A3F66' : '#CFC6E3',    // badge berkunci
      Z: dark ? '#2C2442' : '#E6E0F2'     // badge berkunci (dalam)
    };
    /* Tema Parade Hitam: uniform hitam, kulit pucat, rambut perak platinum, perak & merah tirai */
    if (doc.documentElement.getAttribute('data-skin') === 'parade') {
      C.parade = true;
      C.H = '#F7F6F3'; C.S = '#F1E6DC'; C.E = '#141213'; C.B = '#141213'; C.P = '#2B2627'; C.F = '#141213';
      C.L = 'rgba(20,18,19,.18)'; C.W = '#8C8782'; C.k = '#141213'; C.R = '#9B111E';
      C.sky1 = '#8C8782'; C.sky2 = '#9B111E'; C.X = '#B3AEA8'; C.Z = '#E6E3DE';
    }
    return C;
  }
  readColors();

  /* ---------- Sprite (1 aksara = 1 pixel, '.' = kosong) ---------- */
  var S = {
    BODY: [
      '...HHHH...',
      '..HHHHHH..',
      '..HSSSSS..',
      '..SSSSES..',
      '..SSSSSS..',
      '...BBBB...',
      '..BBBBBBS.',
      '..BBBBB...',
      '...BBBB...',
      '...PPPP...'
    ],
    // tangan diangkat (gembira / tunjuk)
    BODY_UP: [
      '...HHHH..S',
      '..HHHHHH.S',
      '..HSSSSS.B',
      '..SSSSES.B',
      '..SSSSSSB.',
      '...BBBBB..',
      '..BBBBB...',
      '..BBBBB...',
      '...BBBB...',
      '...PPPP...'
    ],
    LEGS: [['...P..P...', '..PP..PP..'], ['....PP....', '....PPP...']],
    GLASS: [
      '..FFF.',
      '.FLLLF',
      '.FLLLF',
      '.FLLLF',
      '..FFF.',
      '.F....',
      'F.....'
    ],
    BUG: [
      '.k...k.',
      '..RRR..',
      '.RRkRR.',
      'RRRRRRR',
      '.RkRkR.',
      'k.k.k.k'
    ],
    BUG2: [
      'k.....k',
      '..RRR..',
      '.RRkRR.',
      'RRRRRRR',
      '.RkRkR.',
      '.k.k.k.'
    ],
    CHECK: [
      '......G',
      '.....GG',
      'G...GG.',
      'GG.GG..',
      '.GGG...',
      '..G....'
    ],
    QMARK: [
      '.FFF.',
      'F...F',
      '...F.',
      '..F..',
      '.....',
      '..F..'
    ],
    CROWN: [
      'Y.Y.Y.Y',
      'YYYYYYY',
      'YOYOYOY',
      'YYYYYYY'
    ],
    MEDAL: [
      '.BB...BB.',
      '..BB.BB..',
      '...BBB...',
      '..YYYYY..',
      '.YYOOOYY.',
      'YYOYYYOYY',
      'YYOYYYOYY',
      'YYOYYYOYY',
      '.YYOOOYY.',
      '..YYYYY..'
    ],
    MEDAL_LOCK: [
      '.XX...XX.',
      '..XX.XX..',
      '...XXX...',
      '..XXXXX..',
      '.XXZZZXX.',
      'XXZXXXZXX',
      'XXZXXXZXX',
      'XXZXXXZXX',
      '.XXZZZXX.',
      '..XXXXX..'
    ]
  };

  /* ---------- Lukis ---------- */
  function draw(ctx, rows, x, y, P, alpha, pal) {
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    for (var j = 0; j < rows.length; j++) {
      for (var i = 0; i < rows[j].length; i++) {
        var c = rows[j][i];
        if (c === '.') continue;
        ctx.fillStyle = (pal && pal[c]) || C[c] || c;
        ctx.fillRect(Math.round((x + i) * P), Math.round((y + j) * P), Math.ceil(P), Math.ceil(P));
      }
    }
    ctx.globalAlpha = 1;
  }
  /* Watak QA penuh: o = {frame, glass, bob, up, crown} ; (x,y) = atas kiri badan */
  function hero(ctx, x, y, P, o) {
    o = o || {};
    draw(ctx, o.up ? S.BODY_UP : S.BODY, x, y, P);
    draw(ctx, S.LEGS[o.frame || 0], x, y + 10, P);
    if (o.glass) draw(ctx, S.GLASS, x + 8, y + 1 - (o.bob || 0), P);
    if (o.crown) draw(ctx, S.CROWN, x + 1.5, y - 4, P);
  }
  /* Saiz canvas ikut CSS, return grid pixel (P = saiz 1 pixel dalam px canvas) */
  function fit(cv, unit) {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { ctx: ctx, w: r.width, h: r.height, dpr: dpr, P: unit * dpr, cols: Math.floor(r.width / unit), rows: Math.floor(r.height / unit) };
  }

  /* Scene: panggil paint(g, t) ~12fps. duration ms (Infinity = berulang selagi kelihatan).
     Reduced motion: paint(g, Infinity) sekali sahaja. Return { stop } */
  function scene(cv, unit, paint, duration) {
    var g = fit(cv, unit), raf = 0, t0 = 0, last = -1e9, stopped = false, visible = true;
    function clear() { g.ctx.setTransform(1, 0, 0, 1, 0, 0); g.ctx.clearRect(0, 0, cv.width, cv.height); }
    function final() { clear(); paint(g, Infinity); }
    function loop(now) {
      raf = 0;
      if (stopped || !visible || doc.hidden) return;
      if (!t0) t0 = now;
      var t = now - t0;
      if (t >= duration) { final(); stopped = true; return; }
      if (now - last > 85) { clear(); paint(g, t); last = now; }
      raf = requestAnimationFrame(loop);
    }
    function go() { if (!stopped && !raf) raf = requestAnimationFrame(loop); }
    if (mq.matches) { final(); stopped = true; }
    else go();
    if ('IntersectionObserver' in window && duration === Infinity) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) go(); }).observe(cv);
    }
    doc.addEventListener('visibilitychange', go);
    onTheme(function () { if (!cv.isConnected) return false; if (stopped) final(); });
    return { stop: function () { stopped = true; }, redraw: final };
  }

  /* Percikan pixel atas elemen. o = {n, colors:['G','W'], mode:'pop'|'rain', ms} */
  function burst(el, o) {
    if (mq.matches || !el || !el.getBoundingClientRect) return;
    o = o || {};
    var r = el.getBoundingClientRect(), pad = o.mode === 'rain' ? 0 : 60;
    var cv = doc.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.className = 'px-burst';
    var W = r.width + pad * 2, H = (o.mode === 'rain' ? Math.max(r.height, 260) : r.height + pad * 2);
    cv.style.cssText = 'position:fixed;left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + W + 'px;height:' + H + 'px;pointer-events:none;z-index:60';
    doc.body.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2), ctx = cv.getContext('2d');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var cols = (o.colors || ['G', 'W']).map(function (k) { return C[k] || k; });
    var n = o.n || 16, ps = [], ms = o.ms || 900;
    for (var i = 0; i < n; i++) {
      if (o.mode === 'rain') {
        ps.push({ x: Math.random() * W, y: -Math.random() * 80, vx: (Math.random() - .5) * 1.2, vy: 1.5 + Math.random() * 2.5, s: Math.random() < .3 ? 8 : 5, c: cols[i % cols.length] });
      } else {
        var a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 3.5;
        ps.push({ x: W / 2 + (Math.random() - .5) * r.width * .6, y: H / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, s: Math.random() < .3 ? 6 : 4, c: cols[i % cols.length] });
      }
    }
    var t0 = 0;
    function step(now) {
      if (!t0) t0 = now;
      var k = (now - t0) / ms;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (k >= 1) { cv.remove(); return; }
      ctx.globalAlpha = k > .6 ? 1 - (k - .6) / .4 : 1;
      ps.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += o.mode === 'rain' ? .05 : .18;
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s);
      });
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* Tukar tema → baca warna semula */
  var themeFns = [];
  function onTheme(fn) { themeFns.push(fn); }
  new MutationObserver(function () { readColors(); themeFns = themeFns.filter(function (f) { return f() !== false; }); })
    .observe(doc.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-skin', 'class'] });

  /* ================= Scene siap guna ================= */

  /* 404: bug terlepas, watak QA kejar dan tercari-cari. Berulang. */
  function lost(cv) {
    return scene(cv, 4, function (g, t) {
      var ctx = g.ctx, P = g.P, cols = g.cols, top = g.rows - 12;
      var mid = Math.round(cols / 2) - 5, pause = 20;
      var s1 = mid + 12, s2 = s1 + pause + (cols + 2 - mid), cycle = s2 + 12;
      if (t === Infinity) {             // frame statik
        draw(ctx, S.BUG, Math.round(cols * 0.8), g.rows - 6, P);
        hero(ctx, mid, top, P, { glass: true });
        draw(ctx, S.QMARK, mid + 3, top - 7, P);
        return;
      }
      var s = Math.floor(t / 85) % cycle, x, walking = true, look = false;
      var bx = -8 + s * 1.6;
      if (bx < cols + 2) draw(ctx, (s % 4 < 2) ? S.BUG : S.BUG2, Math.round(bx), g.rows - 6, P);
      if (s < s1) x = -12 + s;
      else if (s < s1 + pause) { x = mid; walking = false; look = true; }
      else x = mid + (s - s1 - pause);
      if (x > cols + 2) return;
      hero(ctx, x, top, P, { glass: true, frame: walking ? s % 2 : 0, bob: look ? (Math.floor(s / 3) % 2) : 0 });
      if (look && (s - s1) > 4) draw(ctx, S.QMARK, x + 3, top - 7, P);
    }, Infinity);
  }

  /* Kuiz: lulus → watak lompat + tick; gagal → bug gelak, watak tunjuk "Cuba lagi" */
  function quizMood(cv, pass) {
    return scene(cv, 4, function (g, t) {
      var ctx = g.ctx, P = g.P, cx = Math.round(g.cols / 2), top = g.rows - 12;
      var f = t === Infinity ? 0 : Math.floor(t / 85);
      var hop = t === Infinity ? 0 : ((Math.floor(f / 2) % 2) ? 2 : 0);
      if (pass) {
        hero(ctx, cx - 9, top - hop, P, { up: true, frame: 0 });
        draw(ctx, S.CHECK, cx + 3, g.rows - 9 - (t === Infinity ? 0 : (f % 4 < 2 ? 1 : 0)), P);
        if (t !== Infinity && f % 3 === 0) {
          for (var i = 0; i < 4; i++) { ctx.fillStyle = C.W; ctx.fillRect(Math.round((cx - 12 + Math.random() * 24) * P), Math.round(Math.random() * (top - 2) * P), Math.ceil(P), Math.ceil(P)); }
        }
      } else {
        draw(ctx, (f % 4 < 2) ? S.BUG : S.BUG2, cx - 12, g.rows - 6 - hop, P);
        hero(ctx, cx + 1, top, P, { up: true, frame: 0 });
      }
    }, 2600);
  }

  /* Progress: avatar ikut level (kanta dari Lv2, mahkota di QA Hero). levelUp → lompat + percikan */
  function avatar(cv, lv, levelUp) {
    return scene(cv, 4, function (g, t) {
      var ctx = g.ctx, P = g.P, x = Math.round(g.cols / 2) - 7, top = g.rows - 12;
      var f = t === Infinity ? 0 : Math.floor(t / 85);
      var hop = t === Infinity ? 0 : ((Math.floor(f / 2) % 2) ? 2 : 0);
      hero(ctx, x, top - hop, P, { glass: lv >= 2, crown: lv >= 5, up: !!levelUp && t !== Infinity });
      if (t !== Infinity) {
        for (var i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? C.Y : C.W; ctx.fillRect(Math.round(Math.random() * g.cols * P), Math.round(Math.random() * (top + 4) * P), Math.ceil(P), Math.ceil(P)); }
      }
    }, levelUp ? 2400 : 0);
  }

  /* Badge pingat statik */
  function medal(cv, earned) {
    return scene(cv, 4, function (g) {
      draw(g.ctx, earned ? S.MEDAL : S.MEDAL_LOCK, Math.floor((g.cols - 9) / 2), Math.floor((g.rows - 10) / 2), g.P);
    }, 0);
  }

  BQA.px = {
    S: S, draw: draw, hero: hero, fit: fit, scene: scene, burst: burst, onTheme: onTheme,
    colors: function () { return C; }, readColors: readColors, reduce: mq,
    lost: lost, quizMood: quizMood, avatar: avatar, medal: medal
  };

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () { var nf = doc.querySelector('canvas.px-404'); if (nf) lost(nf); });
})();
