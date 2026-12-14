"""Akaun (log masuk Google melalui Supabase) + segerak progress: js/sync.js.

Supabase sebenar TAK disentuh. Ujian ni:
  - tulis semula page HTML supaya akaun "aktif" (data-auth + CSP), seperti bila AUTH diisi dalam build.py;
  - jawab semua panggilan ke Supabase dengan pelayan palsu dalam Python (FakeSupabase).
"""
import base64, hashlib, html, json, pathlib, re, time, urllib.parse
import pytest
from playwright.sync_api import expect
from conftest import SITE, make_context

API = 'https://fake-belajarqa.supabase.co'
KEY = 'sb_publishable_test_key'
GOOGLE_ID = '123-test.apps.googleusercontent.com'
UID = '11111111-2222-3333-4444-555555555555'
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS'}


class FakeSupabase:
    def __init__(self):
        self.doc = None            # baris progress pengguna (None = tiada)
        self.challenges = {}       # code -> code_challenge
        self.tokens = set()
        self.calls = []
        self.deleted = False
        self.n = 0
        self.id_tokens = []

    def session(self):
        self.n += 1
        at = f'access-{self.n}'
        self.tokens.add(at)
        return {'access_token': at, 'refresh_token': f'refresh-{self.n}', 'expires_in': 3600, 'expires_at': int(time.time()) + 3600,
                'token_type': 'bearer', 'user': {'id': UID, 'email': 'ali@contoh.my', 'user_metadata': {'full_name': 'Ali Tester'}}}

    def handle(self, route):
        req = route.request
        u = urllib.parse.urlparse(req.url)
        q = dict(urllib.parse.parse_qsl(u.query))
        self.calls.append((req.method, u.path, q.get('grant_type', '')))
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)

        def reply(status=200, body=None):
            return route.fulfill(status=status, headers={**CORS, 'content-type': 'application/json'},
                                 body='' if body is None else json.dumps(body))

        if u.path == '/auth/v1/authorize':
            assert q['provider'] == 'google' and q['code_challenge_method'] == 's256'
            code = f'code-{len(self.challenges) + 1}'
            self.challenges[code] = q['code_challenge']
            back = q['redirect_to'] + '?' + urllib.parse.urlencode({'code': code})
            # (Redirect 302 dari route tak melalui route lain dalam Playwright; guna page kecil yang redirect)
            return route.fulfill(status=200, content_type='text/html', body=f'<script>location.replace({json.dumps(back)})</script>')
        if req.headers.get('apikey') != KEY:
            return reply(401, {'message': 'no apikey'})
        if u.path == '/auth/v1/token':
            b = json.loads(req.post_data or '{}')
            if q['grant_type'] == 'pkce':
                want = self.challenges.pop(b.get('auth_code'), None)
                got = base64.urlsafe_b64encode(hashlib.sha256(b.get('code_verifier', '').encode()).digest()).decode().rstrip('=')
                if not want or want != got:
                    return reply(400, {'error': 'invalid_grant'})
                return reply(200, self.session())
            if q['grant_type'] == 'id_token':
                pay = json.loads(base64.urlsafe_b64decode(b.get('id_token', '..').split('.')[1] + '=='))
                ok = (b.get('provider') == 'google' and pay.get('aud') == GOOGLE_ID
                      and hashlib.sha256(b.get('nonce', '').encode()).hexdigest() == pay.get('nonce'))
                self.id_tokens.append(ok)
                return reply(200, self.session()) if ok else reply(400, {'error': 'invalid nonce'})
            if q['grant_type'] == 'refresh_token':
                return reply(200, self.session())
        tok = (req.headers.get('authorization') or '').removeprefix('Bearer ')
        if tok not in self.tokens:
            return reply(401, {'message': 'JWT invalid'})
        if u.path == '/auth/v1/logout':
            self.tokens.discard(tok)
            return reply(204)
        if u.path == '/auth/v1/user' and req.method == 'GET':
            return reply(200, {'id': UID, 'email': 'ali@contoh.my', 'created_at': '2026-01-02T03:04:05Z', 'last_sign_in_at': '2026-12-01T00:00:00Z',
                               'app_metadata': {'provider': 'google'}, 'user_metadata': {'full_name': 'Ali Tester'}})
        if u.path == '/rest/v1/progress' and req.method == 'GET':
            assert q['user_id'] == f'eq.{UID}'
            return reply(200, [] if self.doc is None else [{'doc': self.doc}])
        if u.path == '/rest/v1/progress' and req.method == 'POST':
            b = json.loads(req.post_data)
            assert b['user_id'] == UID and 'merge-duplicates' in req.headers.get('prefer', '')
            self.doc = b['doc']
            return reply(201)
        if u.path == '/rest/v1/rpc/delete_my_account':
            self.doc, self.deleted, self.tokens = None, True, set()
            return reply(204)
        return reply(404, {'message': 'unknown ' + u.path})


