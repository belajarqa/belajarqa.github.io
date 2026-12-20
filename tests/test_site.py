"""Belajar QA 2.0 — end-to-end QA suite (Playwright + pytest).

Run:  pip install playwright pytest && python -m pytest tests -v
(Uses installed Google Chrome; BQA_BROWSER=chromium for bundled Chromium after `playwright install chromium`.)
"""
import csv, html, io, json, re, urllib.parse
import pytest
from playwright.sync_api import expect
from conftest import PAGES, SITE, EN_PATH, make_context


# ---------- 1. Homepage rendering ----------
def test_01_homepage_renders(page, data):
    page.goto('index.html')
    expect(page).to_have_title(re.compile('Belajar QA'))
    expect(page.locator('h1')).to_have_text('Dari Zero ke QA Hero.')
    expect(page.get_by_role('link', name='MULA BELAJAR SEKARANG')).to_have_attribute('href', 'pages/start-here')
    expect(page.get_by_role('link', name='EXPLORE PRACTICE LAB')).to_have_attribute('href', 'pages/practice-lab')
    cards = page.locator('#laluan-belajar a.card')
    expect(cards).to_have_count(4)
    hrefs = [cards.nth(i).get_attribute('href') for i in range(4)]
    assert hrefs == ['pages/fundamentals', 'pages/practice-lab', 'pages/automation', 'pages/career']
    # Statistik hero mesti sama dengan data sebenar (tiada nombor palsu)
    stats = page.locator('.hero-stats b').all_inner_texts()
    n_lessons = sum(len(m['lessons']) for m in data['lessons']['modules'])
    assert stats == [str(len(data['lessons']['modules'])), str(n_lessons), str(len(data['quiz']['questions'])), str(len(data['glossary']['terms']))]
    expect(page.locator('[data-stages-home] li')).to_have_count(6)
    expect(page.locator('[data-stages-home] li .bar').first).to_be_visible()
    for sec in ('#roadmap', '#practice-preview', '#featured', '#career-prep', '#about', '#feedback', 'footer.site-footer'):
        expect(page.locator(sec)).to_be_visible()
    assert page.errors == []


# ---------- 2. Desktop navigation ----------
def test_02_desktop_navigation(page):
    page.goto('index.html')
    nav = page.locator('#site-nav')
    expect(nav).to_be_visible()
    expect(page.locator('.nav-toggle')).to_be_hidden()
    expected = [('Start Here', 'start-here'), ('Learn', 'learn'), ('Practice Lab', 'practice-lab'),
                ('QA Career', 'career'), ('Glossary', 'glossary'), ('Reviews', 'pages/ulasan'), ('Home', '/')]
    for label, path in expected:
        page.locator('#site-nav').get_by_role('link', name=label, exact=True).click()
        expect(page).to_have_url(re.compile(re.escape(path) + '$'))
        expect(page.locator('#site-nav').get_by_role('link', name=label, exact=True)).to_have_attribute('aria-current', 'page')
    page.goto('pages/fundamentals.html')
    expect(page.locator('#site-nav').get_by_role('link', name='Learn', exact=True)).to_have_attribute('aria-current', 'page')
    assert page.errors == []


