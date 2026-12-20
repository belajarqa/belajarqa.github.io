/* Belajar QA: akaun (log masuk Google melalui Supabase) + segerak progress antara device.
   - Tak buat apa-apa selagi AUTH dalam _src/build.py kosong (tiada atribut data-auth pada <html>).
   - Progress tetap disimpan dalam browser dulu (offline OK). Bila log masuk, ia digabung dengan akaun:
     pelajaran/latihan/sijil dicantum, skor kuiz terbaik dikekalkan, item lain ikut perubahan terbaru.
   - Kali pertama browser ni disambung ke akaun: tiada apa yang dibuang (semua digabung).
   Setup Supabase: lihat _src/supabase/README.md */
(function () {
  'use strict';
  var BQA = window.BQA, doc = document, root = doc.documentElement;
  if (!BQA || !BQA.ls || !BQA.progress) return;
  var cfg = null;
  try { cfg = JSON.parse(root.getAttribute('data-auth') || 'null'); } catch (e) {}
  var A = BQA.account = { enabled: !!(cfg && cfg.url && cfg.key) };
  if (!A.enabled) return;

  var API = String(cfg.url).replace(/\/+$/, '');
  var P = BQA.progress, T = BQA.t;
  var SESSION = 'bqa-auth', STATE = 'bqa-sync', PKCE = 'bqa-pkce', RETURN = 'bqa-auth-ret';
  /* Data yang diselaraskan (minimum yang perlu, PDPA). Tema, bahasa, kaunter pelawat, undi 👍/👎 dan
     draf teks bebas (test case, bug report: mungkin ada maklumat peribadi) kekal dalam browser je. */
  var KEYS = ['bqa-progress-v2', 'qa-progress', 'bqa-assessment', 'bqa-cert-name', 'bqa-cert-lang'];
  var PROGRESS = 'bqa-progress-v2';

  var raw = { get: BQA.ls.get, set: BQA.ls.set, del: BQA.ls.del };
  function state() { var s = raw.get(STATE, null) || {}; s.at = s.at || {}; return s; }
  function saveState(s) { raw.set(STATE, s); }
  function session() { return raw.get(SESSION, null); }

  /* ---------- Gabung (merge) ---------- */
  function num(x) { return typeof x === 'number' && isFinite(x) ? x : (x ? 1 : 0); }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function canon(v) {          // JSON dengan susunan key tetap, untuk banding
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }

  /* Progress: a/b = nilai (atau null kalau dipadam/reset), aAt/bAt = bila key tu terakhir berubah.
     Reset ("cut") buang semua item yang lebih lama dari masa reset. first = sambungan pertama: abaikan reset. */
  function mergeProgress(a, aAt, b, bAt, first) {
    var cut = first ? 0 : Math.max(a ? num(a.cut) : num(aAt), b ? num(b.cut) : num(bAt));
    a = obj(a); b = obj(b);
    function keep(t) { return cut ? t > cut : true; }
    var out = { lessons: {}, quizzes: {}, practice: {}, certs: {}, off: {} };
    if (cut) out.cut = cut;
    [a, b].forEach(function (s) {
      var off = obj(s.off), id;
      for (id in off) if (keep(num(off[id]))) out.off[id] = Math.max(num(out.off[id]), num(off[id]));
    });
    [a, b].forEach(function (s) {
      ['lessons', 'practice'].forEach(function (f) {
        var o = obj(s[f]), id, t;
        for (id in o) { t = num(o[id]); if (keep(t)) out[f][id] = Math.max(num(out[f][id]), t); }
      });
      var q = obj(s.quizzes), lv, x, y;
      for (lv in q) {
        x = obj(q[lv]);
        if (!keep(num(x.at))) continue;
        y = out.quizzes[lv];
        if (!y) { out.quizzes[lv] = JSON.parse(JSON.stringify(x)); continue; }
        var later = num(x.at) > num(y.at) ? x : y;
        out.quizzes[lv] = { best: Math.max(num(x.best), num(y.best)), attempts: Math.max(num(x.attempts), num(y.attempts)),
                            last: later.last, at: Math.max(num(x.at), num(y.at)) };
      }
      var c = obj(s.certs), m;
      for (m in c) {
        x = obj(c[m]);
        if (!keep(num(x.at))) continue;
        y = out.certs[m];
        if (!y || num(x.score) > num(y.score) || (num(x.score) === num(y.score) && num(x.at) < num(y.at))) out.certs[m] = { score: x.score, at: x.at };
      }
    });
    /* Pelajaran yang dinyahtanda selepas ditanda: buang; tanda semula selepas nyahtanda: kekal */
    for (var id in out.off) {
      if (out.lessons[id] && out.lessons[id] > out.off[id]) delete out.off[id];
      else delete out.lessons[id];
    }
    if (!Object.keys(out.off).length) delete out.off;
    return out;
  }

  function mergeKey(k, l, lAt, s, sAt, first) {
    if (k === PROGRESS) return l == null && s == null ? null : mergeProgress(l, lAt, s, sAt, first);
    if (first) {               // sambungan pertama: jangan buang apa-apa dari browser ni
      if (l == null) return s;
      if (s == null) return l;
      if (k === 'qa-progress') {
        var o = {};
        [s, l].forEach(function (x) { var i; x = obj(x); for (i in x) o[i] = !!(o[i] || x[i]); });
        return o;
      }
      if (k === 'bqa-assessment') return num(obj(l).at) > num(obj(s).at) ? l : s;
    }
    if (lAt > sAt) return l;
    if (sAt > lAt) return s;
    return s != null ? s : l;
  }

  function mergeDocs(local, server, first) {
    var out = { v: 1, data: {}, at: {} };
    KEYS.forEach(function (k) {
      var l = local.data[k], s = server.data[k], la = num(local.at[k]), sa = num(server.at[k]);
      var v = mergeKey(k, l == null ? null : l, la, s == null ? null : s, sa, first);
      if (v != null) out.data[k] = v;
      if (Math.max(la, sa)) out.at[k] = Math.max(la, sa);
    });
    return out;
  }
  function normalize(d) { d = obj(d); return { v: 1, data: obj(d.data), at: obj(d.at) }; }
  A.merge = mergeDocs;         // untuk ujian

  /* ---------- Cop masa setiap perubahan (walaupun belum log masuk) ---------- */
  function stamp(k) { var s = state(); s.at[k] = Date.now(); saveState(s); schedule(); }
  BQA.ls.set = function (k, v) { var ok = raw.set(k, v); if (KEYS.indexOf(k) >= 0) stamp(k); return ok; };
  BQA.ls.del = function (k) { raw.del(k); if (KEYS.indexOf(k) >= 0) stamp(k); };
  /* Nyahtanda pelajaran: simpan "off" supaya device lain pun nyahtanda (bukan dicantum semula) */
  var setLesson = P.setLesson;
  P.setLesson = function (id, on) {
    if (!on) { var d = P.data(); d.off = d.off || {}; d.off[id] = Date.now(); delete d.lessons[id]; P.save(d); return; }
    var e = P.data(); if (e.off && e.off[id]) { delete e.off[id]; raw.set(PROGRESS, e); }
    setLesson(id, on);
  };

  /* ---------- Rangkaian ---------- */
  function api(method, path, body, token, extra) {
    var h = { apikey: cfg.key, 'Content-Type': 'application/json' }, k;
    if (token) h.Authorization = 'Bearer ' + token;
    for (k in extra || {}) h[k] = extra[k];
    return fetch(API + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store', credentials: 'omit' })
      .then(function (r) {
        return r.text().then(function (t) {
          if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; e.body = t; throw e; }
          return t ? JSON.parse(t) : null;
        });
      });
  }
  function keepSession(r) {
    var u = obj(r.user), m = obj(u.user_metadata);
    var s = { access_token: r.access_token, refresh_token: r.refresh_token,
              expires_at: r.expires_at || Math.floor(Date.now() / 1000) + num(r.expires_in || 3600),
              user: { id: u.id, email: maskEmail(u.email), name: m.full_name || m.name || '' } };   // emel penuh tak disimpan dalam browser
    raw.set(SESSION, s);
    return s;
  }
  function signedOut() { raw.del(SESSION); A.status = 'out'; render(); }
  var refreshing = null;
  function authed() {
    var s = session();
    if (!s || !s.refresh_token) return Promise.reject(new Error('signed-out'));
    if ((s.expires_at || 0) * 1000 - 60000 > Date.now()) return Promise.resolve(s);
    if (!refreshing) {
      refreshing = api('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh_token })
        .then(keepSession, function (e) {
          var now = session();   // tab lain mungkin dah refresh
          if (now && now.refresh_token !== s.refresh_token) return now;
          if (e.status === 400 || e.status === 401 || e.status === 403) { signedOut(); e.message = 'signed-out'; }
          throw e;
        });
      refreshing.then(function () { refreshing = null; }, function () { refreshing = null; });
    }
    return refreshing;
  }

  /* ---------- Segerak ---------- */
  function readLocal() { var d = {}; KEYS.forEach(function (k) { var v = raw.get(k, null); if (v != null) d[k] = v; }); return d; }
  function applyLocal(out, before) {
    var now = state(), changed = false, skipped = false;
    KEYS.forEach(function (k) {
      if (num(now.at[k]) !== num(before[k])) { skipped = true; return; }   // diubah semasa segerak: guna versi baru
      var v = out.data[k], cur = raw.get(k, null);
      if (canon(v == null ? null : v) === canon(cur)) return;
      if (v == null) raw.del(k); else raw.set(k, v);
      changed = true;
    });
    KEYS.forEach(function (k) { if (num(now.at[k]) === num(before[k])) { if (out.at[k]) now.at[k] = out.at[k]; else delete now.at[k]; } });
    saveState(now);
    return { changed: changed, skipped: skipped };
  }

  var busy = null, again = false, timer = null;
  A.status = session() ? 'idle' : 'out';
  function run() {
    return authed().then(function (s) {
      var uid = s.user.id;
      return api('GET', '/rest/v1/progress?select=doc&user_id=eq.' + encodeURIComponent(uid), null, s.access_token).then(function (rows) {
        var server = normalize(rows && rows[0] && rows[0].doc);
        var st = state(), first = st.uid !== uid, before = JSON.parse(JSON.stringify(st.at));
        var out = mergeDocs({ data: readLocal(), at: st.at }, server, first);
        var res = applyLocal(out, before);
        if (res.skipped) again = true;
        st = state(); st.uid = uid; saveState(st);
        if (res.changed) { P.emit(); doc.dispatchEvent(new CustomEvent('bqa:synced')); }
        var push = canon(out) !== canon(server) ? api('POST', '/rest/v1/progress?on_conflict=user_id', { user_id: uid, doc: out }, s.access_token,
          { Prefer: 'resolution=merge-duplicates,return=minimal' }) : Promise.resolve();
        return push.then(function () {
          st = state(); st.last = Date.now(); saveState(st);
          return { first: first, changed: res.changed };
        });
      });
    });
  }
  function sync() {
    if (!session()) return Promise.resolve(null);
    if (busy) { again = true; return busy; }
    clearTimeout(timer);
    A.status = 'syncing'; render();
    busy = run().then(function (r) {
      busy = null; A.status = 'ok'; A.error = null; render();
      if (again) { again = false; return sync().then(function () { return r; }); }
      return r;
    }, function (e) {
      busy = null; again = false;
      if (e.message === 'signed-out') return null;
      A.status = navigator.onLine === false || !e.status ? 'offline' : 'error'; A.error = e; render();
      if (window.console) console.warn('[BelajarQA] sync', e);
      return null;
    });
    return busy;
  }
  function schedule() { if (!session()) return; clearTimeout(timer); timer = setTimeout(sync, 800); }
  A.sync = sync;
  A.signedIn = function () { return !!session(); };

  /* ---------- Log masuk / keluar ---------- */
  function b64url(bytes) {
    var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  A.signIn = function () {
    if (!window.crypto || !crypto.subtle) { BQA.toast(T('Browser ni tak menyokong log masuk. Cuba Chrome atau Safari terkini.', 'This browser can\'t sign in. Try an up-to-date Chrome or Safari.')); return; }
    var v = b64url(crypto.getRandomValues(new Uint8Array(32)));
    BQA.track('login_start', { method: 'google' });
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (h) {
      raw.set(PKCE, { v: v, at: Date.now() });
      var back = location.origin + location.pathname;
      location.assign(API + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back) +
        '&code_challenge=' + b64url(new Uint8Array(h)) + '&code_challenge_method=s256');
    });
  };
  /* Balik dari Google: skrip dalam <head> dah pindahkan ?code= ke sessionStorage (supaya tak masuk Analytics) */
  function finishSignIn() {
    var ret = null;
    try { ret = JSON.parse(sessionStorage.getItem(RETURN) || 'null'); sessionStorage.removeItem(RETURN); } catch (e) {}
    if (!ret) return Promise.resolve(false);
    if ('id_token' in ret) return finishGoogle(ret);
    var pk = raw.get(PKCE, null); raw.del(PKCE);
    if (ret.error || !ret.code || !pk) {
      BQA.toast(T('Log masuk tak berjaya. Cuba lagi.', 'Sign-in didn\'t work. Please try again.'), 4000);
      BQA.track('login_error', { reason: String(ret.error || 'no_code').slice(0, 80) });
      return Promise.resolve(false);
    }
    A.status = 'syncing'; render();
    return api('POST', '/auth/v1/token?grant_type=pkce', { auth_code: ret.code, code_verifier: pk.v }).then(signedIn, signInFailed('token_'));
  }
  function signedIn(r) {
    keepSession(r);
    BQA.track('login', { method: 'google' });
    return sync().then(function (res) {
      if (res && res.first) BQA.toast(T('Dah log masuk! Progress dari browser ni dah disimpan dalam akaun korang.', 'Signed in! Your progress from this browser is now saved to your account.'), 4500);
      else BQA.toast(T('Dah log masuk.', 'Signed in.'));
      return true;
    });
  }
  function signInFailed(why) {
    return function (e) {
      A.status = 'out'; render();
      BQA.toast(T('Log masuk tak berjaya. Cuba lagi.', 'Sign-in didn\'t work. Please try again.'), 4000);
      BQA.track('login_error', { reason: why + (e.status || 'network') });
      return false;
    };
  }

  /* ---------- Log masuk terus dengan Google (page Google tunjuk "belajarqa.my", bukan alamat Supabase) ----------
     Google hantar ID token balik ke page Progress (dalam #hash, tak sampai ke server); skrip dalam <head>
     pindahkan ke sessionStorage sebelum Analytics dimuat. Supabase sahkan token tu dengan nonce.
     Tiada popup atau skrip Google: jalan dalam semua browser. */
  var OIDC = 'bqa-oidc';
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  A.signInGoogle = function () {
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return A.signIn();
    var nonce = b64url(crypto.getRandomValues(new Uint8Array(32))), st = b64url(crypto.getRandomValues(new Uint8Array(16)));
    BQA.track('login_start', { method: 'google' });
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)).then(function (h) {
      raw.set(OIDC, { nonce: nonce, state: st, at: Date.now() });
      var back = location.origin + location.pathname.replace(/\.html$/, '');   // mesti sama dengan "Authorized redirect URIs" di Google Cloud
      location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: cfg.google, redirect_uri: back, response_type: 'id_token', scope: 'openid email profile',
        nonce: hex(h), state: st, prompt: 'select_account', hl: BQA.lang === 'en' ? 'en' : 'ms'
      }).toString());
    });
  };
  function finishGoogle(ret) {
    var o = raw.get(OIDC, null); raw.del(OIDC);
    if (ret.error || !ret.id_token || !o || o.state !== ret.state) {
      BQA.toast(T('Log masuk tak berjaya. Cuba lagi.', 'Sign-in didn\'t work. Please try again.'), 4000);
      BQA.track('login_error', { reason: String(ret.error || (!o || o.state !== ret.state ? 'state' : 'no_token')).slice(0, 80) });
      return Promise.resolve(false);
    }
    A.status = 'syncing'; render();
    return api('POST', '/auth/v1/token?grant_type=id_token', { provider: 'google', id_token: ret.id_token, nonce: o.nonce })
      .then(signedIn, signInFailed('id_token_'));
  }

  function clearLocal() {
    KEYS.forEach(function (k) { raw.del(k); });
    raw.del(STATE); raw.del('qa-px-level');
    P.emit();
  }
  A.signOut = function () {
    var s = session(); if (!s) return;
    var wipe = window.confirm(T('Log keluar.\n\nPadam juga progress dari browser ni? Pilih OK kalau ni komputer orang lain atau komputer kongsi. Progress dalam akaun korang tetap selamat.',
                                'Signing out.\n\nAlso remove your progress from this browser? Choose OK if this is someone else\'s or a shared computer. Your progress stays safe in your account.'));
    api('POST', '/auth/v1/logout', {}, s.access_token).catch(function () {});
    signedOut();
    if (wipe) clearLocal();
    BQA.track('logout', { cleared: wipe });
    BQA.toast(T('Dah log keluar.', 'Signed out.'));
  };
  A.deleteAccount = function () {
    if (!window.confirm(T('Padam akaun? Akaun dan semua progress yang disimpan dalam akaun akan dipadam terus. Tindakan ni tak boleh dibatalkan.\n\nProgress dalam browser ni tetap ada.',
                          'Delete your account? Your account and all progress saved in it will be permanently deleted. This cannot be undone.\n\nProgress in this browser stays.'))) return;
    authed().then(function (s) {
      return api('POST', '/rest/v1/rpc/delete_my_account', {}, s.access_token);
    }).then(function () {
      signedOut();
      var st = state(); delete st.uid; delete st.last; saveState(st);
      BQA.track('account_delete', {});
      BQA.toast(T('Akaun dah dipadam.', 'Your account has been deleted.'), 4000);
    }, function () {
      BQA.toast(T('Tak dapat padam akaun sekarang. Cuba lagi bila online.', 'Couldn\'t delete your account right now. Try again when you\'re online.'), 4000);
    });
  };

  /* ---------- Muat turun data saya (hak akses & mudah alih data, PDPA) ---------- */
  A.exportData = function () {
    return authed().then(function (s) {
      return Promise.all([
        api('GET', '/auth/v1/user', null, s.access_token),
        api('GET', '/rest/v1/progress?select=doc,updated_at&user_id=eq.' + encodeURIComponent(s.user.id), null, s.access_token)
      ]);
    }).then(function (r) {
      var u = obj(r[0]), m = obj(u.user_metadata), row = obj(r[1] && r[1][0]);
      var out = {
        about: T('Semua data yang Belajar QA simpan dalam akaun korang.', 'All data Belajar QA stores in your account.'),
        exported_at: new Date().toISOString(),
        account: { id: u.id, email: u.email, name: m.full_name || m.name || null, provider: obj(u.app_metadata).provider || 'google',
                   created_at: u.created_at || null, last_sign_in_at: u.last_sign_in_at || null },
        progress: row.doc || null, progress_updated_at: row.updated_at || null
      };
      var a = doc.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
      a.download = 'belajarqa-data-saya.json';
      doc.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      BQA.track('account_export', {});
      return out;
    }, function (e) {
      if (e.message !== 'signed-out') BQA.toast(T('Tak dapat muat turun sekarang. Cuba lagi bila online.', 'Couldn\'t download right now. Try again when you\'re online.'), 4000);
      return null;
    });
  };

  /* ---------- Kad akaun (page Progress) ---------- */
  /* Emel disamarkan (al•••@contoh.my) supaya tak terdedah pada skrin kongsi */
  function maskEmail(e) {
    var i = String(e || '').indexOf('@');
    if (i < 1) return '';
    return e.slice(0, i > 2 ? 2 : 1) + '•••' + e.slice(i);
  }
  var PRIVACY = (root.getAttribute('data-home') || '') + (BQA.lang === 'en' ? 'pages/privacy' : 'pages/privasi');
  function ago(t) {
    if (!t) return '';
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return T('Baru je tadi', 'Just now');
    if (m < 60) return T(m + ' minit lepas', m + (m === 1 ? ' minute ago' : ' minutes ago'));
    var d = new Date(t);
    return d.toLocaleString(BQA.lang === 'en' ? 'en-GB' : 'ms-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  var GOOGLE = '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72A5.41 5.41 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>';
  function render() {
    var box = doc.querySelector('[data-account]');
    if (!box) return;
    box.hidden = false;
    var s = session(), esc = BQA.esc;
    if (!s) {
      box.innerHTML = '<h2><span aria-hidden="true">☁️</span> ' + T('Simpan progress dalam akaun', 'Save your progress to an account') + '</h2>' +
        '<p>' + T('Log masuk supaya progress korang selamat dan sama di telefon, laptop dan browser lain. Progress yang dah ada dalam browser ni akan dibawa masuk, tiada yang hilang.',
                  'Sign in to keep your progress safe and the same on your phone, laptop and other browsers. Progress already in this browser comes with you, nothing is lost.') + '</p>' +
        '<button type="button" class="btn google-btn" data-signin>' + GOOGLE + ' <span>' + T('Log masuk dengan Google', 'Sign in with Google') + '</span></button>' +
        (cfg.google ? '<p class="muted acct-small" data-signin-alt>' + T('Masalah log masuk? ', 'Trouble signing in? ') +
          '<button type="button" class="linklike">' + T('Cuba cara lain', 'Try another way') + '</button></p>' : '') +
        '<p class="muted acct-small">' + T('Percuma. Tak wajib: tanpa akaun, progress kekal dalam browser ni. Kami simpan nama, emel dan progress korang sahaja. ',
                                            'Free and optional: without an account, progress stays in this browser. We only store your name, email and progress. ') +
        '<a href="' + PRIVACY + '">' + T('Notis privasi', 'Privacy notice') + '</a></p>';
      box.querySelector('[data-signin]').addEventListener('click', cfg.google ? A.signInGoogle : A.signIn);
      if (cfg.google) box.querySelector('[data-signin-alt] button').addEventListener('click', A.signIn);
      return;
    }
    var st = state(), who = s.user.name || maskEmail(s.user.email) || T('Akaun Google', 'Google account');
    var msg = {
      syncing: T('Sedang simpan…', 'Saving…'),
      ok: '✓ ' + T('Progress dah disimpan dalam akaun · ', 'Progress saved to your account · ') + ago(st.last),
      idle: st.last ? '✓ ' + T('Progress dah disimpan dalam akaun · ', 'Progress saved to your account · ') + ago(st.last) : '',
      offline: T('Offline. Progress selamat dalam browser ni dan akan disimpan ke akaun bila online semula.', 'Offline. Your progress is safe in this browser and will be saved to your account when you\'re back online.'),
      error: T('Tak dapat simpan ke akaun sekarang. Progress selamat dalam browser ni.', 'Couldn\'t save to your account right now. Your progress is safe in this browser.')
    }[A.status] || '';
    box.innerHTML = '<h2><span aria-hidden="true">☁️</span> ' + T('Akaun saya', 'My account') + '</h2>' +
      '<div class="acct-who"><span class="acct-ava" aria-hidden="true">' + esc((who.trim()[0] || '?').toUpperCase()) + '</span><span><b>' + esc(who) + '</b>' +
      (s.user.name && s.user.email ? '<small title="' + esc(T('Emel disembunyikan sebahagian', 'Email partly hidden')) + '">' + esc(maskEmail(s.user.email)) + '</small>' : '') + '</span></div>' +
      '<p class="acct-status" data-sync-status data-state="' + esc(A.status) + '" role="status">' + esc(msg) + '</p>' +
      '<div class="btn-row"><button type="button" class="btn small soft" data-sync-now' + (A.status === 'syncing' ? ' disabled' : '') + '>' + T('Simpan sekarang', 'Save now') + '</button>' +
      '<button type="button" class="btn small ghost" data-signout>' + T('Log keluar', 'Sign out') + '</button>' +
      '<button type="button" class="linklike acct-del" data-delete-account>' + T('Padam akaun', 'Delete account') + '</button></div>' +
      '<p class="muted acct-small acct-data"><button type="button" class="linklike" data-export>' + T('Muat turun data saya', 'Download my data') + '</button> · ' +
      '<a href="' + PRIVACY + '">' + T('Notis privasi', 'Privacy notice') + '</a></p>';
    box.querySelector('[data-sync-now]').addEventListener('click', function () { sync(); });
    box.querySelector('[data-signout]').addEventListener('click', A.signOut);
    box.querySelector('[data-delete-account]').addEventListener('click', A.deleteAccount);
    box.querySelector('[data-export]').addEventListener('click', function () { A.exportData(); });
  }

  /* ---------- Mula ---------- */
  window.addEventListener('storage', function (e) { if (e.key === SESSION) { A.status = session() ? 'idle' : 'out'; render(); } });
  doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible') schedule(); });
  window.addEventListener('online', function () { schedule(); });
  function start() {
    render();
    finishSignIn().then(function (did) { if (!did && session()) sync(); });
  }
  if (doc.readyState !== 'loading') start(); else doc.addEventListener('DOMContentLoaded', start);
})();
