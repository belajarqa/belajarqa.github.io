/* Belajar QA 2.0 — Test Case Playground.
   Tambah, edit, padam, tanda Pass/Fail dan export CSV. Data disimpan dalam localStorage. */
(function () {
  'use strict';
  var BQA = window.BQA, esc = BQA.esc, doc = document;
  var KEY = 'bqa-testcases';
  var STATUSES = ['Not run', 'Pass', 'Fail', 'Blocked'];
  var COLS = [
    ['id', 'Test Case ID'], ['scenario', 'Test Scenario'], ['pre', 'Preconditions'], ['steps', 'Test Steps'],
    ['data', 'Test Data'], ['expected', 'Expected Result'], ['actual', 'Actual Result'], ['status', 'Status']
  ];
  var EXERCISES = {
    login: {
      title: BQA.t('Latihan 1: Page login', 'Exercise 1: Login page'),
      req: BQA.t('User log masuk dengan emel dan password. Password minimum 8 aksara. Selepas 5 cubaan gagal, akaun dikunci 15 minit. Butang “Lupa password” hantar emel reset.', 'User logs in with email and password. Password minimum 8 characters. After 5 failed attempts, the account is locked for 15 minutes. The “Forgot password” button sends a reset email.'),
      hint: BQA.t('Fikirkan: login berjaya, password salah, emel tak wujud, field kosong, akaun dikunci, huruf besar/kecil dalam emel.', 'Think about: successful login, wrong password, email that doesn\'t exist, empty fields, locked account, upper/lower case in the email.'),
      samples: [
        { scenario: BQA.t('Login berjaya dengan emel dan password sah', 'Successful login with valid email and password'), pre: BQA.t('Akaun ali@contoh.my wujud dan aktif', 'Account ali@contoh.my exists and is active'), steps: BQA.t('1. Buka page login\n2. Isi emel dan password\n3. Klik "Log masuk"', '1. Open the login page\n2. Enter email and password\n3. Click "Log in"'), data: 'ali@contoh.my / Abc12345', expected: BQA.t('Masuk ke dashboard, nama "Ali" dipaparkan', 'Dashboard opens, name "Ali" is shown') },
        { scenario: BQA.t('Akaun dikunci selepas 5 cubaan gagal', 'Account locked after 5 failed attempts'), pre: BQA.t('Akaun ali@contoh.my wujud dan aktif', 'Account ali@contoh.my exists and is active'), steps: BQA.t('1. Buka page login\n2. Masukkan password salah 5 kali\n3. Cuba log masuk dengan password betul', '1. Open the login page\n2. Enter a wrong password 5 times\n3. Try to log in with the correct password'), data: BQA.t('ali@contoh.my / salah123 (x5), kemudian Abc12345', 'ali@contoh.my / salah123 (x5), then Abc12345'), expected: BQA.t('Mesej "Akaun dikunci 15 minit" dipaparkan, login ditolak', 'Message "Account locked for 15 minutes" is shown, login is rejected') }
      ]
    },
    register: {
      title: BQA.t('Latihan 2: Borang pendaftaran', 'Exercise 2: Registration form'),
      req: BQA.t('Field: nama penuh (wajib), emel (wajib, unik), nombor telefon Malaysia (01X-XXXXXXX), password (8–20 aksara, ada huruf dan nombor), tick setuju terma (wajib).', 'Fields: full name (required), email (required, unique), Malaysian phone number (01X-XXXXXXX), password (8–20 characters, with letters and numbers), tick to agree to terms (required).'),
      hint: BQA.t('Fikirkan: emel dah wujud, format telefon salah, password 7/8/20/21 aksara, terma tak ditick, nama dengan simbol.', 'Think about: email already exists, wrong phone format, password of 7/8/20/21 characters, terms not ticked, name with symbols.'),
      samples: [
        { scenario: BQA.t('Daftar berjaya dengan semua data sah', 'Successful registration with all valid data'), pre: BQA.t('Emel siti@contoh.my belum didaftar', 'Email siti@contoh.my is not registered yet'), steps: BQA.t('1. Buka page daftar\n2. Isi semua field dengan data sah\n3. Tick setuju terma\n4. Klik "Daftar"', '1. Open the registration page\n2. Fill in all fields with valid data\n3. Tick to agree to terms\n4. Click "Register"'), data: 'Siti Aminah / siti@contoh.my / 012-3456789 / Rahsia123', expected: BQA.t('Akaun dicipta, emel pengesahan dihantar', 'Account created, confirmation email sent') },
        { scenario: BQA.t('Password 7 aksara ditolak (boundary)', '7-character password rejected (boundary)'), pre: '-', steps: BQA.t('1. Isi semua field sah\n2. Isi password 7 aksara\n3. Klik "Daftar"', '1. Fill in all fields with valid data\n2. Enter a 7-character password\n3. Click "Register"'), data: 'Password: Abc1234', expected: BQA.t('Mesej error "Password mesti 8–20 aksara", akaun tak dicipta', 'Error message "Password must be 8–20 characters", account not created') }
      ]
    },
    cart: {
      title: BQA.t('Latihan 3: Shopping cart', 'Exercise 3: Shopping cart'),
      req: BQA.t('User boleh tambah produk ke cart, tukar kuantiti (1–10), dan padam item. Jumlah harga dikira automatik. Stok terhad: tak boleh tambah lebih dari stok.', 'User can add products to the cart, change quantity (1–10), and delete items. The total price is calculated automatically. Limited stock: cannot add more than what is in stock.'),
      hint: BQA.t('Fikirkan: kuantiti 0/1/10/11, item stok habis, padam item terakhir, jumlah harga selepas tukar kuantiti, refresh page.', 'Think about: quantity 0/1/10/11, out-of-stock item, deleting the last item, total price after changing quantity, page refresh.'),
      samples: [
        { scenario: BQA.t('Jumlah harga dikemas kini bila kuantiti ditukar', 'Total price updates when quantity changes'), pre: BQA.t('Cart ada 1 x Baju (RM30)', 'Cart has 1 x Shirt (RM30)'), steps: BQA.t('1. Buka cart\n2. Tukar kuantiti Baju kepada 3', '1. Open the cart\n2. Change Shirt quantity to 3'), data: BQA.t('Kuantiti: 3', 'Quantity: 3'), expected: BQA.t('Jumlah dipaparkan RM90', 'Total shown is RM90') },
        { scenario: BQA.t('Kuantiti 11 ditolak (luar julat)', 'Quantity 11 rejected (out of range)'), pre: BQA.t('Cart ada 1 x Baju', 'Cart has 1 x Shirt'), steps: BQA.t('1. Buka cart\n2. Taip kuantiti 11', '1. Open the cart\n2. Type quantity 11'), data: BQA.t('Kuantiti: 11', 'Quantity: 11'), expected: BQA.t('Mesej "Maksimum 10 unit", kuantiti kekal 10 atau nilai asal', 'Message "Maximum 10 units", quantity stays at 10 or the original value') }
      ]
    }
  };

  function load() { var a = BQA.ls.get(KEY, []); return Array.isArray(a) ? a : []; }
  function save(a) { BQA.ls.set(KEY, a); }
  function statusTag(s) {
    var cls = s === 'Pass' ? 'ok' : s === 'Fail' ? 'bad' : s === 'Blocked' ? 'warn' : 'neutral';
    return '<span class="tag ' + cls + '">' + esc(s) + '</span>';
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  function ready(fn) { if (doc.readyState !== 'loading') fn(); else doc.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    var form = doc.getElementById('tc-form');
    if (!form) return;
    var list = load(), editing = null;
    var tbody = doc.getElementById('tc-tbody'), cards = doc.getElementById('tc-cards'), counts = doc.getElementById('tc-counts');
    var submitBtn = doc.getElementById('tc-submit'), cancelBtn = doc.getElementById('tc-cancel'), formTitle = doc.getElementById('tc-form-title');
    var exBox = doc.getElementById('tc-exercise');

    function nextId() {
      var n = list.reduce(function (m, t) { var k = parseInt(String(t.id).replace(/\D/g, ''), 10); return isNaN(k) ? m : Math.max(m, k); }, 0) + 1;
      return 'TC-' + (n < 10 ? '0' + n : n);
    }
    function resetForm() {
      form.reset(); editing = null;
      form.elements.id.value = nextId();
      submitBtn.textContent = BQA.t('Tambah test case', 'Add test case');
      formTitle.textContent = BQA.t('Tambah test case', 'Add test case');
      cancelBtn.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.err').forEach(function (x) { x.textContent = ''; });
    }

    function render() {
      var c = { 'Not run': 0, Pass: 0, Fail: 0, Blocked: 0 };
      list.forEach(function (t) { c[t.status] = (c[t.status] || 0) + 1; });
      counts.innerHTML = '<span class="tag">' + list.length + BQA.t(' test case', list.length === 1 ? ' test case' : ' test cases') + '</span>' +
        STATUSES.map(function (s) { return statusTag(s + ': ' + c[s]); }).join(' ');
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="muted">' + BQA.t('Belum ada test case. Tambah satu guna borang di atas, atau muat contoh dari latihan.', 'No test cases yet. Add one using the form above, or load examples from an exercise.') + '</td></tr>';
        cards.innerHTML = '<p class="muted">' + BQA.t('Belum ada test case.', 'No test cases yet.') + '</p>';
        return;
      }
      function statusSel(t, i) {
        return '<label class="sr" for="st-' + i + '">Status ' + esc(t.id) + '</label><select id="st-' + i + '" class="status-sel" data-status="' + i + '">' +
          STATUSES.map(function (s) { return '<option' + (s === t.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
      }
      function actions(t, i) {
        return '<button type="button" class="btn small ghost" data-edit="' + i + '" aria-label="Edit ' + esc(t.id) + '">Edit</button> ' +
          '<button type="button" class="btn small ghost" data-del="' + i + '" aria-label="' + BQA.t('Padam ', 'Delete ') + esc(t.id) + '">' + BQA.t('Padam', 'Delete') + '</button>';
      }
      tbody.innerHTML = list.map(function (t, i) {
        return '<tr data-row="' + esc(t.id) + '"><td><b>' + esc(t.id) + '</b></td><td>' + esc(t.scenario) + (t.pre ? '<br><small class="muted">' + BQA.t('Pra: ', 'Pre: ') + esc(t.pre) + '</small>' : '') + '</td>' +
          '<td>' + nl2br(t.steps) + (t.data ? '<br><small class="muted">Data: ' + esc(t.data) + '</small>' : '') + '</td>' +
          '<td>' + esc(t.expected) + (t.actual ? '<br><small class="muted">Actual: ' + esc(t.actual) + '</small>' : '') + '</td>' +
          '<td>' + statusSel(t, i) + '</td><td>' + actions(t, i) + '</td></tr>';
      }).join('');
      cards.innerHTML = list.map(function (t, i) {
        return '<div class="card" data-card="' + esc(t.id) + '"><p style="display:flex;justify-content:space-between;gap:8px;margin:0 0 6px"><b>' + esc(t.id) + '</b>' + statusTag(t.status) + '</p>' +
          '<p style="margin:0 0 6px;color:var(--ink)"><b>' + esc(t.scenario) + '</b></p><p style="margin:0 0 6px">' + nl2br(t.steps) + '</p>' +
          '<p style="margin:0 0 10px"><b>Expected:</b> ' + esc(t.expected) + '</p>' +
          '<div class="btn-row">' + statusSel(t, 'm' + i).replace('data-status="m' + i + '"', 'data-status="' + i + '"') + actions(t, i) + '</div></div>';
      }).join('');
    }

    function validate(v) {
      var ok = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.err').forEach(function (x) { x.textContent = ''; });
      function bad(f, msg) { ok = false; form.elements[f].setAttribute('aria-invalid', 'true'); doc.getElementById('tcerr-' + f).textContent = msg; }
      if (!v.id) bad('id', BQA.t('Test Case ID wajib diisi.', 'Test Case ID is required.'));
      else if (list.some(function (t, i) { return t.id.toLowerCase() === v.id.toLowerCase() && i !== editing; })) bad('id', BQA.t('ID ni dah digunakan. Guna ID lain.', 'This ID is already in use. Use a different ID.'));
      if (!v.scenario) bad('scenario', BQA.t('Test scenario wajib diisi.', 'Test scenario is required.'));
      if (!v.steps) bad('steps', BQA.t('Test steps wajib diisi.', 'Test steps are required.'));
      if (!v.expected) bad('expected', BQA.t('Expected result wajib diisi.', 'Expected result is required.'));
      if (!ok) { var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); }
      return ok;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {};
      COLS.forEach(function (c) { var f = form.elements[c[0]]; v[c[0]] = f ? f.value.trim() : ''; });
      if (!v.status) v.status = 'Not run';
      if (!validate(v)) return;
      if (editing !== null) {
        list[editing] = v; BQA.toast(v.id + BQA.t(' dikemas kini.', ' updated.'));
        BQA.track('testcase_edit', {});
      } else {
        list.push(v); BQA.toast(v.id + BQA.t(' ditambah.', ' added.'));
        BQA.progress.setPractice('testcase');
        BQA.track('testcase_add', { count: list.length });
      }
      save(list); render(); resetForm();
    });
    cancelBtn.addEventListener('click', function () { resetForm(); });

    function onClick(e) {
      var ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
      if (ed) {
        var i = +ed.getAttribute('data-edit'), t = list[i]; editing = i;
        COLS.forEach(function (c) { if (form.elements[c[0]]) form.elements[c[0]].value = t[c[0]] || ''; });
        submitBtn.textContent = BQA.t('Simpan perubahan', 'Save changes'); formTitle.textContent = 'Edit ' + t.id; cancelBtn.hidden = false;
        form.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        form.elements.scenario.focus({ preventScroll: true });
      }
      if (del) {
        var k = +del.getAttribute('data-del');
        if (!window.confirm(BQA.t('Padam ' + list[k].id + '? Tindakan ni tak boleh dibatalkan.', 'Delete ' + list[k].id + '? This cannot be undone.'))) return;
        var removed = list.splice(k, 1)[0];
        if (editing === k) resetForm(); else if (editing !== null && editing > k) editing--;
        save(list); render(); if (editing === null) form.elements.id.value = nextId();
        BQA.toast(removed.id + BQA.t(' dipadam.', ' deleted.'));
        BQA.track('testcase_delete', {});
      }
    }
    function onChange(e) {
      var s = e.target.closest('[data-status]'); if (!s) return;
      var i = +s.getAttribute('data-status'); list[i].status = s.value; save(list); render();
      BQA.toast(list[i].id + ': ' + s.value);
      BQA.track('testcase_status', { status: s.value });
    }
    [tbody, cards].forEach(function (c) { c.addEventListener('click', onClick); c.addEventListener('change', onChange); });

    doc.getElementById('tc-export').addEventListener('click', function () {
      if (!list.length) { BQA.toast(BQA.t('Tiada test case untuk export lagi.', 'No test cases to export yet.')); return; }
      var rows = [COLS.map(function (c) { return c[1]; }).join(',')].concat(list.map(function (t) {
        return COLS.map(function (c) { return csvCell(t[c[0]]); }).join(',');
      }));
      var blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = doc.createElement('a');
      a.href = url; a.download = 'test-cases-belajarqa.csv'; doc.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
      BQA.toast(BQA.t('CSV dimuat turun. Boleh buka dalam Excel atau Google Sheets.', 'CSV downloaded. You can open it in Excel or Google Sheets.'));
      BQA.track('testcase_export', { count: list.length });
    });
    doc.getElementById('tc-clear').addEventListener('click', function () {
      if (!list.length) return;
      if (!window.confirm(BQA.t('Padam SEMUA ' + list.length + ' test case? Tindakan ni tak boleh dibatalkan.', 'Delete ALL ' + list.length + (list.length === 1 ? ' test case' : ' test cases') + '? This cannot be undone.'))) return;
      list = []; save(list); render(); resetForm(); BQA.toast(BQA.t('Semua test case dipadam.', 'All test cases deleted.'));
    });

    /* Latihan */
    var cur = null;
    doc.querySelectorAll('[data-exercise]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-exercise'), ex = EXERCISES[k];
        doc.querySelectorAll('[data-exercise]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cur = k;
        exBox.hidden = false;
        exBox.innerHTML = '<h3 style="margin-top:0">' + esc(ex.title) + '</h3><p><b>Requirement:</b> ' + esc(ex.req) + '</p><p class="muted">' + esc(ex.hint) + '</p>' +
          '<button type="button" class="btn small soft" data-load-samples>' + BQA.t('Muat 2 contoh test case', 'Load 2 example test cases') + '</button>';
        exBox.querySelector('[data-load-samples]').addEventListener('click', function () {
          EXERCISES[cur].samples.forEach(function (s) {
            var t = { id: nextId(), scenario: s.scenario, pre: s.pre, steps: s.steps, data: s.data, expected: s.expected, actual: '', status: 'Not run' };
            list.push(t);
          });
          save(list); render(); resetForm();
          BQA.toast(BQA.t('2 contoh ditambah. Sekarang tulis test case korang sendiri.', '2 examples added. Now write your own test cases.'));
        });
        form.elements.scenario.focus({ preventScroll: true });
        BQA.track('exercise_open', { exercise: k });
      });
    });

    resetForm(); render();
  });
})();