def enable_auth(ctx, base_url, google=None):
    """Page HTML dengan akaun aktif (sama seperti build.py bila AUTH diisi)."""
    cfg = {'url': API, 'key': KEY, **({'google': google} if google else {})}
    attr = ' data-auth="' + html.escape(json.dumps(cfg), quote=True) + '"'

    def rewrite(route):
        if route.request.resource_type != 'document' or not route.request.url.startswith(base_url):
            return route.fallback()
        r = route.fetch()
        body = r.text()
        body = body.replace('<html ', '<html' + attr + ' ', 1).replace("connect-src 'self'", f"connect-src 'self' {API}", 1)
        route.fulfill(response=r, body=body)
    ctx.route('**/*', rewrite)


@pytest.fixture()
def fake():
    return FakeSupabase()


@pytest.fixture()
def actx(browser, base_url, fake):
    ctx = make_context(browser, base_url, viewport={'width': 1280, 'height': 900})
    enable_auth(ctx, base_url)
    ctx.route(API + '/**', fake.handle)
    yield ctx
    ctx.close()


@pytest.fixture()
def apage(actx):
    pg = actx.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(f'pageerror: {e}'))
    yield pg
    assert not pg.errors, pg.errors
    pg.close()


def until(page, cond, msg='', ms=6000):
    end = time.time() + ms / 1000
    while time.time() < end:
        if cond():
            return
        page.wait_for_timeout(100)
    raise AssertionError('timeout: ' + msg)


def local(page, key):
    return page.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', key)


def sign_in(page):
    page.goto('pages/progress.html')
    page.get_by_role('button', name='Log masuk dengan Google').click()
    expect(page.locator('[data-account] .acct-who')).to_contain_text('Ali Tester')
    expect(page.locator('[data-sync-status]')).to_have_attribute('data-state', 'ok')


# ---------- A1. Tak aktif selagi AUTH kosong (keadaan sekarang dalam build.py) ----------
def test_a1_account_on_but_quiet_until_sign_in(page):
    # Akaun dah aktif dalam build sebenar, tapi tiada panggilan ke Supabase sebelum pengguna log masuk
    calls = []
    page.on('request', lambda r: calls.append(r.url) if 'supabase' in r.url else None)
    page.goto('pages/progress.html')
    assert page.evaluate('BQA.account && BQA.account.enabled') is True
    expect(page.locator('[data-account]')).to_be_visible()
    expect(page.get_by_role('button', name='Log masuk dengan Google')).to_be_visible()
    expect(page.locator('.box.note')).to_contain_text('Tanpa log masuk, progress hilang')
    auth = json.loads(page.locator('html').get_attribute('data-auth'))
    assert set(auth) == {'url', 'key', 'google'} and auth['url'] == 'https://roqtpudaqdxznthvrmoi.supabase.co'
    assert auth['key'].startswith('sb_publishable_') and auth['google'].endswith('.apps.googleusercontent.com')
    page.goto('pages/fundamentals.html')
    assert page.evaluate('BQA.account && BQA.account.enabled') is True
    assert not calls, calls


