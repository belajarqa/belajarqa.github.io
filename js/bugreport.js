/* Belajar QA 2.0 — Bug Report Generator.
   Isi borang → preview → salin. Draf disimpan dalam localStorage supaya tak hilang bila refresh. */
(function () {
  'use strict';
  var BQA = window.BQA, doc = document;
  var DRAFT = 'bqa-bug-draft';
  var FIELDS = ['title', 'environment', 'preconditions', 'steps', 'expected', 'actual', 'severity', 'priority', 'frequency', 'attachments'];
  var REQUIRED = { title: BQA.t('Tajuk bug', 'Bug title'), environment: 'Environment', steps: BQA.t('Step untuk reproduce', 'Steps to reproduce'), expected: 'Expected result', actual: 'Actual result' };
  var SAMPLE = {
    title: BQA.t('Butang "Bayar" tak respond kat Safari iPhone', '"Pay" button does not respond on iPhone Safari'),
    environment: 'iPhone 14, iOS 17, Safari, build v2.3.1 (staging)',
    preconditions: BQA.t('User dah log masuk dan ada sekurang-kurangnya 1 item dalam cart', 'User is logged in and has at least 1 item in the cart'),
    steps: BQA.t('Tambah satu item ke cart\nPergi ke page checkout\nTekan butang "Bayar"', 'Add an item to the cart\nGo to the checkout page\nTap the "Pay" button'),
    expected: BQA.t('Page pengesahan pembayaran dibuka', 'Payment confirmation page opens'),
    actual: BQA.t('Takde apa jadi, takde mesej error', 'Nothing happens, no error message'),
    severity: 'High', priority: 'High', frequency: BQA.t('5 dari 5 kali cuba', '5 out of 5 attempts'),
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
      var W = BQA.lang === 'en' ? 13 : 12;
      var pad = function (s) { return (s + '              ').slice(0, W) + ': '; };
      var lines = [];
      lines.push(pad(BQA.t('Tajuk', 'Title')) + (v.title || '-'));
      lines.push(pad('Environment') + (v.environment || '-'));
      if (v.preconditions) lines.push(pad(BQA.t('Prasyarat', 'Preconditions')) + v.preconditions);
      lines.push(pad(BQA.t('Step', 'Steps')));
      if (steps.length) steps.forEach(function (s, i) { lines.push('  ' + (i + 1) + '. ' + s); }); else lines.push('  -');
      lines.push(pad('Expected') + (v.expected || '-'));
      lines.push(pad('Actual') + (v.actual || '-'));
      if (v.frequency) lines.push(pad(BQA.t('Kekerapan', 'Frequency')) + v.frequency);
      lines.push(pad(BQA.t('Lampiran', 'Attachments')) + (v.attachments || BQA.t('Tiada (disyorkan: screenshot atau screen recording)', 'None (recommended: screenshot or screen recording)')));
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
          var e = doc.getElementById('err-' + f); if (e) e.textContent = BQA.t(REQUIRED[f] + ' wajib diisi.', REQUIRED[f] + ' is required.');
        }
      });
      if (bad.length) { el[bad[0]].focus(); BQA.toast(BQA.t('Lengkapkan ' + bad.length + ' field wajib dulu.', 'Fill in ' + bad.length + (bad.length === 1 ? ' required field' : ' required fields') + ' first.')); }
      return bad.length === 0;
    }

    function preview(live) {
      var v = values(), empty = !v.title && !v.steps && !v.expected && !v.actual;
      if (empty) { out.textContent = BQA.t('Preview bug report akan keluar di sini bila korang mula isi borang.', 'Your bug report preview will appear here once you start filling in the form.'); out.classList.add('empty'); }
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
      BQA.toast(BQA.t('Bug report siap. Semak preview di sebelah.', 'Bug report ready. Check the preview alongside.'));
    });

    doc.getElementById('bug-copy').addEventListener('click', function () {
      if (!validate()) return;
      var text = build(values());
      out.textContent = text; out.classList.remove('empty');
      BQA.copy(text).then(function () {
        BQA.toast(BQA.t('Bug report disalin ke clipboard.', 'Bug report copied to clipboard.'));
        BQA.progress.setPractice('bugreport');
        BQA.track('bug_report_copy', {});
      }).catch(function () { BQA.toast(BQA.t('Tak dapat salin. Pilih teks preview dan tekan Ctrl/Cmd+C.', 'Couldn\'t copy. Select the preview text and press Ctrl/Cmd+C.')); });
    });

    doc.getElementById('bug-reset').addEventListener('click', function () {
      var v = values(), has = FIELDS.some(function (f) { return f !== 'severity' && f !== 'priority' && v[f]; });
      if (has && !window.confirm(BQA.t('Kosongkan borang bug report?', 'Clear the bug report form?'))) return;
      form.reset(); clearErrors(); BQA.ls.del(DRAFT); preview(true);
      el.title.focus();
      BQA.toast(BQA.t('Borang dikosongkan.', 'Form cleared.'));
    });

    doc.getElementById('bug-sample').addEventListener('click', function () {
      FIELDS.forEach(function (f) { el[f].value = SAMPLE[f]; });
      clearErrors(); preview(false);
      BQA.toast(BQA.t('Contoh dimasukkan. Cuba ubah ikut bug korang sendiri.', 'Example filled in. Try changing it to match your own bug.'));
    });

    /* Pulihkan draf */
    var draft = BQA.ls.get(DRAFT, null);
    if (draft) FIELDS.forEach(function (f) { if (draft[f] != null && el[f]) el[f].value = draft[f]; });
    preview(true);
  });
})();
