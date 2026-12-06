#!/usr/bin/env python3
"""Belajar QA 2.0 page builder (authoring helper, not deployed).
Wraps each partial in _src/pages/*.html with the shared <head>, header and footer,
and writes plain static HTML into the repo root. Run from the repo root: python3 _src/build.py
(GitHub Pages/Jekyll does not publish folders starting with "_", so this folder is not served.)
"""
import json, re, pathlib, html

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent
BASE = 'https://belajarqa.github.io/'

CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline' https://*.googletagmanager.com; "
       "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; "
       "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com; "
       "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com; "
       "frame-src https://www.googletagmanager.com; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")

NAV = [
    ('home', 'Home', 'index.html'),
    ('start', 'Start Here', 'pages/start-here.html'),
    ('learn', 'Learn', 'pages/learn.html'),
    ('lab', 'Practice Lab', 'pages/practice-lab.html'),
    ('career', 'QA Career', 'pages/career.html'),
    ('glossary', 'Glossary', 'pages/glossary.html'),
]
COFFEE = 'https://buymeacoffee.com/belajarqa'
TELEGRAM = 'https://t.me/belajarqa'
FEEDBACK = 'https://docs.google.com/forms/d/e/1FAIpQLScKTR1RsyawZIUmAIvJ995n3M2REhDTOSoOBnSYVwjmrskr-w/viewform'

ICON_MOON = '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
ICON_SUN = '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'


import hashlib
_HASH = {}
def asset_hash(rel):
    if rel not in _HASH:
        _HASH[rel] = hashlib.sha1((SITE / rel).read_bytes()).hexdigest()[:8]
    return _HASH[rel]


def head(meta, root):
    title = meta['title']
    desc = meta['description']
    url = BASE + ('' if meta['path'] == 'index.html' else meta['path'].removesuffix('.html'))
    ld = meta.get('jsonld')
    ld_html = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ''
    robots = meta.get('robots', 'index, follow, max-image-preview:large')
    return f'''<!DOCTYPE html>
<html lang="ms" data-root="{root}">
<head>
<meta charset="utf-8">
<!-- Security: hadkan sumber script/style/font yang boleh dimuat. Kalau tambah tool baru dalam GTM (cth. Hotjar), tambah domain dia kat sini. -->
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>(function(){{var d=document.documentElement;d.className+=' js';try{{var t=localStorage.getItem('bqa-theme');if(t)d.setAttribute('data-theme',JSON.parse(t))}}catch(e){{}}}})();</script>
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){{w[l]=w[l]||[];w[l].push({{'gtm.start':
new Date().getTime(),event:'gtm.js'}});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
}})(window,document,'script','dataLayer','GTM-TMH6JF47');</script>
<!-- End Google Tag Manager -->
<script>window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){{dataLayer.push(arguments)}};window.track=function(n,o){{try{{gtag("event",n,o||{{}})}}catch(e){{}}}};</script>
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<meta name="robots" content="{robots}">
<meta name="author" content="Belajar QA">
<meta name="theme-color" content="#7954DB">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="ms-MY" href="{url}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%237954DB'/%3E%3Cpath d='M28 52l15 15 30-34' fill='none' stroke='white' stroke-width='11' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<meta property="og:type" content="website">
<meta property="og:locale" content="ms_MY">
<meta property="og:site_name" content="Belajar QA">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(title)}">
<meta name="twitter:description" content="{html.escape(desc)}">
<meta name="twitter:image" content="{BASE}assets/og-image.png">
{ld_html}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="{root}css/style.css">
<link rel="stylesheet" href="{root}css/components.css">
</head>
'''


def header(meta, root):
    active = meta.get('nav', '')
    items = []
    for key, label, href in NAV:
        cur = ' aria-current="page"' if key == active else ''
        items.append(f'<li><a href="{root}{href}"{cur}>{label}</a></li>')
    pcur = ' aria-current="page"' if active == 'progress' else ''
    return f'''<body data-page="{meta['page']}">
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TMH6JF47"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<a class="skip" href="#kandungan">Langkau ke kandungan</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="{root}index.html" aria-label="Belajar QA, laman utama"><span class="brand-mark" aria-hidden="true">✓</span><span>Belajar <b>QA</b></span></a>
    <nav id="site-nav" class="site-nav" aria-label="Menu utama">
      <ul>{''.join(items)}</ul>
    </nav>
    <div class="header-actions">
      <a class="progress-pill" href="{root}pages/progress.html"{pcur}><span class="pill-ring" aria-hidden="true"></span><span data-progress-pct>0%</span><span class="pill-label">Progress</span></a>
      <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="Tukar tema">{ICON_MOON}{ICON_SUN}</button>
      <button class="icon-btn nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="Buka menu">{ICON_MENU}</button>
    </div>
  </div>
</header>
'''