# ---------- A2. Log masuk: progress sedia ada dalam browser dibawa masuk ke akaun ----------
def test_a2_sign_in_uploads_existing_progress(apage, fake):
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    analytics = []
    apage.on('request', lambda r: analytics.append(r.url) if 'code=' in r.url and 'supabase' not in r.url and 'pages/progress' not in r.url else None)
    expect(apage.get_by_role('button', name='Log masuk dengan Google')).to_have_count(0)  # bukan page progress
    apage.goto('pages/progress.html')
    expect(apage.locator('[data-account]')).to_be_visible()
    expect(apage.locator('[data-account]')).to_contain_text('Progress yang dah ada dalam browser ni akan dibawa masuk')
    apage.get_by_role('button', name='Log masuk dengan Google').click()
    expect(apage.locator('.toast')).to_contain_text('Progress dari browser ni dah disimpan dalam akaun')
    expect(apage.locator('[data-account]')).to_contain_text('al•••@contoh.my')
    expect(apage.locator('[data-account]')).not_to_contain_text('ali@contoh.my')
    assert 'code=' not in apage.url and re.search(r'pages/progress(\.html)?$', apage.url)
    assert not analytics
    until(apage, lambda: fake.doc is not None, 'upload')
    assert 'sdlc' in fake.doc['data']['bqa-progress-v2']['lessons']
    assert local(apage, 'bqa-pkce') is None and local(apage, 'bqa-auth')['user']['id'] == UID
    assert local(apage, 'bqa-auth')['user']['email'] == 'al•••@contoh.my'   # emel penuh tak disimpan dalam browser
    assert local(apage, 'bqa-sync')['uid'] == UID


# ---------- A3. Gabung dengan akaun: tiada yang hilang, skor kuiz terbaik dikekalkan ----------
def test_a3_merge_with_account(apage, fake):
    t0 = int(time.time() * 1000) - 86400000
    fake.doc = {'v': 1, 'at': {'bqa-progress-v2': t0, 'qa-progress': t0},
                'data': {'bqa-progress-v2': {'lessons': {'stlc': t0}, 'quizzes': {'asas': {'best': 80, 'attempts': 2, 'last': 80, 'at': t0}},
                                             'practice': {'bug-1': t0}, 'certs': {}},
                         'qa-progress': {'m1': True}}}
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    apage.evaluate('BQA.progress.recordQuiz("asas", 1, 2)')                      # 50%, lebih baru
    apage.evaluate('BQA.ls.set("qa-progress", {m2: true})')
    sign_in(apage)
    p = local(apage, 'bqa-progress-v2')
    assert set(p['lessons']) == {'sdlc', 'stlc'}
    assert p['quizzes']['asas']['best'] == 80 and p['quizzes']['asas']['last'] == 50 and p['quizzes']['asas']['attempts'] == 2
    assert 'bug-1' in p['practice']
    assert local(apage, 'qa-progress') == {'m1': True, 'm2': True}
    until(apage, lambda: set(fake.doc['data']['bqa-progress-v2']['lessons']) == {'sdlc', 'stlc'}, 'server merged')
    # Pill progress dikemas kini dengan data dari akaun
    expect(apage.locator('[data-progress-pct]').first).not_to_have_text('0%')


# ---------- A4. Perubahan selepas log masuk dihantar automatik, termasuk nyahtanda ----------
def test_a4_changes_sync_including_untick(apage, fake):
    sign_in(apage)
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    until(apage, lambda: fake.doc and 'sdlc' in fake.doc['data'].get('bqa-progress-v2', {}).get('lessons', {}), 'tick sync')
    apage.locator('#sdlc .done-btn').click()
    until(apage, lambda: 'sdlc' not in fake.doc['data']['bqa-progress-v2']['lessons'], 'untick sync')
    assert 'sdlc' in fake.doc['data']['bqa-progress-v2']['off']


