/* Belajar QA 2.0 — enjin kuiz boleh guna semula.
   Cara guna: <div data-quiz data-quiz-src="data/quiz.json" data-quiz-level="all"></div>
   Tambah soalan baru dalam data/quiz.json (level: beginner | intermediate | advanced). */
(function () {
  'use strict';
  var BQA = window.BQA, esc = BQA.esc, doc = document;
  var KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function Quiz(el, data, opts) {
    this.el = el; this.data = data; this.opts = opts || {};
    this.level = this.opts.level || 'all';
    this.start(false);
  }
  Quiz.prototype.levelLabel = function (id) {
    if (id === 'all') return BQA.t('Semua tahap', 'All levels');
    var l = this.data.levels.filter(function (x) { return x.id === id; })[0];
    return l ? l.label : id;
  };
  Quiz.prototype.start = function (shuffleIt) {
    var lv = this.level;
    var qs = this.data.questions.filter(function (q) { return lv === 'all' || q.level === lv; });
    this.qs = shuffleIt ? shuffle(qs) : qs;
    this.answers = this.qs.map(function () { return null; });
    this.i = 0; this.finished = false; this.reviewing = false;
    this.render();
  };
  Quiz.prototype.score = function () {
    var self = this;
    return this.answers.reduce(function (n, a, i) { return n + (a !== null && a === self.qs[i].a ? 1 : 0); }, 0);
  };
  Quiz.prototype.answeredCount = function () { return this.answers.filter(function (a) { return a !== null; }).length; };

  Quiz.prototype.header = function () {
    var self = this, levels = [{ id: 'all', label: BQA.t('Semua', 'All') }].concat(this.data.levels);
    var seg = '<div class="seg" role="group" aria-label="' + BQA.t('Pilih tahap kuiz', 'Choose quiz level') + '">' + levels.map(function (l) {
      return '<button type="button" data-level="' + l.id + '" aria-pressed="' + (self.level === l.id) + '">' + esc(l.label) + '</button>';
    }).join('') + '</div>';
    return '<div class="quiz-top">' + seg + '<span class="muted" data-quiz-meta>' + esc(this.levelLabel(this.level)) + ' · ' + BQA.t(this.qs.length + ' soalan', this.qs.length + (this.qs.length === 1 ? ' question' : ' questions')) + '</span></div>';
  };

  Quiz.prototype.render = function () {
    if (this.finished) return this.renderResult();
    var self = this, q = this.qs[this.i], ans = this.answers[this.i], n = this.qs.length;
    if (!q) { this.el.innerHTML = this.header() + '<p>' + BQA.t('Tiada soalan untuk tahap ni lagi.', 'No questions for this level yet.') + '</p>'; this.bind(); return; }
    var pct = Math.round(this.answeredCount() / n * 100);
    var dots = '<ol class="quiz-dots" aria-label="' + BQA.t('Navigasi soalan', 'Question navigation') + '">' + this.qs.map(function (qq, k) {
      var a = self.answers[k], cls = a === null ? '' : (a === qq.a ? 'ok' : 'no');
      var st = a === null ? BQA.t('belum dijawab', 'not answered') : (a === qq.a ? BQA.t('betul', 'correct') : BQA.t('salah', 'wrong'));
      return '<li><button type="button" class="' + cls + '" data-go="' + k + '"' + (k === self.i ? ' aria-current="step"' : '') +
        ' aria-label="' + BQA.t('Soalan ', 'Question ') + (k + 1) + ', ' + st + '">' + (k + 1) + '</button></li>';
    }).join('') + '</ol>';
    var opts = q.o.map(function (t, k) {
      var cls = '';
      if (ans !== null) { if (k === q.a) cls = ' ok'; else if (k === ans) cls = ' no'; }
      return '<button type="button" class="opt' + cls + '" data-opt="' + k + '"' + (ans !== null ? ' disabled' : '') + '>' +
        '<span class="k" aria-hidden="true">' + KEYS[k] + '</span><span>' + esc(t) + '</span></button>';
    }).join('');
    var fb = '';
    if (ans !== null) {
      var ok = ans === q.a;
      fb = '<div class="fb ' + (ok ? 'ok' : 'no') + '" role="status"><b>' + (ok ? BQA.t('Betul!', 'Correct!') : BQA.t('Alamak, salah.', 'Oops, wrong.')) + '</b> ' +
        (ok ? '' : BQA.t('Jawapan betul: ', 'Correct answer: ') + '<b>' + esc(KEYS[q.a] + '. ' + q.o[q.a]) + '</b>. ') + esc(q.e) + '</div>';
    }
    var isLast = this.i === n - 1, allDone = this.answeredCount() === n;
    var nextBtn = isLast
      ? '<button type="button" class="btn" data-finish>' + BQA.t('Lihat keputusan', 'See results') + '</button>'
      : '<button type="button" class="btn" data-next>' + BQA.t('Soalan seterusnya', 'Next question') + ' <span class="arr" aria-hidden="true">→</span></button>';
    var warn = isLast && !allDone && ans !== null ? '<p class="muted" style="margin:10px 0 0">' + BQA.t('Ada ' + (n - this.answeredCount()) + ' soalan belum dijawab. Klik nombor soalan di atas untuk jawab.', (n - this.answeredCount()) + ((n - this.answeredCount()) === 1 ? ' question is' : ' questions are') + ' not answered yet. Click a question number above to answer it.') + '</p>' : '';
    this.el.innerHTML = this.header() +
      '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + BQA.t('Soalan dijawab', 'Questions answered') + '"><i style="width:' + pct + '%"></i></div>' +
      '<p class="muted" style="margin:10px 0 12px"><b data-quiz-pos>' + BQA.t('Soalan ' + (this.i + 1) + ' dari ' + n, 'Question ' + (this.i + 1) + ' of ' + n) + '</b> · ' + BQA.t('Skor', 'Score') + ': <span data-quiz-score>' + this.score() + '</span> · <span class="tag">' + esc(q.topic || '') + '</span> <span class="tag neutral">' + esc(this.levelLabel(q.level)) + '</span></p>' +
      dots +
      '<h3 class="quiz-q" tabindex="-1">' + esc(q.q) + '</h3>' +
      '<div class="opts" role="group" aria-label="' + BQA.t('Pilihan jawapan', 'Answer options') + '">' + opts + '</div>' + fb +
      '<div class="quiz-nav"><button type="button" class="btn ghost" data-prev' + (this.i === 0 ? ' disabled' : '') + '><span aria-hidden="true">←</span> ' + BQA.t('Sebelum', 'Previous') + '</button>' + nextBtn + '</div>' + warn;
    this.bind();
  };

  Quiz.prototype.bind = function () {
    var self = this;
    this.el.querySelectorAll('[data-level]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('data-level') === self.level && !self.finished) return;
        self.level = b.getAttribute('data-level'); self.start(false); self.focusQ();
      });
    });
    this.el.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () { self.answer(+b.getAttribute('data-opt')); });
    });
    this.el.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { self.i = +b.getAttribute('data-go'); self.render(); self.focusQ(); });
    });
    var prev = this.el.querySelector('[data-prev]'), next = this.el.querySelector('[data-next]'), fin = this.el.querySelector('[data-finish]');
    if (prev) prev.addEventListener('click', function () { if (self.i > 0) { self.i--; self.render(); self.focusQ(); } });
    if (next) next.addEventListener('click', function () { self.i++; self.render(); self.focusQ(); });
    if (fin) fin.addEventListener('click', function () {
      if (self.answeredCount() < self.qs.length) {
        var k = self.answers.indexOf(null); self.i = k; self.render(); self.focusQ();
        BQA.toast(BQA.t('Jawab semua soalan dulu sebelum lihat keputusan.', 'Answer all the questions before you see the results.'));
        return;
      }
      self.finish();
    });
  };
  Quiz.prototype.focusQ = function () { var h = this.el.querySelector('.quiz-q'); if (h) h.focus({ preventScroll: true }); };

  Quiz.prototype.answer = function (k) {
    if (this.answers[this.i] !== null) return;
    this.answers[this.i] = k;
    BQA.track('quiz_answer', { question: this.qs[this.i].id, correct: k === this.qs[this.i].a });
    this.render();
    var fb = this.el.querySelector('.fb'); if (fb) fb.setAttribute('tabindex', '-1');
    if (fb && k === this.qs[this.i].a && BQA.px) BQA.px.burst(fb.querySelector('b') || fb, { n: 14, colors: ['G', 'W'] });
    var nb = this.el.querySelector('[data-next],[data-finish]'); if (nb) nb.focus({ preventScroll: true });
  };

  Quiz.prototype.finish = function () {
    var self = this, per = {};
    this.qs.forEach(function (q, k) {
      per[q.level] = per[q.level] || { c: 0, t: 0 };
      per[q.level].t++; if (self.answers[k] === q.a) per[q.level].c++;
    });
    Object.keys(per).forEach(function (lv) { BQA.progress.recordQuiz(lv, per[lv].c, per[lv].t); });
    this.per = per; this.finished = true;
    BQA.track('quiz_complete', { score: this.score(), total: this.qs.length, level: this.level });
    this.justFinished = true; this.render(); this.justFinished = false;
    var h = this.el.querySelector('.result-title'); if (h) h.focus({ preventScroll: true });
    this.mood(true);
  };
  /* Reaksi pixel pada keputusan: animate sekali bila baru habis, statik bila render semula */
  Quiz.prototype.mood = function (animate) {
    var cv = this.el.querySelector('.px-mascot'), px = BQA.px;
    if (!cv || !px) return;
    var pass = Math.round(this.score() / this.qs.length * 100) >= BQA.progress.PASS;
    var sc = px.quizMood(cv, pass);
    if (!animate) { sc.stop(); sc.redraw(); return; }
    if (pass) px.burst(this.el.querySelector('.score-ring') || cv, { mode: 'rain', n: 40, colors: ['G', 'W', 'Y', 'B'], ms: 1800 });
  };

  Quiz.prototype.renderResult = function () {
    var self = this, sk = this.score(), n = this.qs.length, pct = Math.round(sk / n * 100);
    var msg = pct >= 80 ? BQA.t('Power! Korang dah faham asas dengan baik.', 'Brilliant! You understand the basics well.') : pct >= 60 ? BQA.t('Boleh tahan. Baca balik bahagian yang tersilap.', 'Not bad. Go back over the parts you got wrong.') : BQA.t('Takpe. Baca balik pelajaran berkaitan dan cuba lagi.', 'That\'s okay. Reread the related lessons and try again.');
    var rows = Object.keys(this.per).map(function (lv) {
      var p = self.per[lv], pp = Math.round(p.c / p.t * 100);
      return '<tr><td>' + esc(self.levelLabel(lv)) + '</td><td>' + p.c + ' / ' + p.t + '</td><td>' + (pp >= BQA.progress.PASS ? '<span class="tag ok">' + BQA.t('Lulus', 'Passed') + '</span>' : '<span class="tag warn">' + BQA.t('Belum lulus', 'Not passed yet') + '</span>') + '</td></tr>';
    }).join('');
    var wrong = this.qs.map(function (q, k) { return { q: q, a: self.answers[k] }; }).filter(function (x) { return x.a !== x.q.a; });
    var review = '';
    if (this.reviewing) {
      review = '<div style="margin-top:20px" data-review><h3>' + BQA.t('Semak jawapan salah', 'Review wrong answers') + ' (' + wrong.length + ')</h3>' + (wrong.length ? wrong.map(function (x) {
        return '<div class="review-item"><p><b>' + esc(x.q.q) + '</b></p><p><span class="tag bad">' + BQA.t('Jawapan korang', 'Your answer') + '</span> ' + esc(x.q.o[x.a]) + '</p>' +
          '<p><span class="tag ok">' + BQA.t('Jawapan betul', 'Correct answer') + '</span> ' + esc(x.q.o[x.q.a]) + '</p><p class="muted">' + esc(x.q.e) + '</p></div>';
      }).join('') : '<p>' + BQA.t('Tiada jawapan salah. Syabas!', 'No wrong answers. Well done!') + '</p>') + '</div>';
    }
    this.el.innerHTML = this.header() +
      '<div class="center" style="padding:10px 0 4px">' +
      '<canvas class="px-mascot" aria-hidden="true"></canvas>' +
      '<div class="score-ring" style="--p:' + pct + '" role="img" aria-label="' + BQA.t('Skor ' + pct + ' peratus', 'Score ' + pct + ' percent') + '"><b>' + pct + '%</b></div>' +
      '<h3 class="result-title" tabindex="-1">' + BQA.t('Skor korang', 'Your score') + ': <span data-quiz-final>' + sk + ' / ' + n + '</span></h3><p>' + msg + '</p></div>' +
      '<div class="tw" style="max-width:520px;margin:14px auto"><table style="min-width:0"><tr><th>' + BQA.t('Tahap', 'Level') + '</th><th>' + BQA.t('Betul', 'Correct') + '</th><th>' + BQA.t('Status (lulus 60%)', 'Status (pass mark 60%)') + '</th></tr>' + rows + '</table></div>' +
      '<div class="btn-row" style="justify-content:center">' +
      (wrong.length ? '<button type="button" class="btn soft" data-review-btn aria-expanded="' + this.reviewing + '">' + (this.reviewing ? BQA.t('Sembunyi semakan', 'Hide review') : BQA.t('Semak jawapan salah', 'Review wrong answers')) + '</button>' : '') +
      '<button type="button" class="btn" data-retry>' + BQA.t('Cuba lagi', 'Try again') + '</button>' +
      '<a class="btn ghost" href="' + BQA.home + 'pages/progress">' + BQA.t('Lihat progress', 'View progress') + '</a></div>' + review;
    this.bind();
    if (!this.justFinished) this.mood(false);
    var rb = this.el.querySelector('[data-review-btn]'), rt = this.el.querySelector('[data-retry]');
    if (rb) rb.addEventListener('click', function () { self.reviewing = !self.reviewing; self.renderResult(); var r = self.el.querySelector('[data-review]'); if (r) r.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); });
    if (rt) rt.addEventListener('click', function () { self.start(true); self.focusQ(); BQA.track('quiz_retry', { level: self.level }); });
  };

  BQA.Quiz = {
    mount: function (el, opts) {
      opts = opts || {};
      return BQA.loadJSON(opts.src || 'data/quiz.json').then(function (data) {
        var qz = new Quiz(el, data, opts); el.__quiz = qz; return qz;
      }).catch(function (err) { BQA.loadError(el, err); });
    }
  };
  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    doc.querySelectorAll('[data-quiz]').forEach(function (el) {
      BQA.Quiz.mount(el, { src: el.getAttribute('data-quiz-src') || 'data/quiz.json', level: el.getAttribute('data-quiz-level') || 'all' });
    });
  });
})();