# ---------- 3. Mobile navigation ----------
def test_03_mobile_navigation(browser, base_url):
    ctx = make_context(browser, base_url, viewport={'width': 375, 'height': 812}, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.goto('index.html')
    toggle, nav = pg.locator('.nav-toggle'), pg.locator('#site-nav')
    expect(toggle).to_be_visible()
    expect(nav).to_be_hidden()
    toggle.click()
    expect(toggle).to_have_attribute('aria-expanded', 'true')
    expect(nav).to_be_visible()
    pg.keyboard.press('Escape')
    expect(toggle).to_have_attribute('aria-expanded', 'false')
    expect(nav).to_be_hidden()
    toggle.click()
    nav.get_by_role('link', name='Practice Lab').click()
    expect(pg).to_have_url(re.compile('practice-lab$'))
    expect(pg.locator('#site-nav')).to_be_hidden()
    ctx.close()


# ---------- 4. Internal links ----------
def test_04_internal_links_and_anchors(page, base_url):
    checked, ids_cache, broken = set(), {}, []
    for p in PAGES:
        page.goto(p)
        hrefs = page.eval_on_selector_all('a[href]', 'els => els.map(a => a.href)')
        for h in hrefs:
            if not h.startswith(base_url):
                continue
            url, _, frag = h.partition('#')
            if url not in checked:
                r = page.request.get(url)
                if r.status != 200:
                    broken.append(f'{p}: {h} -> HTTP {r.status}')
                checked.add(url)
            if frag:
                if url not in ids_cache:
                    page2 = page.context.new_page()
                    page2.goto(url)
                    page2.wait_for_load_state('networkidle')
                    ids_cache[url] = set(page2.eval_on_selector_all('[id]', 'els => els.map(e => e.id)'))
                    page2.close()
                if frag not in ids_cache[url]:
                    broken.append(f'{p}: {h} -> anchor #{frag} tak wujud')
    assert broken == [], '\n'.join(broken)
    assert len(checked) >= 12


def test_04b_old_anchor_links_redirect(page):
    page.goto('index.html#kuiz')
    expect(page).to_have_url(re.compile('pages/practice-lab#kuiz$'))
    page.goto('index.html#glosari')
    expect(page).to_have_url(re.compile('pages/glossary$'))


def test_04c_lessons_json_matches_pages(page, data):
    for m in data['lessons']['modules']:
        page.goto(m['page'])
        for l in m['lessons']:
            expect(page.locator(f'section.lesson#{l["id"]}')).to_have_count(1)


# ---------- helpers: kuiz ----------
def answer_current(page, data, correct=True):
    qtext = page.locator('.quiz-q').inner_text()
    q = next(x for x in data['quiz']['questions'] if x['q'] == qtext)
    idx = q['a'] if correct else (q['a'] + 1) % len(q['o'])
    page.locator(f'.opt[data-opt="{idx}"]').click()
    return q


# ---------- 5. Quiz scoring ----------
def test_05_quiz_scoring_all_correct(page, data):
    page.goto('pages/practice-lab.html')
    quiz = page.locator('#kuizkotak')
    expect(quiz.locator('.quiz-q')).to_be_visible()
    n = len([q for q in data['quiz']['questions'] if q['level'] == 'beginner'])
    for i in range(n):
        expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan {i + 1} dari {n}')
        answer_current(page, data, True)
        expect(quiz.locator('.fb.ok')).to_contain_text('Betul!')
        expect(quiz.locator('[data-quiz-score]')).to_have_text(str(i + 1))
        quiz.locator('[data-next], [data-finish]').click()
    expect(quiz.locator('[data-quiz-final]')).to_have_text(f'{n} / {n}')
    best = page.evaluate("JSON.parse(localStorage.getItem('bqa-progress-v2')).quizzes.beginner.best")
    assert best == 100
    assert page.errors == []


def test_05b_quiz_levels_and_navigation(page, data):
    page.goto('pages/practice-lab.html')
    quiz = page.locator('#kuizkotak')
    quiz.locator('[data-level="advanced"]').click()
    n_adv = len([q for q in data['quiz']['questions'] if q['level'] == 'advanced'])
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 1 dari {n_adv}')
    quiz.locator('[data-next]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 2 dari {n_adv}')
    quiz.locator('[data-prev]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 1 dari {n_adv}')
    quiz.locator('[data-go="4"]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 5 dari {n_adv}')
    quiz.locator('[data-level="all"]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 1 dari {len(data["quiz"]["questions"])}')


# ---------- 6. Quiz answer validation, review & retry ----------
def test_06_quiz_wrong_answer_review_retry(page, data):
    page.goto('pages/practice-lab.html')
    quiz = page.locator('#kuizkotak')
    expect(quiz.locator('.quiz-q')).to_be_visible()
    q = answer_current(page, data, False)
    expect(quiz.locator('.fb.no')).to_contain_text('Alamak, salah.')
    expect(quiz.locator('.fb.no')).to_contain_text(q['o'][q['a']])
    expect(quiz.locator('.opt.ok')).to_have_count(1)
    expect(quiz.locator('.opt.no')).to_have_count(1)
    expect(quiz.locator('.opt').first).to_be_disabled()
    n = len([x for x in data['quiz']['questions'] if x['level'] == 'beginner'])
    quiz.locator('[data-next]').click()
    for _ in range(n - 1):
        answer_current(page, data, True)
        quiz.locator('[data-next], [data-finish]').click()
    expect(quiz.locator('[data-quiz-final]')).to_have_text(f'{n - 1} / {n}')
    quiz.locator('[data-review-btn]').click()
    expect(quiz.locator('[data-review] .review-item')).to_have_count(1)
    expect(quiz.locator('[data-review]')).to_contain_text(q['q'])
    quiz.locator('[data-retry]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 1 dari {n}')
    expect(quiz.locator('[data-quiz-score]')).to_have_text('0')


def test_06b_quiz_cannot_finish_with_unanswered(page, data):
    page.goto('pages/practice-lab.html')
    quiz = page.locator('#kuizkotak')
    n = len([x for x in data['quiz']['questions'] if x['level'] == 'beginner'])
    quiz.locator(f'[data-go="{n - 1}"]').click()
    answer_current(page, data, True)
    quiz.locator('[data-finish]').click()
    expect(quiz.locator('[data-quiz-pos]')).to_have_text(f'Soalan 1 dari {n}')
    expect(quiz.locator('[data-quiz-final]')).to_have_count(0)


# ---------- 7. Bug report generation ----------
def test_07_bug_report_validation_and_output(page):
    page.goto('pages/practice-lab.html#bug-generator')
    page.locator('#bug-preview').click()
    expect(page.locator('#bug-form [aria-invalid="true"]')).to_have_count(5)
    expect(page.locator('#err-title')).to_have_text('Tajuk bug wajib diisi.')
    expect(page.locator('#bug-title')).to_be_focused()
    page.fill('#bug-title', 'Butang Simpan tak berfungsi')
    page.fill('#bug-env', 'Chrome 120, Windows 11, staging v1.2')
    page.fill('#bug-steps', 'Buka profile\nUbah nama\nKlik Simpan')
    page.fill('#bug-exp', 'Nama dikemas kini')
    page.fill('#bug-act', 'Tiada perubahan, tiada mesej')
    page.select_option('#bug-sev', 'Medium')
    page.select_option('#bug-pri', 'Low')
    page.locator('#bug-preview').click()
    expect(page.locator('#bug-form [aria-invalid="true"]')).to_have_count(0)
    out = page.locator('#bug-output').inner_text()
    assert 'Tajuk       : Butang Simpan tak berfungsi' in out
    assert '  1. Buka profile\n  2. Ubah nama\n  3. Klik Simpan' in out
    assert 'Severity    : Medium    Priority: Low' in out
    assert page.evaluate("JSON.parse(localStorage.getItem('bqa-progress-v2')).practice.bugreport > 0")
    page.reload()
    expect(page.locator('#bug-title')).to_have_value('Butang Simpan tak berfungsi')   # draf dipulihkan
    page.once('dialog', lambda d: d.accept())
    page.locator('#bug-reset').click()
    expect(page.locator('#bug-title')).to_have_value('')
    expect(page.locator('#bug-output')).to_have_class(re.compile('empty'))
    assert page.errors == []


# ---------- 8. Clipboard ----------
def test_08_clipboard_copy(browser, base_url):
    ctx = make_context(browser, base_url, viewport={'width': 1280, 'height': 900})
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    pg = ctx.new_page()
    pg.goto('pages/practice-lab.html#bug-generator')
    pg.locator('#bug-sample').click()
    pg.locator('#bug-copy').click()
    expect(pg.locator('.toast')).to_have_text('Bug report disalin ke clipboard.')
    clip = pg.evaluate('navigator.clipboard.readText()')
    assert clip == pg.locator('#bug-output').inner_text()
    assert 'Butang "Bayar" tak respond kat Safari iPhone' in clip
    pg.goto('pages/manual-testing.html#bug')
    pg.get_by_role('button', name='Salin contoh').click()
    assert pg.evaluate('navigator.clipboard.readText()').startswith('Tajuk       : Butang "Bayar"')
    ctx.close()


# ---------- 9. Test case creation ----------
def add_tc(page, scenario, steps='1. Buka page\n2. Klik', expected='Berjaya'):
    page.fill('#tc-scenario', scenario)
    page.fill('#tc-steps', steps)
    page.fill('#tc-expected', expected)
    page.locator('#tc-submit').click()


def test_09_testcase_create_and_validate(page):
    page.goto('pages/practice-lab.html#playground')
    page.locator('#tc-submit').click()
    expect(page.locator('#tc-form [aria-invalid="true"]')).to_have_count(3)
    expect(page.locator('#tc-id')).to_have_value('TC-01')
    add_tc(page, 'Login dengan password salah')
    expect(page.locator('#tc-tbody tr[data-row="TC-01"]')).to_contain_text('Login dengan password salah')
    expect(page.locator('#tc-id')).to_have_value('TC-02')
    page.fill('#tc-id', 'TC-01')
    add_tc(page, 'Duplikat')
    expect(page.locator('#tcerr-id')).to_have_text('ID ni dah digunakan. Guna ID lain.')
    page.locator('[data-exercise="cart"]').click()
    expect(page.locator('#tc-exercise')).to_contain_text('Shopping cart')
    page.locator('[data-load-samples]').click()
    expect(page.locator('#tc-tbody tr')).to_have_count(3)
    expect(page.locator('#tc-counts')).to_contain_text('3 test case')
    page.reload()
    expect(page.locator('#tc-tbody tr')).to_have_count(3)   # kekal selepas reload
    assert page.errors == []


# ---------- 10. Test case edit, status & delete ----------
def test_10_testcase_edit_status_delete(page):
    page.goto('pages/practice-lab.html#playground')
    add_tc(page, 'Scenario asal')
    add_tc(page, 'Scenario kedua')
    page.locator('#tc-tbody [data-edit="0"]').click()
    expect(page.locator('#tc-form-title')).to_have_text('Edit TC-01')
    page.fill('#tc-scenario', 'Scenario dikemas kini')
    page.locator('#tc-submit').click()
    expect(page.locator('#tc-tbody tr[data-row="TC-01"]')).to_contain_text('Scenario dikemas kini')
    page.locator('#tc-tbody #st-1').select_option('Fail')
    expect(page.locator('#tc-counts')).to_contain_text('Fail: 1')
    page.locator('#tc-tbody #st-0').select_option('Pass')
    expect(page.locator('#tc-counts')).to_contain_text('Pass: 1')
    page.once('dialog', lambda d: d.dismiss())
    page.locator('#tc-tbody [data-del="0"]').click()
    expect(page.locator('#tc-tbody tr')).to_have_count(2)       # batal padam
    page.once('dialog', lambda d: d.accept())
    page.locator('#tc-tbody [data-del="0"]').click()
    expect(page.locator('#tc-tbody tr')).to_have_count(1)
    expect(page.locator('#tc-tbody tr[data-row="TC-02"]')).to_be_visible()


# ---------- 11. CSV export ----------
def test_11_csv_export(page):
    page.goto('pages/practice-lab.html#playground')
    add_tc(page, 'Nama dengan "petikan", koma', steps='1. Satu\n2. Dua', expected='OK')
    with page.expect_download() as dl:
        page.locator('#tc-export').click()
    d = dl.value
    assert d.suggested_filename == 'test-cases-belajarqa.csv'
    raw = open(d.path(), encoding='utf-8-sig').read()
    rows = list(csv.reader(io.StringIO(raw)))
    assert rows[0] == ['Test Case ID', 'Test Scenario', 'Preconditions', 'Test Steps', 'Test Data', 'Expected Result', 'Actual Result', 'Status']
    assert rows[1][0] == 'TC-01'
    assert rows[1][1] == 'Nama dengan "petikan", koma'
    assert rows[1][3] == '1. Satu\n2. Dua'
    assert rows[1][7] == 'Not run'


# ---------- 12. Progress persistence ----------
def test_12_progress_persistence_and_reset(page, data):
    page.goto('pages/fundamentals.html')
    btn = page.locator('#sdlc .done-btn')
    expect(btn).to_have_attribute('aria-pressed', 'false')
    btn.click()
    expect(btn).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.toc a[href="#sdlc"]')).to_have_class(re.compile('done'))
    page.reload()
    expect(page.locator('#sdlc .done-btn')).to_have_attribute('aria-pressed', 'true')
    total = sum(len(m['lessons']) for m in data['lessons']['modules']) + len(data['lessons']['extras'])
    pct = round(1 / total * 100)
    expect(page.locator('[data-progress-pct]')).to_have_text(f'{pct}%')
    page.goto('pages/progress.html')
    n = sum(len(m['lessons']) for m in data['lessons']['modules'])
    expect(page.locator('[data-stat="lessons"]')).to_have_text(f'1/{n}')
    page.goto('pages/career.html')
    page.locator('label[for="c1"]').click()
    page.goto('pages/progress.html')
    expect(page.locator('[data-stat="roadmap"]')).to_have_text('1/16')
    page.once('dialog', lambda d: d.accept())
    page.locator('#reset-progress').click()
    expect(page.locator('[data-stat="lessons"]')).to_have_text(f'0/{n}')
    expect(page.locator('[data-stat="roadmap"]')).to_have_text('0/16')
    expect(page.locator('.box.note')).to_contain_text('Tanpa log masuk, progress hilang')


def test_12c_module_certificate_flow(page, data):
    import json, pathlib
    cq = json.loads((pathlib.Path(__file__).parent.parent / 'data' / 'cert-quiz.json').read_text(encoding='utf-8'))
    mod = [m for m in data['lessons']['modules'] if m['id'] == 'tools'][0]
    # every module page has a certificate section, and each has quiz questions
    for m in data['lessons']['modules']:
        assert len(cq['modules'][m['id']]) >= 5, m['id']
    page.goto('pages/tools.html')
    expect(page.locator('#sijil .cert-lock')).to_contain_text(f"0 / {len(mod['lessons'])} pelajaran siap")
    for l in mod['lessons']:
        page.locator(f"#{l['id']} .done-btn").click()
    page.locator('[data-cert-start]').click()
    qs = cq['modules']['tools']
    # wrong answers -> fail with explanations
    for i, q in enumerate(qs):
        page.check(f'#sijil input[name="cq{i}"][value="{(q["a"] + 1) % len(q["o"])}"]')
    page.locator('#sijil button[type=submit]').click()
    expect(page.locator('#sijil .fb.no')).to_contain_text('Skor 0%')
    expect(page.locator('#sijil .cq-e')).to_have_count(len(qs))
    # retry, all correct -> pass and certificate
    page.locator('[data-cert-retry]').click()
    for i, q in enumerate(qs):
        page.check(f'#sijil input[name="cq{i}"][value="{q["a"]}"]')
    page.locator('#sijil button[type=submit]').click()
    expect(page.locator('#sijil .tag.ok')).to_contain_text('Lulus · 100%')
    page.fill('#sijil input[name=cert-name]', 'Ali bin Abu')
    page.locator('#sijil .cert-form button[type=submit]').click()
    expect(page.locator('#sijil .cert-out')).to_be_visible()
    expect(page.locator('#sijil .cert-img')).to_have_attribute('alt', re.compile(r'QA Tools untuk Ali bin Abu, kod BQA-TOOL-[0-9A-Z]{6}'))
    expect(page.locator('#sijil [data-cert-dl]')).to_have_attribute('href', re.compile('^data:image/png;base64,'))
    expect(page.locator('#sijil .cert-note')).to_contain_text('bukan kelayakan rasmi')
    # LinkedIn share: panel with post text; "Buka LinkedIn" downloads, copies and opens the post box
    page.locator('#sijil [data-cert-share]').click()
    post = page.locator('#sijil [data-cert-post]')
    expect(post).to_have_value(re.compile(r'modul QA Tools di Belajar QA.*Skor kuiz sijil: 100%.*https://belajarqa.my/\?utm_source=linkedin_cert', re.S))
    # post language can be switched on its own
    page.locator('#sijil [data-post-lang="en"]').click()
    expect(post).to_have_value(re.compile(r'^I just completed the QA Tools module on Belajar QA.*Certificate quiz score: 100%', re.S))
    expect(page.locator('#sijil .cert-img')).to_have_attribute('alt', re.compile(r'^Sijil QA Tools'))
    page.locator('#sijil [data-post-lang="ms"]').click()
    expect(post).to_have_value(re.compile(r'^Saya baru siapkan modul QA Tools'))
    seen = []
    page.context.route('**://www.linkedin.com/**', lambda r: (seen.append(r.request.url), r.fulfill(status=200, body='ok', content_type='text/plain')))
    with page.expect_download() as dl, page.context.expect_page() as popup:
        page.locator('#sijil [data-cert-open]').click()
    assert dl.value.suggested_filename == 'sijil-belajarqa-tools.png'
    popup.value.wait_for_load_state()
    assert seen and 'shareActive=true' in seen[0] and 'belajarqa.my' in urllib.parse.unquote(seen[0])
    popup.value.close()
    # English version: same code, English file name, choice remembered
    code_ms = re.search(r'BQA-TOOL-[0-9A-Z]{6}', page.get_attribute('#sijil .cert-img', 'alt')).group(0)
    page.locator('#sijil [data-lang="en"]').click()
    expect(page.locator('#sijil [data-lang="en"]')).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#sijil .cert-img')).to_have_attribute('alt', re.compile(r'\(English\) QA Tools untuk Ali bin Abu, kod ' + code_ms))
    expect(page.locator('#sijil [data-cert-dl]')).to_have_attribute('download', 'certificate-belajarqa-tools.png')
    expect(page.locator('#sijil [data-cert-post]')).to_have_value(re.compile(r'^I just completed the QA Tools module on Belajar QA'))
    # remembered after reload, and listed on the progress page
    page.reload()
    expect(page.locator('#sijil .cert-out')).to_be_visible()
    expect(page.locator('#sijil [data-lang="en"]')).to_have_attribute('aria-pressed', 'true')
    page.goto('pages/progress.html')
    expect(page.locator('#sijil .cert-list li.earned')).to_have_count(1)
    expect(page.locator('#sijil')).to_contain_text('1 / 6 setakat ni')


def test_12b_old_roadmap_progress_is_preserved(page):
    page.goto('index.html')
    page.evaluate("localStorage.setItem('qa-progress', JSON.stringify({c1:true,c16:true}))")
    page.goto('pages/career.html')
    expect(page.locator('#c1')).to_be_checked()
    expect(page.locator('#c16')).to_be_checked()
    expect(page.locator('#pct')).to_have_text('13% siap (2 dari 16)')


# ---------- 13. Theme switching ----------
def pick_theme(page, name):
    page.locator('[data-theme-toggle]').click()
    expect(page.locator('#theme-menu')).to_be_visible()
    page.get_by_role('menuitemradio', name=re.compile(name)).click()
    expect(page.locator('#theme-menu')).to_be_hidden()


def test_13_theme_switch_persists(page):
    page.emulate_media(color_scheme='light')
    page.goto('index.html')
    html = page.locator('html')
    expect(html).to_have_attribute('data-theme', 'light')
    pick_theme(page, 'Gelap')
    expect(html).to_have_attribute('data-theme', 'dark')
    bg = page.evaluate("getComputedStyle(document.body).backgroundColor")
    assert bg == 'rgb(20, 16, 31)'
    page.goto('pages/glossary.html')
    expect(page.locator('html')).to_have_attribute('data-theme', 'dark')
    pick_theme(page, 'Cerah')
    expect(page.locator('html')).to_have_attribute('data-theme', 'light')
    page.reload()
    expect(page.locator('html')).to_have_attribute('data-theme', 'light')


# ---------- 14. Glossary search ----------
def test_14_glossary_search_filters(page, data):
    page.goto('pages/glossary.html')
    items = page.locator('#gl .gl-item')
    expect(items).to_have_count(len(data['glossary']['terms']))
    page.fill('#cari', 'regression')
    expect(items.filter(has_text='Regression testing')).to_have_count(1)
    page.fill('#cari', 'zzzzqx')
    expect(items).to_have_count(0)
    expect(page.locator('#kosong')).to_be_visible()
    page.locator('#gl-clear').click()
    n_ai = len([t for t in data['glossary']['terms'] if t['cat'] == 'AI'])
    page.locator('#gl-cats [data-cat="AI"]').click()
    expect(items).to_have_count(n_ai)
    page.locator('#gl-cats [data-cat=""]').click()
    n_s = len([t for t in data['glossary']['terms'] if t['term'].upper().startswith('S')])
    page.locator('#gl-az [data-letter="S"]').click()
    expect(items).to_have_count(n_s)
    expect(page.locator('#gl-az [data-letter="Q"]')).to_be_disabled()
    # semua 30 istilah asal masih wujud
    for old in ['Bug / Defect', 'Traceability matrix', 'Flaky test', 'Prompt injection', 'ISTQB', 'Equivalence partitioning']:
        assert any(t['term'] == old for t in data['glossary']['terms'])
    assert page.errors == []


# ---------- 15. Responsive layouts ----------
@pytest.mark.parametrize('w,h', [(375, 812), (768, 1024), (1280, 900)])
def test_15_no_horizontal_scroll(browser, base_url, w, h):
    ctx = make_context(browser, base_url, viewport={'width': w, 'height': h})
    pg = ctx.new_page()
    bad = []
    for p in PAGES:
        pg.goto(p)
        pg.wait_for_load_state('networkidle')
        sw = pg.evaluate('document.documentElement.scrollWidth')
        if sw > w:
            culprit = pg.evaluate("""(w)=>{const out=[];document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();
              if(r.right>w+1 && !e.closest('.tw') && !e.closest('pre')) out.push(e.tagName+'.'+e.className)});return out.slice(0,5)}""", w)
            bad.append(f'{p} @ {w}px: scrollWidth {sw} {culprit}')
    ctx.close()
    assert bad == [], '\n'.join(bad)


# ---------- 16. Keyboard accessibility ----------
def test_16_keyboard_access(page, data):
    page.goto('pages/practice-lab.html')
    page.keyboard.press('Tab')
    expect(page.locator('a.skip')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page).to_have_url(re.compile('#kandungan$'))
    # Jawab kuiz guna keyboard sahaja
    expect(page.locator('.quiz-q')).to_be_visible()
    qtext = page.locator('.quiz-q').inner_text()
    q = next(x for x in data['quiz']['questions'] if x['q'] == qtext)
    opt = page.locator(f'.opt[data-opt="{q["a"]}"]')
    opt.focus()
    page.keyboard.press('Enter')
    expect(page.locator('.fb.ok')).to_be_visible()
    expect(page.locator('[data-next]')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.locator('[data-quiz-pos]')).to_contain_text('Soalan 2')
    # Semua butang & link ada nama yang boleh dibaca
    unnamed = page.evaluate("""[...document.querySelectorAll('a,button,input,select,textarea')].filter(e=>{
        if(e.type==='hidden' || e.closest('[hidden]')) return false;
        const lbl=e.getAttribute('aria-label')||e.innerText||e.value||'';
        const hasFor=e.id && document.querySelector('label[for="'+e.id+'"]');
        const wrapped=e.closest('label');
        return !(lbl.trim()||hasFor||wrapped||e.getAttribute('aria-labelledby'));
      }).map(e=>e.outerHTML.slice(0,80))""")
    assert unnamed == [], unnamed


def test_16b_mobile_menu_keyboard(browser, base_url):
    ctx = make_context(browser, base_url, viewport={'width': 375, 'height': 812})
    pg = ctx.new_page()
    pg.goto('index.html')
    pg.locator('.nav-toggle').focus()
    pg.keyboard.press('Enter')
    expect(pg.locator('#site-nav')).to_be_visible()
    pg.keyboard.press('Escape')
    expect(pg.locator('.nav-toggle')).to_be_focused()
    ctx.close()


# ---------- 17. Console errors on every page ----------
def test_17_no_console_errors(page):
    for p in PAGES:
        page.goto(p)
        page.wait_for_load_state('networkidle')
    assert page.errors == [], '\n'.join(page.errors)


# ---------- Extra: career assessment & SEO ----------
def test_18_career_assessment(page):
    page.goto('pages/career.html#assessment')
    page.get_by_role('button', name='Lihat cadangan laluan').click()
    expect(page.locator('#as-err-0')).to_have_text('Sila pilih satu jawapan.')
    for i in range(6):
        page.locator(f'input[name="q{i}"]').last.check()
    page.get_by_role('button', name='Lihat cadangan laluan').click()
    expect(page.locator('#as-result')).to_contain_text('Laluan Automation')
    expect(page.locator('#as-result')).to_contain_text('tak menjamin pekerjaan')
    page.reload()
    expect(page.locator('#as-result')).to_be_visible()
    page.locator('#as-retake').click()
    expect(page.locator('#as-form')).to_be_visible()


def test_19_seo_and_security_meta(page):
    titles = set()
    for p in PAGES:
        page.goto(p)
        t = page.title()
        assert t and t not in titles, f'title kosong/berulang: {p}'
        titles.add(t)
        assert page.locator('meta[name="description"]').get_attribute('content')
        csp = page.locator('meta[http-equiv="Content-Security-Policy"]')
        expect(csp).to_have_count(1)
        assert page.evaluate("document.compatMode") == 'CSS1Compat'
        assert page.evaluate("!!document.querySelector('head meta[http-equiv=\"Content-Security-Policy\"]')")
        assert 'GTM-TMH6JF47' in page.content()
        assert page.locator('h1').count() == 1, f'{p}: mesti ada tepat satu h1'


# ---------- 20. English version + language switcher ----------
EN_PAGES = [p for p in PAGES if p != '404.html']
BM_WORDS = re.compile(r'\b(korang|kami|anda|dengan|untuk|belajar sekarang|pelajaran|tandakan|soalan|jawapan|seterusnya)\b', re.I)


@pytest.mark.parametrize('path', EN_PAGES)
def test_20_english_pages_render(page, path):
    page.goto('en/' + EN_PATH.get(path, path).replace('.html', '').replace('index', ''))
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    page.wait_for_load_state('networkidle')
    main = page.locator('main').inner_text()
    # Tiada sisa BM dalam kandungan utama (nama brand "Belajar QA" dibenarkan)
    leftovers = BM_WORDS.findall(main.replace('Belajar QA', ''))
    assert not leftovers, f'BM words on en/{path}: {sorted(set(leftovers))}'
    expect(page.locator('.lang-seg .is-cur')).to_contain_text('EN')
    expect(page.locator('.lang-seg a[data-lang-switch="ms"]')).to_have_text('BM')
    # Link page dalam /en/ kekal dalam /en/
    for a in page.locator('#site-nav ul a').all():
        href = urllib.parse.urljoin(page.url, a.get_attribute('href'))
        assert '/en/' in href, href
    assert page.errors == []


def test_20b_language_switch_remembers_choice(page):
    page.goto('pages/tools#postman')
    page.locator('.lang-seg a[data-lang-switch="en"]').click()
    page.wait_for_url(re.compile(r'/en/pages/tools#postman$'))
    expect(page.locator('html')).to_have_attribute('lang', 'en')
    # Pilihan diingat: buka link BM terus → dibawa ke English
    page.goto('pages/fundamentals')
    page.wait_for_url(re.compile(r'/en/pages/fundamentals$'))
    page.goto('?utm_source=wa_group')
    page.wait_for_url(re.compile(r'/en/\?utm_source=wa_group$'))
    # Tukar balik ke BM
    page.locator('.lang-seg a[data-lang-switch="ms"]').click()
    page.wait_for_url(re.compile(r'/\?utm_source=wa_group$|/$'))
    expect(page.locator('html')).to_have_attribute('lang', 'ms')
    page.goto('pages/learn')
    expect(page.locator('html')).to_have_attribute('lang', 'ms')
    assert page.errors == []


def test_20c_progress_shared_between_languages(page):
    page.goto('en/pages/start-here')
    btn = page.locator('section.lesson').first.locator('.done-btn')
    expect(btn).to_have_text(re.compile('Mark as done'))
    btn.click()
    expect(btn).to_have_text(re.compile('Completed'))
    page.goto('pages/start-here')
    expect(page.locator('section.lesson').first.locator('.done-btn')).to_have_text(re.compile('Dah selesai'))
    page.goto('en/pages/glossary')
    expect(page.locator('main')).not_to_contain_text('Kesilapan dalam software')
    assert page.errors == []


def test_20d_mobile_menu_language_choice(browser, base_url):
    ctx = make_context(browser, base_url, viewport={'width': 375, 'height': 812}, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.goto('pages/learn')
    expect(pg.locator('.lang-seg a[data-lang-switch="en"]')).to_be_visible()
    expect(pg.locator('.lang-seg .is-cur')).to_be_visible()   # BM | EN kekal penuh di telefon
    pg.locator('.nav-toggle').click()
    row = pg.locator('.nav-lang')
    expect(row).to_be_visible()
    expect(row.locator('.is-cur')).to_have_text('Bahasa Melayu')
    row.get_by_role('link', name='English').click()
    pg.wait_for_url(re.compile(r'/en/pages/learn$'))
    pg.locator('.nav-toggle').click()
    expect(pg.locator('.nav-lang .is-cur')).to_have_text('English')
    ctx.close()


# ---------- 21. Short promo links ----------
@pytest.mark.parametrize('slug,src', [('threads', 'threads'), ('fb', 'fb_page'), ('fbgroup', 'fb_group'), ('wa', 'wa_group'), ('ig', 'ig_story'), ('li', 'linkedin')])
def test_21_short_links_redirect_with_utm(page, slug, src):
    page.goto(slug)
    page.wait_for_url(re.compile(r'/\?utm_source=' + src + '$'))
    expect(page.locator('html')).to_have_attribute('lang', 'ms')
    assert page.errors == []


def test_21b_short_link_respects_english_choice(page):
    page.goto('en/')
    page.evaluate("localStorage.setItem('bqa-lang', JSON.stringify('en'))")
    page.goto('threads')
    page.wait_for_url(re.compile(r'/en/\?utm_source=threads$'))
    assert page.errors == []


# ---------- 22. Installable app (PWA) + offline ----------
def test_22_manifest_and_icons(page, base_url):
    page.goto('index.html')
    href = page.locator('link[rel=manifest]').get_attribute('href')
    m = page.request.get(urllib.parse.urljoin(page.url, href)).json()
    assert m['display'] == 'standalone' and m['start_url'] == '/?utm_source=pwa'
    for icon in m['icons']:
        r = page.request.get(urllib.parse.urljoin(base_url, icon['src'].lstrip('/')))
        assert r.ok and r.headers['content-type'] == 'image/png', icon['src']
    assert page.locator('link[rel=apple-touch-icon]').count() == 1
    # Butang pasang tersembunyi sampai browser kata boleh pasang
    expect(page.locator('footer [data-install]')).to_be_hidden()
    assert page.errors == []


def test_22b_works_offline_after_first_visit(browser, base_url):
    ctx = make_context(browser, base_url, service_workers='allow')
    pg = ctx.new_page()
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('index.html')
    pg.evaluate("navigator.serviceWorker.ready.then(() => true)")
    pg.wait_for_function("caches.keys().then(k => k.some(n => n.startsWith('bqa-') && n !== 'bqa-fonts'))", timeout=20000)
    pg.wait_for_timeout(1500)
    ctx.set_offline(True)
    for path, text in [('pages/tools', 'QA Tools'), ('pages/practice-lab', 'Practice Lab'), ('en/pages/glossary', 'QA Glossary')]:
        pg.goto(path)
        expect(pg.locator('h1')).to_contain_text(text)
    # Data (glosari English) dimuat dari simpanan offline
    expect(pg.locator('main')).to_contain_text('Bug / Defect')
    expect(pg.locator('main')).not_to_contain_text('Kesilapan dalam software')
    ctx.set_offline(False)
    assert errors == []
    ctx.close()


IPHONE = dict(viewport={'width': 390, 'height': 664}, device_scale_factor=3, is_mobile=True, has_touch=True,
              user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')


def test_22c_iphone_install_tip_opens_under_button(browser, base_url):
    ctx = make_context(browser, base_url, **IPHONE)
    pg = ctx.new_page()
    for path, title in [('', 'Tambah ke home screen iPhone'), ('en/', 'Add to your iPhone home screen')]:
        pg.goto(path)
        pg.locator('.nav-toggle').click()
        btn = pg.locator('.nav-install')
        btn.click()
        tip = pg.locator('#site-nav .install-tip')
        expect(tip).to_contain_text(title)
        expect(btn).to_have_attribute('aria-expanded', 'true')
        # Kotak berada terus bawah butang (bukan toast jauh di bawah skrin)
        b, t = btn.bounding_box(), tip.bounding_box()
        assert 0 <= t['y'] - (b['y'] + b['height']) <= 16
        tip.locator('.install-tip-x').click()
        expect(tip).to_have_count(0)
        expect(pg.locator('.toast.show')).to_have_count(0)
    ctx.close()


# ---------- 23. Ebook percuma ----------
@pytest.mark.parametrize('path,first,cover', [('index.html', 'ms', 'cover-ms.jpg'), ('en/index.html', 'en', 'cover-en.jpg')])
def test_23_ebook_download_section(page, path, first, cover):
    page.goto(path)
    sec = page.locator('#ebook')
    sec.scroll_into_view_if_needed()
    expect(sec.locator('img')).to_be_visible()
    assert sec.locator('img').evaluate('i => i.decode().then(() => i.naturalWidth)') > 0
    assert sec.locator('img').get_attribute('src').endswith(cover)
    links = sec.locator('a[data-ebook]')
    assert links.count() == 2 and links.first.get_attribute('data-ebook') == first
    for i in range(2):
        a = links.nth(i)
        assert a.get_attribute('download') is not None
        r = page.request.get(urllib.parse.urljoin(page.url, a.get_attribute('href')))
        assert r.ok and r.headers['content-type'] == 'application/pdf' and r.body()[:5] == b'%PDF-'
    # Footer pun ada pautan ke bahagian ebook
    page.locator('footer a[href$="#ebook"]').click()
    expect(page.locator('#ebook')).to_be_in_viewport()
    assert page.errors == []


def test_23b_ebook_download_is_tracked(page):
    page.goto('index.html')
    page.evaluate("window.__ev = []; window.track = (n, p) => window.__ev.push([n, p])")
    with page.expect_download() as dl:
        page.locator('#ebook a[data-ebook="ms"]').click()
    assert dl.value.suggested_filename == 'belajar-qa-ebook-bm.pdf'
    ev = [e for e in page.evaluate('window.__ev') if e[0] == 'ebook_download']
    assert ev == [['ebook_download', {'ebook_lang': 'ms', 'page_lang': 'ms'}]]


def test_23c_ebook_short_link_opens_section(page):
    page.goto('ebook')
    page.wait_for_url(re.compile(r'/\?utm_source=ebook_link#ebook$'))
    expect(page.locator('#ebook')).to_be_in_viewport()
    assert page.errors == []


# ---------- 24. Nota privasi ----------
@pytest.mark.parametrize('path,word', [('index.html', 'Privasi'), ('en/pages/tools.html', 'Privacy')])
def test_24_footer_privacy_note(page, path, word):
    page.goto(path)
    note = page.locator('footer .footer-privacy')
    expect(note).to_contain_text(word)
    expect(note).to_contain_text('Google Analytics')
    links = note.locator('a[target=_blank][rel~=noopener]')
    assert links.count() == 2
    assert all(links.nth(i).get_attribute('href').startswith('https://') for i in range(2))


# ---------- 25. Kaunter pelawat (TV pixel) ----------
@pytest.mark.parametrize('path,word', [('index.html', 'singgah'), ('en/index.html', 'visited')])
def test_25_visitor_counter_shows_count(page, path, word):
    calls = []
    page.on('request', lambda r: calls.append(r.url) if 'abacus' in r.url else None)
    page.goto(path)
    tv = page.locator('#pelawat .tv')
    tv.scroll_into_view_if_needed()
    expect(tv.locator('svg')).to_be_visible()
    expect(tv.locator('.tv-count')).to_have_text(re.compile(r'^1[,.]234$'))
    expect(tv).to_contain_text(word)
    expect(tv).to_have_attribute('data-count', '1234')
    assert len(calls) == 1 and '/hit/belajarqa/visitors-dev' in calls[0]
    # Lawatan kedua dari browser sama: baca sahaja, tak tambah
    calls.clear()
    page.reload()
    expect(tv.locator('.tv-count')).to_have_text(re.compile(r'^1[,.]234$'))
    assert len(calls) == 1 and '/get/belajarqa/visitors-dev' in calls[0]
    assert page.errors == []


def test_25b_new_visitor_counted_from_any_page(page):
    calls = []
    page.on('request', lambda r: calls.append(r.url) if 'abacus' in r.url else None)
    page.goto('pages/tools.html')
    page.wait_for_function('() => !!localStorage.getItem("bqa-visit")')
    assert len(calls) == 1 and '/hit/' in calls[0]
    page.goto('pages/glossary.html')
    page.wait_for_timeout(300)
    assert len(calls) == 1   # tak dikira lagi


def test_25c_counter_down_shows_no_signal(page):
    page.route('https://abacus.jasoncameron.dev/**', lambda r: r.fulfill(status=503, body='down'))
    page.goto('index.html')
    tv = page.locator('#pelawat .tv')
    expect(tv).to_have_class(re.compile(r'is-off'))
    expect(tv.locator('.tv-count')).to_contain_text('Kaunter tengah rehat')
    assert page.evaluate('localStorage.getItem("bqa-visit")') is None   # cuba kira lagi lawatan depan


def test_25d_counter_hanging_times_out(page):
    """Abacus tergantung (tak jawab langsung): lepas timeout, TV tunjuk NO SIGNAL, bukan static selamanya."""
    page.route('https://abacus.jasoncameron.dev/**', lambda r: None)   # tak pernah jawab
    page.goto('index.html')
    tv = page.locator('#pelawat .tv')
    expect(tv).to_have_class(re.compile(r'is-off'), timeout=9000)
    expect(tv.locator('.tv-count')).to_contain_text('Kaunter tengah rehat')
    assert page.errors == []


def test_25e_counter_down_shows_last_known_count(page):
    """Browser yang pernah nampak kiraan tunjuk kiraan terakhir dengan "+" bila kaunter down."""
    page.add_init_script("localStorage.setItem('bqa-visit', '1'); localStorage.setItem('bqa-visit-count', '987')")
    page.route('https://abacus.jasoncameron.dev/**', lambda r: r.fulfill(status=503, body='down'))
    page.goto('index.html')
    tv = page.locator('#pelawat .tv')
    expect(tv.locator('.tv-count')).to_have_text('987+')
    expect(tv).to_have_class(re.compile(r'is-stale'))
    expect(tv).not_to_have_class(re.compile(r'is-off'))


# ---------- 26. Belanja Ayam Gepuk ----------
@pytest.mark.parametrize('path', ['pages/sokong.html', 'en/pages/support.html'])
def test_26_ayam_gepuk_page_picker(page, path):
    page.goto(path)
    expect(page.locator('.ayam-art svg')).to_be_visible()
    card = page.locator('[data-ayam]')
    pay = card.locator('[data-pay]')
    # Pautan toyyibPay sebenar (AYAM dalam _src/build.py)
    expect(pay).to_have_attribute('href', 'https://toyyibpay.com/belajarqa-1set')
    expect(card.locator('.ayam-methods')).to_be_visible()
    intl = card.locator('[data-intl]')                # butang Antarabangsa (Buy Me a Coffee)
    expect(intl).to_be_visible()
    expect(intl).to_have_attribute('href', 'https://buymeacoffee.com/belajarqa')
    expect(intl).to_have_attribute('target', '_blank')
    card.locator('[data-sets="5"]').click()
    expect(card.locator('[data-total]')).to_have_text('RM50')
    expect(pay).to_have_attribute('href', 'https://toyyibpay.com/belajarqa-5set')
    expect(card.locator('[data-sets="5"]')).to_have_attribute('aria-pressed', 'true')
    expect(card.locator('[data-sets="1"]')).to_have_attribute('aria-pressed', 'false')
    card.locator('[data-sets="custom"]').click()
    expect(pay).to_have_attribute('href', 'https://toyyibpay.com/belajarqa-ayamgepuk')
    assert page.errors == []


def test_26b_ayam_gepuk_local_links_and_tracking(page):
    page.goto('pages/sokong.html')
    # Ganti config dengan pautan ujian (termasuk satu pilihan kosong) (ayam.js baca config masa load)
    cfg = '{"price": 10, "links": {"1": "https://pay.example.test/1", "2": "", "5": "https://pay.example.test/5", "custom": "https://pay.example.test/any"}}'
    page.route('**/pages/sokong.html', lambda r: r.fulfill(
        body=open(SITE / 'pages/sokong.html', encoding='utf-8').read().replace(
            re.search(r'data-ayam="([^"]*)"', open(SITE / 'pages/sokong.html', encoding='utf-8').read()).group(1), html.escape(cfg, quote=True)),
        content_type='text/html'))
    page.reload()
    page.evaluate("window.__ev = []; window.track = (n, p) => window.__ev.push([n, p])")
    card = page.locator('[data-ayam]')
    pay = card.locator('[data-pay]')
    expect(card.locator('.ayam-methods')).to_be_visible()
    expect(pay).to_have_attribute('href', 'https://pay.example.test/1')
    expect(pay).to_contain_text('RM10')
    card.locator('[data-sets="2"]').click()          # pautan 2 set belum ada
    expect(pay).to_have_attribute('aria-disabled', 'true')
    card.locator('[data-sets="custom"]').click()
    expect(pay).to_have_attribute('href', 'https://pay.example.test/any')
    card.locator('[data-sets="5"]').click()
    expect(pay).to_have_attribute('href', 'https://pay.example.test/5')
    page.context.route('https://pay.example.test/**', lambda r: r.fulfill(body='ok'))
    with page.context.expect_page() as newp:
        pay.click()
    newp.value.close()
    ev = [e for e in page.evaluate('window.__ev') if e[0] == 'donate_click']
    assert ev == [['donate_click', {'sets': '5', 'amount': 50, 'via': 'local'}]]


def test_26c_ayam_gepuk_thank_you_and_home_card(page):
    page.goto('pages/sokong.html?terima=1')
    expect(page.locator('[data-ayam-thanks]')).to_be_visible()
    page.goto('index.html')
    card = page.locator('#sokong')
    expect(card.locator('.ayam-mini svg')).to_be_attached()
    card.locator('a.btn').click()
    page.wait_for_url(re.compile(r'/pages/sokong'))
    assert page.errors == []


# ---------- 27. Tema Parade Hitam ----------
def test_27_parade_theme_menu_and_persist(page):
    page.emulate_media(color_scheme='light')
    page.goto('pages/fundamentals.html')
    html = page.locator('html')
    btn = page.locator('[data-theme-toggle]')
    expect(btn).to_have_attribute('aria-expanded', 'false')
    btn.click()
    expect(btn).to_have_attribute('aria-expanded', 'true')
    items = page.get_by_role('menuitemradio')
    expect(items).to_have_count(3)
    expect(page.get_by_role('menuitemradio', name=re.compile('Cerah'))).to_have_attribute('aria-checked', 'true')
    expect(page.get_by_role('menuitemradio', name=re.compile('Cerah'))).to_be_focused()
    page.keyboard.press('ArrowDown'); page.keyboard.press('ArrowDown')
    expect(page.get_by_role('menuitemradio', name=re.compile('Parade Hitam'))).to_be_focused()
    page.keyboard.press('Enter')
    expect(btn).to_be_focused()
    expect(html).to_have_attribute('data-skin', 'parade')
    expect(html).to_have_attribute('data-theme', 'light')
    assert page.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(214, 211, 206)'
    assert page.evaluate("getComputedStyle(document.querySelector('.site-header')).backgroundColor") == 'rgb(18, 16, 17)'
    expect(page.locator('.page-hero canvas.parade-strip')).to_have_count(1)
    expect(page.locator('#parade-font')).to_have_attribute('href', re.compile('Oswald'))
    expect(page.locator('meta[name=theme-color]')).to_have_attribute('content', '#121011')
    # Tanda selesai jadi butang perak uniform
    page.locator('#sdlc .done-btn').click()
    assert 'radial-gradient' in page.evaluate("getComputedStyle(document.querySelector('#sdlc .done-btn .ck'), '::before').backgroundImage")
    # Kekal selepas reload & di page lain, dan dipakai sebelum page dilukis (tiada kelip tema lain)
    page.goto('pages/learn.html')
    expect(html).to_have_attribute('data-skin', 'parade')
    assert page.evaluate("JSON.parse(localStorage.getItem('bqa-theme'))") == 'parade'
    # Escape tutup menu; klik luar tutup menu
    btn.click(); page.keyboard.press('Escape')
    expect(page.locator('#theme-menu')).to_be_hidden()
    btn.click(); page.locator('main').click(position={'x': 5, 'y': 300})
    expect(page.locator('#theme-menu')).to_be_hidden()
    # Balik ke Cerah: hiasan parade dibuang
    pick_theme(page, 'Cerah')
    expect(html).not_to_have_attribute('data-skin', 'parade')
    expect(page.locator('canvas.parade-strip')).to_have_count(0)
    assert not page.errors, page.errors


def test_27b_parade_no_flash_on_load(browser, base_url):
    ctx = make_context(browser, base_url)
    ctx.add_init_script("localStorage.setItem('bqa-theme', JSON.stringify('parade'))")
    # Rekod tema di dalam page itu sendiri, pada saat CSS pertama dilukis (bukan dari Python, supaya tiada isu masa)
    ctx.add_init_script("document.addEventListener('readystatechange', function () { if (!window.__skin) window.__skin = document.documentElement.getAttribute('data-skin') || 'none'; })")
    pg = ctx.new_page()
    pg.goto('index.html')
    assert pg.evaluate('window.__skin') == 'parade'
    expect(pg.locator('.hero canvas.parade-strip')).to_have_count(1)
    ctx.close()


@pytest.mark.parametrize('path', PAGES + ['en/index.html', 'en/pages/progress.html'])
def test_27c_parade_every_page_no_errors(browser, base_url, path):
    ctx = make_context(browser, base_url)
    ctx.add_init_script("localStorage.setItem('bqa-theme', JSON.stringify('parade'))")
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(path)
    expect(pg.locator('html')).to_have_attribute('data-skin', 'parade')
    if pg.locator('.page-hero, .hero').count():
        expect(pg.locator('canvas.parade-strip')).to_have_count(1)
    assert not errs, errs
    ctx.close()


def test_27d_parade_colours_pass_wcag_aa():
    css = (SITE / 'css' / 'style.css').read_text(encoding='utf-8')
    block = re.search(r':root\[data-skin="parade"\]\{(.*?)\}', css, re.S).group(1)
    v = dict(re.findall(r'--([a-z0-9-]+):(#[0-9A-Fa-f]{6})', block))

    def lum(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

    def ratio(a, b):
        x, y = sorted([lum(v[a]), lum(v[b])], reverse=True)
        return (x + 0.05) / (y + 0.05)
    for fg, bg in [('ink', 'bg'), ('ink', 'surface'), ('ink', 'surface-2'), ('mute', 'bg'), ('mute', 'surface'), ('mute', 'surface-2'),
                   ('primary', 'bg'), ('primary', 'surface'), ('primary', 'tint'), ('on-primary', 'primary'),
                   ('primary', 'surface-2'), ('ok', 'ok-bg'), ('bad', 'bad-bg'), ('warn', 'warn-bg'), ('ink', 'code-bg')]:
        assert ratio(fg, bg) >= 4.5, (fg, bg, round(ratio(fg, bg), 2))


def test_27e_parade_name_per_language(page):
    page.goto('en/index.html')
    page.locator('[data-theme-toggle]').click()
    expect(page.get_by_role('menuitemradio', name=re.compile('Midnight Parade'))).to_be_visible()
    page.goto('index.html')
    page.locator('[data-theme-toggle]').click()
    expect(page.get_by_role('menuitemradio', name=re.compile('Parade Hitam'))).to_be_visible()


# ---------- 28. Notis privasi (PDPA): BM & English, dipaut dari footer ----------
def test_28_privacy_notice_page(page):
    page.goto('index.html')
    page.locator('footer').get_by_role('link', name='Notis privasi', exact=True).click()
    expect(page).to_have_url(re.compile(r'pages/privasi(\.html)?$'))
    expect(page.locator('h1')).to_have_text('Notis privasi')
    body = page.locator('main')
    for h in ('Data yang kami kumpul', 'Berapa lama data disimpan', 'Hak korang', 'Jabatan Perlindungan Data Peribadi'):
        expect(body).to_contain_text(h)
    # Akaun aktif: Supabase (Singapura) disebut, tiada placeholder tertinggal
    html_ = page.content()
    assert 'Supabase' in html_ and 'Singapura' in html_
    assert '{auth' not in html_ and '{contact}' not in html_
    expect(body.get_by_role('link', name='privacy@belajarqa.my').first).to_have_attribute('href', 'mailto:privacy@belajarqa.my')
    # Versi English
    body.get_by_role('link', name='English').first.click()
    expect(page).to_have_url(re.compile(r'en/pages/privacy(\.html)?$'))
    expect(page.locator('h1')).to_have_text('Privacy notice')
    expect(page.locator('main')).to_contain_text('Your rights')
    expect(page.locator('footer').get_by_role('link', name='Privacy notice', exact=True)).to_be_visible()


# ---------- SEO: data berstruktur breadcrumb & sitemap dengan hreflang ----------
def test_seo_jsonld_and_sitemap():
    import json as _json
    for rel in ('pages/tools.html', 'en/pages/tools.html', 'pages/privasi.html'):
        html_ = (SITE / rel).read_text(encoding='utf-8')
        blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html_, re.S)
        assert len(blocks) == 1, rel
        types = [n['@type'] for n in _json.loads(blocks[0])['@graph']]
        assert 'WebPage' in types and 'BreadcrumbList' in types, rel
    sm = (SITE / 'sitemap.xml').read_text(encoding='utf-8')
    assert 'pages/progress' not in sm                        # page noindex tak masuk sitemap
    assert sm.count('<url>') == sm.count('<lastmod>') == 26
    assert '<xhtml:link rel="alternate" hreflang="en" href="https://belajarqa.my/en/pages/tools"/>' in sm


# ---------- Fetch yang dibatalkan sebab pengguna tinggalkan page bukan ralat ----------
def test_load_error_quiet_when_leaving_page(page):
    page.goto('pages/learn.html')
    page.evaluate('''() => {
      const el = document.createElement('div'); el.id = 'le-test'; document.body.appendChild(el);
      window.dispatchEvent(new Event('pagehide'));
      BQA.loadError(el, new TypeError('Failed to fetch'));
    }''')
    assert page.locator('#le-test').inner_html() == ''
    page.evaluate('''() => {
      window.dispatchEvent(new Event('pageshow'));
      BQA.loadError(document.getElementById('le-test'), new Error('HTTP 500 test'));
    }''')
    expect(page.locator('#le-test .box.warn')).to_be_visible()
    page.errors.clear()


def test_30_affiliate_links_are_disclosed():
    """Every affiliate link is marked sponsored, sits in a labelled box, and is disclosed in the footer and privacy notice."""
    import pathlib
    root = pathlib.Path(__file__).resolve().parent.parent
    for rel, tag, foot, priv in [('pages/career.html', 'Link affiliate', 'link affiliate', 'pages/privasi.html'),
                                 ('en/pages/career.html', 'Affiliate link', 'affiliate links', 'en/pages/privacy.html')]:
        src = (root / rel).read_text()
        links = re.findall(r'<a [^>]*href="https://s\.shopee\.com\.my/[^"]+"[^>]*>', src)
        assert links, rel
        for a in links:
            assert 'rel="sponsored noopener"' in a and 'target="_blank"' in a, a
        box = re.search(r'<div class="box affiliate"[\s\S]*?</div>', src).group(0)
        assert tag in box and 's.shopee.com.my' in box
        assert foot in src  # footer disclosure
        assert 'Shopee' in (root / priv).read_text()
    # only pages with a labelled box may carry Shopee affiliate links
    for p in root.glob('**/*.html'):
        if '_src' in p.parts or 'node_modules' in p.parts:
            continue
        t = p.read_text()
        if 's.shopee.com.my' in t:
            assert 'box affiliate' in t, p


@pytest.mark.parametrize('path,lang', [('pages/career.html', 'ms'), ('en/pages/career.html', 'en')])
def test_30b_affiliate_click_is_tracked(page, path, lang):
    page.goto(path)
    page.evaluate("""window.__ev = []; window.track = (n, p) => window.__ev.push([n, p]);
      window.addEventListener('click', e => e.preventDefault());""")
    page.locator('[data-affiliate="resume-service"] a').click()
    ev = [e for e in page.evaluate('window.__ev') if e[0] == 'affiliate_click']
    assert ev == [['affiliate_click', {'affiliate_item': 'resume-service', 'link_domain': 's.shopee.com.my', 'page_lang': lang}]]
    # the generic outbound event still fires too
    assert any(e[0] == 'outbound_click' and 's.shopee.com.my' in e[1]['url'] for e in page.evaluate('window.__ev'))
    assert page.errors == []


# ---------- 31. Butang kongsi ----------
@pytest.mark.parametrize('path,url,heading', [
    ('pages/tools.html', 'https://belajarqa.my/pages/tools', 'Kongsi page ni'),
    ('en/pages/tools.html', 'https://belajarqa.my/en/pages/tools', 'Share this page'),
    ('index.html', 'https://belajarqa.my/', 'Kongsi page ni'),
])
def test_31_share_bar_links(page, path, url, heading):
    page.goto(path)
    bar = page.locator('[data-share]')
    expect(bar.locator('summary')).to_have_text(heading)
    expect(bar.locator('.share-list')).to_be_hidden()   # menu tertutup, jimat ruang
    assert bar.get_attribute('data-url') == url
    enc = urllib.parse.quote(url, safe='')
    hrefs = {a.get_attribute('data-share-to'): a.get_attribute('href') for a in bar.locator('a[data-share-to]').all()}
    assert set(hrefs) == {'whatsapp', 'telegram', 'facebook', 'x', 'threads', 'linkedin'}
    assert hrefs['whatsapp'].startswith('https://wa.me/?text=') and enc in hrefs['whatsapp']
    assert hrefs['facebook'] == 'https://www.facebook.com/sharer/sharer.php?u=' + enc
    assert hrefs['linkedin'] == 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc
    assert ('url=' + enc) in hrefs['telegram'] and ('url=' + enc) in hrefs['x'] and enc in hrefs['threads']
    for a in bar.locator('a[data-share-to]').all():
        assert a.get_attribute('target') == '_blank' and 'noopener' in a.get_attribute('rel')
    assert page.errors == []


def test_31b_share_copy_and_tracking(page):
    page.goto('pages/fundamentals.html')
    page.evaluate("""window.__ev = []; window.track = (n, p) => window.__ev.push([n, p]);
      window.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); });""")
    bar = page.locator('[data-share]')
    bar.scroll_into_view_if_needed()
    bar.locator('summary').click()                      # tiada navigator.share dalam test: menu terbuka
    bar.locator('[data-share-to="whatsapp"]').click()
    expect(bar.locator('.share-list')).to_be_hidden()   # menu tutup lepas pilih
    bar.locator('summary').click()
    bar.locator('[data-share-copy]').click()
    expect(page.locator('.toast, [role=status]').filter(has_text='Link disalin')).to_be_visible()
    ev = [e for e in page.evaluate('window.__ev') if e[0] == 'share']
    assert ev == [['share', {'method': 'whatsapp', 'page': 'fundamentals'}], ['share', {'method': 'copy', 'page': 'fundamentals'}]]
    assert page.errors == []


@pytest.mark.parametrize('path', ['pages/privasi.html', 'pages/progress.html', 'en/pages/privacy.html', '404.html'])
def test_31c_no_share_bar_on_utility_pages(page, path):
    page.goto(path)
    assert page.locator('[data-share]').count() == 0


@pytest.mark.parametrize('path', ['index.html', 'pages/tools.html', 'pages/learn.html', 'en/pages/support.html'])
def test_31d_share_bar_spacing_is_even(page, path):
    """Ruang atas dan bawah bar kongsi sama (±6px) dan tak terlalu besar."""
    page.goto(path)
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(900)   # biar animasi .reveal habis
    above, below = page.evaluate("""() => {
      const b = document.querySelector('[data-share]'), p = b.previousElementSibling;
      let ref;
      if (getComputedStyle(p).backgroundColor !== 'rgba(0, 0, 0, 0)') ref = p.getBoundingClientRect().bottom;
      else { ref = 0; for (const c of p.querySelectorAll('*')) { const r = c.getBoundingClientRect(); if (r.height > 0 && r.width > 0 && r.bottom > ref) ref = r.bottom; } }
      const r = b.getBoundingClientRect();
      return [r.top - ref, document.querySelector('footer').getBoundingClientRect().top - r.bottom];
    }""")
    assert abs(above - below) <= 6 and 24 <= above <= 64, (above, below)


# ---------- 32. Page ulasan ----------
DEMO_REVIEWS = {'reviews': [
    {'name': 'Pengguna Demo A', 'rating': 5, 'text': 'Contoh ulasan untuk test <b>bukan sebenar</b>.', 'date': '2026-12', 'helped': ['Report bug / Bug reports']},
    {'name': '', 'rating': 4, 'text': 'Contoh kedua.', 'date': '2026-11'},
    {'name': 'Rosak', 'rating': 9, 'text': 'rating tak sah, tak dipapar'},
]}


def _form_posts(page):
    posts = []
    def handle(route):
        posts.append(urllib.parse.parse_qs(route.request.post_data or '', keep_blank_values=True))
        route.fulfill(status=200, body='ok')
    page.route('https://docs.google.com/forms/**', handle)
    return posts


@pytest.mark.parametrize('path,empty', [('pages/ulasan.html', 'Belum ada ulasan lagi'), ('en/pages/reviews.html', 'No reviews yet')])
def test_32_reviews_empty_state(page, path, empty):
    page.goto(path)
    expect(page.locator('[data-review-list]')).to_contain_text(empty)
    expect(page.locator('[data-review-draft]')).to_be_hidden()           # soalan baru dah ada dalam Google Form
    assert 'noindex' not in page.locator('meta[name=robots]').get_attribute('content')
    assert page.errors == []


def test_32a_reviews_in_sitemap_and_footer():
    sm = (SITE / 'sitemap.xml').read_text()
    assert 'https://belajarqa.my/pages/ulasan' in sm and 'https://belajarqa.my/en/pages/reviews' in sm and '/en/pages/ulasan' not in sm
    assert 'href="pages/ulasan"' in (SITE / 'index.html').read_text()


def test_32b_reviews_list_renders_and_escapes(page):
    page.route('**/data/reviews.json', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(DEMO_REVIEWS)))
    page.goto('pages/ulasan.html')
    cards = page.locator('.review-card')
    expect(cards).to_have_count(2)                                     # rating 9 ditapis
    expect(page.locator('[data-review-summary]')).to_contain_text('4.5')
    expect(page.locator('[data-review-summary]')).to_contain_text('dari 2 ulasan')
    expect(cards.nth(0)).to_contain_text('<b>bukan sebenar</b>')       # HTML dipapar sebagai teks
    expect(cards.nth(0).locator('.rv-tag')).to_have_text('Report bug')
    expect(cards.nth(1)).to_contain_text('Tanpa nama')
    assert page.errors == []


def test_32c_review_submit_goes_to_google_form(page):
    posts = _form_posts(page)
    page.goto('pages/ulasan.html')
    page.evaluate("window.__ev = []; window.track = (n, p) => window.__ev.push([n, p])")
    form = page.locator('[data-review-form]')
    form.locator('button[type=submit]').click()
    expect(form.locator('[data-err=rating]')).to_be_visible()          # rating wajib
    assert posts == []
    form.locator('label[for=r4]').click()
    expect(form.locator('[data-stars]')).to_have_attribute('data-v', '4')
    form.locator('#rv-text').fill('Bahagian bug report sangat membantu.')
    form.locator('#rv-name').fill('Aina')
    form.locator('.chip-check', has_text='Report bug').click()
    form.locator('input[name=consent]').check()
    form.locator('button[type=submit]').click()
    expect(page.locator('[data-review-done] [data-done-public]')).to_be_visible()
    assert len(posts) == 1
    q = posts[0]
    assert q['entry.757660775'] == ['4']
    assert q['entry.527291905'] == ['Report bug / Bug reports']
    assert q['entry.1417717553'] == ['Bahasa Melayu']
    assert q['entry.483267535'] == ['Bahagian bug report sangat membantu.']   # ulasan
    assert q['entry.47003347'] == ['Aina']                                     # nama paparan
    assert q['entry.1400825463'] == ['Ya, boleh papar / Yes, you may show it'] # setuju dipapar
    assert 'entry.1166746553' not in q and 'entry.28459034' not in q           # cadangan & emel kosong tak dihantar
    ev = [e for e in page.evaluate('window.__ev') if e[0] == 'review_submit']
    assert ev == [['review_submit', {'rating': 4, 'consent': True, 'has_text': True}]]


def test_32d_review_without_consent_is_private(page):
    posts = _form_posts(page)
    page.goto('en/pages/reviews.html')
    form = page.locator('[data-review-form]')
    form.locator('label[for=r5]').click()
    form.locator('#rv-text').fill('Great site')
    form.locator('button[type=submit]').click()
    expect(page.locator('[data-review-done] [data-done-private]')).to_be_visible()
    assert posts[0]['entry.1417717553'] == ['English']
    assert posts[0]['entry.483267535'] == ['Great site']
    assert 'entry.1400825463' not in posts[0]                                  # tak setuju: tiada persetujuan dihantar


@pytest.mark.parametrize('width', [981, 1024, 1100, 1120, 1200, 1280])
def test_33_desktop_menu_fits_on_one_line(page, width):
    page.set_viewport_size({'width': width, 'height': 700})
    page.goto('pages/ulasan.html')
    r = page.evaluate("""() => {
      const a = [...document.querySelectorAll('#site-nav ul a')].map(x => x.getBoundingClientRect());
      return {sw: document.documentElement.scrollWidth, tallest: Math.max(...a.map(b => b.height)),
              navR: a[a.length - 1].right, actL: document.querySelector('.header-actions').getBoundingClientRect().left}
    }""")
    assert r['sw'] <= width                      # tiada scroll ke tepi
    assert r['tallest'] < 40                     # label menu tak pecah dua baris
    assert r['navR'] <= r['actL']                # menu tak bertindih dengan butang kanan


def test_33b_english_reviews_address_and_old_link(page):
    # Menu English bawa ke /en/pages/reviews, butang BM/EN pasangkan dengan /pages/ulasan
    page.goto('en/pages/learn.html')
    page.locator('#site-nav').get_by_role('link', name='Reviews', exact=True).click()
    expect(page).to_have_url(re.compile(r'/en/pages/reviews$'))
    assert page.locator('link[rel=canonical]').get_attribute('href') == 'https://belajarqa.my/en/pages/reviews'
    page.locator('.lang-seg a[data-lang-switch="ms"]').click()
    expect(page).to_have_url(re.compile(r'/pages/ulasan$'))
    page.locator('.lang-seg a[data-lang-switch="en"]').click()
    expect(page).to_have_url(re.compile(r'/en/pages/reviews$'))
    # Link lama /en/pages/ulasan masih jalan (redirect, simpan #hash)
    page.goto('en/pages/ulasan#tulis')
    expect(page).to_have_url(re.compile(r'/en/pages/reviews#tulis$'))
    expect(page.locator('h1')).to_be_visible()


@pytest.mark.parametrize('bm,en,link', [('privasi', 'privacy', 'Privacy notice'), ('sokong', 'support', None)])
def test_33c_english_privacy_and_support_addresses(page, bm, en, link):
    # Footer English bawa ke alamat English; butang BM/EN pasangkan kedua-dua arah
    page.goto('en/pages/learn.html')
    foot = page.locator('footer')
    a = foot.get_by_role('link', name=link, exact=True) if link else foot.locator(f'a[href$="pages/{en}"]').first
    a.click()
    expect(page).to_have_url(re.compile(rf'/en/pages/{en}$'))
    assert page.locator('link[rel=canonical]').get_attribute('href') == f'https://belajarqa.my/en/pages/{en}'
    page.locator('.lang-seg a[data-lang-switch="ms"]').click()
    expect(page).to_have_url(re.compile(rf'/pages/{bm}$'))
    page.locator('.lang-seg a[data-lang-switch="en"]').click()
    expect(page).to_have_url(re.compile(rf'/en/pages/{en}$'))
    # Tiada link English yang masih guna alamat lama
    html_ = '\n'.join((SITE / p).read_text(encoding='utf-8') for p in ('en/index.html', 'en/pages/learn.html', 'en/pages/reviews.html'))
    assert not re.search(rf'href="(?:\.\./)?pages/{bm}["#?]', html_)
    sm = (SITE / 'sitemap.xml').read_text(encoding='utf-8')
    assert f'/en/pages/{en}' in sm and f'/en/pages/{bm}<' not in sm
    # Link lama masih jalan (redirect, simpan ?query dan #hash)
    page.goto(f'en/pages/{bm}?terima=1#x')
    expect(page).to_have_url(re.compile(rf'/en/pages/{en}\?terima=1#x$'))


# ---------- 34. lesson_view: bahagian yang betul-betul dibaca ----------
def test_34_lesson_view_needs_time_and_reaching_the_end(page):
    # Laman sebenar tunggu 15 saat; ujian guna 2.5 saat supaya laju
    assert 'READ_MS = window.BQA_LESSON_READ_MS || 15000' in (SITE / 'js/main.js').read_text(encoding='utf-8')
    page.add_init_script("window.BQA_LESSON_READ_MS = 2500;")
    page.goto('pages/fundamentals.html')
    views = lambda lid: page.evaluate("""lid => (window.dataLayer || []).filter(a => a[0] === 'event' && a[1] === 'lesson_view'
                                        && a[2].lesson === lid).map(a => a[2])""", lid)
    lid = 'stlc'                                # bahagian ke-3: belum kelihatan masa load
    assert page.evaluate("document.querySelectorAll('section.lesson')[2].id") == lid
    foot = page.locator(f'#{lid} .lesson-foot')
    foot.scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    assert views(lid) == []                     # baru sampai: belum dikira dibaca
    page.wait_for_function("""() => (window.dataLayer || []).some(a => a[0] === 'event' && a[1] === 'lesson_view'
                              && a[2].lesson === 'stlc')""", timeout=10000)
    assert views(lid) == [{'lesson': lid, 'page': 'fundamentals'}]
    # Keluar dan masuk semula: tetap dikira sekali sahaja
    page.mouse.wheel(0, 6000); page.wait_for_timeout(300)
    foot.scroll_into_view_if_needed(); page.wait_for_timeout(3000)
    assert len(views(lid)) == 1
    assert page.errors == []


def test_34a_lesson_view_when_whole_lesson_fits_on_screen_at_load(page):
    # Bahagian pendek yang muat dalam skrin masa load: mula dan hujung kelihatan serentak, tetap dikira
    page.set_viewport_size({'width': 1280, 'height': 1500})
    page.add_init_script("window.BQA_LESSON_READ_MS = 1500;")
    page.goto('pages/fundamentals.html')
    expect(page.locator('#asas-testing .lesson-foot')).to_be_in_viewport()
    page.wait_for_function("""() => (window.dataLayer || []).some(a => a[0] === 'event' && a[1] === 'lesson_view'
                              && a[2].lesson === 'asas-testing')""", timeout=10000)
    assert page.errors == []


@pytest.mark.parametrize('path,label', [('pages/start-here.html', 'Seterusnya: Asas software testing'),
                                        ('en/pages/start-here.html', 'Next: Software testing basics')])
def test_34b_start_here_leads_to_first_fundamentals_lesson(page, path, label):
    page.goto(path)
    page.locator('.next-lesson').get_by_role('link', name=label).click()
    expect(page).to_have_url(re.compile(r'/pages/fundamentals(\.html)?#asas-testing$'))
    expect(page.locator('#asas-testing .done-btn')).to_be_visible()
    assert page.errors == []
