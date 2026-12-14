/* Belajar QA: sijil penyelesaian modul (dijana dalam browser, tiada server).
   Cara guna: <section data-cert="fundamentals"><div data-cert-body></div></section>
              data-cert="all" = sijil program penuh (selepas 6 sijil modul).
   Syarat: semua pelajaran modul siap + lulus kuiz sijil (data/cert-quiz.json, 80%).
   Nama hanya disimpan dalam localStorage. Sijil ni bukan kelayakan rasmi dan tak boleh disahkan. */
(function () {
  'use strict';
  var BQA = window.BQA, P = BQA.progress, esc = BQA.esc, doc = document;
  var NAME_KEY = 'bqa-cert-name';
  var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  var PREFIX = { start: 'START', fundamentals: 'FUND', manual: 'MAN', automation: 'AUTO', tools: 'TOOL', career: 'CAR', all: 'HERO' };
  var LANG_KEY = 'bqa-cert-lang';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* Teks sijil ikut bahasa (BM / English) */
  var T = {
    ms: {
      head: 'SIJIL PENYELESAIAN MODUL', headAll: 'SIJIL PENYELESAIAN PROGRAM', certify: 'Dengan ini disahkan bahawa',
      done: 'telah berjaya melengkapkan modul', doneAll: 'telah berjaya melengkapkan semua modul program',
      date: 'TARIKH', code: 'KOD SIJIL', final: 'Belajar QA: Dari Zero ke QA Hero',
      foot: 'Sijil pembelajaran kendiri dari belajarqa.my. Bukan kelayakan rasmi atau akreditasi.',
      sub: function (n, sc) { return n + ' pelajaran · Skor kuiz sijil ' + sc + '%'; },
      subAll: function (m, n, sc) { return m + ' modul · ' + n + ' pelajaran · Purata skor kuiz sijil ' + sc + '%'; },
      month: BULAN,
      post: function (title, sc, all) {
        return (all ? 'Alhamdulillah, saya dah lengkapkan semua modul program ' + title + ' 🎓'
                    : 'Saya baru siapkan modul ' + title + ' di Belajar QA 🎓') +
          '\n\nSkor kuiz sijil: ' + sc + '%.\n\nBelajar software testing dari kosong dalam Bahasa Melayu dan English, percuma: https://belajarqa.my/?utm_source=linkedin_cert' +
          '\n\n#QA #SoftwareTesting #BelajarQA #QATester';
      }
    },
    en: {
      head: 'CERTIFICATE OF COMPLETION', headAll: 'CERTIFICATE OF PROGRAM COMPLETION', certify: 'This is to certify that',
      done: 'has successfully completed the module', doneAll: 'has successfully completed all modules of the program',
      date: 'DATE', code: 'CERTIFICATE ID', final: 'Belajar QA: From Zero to QA Hero',
      foot: 'Self-paced learning certificate from belajarqa.my. Not an official qualification or accreditation.',
      sub: function (n, sc) { return n + ' lesson' + (n === 1 ? '' : 's') + ' · Certificate quiz score ' + sc + '%'; },
      subAll: function (m, n, sc) { return m + ' modules · ' + n + ' lessons · Average certificate quiz score ' + sc + '%'; },
      month: MONTHS,
      post: function (title, sc, all) {
        return (all ? 'I have completed all modules of the ' + title + ' program 🎓'
                    : 'I just completed the ' + title + ' module on Belajar QA 🎓') +
          '\n\nCertificate quiz score: ' + sc + '%.\n\nLearn software testing from zero, for free (also available in Bahasa Melayu): https://belajarqa.my/en/?utm_source=linkedin_cert' +
          '\n\n#QA #SoftwareTesting #BelajarQA #QATester';
      }
    }
  };

  function tarikh(ts, lang) { var d = new Date(ts); return d.getDate() + ' ' + (T[lang] || T.ms).month[d.getMonth()] + ' ' + d.getFullYear(); }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return ('000000' + h.toString(36).toUpperCase()).slice(-6);
  }
  function certCode(id, name, ts) { return 'BQA-' + PREFIX[id] + '-' + hash(name.trim().toLowerCase() + '|' + id + '|' + new Date(ts).toISOString().slice(0, 10)); }

  /* ---------- Lukis sijil (A4 landscape, sentiasa tema cerah untuk cetak) ---------- */
  var INK = '#21143F', MUTE = '#6E6878', PRI = '#7954DB', LAV = '#B79AF7', LINE = '#E3DDEF';
  var PAL = { H: '#6B4426', S: '#F2C29B', E: '#21143F', B: PRI, P: '#3D3270', F: INK, L: 'rgba(121,84,219,.28)', G: '#157F3B', Y: '#F5B83D', O: '#A86A10', W: LAV, R: '#B42318', k: INK };
  function fontVar(n, fb) { return getComputedStyle(doc.documentElement).getPropertyValue(n).trim() || fb; }
  function fitText(ctx, text, max, size, weight, family) {
    do { ctx.font = weight + ' ' + size + 'px ' + family; size -= 4; } while (ctx.measureText(text).width > max && size > 28);
  }
  function drawCert(o) {
    var L = T[o.lang] || T.ms, W = 2000, H = 1414, cv = doc.createElement('canvas'), ctx = cv.getContext('2d');
    cv.width = W; cv.height = H;
    var HEAD = fontVar('--font-head', 'sans-serif'), BODY = fontVar('--font-body', 'sans-serif'), CODE = fontVar('--font-code', 'monospace');
    ctx.fillStyle = '#F6F4FA'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(60, 60, W - 120, H - 120);
    ctx.lineWidth = 8; ctx.strokeStyle = PRI; ctx.strokeRect(60, 60, W - 120, H - 120);
    ctx.lineWidth = 2; ctx.strokeStyle = LAV; ctx.strokeRect(88, 88, W - 176, H - 176);
    // bucu pixel
    ctx.fillStyle = LAV;
    [[88, 88, 1, 1], [W - 88, 88, -1, 1], [88, H - 88, 1, -1], [W - 88, H - 88, -1, -1]].forEach(function (c) {
      [[0, 0], [16, 0], [32, 0], [0, 16], [0, 32], [16, 16]].forEach(function (p) {
        ctx.fillRect(c[0] + c[2] * (p[0] + 8) - (c[2] < 0 ? 16 : 0), c[1] + c[3] * (p[1] + 8) - (c[3] < 0 ? 16 : 0), 16, 16);
      });
    });
    // logo
    ctx.fillStyle = PRI;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(160, 160, 88, 88, 20); ctx.fill(); } else ctx.fillRect(160, 160, 88, 88);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(182, 206); ctx.lineTo(198, 222); ctx.lineTo(228, 188); ctx.stroke();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = '800 48px ' + HEAD; ctx.fillStyle = INK; ctx.fillText('Belajar', 272, 206);
    var bw = ctx.measureText('Belajar ').width; ctx.fillStyle = PRI; ctx.fillText('QA', 272 + bw, 206);
    // watak pixel + tick (kanan atas)
    var px = BQA.px, U = 9, ox = Math.round((W - 300) / U), oy = Math.round(150 / U);
    if (px) {
      if (o.final) px.draw(ctx, px.S.CROWN, ox + 1.5, oy - 4, U, 1, PAL);
      px.draw(ctx, px.S.BODY_UP, ox, oy, U, 1, PAL);
      px.draw(ctx, px.S.LEGS[0], ox, oy + 10, U, 1, PAL);
      px.draw(ctx, px.S.CHECK, ox + 12, oy + 5, U, 1, PAL);
    }
    // teks utama
    ctx.textAlign = 'center';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.font = '800 36px ' + HEAD; ctx.fillStyle = PRI;
    ctx.fillText(o.final ? L.headAll : L.head, W / 2, 420);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.font = '400 34px ' + BODY; ctx.fillStyle = MUTE; ctx.fillText(L.certify, W / 2, 510);
    fitText(ctx, o.name, 1500, 104, 800, HEAD); ctx.fillStyle = INK; ctx.fillText(o.name, W / 2, 630);
    ctx.fillStyle = LINE; ctx.fillRect(W / 2 - 520, 700, 1040, 4);
    ctx.font = '400 34px ' + BODY; ctx.fillStyle = MUTE;
    ctx.fillText(o.final ? L.doneAll : L.done, W / 2, 780);
    fitText(ctx, o.title, 1500, 72, 800, HEAD); ctx.fillStyle = PRI; ctx.fillText(o.title, W / 2, 875);
    ctx.font = '400 32px ' + BODY; ctx.fillStyle = MUTE; ctx.fillText(o.sub, W / 2, 955);
    // pingat
    if (px) px.draw(ctx, px.S.MEDAL, (W / 2) / 12 - 4.5, 1050 / 12, 12, 1, PAL);
    // tarikh & kod
    ctx.textAlign = 'left'; ctx.font = '600 24px ' + BODY; ctx.fillStyle = MUTE; ctx.fillText(L.date, 220, 1120);
    ctx.font = '700 36px ' + HEAD; ctx.fillStyle = INK; ctx.fillText(o.date, 220, 1170);
    ctx.textAlign = 'right'; ctx.font = '600 24px ' + BODY; ctx.fillStyle = MUTE; ctx.fillText(L.code, W - 220, 1120);
    ctx.font = '500 34px ' + CODE; ctx.fillStyle = INK; ctx.fillText(o.code, W - 220, 1170);
    ctx.textAlign = 'center'; ctx.font = '400 24px ' + BODY; ctx.fillStyle = MUTE;
    ctx.fillText(L.foot, W / 2, 1290);
    return cv;
  }
  function fontsReady() {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    var H = fontVar('--font-head', 'sans-serif'), B = fontVar('--font-body', 'sans-serif'), C = fontVar('--font-code', 'monospace');
    return Promise.all(['800 40px ' + H, '700 40px ' + H, '400 30px ' + B, '600 30px ' + B, '500 30px ' + C].map(function (f) { return doc.fonts.load(f).catch(function () {}); }))
      .then(function () { return doc.fonts.ready; });
  }

  /* ---------- Cetak / simpan PDF ---------- */
  function printImage(src) {
    var box = doc.getElementById('cert-print');
    if (!box) { box = doc.createElement('div'); box.id = 'cert-print'; box.setAttribute('aria-hidden', 'true'); doc.body.appendChild(box); }
    box.innerHTML = '<img alt="" src="' + src + '">';
    doc.body.classList.add('print-cert');
    var done = function () { doc.body.classList.remove('print-cert'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    var img = box.querySelector('img');
    var go = function () { window.print(); setTimeout(done, 1000); };
    if (img.complete) go(); else img.onload = go;
  }

  /* ---------- Komponen ---------- */
  function Cert(el, id, lessons, quiz) {
    this.el = el; this.body = el.querySelector('[data-cert-body]') || el;
    this.id = id; this.meta = lessons; this.quizData = quiz;
    this.mod = lessons.modules.filter(function (m) { return m.id === id; })[0] || null;
    this.quizOpen = false; this.result = null;
    var self = this;
    P.on(function () { if (!self.quizOpen) self.render(); });
    this.render();
  }
  Cert.prototype.render = function () {
    var d = P.data(), c = d.certs[this.id];
    if (this.id === 'all') return this.renderAll(d);
    if (!this.mod) return;
    if (c) return this.renderCert(c);
    var m = this.mod, todo = m.lessons.filter(function (l) { return !d.lessons[l.id]; });
    var done = m.lessons.length - todo.length, n = (this.quizData.modules[this.id] || []).length;
    if (todo.length) {
      var pct = Math.round(done / m.lessons.length * 100);
      this.body.innerHTML = '<div class="cert-lock"><p><span aria-hidden="true">🔒</span> ' + BQA.t('<b>Siapkan semua pelajaran dalam modul ni dulu.</b> Lepas tu, jawab ' + n + ' soalan kuiz sijil (lulus ' + this.quizData.pass + '%) untuk dapat sijil.', '<b>Finish all the lessons in this module first.</b> Then answer ' + n + ' certificate quiz questions (pass mark ' + this.quizData.pass + '%) to get your certificate.') + '</p>' +
        '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + BQA.t('Pelajaran siap', 'Lessons done') + '"><i style="width:' + pct + '%"></i></div>' +
        '<small class="muted">' + done + ' / ' + m.lessons.length + BQA.t(' pelajaran siap · Belum: ', ' lessons done · Still to do: ') +
        todo.map(function (l) { return '<a href="#' + esc(l.id) + '">' + esc(l.title) + '</a>'; }).join(', ') + '</small></div>';
      return;
    }
    if (this.quizOpen) return this.renderQuiz();
    this.body.innerHTML = '<p><span class="tag ok">' + BQA.t('Semua pelajaran siap', 'All lessons done') + '</span></p><p>' + BQA.t('Jawab <b>' + n + ' soalan</b> tentang modul ni. Lulus <b>' + this.quizData.pass + '%</b> untuk buka sijil. Boleh cuba berapa kali pun.', 'Answer <b>' + n + ' questions</b> about this module. Score <b>' + this.quizData.pass + '%</b> to unlock your certificate. You can try as many times as you like.') + '</p>' +
      '<button type="button" class="btn" data-cert-start>' + BQA.t('Mula kuiz sijil', 'Start certificate quiz') + ' <span class="arr" aria-hidden="true">→</span></button>';
    var self = this;
    this.body.querySelector('[data-cert-start]').addEventListener('click', function () {
      self.quizOpen = true; self.result = null; self.order = null; self.render();
      var f = self.body.querySelector('legend'); if (f) { f.setAttribute('tabindex', '-1'); f.focus(); }
      BQA.track('cert_quiz_start', { module: self.id });
    });
  };

  Cert.prototype.renderQuiz = function () {
    var self = this, qs = this.quizData.modules[this.id], r = this.result;
    if (!this.order) this.order = qs.map(function (_, i) { return i; });
    var html = '<form class="cert-quiz" novalidate>' + this.order.map(function (qi, k) {
      var q = qs[qi], wrong = r && r.ans[qi] !== q.a;
      return '<fieldset class="cq' + (r ? (wrong ? ' no' : ' ok') : '') + '"><legend>' + (k + 1) + '. ' + esc(q.q) + '</legend>' +
        q.o.map(function (t, oi) {
          var id = 'cq-' + self.id + '-' + qi + '-' + oi;
          return '<label for="' + id + '"><input type="radio" id="' + id + '" name="cq' + qi + '" value="' + oi + '"' + (r && r.ans[qi] === oi ? ' checked' : '') + (r ? ' disabled' : '') + '> <span>' + esc(t) + '</span></label>';
        }).join('') + (wrong ? '<p class="cq-e"><b>' + BQA.t('Belum tepat.', 'Not quite.') + '</b> ' + esc(q.e) + '</p>' : '') + '</fieldset>';
    }).join('');
    if (r) {
      html += '<div class="fb no" role="status">' + BQA.t('<b>Skor ' + r.pct + '%.</b> Perlu ' + this.quizData.pass + '% untuk lulus. Baca semula penerangan di atas, kemudian cuba lagi.', '<b>Score ' + r.pct + '%.</b> You need ' + this.quizData.pass + '% to pass. Read the explanations above again, then try again.') + '</div>' +
        '<div class="btn-row"><button type="button" class="btn" data-cert-retry>' + BQA.t('Cuba lagi', 'Try again') + '</button></div>';
    } else {
      html += '<div class="btn-row"><button type="submit" class="btn">' + BQA.t('Hantar jawapan', 'Submit answers') + '</button></div>';
    }
    this.body.innerHTML = html + '</form>';
    var form = this.body.querySelector('form');
    form.addEventListener('submit', function (e) { e.preventDefault(); self.submit(form); });
    var rt = this.body.querySelector('[data-cert-retry]');
    if (rt) rt.addEventListener('click', function () {
      self.result = null;
      self.order = self.order.slice().sort(function () { return Math.random() - 0.5; });
      self.render();
      var f = self.body.querySelector('legend'); if (f) { f.setAttribute('tabindex', '-1'); f.focus(); }
    });
  };
  Cert.prototype.submit = function (form) {
    var qs = this.quizData.modules[this.id], ans = {}, missing = 0;
    qs.forEach(function (q, i) {
      var c = form.querySelector('input[name="cq' + i + '"]:checked');
      if (c) ans[i] = +c.value; else missing++;
    });
    if (missing) { BQA.toast(BQA.t('Jawab semua ' + qs.length + ' soalan dulu (' + missing + ' belum dijawab).', 'Answer all ' + qs.length + ' questions first (' + missing + ' not answered yet).')); return; }
    var ok = qs.filter(function (q, i) { return ans[i] === q.a; }).length, pct = Math.round(ok / qs.length * 100);
    BQA.track('cert_quiz_submit', { module: this.id, score: pct });
    if (pct >= this.quizData.pass) {
      this.quizOpen = false;
      var d = P.data(); d.certs[this.id] = { score: pct, at: Date.now() };
      P.save(d);
      BQA.toast(BQA.t('Tahniah! Korang lulus dengan ' + pct + '%. Sijil dah dibuka.', 'Congratulations! You passed with ' + pct + '%. Your certificate is unlocked.'));
      if (BQA.px) BQA.px.burst(this.body, { mode: 'rain', n: 40, colors: ['G', 'W', 'Y', 'B'], ms: 1800 });
      var inp = this.body.querySelector('input[name=cert-name]'); if (inp) inp.focus();
    } else {
      this.result = { ans: ans, pct: pct };
      this.renderQuiz();
      var fb = this.body.querySelector('.fb'); if (fb) { fb.setAttribute('tabindex', '-1'); fb.focus(); }
    }
  };

  /* Di mana nama sijil disimpan: ikut keadaan log masuk (nama disegerak ke akaun bila log masuk, lihat sync.js KEYS) */
  function nameNote() {
    var A = BQA.account;
    if (A && A.signedIn && A.signedIn())
      return BQA.t('Nama disimpan dalam browser ni dan dalam akaun korang, supaya sama di semua device.', 'Your name is saved in this browser and in your account, so it is the same on every device.');
    if (A && A.enabled)
      return BQA.t('Nama disimpan dalam browser ni. Kalau korang log masuk, ia juga disimpan dalam akaun korang.', 'Your name is saved in this browser. If you sign in, it is also saved in your account.');
    return BQA.t('Nama disimpan dalam browser ni je dan tak dihantar ke mana-mana.', 'Your name is saved only in this browser and is not sent anywhere.');
  }

  /* Borang nama + pratonton sijil */
  Cert.prototype.formHTML = function (lead) {
    var nm = BQA.ls.get(NAME_KEY, ''), lang = BQA.ls.get(LANG_KEY, BQA.lang) === 'en' ? 'en' : 'ms';
    var fid = 'cert-name-' + this.id;
    return lead +
      '<form class="cert-form" novalidate><label for="' + fid + '">' + BQA.t('Nama penuh untuk sijil', 'Full name for the certificate') + '</label>' +
      '<div class="cert-form-row"><input id="' + fid + '" name="cert-name" type="text" maxlength="60" autocomplete="name" required value="' + esc(nm) + '" placeholder="' + BQA.t('Contoh: Nur Aisyah binti Ahmad', 'Example: Nur Aisyah binti Ahmad') + '">' +
      '<button type="submit" class="btn">' + BQA.t('Jana sijil', 'Create certificate') + '</button></div>' +
      '<small class="muted">' + nameNote() + '</small>' +
      '<div class="cert-lang"><span id="' + fid + '-lang">' + BQA.t('Bahasa sijil', 'Certificate language') + '</span><div class="seg" role="group" aria-labelledby="' + fid + '-lang">' +
      '<button type="button" data-lang="ms" aria-pressed="' + (lang === 'ms') + '">Bahasa Melayu</button>' +
      '<button type="button" data-lang="en" aria-pressed="' + (lang === 'en') + '">English</button></div></div></form>' +
      '<div class="cert-out" hidden><img class="cert-img" alt=""><div class="btn-row">' +
      '<a class="btn" data-cert-dl>' + BQA.t('Muat turun PNG', 'Download PNG') + '</a>' +
      '<button type="button" class="btn ghost" data-cert-print>' + BQA.t('Cetak / simpan PDF', 'Print / save as PDF') + '</button>' +
      '<button type="button" class="btn li" data-cert-share aria-expanded="false"><span class="li-mark" aria-hidden="true">in</span> ' + BQA.t('Kongsi di LinkedIn', 'Share on LinkedIn') + '</button>' +
      '<a class="btn ghost" data-cert-li target="_blank" rel="noopener">' + BQA.t('Tambah ke profil LinkedIn', 'Add to LinkedIn profile') + '</a></div>' +
      '<div class="cert-share" hidden>' +
        '<h3>' + BQA.t('Kongsi sijil sebagai post LinkedIn', 'Share your certificate as a LinkedIn post') + '</h3>' +
        '<div class="cert-lang post-lang"><span id="' + fid + '-plang">' + BQA.t('Bahasa post', 'Post language') + '</span><div class="seg" role="group" aria-labelledby="' + fid + '-plang">' +
          '<button type="button" data-post-lang="ms" aria-pressed="true">Bahasa Melayu</button>' +
          '<button type="button" data-post-lang="en" aria-pressed="false">English</button></div></div>' +
        '<label for="' + fid + '-post">' + BQA.t('Teks post (boleh ubah)', 'Post text (you can edit it)') + '</label>' +
        '<textarea id="' + fid + '-post" rows="7" data-cert-post></textarea>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn li" data-cert-native hidden>' + BQA.t('Kongsi gambar + teks', 'Share image + text') + '</button>' +
          '<button type="button" class="btn li" data-cert-open>' + BQA.t('Buka LinkedIn', 'Open LinkedIn') + '</button>' +
          '<button type="button" class="btn ghost" data-cert-copy>' + BQA.t('Salin teks', 'Copy text') + '</button>' +
        '</div>' +
        '<p class="muted cert-native-tip" hidden>' + BQA.t('Di telefon: klik <b>Kongsi gambar + teks</b> dan pilih app LinkedIn.', 'On your phone: tap <b>Share image + text</b> and choose the LinkedIn app.') + '</p>' +
        '<ol class="cert-steps"><li>' + BQA.t('Klik <b>Buka LinkedIn</b>. Gambar sijil akan dimuat turun, teks post disalin, dan kotak post LinkedIn dibuka dengan teks tu.', 'Click <b>Open LinkedIn</b>. The certificate image will be downloaded, the post text copied, and the LinkedIn post box opened with that text.') + '</li>' +
        '<li>' + BQA.t('Dalam LinkedIn, klik ikon <b>gambar</b> dan pilih fail sijil yang baru dimuat turun.', 'In LinkedIn, click the <b>image</b> icon and choose the certificate file you just downloaded.') + '</li>' +
        '<li>' + BQA.t('Semak teks, kemudian klik <b>Post</b>.', 'Check the text, then click <b>Post</b>.') + '</li></ol>' +
        '<p class="muted cert-share-note">' + BQA.t('Belajar QA tak post apa-apa bagi pihak korang. Korang yang tekan Post sendiri.', 'Belajar QA does not post anything for you. You press Post yourself.') + '</p>' +
      '</div></div>' +
      '<div class="box note cert-note">' + BQA.t('<b>Tentang sijil ni:</b> ia sijil pembelajaran kendiri dari Belajar QA, dijana dalam browser korang. Ia <b>bukan kelayakan rasmi atau akreditasi</b>, dan majikan tak boleh sahkan kod sijil. Untuk kelayakan yang diiktiraf industri, rujuk ISTQB Foundation (CTFL).', '<b>About this certificate:</b> it is a self-paced learning certificate from Belajar QA, created in your browser. It is <b>not an official qualification or accreditation</b>, and employers cannot verify the certificate code. For an industry-recognised qualification, look at ISTQB Foundation (CTFL).') + '</div>';
  };
  Cert.prototype.bindForm = function (spec) {
    var self = this, form = this.body.querySelector('.cert-form'), input = form.querySelector('input');
    var lang = BQA.ls.get(LANG_KEY, BQA.lang) === 'en' ? 'en' : 'ms';
    form.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        lang = b.getAttribute('data-lang'); BQA.ls.set(LANG_KEY, lang);
        form.querySelectorAll('[data-lang]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        BQA.track('cert_language', { module: self.id, lang: lang });
        if (input.value.trim()) gen();
      });
    });
    function gen() {
      var name = input.value.replace(/\s+/g, ' ').trim();
      if (name.length < 2) { input.setAttribute('aria-invalid', 'true'); BQA.toast(BQA.t('Isi nama penuh dulu.', 'Fill in your full name first.')); input.focus(); return; }
      input.removeAttribute('aria-invalid');
      BQA.ls.set(NAME_KEY, name);
      var code = certCode(self.id, name, spec.at);
      fontsReady().then(function () {
        var L = T[lang], title = self.id === 'all' ? L.final : spec.title;
        var cv = drawCert({ name: name, title: title, sub: spec.sub(L), date: tarikh(spec.at, lang), code: code, final: self.id === 'all', lang: lang });
        var url = cv.toDataURL('image/png'), out = self.body.querySelector('.cert-out');
        var img = out.querySelector('img');
        img.src = url; img.alt = BQA.t('Sijil' + (lang === 'en' ? ' (English) ' : ' ') + title + ' untuk ' + name + ', kod ' + code,
          'Certificate' + (lang === 'en' ? ' (English) ' : ' (Malay) ') + title + ' for ' + name + ', code ' + code);
        var dl = out.querySelector('[data-cert-dl]'); dl.href = url;
        dl.download = (lang === 'en' ? 'certificate-belajarqa-' : 'sijil-belajarqa-') + self.id + '.png';
        var d = new Date(spec.at);
        out.querySelector('[data-cert-li]').href = 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME' +
          '&name=' + encodeURIComponent(title) + '&organizationName=' + encodeURIComponent('Belajar QA') +
          '&issueYear=' + d.getFullYear() + '&issueMonth=' + (d.getMonth() + 1) +
          '&certUrl=' + encodeURIComponent('https://belajarqa.my/' + (lang === 'en' ? 'en/' : '') + '?utm_source=linkedin_profile') + '&certId=' + encodeURIComponent(code);
        out.querySelector('[data-cert-print]').onclick = function () { printImage(url); BQA.track('cert_print', { module: self.id }); };
        self.bindShare(out, { url: url, file: dl.download, lang: lang, text: function (pl) {
          var t = self.id === 'all' ? T[pl].final : title;
          return T[pl].post(t, spec.score, self.id === 'all');
        } });
        dl.onclick = function () { BQA.track('cert_download', { module: self.id }); };
        out.hidden = false;
        if (spec.track) BQA.track('cert_generate', { module: self.id, lang: lang });
      });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); spec.track = true; gen(); });
    if (input.value.trim()) gen();
  };

  /* Kongsi ke LinkedIn: Web Share (fail gambar) bila ada, kalau tak: muat turun + salin teks + buka kotak post */
  Cert.prototype.bindShare = function (out, o) {
    var self = this, panel = out.querySelector('.cert-share'), btn = out.querySelector('[data-cert-share]');
    var ta = panel.querySelector('[data-cert-post]'), nat = panel.querySelector('[data-cert-native]');
    // Bahasa post: ikut bahasa sijil secara default, boleh tukar sendiri
    var plBtns = panel.querySelectorAll('[data-post-lang]');
    function setPostLang(pl, force) {
      plBtns.forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-post-lang') === pl)); });
      if (force || !ta.dataset.edited) { ta.value = o.text(pl); delete ta.dataset.edited; }
      panel.dataset.postLang = pl;
    }
    plBtns.forEach(function (x) {
      x.onclick = function () { setPostLang(x.getAttribute('data-post-lang'), true); BQA.track('cert_post_language', { module: self.id, lang: x.getAttribute('data-post-lang') }); };
    });
    setPostLang(o.lang, false);
    ta.oninput = function () { ta.dataset.edited = '1'; };
    btn.onclick = function () {
      var open = panel.hidden;
      panel.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (open) { ta.focus(); BQA.track('cert_share_open', { module: self.id }); }
    };
    var file = null;
    try {
      var bin = atob(o.url.split(',')[1]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      file = new File([arr], o.file, { type: 'image/png' });
    } catch (e) { file = null; }
    // hanya telefon/tablet: di sana app LinkedIn muncul dalam menu kongsi
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var canFiles = !!(touch && file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
    nat.hidden = !canFiles; panel.querySelector('.cert-native-tip').hidden = !canFiles;
    nat.onclick = function () {
      navigator.share({ files: [file], text: ta.value }).then(function () {
        BQA.track('cert_share', { module: self.id, method: 'native' });
      }).catch(function () {});
    };
    panel.querySelector('[data-cert-copy]').onclick = function () {
      BQA.copy(ta.value).then(function () { BQA.toast(BQA.t('Teks post disalin.', 'Post text copied.')); });
    };
    panel.querySelector('[data-cert-open]').onclick = function () {
      var a = doc.createElement('a'); a.href = o.url; a.download = o.file; doc.body.appendChild(a); a.click(); a.remove();
      BQA.copy(ta.value).then(function () { BQA.toast(BQA.t('Gambar dimuat turun dan teks disalin. Lampirkan gambar dalam LinkedIn.', 'Image downloaded and text copied. Attach the image in LinkedIn.')); });
      window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(ta.value), '_blank', 'noopener');
      BQA.track('cert_share', { module: self.id, method: 'linkedin_web' });
    };
  };

  Cert.prototype.renderCert = function (c) {
    var m = this.mod;
    this.body.innerHTML = this.formHTML('<p><span class="tag ok">' + BQA.t('Lulus', 'Passed') + ' · ' + c.score + '%</span> ' + BQA.t('Tahniah! Korang dah lengkapkan modul <b>' + esc(m.title) + '</b> pada ' + tarikh(c.at, 'ms') + '.', 'Congratulations! You completed the <b>' + esc(m.title) + '</b> module on ' + tarikh(c.at, 'en') + '.') + '</p>');
    this.bindForm({ title: m.title, score: c.score, sub: function (L) { return L.sub(m.lessons.length, c.score); }, at: c.at });
  };

  Cert.prototype.renderAll = function (d) {
    var mods = this.meta.modules, got = mods.filter(function (m) { return d.certs[m.id]; });
    var list = '<ul class="cert-list">' + mods.map(function (m) {
      var c = d.certs[m.id];
      return '<li class="' + (c ? 'earned' : '') + '"><span class="ci" aria-hidden="true">' + (c ? '🎓' : '🔒') + '</span>' +
        '<span><b>' + esc(m.title) + '</b><small>' + (c ? BQA.t('Lulus ', 'Passed ') + c.score + '% · ' + tarikh(c.at, BQA.lang) : BQA.t('Belum', 'Not yet')) + '</small></span>' +
        '<a class="btn small ' + (c ? 'soft' : 'ghost') + '" href="' + BQA.home + esc(m.page) + '#sijil">' + (c ? BQA.t('Lihat sijil', 'View certificate') : BQA.t('Buka modul', 'Open module')) + '</a></li>';
    }).join('') + '</ul>';
    if (got.length < mods.length) {
      this.body.innerHTML = list + '<p class="muted" style="margin-top:14px"><span aria-hidden="true">🔒</span> ' + BQA.t('Dapatkan semua ' + mods.length + ' sijil modul (' + got.length + ' / ' + mods.length + ' setakat ni) untuk buka <b>sijil program penuh</b>.', 'Get all ' + mods.length + ' module certificates (' + got.length + ' / ' + mods.length + ' so far) to unlock the <b>full program certificate</b>.') + '</p>';
      return;
    }
    var avg = Math.round(got.reduce(function (n, m) { return n + d.certs[m.id].score; }, 0) / got.length);
    var at = Math.max.apply(null, got.map(function (m) { return d.certs[m.id].at; }));
    var lessons = mods.reduce(function (n, m) { return n + m.lessons.length; }, 0);
    this.body.innerHTML = list + '<h3 style="margin-top:28px">' + BQA.t('Sijil program penuh', 'Full program certificate') + '</h3>' +
      this.formHTML('<p><span class="tag ok">' + BQA.t('Semua modul lulus', 'All modules passed') + '</span> ' + BQA.t('Korang dah lengkapkan semua ' + mods.length + ' modul. Syabas, QA Hero!', 'You have completed all ' + mods.length + ' modules. Well done, QA Hero!') + '</p>');
    this.bindForm({ title: T.ms.final, score: avg, sub: function (L) { return L.subAll(mods.length, lessons, avg); }, at: at });
  };

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var els = doc.querySelectorAll('[data-cert]');
    if (!els.length) return;
    Promise.all([BQA.loadJSON('data/lessons.json'), BQA.loadJSON('data/cert-quiz.json')]).then(function (r) {
      els.forEach(function (el) { el.__cert = new Cert(el, el.getAttribute('data-cert'), r[0], r[1]); });
    }).catch(function (err) { els.forEach(function (el) { BQA.loadError(el.querySelector('[data-cert-body]') || el, err); }); });
  });
  BQA.Cert = { draw: drawCert, code: certCode };
})();
