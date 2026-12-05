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
      title: 'Latihan 1: Page login',
      req: 'User log masuk dengan emel dan password. Password minimum 8 aksara. Selepas 5 cubaan gagal, akaun dikunci 15 minit. Butang “Lupa password” hantar emel reset.',
      hint: 'Fikirkan: login berjaya, password salah, emel tak wujud, field kosong, akaun dikunci, huruf besar/kecil dalam emel.',
      samples: [
        { scenario: 'Login berjaya dengan emel dan password sah', pre: 'Akaun ali@contoh.my wujud dan aktif', steps: '1. Buka page login\n2. Isi emel dan password\n3. Klik "Log masuk"', data: 'ali@contoh.my / Abc12345', expected: 'Masuk ke dashboard, nama "Ali" dipaparkan' },
        { scenario: 'Akaun dikunci selepas 5 cubaan gagal', pre: 'Akaun ali@contoh.my wujud dan aktif', steps: '1. Buka page login\n2. Masukkan password salah 5 kali\n3. Cuba log masuk dengan password betul', data: 'ali@contoh.my / salah123 (x5), kemudian Abc12345', expected: 'Mesej "Akaun dikunci 15 minit" dipaparkan, login ditolak' }
      ]
    },
    register: {
      title: 'Latihan 2: Borang pendaftaran',
      req: 'Field: nama penuh (wajib), emel (wajib, unik), nombor telefon Malaysia (01X-XXXXXXX), password (8–20 aksara, ada huruf dan nombor), tick setuju terma (wajib).',
      hint: 'Fikirkan: emel dah wujud, format telefon salah, password 7/8/20/21 aksara, terma tak ditick, nama dengan simbol.',
      samples: [
        { scenario: 'Daftar berjaya dengan semua data sah', pre: 'Emel siti@contoh.my belum didaftar', steps: '1. Buka page daftar\n2. Isi semua field dengan data sah\n3. Tick setuju terma\n4. Klik "Daftar"', data: 'Siti Aminah / siti@contoh.my / 012-3456789 / Rahsia123', expected: 'Akaun dicipta, emel pengesahan dihantar' },
        { scenario: 'Password 7 aksara ditolak (boundary)', pre: '-', steps: '1. Isi semua field sah\n2. Isi password 7 aksara\n3. Klik "Daftar"', data: 'Password: Abc1234', expected: 'Mesej error "Password mesti 8–20 aksara", akaun tak dicipta' }
      ]
    },
    cart: {
      title: 'Latihan 3: Shopping cart',
      req: 'User boleh tambah produk ke cart, tukar kuantiti (1–10), dan padam item. Jumlah harga dikira automatik. Stok terhad: tak boleh tambah lebih dari stok.',
      hint: 'Fikirkan: kuantiti 0/1/10/11, item stok habis, padam item terakhir, jumlah harga selepas tukar kuantiti, refresh page.',
      samples: [
        { scenario: 'Jumlah harga dikemas kini bila kuantiti ditukar', pre: 'Cart ada 1 x Baju (RM30)', steps: '1. Buka cart\n2. Tukar kuantiti Baju kepada 3', data: 'Kuantiti: 3', expected: 'Jumlah dipaparkan RM90' },
        { scenario: 'Kuantiti 11 ditolak (luar julat)', pre: 'Cart ada 1 x Baju', steps: '1. Buka cart\n2. Taip kuantiti 11', data: 'Kuantiti: 11', expected: 'Mesej "Maksimum 10 unit", kuantiti kekal 10 atau nilai asal' }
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
      submitBtn.textContent = 'Tambah test case';
      formTitle.textContent = 'Tambah test case';
      cancelBtn.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.err').forEach(function (x) { x.textContent = ''; });
    }

    function render() {
      var c = { 'Not run': 0, Pass: 0, Fail: 0, Blocked: 0 };
      list.forEach(function (t) { c[t.status] = (c[t.status] || 0) + 1; });
      counts.innerHTML = '<span class="tag">' + list.length + ' test case</span>' +
        STATUSES.map(function (s) { return statusTag(s + ': ' + c[s]); }).join(' ');
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="muted">Belum ada test case. Tambah satu guna borang di atas, atau muat contoh dari latihan.</td></tr>';
        cards.innerHTML = '<p class="muted">Belum ada test case.</p>';
        return;
      }
      function statusSel(t, i) {
        return '<label class="sr" for="st-' + i + '">Status ' + esc(t.id) + '</label><select id="st-' + i + '" class="status-sel" data-status="' + i + '">' +
          STATUSES.map(function (s) { return '<option' + (s === t.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select>';
      }
      function actions(t, i) {
        return '<button type="button" class="btn small ghost" data-edit="' + i + '" aria-label="Edit ' + esc(t.id) + '">Edit</button> ' +
          '<button type="button" class="btn small ghost" data-del="' + i + '" aria-label="Padam ' + esc(t.id) + '">Padam</button>';
      }
      tbody.innerHTML = list.map(function (t, i) {
        return '<tr data-row="' + esc(t.id) + '"><td><b>' + esc(t.id) + '</b></td><td>' + esc(t.scenario) + (t.pre ? '<br><small class="muted">Pra: ' + esc(t.pre) + '</small>' : '') + '</td>' +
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
      if (!v.id) bad('id', 'Test Case ID wajib diisi.');
      else if (list.some(function (t, i) { return t.id.toLowerCase() === v.id.toLowerCase() && i !== editing; })) bad('id', 'ID ni dah digunakan. Guna ID lain.');
      if (!v.scenario) bad('scenario', 'Test scenario wajib diisi.');
      if (!v.steps) bad('steps', 'Test steps wajib diisi.');
      if (!v.expected) bad('expected', 'Expected result wajib diisi.');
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
        list[editing] = v; BQA.toast(v.id + ' dikemas kini.');
        BQA.track('testcase_edit', {});
      } else {
        list.push(v); BQA.toast(v.id + ' ditambah.');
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
        submitBtn.textContent = 'Simpan perubahan'; formTitle.textContent = 'Edit ' + t.id; cancelBtn.hidden = false;
        form.scrollIntoView({ behavior: BQA.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        form.elements.scenario.focus({ preventScroll: true });
      }
      if (del) {
        var k = +del.getAttribute('data-del');
        if (!window.confirm('Padam ' + list[k].id + '? Tindakan ni tak boleh dibatalkan.')) return;
        var removed = list.splice(k, 1)[0];
        if (editing === k) resetForm(); else if (editing !== null && editing > k) editing--;
        save(list); render(); if (editing === null) form.elements.id.value = nextId();
        BQA.toast(removed.id + ' dipadam.');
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
      if (!list.length) { BQA.toast('Tiada test case untuk export lagi.'); return; }
      var rows = [COLS.map(function (c) { return c[1]; }).join(',')].concat(list.map(function (t) {
        return COLS.map(function (c) { return csvCell(t[c[0]]); }).join(',');
      }));
      var blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob), a = doc.createElement('a');
      a.href = url; a.download = 'test-cases-belajarqa.csv'; doc.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
      BQA.toast('CSV dimuat turun. Boleh buka dalam Excel atau Google Sheets.');
      BQA.track('testcase_export', { count: list.length });
    });
    doc.getElementById('tc-clear').addEventListener('click', function () {
      if (!list.length) return;
      if (!window.confirm('Padam SEMUA ' + list.length + ' test case? Tindakan ni tak boleh dibatalkan.')) return;
      list = []; save(list); render(); resetForm(); BQA.toast('Semua test case dipadam.');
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
          '<button type="button" class="btn small soft" data-load-samples>Muat 2 contoh test case</button>';
        exBox.querySelector('[data-load-samples]').addEventListener('click', function () {
          EXERCISES[cur].samples.forEach(function (s) {
            var t = { id: nextId(), scenario: s.scenario, pre: s.pre, steps: s.steps, data: s.data, expected: s.expected, actual: '', status: 'Not run' };
            list.push(t);
          });
          save(list); render(); resetForm();
          BQA.toast('2 contoh ditambah. Sekarang tulis test case korang sendiri.');
        });
        form.elements.scenario.focus({ preventScroll: true });
        BQA.track('exercise_open', { exercise: k });
      });
    });

    resetForm(); render();
  });
})();