# ---------- A5. Device kedua dapat progress yang sama; nyahtanda tak "hidup semula" ----------
def test_a5_second_device_gets_progress(browser, base_url, fake):
    def device():
        ctx = make_context(browser, base_url, viewport={'width': 1280, 'height': 900})
        enable_auth(ctx, base_url)
        ctx.route(API + '/**', fake.handle)
        return ctx, ctx.new_page()
    c1, laptop = device()
    c2, phone = device()
    try:
        laptop.goto('pages/fundamentals.html')
        laptop.locator('#sdlc .done-btn').click()
        laptop.evaluate('BQA.progress.setLesson("stlc", true)')
        sign_in(laptop)
        phone.goto('pages/fundamentals.html')
        phone.locator('#sdlc .done-btn').click()                       # sama pelajaran, sebelum log masuk
        sign_in(phone)
        assert set(local(phone, 'bqa-progress-v2')['lessons']) == {'sdlc', 'stlc'}
        # Nyahtanda di telefon, kemudian laptop segerak: laptop pun nyahtanda
        phone.evaluate('BQA.progress.setLesson("stlc", false)')
        until(phone, lambda: 'stlc' not in fake.doc['data']['bqa-progress-v2']['lessons'], 'phone untick')
        laptop.evaluate('BQA.account.sync()')
        until(laptop, lambda: 'stlc' not in local(laptop, 'bqa-progress-v2')['lessons'], 'laptop untick')
        assert 'sdlc' in local(laptop, 'bqa-progress-v2')['lessons']
    finally:
        c1.close(); c2.close()


# ---------- A6. Reset semasa log masuk: padam dari akaun juga ----------
def test_a6_reset_clears_account(apage, fake):
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    sign_in(apage)
    until(apage, lambda: fake.doc is not None, 'upload')
    msgs = []
    apage.once('dialog', lambda d: (msgs.append(d.message), d.accept()))
    apage.locator('#reset-progress').click()
    assert 'dari akaun korang' in msgs[0]
    until(apage, lambda: not fake.doc['data'].get('bqa-progress-v2', {}).get('lessons'), 'reset sync')
    assert fake.doc['data']['bqa-progress-v2'].get('cut')


# ---------- A7. Log keluar (padam dari browser kongsi) & padam akaun ----------
def test_a7_sign_out_and_delete_account(apage, fake):
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    sign_in(apage)
    apage.once('dialog', lambda d: d.accept())                         # OK = padam juga dari browser ni
    apage.get_by_role('button', name='Log keluar').click()
    expect(apage.get_by_role('button', name='Log masuk dengan Google')).to_be_visible()
    assert local(apage, 'bqa-progress-v2') is None and local(apage, 'bqa-auth') is None
    assert ('POST', '/auth/v1/logout', '') in fake.calls
    # Log masuk semula: progress kembali dari akaun
    apage.get_by_role('button', name='Log masuk dengan Google').click()
    expect(apage.locator('[data-sync-status]')).to_have_attribute('data-state', 'ok')
    assert 'sdlc' in local(apage, 'bqa-progress-v2')['lessons']
    msgs = []
    apage.once('dialog', lambda d: (msgs.append(d.message), d.accept()))
    apage.get_by_role('button', name='Padam akaun').click()
    expect(apage.get_by_role('button', name='Log masuk dengan Google')).to_be_visible()
    assert 'tak boleh dibatalkan' in msgs[0] and fake.deleted and fake.doc is None
    assert 'sdlc' in local(apage, 'bqa-progress-v2')['lessons']        # browser ni kekal


# ---------- A8. Offline / pelayan rosak: progress selamat, mesej jelas ----------
def test_a8_offline_keeps_local_progress(apage, actx, fake):
    sign_in(apage)
    actx.unroute(API + '/**')
    actx.route(API + '/**', lambda r: r.abort())
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    apage.goto('pages/progress.html')
    expect(apage.locator('[data-sync-status]')).to_have_attribute('data-state', 'offline')
    expect(apage.locator('[data-sync-status]')).to_contain_text('akan disimpan ke akaun bila online')
    assert 'sdlc' in local(apage, 'bqa-progress-v2')['lessons']
    actx.unroute(API + '/**')
    actx.route(API + '/**', fake.handle)
    apage.get_by_role('button', name='Simpan sekarang').click()
    until(apage, lambda: fake.doc and 'sdlc' in fake.doc['data']['bqa-progress-v2']['lessons'], 'sync after online')


