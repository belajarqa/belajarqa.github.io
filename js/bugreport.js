/* Belajar QA 2.0 — Bug Report Generator.
   Isi borang → preview → salin. Draf disimpan dalam localStorage supaya tak hilang bila refresh. */
(function () {
  'use strict';
  var BQA = window.BQA, doc = document;
  var DRAFT = 'bqa-bug-draft';
  var FIELDS = ['title', 'environment', 'preconditions', 'steps', 'expected', 'actual', 'severity', 'priority', 'frequency', 'attachments'];
  var REQUIRED = { title: 'Tajuk bug', environment: 'Environment', steps: 'Step untuk reproduce', expected: 'Expected result', actual: 'Actual result' };
  var SAMPLE = {
    title: 'Butang "Bayar" tak respond kat Safari iPhone',
    environment: 'iPhone 14, iOS 17, Safari, build v2.3.1 (staging)',
    preconditions: 'User dah log masuk dan ada sekurang-kurangnya 1 item dalam cart',
    steps: 'Tambah satu item ke cart\nPergi ke page checkout\nTekan butang "Bayar"',
    expected: 'Page pengesahan pembayaran dibuka',
    actual: 'Takde apa jadi, takde mesej error',
    severity: 'High', priority: 'High', frequency: '5 dari 5 kali cuba',
    attachments: 'screen-recording.mp4, console-log.txt'
  };

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var form = doc.getElementById('bug-form');
    if (!form) return;
    var out = doc.getElementById('bug-output');
    var el = {};
    FIELDS.forEach(function (f) { el[f] = form.elements[f]; });

    function values() { var v = {}; FIELDS.forEach(function (f) { v[f] = (el[f].value || '').trim(); }); return v; }

    function build(v) {
      var steps = v.steps.split(/\n+/).map(function (s) { return s.replace(/^\s*\d+[.)]\s*/, '').trim(); }).filter(Boolean);
      var pad = function (s) { return (s + '            ').slice(0, 12) + ': '; };
      var lines = [];
      lines.push(pad('Tajuk') + (v.title || '-'));
      lines.push(pad('Environment') + (v.environment || '-'));
      if (v.preconditions) lines.push(pad('Prasyarat') + v.preconditions);
      lines.push(pad('Step'));
      if (steps.length) steps.forEach(function (s, i) { lines.push('  ' + (i + 1) + '. ' + s); }); else lines.push('  -');
      lines.push(pad('Expected') + (v.expected || '-'));
      lines.push(pad('Actual') + (v.actual || '-'));
      if (v.frequency) lines.push(pad('Kekerapan') + v.frequency);
      lines.push(pad('Lampiran') + (v.attachments || 'Tiada (disyorkan: screenshot atau screen recording)'));
      lines.push(pad('Severity') + v.severity + '    Priority: ' + v.priority);
      return lines.join('\n');
    }

    function clearErrors() {
      form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.err').forEach(function (x) { x.textContent = ''; });
    }
    function validate() {
      clearErrors();
      var v = values(), bad = [];
      Object.keys(REQUIRED).forEach(function (f) {
        if (!v[f]) {
          bad.push(f);
          el[f].setAttribute('aria-invalid', 'true');
          var e = doc.getElementById('err-' + f); if (e) e.textContent = REQUIRED[f] + ' wajib diisi.';
        }
      });
      if (bad.length) { el[bad[0]].focus(); BQA.toast('Lengkapkan ' + bad.length + ' field wajib dulu.'); }
      return bad.length === 0;
    }

    function preview(live) {
      var v = values(), empty = !v.title && !v.steps && !v.expected && !v.actual;
      if (empty) { out.textContent = 'Preview bug report akan keluar di sini bila korang mula isi borang.'; out.classList.add('empty'); }
      else { out.textContent = build(v); out.classList.remove('empty'); }
      if (!live) BQA.ls.set(DRAFT, v);
    }

    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') && e.target.value.trim()) {
        e.target.removeAttribute('aria-invalid');
        var er = doc.getElementById('err-' + e.target.name); if (er) er.textContent = '';
      }
      preview(false);
    });
    form.addEventListener('change', function () { preview(false); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) return;
      preview(false);
      BQA.progress.setPractice('bugreport');
      BQA.track('bug_report_generate', { severity: el.severity.value, priority: el.priority.value });
      out.focus({ preventScroll: true });
      out.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
      BQA.toast('Bug report siap. Semak preview di sebelah.');
    });

    doc.getElementById('bug-copy').addEventListener('click', function () {
      if (!validate()) return;
      var text = build(values());
      out.textContent = text; out.classList.remove('empty');
      BQA.copy(text).then(function () {
        BQA.toast('Bug report disalin ke clipboard.');
        BQA.progress.setPractice('bugreport');
        BQA.track('bug_report_copy', {});
      }).catch(function () { BQA.toast('Tak dapat salin. Pilih teks preview dan tekan Ctrl/Cmd+C.'); });
    });

    doc.getElementById('bug-reset').addEventListener('click', function () {
      var v = values(), has = FIELDS.some(function (f) { return f !== 'severity' && f !== 'priority' && v[f]; });
      if (has && !window.confirm('Kosongkan borang bug report?')) return;
      form.reset(); clearErrors(); BQA.ls.del(DRAFT); preview(true);
      el.title.focus();
      BQA.toast('Borang dikosongkan.');
    });

    doc.getElementById('bug-sample').addEventListener('click', function () {
      FIELDS.forEach(function (f) { el[f].value = SAMPLE[f]; });
      clearErrors(); preview(false);
      BQA.toast('Contoh dimasukkan. Cuba ubah ikut bug korang sendiri.');
    });

    /* Pulihkan draf */
    var draft = BQA.ls.get(DRAFT, null);
    if (draft) FIELDS.forEach(function (f) { if (draft[f] != null && el[f]) el[f].value = draft[f]; });
    preview(true);
  });
})();
