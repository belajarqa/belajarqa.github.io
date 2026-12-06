/* Belajar QA 2.0 — Career assessment ringkas.
   Cadangkan laluan belajar berdasarkan jawapan. Bukan ujian kelayakan, tak menjamin pekerjaan. */
(function () {
  'use strict';
  var BQA = window.BQA, esc = BQA.esc, doc = document, KEY = 'bqa-assessment';
  var Q = [
    { q: BQA.t('Apa latar belakang kerja atau pengajian korang sekarang?', 'What is your current work or study background?'), o: [
      [BQA.t('Perbankan, kewangan atau insurans', 'Banking, finance or insurance'), { manual: 2, api: 1 }],
      [BQA.t('Customer service, retail atau operasi', 'Customer service, retail or operations'), { manual: 2 }],
      [BQA.t('Engineering, sains atau matematik', 'Engineering, science or maths'), { api: 1, automation: 1 }],
      [BQA.t('Pelajar atau fresh graduate', 'Student or fresh graduate'), { manual: 1, automation: 1 }]] },
    { q: BQA.t('Pengalaman coding korang?', 'How much coding experience do you have?'), o: [
      [BQA.t('Tiada langsung', 'None at all'), { manual: 2 }],
      [BQA.t('Pernah cuba sikit (formula Excel, HTML asas)', 'Tried a little (Excel formulas, basic HTML)'), { manual: 1, api: 1 }],
      [BQA.t('Ada asas Python atau JavaScript', 'Know the basics of Python or JavaScript'), { automation: 2 }]] },
    { q: BQA.t('Aktiviti mana yang paling korang seronok?', 'Which activity do you enjoy the most?'), o: [
      [BQA.t('Cari kesilapan dan benda pelik', 'Spotting mistakes and odd things'), { manual: 2 }],
      [BQA.t('Selesaikan masalah logik atau teka-teki', 'Solving logic problems or puzzles'), { automation: 1, api: 1 }],
      [BQA.t('Main dengan data dan nombor', 'Playing with data and numbers'), { api: 2 }],
      [BQA.t('Buat kerja berulang jadi automatik', 'Making repetitive work automatic'), { automation: 2 }]] },
    { q: BQA.t('Berapa jam seminggu korang boleh luangkan untuk belajar?', 'How many hours a week can you spend learning?'), o: [
      [BQA.t('Kurang dari 5 jam', 'Less than 5 hours'), { manual: 1 }],
      [BQA.t('5 hingga 10 jam', '5 to 10 hours'), { manual: 1, api: 1 }],
      [BQA.t('Lebih dari 10 jam', 'More than 10 hours'), { automation: 2 }]] },
    { q: BQA.t('Apa matlamat utama korang dalam 6 bulan?', 'What is your main goal for the next 6 months?'), o: [
      [BQA.t('Masuk industri secepat mungkin (manual / UAT)', 'Get into the industry as fast as possible (manual / UAT)'), { manual: 2 }],
      [BQA.t('Faham sistem di sebalik tabir (API, database)', 'Understand how systems work behind the scenes (API, database)'), { api: 2 }],
      [BQA.t('Bina skill untuk gaji lebih tinggi jangka panjang', 'Build skills for a higher salary in the long run'), { automation: 2 }]] },
    { q: BQA.t('Selesa baca dokumentasi teknikal dalam Bahasa Inggeris?', 'Are you comfortable reading technical documentation in English?'), o: [
      [BQA.t('Belum selesa', 'Not yet'), { manual: 1 }],
      [BQA.t('Sederhana', 'Somewhat'), { api: 1 }],
      [BQA.t('Selesa', 'Comfortable'), { automation: 1, api: 1 }]] }
  ];
  var PATHS = {
    manual: {
      title: BQA.t('Laluan Manual & UAT Tester', 'Manual & UAT Tester Path'),
      why: BQA.t('Jawapan korang menunjukkan kekuatan pada ketelitian, pemahaman domain dan matlamat untuk masuk industri dengan cepat.', 'Your answers show strengths in attention to detail, domain knowledge and a goal of getting into the industry quickly.'),
      steps: [
        [BQA.t('Baca QA Fundamentals dan Manual Testing', 'Read QA Fundamentals and Manual Testing'), 'pages/fundamentals'],
        [BQA.t('Praktis test case dan bug report dalam Practice Lab', 'Practise test cases and bug reports in the Practice Lab'), 'pages/practice-lab'],
        [BQA.t('Belajar Jira dan DevTools', 'Learn Jira and DevTools'), 'pages/tools#jira'],
        [BQA.t('Sediakan resume yang tonjolkan pengalaman domain', 'Prepare a resume that highlights your domain experience'), 'pages/career#resume']
      ]
    },
    api: {
      title: BQA.t('Laluan API & Data QA', 'API & Data QA Path'),
      why: BQA.t('Korang nampak berminat dengan data dan cara sistem berfungsi. API testing dan SQL ialah skill yang sangat dicari, dan jambatan yang baik ke automation.', 'You seem interested in data and how systems work. API testing and SQL are highly sought-after skills, and a good bridge to automation.'),
      steps: [
        [BQA.t('Kukuhkan asas dalam QA Fundamentals', 'Strengthen your basics with QA Fundamentals'), 'pages/fundamentals'],
        [BQA.t('Belajar Postman dan status code', 'Learn Postman and status codes'), 'pages/tools#postman'],
        [BQA.t('Belajar SQL asas untuk semak data', 'Learn basic SQL to check data'), 'pages/tools#sql'],
        [BQA.t('Bina collection Postman untuk portfolio', 'Build a Postman collection for your portfolio'), 'pages/career#portfolio']
      ]
    },
    automation: {
      title: BQA.t('Laluan Automation', 'Automation Path'),
      why: BQA.t('Korang ada minat atau asas coding dan masa untuk belajar. Tetap mula dengan manual testing, kemudian terus ke Playwright.', 'You have an interest in or basics of coding, and time to learn. Still start with manual testing, then move on to Playwright.'),
      steps: [
        [BQA.t('Faham asas manual testing dulu', 'Understand the basics of manual testing first'), 'pages/manual-testing'],
        [BQA.t('Belajar Playwright dan Page Object Model', 'Learn Playwright and the Page Object Model'), 'pages/automation#playwright'],
        [BQA.t('Faham CI/CD dan flaky test', 'Understand CI/CD and flaky tests'), 'pages/automation#cicd'],
        [BQA.t('Letak projek automation di GitHub', 'Put your automation projects on GitHub'), 'pages/career#portfolio']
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
      }).join('') + '<div class="btn-row"><button class="btn" type="submit">' + BQA.t('Lihat cadangan laluan', 'See suggested path') + '</button></div></form>';
      if (rate) app.appendChild(rate);
      app.querySelector('#as-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target, answers = [], missing = -1;
        Q.forEach(function (item, i) {
          var c = f.querySelector('input[name=q' + i + ']:checked');
          doc.getElementById('as-err-' + i).textContent = c ? '' : BQA.t('Sila pilih satu jawapan.', 'Please choose one answer.');
          if (!c && missing < 0) missing = i;
          answers.push(c ? +c.value : null);
        });
        if (missing >= 0) { f.querySelector('input[name=q' + missing + ']').focus(); BQA.toast(BQA.t('Jawab semua 6 soalan dulu.', 'Answer all 6 questions first.')); return; }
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
      app.innerHTML = '<div class="result-card" tabindex="-1" id="as-result"><span class="eyebrow">' + BQA.t('Cadangan untuk korang', 'Suggested for you') + '</span><h3 style="font-size:1.4rem">' + esc(p.title) + '</h3>' +
        '<p>' + esc(p.why) + '</p><h4>' + BQA.t('Langkah seterusnya', 'Next steps') + '</h4><ol>' + p.steps.map(function (s) {
          return '<li><a href="' + BQA.home + esc(s[1]) + '">' + esc(s[0]) + '</a></li>';
        }).join('') + '</ol>' +
        '<h4>' + BQA.t('Skor minat ikut laluan', 'Interest score by path') + '</h4>' + ORDER.map(function (k) {
          var pct = Math.round(score[k] / max * 100);
          return '<div style="margin:0 0 10px"><div style="display:flex;justify-content:space-between;font-size:.9rem"><span>' + esc(PATHS[k].title) + '</span><span>' + score[k] + '</span></div>' +
            '<div class="bar sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(PATHS[k].title) + '"><i style="width:' + pct + '%"></i></div></div>';
        }).join('') +
        '<div class="box note" style="margin-top:18px">' + BQA.t('<b>Penting:</b> cadangan ni berdasarkan jawapan korang sahaja dan bertujuan bantu pilih titik mula. Ia bukan penilaian profesional, tak menentukan kesesuaian korang untuk sesuatu kerja, dan tak menjamin pekerjaan. Semua laluan boleh digabungkan.', '<b>Important:</b> this suggestion is based only on your answers and is meant to help you pick a starting point. It is not a professional assessment, does not decide whether you are suitable for any job, and does not guarantee employment. All paths can be combined.') + '</div>' +
        '<div class="btn-row"><button type="button" class="btn ghost" id="as-retake">' + BQA.t('Jawab semula', 'Retake') + '</button><a class="btn" href="' + BQA.home + 'pages/progress">' + BQA.t('Lihat progress', 'View progress') + '</a></div></div>';
      if (rate) app.appendChild(rate);
      doc.getElementById('as-retake').addEventListener('click', function () { BQA.ls.del(KEY); form(); app.querySelector('input').focus(); });
      if (focus) { var r = doc.getElementById('as-result'); r.focus({ preventScroll: true }); r.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
    }

    var prev = BQA.ls.get(KEY, null);
    if (prev && PATHS[prev.path]) result(prev.path, prev.score, false); else form();
  });
})();