# ---------- A9. Log masuk gagal: mesej, tiada akaun separuh ----------
def test_a9_failed_sign_in(apage, fake):
    apage.goto('pages/progress.html')
    apage.evaluate('localStorage.setItem("bqa-pkce", JSON.stringify({v: "salah", at: Date.now()}))')
    apage.goto('pages/progress.html?code=code-x')
    expect(apage.locator('.toast')).to_contain_text('Log masuk tak berjaya')
    assert 'code=' not in apage.url
    expect(apage.get_by_role('button', name='Log masuk dengan Google')).to_be_visible()
    assert local(apage, 'bqa-auth') is None


# ---------- A10. Peraturan gabung (unit) ----------
def test_a10_merge_rules(apage):
    apage.goto('pages/progress.html')
    r = apage.evaluate('''() => {
      const M = BQA.account.merge, D = (data, at) => ({data, at: at || {}});
      const P = 'bqa-progress-v2', out = {};
      // Reset (cut) di akaun buang item lama dari device lain; item selepas reset kekal
      out.cut = M(D({[P]: {lessons: {a: 100, b: 300}}}, {[P]: 300}), D({[P]: {lessons: {}, cut: 200}}, {[P]: 200}), false).data[P].lessons;
      // Sambungan pertama: tiada yang dibuang walaupun akaun pernah reset
      out.first = M(D({[P]: {lessons: {a: 100}}}, {[P]: 100}), D({[P]: {lessons: {}, cut: 200}}, {[P]: 200}), true).data[P].lessons;
      // Draf teks bebas (test case, bug report) tak disegerak langsung (PDPA: data minimum)
      out.tc = Object.keys(M(D({'bqa-testcases': [{id: 'TC-1'}], 'bqa-bug-draft': {title: 'x'}}), D({'bqa-testcases': [{id: 'tc-1'}]}), true).data);
      // Selepas itu: perubahan terbaru menang
      out.name = M(D({'bqa-cert-name': 'Baru'}, {'bqa-cert-name': 500}), D({'bqa-cert-name': 'Lama'}, {'bqa-cert-name': 400}), false).data['bqa-cert-name'];
      out.del = 'bqa-cert-name' in M(D({}, {'bqa-cert-name': 900}), D({'bqa-cert-name': 'Lama'}, {'bqa-cert-name': 100}), false).data;
      // Sijil: skor tertinggi
      out.cert = M(D({[P]: {certs: {m1: {score: 70, at: 5}}}}), D({[P]: {certs: {m1: {score: 90, at: 3}}}}), false).data[P].certs.m1.score;
      return out;
    }''')
    assert r['cut'] == {'b': 300}
    assert r['first'] == {'a': 100}
    assert r['tc'] == []
    assert r['name'] == 'Baru' and r['del'] is False and r['cert'] == 90


# ---------- A11. build.py bila AUTH diisi: CSP, data-auth, teks privasi ----------
def test_a11_build_with_auth_enabled():
    src = (SITE / '_src' / 'build.py').read_text(encoding='utf-8')
    m = re.search(r"^AUTH = \{'url': '([^']*)', 'key': '([^']*)',\s*'google': '([^']*)'\}$", src, re.M)
    assert m, 'AUTH: url, key, google'
    url, key, gid = m.groups()
    assert url == 'https://roqtpudaqdxznthvrmoi.supabase.co' and key.startswith('sb_publishable_')
    assert gid.endswith('.apps.googleusercontent.com')
    off = m.group(0)
    ns = {'__name__': 'bqa_build_test', '__file__': str(SITE / '_src' / 'build.py')}
    exec(compile(src.replace(off, f"AUTH = {{'url': '{API}', 'key': '{KEY}'}}"), 'build.py', 'exec'), ns)
    meta = {'path': 'pages/progress.html', 'page': 'progress', 'title': 't', 'description': 'd'}
    h = ns['head'](meta, '../', 'ms', '../')
    assert f"connect-src 'self' https://abacus.jasoncameron.dev {API}" in h
    assert json.loads(html.unescape(re.search(r'data-auth="([^"]+)"', h).group(1))) == {'url': API, 'key': KEY}
    f_ms, f_en = ns['footer'](meta, '../', 'ms', '../'), ns['footer'](meta, '../../', 'en', '../')
    assert 'Kalau korang log masuk (pilihan)' in f_ms and 'dalam akaun kalau korang log masuk' in f_ms
    assert 'If you sign in (optional)' in f_en
    assert 'sync.js' in f_ms
    for k in ('service_role', 'secret'):
        assert k not in json.dumps(ns['AUTH'])


