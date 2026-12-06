"""Belajar QA: semakan harian laman LIVE (dijalankan oleh .github/workflows/daily-check.yml).

Semak:
  1. Setiap page dalam sitemap.xml buka dengan 200.
  2. Setiap fail dalam laman yang sama yang dipautkan dari page tu (CSS, JS, gambar, PDF ebook, page lain).
  3. Pautan luar penting: bil toyyibPay (dari config Ayam Gepuk), Buy Me a Coffee, kaunter pelawat (Abacus).

Hanya guna Python standard library. Exit 1 kalau ada yang gagal.
Jalan sendiri:  python3 tests/live_check.py [https://belajarqa.github.io]
"""
import concurrent.futures as cf
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'https://belajarqa.github.io').rstrip('/') + '/'
HOST = urllib.parse.urlparse(BASE).netloc
UA = 'Mozilla/5.0 (compatible; belajarqa-daily-check; +https://github.com/belajarqa/belajarqa.github.io)'
EXTERNAL = {
    'Buy Me a Coffee': 'https://buymeacoffee.com/belajarqa',   # Cloudflare kadang balas 403 pada skrip
    'Kaunter pelawat (Abacus)': 'https://abacus.jasoncameron.dev/get/belajarqa/visitors',
}
ATTR = re.compile(r'''(?<![\w-])(?:href|src)\s*=\s*["']([^"'#][^"']*)["']''', re.I)


def fetch(url, tries=3, read_all=True):
    """GET url, cuba semula kalau gagal. Pulangkan (status, body|None, error|None)."""
    err = None
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=25) as r:
                body = r.read() if read_all else r.read(1024)
                return r.status, body, None
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                return e.code, None, f'HTTP {e.code}'
            err = f'HTTP {e.code}'
        except Exception as e:  # rangkaian, timeout, SSL
            err = f'{type(e).__name__}: {e}'
        time.sleep(2 * (n + 1))
    return None, None, err


def local_refs(page_url, text):
    out = set()
    for raw in ATTR.findall(text):
        raw = html.unescape(raw.strip())
        if raw.startswith(('mailto:', 'tel:', 'javascript:', 'data:', '{')):
            continue
        u = urllib.parse.urljoin(page_url, raw).split('#')[0]
        p = urllib.parse.urlparse(u)
        if p.scheme in ('http', 'https') and p.netloc == HOST:
            out.add(u)
    return out


def main():
    failures, notes, checked = [], [], 0

    status, body, err = fetch(BASE + 'sitemap.xml')
    if status != 200:
        print(f'FAIL sitemap.xml: {err or status}')
        return 1
    pages = re.findall(r'<loc>([^<]+)</loc>', body.decode('utf-8'))
    print(f'Sitemap: {len(pages)} page')

    refs, external = {}, dict(EXTERNAL)
    with cf.ThreadPoolExecutor(8) as ex:
        for url, (st, b, e) in zip(pages, ex.map(fetch, pages)):
            checked += 1
            if st != 200:
                failures.append((url, e or st, 'sitemap'))
                continue
            text = b.decode('utf-8', 'replace')
            if '</html>' not in text.lower():
                failures.append((url, 'HTML tak lengkap', 'sitemap'))
            for r in local_refs(url, text):
                refs.setdefault(r, url)
            m = re.search(r'data-ayam="([^"]+)"', text)
            if m:
                for k, link in json.loads(html.unescape(m.group(1))).get('links', {}).items():
                    if link:
                        external[f'toyyibPay ({k})'] = link

        todo = [u for u in refs if u not in pages]
        for u, (st, _, e) in zip(todo, ex.map(lambda u: fetch(u, read_all=False), todo)):
            checked += 1
            if st != 200:
                failures.append((u, e or st, f'dipaut dari {refs[u]}'))

        names = list(external)
        for name, (st, _, e) in zip(names, ex.map(lambda n: fetch(external[n], read_all=False), names)):
            checked += 1
            if st == 200:
                continue
            if st in (401, 403):   # servis hidup tapi sekat bot: bukan pautan rosak
                notes.append(f'- {name}: HTTP {st} (servis hidup, sekat bot)')
                continue
            failures.append((external[name], e or st, name))

    lines = [f'Disemak: {checked} URL ({len(pages)} page, {len(todo)} fail/pautan dalaman, {len(names)} pautan luar)']
    if failures:
        lines.append(f'GAGAL: {len(failures)}')
        lines += [f'- {u} -> {why} ({ctx})' for u, why, ctx in failures]
    else:
        lines.append('Semua OK')
    if notes:
        lines += ['Nota:'] + notes
    print('\n'.join(lines))
    summary = os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary, 'a', encoding='utf-8') as f:
            f.write('## Semakan laman live\n\n' + '\n'.join(lines) + '\n')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
