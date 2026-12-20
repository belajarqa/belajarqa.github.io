/* Page ulasan (pages/ulasan):
   - Papar ulasan awam dari data/reviews.json (hanya yang setuju dipapar DAN dah disemak).
   - Borang hantar terus ke Google Form feedback (formResponse, mode no-cors), config dari _src/build.py: REVIEWS. */
(function () {
  'use strict';
  var root = document.querySelector('[data-reviews]'); if (!root) return;
  var cfg = JSON.parse(root.getAttribute('data-reviews'));
  var t = BQA.t, draft = root.hasAttribute('data-draft');
  if (draft) root.querySelector('[data-review-draft]').hidden = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function part(o) { var p = String(o).split(' / '); return p.length > 1 ? p[BQA.lang === 'en' ? 1 : 0] : o; }
  function stars(n) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆'; return '<span class="rv-stars" aria-label="' + n + ' / 5">' + s + '</span>'; }
  function month(d) {
    if (!d) return '';
    var m = /^(\d{4})-(\d{2})/.exec(d); if (!m) return esc(d);
    try { return new Date(+m[1], +m[2] - 1, 1).toLocaleDateString(BQA.lang === 'en' ? 'en-MY' : 'ms-MY', { month: 'long', year: 'numeric' }); } catch (e) { return esc(d); }
  }

  /* ---------- Senarai ulasan ---------- */
  var list = root.querySelector('[data-review-list]'), sum = root.querySelector('[data-review-summary]');
  fetch(BQA.root + 'data/reviews.json', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
  }).then(function (d) {
    var rv = (d.reviews || []).filter(function (x) { return x && x.rating >= 1 && x.rating <= 5 && x.text; });
    if (!rv.length) {
      list.innerHTML = '<div class="review-empty"><p><b>' + t('Belum ada ulasan lagi.', 'No reviews yet.') + '</b> ' +
        t('Jadi orang pertama yang kongsi pengalaman belajar QA kat sini.', 'Be the first to share your experience learning QA here.') +
        '</p><a class="btn soft small" href="#tulis">' + t('Tulis ulasan', 'Write a review') + '</a></div>';
      return;
    }
    var avg = rv.reduce(function (a, x) { return a + x.rating; }, 0) / rv.length;
    sum.hidden = false;
    sum.innerHTML = '<b class="rv-avg">' + avg.toFixed(1) + '</b>' + stars(Math.round(avg)) +
      '<span class="muted">' + t('dari ' + rv.length + ' ulasan', 'from ' + rv.length + (rv.length === 1 ? ' review' : ' reviews')) + '</span>';
    list.innerHTML = rv.map(function (x) {
      var helped = (x.helped || []).slice(0, 3).map(function (h) { return '<span class="rv-tag">' + esc(part(h)) + '</span>'; }).join('');
      return '<article class="card review-card">' + stars(x.rating) +
        '<p class="rv-text">' + esc(x.text) + '</p>' +
        (helped ? '<p class="rv-tags">' + helped + '</p>' : '') +
        '<p class="rv-who"><b>' + esc(x.name || t('Tanpa nama', 'Anonymous')) + '</b>' + (x.date ? ' · <span class="muted">' + month(x.date) + '</span>' : '') + '</p></article>';
    }).join('');
  }).catch(function () {
    list.innerHTML = '<p class="muted">' + t('Tak dapat muatkan ulasan sekarang.', 'Could not load reviews right now.') + '</p>';
  });

  /* ---------- Borang ---------- */
  var form = root.querySelector('[data-review-form]'); if (!form) return;
  var txt = form.querySelector('#rv-text'), cnt = form.querySelector('[data-count]');
  /* Bintang: warna dari kiri sampai nilai dipilih (atau yang di-hover) */
  var starBox = form.querySelector('[data-stars]');
  function chosen() { var c = form.querySelector('input[name=rating]:checked'); return c ? c.value : ''; }
  function paint(v) { if (v) starBox.setAttribute('data-v', v); else starBox.removeAttribute('data-v'); }
  starBox.addEventListener('change', function () { paint(chosen()); form.querySelector('[data-err=rating]').hidden = true; });
  starBox.addEventListener('mouseover', function (e) { var l = e.target.closest('label'); if (l) paint(form.querySelector('#' + l.getAttribute('for')).value); });
  starBox.addEventListener('mouseleave', function () { paint(chosen()); });
  txt.addEventListener('input', function () { cnt.textContent = txt.value.length; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var rating = form.querySelector('input[name=rating]:checked');
    var err = form.querySelector('[data-err=rating]');
    if (!rating) { err.hidden = false; form.querySelector('input[name=rating]').focus(); return; }
    err.hidden = true;
    var consent = form.querySelector('input[name=consent]').checked;
    var p = new URLSearchParams();
    function put(key, val) { if (key && val) p.append(key, val); }
    put(cfg.rating, rating.value);
    form.querySelectorAll('input[name=helped]:checked').forEach(function (c) { put(cfg.helped, c.value); });
    put(cfg.improve, form.querySelector('#rv-improve').value.trim());
    put(cfg.lang, cfg.lang_value);
    put(cfg.email, form.querySelector('#rv-email').value.trim());
    put(cfg.name, form.querySelector('#rv-name').value.trim());
    put(cfg.review, txt.value.trim());
    if (consent) put(cfg.consent, cfg.consent_yes);
    /* Soalan baru belum ada dalam Google Form: ulasan awam disimpan dalam soalan "cadangan" supaya tak hilang */
    if (!cfg.review && txt.value.trim()) {
      var extra = '[' + t('Ulasan', 'Review') + (consent ? ', ' + t('setuju dipapar', 'ok to show') : '') + '] ' + txt.value.trim() +
        (form.querySelector('#rv-name').value.trim() ? ' — ' + form.querySelector('#rv-name').value.trim() : '');
      var imp = form.querySelector('#rv-improve').value.trim();
      p.delete(cfg.improve); put(cfg.improve, imp ? imp + '\n\n' + extra : extra);
    }
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    root.querySelector('[data-review-error]').hidden = true;
    fetch(cfg.action, { method: 'POST', mode: 'no-cors', body: p }).then(function () {
      form.hidden = true;
      var done = root.querySelector('[data-review-done]');
      done.hidden = false;
      done.querySelector('[data-done-public]').hidden = !consent;
      done.querySelector('[data-done-private]').hidden = consent;
      done.focus();
      if (BQA.track) BQA.track('review_submit', { rating: +rating.value, consent: consent, has_text: !!txt.value.trim() });
    }, function () {
      btn.disabled = false;
      root.querySelector('[data-review-error]').hidden = false;
    });
  });
})();