# ---------- A12. PDPA: muat turun data saya, emel disamarkan, pautan notis privasi ----------
def test_a12_download_my_data(apage, fake):
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()
    sign_in(apage)
    until(apage, lambda: fake.doc is not None, 'upload')
    card = apage.locator('[data-account]')
    expect(card.locator('small')).to_have_text('al•••@contoh.my')
    expect(card.get_by_role('link', name='Notis privasi')).to_have_attribute('href', re.compile(r'pages/privasi$'))
    with apage.expect_download() as dl:
        card.get_by_role('button', name='Muat turun data saya').click()
    d = dl.value
    assert d.suggested_filename == 'belajarqa-data-saya.json'
    data = json.loads(pathlib.Path(d.path()).read_text(encoding='utf-8'))
    assert data['account']['email'] == 'ali@contoh.my' and data['account']['name'] == 'Ali Tester' and data['account']['id'] == UID
    assert data['account']['created_at'] and 'sdlc' in data['progress']['data']['bqa-progress-v2']['lessons']


# ---------- A13. PDPA: draf test case & bug report (teks bebas) tak dihantar ke akaun ----------
def test_a13_free_text_drafts_stay_local(apage, fake):
    apage.goto('pages/fundamentals.html')
    apage.locator('#sdlc .done-btn').click()                           # ada progress untuk dihantar
    apage.goto('pages/progress.html')
    apage.evaluate("""() => { BQA.ls.set('bqa-testcases', [{id: 'TC-1', title: 'Login Siti 0123456789'}]);
                             BQA.ls.set('bqa-bug-draft', {title: 'bug', steps: 'emel saya siti@contoh.my'}); }""")
    sign_in(apage)
    until(apage, lambda: fake.doc is not None, 'upload')
    assert 'bqa-testcases' not in fake.doc['data'] and 'bqa-bug-draft' not in fake.doc['data']
    assert 'siti' not in json.dumps(fake.doc).lower() and 'sdlc' in fake.doc['data']['bqa-progress-v2']['lessons']
    assert local(apage, 'bqa-testcases')[0]['id'] == 'TC-1'           # masih dalam browser


# ---------- A14. Notis privasi bila AUTH diisi: bahagian akaun & Supabase muncul ----------
def test_a14_privacy_notice_with_auth(tmp_path):
    src = (SITE / '_src' / 'build.py').read_text(encoding='utf-8')
    off = "AUTH = {'url': '', 'key': ''}"
    ns = {'__name__': 'bqa_build_test', '__file__': str(SITE / '_src' / 'build.py')}
    exec(compile(src.replace(off, f"AUTH = {{'url': '{API}', 'key': '{KEY}'}}"),
                 'build.py', 'exec'), ns)
    for f in list((SITE / 'css').glob('*.css')) + list((SITE / 'js').glob('*.js')):
        ns['_HASH'][f.relative_to(SITE).as_posix()] = 'test'
    ns['SITE'] = tmp_path                                               # jangan tulis ganti fail sebenar
    for lang, srcf in (('ms', 'pages/privasi.html'), ('en', 'pages/en/privasi.html')):
        rel = ns['build_page'](SITE / '_src' / srcf, lang)
        page = (tmp_path / rel).read_text(encoding='utf-8')
        assert 'Supabase' in page and 'Singap' in page and '24' in page and '90' in page
        assert 'mailto:privacy@belajarqa.my' in page
        assert '{auth' not in page and '{/auth}' not in page and '{contact}' not in page


