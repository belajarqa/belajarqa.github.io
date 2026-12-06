/* Belajar QA: animasi pixel di homepage (hiasan sahaja).
   1. Pixel sky: petak pixel ungu berkelip perlahan di belakang hero.
   2. Bug hunt: watak QA jalan atas kad dashboard, jumpa 🐞, bug jadi ✓.
   - Ikut tema light/dark (baca CSS variable).
   - prefers-reduced-motion: lukis satu frame statik, tiada animasi.
   - Berhenti bila hero tak kelihatan atau tab tersembunyi (jimat bateri). */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  var sky = document.querySelector('.pixel-sky');
  var hunt = document.querySelector('.pixel-hunt');
  if (!hero || !sky || !hunt || !sky.getContext) return;

  var px = window.BQA && window.BQA.px;
  if (!px) return;
  var reduce = px.reduce, dpr = 1, C = px.colors();
  function readColors() { C = px.colors(); }
  var BODY = px.S.BODY, LEGS = px.S.LEGS, GLASS = px.S.GLASS, BUG = px.S.BUG, BUG2 = px.S.BUG2, CHECK = px.S.CHECK;

  function fit(cv) {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    return r;
  }
  var sprite = px.draw;

  /* ---------- 1. Pixel sky ---------- */
  var skyCtx = sky.getContext('2d'), stars = [], skyW = 0, skyH = 0;
  function initSky() {
    var r = fit(sky); skyW = r.width; skyH = r.height;
    stars = [];
    var step = 26;
    for (var y = step / 2; y < skyH; y += step) {
      for (var x = step / 2; x < skyW; x += step) {
        var bias = x / skyW;                 // lebih padat ke kanan (jauh dari teks)
        if (Math.random() > 0.08 + bias * 0.32) continue;
        stars.push({
          x: x + (Math.random() * 8 - 4), y: y + (Math.random() * 8 - 4),
          s: Math.random() < 0.25 ? 6 : 4,
          a: 0.18 + Math.random() * 0.4,
          ph: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 0.9,
          c: Math.random() < 0.6 ? 'sky1' : 'sky2'
        });
      }
    }
  }
  function drawSky(t) {
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    skyCtx.clearRect(0, 0, skyW, skyH);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = reduce.matches ? 0.75 : 0.5 + 0.5 * Math.sin(t / 1000 * s.sp + s.ph);
      skyCtx.globalAlpha = s.a * tw * (C.dark ? 1 : 0.8);
      skyCtx.fillStyle = C[s.c];
      skyCtx.fillRect(Math.round(s.x), Math.round(s.y), s.s, s.s);
    }
    skyCtx.globalAlpha = 1;
  }

  /* ---------- 2. Bug hunt ---------- */
  var huntCtx = hunt.getContext('2d'), P = 3, cols = 100, rows = 16;
  var st = { mode: 'walk', x: -12, t0: 0, bugX: 60, frame: 0, hop: 0, sparks: [] };
  function initHunt() {
    var r = fit(hunt);
    P = 4 * dpr;
    cols = Math.floor(r.width / 4);
    rows = Math.floor(r.height / 4);
    huntCtx.imageSmoothingEnabled = false;
    st.bugX = Math.min(Math.max(Math.round(cols * 0.62), 24), cols - 10);
  }
  function newBug() { st.bugX = Math.round(cols * (0.45 + Math.random() * 0.4)); }
  function stepHunt(t) {
    var el = t - st.t0, ground = rows - 1;
    switch (st.mode) {
      case 'walk':
        st.x += 1; st.frame ^= 1;
        if (st.x >= st.bugX - 15) { st.mode = 'inspect'; st.t0 = t; }
        break;
      case 'inspect':
        st.frame = 0;
        if (el > 1300) { st.mode = 'fix'; st.t0 = t; spark(); }
        break;
      case 'fix':
        if (el > 700) { st.mode = 'happy'; st.t0 = t; }
        break;
      case 'happy':
        st.hop = (Math.floor(el / 120) % 2) ? 2 : 0;
        if (el > 720) { st.hop = 0; st.mode = 'leave'; st.t0 = t; }
        break;
      case 'leave':
        st.x += 1; st.frame ^= 1;
        if (st.x > cols + 2) { st.mode = 'wait'; st.t0 = t; }
        break;
      case 'wait':
        if (el > 900) { st.mode = 'walk'; st.x = -12; newBug(); st.t0 = t; }
        break;
    }
    st.sparks = st.sparks.filter(function (s) { s.life--; s.y -= 0.5; return s.life > 0; });
    return ground;
  }
  function spark() {
    for (var i = 0; i < 5; i++) st.sparks.push({ x: st.bugX + 1 + Math.random() * 6, y: rows - 9 - Math.random() * 4, life: 6 + Math.round(Math.random() * 4) });
  }
  function drawHunt(t) {
    huntCtx.setTransform(1, 0, 0, 1, 0, 0);
    huntCtx.clearRect(0, 0, hunt.width, hunt.height);
    var gy = rows - BODY.length - 2;         // atas kepala watak
    var fixed = st.mode === 'happy' || st.mode === 'leave' || (st.mode === 'wait');
    var by = rows - BUG.length;
    // bug atau tick
    if (st.mode === 'fix') {
      var blink = Math.floor((t - st.t0) / 110) % 2;
      sprite(huntCtx, blink ? CHECK : BUG, st.bugX, by, P);
    } else if (fixed) {
      var fade = st.mode === 'wait' ? Math.max(0, 1 - (t - st.t0) / 900) : 1;
      sprite(huntCtx, CHECK, st.bugX, by, P, fade);
    } else {
      sprite(huntCtx, (Math.floor(t / 300) % 2) ? BUG : BUG2, st.bugX, by, P);
    }
    // percikan
    st.sparks.forEach(function (s) { huntCtx.fillStyle = C.W; huntCtx.fillRect(Math.round(s.x * P), Math.round(s.y * P), Math.ceil(P), Math.ceil(P)); });
    // watak
    if (st.mode !== 'wait') {
      var x = st.x, y = gy - st.hop;
      sprite(huntCtx, BODY, x, y, P);
      sprite(huntCtx, LEGS[st.mode === 'walk' || st.mode === 'leave' ? st.frame : 0], x, y + BODY.length, P);
      var bob = st.mode === 'inspect' ? (Math.floor((t - st.t0) / 220) % 2) : 0;
      sprite(huntCtx, GLASS, x + 8, y + 1 - bob, P);
    }
  }
  function staticHunt() {
    st.mode = 'happy'; st.hop = 0; st.x = st.bugX - 15; st.sparks = [];
    drawHunt(0);
  }

  /* ---------- Loop ---------- */
  var visible = true, raf = 0, lastStep = 0;
  function loop(t) {
    raf = 0;
    if (!visible || document.hidden || reduce.matches) return;
    drawSky(t);
    if (t - lastStep > 85) { stepHunt(t); lastStep = t; }   // ~12 fps, rasa retro
    drawHunt(t);
    raf = requestAnimationFrame(loop);
  }
  function start() {
    if (reduce.matches) { drawSky(0); staticHunt(); return; }
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function setup() { readColors(); initSky(); initHunt(); if (reduce.matches) { drawSky(0); staticHunt(); } else start(); }

  setup();
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(setup, 150); });
  document.addEventListener('visibilitychange', start);
  if (reduce.addEventListener) reduce.addEventListener('change', setup);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }).observe(hero);
  }
  // Tukar tema → baca warna semula (kit baca CSS variable dulu)
  px.onTheme(function () { readColors(); if (reduce.matches) { drawSky(0); staticHunt(); } });
})();
