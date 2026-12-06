/* Belajar QA 2.0 — Glosari: carian, tapis A–Z dan tapis kategori. */
(function () {
  'use strict';
  var BQA = window.BQA, esc = BQA.esc, doc = document;
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function letterOf(t) { var c = norm(t).charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var list = doc.getElementById('gl'), input = doc.getElementById('cari'), empty = doc.getElementById('kosong');
    var azBox = doc.getElementById('gl-az'), catBox = doc.getElementById('gl-cats'), count = doc.getElementById('gl-count');
    if (!list || !input) return;
    var state = { q: '', letter: '', cat: '' }, terms = [], tTrack;

    BQA.loadJSON('data/glossary.json').then(function (data) {
      terms = data.terms.slice().sort(function (a, b) { return a.term.localeCompare(b.term, BQA.lang); });
      var letters = {};
      terms.forEach(function (t) { letters[letterOf(t.term)] = true; });
      azBox.innerHTML = '<button type="button" data-letter="" aria-pressed="true">' + BQA.t('Semua', 'All') + '</button>' +
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (L) {
          return '<button type="button" data-letter="' + L + '" aria-pressed="false"' + (letters[L] ? '' : ' disabled') + ' aria-label="' + BQA.t('Istilah bermula ' + L, 'Terms starting with ' + L) + '">' + L + '</button>';
        }).join('');
      catBox.innerHTML = '<button type="button" class="chip" data-cat="" aria-pressed="true">' + BQA.t('Semua kategori', 'All categories') + '</button>' +
        data.categories.map(function (c) { return '<button type="button" class="chip" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>'; }).join('');
      var params = new URLSearchParams(location.search);
      if (params.get('q')) { input.value = params.get('q'); state.q = params.get('q'); }
      render();
    }).catch(function (err) { BQA.loadError(list, err); });

    function render() {
      var q = norm(state.q.trim());
      var shown = terms.filter(function (t) {
        if (state.letter && letterOf(t.term) !== state.letter) return false;
        if (state.cat && t.cat !== state.cat) return false;
        if (q && norm(t.term).indexOf(q) < 0 && norm(t.def).indexOf(q) < 0 && norm(t.ex).indexOf(q) < 0) return false;
        return true;
      });
      list.innerHTML = shown.map(function (t) {
        return '<article class="gl-item"><h3><span>' + esc(t.term) + '</span><span class="tag">' + esc(t.cat) + '</span></h3>' +
          '<p>' + esc(t.def) + '</p>' + (t.ex ? '<p class="ex"><b>' + BQA.t('Contoh:', 'Example:') + '</b> ' + esc(t.ex) + '</p>' : '') + '</article>';
      }).join('');
      empty.hidden = shown.length > 0;
      count.textContent = shown.length === terms.length ? BQA.t(terms.length + ' istilah', terms.length + ' terms') : BQA.t(shown.length + ' daripada ' + terms.length + ' istilah', shown.length + ' of ' + terms.length + ' terms');
      azBox.querySelectorAll('[data-letter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-letter') === state.letter ? 'true' : 'false'); });
      catBox.querySelectorAll('[data-cat]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cat') === state.cat ? 'true' : 'false'); });
    }

    input.addEventListener('input', function () {
      state.q = input.value; render();
      clearTimeout(tTrack);
      tTrack = setTimeout(function () { if (state.q.trim().length > 1) BQA.track('glossary_search', { term: state.q.trim().slice(0, 40) }); }, 1200);
    });
    azBox.addEventListener('click', function (e) { var b = e.target.closest('[data-letter]'); if (!b || b.disabled) return; state.letter = b.getAttribute('data-letter'); render(); });
    catBox.addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (!b) return; state.cat = b.getAttribute('data-cat'); render(); });
    var clear = doc.getElementById('gl-clear');
    if (clear) clear.addEventListener('click', function () { state = { q: '', letter: '', cat: '' }; input.value = ''; render(); input.focus(); });
  });
})();