# ---------- A16. Log masuk terus dengan Google: page Google tunjuk belajarqa.my, Supabase sahkan ID token + nonce ----------
def fake_google(route):
    q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(route.request.url).query))
    assert q['response_type'] == 'id_token' and q['scope'] == 'openid email profile' and q['client_id'] == GOOGLE_ID
    assert re.fullmatch(r'[0-9a-f]{64}', q['nonce'])                    # Google dapat hash, bukan nonce asal
    assert re.search(r'/pages/progress$', q['redirect_uri'])              # sama dengan Authorized redirect URIs
    pay = base64.urlsafe_b64encode(json.dumps({'aud': q['client_id'], 'nonce': q['nonce']}).encode()).decode().rstrip('=')
    back = q['redirect_uri'] + '#' + urllib.parse.urlencode({'state': q['state'], 'id_token': f'h.{pay}.s', 'authuser': '0'})
    route.fulfill(status=200, content_type='text/html', body=f'<script>location.replace({json.dumps(back)})</script>')


def test_a16_google_direct_id_token(browser, base_url, fake):
    ctx = make_context(browser, base_url, viewport={'width': 1280, 'height': 900})
    enable_auth(ctx, base_url, google=GOOGLE_ID)
    ctx.route(API + '/**', fake.handle)
    ctx.route('https://accounts.google.com/o/oauth2/v2/auth?**', fake_google)
    pg = ctx.new_page()
    errors, leaked = [], []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('request', lambda r: leaked.append(r.url) if 'id_token=' in r.url and 'accounts.google.com' not in r.url else None)
    try:
        pg.goto('pages/fundamentals.html')
        pg.locator('#sdlc .done-btn').click()
        pg.goto('pages/progress.html')
        expect(pg.get_by_role('button', name='Cuba cara lain')).to_be_visible()
        pg.get_by_role('button', name='Log masuk dengan Google').click()
        expect(pg.locator('.toast')).to_contain_text('Progress dari browser ni dah disimpan dalam akaun')
        expect(pg.locator('[data-account] .acct-who')).to_contain_text('Ali Tester')
        assert fake.id_tokens == [True]
        assert 'id_token' not in pg.url and '#' not in pg.url                 # token dibuang dari alamat page
        assert not leaked, leaked
        assert pg.evaluate("localStorage.getItem('bqa-oidc')") is None
        until(pg, lambda: fake.doc is not None, 'upload')
        assert 'sdlc' in fake.doc['data']['bqa-progress-v2']['lessons']
        assert not [c for c in fake.calls if c[1] == '/auth/v1/authorize']   # tak lalu alamat Supabase
        # state palsu ditolak
        pg.evaluate("localStorage.removeItem('bqa-auth'); localStorage.setItem('bqa-oidc', JSON.stringify({nonce:'x', state:'betul'}))")
        pg.goto('pages/progress.html#state=salah&id_token=h.e30.s')
        expect(pg.locator('.toast')).to_contain_text('Log masuk tak berjaya')
        assert fake.id_tokens == [True]
        assert not errors, errors
    finally:
        ctx.close()


# ---------- A17. Nota nama sijil ikut keadaan log masuk (nama disegerak ke akaun) ----------
def test_a17_cert_name_note_matches_sign_in(apage, fake):
    seed = json.dumps({'lessons': {}, 'quizzes': {}, 'practice': {}, 'certs': {'start': {'score': 100, 'at': int(time.time() * 1000)}}})
    apage.goto('pages/start-here.html')
    apage.evaluate('s => localStorage.setItem("bqa-progress-v2", s)', seed)
    apage.reload()
    note = apage.locator('.cert-form small').first
    expect(note).to_have_text('Nama disimpan dalam browser ni. Kalau korang log masuk, ia juga disimpan dalam akaun korang.')
    sign_in(apage)
    apage.goto('pages/start-here.html')
    expect(note).to_have_text('Nama disimpan dalam browser ni dan dalam akaun korang, supaya sama di semua device.')
    apage.goto('en/pages/start-here.html')
    expect(note).to_have_text('Your name is saved in this browser and in your account, so it is the same on every device.')
