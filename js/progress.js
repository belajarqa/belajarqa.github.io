/* Belajar QA 2.0 — roadmap checklist, milestone timeline dan dashboard progress.
   Semua data disimpan dalam localStorage browser user (tiada server). */
(function () {
  'use strict';
  var BQA = window.BQA, P = BQA.progress, doc = document, esc = BQA.esc;
  var LEVELS = [
    { id: 'beginner', label: 'Beginner' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'advanced', label: 'Advanced' }
  ];

  /* ---------- Roadmap 6 bulan (key lama 'qa-progress' dikekalkan) ---------- */
  function initRoadmap() {
    var boxes = [].slice.call(doc.querySelectorAll('ul.check input[type=checkbox]'));
    var fill = doc.getElementById('barfill'), bar = doc.getElementById('bar'), pct = doc.getElementById('pct');
    if (!boxes.length || !fill) return;
    function paint() {
      var saved = P.roadmap();
      boxes.forEach(function (b) { b.checked = !!saved[b.id]; });
      var n = boxes.filter(function (b) { return b.checked; }).length, p = Math.round(n / boxes.length * 100);
      fill.style.width = p + '%';
      bar.setAttribute('aria-valuenow', p);
      pct.textContent = BQA.t(p + '% siap (' + n + ' dari ' + boxes.length + ')', p + '% done (' + n + ' of ' + boxes.length + ')');
    }
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        var saved = P.roadmap();
        saved[b.id] = b.checked;
        BQA.ls.set('qa-progress', saved);
        P.emit();
        BQA.track('checklist_toggle', { item: b.id, checked: b.checked });
      });
    });
    paint();
    P.on(paint);
  }

  function stageStats(stage, d) {
    var done = stage.items.filter(function (i) { return P.itemDone(i, d); }).length;
    return { done: done, total: stage.items.length, pct: Math.round(done / stage.items.length * 100) };
  }

  /* ---------- Timeline 6 peringkat (homepage & dashboard) ---------- */
  function renderStages(el, meta) {
    var d = P.data(), foundDoing = false;
    el.innerHTML = meta.stages.map(function (s) {
      var st = stageStats(s, d), cls = '';
      if (st.done === st.total) cls = 'done';
      else if (!foundDoing) { cls = 'doing'; foundDoing = true; }
      return '<li class="' + cls + '"><h3><a href="' + BQA.home + esc(s.href) + '">' + esc(s.title) + '</a></h3>' +
        '<p>' + esc(s.desc) + '</p>' +
        '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + st.pct + '" aria-label="' + BQA.t('Progress ', 'Progress: ') + esc(s.title) + '"><i style="width:' + st.pct + '%"></i></div>' +
        '<small>' + st.done + ' / ' + st.total + BQA.t(' siap', ' done') + '</small></li>';
    }).join('');
  }

  /* ---------- Level pixel (XP = item siap) ---------- */
  var RANKS = [
    { n: 1, name: 'Intern', min: 0 },
    { n: 2, name: 'Junior QA', min: 25 },
    { n: 3, name: 'QA Tester', min: 50 },
    { n: 4, name: 'Senior QA', min: 75 },
    { n: 5, name: 'QA Hero', min: 100 }
  ];
  function rankOf(s) {
    var need = function (r) { return Math.ceil(r.min / 100 * s.total); };
    var cur = RANKS[0];
    RANKS.forEach(function (r) { if (s.done >= need(r)) cur = r; });
    var next = RANKS[cur.n] || null, from = need(cur), to = next ? need(next) : s.total;
    return { cur: cur, next: next, left: next ? to - s.done : 0, pct: next ? Math.round((s.done - from) / Math.max(1, to - from) * 100) : 100 };
  }
  function levelHTML(s, meta, d) {
    var r = rankOf(s);
    var badges = meta.stages.map(function (st, i) {
      var ss = stageStats(st, d), ok = ss.done === ss.total;
      return '<li class="px-badge' + (ok ? ' earned' : '') + '"><canvas data-medal="' + (ok ? 1 : 0) + '" aria-hidden="true"></canvas>' +
        '<small>' + esc(st.title) + '</small><span class="sr-only">' + (ok ? BQA.t('Badge diperoleh', 'Badge earned') : BQA.t('Belum diperoleh', 'Not earned yet')) + '</span></li>';
    }).join('');
    return '<div class="card px-level">' +
        '<canvas class="px-avatar" aria-hidden="true"></canvas>' +
        '<div class="px-level-info">' +
          '<span class="eyebrow">Level ' + r.cur.n + ' / ' + RANKS.length + '</span>' +
          '<h2 data-rank>' + esc(r.cur.name) + '</h2>' +
          '<div class="xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + r.pct + '" aria-label="' + BQA.t('XP ke level seterusnya', 'XP to next level') + '"><i style="width:' + r.pct + '%"></i></div>' +
          '<small class="muted">' + (r.next ? s.done + ' XP · ' + BQA.t(r.left + ' item lagi untuk naik ke <b>' + esc(r.next.name) + '</b>', r.left + ' more item' + (r.left === 1 ? '' : 's') + ' to reach <b>' + esc(r.next.name) + '</b>') : s.done + ' XP · ' + BQA.t('Level tertinggi. Korang dah jadi QA Hero!', 'Top level. You are now a QA Hero!')) + '</small>' +
        '</div>' +
      '</div>' +
      '<h2 style="margin-top:32px">' + BQA.t('Badge milestone', 'Milestone badges') + '</h2>' +
      '<ul class="px-badges">' + badges + '</ul>';
  }
  function paintLevel(el, s) {
    var px = BQA.px, r = rankOf(s), cv = el.querySelector('.px-avatar');
    if (!px || !cv) return;
    var prev = BQA.ls.get('qa-px-level', null), up = typeof prev === 'number' && r.cur.n > prev;
    px.avatar(cv, r.cur.n, up);
    el.querySelectorAll('[data-medal]').forEach(function (m) { px.medal(m, m.getAttribute('data-medal') === '1'); });
    if (up) {
      px.burst(cv, { n: 24, colors: ['Y', 'W', 'G'], ms: 1200 });
      BQA.toast(BQA.t('Level up! Korang sekarang ' + r.cur.name + '.', 'Level up! You are now ' + r.cur.name + '.'));
      BQA.track('level_up', { level: r.cur.n });
    }
    BQA.ls.set('qa-px-level', r.cur.n);
  }

  /* ---------- Dashboard ---------- */
  function renderDashboard(el, meta) {
    var d = P.data(), s = P.summary(meta), rm = P.roadmap();
    var totalLessons = 0, doneLessons = 0;
    var modRows = meta.modules.map(function (m) {
      var done = m.lessons.filter(function (l) { return d.lessons[l.id]; }).length, pct = Math.round(done / m.lessons.length * 100);
      totalLessons += m.lessons.length; doneLessons += done;
      var next = m.lessons.filter(function (l) { return !d.lessons[l.id]; })[0];
      return '<div class="mod-row"><div><a href="' + BQA.home + esc(m.page) + '">' + esc(m.icon + ' ' + m.title) + '</a>' +
        '<small>' + done + ' / ' + m.lessons.length + BQA.t(' pelajaran', ' lessons') + (next ? BQA.t(' · Seterusnya: ', ' · Next: ') + '<a href="' + BQA.home + esc(m.page) + '#' + esc(next.id) + '">' + esc(next.title) + '</a>' : BQA.t(' · Siap!', ' · Done!')) + '</small></div>' +
        '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(m.title) + '"><i style="width:' + pct + '%"></i></div></div>';
    }).join('');
    var quizPassed = LEVELS.filter(function (l) { return P.itemDone('quiz:' + l.id, d); }).length;
    var quizRows = LEVELS.map(function (l) {
      var q = d.quizzes[l.id];
      var status = !q ? '<span class="tag neutral">' + BQA.t('Belum cuba', 'Not tried') + '</span>' : q.best >= P.PASS ? '<span class="tag ok">' + BQA.t('Lulus', 'Passed') + '</span>' : '<span class="tag warn">' + BQA.t('Cuba lagi', 'Try again') + '</span>';
      return '<tr><td>' + l.label + '</td><td>' + (q ? q.best + '%' : '–') + '</td><td>' + (q ? q.last + '%' : '–') + '</td><td>' + (q ? q.attempts : 0) + '</td><td>' + status + '</td></tr>';
    }).join('');
    var practice = meta.extras.filter(function (x) { return x.item.indexOf('practice:') === 0; });
    var practiceDone = practice.filter(function (x) { return P.itemDone(x.item, d); }).length;
    var practiceList = practice.map(function (x) {
      var ok = P.itemDone(x.item, d);
      return '<li>' + (ok ? '<span class="tag ok">' + BQA.t('Siap', 'Done') + '</span> ' : '<span class="tag neutral">' + BQA.t('Belum', 'Not yet') + '</span> ') + '<a href="' + BQA.home + esc(x.href) + '">' + esc(x.title) + '</a></li>';
    }).join('');
    /* Roadmap ada 16 item tetap (c1–c16) dalam page QA Career */
    var rmDone = Object.keys(rm).filter(function (k) { return rm[k] && /^c\d+$/.test(k); }).length;

    el.innerHTML =
      '<div class="split" style="align-items:center;margin-bottom:28px">' +
        '<div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap">' +
          '<div class="big-ring" style="--p:' + s.pct + '" role="img" aria-label="' + BQA.t('Progress keseluruhan ' + s.pct + ' peratus', 'Overall progress ' + s.pct + ' percent') + '"><b>' + s.pct + '%</b></div>' +
          '<div><h2 style="margin:0 0 6px">' + BQA.t('Progress keseluruhan', 'Overall progress') + '</h2><p class="muted" style="margin:0">' + BQA.t(s.done + ' daripada ' + s.total + ' item siap: pelajaran, kuiz dan latihan praktikal.', s.done + ' of ' + s.total + ' items done: lessons, quizzes and hands-on practice.') + '</p></div>' +
        '</div>' +
        '<div class="grid" style="grid-template-columns:repeat(2,1fr)">' +
          '<div class="stat"><b data-stat="lessons">' + doneLessons + '/' + totalLessons + '</b><span>' + BQA.t('Pelajaran siap', 'Lessons done') + '</span></div>' +
          '<div class="stat"><b data-stat="quizzes">' + quizPassed + '/3</b><span>' + BQA.t('Tahap kuiz lulus', 'Quiz levels passed') + '</span></div>' +
          '<div class="stat"><b data-stat="practice">' + practiceDone + '/' + practice.length + '</b><span>' + BQA.t('Latihan praktikal', 'Hands-on practice') + '</span></div>' +
          '<div class="stat"><b data-stat="roadmap">' + rmDone + '/16</b><span>' + BQA.t('Checklist roadmap 6 bulan', '6-month roadmap checklist') + '</span></div>' +
        '</div>' +
      '</div>' +
      levelHTML(s, meta, d) +
      '<h2 style="margin-top:36px">' + BQA.t('Milestone belajar', 'Learning milestones') + '</h2><ol class="timeline" data-stages></ol>' +
      '<div class="grid-2" style="margin-top:36px">' +
        '<div class="card"><h2 style="font-size:1.3rem">' + BQA.t('Pelajaran ikut modul', 'Lessons by module') + '</h2>' + modRows + '</div>' +
        '<div class="stack">' +
          '<div class="card"><h2 style="font-size:1.3rem">' + BQA.t('Keputusan kuiz', 'Quiz results') + '</h2><div class="tw" style="margin:8px 0 0"><table style="min-width:0"><tr>' + BQA.t('<th>Tahap</th><th>Terbaik</th><th>Terakhir</th><th>Cubaan</th><th>Status</th>', '<th>Level</th><th>Best</th><th>Latest</th><th>Attempts</th><th>Status</th>') + '</tr>' + quizRows + '</table></div>' +
          '<p style="margin-top:12px"><a class="btn small soft" href="' + BQA.home + 'pages/practice-lab#kuiz">' + BQA.t('Jawab kuiz', 'Take the quiz') + '</a></p></div>' +
          '<div class="card"><h2 style="font-size:1.3rem">' + BQA.t('Latihan praktikal', 'Hands-on practice') + '</h2><ul style="list-style:none;padding:0;margin:0">' + practiceList + '</ul></div>' +
        '</div>' +
      '</div>';
    renderStages(el.querySelector('[data-stages]'), meta);
    paintLevel(el, s);
  }

  function initReset() {
    var btn = doc.getElementById('reset-progress');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var acct = BQA.account && BQA.account.signedIn && BQA.account.signedIn();
      var where = acct ? BQA.t('dari browser ni dan dari akaun korang (semua device)', 'from this browser and from your account (all devices)') : BQA.t('dari browser ni', 'from this browser');
      if (!window.confirm(BQA.t('Reset semua progress? Pelajaran siap, keputusan kuiz, latihan, sijil dan checklist roadmap akan dipadam ' + where + '. Tindakan ni tak boleh dibatalkan.', 'Reset all progress? Completed lessons, quiz results, practice, certificates and the roadmap checklist will be deleted ' + where + '. This cannot be undone.'))) return;
      P.reset();
      BQA.toast(BQA.t('Progress dah direset.', 'Progress has been reset.'));
      BQA.track('progress_reset', {});
    });
  }

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    initRoadmap();
    initReset();
    var stagesEl = doc.querySelector('[data-stages-home]'), dash = doc.getElementById('dashboard');
    var badges = doc.querySelectorAll('[data-module-progress]');
    if (!stagesEl && !dash && !badges.length) return;
    BQA.loadJSON('data/lessons.json').then(function (meta) {
      function paint() {
        if (stagesEl) renderStages(stagesEl, meta);
        if (dash) renderDashboard(dash, meta);
        if (badges.length) {
          var d = P.data();
          badges.forEach(function (el) {
            var m = meta.modules.filter(function (x) { return x.id === el.getAttribute('data-module-progress'); })[0];
            if (!m) return;
            var done = m.lessons.filter(function (l) { return d.lessons[l.id]; }).length;
            el.innerHTML = '<span class="tag' + (done === m.lessons.length ? ' ok' : '') + '">' + done + ' / ' + m.lessons.length + BQA.t(' siap', ' done') + '</span>';
          });
        }
      }
      paint(); P.on(paint);
    }).catch(function (err) { BQA.loadError(dash || stagesEl, err); });
  });
})();
