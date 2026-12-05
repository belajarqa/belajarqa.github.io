/* Belajar QA 2.0 — Career assessment ringkas.
   Cadangkan laluan belajar berdasarkan jawapan. Bukan ujian kelayakan, tak menjamin pekerjaan. */
(function () {
  'use strict';
  var BQA = window.BQA, esc = BQA.esc, doc = document, KEY = 'bqa-assessment';
  var Q = [
    { q: 'Apa latar belakang kerja atau pengajian korang sekarang?', o: [
      ['Perbankan, kewangan atau insurans', { manual: 2, api: 1 }],
      ['Customer service, retail atau operasi', { manual: 2 }],
      ['Engineering, sains atau matematik', { api: 1, automation: 1 }],
      ['Pelajar atau fresh graduate', { manual: 1, automation: 1 }]] },
    { q: 'Pengalaman coding korang?', o: [
      ['Tiada langsung', { manual: 2 }],
      ['Pernah cuba sikit (formula Excel, HTML asas)', { manual: 1, api: 1 }],
      ['Ada asas Python atau JavaScript', { automation: 2 }]] },
    { q: 'Aktiviti mana yang paling korang seronok?', o: [
      ['Cari kesilapan dan benda pelik', { manual: 2 }],
      ['Selesaikan masalah logik atau teka-teki', { automation: 1, api: 1 }],
      ['Main dengan data dan nombor', { api: 2 }],
      ['Buat kerja berulang jadi automatik', { automation: 2 }]] },
    { q: 'Berapa jam seminggu korang boleh luangkan untuk belajar?', o: [
      ['Kurang dari 5 jam', { manual: 1 }],
      ['5 hingga 10 jam', { manual: 1, api: 1 }],
      ['Lebih dari 10 jam', { automation: 2 }]] },
    { q: 'Apa matlamat utama korang dalam 6 bulan?', o: [
      ['Masuk industri secepat mungkin (manual / UAT)', { manual: 2 }],
      ['Faham sistem di sebalik tabir (API, database)', { api: 2 }],
      ['Bina skill untuk gaji lebih tinggi jangka panjang', { automation: 2 }]] },
    { q: 'Selesa baca dokumentasi teknikal dalam Bahasa Inggeris?', o: [
      ['Belum selesa', { manual: 1 }],
      ['Sederhana', { api: 1 }],
      ['Selesa', { automation: 1, api: 1 }]] }
  ];
  var PATHS = {
    manual: {
      title: 'Laluan Manual & UAT Tester',
      why: 'Jawapan korang menunjukkan kekuatan pada ketelitian, pemahaman domain dan matlamat untuk masuk industri dengan cepat.',
      steps: [
        ['Baca QA Fundamentals dan Manual Testing', 'pages/fundamentals.html'],
        ['Praktis test case dan bug report dalam Practice Lab', 'pages/practice-lab.html'],
        ['Belajar Jira dan DevTools', 'pages/tools.html#jira'],
        ['Sediakan resume yang tonjolkan pengalaman domain', 'pages/career.html#resume']
      ]
    },
    api: {
      title: 'Laluan API & Data QA',
      why: 'Korang nampak berminat dengan data dan cara sistem berfungsi. API testing dan SQL ialah skill yang sangat dicari, dan jambatan yang baik ke automation.',
      steps: [
        ['Kukuhkan asas dalam QA Fundamentals', 'pages/fundamentals.html'],
        ['Belajar Postman dan status code', 'pages/tools.html#postman'],
        ['Belajar SQL asas untuk semak data', 'pages/tools.html#sql'],
        ['Bina collection Postman untuk portfolio', 'pages/career.html#portfolio']
      ]
    },
    automation: {
      title: 'Laluan Automation',
      why: 'Korang ada minat atau asas coding dan masa untuk belajar. Tetap mula dengan manual testing, kemudian terus ke Playwright.',
      steps: [
        ['Faham asas manual testing dulu', 'pages/manual-testing.html'],
        ['Belajar Playwright dan Page Object Model', 'pages/automation.html#playwright'],
        ['Faham CI/CD dan flaky test', 'pages/automation.html#cicd'],
        ['Letak projek automation di GitHub', 'pages/career.html#portfolio']
      ]
    }
  };
  var ORDER = ['manual', 'api', 'automation'];

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var app = doc.getElementById('assessment-app');
    if (!app) return;
    var rate = app.querySelector('.rate');

    function form() {
      app.innerHTML = '<form id="as-form" novalidate>' + Q.map(function (item, i) {
        return '<fieldset class="as-q"><legend>' + (i + 1) + '. ' + esc(item.q) + '</legend>' + item.o.map(function (o, k) {
          return '<label class="as-opt"><input type="radio" name="q' + i + '" value="' + k + '" required> <span>' + esc(o[0]) + '</span></label>';
        }).join('') + '<p class="err" id="as-err-' + i + '" aria-live="polite"></p></fieldset>';
      }).join('') + '<div class="btn-row"><button class="btn" type="submit">Lihat cadangan laluan</button></div></form>';
      if (rate) app.appendChild(rate);
      app.querySelector('#as-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, answers = [], missing = -1;
        Q.forEach(function (item, i) {
          var c = f.querySelector('input[name=q' + i + ']:checked');
          doc.getElementById('as-err-' + i).textContent = c ? '' : 'Sila pilih satu jawapan.';
          if (!c && missing < 0) missing = i;
          answers.push(c ? +c.value : null);
        });
        if (missing >= 0) { f.querySelector('input[name=q' + missing + ']').focus(); BQA.toast('Jawab semua 6 soalan dulu.'); return; }
        var score = { manual: 0, api: 0, automation: 0 };
        answers.forEach(function (a, i) { var w = Q[i].o[a][1]; Object.keys(w).forEach(function (k) { score[k] += w[k]; }); });
        var best = ORDER.slice().sort(function (x, y) { return score[y] - score[x]; })[0];
        BQA.ls.set(KEY, { path: best, score: score, at: Date.now() });
        BQA.progress.setPractice('assessment');
        BQA.track('assessment_complete', { path: best });
        result(best, score, true);
      });
    }

    function result(best, score, focus) {
      var p = PATHS[best], max = Math.max(1, score.manual, score.api, score.automation);
      app.innerHTML = '<div class="result-card" tabindex="-1" id="as-result"><span class="eyebrow">Cadangan untuk korang</span><h3 style="font-size:1.4rem">' + esc(p.title) + '</h3>' +
        '<p>' + esc(p.why) + '</p><h4>Langkah seterusnya</h4><ol>' + p.steps.map(function (s) {
          return '<li><a href="' + BQA.root + esc(s[1]) + '">' + esc(s[0]) + '</a></li>';
        }).join('') + '</ol>' +
        '<h4>Skor minat ikut laluan</h4>' + ORDER.map(function (k) {
          var pct = Math.round(score[k] / max * 100);
          return '<div style="margin:0 0 10px"><div style="display:flex;justify-content:space-between;font-size:.9rem"><span>' + esc(PATHS[k].title) + '</span><span>' + score[k] + '</span></div>' +
            '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(PATHS[k].title) + '"><i style="width:' + pct + '%"></i></div></div>';
        }).join('') +
        '<div class="box note" style="margin-top:18px"><b>Penting:</b> cadangan ni berdasarkan jawapan korang sahaja dan bertujuan bantu pilih titik mula. Ia bukan penilaian profesional, tak menentukan kesesuaian korang untuk sesuatu kerja, dan tak menjamin pekerjaan. Semua laluan boleh digabungkan.</div>' +
        '<div class="btn-row"><button type="button" class="btn ghost" id="as-retake">Jawab semula</button><a class="btn" href="' + BQA.root + 'pages/progress.html">Lihat progress</a></div></div>';
      if (rate) app.appendChild(rate);
      doc.getElementById('as-retake').addEventListener('click', function () { BQA.ls.del(KEY); form(); app.querySelector('input').focus(); });
      if (focus) { var r = doc.getElementById('as-result'); r.focus({ preventScroll: true }); r.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
    }

    var prev = BQA.ls.get(KEY, null);
    if (prev && PATHS[prev.path]) result(prev.path, prev.score, false); else form();
  });
})();
