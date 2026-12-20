/* Belajar QA 2.0 — core: tema, navigasi, toast, salin, data loader, store progress,
   butang "Tandakan selesai", feedback 👍/👎 setiap bahagian, animasi scroll. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var BQA = window.BQA = window.BQA || {};
  BQA.root = root.getAttribute('data-root') || '';            // akar aset (css/js/data)
  BQA.lang = root.getAttribute('lang') === 'en' ? 'en' : 'ms';
  BQA.home = root.getAttribute('data-home') || BQA.root;      // akar link page ikut bahasa (/ atau /en/)
  /* BQA.t('teks BM', 'English text'): pilih teks ikut bahasa page */
  BQA.t = function (ms, en) { return BQA.lang === 'en' && en != null ? en : ms; };

  /* ---------- Util ---------- */
  BQA.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  BQA.track = function (name, params) { try { if (window.track) window.track(name, params || {}); } catch (e) {} };
  BQA.ls = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  BQA.reducedMotion = function () { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };

  var cache = {};
  BQA.loadJSON = function (path) {
    if (!cache[path]) {
      cache[path] = fetch(BQA.root + (BQA.lang === 'en' ? path.replace(/^data\//, 'data/en/') : path), { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + path);
        return r.json();
      });
      cache[path].catch(function () { delete cache[path]; });
    }
    return cache[path];
  };
  /* Bila pengguna tinggalkan page, browser batalkan fetch yang belum siap ("Failed to fetch"). Itu bukan ralat. */
  var leaving = false;
  window.addEventListener('beforeunload', function () { leaving = true; });
  window.addEventListener('pagehide', function () { leaving = true; });
  window.addEventListener('pageshow', function () { leaving = false; });
  BQA.loadError = function (el, err) {
    if (!el || leaving) return;
    el.innerHTML = BQA.t('<div class="box warn"><b>Alamak, kandungan tak dapat dimuatkan.</b> Cuba refresh page. ' +
      'Kalau masih gagal, <a href="' + (BQA.home || './') + '#feedback">bagitahu kami</a>.</div>',
      '<div class="box warn"><b>Oops, this content couldn\'t load.</b> Try refreshing the page. ' +
      'If it still fails, <a href="' + (BQA.home || './') + '#feedback">let us know</a>.</div>');
    if (window.console) console.error('[BelajarQA]', err);
  };

  /* ---------- Toast ---------- */
  var toastEl, toastT;
  BQA.toast = function (msg, ms) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2400);
  };

  /* ---------- Salin ke clipboard (dengan fallback) ---------- */
  BQA.copy = function (text) {
    function fallback() {
      return new Promise(function (resolve, reject) {
        var ta = doc.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        doc.body.appendChild(ta); ta.select();
        var ok = false; try { ok = doc.execCommand('copy'); } catch (e) {}
        doc.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy gagal'));
      });
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  };

  /* ---------- Tema: Cerah / Gelap / Parade Hitam ----------
     'parade' = data-theme="light" + data-skin="parade" (warna, font & pixel art sendiri). */
  var THEMES = { light: '#7954DB', dark: '#14101F', parade: '#121011' };
  function currentTheme() {
    if (root.getAttribute('data-skin') === 'parade') return 'parade';
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function loadParade() {
    if (!doc.getElementById('parade-font')) {
      var f = doc.createElement('link'); f.rel = 'stylesheet'; f.id = 'parade-font';
      f.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&display=swap'; doc.head.appendChild(f);
    }
  }
  BQA.setTheme = function (t) {
    if (!THEMES[t]) t = 'light';
    root.setAttribute('data-theme', t === 'parade' ? 'light' : t);
    if (t === 'parade') { root.setAttribute('data-skin', 'parade'); loadParade(); } else root.removeAttribute('data-skin');
    var meta = doc.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEMES[t]);
    doc.querySelectorAll('[data-theme-pick]').forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-theme-pick') === t ? 'true' : 'false'); });
    doc.dispatchEvent(new CustomEvent('bqa:theme', { detail: { theme: t } }));
  };
  function initTheme() {
    var t = currentTheme();
    BQA.setTheme(t);
    var btn = doc.querySelector('[data-theme-toggle]'), menu = doc.getElementById('theme-menu');
    if (!btn || !menu) return;
    var items = [].slice.call(menu.querySelectorAll('[data-theme-pick]'));
    function open(on, focus) {
      menu.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on && focus) (menu.querySelector('[aria-checked="true"]') || items[0]).focus();
    }
    btn.addEventListener('click', function () { open(menu.hidden, true); });
    items.forEach(function (b, i) {
      b.addEventListener('click', function () {
        var next = b.getAttribute('data-theme-pick');
        BQA.setTheme(next); BQA.ls.set('bqa-theme', next);
        BQA.track('theme_toggle', { theme: next });
        open(false); btn.focus();
      });
      b.addEventListener('keydown', function (e) {
        var k = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); items[(i + k + items.length) % items.length].focus(); }
        else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); items[e.key === 'Home' ? 0 : items.length - 1].focus(); }
      });
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    doc.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) open(false); });
  }

  /* ---------- Navigasi mobile ---------- */
  function initNav() {
    var btn = doc.querySelector('.nav-toggle'), nav = doc.getElementById('site-nav');
    if (!btn || !nav) return;
    function set(open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? BQA.t('Tutup menu', 'Close menu') : BQA.t('Buka menu', 'Open menu'));
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); btn.focus(); }
    });
    doc.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !btn.contains(e.target)) set(false);
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) set(false); });
  }

  /* ---------- Store progress ---------- */
  var KEY = 'bqa-progress-v2', ROADMAP_KEY = 'qa-progress';
  var P = {
    data: function () {
      var d = BQA.ls.get(KEY, {});
      d.lessons = d.lessons || {}; d.quizzes = d.quizzes || {}; d.practice = d.practice || {}; d.certs = d.certs || {};
      return d;
    },
    save: function (d) { BQA.ls.set(KEY, d); P.emit(); },
    isLesson: function (id) { return !!P.data().lessons[id]; },
    setLesson: function (id, on) {
      var d = P.data();
      if (on) d.lessons[id] = Date.now(); else delete d.lessons[id];
      P.save(d);
    },
    recordQuiz: function (level, correct, total) {
      if (!total) return;
      var d = P.data(), pct = Math.round(correct / total * 100), q = d.quizzes[level] || { best: 0, attempts: 0 };
      q.attempts += 1; q.last = pct; q.best = Math.max(q.best || 0, pct); q.at = Date.now();
      d.quizzes[level] = q; P.save(d);
    },
    setPractice: function (id) { var d = P.data(); if (!d.practice[id]) { d.practice[id] = Date.now(); P.save(d); } },
    roadmap: function () { return BQA.ls.get(ROADMAP_KEY, {}); },
    reset: function () { BQA.ls.del(KEY); BQA.ls.del(ROADMAP_KEY); P.emit(); },
    PASS: 60,
    /* Kira item siap ikut definisi dalam data/lessons.json */
    itemDone: function (item, d) {
      d = d || P.data();
      var p = item.split(':'), t = p[0], id = p[1];
      if (t === 'lesson') return !!d.lessons[id];
      if (t === 'quiz') return !!(d.quizzes[id] && d.quizzes[id].best >= P.PASS);
      if (t === 'practice') return !!d.practice[id];
      return false;
    },
    summary: function (meta) {
      var d = P.data(), all = [];
      meta.modules.forEach(function (m) { m.lessons.forEach(function (l) { all.push('lesson:' + l.id); }); });
      meta.extras.forEach(function (x) { all.push(x.item); });
      var done = all.filter(function (i) { return P.itemDone(i, d); }).length;
      return { done: done, total: all.length, pct: all.length ? Math.round(done / all.length * 100) : 0 };
    },
    listeners: [],
    on: function (fn) { P.listeners.push(fn); },
    emit: function () { P.listeners.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }
  };
  BQA.progress = P;
  window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === ROADMAP_KEY) P.emit(); });

  function updatePill() {
    var pills = doc.querySelectorAll('[data-progress-pct]');
    if (!pills.length) return;
    BQA.loadJSON('data/lessons.json').then(function (meta) {
      var s = P.summary(meta);
      pills.forEach(function (el) {
        el.textContent = s.pct + '%';
        var ring = el.parentNode.querySelector('.pill-ring');
        if (ring) ring.style.setProperty('--p', s.pct);
        el.parentNode.setAttribute('aria-label', BQA.t('Progress belajar: ' + s.pct + '% siap', 'Learning progress: ' + s.pct + '% done'));
      });
    }).catch(function () {});
  }

  /* ---------- Lesson: butang selesai + 👍/👎 + TOC ---------- */
  function initLessons() {
    var lessons = doc.querySelectorAll('section.lesson[id]');
    if (!lessons.length) return;
    var voted = BQA.ls.get('qa-rate', {});
    var page = doc.body.getAttribute('data-page') || '';
    lessons.forEach(function (s) {
      var id = s.id, title = (s.querySelector('h2') || {}).textContent || id;
      var foot = doc.createElement('div'); foot.className = 'lesson-foot';
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'done-btn';
      b.innerHTML = '<span class="ck" aria-hidden="true">✓</span><span class="t"></span>';
      function paint() {
        var on = P.isLesson(id);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.querySelector('.t').textContent = on ? BQA.t('Dah selesai', 'Completed') : BQA.t('Tandakan selesai', 'Mark as done');
        b.setAttribute('aria-label', (on ? BQA.t('Dah selesai: ', 'Completed: ') : BQA.t('Tandakan selesai: ', 'Mark as done: ')) + title);
        var link = doc.querySelector('.toc a[href="#' + id + '"]');
        if (link) link.classList.toggle('done', on);
      }
      b.addEventListener('click', function () {
        var on = !P.isLesson(id);
        P.setLesson(id, on);
        paint();
        if (on) BQA.toast(BQA.t('Bagus! "' + title + '" ditanda selesai.', 'Nice! "' + title + '" marked as done.'));
        BQA.track('lesson_complete', { lesson: id, page: page, done: on });
      });
      paint();
      P.on(paint);
      foot.appendChild(b);

      var r = doc.createElement('div'); r.className = 'rate'; r.setAttribute('aria-live', 'polite');
      function thanks(v) {
        r.innerHTML = v === 'no'
          ? BQA.t('<span>Terima kasih! Nak bagitahu apa yang kurang? <a href="' + (BQA.home || './') + '#feedback">Isi borang feedback</a></span>',
              '<span>Thank you! Want to tell us what was missing? <a href="' + (BQA.home || './') + '#feedback">Fill in the feedback form</a></span>')
          : BQA.t('<span>Terima kasih atas feedback!</span>', '<span>Thanks for the feedback!</span>');
      }
      if (voted[id]) thanks(voted[id]);
      else {
        r.innerHTML = BQA.t('<span>Bahagian ni membantu?</span><button type="button" data-v="yes" aria-label="Ya, membantu">👍</button><button type="button" data-v="no" aria-label="Tak membantu">👎</button>',
          '<span>Was this section helpful?</span><button type="button" data-v="yes" aria-label="Yes, helpful">👍</button><button type="button" data-v="no" aria-label="Not helpful">👎</button>');
        r.addEventListener('click', function (e) {
          var btn = e.target.closest('button'); if (!btn) return;
          BQA.track('section_feedback', { section: id, helpful: btn.dataset.v });
          voted[id] = btn.dataset.v; BQA.ls.set('qa-rate', voted); thanks(btn.dataset.v);
        });
      }
      foot.appendChild(r);
      s.appendChild(foot);
    });

    /* lesson_view: dihantar sekali bagi setiap bahagian bila pengguna sampai ke hujungnya
       selepas bahagian tu berada di skrin sekurang-kurangnya READ_MS (bukan sekadar scroll laju). */
    if ('IntersectionObserver' in window) {
      var READ_MS = window.BQA_LESSON_READ_MS || 15000, firstSeen = {}, footVisible = {}, sent = {};
      var sendView = function (id) {
        if (sent[id] || !footVisible[id] || !firstSeen[id]) return;
        var wait = READ_MS - (Date.now() - firstSeen[id]);
        if (wait > 0) { setTimeout(function () { sendView(id); }, wait + 50); return; }
        sent[id] = true;
        BQA.track('lesson_view', { lesson: id, page: page });
      };
      var startIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !firstSeen[en.target.id]) {
            firstSeen[en.target.id] = Date.now();
            sendView(en.target.id);   // hujung mungkin dah kelihatan dulu (bahagian pendek / masa load)
          }
        });
      });
      var endIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var id = en.target.parentNode.id;
          footVisible[id] = en.isIntersecting;
          if (en.isIntersecting) sendView(id);
        });
      }, { threshold: 0.5 });
      lessons.forEach(function (s) {
        startIo.observe(s);
        var f = s.querySelector('.lesson-foot');
        if (f) endIo.observe(f);
      });
    }

    /* Scrollspy untuk TOC */
    var links = doc.querySelectorAll('.toc a[href^="#"]');
    if (links.length && 'IntersectionObserver' in window) {
      var map = {};
      links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && map[en.target.id]) {
            links.forEach(function (a) { a.classList.remove('active'); a.removeAttribute('aria-current'); });
            map[en.target.id].classList.add('active');
            map[en.target.id].setAttribute('aria-current', 'location');
          }
        });
      }, { rootMargin: '-20% 0px -70% 0px' });
      lessons.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------- Feedback 👍/👎 untuk bahagian bukan-lesson (tools, kuiz, glosari) ---------- */
  function initRateBlocks() {
    var voted = BQA.ls.get('qa-rate', {});
    doc.querySelectorAll('[data-rate]').forEach(function (holder) {
      var id = holder.getAttribute('data-rate');
      var r = doc.createElement('div'); r.className = 'rate'; r.setAttribute('aria-live', 'polite');
      function thanks(v) {
        r.innerHTML = v === 'no'
          ? BQA.t('<span>Terima kasih! Nak bagitahu apa yang kurang? <a href="' + (BQA.home || './') + '#feedback">Isi borang feedback</a></span>',
              '<span>Thank you! Want to tell us what was missing? <a href="' + (BQA.home || './') + '#feedback">Fill in the feedback form</a></span>')
          : BQA.t('<span>Terima kasih atas feedback!</span>', '<span>Thanks for the feedback!</span>');
      }
      if (voted[id]) thanks(voted[id]);
      else {
        r.innerHTML = BQA.t('<span>Bahagian ni membantu?</span><button type="button" data-v="yes" aria-label="Ya, membantu">👍</button><button type="button" data-v="no" aria-label="Tak membantu">👎</button>',
          '<span>Was this section helpful?</span><button type="button" data-v="yes" aria-label="Yes, helpful">👍</button><button type="button" data-v="no" aria-label="Not helpful">👎</button>');
        r.addEventListener('click', function (e) {
          var btn = e.target.closest('button'); if (!btn) return;
          BQA.track('section_feedback', { section: id, helpful: btn.dataset.v });
          voted[id] = btn.dataset.v; BQA.ls.set('qa-rate', voted); thanks(btn.dataset.v);
        });
      }
      holder.appendChild(r);
    });
  }

  /* ---------- Header: garis + bayang bila scroll ---------- */
  function initHeaderScroll() {
    var h = doc.querySelector('.site-header');
    if (!h) return;
    var on = null, tick = false;
    function update() {
      tick = false;
      var s = (window.scrollY || doc.documentElement.scrollTop) > 8;
      if (s !== on) { on = s; h.classList.toggle('is-scrolled', s); }
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Animasi scroll ---------- */
  function initReveal() {
    var els = doc.querySelectorAll('.reveal');
    if (!els.length) return;
    if (BQA.reducedMotion() || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
    /* Pastikan tiada kandungan tersorok kalau observer lambat */
    setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 2500);
  }

  /* ---------- Butang salin untuk blok kod ---------- */
  function initCopyButtons() {
    doc.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var el = doc.getElementById(btn.getAttribute('data-copy-target'));
        if (!el) return;
        BQA.copy(el.innerText).then(function () { BQA.toast(BQA.t('Disalin ke clipboard.', 'Copied to clipboard.')); })
          .catch(function () { BQA.toast(BQA.t('Tak dapat salin. Pilih teks dan tekan Ctrl/Cmd+C.', 'Couldn\'t copy. Select the text and press Ctrl/Cmd+C.')); });
      });
    });
  }

  /* ---------- Tukar bahasa: ingat pilihan, kekal di bahagian sama ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-lang-switch]');
    if (!a) return;
    var to = a.getAttribute('data-lang-switch');
    BQA.ls.set('bqa-lang', to);
    BQA.track('language_switch', { from: BQA.lang, to: to });
    if (location.hash) { e.preventDefault(); location.href = a.href.split('#')[0] + location.hash; }
  });

  /* ---------- App (PWA): offline + butang "Pasang app" ---------- */
  function initApp() {
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register(BQA.root + 'sw.js').catch(function (e) { if (window.console) console.warn('[BelajarQA] SW', e); });
    }
    if (standalone) return;                       // dah dipasang: tak perlu butang
    var btns = doc.querySelectorAll('[data-install]'), deferred = null;
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    function show() { btns.forEach(function (b) { b.hidden = false; }); }
    function hide() { btns.forEach(function (b) { b.hidden = true; }); }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; show(); });
    window.addEventListener('appinstalled', function () { hide(); deferred = null; BQA.track('pwa_installed', {}); BQA.toast(BQA.t('Siap! App Belajar QA dah ada kat home screen korang 🎉', 'Done! Belajar QA is now on your home screen 🎉')); });
    if (ios) show();                              // Safari iPhone tiada prompt: tunjuk cara manual
    /* Langkah manual (iPhone / browser tanpa prompt): kotak kecil terus bawah butang, bukan toast */
    function toggleTip(b) {
      var tip = b.nextElementSibling && b.nextElementSibling.classList.contains('install-tip') ? b.nextElementSibling : null;
      if (tip) { tip.remove(); b.setAttribute('aria-expanded', 'false'); return; }
      tip = doc.createElement('div');
      tip.className = 'install-tip'; tip.id = 'install-tip-' + Math.random().toString(36).slice(2, 7);
      tip.setAttribute('role', 'note');
      tip.innerHTML = ios
        ? BQA.t('<b>Tambah ke home screen iPhone:</b><ol><li>Dalam Safari, tekan <span class="k">⋯</span> atau ikon Share <span class="k">⬆️</span></li><li>Pilih <b>"Add to Home Screen"</b></li><li>Tekan <b>"Add"</b>. Siap!</li></ol>',
                '<b>Add to your iPhone home screen:</b><ol><li>In Safari, tap <span class="k">⋯</span> or the Share icon <span class="k">⬆️</span></li><li>Choose <b>"Add to Home Screen"</b></li><li>Tap <b>"Add"</b>. Done!</li></ol>')
        : BQA.t('<b>Tambah ke home screen:</b><ol><li>Buka menu browser <span class="k">⋮</span></li><li>Pilih <b>"Install app"</b> atau <b>"Add to Home screen"</b></li></ol>',
                '<b>Add to your home screen:</b><ol><li>Open the browser menu <span class="k">⋮</span></li><li>Choose <b>"Install app"</b> or <b>"Add to Home screen"</b></li></ol>');
      var close = doc.createElement('button');
      close.type = 'button'; close.className = 'install-tip-x'; close.setAttribute('aria-label', BQA.t('Tutup', 'Close')); close.textContent = '×';
      close.addEventListener('click', function () { tip.remove(); b.setAttribute('aria-expanded', 'false'); b.focus(); });
      tip.appendChild(close);
      b.insertAdjacentElement('afterend', tip);
      b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', tip.id);
      tip.scrollIntoView({ block: 'nearest', behavior: BQA.reducedMotion() ? 'auto' : 'smooth' });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        BQA.track('pwa_install_click', { platform: deferred ? 'prompt' : (ios ? 'ios' : 'other') });
        if (deferred) {
          deferred.prompt();
          deferred.userChoice.then(function (r) { BQA.track('pwa_install_choice', { outcome: r.outcome }); deferred = null; if (r.outcome === 'accepted') hide(); });
          return;
        }
        toggleTip(b);
      });
    });
  }

  /* ---------- Link luar ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[target=_blank]');
    if (a) BQA.track('outbound_click', { url: a.href });
    var eb = e.target.closest && e.target.closest('a[data-ebook]');
    if (eb) BQA.track('ebook_download', { ebook_lang: eb.getAttribute('data-ebook'), page_lang: BQA.lang });
    var af = e.target.closest && e.target.closest('[data-affiliate] a[href]');
    if (af) {
      var box = af.closest('[data-affiliate]'), host = '';
      try { host = new URL(af.href).hostname; } catch (err) {}
      BQA.track('affiliate_click', { affiliate_item: box.getAttribute('data-affiliate'), link_domain: host, page_lang: BQA.lang });
    }
  });

  /* ---------- Butang kongsi: telefon guna share sheet sendiri, desktop buka menu kecil ---------- */
  function initShare() {
    var bar = doc.querySelector('[data-share]'); if (!bar) return;
    var url = bar.getAttribute('data-url'), title = bar.getAttribute('data-title'), page = (doc.body && doc.body.getAttribute('data-page')) || location.pathname;
    var menu = bar.querySelector('details'), sum = menu.querySelector('summary');
    sum.addEventListener('click', function (e) {
      /* Share sheet hanya untuk skrin sentuh (telefon/tablet); desktop dapat menu socmed */
      var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
      if (!navigator.share || !touch) return;
      e.preventDefault();
      navigator.share({ title: title, url: url }).then(function () { BQA.track('share', { method: 'native', page: page }); }, function () {});
    });
    doc.addEventListener('click', function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; sum.focus(); } });
    bar.addEventListener('click', function (e) {
      var a = e.target.closest('[data-share-to]');
      if (a) { BQA.track('share', { method: a.getAttribute('data-share-to'), page: page }); menu.open = false; }
      if (e.target.closest('[data-share-copy]')) {
        menu.open = false;
        BQA.copy(url).then(function () { BQA.toast(BQA.t('Link disalin. Tampal kat mana-mana socmed.', 'Link copied. Paste it anywhere.')); BQA.track('share', { method: 'copy', page: page }); });
      }
    });
  }

  /* ---------- Kaunter pelawat (Abacus): kira sekali bagi setiap browser ---------- */
  var COUNTER = 'https://abacus.jasoncameron.dev/';
  function counted() { try { return !!localStorage.getItem('bqa-visit'); } catch (e) { return true; } }
  BQA.visitors = function () {
    if (BQA._visitors) return BQA._visitors;
    var first = !counted();
    /* Salinan local (preview/test) guna kaunter berasingan supaya kiraan sebenar tak terusik */
    var key = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'visitors-dev' : 'visitors';
    /* Kalau servis kaunter tergantung, berhenti tunggu lepas VISIT_TIMEOUT ms (jangan biar skrin TV static selamanya) */
    var ctl = window.AbortController ? new AbortController() : null;
    var req = fetch(COUNTER + (first ? 'hit' : 'get') + '/belajarqa/' + key, { cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('counter ' + r.status); return r.json(); })
      .then(function (d) {
        if (typeof d.value !== 'number' || d.value < 0) throw new Error('counter value');
        if (first) { try { localStorage.setItem('bqa-visit', String(Date.now())); } catch (e) {} }
        try { localStorage.setItem('bqa-visit-count', String(d.value)); } catch (e) {}
        return d.value;
      });
    var timeout = new Promise(function (_, reject) {
      setTimeout(function () { if (ctl) ctl.abort(); reject(new Error('counter timeout')); }, BQA.VISIT_TIMEOUT);
    });
    BQA._visitors = Promise.race([req, timeout]);
    return BQA._visitors;
  };
  BQA.VISIT_TIMEOUT = 6000;
  /* Kiraan terakhir yang browser ni pernah nampak (untuk bila kaunter down) */
  BQA.visitorsCached = function () {
    try { var n = parseInt(localStorage.getItem('bqa-visit-count'), 10); return n > 0 ? n : null; } catch (e) { return null; }
  };

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    initTheme(); initNav(); initLessons(); initRateBlocks(); initReveal(); initHeaderScroll(); initCopyButtons();
    initApp(); initShare();
    /* Pelawat baru dikira walaupun mula dari page lain (homepage baca kiraan dalam tv-counter.js) */
    if (!counted() && !doc.querySelector('[data-visitors]')) BQA.visitors().catch(function () {});
    updatePill(); P.on(updatePill);
    var y = doc.querySelector('[data-year]'); if (y) y.textContent = new Date().getFullYear();
  });
})();