def footer(meta, root):
    scripts = ''.join(f'\n<script src="{root}js/{s}" defer></script>' for s in meta.get('scripts', []))
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="{root}index.html"><span class="brand-mark" aria-hidden="true">✓</span><span>Belajar <b>QA</b></span></a>
        <p style="margin-top:14px;max-width:340px">Belajar. Praktis. Jadi QA. Platform belajar software testing percuma dalam Bahasa Melayu untuk newbie dan career switcher non-IT.</p>
      </div>
      <div>
        <h2>Belajar</h2>
        <ul>
          <li><a href="{root}pages/start-here.html">Start Here</a></li>
          <li><a href="{root}pages/fundamentals.html">QA Fundamentals</a></li>
          <li><a href="{root}pages/manual-testing.html">Manual Testing</a></li>
          <li><a href="{root}pages/automation.html">Automation Testing</a></li>
          <li><a href="{root}pages/tools.html">QA Tools</a></li>
          <li><a href="{root}pages/glossary.html">Glossary</a></li>
        </ul>
      </div>
      <div>
        <h2>Praktis &amp; kerjaya</h2>
        <ul>
          <li><a href="{root}pages/practice-lab.html">Practice Lab</a></li>
          <li><a href="{root}pages/career.html">QA Career</a></li>
          <li><a href="{root}pages/progress.html">Progress saya</a></li>
          <li><a href="{root}pages/career.html#sumber">Resources luar</a></li>
        </ul>
      </div>
      <div>
        <h2>Tentang &amp; hubungi</h2>
        <ul>
          <li><a href="{root}index.html#about">Tentang Belajar QA</a></li>
          <li><a href="{FEEDBACK}" target="_blank" rel="noopener noreferrer">Bagi feedback</a></li>
          <li><a href="{TELEGRAM}" target="_blank" rel="noopener noreferrer">Channel Telegram</a></li>
          <li><a href="{COFFEE}" target="_blank" rel="noopener noreferrer">Belanja kopi ☕</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-note">
      <span>© <span data-year>2026</span> Belajar QA. Kandungan ni panduan umum je, bukan jaminan dapat kerja.</span>
      <span>Progress disimpan dalam browser korang sahaja.</span>
    </div>
  </div>
</footer>
<script src="{root}js/main.js" defer></script>{scripts}
</body>
</html>
'''


def build():
    out = []
    for src in sorted((HERE / 'pages').glob('*.html')):
        text = src.read_text(encoding='utf-8')
        m = re.match(r'\s*<!--meta\s*(\{.*?\})\s*-->\s*', text, re.S)
        if not m:
            raise SystemExit(f'{src.name}: missing <!--meta {{...}} --> block')
        meta = json.loads(m.group(1))
        body = text[m.end():]
        root = meta.get('root', '../' if meta['path'].startswith('pages/') else '')
        if '{modules}' in body:
            meta_l = json.loads((SITE / 'data' / 'lessons.json').read_text(encoding='utf-8'))
            cards = []
            for m in meta_l['modules']:
                lis = ''.join(f'<li><a href="{root}{m["page"]}#{l["id"]}">{html.escape(l["title"])}</a></li>' for l in m['lessons'])
                cards.append(f'<div class="card mod-card reveal"><div class="icon" aria-hidden="true">{m["icon"]}</div>'
                             f'<h2 style="font-size:1.25rem"><a href="{root}{m["page"]}" style="color:inherit;text-decoration:none">{html.escape(m["title"])}</a></h2>'
                             f'<p>{html.escape(m["desc"])}</p><p class="muted" style="font-size:.86rem;margin:0 0 6px" data-module-progress="{m["id"]}">{len(m["lessons"])} pelajaran</p>'
                             f'<ol style="margin:0 0 14px;padding-left:1.2em;font-size:.95rem">{lis}</ol>'
                             f'<a class="btn small soft" href="{root}{m["page"]}">Buka modul <span class="arr" aria-hidden="true">→</span></a></div>')
            body = body.replace('{modules}', '\n'.join(cards))
        for mid in re.findall(r'\{cert:([a-z]+)\}', body):
            body = body.replace('{cert:' + mid + '}',
                f'<section class="cert-box" id="sijil" data-cert="{mid}" aria-labelledby="sijil-h">'
                f'<h2 id="sijil-h"><span aria-hidden="true">🎓</span> Sijil modul</h2>'
                f'<div data-cert-body><p class="muted">Memuatkan…</p>'
                f'<noscript><div class="box warn">Sijil perlukan JavaScript.</div></noscript></div></section>')
        if '{toc}' in body:
            items = re.findall(r'<section class="lesson[^"]*" id="([^"]+)"[^>]*>\s*<h2>(.*?)</h2>', body, re.S)
            lis = ''.join(f'<li><a href="#{i}">{re.sub("<[^>]+>", "", t)}<span class="tick" aria-hidden="true">✓</span></a></li>' for i, t in items)
            toc = f'<nav class="toc" aria-label="Isi kandungan page"><h2>Dalam page ni</h2><ol>{lis}</ol></nav>'
            body = body.replace('{toc}', toc)
        page = head(meta, root) + header(meta, root) + '<main id="kandungan">\n' + body.replace('{root}', root) + '</main>\n' + footer(meta, root)
        # Link Home ke root folder (bukan index.html) supaya URL bersih: belajarqa.github.io/
        page = page.replace(f'href="{root}index.html', f'href="{root or "./"}')
        # Cache-busting: ?v=<hash isi fail> supaya browser ambil CSS/JS baru lepas setiap update
        page = re.sub(r'((?:href|src)="[^"]*?((?:css|js)/[a-z0-9-]+\.(?:css|js)))"',
                      lambda m: f'{m.group(1)}?v={asset_hash(m.group(2))}"', page)
        # URL bersih tanpa .html: GitHub Pages serve pages/learn.html untuk /pages/learn
        page = re.sub(r'(pages/[a-z0-9-]+)\.html', r'\1', page)
        dest = SITE / meta['path']
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(page, encoding='utf-8')
        out.append(meta['path'])
    # sitemap
    urls = [p for p in out if p != '404.html']
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for p in sorted(urls, key=lambda x: (x != 'index.html', x)):
        loc = BASE + ('' if p == 'index.html' else p.removesuffix('.html'))
        pr = '1.0' if p == 'index.html' else '0.8'
        sm.append(f'  <url><loc>{loc}</loc><changefreq>monthly</changefreq><priority>{pr}</priority></url>')
    sm.append('</urlset>')
    (SITE / 'sitemap.xml').write_text('\n'.join(sm) + '\n', encoding='utf-8')
    print('built:', ', '.join(out))


if __name__ == '__main__':
    build()
