"""Fixtures for the Belajar QA Playwright suite.

Serves the site from a local HTTP server, launches Chrome (installed Chrome by
default; set BQA_BROWSER=chromium to use Playwright's bundled Chromium) and
blocks Google Tag Manager / Analytics so test runs never send analytics hits.
"""
import functools, http.server, json, os, pathlib, socketserver, threading
import pytest
from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent
PAGES = ['index.html', 'pages/start-here.html', 'pages/learn.html', 'pages/fundamentals.html',
         'pages/manual-testing.html', 'pages/automation.html', 'pages/tools.html', 'pages/practice-lab.html',
         'pages/career.html', 'pages/glossary.html', 'pages/progress.html', 'pages/sokong.html', 'pages/ulasan.html', 'pages/privasi.html', '404.html']
EN_PATH = {'pages/ulasan.html': 'pages/reviews.html', 'pages/privasi.html': 'pages/privacy.html', 'pages/sokong.html': 'pages/support.html'}   # alamat English yang lain dari BM (sama macam _src/build.py)
ANALYTICS = ('googletagmanager.com', 'google-analytics.com', 'analytics.google.com', 'doubleclick.net')


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """Static server that, like GitHub Pages, serves /pages/learn from pages/learn.html."""
    def log_message(self, *a):
        pass

    def translate_path(self, path):
        fs = super().translate_path(path)
        if not os.path.exists(fs) and os.path.exists(fs + '.html'):
            return fs + '.html'
        return fs


@pytest.fixture(scope='session')
def base_url():
    handler = functools.partial(QuietHandler, directory=str(SITE))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
    httpd.daemon_threads = True
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    yield f'http://127.0.0.1:{httpd.server_address[1]}/'
    httpd.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        if os.environ.get('BQA_BROWSER') == 'chromium':
            b = p.chromium.launch()
        else:
            b = p.chromium.launch(channel='chrome', headless=True)
        yield b
        b.close()


def _block_analytics(route):
    # Kaunter pelawat: jangan sentuh kaunter sebenar masa test
    if 'abacus.jasoncameron.dev' in route.request.url:
        return route.fulfill(status=200, body='{"value": 1234}', content_type='application/json',
                             headers={'access-control-allow-origin': '*'})
    if any(h in route.request.url for h in ANALYTICS):
        ctype = 'application/javascript' if route.request.resource_type == 'script' else 'text/plain'
        return route.fulfill(status=204 if ctype == 'text/plain' else 200, body='', content_type=ctype)
    return route.continue_()


def make_context(browser, base_url, **kw):
    kw.setdefault('service_workers', 'block')   # app offline diuji berasingan (test_22)
    ctx = browser.new_context(base_url=base_url, **kw)
    ctx.route('**/*', _block_analytics)
    return ctx


@pytest.fixture()
def context(browser, base_url):
    ctx = make_context(browser, base_url, viewport={'width': 1280, 'height': 900})
    yield ctx
    ctx.close()


@pytest.fixture()
def page(context):
    pg = context.new_page()
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(f'pageerror: {e}'))
    pg.on('console', lambda m: pg.errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    yield pg
    pg.close()


@pytest.fixture(scope='session')
def data():
    d = {}
    for name in ('quiz', 'glossary', 'lessons'):
        d[name] = json.loads((SITE / 'data' / f'{name}.json').read_text(encoding='utf-8'))
    return d
