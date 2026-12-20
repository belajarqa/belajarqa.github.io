#!/usr/bin/env python3
"""Belajar QA 2.0 page builder (authoring helper, not deployed).
Wraps each partial in _src/pages/*.html with the shared <head>, header and footer,
and writes plain static HTML into the repo root. Run from the repo root: python3 _src/build.py
(GitHub Pages/Jekyll does not publish folders starting with "_", so this folder is not served.)
"""
import json, re, pathlib, html, urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent
BASE = 'https://belajarqa.my/'

# Akaun (log masuk Google + segerak progress) melalui Supabase. Kosong = tak aktif (progress dalam browser je).
# Isi dari Supabase: Project Settings > API: 'url' = Project URL, 'key' = publishable/anon key (memang awam, selamat di sini).
# JANGAN letak service_role / secret key. Cara setup penuh: _src/supabase/README.md
AUTH = {'url': 'https://roqtpudaqdxznthvrmoi.supabase.co', 'key': 'sb_publishable_uskLRqwl-lDsy29_k_T9vw_CeOzNNAJ',
        'google': '552335785023-3qih5t1691egf9ag6vlgl5el4uci9atb.apps.googleusercontent.com'}
AUTH_ON = bool(AUTH['url'] and AUTH['key'])
# Emel untuk permintaan privasi (PDPA: akses, betulkan, padam, aduan). Guna emel awam khas, bukan emel kerja peribadi.
# Kosong = notis privasi arahkan ke borang feedback.
PRIVACY_EMAIL = 'privacy@belajarqa.my'

CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline' https://*.googletagmanager.com; "
       "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; "
       "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com; "
       "connect-src 'self' https://abacus.jasoncameron.dev" + (f" {AUTH['url'].rstrip('/')}" if AUTH_ON else '') + " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com; "
       "frame-src https://www.googletagmanager.com; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")

NAV = [
    ('home', 'Home', 'index.html'),
    ('start', 'Start Here', 'pages/start-here.html'),
    ('learn', 'Learn', 'pages/learn.html'),
    ('lab', 'Practice Lab', 'pages/practice-lab.html'),
    ('career', 'QA Career', 'pages/career.html'),
    ('glossary', 'Glossary', 'pages/glossary.html'),
    ('reviews', 'Reviews', 'pages/ulasan.html'),
]
COFFEE = 'https://buymeacoffee.com/belajarqa'
# Belanja Ayam Gepuk (pages/sokong). Tampal pautan bayaran dari toyyibPay di 'links':
#   '1', '2', '5' = pautan jumlah tetap (1, 2, 5 set); 'custom' = pautan jumlah terbuka.
# Selagi semua kosong, butang guna Buy Me a Coffee (COFFEE).
AYAM = {'price': 10, 'links': {'1': 'https://toyyibpay.com/belajarqa-1set', '2': 'https://toyyibpay.com/belajarqa-2set', '5': 'https://toyyibpay.com/belajarqa-5set', 'custom': 'https://toyyibpay.com/belajarqa-ayamgepuk'}}
TELEGRAM = 'https://t.me/belajarqa'
# Page ulasan (pages/ulasan): borang di page hantar terus ke Google Form feedback yang sama.
# 'name', 'review', 'consent' = entry ID soalan baru (nama paparan, ulasan awam, setuju dipapar).
# Kosong = soalan belum ditambah dalam Google Form, jadi page kekal DRAF (noindex, tiada link dalam menu).
REVIEWS = {
    'action': 'https://docs.google.com/forms/d/e/1FAIpQLScKTR1RsyawZIUmAIvJ995n3M2REhDTOSoOBnSYVwjmrskr-w/formResponse',
    'rating': 'entry.757660775', 'helped': 'entry.527291905', 'improve': 'entry.1166746553',
    'lang': 'entry.1417717553', 'email': 'entry.28459034',
    'name': 'entry.47003347', 'review': 'entry.483267535', 'consent': 'entry.1400825463',
    'consent_yes': 'Ya, boleh papar / Yes, you may show it',
    'lang_values': {'ms': 'Bahasa Melayu', 'en': 'English'},
    'helped_options': ['Asas (SDLC, jenis testing) / QA Fundamentals', 'Tulis test case / Writing test cases', 'Report bug / Bug reports',
                       'Tools asas / QA Tools', 'Automation dan AI / Automation & AI', 'Roadmap 6 bulan / 6-month roadmap',
                       'Switch dari bidang non-IT / Switching from a non-IT career', 'Kuiz / Quiz', 'Glosari / Glossary', 'Practice Lab',
                       'Sijil modul / Module certificates', 'Ebook percuma / Free ebook', 'App (install, offline)',
                       'Simpan progress dalam akaun / Account & progress sync', 'Versi English / English version'],
}
REVIEWS_READY = all(REVIEWS[k] for k in ('name', 'review', 'consent'))
FEEDBACK = 'https://docs.google.com/forms/d/e/1FAIpQLScKTR1RsyawZIUmAIvJ995n3M2REhDTOSoOBnSYVwjmrskr-w/viewform'

ICON_MOON = '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
ICON_HEART = '<svg class="i-heart" viewBox="0 0 9 8" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M1 0h2v1H1zM6 0h2v1H6zM0 1h4v1H0zM5 1h4v1H5zM0 2h3v1H0zM4 2h5v1H4zM0 3h4v1H0zM5 3h4v1H5zM1 4h2v1H1zM4 4h4v1H4zM2 5h2v1H2zM5 5h2v1H5zM3 6h1v1H3zM5 6h1v1H5zM4 7h1v1H4z"/></svg>'
ICON_SHARE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>'
ICON_SUN = '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
# Teks layout ikut bahasa. Page English dibina dari _src/pages/en/*.html ke folder en/.
STR = {
    'ms': dict(html='ms', og='ms_MY', skip='Langkau ke kandungan', home_label='Belajar QA, laman utama', menu='Menu utama',
               theme='Pilih tema', t_light='Cerah', t_dark='Gelap', t_parade='Parade Hitam', t_parade_d='Pancaragam hitam &amp; perak', open_menu='Buka menu', switch='EN', switch_lang='en', switch_label='Read this page in English',
               tagline='Belajar. Praktis. Jadi QA. Platform belajar software testing percuma dalam Bahasa Melayu untuk newbie dan career switcher non-IT.',
               f_learn='Belajar', f_practice='Praktis &amp; kerjaya', f_about='Tentang &amp; hubungi', my_progress='Progress saya',
               resources='Resources luar', about='Tentang Belajar QA', feedback='Bagi feedback', reviews='Ulasan pengguna', telegram='Channel Telegram', coffee='Belanja Ayam Gepuk 🍗',
               note1='Kandungan ni panduan umum je, bukan jaminan dapat kerja. Sesetengah link ialah link affiliate.', note2='Progress disimpan dalam browser korang sahaja.',
               privacy='<b>Privasi:</b> Website ni guna Google Analytics (termasuk Google signals) untuk tahu berapa ramai pelawat, dari mana mereka datang dan anggaran umur, jantina dan minat secara kasar. Kaunter pelawat di homepage guna Abacus (abacus.jasoncameron.dev), yang kira sekali bagi setiap browser. Kami tak kumpul nama, email atau maklumat peribadi korang. <a href="https://policies.google.com/technologies/partner-sites?hl=ms" target="_blank" rel="noopener noreferrer">Cara Google guna data</a> · <a href="https://tools.google.com/dlpage/gaoptout?hl=ms" target="_blank" rel="noopener noreferrer">Tak nak dijejak</a>',
               privacy_link='Notis privasi', privacy_full='Notis privasi penuh',
               lessons='pelajaran', open_module='Buka modul', cert_h='Sijil modul', loading='Memuatkan…', cert_js='Sijil perlukan JavaScript.',
               toc_label='Isi kandungan page', toc_h='Dalam page ni', install='Dapatkan app', ebook='Ebook percuma 📘'),
    'en': dict(html='en', og='en_US', skip='Skip to content', home_label='Belajar QA, home page', menu='Main menu',
               theme='Choose theme', t_light='Light', t_dark='Dark', t_parade='Midnight Parade', t_parade_d='Black &amp; silver marching band', open_menu='Open menu', switch='BM', switch_lang='ms', switch_label='Baca page ni dalam Bahasa Melayu',
               tagline='Learn. Practise. Become a QA. A free software testing learning platform for beginners and non-IT career switchers.',
               f_learn='Learn', f_practice='Practice &amp; career', f_about='About &amp; contact', my_progress='My progress',
               resources='External resources', about='About Belajar QA', feedback='Give feedback', reviews='Reviews', telegram='Telegram channel', coffee='Treat us to Ayam Gepuk 🍗',
               note1='This content is general guidance only, not a job guarantee. Some links are affiliate links.', note2='Your progress is saved in your browser only.',
               privacy='<b>Privacy:</b> This site uses Google Analytics (including Google signals) to see how many people visit, where they come from, and rough age, gender and interest groups. The visitor counter on the home page uses Abacus (abacus.jasoncameron.dev) and counts each browser once. We do not collect your name, email or other personal details. <a href="https://policies.google.com/technologies/partner-sites?hl=en" target="_blank" rel="noopener noreferrer">How Google uses data</a> · <a href="https://tools.google.com/dlpage/gaoptout?hl=en" target="_blank" rel="noopener noreferrer">Opt out</a>',
               privacy_link='Privacy notice', privacy_full='Full privacy notice',
               lessons='lessons', open_module='Open module', cert_h='Module certificate', loading='Loading…', cert_js='Certificates need JavaScript.',
               toc_label='Page contents', toc_h='On this page', install='Install app', ebook='Free ebook 📘'),
}


# Teks bila akaun (AUTH) aktif
STR['ms'].update(
    note2_sync='Progress disimpan dalam browser korang, dan dalam akaun kalau korang log masuk.',
    privacy_sync=STR['ms']['privacy'].replace(
        'Kami tak kumpul nama, email atau maklumat peribadi korang.',
        'Kalau korang log masuk (pilihan), kami simpan nama dan emel akaun Google korang serta progress belajar dalam Supabase, '
        'hanya untuk segerak progress antara device. Kami tak kongsi atau jual data ni, dan korang boleh padam akaun bila-bila masa di page Progress saya. '
        'Tanpa log masuk, kami tak kumpul nama, emel atau maklumat peribadi korang.'),
    store_note='<b>Di mana progress disimpan?</b> Dalam <b>localStorage browser ni</b> sahaja. Ia tak dihantar ke server dan <b>tak diselaraskan antara device atau browser</b>. Kalau korang guna mod incognito, kosongkan data browser, atau tukar telefon, progress akan bermula semula.',
    store_note_sync='<b>Di mana progress disimpan?</b> Sentiasa dalam <b>browser ni</b> dulu, jadi ia jalan walaupun offline. Kalau korang log masuk, ia juga disimpan dalam akaun dan diselaraskan dengan device lain. Tanpa log masuk, progress hilang kalau korang guna mod incognito, kosongkan data browser atau tukar telefon.')
STR['en'].update(
    note2_sync='Your progress is saved in your browser, and in your account if you sign in.',
    privacy_sync=STR['en']['privacy'].replace(
        'We do not collect your name, email or other personal details.',
        'If you sign in (optional), we store your Google account name and email and your learning progress in Supabase, '
        'only to sync your progress between devices. We never share or sell this data, and you can delete your account at any time on the My progress page. '
        'Without signing in, we do not collect your name, email or other personal details.'),
    store_note='<b>Where is your progress saved?</b> Only in <b>this browser\'s localStorage</b>. It is not sent to a server and <b>is not synced between devices or browsers</b>. If you use incognito mode, clear your browser data, or change phones, your progress will start over.',
    store_note_sync='<b>Where is your progress saved?</b> Always in <b>this browser</b> first, so it works offline. If you sign in, it is also saved to your account and synced with your other devices. Without signing in, progress is lost if you use incognito mode, clear your browser data or change phones.')
assert STR['ms']['privacy_sync'] != STR['ms']['privacy'] and STR['en']['privacy_sync'] != STR['en']['privacy']


# Butang kongsi di bawah setiap page kandungan (link biasa, tiada script pihak ketiga)
SHARE_SKIP = {'404', 'privasi', 'progress'}
SHARE_STR = {
    'ms': dict(p='Kenal sesiapa yang nak belajar QA?', btn='Kongsi page ni', copy='Salin link', label='Kongsi ke'),
    'en': dict(p='Know someone who wants to learn QA?', btn='Share this page', copy='Copy link', label='Share to'),
}


def share_block(meta, lang):
    if meta['page'] in SHARE_SKIP or 'noindex' in meta.get('robots', ''):
        return ''
    S = SHARE_STR[lang]
    url, title = page_url(meta['path'], lang), meta['title']
    first = title.split(' | ')[0]
    if 'Belajar QA' in first:   # homepage: tajuk penuh terlalu panjang untuk mesej
        title = first
    q = lambda v: urllib.parse.quote(v, safe='')
    nets = [
        ('whatsapp', 'WhatsApp', f'https://wa.me/?text={q(title + " " + url)}'),
        ('telegram', 'Telegram', f'https://t.me/share/url?url={q(url)}&text={q(title)}'),
        ('facebook', 'Facebook', f'https://www.facebook.com/sharer/sharer.php?u={q(url)}'),
        ('x', 'X', f'https://x.com/intent/tweet?text={q(title)}&url={q(url)}'),
        ('threads', 'Threads', f'https://www.threads.com/intent/post?text={q(title + " " + url)}'),
        ('linkedin', 'LinkedIn', f'https://www.linkedin.com/sharing/share-offsite/?url={q(url)}'),
    ]
    links = ''.join(f'<a data-share-to="{k}" href="{html.escape(h)}" target="_blank" rel="noopener noreferrer" aria-label="{S["label"]} {n}">{n}</a>'
                    for k, n, h in nets)
    return (f'<div class="share-bar wrap" data-share data-url="{html.escape(url)}" data-title="{html.escape(title, quote=True)}">'
            f'<span class="muted">{S["p"]}</span>'
            f'<details class="share-menu"><summary class="share-btn">{ICON_SHARE} {S["btn"]}</summary>'
            f'<div class="share-list">{links}<button type="button" data-share-copy aria-label="{S["copy"]}">{S["copy"]}</button></div></details></div>\n')


# Alamat English yang berbeza dari BM (sumber kekal _src/pages/en/<nama BM>.html).
# Alamat lama /en/<path BM> dapat page redirect supaya link lama tak rosak.
EN_PATH = {'pages/ulasan.html': 'pages/reviews.html', 'pages/privasi.html': 'pages/privacy.html', 'pages/sokong.html': 'pages/support.html'}
EN_PATH_BM = {v: k for k, v in EN_PATH.items()}


def page_url(path, lang):
    if lang == 'en':
        path = EN_PATH.get(path, path)
    else:
        path = EN_PATH_BM.get(path, path)
    p = '' if path == 'index.html' else path.removesuffix('.html')
    return BASE + ('en/' if lang == 'en' else '') + p


ICON_GLOBE = '<svg class="i-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'


import hashlib
_HASH = {}
def asset_hash(rel):
    if rel not in _HASH:
        _HASH[rel] = hashlib.sha1((SITE / rel).read_bytes()).hexdigest()[:8]
    return _HASH[rel]


def head(meta, root, lang='ms', home='', alt=None):
    L = STR[lang]
    title = meta['title']
    desc = meta['description']
    url = page_url(meta['path'], lang)
    ld = meta.get('jsonld')
    ld_html = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n' if ld else ''
    robots = meta.get('robots', 'index, follow, max-image-preview:large')
    auth_attr = f' data-auth="{html.escape(json.dumps(AUTH), quote=True)}"' if AUTH_ON else ''
    if alt:
        ms_url, en_url = page_url(meta['path'], 'ms'), page_url(meta['path'], 'en')
        alternates = (f'<link rel="alternate" hreflang="ms-MY" href="{ms_url}">\n<link rel="alternate" hreflang="en" href="{en_url}">\n'
                      f'<link rel="alternate" hreflang="x-default" href="{ms_url}">')
    else:
        alternates = f'<link rel="alternate" hreflang="ms-MY" href="{url}">'
    return f'''<!DOCTYPE html>
<html lang="{L['html']}" data-root="{root}" data-home="{home}"{f' data-alt="{alt}"' if alt else ''}{auth_attr}>
<head>
<meta charset="utf-8">
<!-- Security: hadkan sumber script/style/font yang boleh dimuat. Kalau tambah tool baru dalam GTM (cth. Hotjar), tambah domain dia kat sini. -->
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>(function(){{var d=document.documentElement;d.className+=' js';try{{var t=JSON.parse(localStorage.getItem('bqa-theme')||'null');if(t==='parade'){{d.setAttribute('data-theme','light');d.setAttribute('data-skin','parade');var f=document.createElement('link');f.rel='stylesheet';f.id='parade-font';f.href='https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&display=swap';document.head.appendChild(f)}}else if(t)d.setAttribute('data-theme',t)}}catch(e){{}}
/* Bahasa: kalau pengguna pernah pilih bahasa lain, bawa ke page yang sama dalam bahasa tu */
/* Balik dari log masuk Google: pindah ?code= ke sessionStorage & buang dari URL sebelum Analytics dimuat (js/sync.js sambung) */
try{{if(/[#&](id_token|error)=/.test(location.hash)&&localStorage.getItem('bqa-oidc')){{var h=new URLSearchParams(location.hash.slice(1));sessionStorage.setItem('bqa-auth-ret',JSON.stringify({{id_token:h.get('id_token'),state:h.get('state'),error:h.get('error')||(h.get('id_token')?null:'no_token')}}));history.replaceState(null,'',location.pathname+location.search)}}}}catch(e){{}}
try{{if(/[?&](code|error)=/.test(location.search)&&localStorage.getItem('bqa-pkce')){{var u=new URLSearchParams(location.search);sessionStorage.setItem('bqa-auth-ret',JSON.stringify({{code:u.get('code'),error:u.get('error_description')||u.get('error')}}));['code','error','error_code','error_description','state'].forEach(function(k){{u.delete(k)}});var q=u.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash)}}}}catch(e){{}}
try{{var l=JSON.parse(localStorage.getItem('bqa-lang')||'null'),a=d.getAttribute('data-alt');if(l&&a&&l!==d.lang&&!/[?&]lang=/.test(location.search))location.replace(a+location.search+location.hash)}}catch(e){{}}}})();</script>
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
{alternates}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%237954DB'/%3E%3Cpath d='M28 52l15 15 30-34' fill='none' stroke='white' stroke-width='11' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<meta property="og:type" content="website">
<meta property="og:locale" content="{L['og']}">
<meta property="og:site_name" content="Belajar QA">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{html.escape(title)}">
<meta name="twitter:description" content="{html.escape(desc)}">
<meta name="twitter:image" content="{BASE}assets/og-image.png">
<link rel="manifest" href="{root}manifest.webmanifest">
<link rel="apple-touch-icon" href="{root}assets/icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Belajar QA">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
{ld_html}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">
<link rel="stylesheet" href="{root}css/style.css">
<link rel="stylesheet" href="{root}css/components.css">
</head>
'''


def header(meta, root, lang='ms', home='', alt=None):
    L = STR[lang]
    active = meta.get('nav', '')
    items = []
    for key, label, href in NAV:
        cur = ' aria-current="page"' if key == active else ''
        items.append(f'<li><a href="{home}{href}"{cur}>{label}</a></li>')
    pcur = ' aria-current="page"' if active == 'progress' else ''
    switch = nav_lang = ''
    if alt:
        # Pilihan bahasa: BM dulu, kemudian EN. Yang aktif ditanda; yang lain ialah link ke page sama.
        opts = [('ms', 'BM', 'Bahasa Melayu'), ('en', 'EN', 'English')]
        seg, row = [], []
        for code, short, full in opts:
            if code == lang:
                seg.append(f'<span class="lang-opt is-cur" aria-current="true" lang="{code}" title="{full}"><span class="sr-only">{full}, </span>{short}</span>')
                row.append(f'<span class="lang-opt is-cur" aria-current="true" lang="{code}">{full}</span>')
            else:
                seg.append(f'<a class="lang-opt" href="{alt}" hreflang="{code}" lang="{code}" data-lang-switch="{code}" title="{full}" aria-label="{full}">{short}</a>')
                row.append(f'<a class="lang-opt" href="{alt}" hreflang="{code}" lang="{code}" data-lang-switch="{code}">{full}</a>')
        switch = f'<div class="lang-seg" role="group" aria-label="Bahasa / Language">{ICON_GLOBE}{"".join(seg)}</div>'
        nav_lang = (f'<div class="nav-lang" role="group" aria-label="Bahasa / Language"><span class="nav-lang-h">{ICON_GLOBE}Bahasa / Language</span>'
                    f'<div class="nav-lang-opts">{"".join(row)}</div></div>')
    return f'''<body data-page="{meta['page']}">
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TMH6JF47"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<a class="skip" href="#kandungan">{L['skip']}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="{home}index.html" aria-label="{L['home_label']}"><span class="brand-mark" aria-hidden="true">✓</span><span>Belajar <b>QA</b></span></a>
    <nav id="site-nav" class="site-nav" aria-label="{L['menu']}">
      <ul>{''.join(items)}</ul>{nav_lang}<button type="button" class="nav-install" data-install hidden><span aria-hidden="true">📲</span> {L['install']}</button>
    </nav>
    <div class="header-actions">
      <a class="progress-pill" href="{home}pages/progress.html"{pcur}><span class="pill-ring" aria-hidden="true"></span><span data-progress-pct>0%</span><span class="pill-label">Progress</span></a>
      {switch}<div class="theme-wrap"><button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="{L['theme']}" aria-haspopup="true" aria-expanded="false" aria-controls="theme-menu">{ICON_MOON}{ICON_SUN}{ICON_HEART}</button>
        <div class="theme-menu" id="theme-menu" role="menu" aria-label="{L['theme']}" hidden>
          <button type="button" role="menuitemradio" aria-checked="false" data-theme-pick="light"><span class="sw sw-light" aria-hidden="true"></span>{L['t_light']}</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-theme-pick="dark"><span class="sw sw-dark" aria-hidden="true"></span>{L['t_dark']}</button>
          <button type="button" role="menuitemradio" aria-checked="false" data-theme-pick="parade"><span class="sw sw-parade" aria-hidden="true"></span><span>{L['t_parade']}<small>{L['t_parade_d']}</small></span></button>
        </div></div>
      <button class="icon-btn nav-toggle" type="button" aria-controls="site-nav" aria-expanded="false" aria-label="{L['open_menu']}">{ICON_MENU}</button>
    </div>
  </div>
</header>
'''


def footer(meta, root, lang='ms', home=''):
    L = STR[lang]
    scripts = ''.join(f'\n<script src="{root}js/{s}" defer></script>' for s in meta.get('scripts', []))
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="{home}index.html"><span class="brand-mark" aria-hidden="true">✓</span><span>Belajar <b>QA</b></span></a>
        <p style="margin-top:14px;max-width:340px">{L['tagline']}</p>
      </div>
      <div>
        <h2>{L['f_learn']}</h2>
        <ul>
          <li><a href="{home}pages/start-here.html">Start Here</a></li>
          <li><a href="{home}pages/fundamentals.html">QA Fundamentals</a></li>
          <li><a href="{home}pages/manual-testing.html">Manual Testing</a></li>
          <li><a href="{home}pages/automation.html">Automation Testing</a></li>
          <li><a href="{home}pages/tools.html">QA Tools</a></li>
          <li><a href="{home}pages/glossary.html">Glossary</a></li>
        </ul>
      </div>
      <div>
        <h2>{L['f_practice']}</h2>
        <ul>
          <li><a href="{home}pages/practice-lab.html">Practice Lab</a></li>
          <li><a href="{home}pages/career.html">QA Career</a></li>
          <li><a href="{home}pages/progress.html">{L['my_progress']}</a></li>
          <li><a href="{home}pages/career.html#sumber">{L['resources']}</a></li>
        </ul>
      </div>
      <div>
        <h2>{L['f_about']}</h2>
        <ul>
          <li><a href="{home}index.html#about">{L['about']}</a></li>
          <li><a href="{home}index.html#ebook">{L['ebook']}</a></li>
          <li><a href="{home}pages/ulasan.html">{L['reviews']}</a></li>
          <li><a href="{FEEDBACK}" target="_blank" rel="noopener noreferrer">{L['feedback']}</a></li>
          <li><a href="{TELEGRAM}" target="_blank" rel="noopener noreferrer">{L['telegram']}</a></li>
          <li><a href="{home}pages/sokong.html">{L['coffee']}</a></li>
          <li><a href="{home}pages/privasi.html">{L['privacy_link']}</a></li>
          <li><button type="button" class="linklike" data-install hidden><span aria-hidden="true">📲</span> {L['install']}</button></li>
        </ul>
      </div>
    </div>
    <div class="footer-note">
      <div class="footer-legal">
        <span>© <span data-year>2026</span> Belajar QA. {L['note1']}</span>
        <p class="footer-privacy" id="privasi">{L['privacy_sync'] if AUTH_ON else L['privacy']} · <a href="{home}pages/privasi.html">{L['privacy_full']}</a></p>
      </div>
      <span class="footer-store">{L['note2_sync'] if AUTH_ON else L['note2']}</span>
    </div>
  </div>
</footer>
<script src="{root}js/main.js" defer></script>
<script src="{root}js/sync.js" defer></script>
<script src="{root}js/parade.js" defer></script>{scripts}
</body>
</html>
'''


NOINDEX = set()   # page noindex: tak masuk sitemap


def page_jsonld(meta, body, lang):
    """Data berstruktur untuk page dalam: WebPage + BreadcrumbList (ikut crumbs yang nampak di page)."""
    url = page_url(meta['path'], lang)
    graph = [{'@type': 'WebPage', '@id': url, 'url': url, 'name': meta['title'].split(' | ')[0],
              'description': meta['description'], 'inLanguage': 'en' if lang == 'en' else 'ms-MY',
              'isPartOf': {'@type': 'WebSite', 'name': 'Belajar QA', 'url': page_url('index.html', lang)}}]
    m = re.search(r'<p class="crumbs">(.*?)</p>', body, re.S)
    if m:
        items = []
        for part in m.group(1).split(' / '):
            a = re.match(r'\s*<a href="\{root\}([^"]+)">(.*?)</a>', part)
            name = html.unescape(re.sub('<[^>]+>', '', a.group(2) if a else part)).strip()
            items.append({'@type': 'ListItem', 'position': len(items) + 1, 'name': name,
                          'item': page_url(a.group(1), lang) if a else url})
        graph.append({'@type': 'BreadcrumbList', 'itemListElement': items})
    return {'@context': 'https://schema.org', '@graph': graph}


def build_page(src, lang):
    L = STR[lang]
    text = src.read_text(encoding='utf-8')
    m = re.match(r'\s*<!--meta\s*(\{.*?\})\s*-->\s*', text, re.S)
    if not m:
        raise SystemExit(f'{src}: missing <!--meta {{...}} --> block')
    meta = json.loads(m.group(1))
    body = text[m.end():]
    if '{reviews}' in body and not REVIEWS_READY:
        meta['robots'] = 'noindex, nofollow'   # draf: jangan index sampai soalan baru ada dalam Google Form
    deep = meta['path'].startswith('pages/')
    # root = akar aset (css/js/data, sentiasa di akar repo); home = akar link page ikut bahasa
    if lang == 'en':
        root, home = ('../../' if deep else '../'), ('../' if deep else '')
        has_pair = (HERE / 'pages' / src.name).exists()
        alt = ('../../' + meta['path'] if deep else '../') if has_pair else None
    else:
        root = home = meta.get('root', '../' if deep else '')
        has_pair = (HERE / 'pages' / 'en' / src.name).exists()
        alt = ((('../en/' if deep else 'en/') + (EN_PATH.get(meta['path'], meta['path']) if deep else '')) if has_pair else None)
    if 'noindex' in meta.get('robots', ''):
        NOINDEX.add(('en/' + EN_PATH.get(meta['path'], meta['path'])) if lang == 'en' else meta['path'])
    elif not meta.get('jsonld'):
        meta['jsonld'] = page_jsonld(meta, body, lang)
    if '{modules}' in body:
        meta_l = json.loads((SITE / 'data' / ('en/' if lang == 'en' else '') / 'lessons.json').read_text(encoding='utf-8'))
        cards = []
        for m in meta_l['modules']:
            lis = ''.join(f'<li><a href="{home}{m["page"]}#{l["id"]}">{html.escape(l["title"])}</a></li>' for l in m['lessons'])
            cards.append(f'<div class="card mod-card reveal"><div class="icon" aria-hidden="true">{m["icon"]}</div>'
                         f'<h2 style="font-size:1.25rem"><a href="{home}{m["page"]}" style="color:inherit;text-decoration:none">{html.escape(m["title"])}</a></h2>'
                         f'<p>{html.escape(m["desc"])}</p><p class="muted" style="font-size:.86rem;margin:0 0 6px" data-module-progress="{m["id"]}">{len(m["lessons"])} {L["lessons"]}</p>'
                         f'<ol style="margin:0 0 14px;padding-left:1.2em;font-size:.95rem">{lis}</ol>'
                         f'<a class="btn small soft" href="{home}{m["page"]}">{L["open_module"]} <span class="arr" aria-hidden="true">→</span></a></div>')
        body = body.replace('{modules}', '\n'.join(cards))
    for mid in re.findall(r'\{cert:([a-z]+)\}', body):
        body = body.replace('{cert:' + mid + '}',
            f'<section class="cert-box" id="sijil" data-cert="{mid}" aria-labelledby="sijil-h">'
            f'<h2 id="sijil-h"><span aria-hidden="true">🎓</span> {L["cert_h"]}</h2>'
            f'<div data-cert-body><p class="muted">{L["loading"]}</p>'
            f'<noscript><div class="box warn">{L["cert_js"]}</div></noscript></div></section>')
    if '{toc}' in body:
        items = re.findall(r'<section class="lesson[^"]*" id="([^"]+)"[^>]*>\s*<h2>(.*?)</h2>', body, re.S)
        lis = ''.join(f'<li><a href="#{i}">{re.sub("<[^>]+>", "", t)}<span class="tick" aria-hidden="true">✓</span></a></li>' for i, t in items)
        toc = f'<nav class="toc" aria-label="{L["toc_label"]}"><h2>{L["toc_h"]}</h2><ol>{lis}</ol></nav>'
        body = body.replace('{toc}', toc)
    if '{account}' in body:
        # Kad akaun (diisi oleh js/sync.js) + nota simpanan
        body = body.replace('{account}', '<section class="card acct-card" data-account hidden aria-live="polite"></section>\n'
                            f'    <div class="box note" style="margin-top:32px">{L["store_note_sync" if AUTH_ON else "store_note"]}</div>')
    # Notis privasi: bahagian akaun hanya bila AUTH aktif; cara hubungi ikut PRIVACY_EMAIL
    body = re.sub(r'\{auth:on\}(.*?)\{/auth\}', lambda m: m.group(1) if AUTH_ON else '', body, flags=re.S)
    body = re.sub(r'\{auth:off\}(.*?)\{/auth\}', lambda m: '' if AUTH_ON else m.group(1), body, flags=re.S)
    if '{contact}' in body:
        if PRIVACY_EMAIL:
            c = f'<a href="mailto:{html.escape(PRIVACY_EMAIL)}">{html.escape(PRIVACY_EMAIL)}</a>'
        else:
            c = f'<a href="{FEEDBACK}" target="_blank" rel="noopener noreferrer">{"the feedback form" if lang == "en" else "borang feedback"}</a>'
        body = body.replace('{contact}', c)
    if '{reviews}' in body:
        idx = 1 if lang == 'en' else 0
        chips = ''.join(f'<label class="chip-check"><input type="checkbox" name="helped" value="{html.escape(o, quote=True)}"><span>{html.escape(o.split(" / ")[idx] if " / " in o else o)}</span></label>'
                        for o in REVIEWS['helped_options'])
        cfg = {k: v for k, v in REVIEWS.items() if k != 'helped_options'}
        cfg['lang_value'] = REVIEWS['lang_values'][lang]
        body = (body.replace('{reviews}', html.escape(json.dumps(cfg), quote=True)).replace('{reviews:helped}', chips)
                .replace('{reviews:draft}', '' if REVIEWS_READY else 'data-draft'))
    if '{ayam' in body:
        p = AYAM['price']
        body = (body.replace('{ayam}', html.escape(json.dumps(AYAM), quote=True))
                .replace('{ayam:price1}', str(p)).replace('{ayam:price2}', str(p * 2)).replace('{ayam:price5}', str(p * 5)))
    page = (head(meta, root, lang, home, alt) + header(meta, root, lang, home, alt) + '<main id="kandungan">\n'
            + body.replace('{root}', home).replace('{asset}', root) + share_block(meta, lang) + '</main>\n' + footer(meta, root, lang, home))
    # Link Home ke folder (bukan index.html) supaya URL bersih: belajarqa.my/ atau /en/
    page = page.replace(f'href="{home}index.html', f'href="{home or "./"}')
    # Cache-busting: ?v=<hash isi fail> supaya browser ambil CSS/JS baru lepas setiap update
    page = re.sub(r'((?:href|src)="[^"]*?((?:css|js)/[a-z0-9-]+\.(?:css|js)))"',
                  lambda m: f'{m.group(1)}?v={asset_hash(m.group(2))}"', page)
    # URL bersih tanpa .html: GitHub Pages serve pages/learn.html untuk /pages/learn
    if lang == 'en':
        # Link ke page English lain (bukan link ../../ ke versi BM) guna alamat English
        for bm, en in EN_PATH.items():
            page = re.sub(r'(href="(?:\.\./)?)' + re.escape(bm.removesuffix('.html')) + r'(?:\.html)?(?=["#?])', r'\g<1>' + en.removesuffix('.html'), page)
    page = re.sub(r'(pages/[a-z0-9-]+)\.html', r'\1', page)
    rel = ('en/' + EN_PATH.get(meta['path'], meta['path'])) if lang == 'en' else meta['path']
    dest = SITE / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(page, encoding='utf-8')
    return rel


# Link pendek untuk promosi: belajarqa.my/threads → /?utm_source=threads (Google Analytics nampak sumbernya)
SHORT = {'threads': 'threads', 'fb': 'fb_page', 'fbgroup': 'fb_group', 'wa': 'wa_group', 'ig': 'ig_story', 'li': 'linkedin',
         'ebook': 'ebook_link#ebook'}
# Tajuk/penerangan khas untuk preview link (Threads, WhatsApp, FB)
SHORT_META = {'ebook': ('Ebook percuma: Dari Zero ke QA Hero',
                        'Semua pelajaran Belajar QA dalam satu PDF percuma. Ada versi Bahasa Melayu dan English.')}


def build_short_links():
    title0 = 'Belajar QA: Dari Zero ke QA Hero'
    desc0 = 'Belajar software testing percuma: latihan test case, bug report, kuiz dan sijil setiap modul.'
    for slug, src in SHORT.items():
        src, _, frag = src.partition('#')
        to = f'/?utm_source={src}' + (f'#{frag}' if frag else '')
        title, desc = SHORT_META.get(slug, (title0, desc0))
        page = f'''<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<title>{title}</title>
<link rel="canonical" href="{BASE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Belajar QA">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{BASE}">
<meta property="og:image" content="{BASE}assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url={to}">
<script>location.replace(location.hash ? '{to}'.split('#')[0] + location.hash : '{to}');</script>
</head>
<body><p><a href="{to}">Belajar QA</a></p></body>
</html>
'''
        d = SITE / slug
        d.mkdir(exist_ok=True)
        (d / 'index.html').write_text(page, encoding='utf-8')


MANIFEST = {
    'id': '/', 'name': 'Belajar QA', 'short_name': 'Belajar QA', 'lang': 'ms', 'dir': 'ltr',
    'description': 'Belajar software testing percuma: pelajaran, latihan test case dan bug report, kuiz dan sijil.',
    'start_url': '/?utm_source=pwa', 'scope': '/', 'display': 'standalone', 'orientation': 'any',
    'background_color': '#F6F3FC', 'theme_color': '#7954DB', 'categories': ['education'],
    'icons': [
        {'src': '/assets/icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': '/assets/icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        {'src': '/assets/icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
    'shortcuts': [
        {'name': 'Practice Lab', 'url': '/pages/practice-lab?utm_source=pwa', 'icons': [{'src': '/assets/icons/icon-192.png', 'sizes': '192x192'}]},
        {'name': 'Progress', 'url': '/pages/progress?utm_source=pwa', 'icons': [{'src': '/assets/icons/icon-192.png', 'sizes': '192x192'}]},
        {'name': 'Glossary', 'url': '/pages/glossary?utm_source=pwa', 'icons': [{'src': '/assets/icons/icon-192.png', 'sizes': '192x192'}]},
    ],
}

SW_TEMPLATE = (HERE / 'sw.template.js')


def build_pwa(pages):
    """manifest.webmanifest + sw.js (senarai fail untuk guna offline, versi ikut hash kandungan)."""
    (SITE / 'manifest.webmanifest').write_text(json.dumps(MANIFEST, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    urls = []
    for p in pages:
        if p.endswith('404.html'):
            continue
        u = '/' + p.removesuffix('.html')
        urls.append(u[:-5] if u.endswith('index') else u)
    for f in sorted(list((SITE / 'css').glob('*.css')) + list((SITE / 'js').glob('*.js'))):
        rel = f.relative_to(SITE).as_posix()
        urls.append(f'/{rel}?v={asset_hash(rel)}')
    for f in sorted(list((SITE / 'data').glob('*.json')) + list((SITE / 'data' / 'en').glob('*.json'))):
        urls.append('/' + f.relative_to(SITE).as_posix())
    urls += ['/manifest.webmanifest', '/assets/icons/icon-192.png', '/assets/icons/apple-touch-icon.png']
    ver = hashlib.sha1(''.join(urls).encode() + b''.join((SITE / u.split('?')[0].lstrip('/')).read_bytes()
                       for u in urls if (SITE / u.split('?')[0].lstrip('/')).is_file())).hexdigest()[:10]
    sw = SW_TEMPLATE.read_text(encoding='utf-8').replace('__VERSION__', ver).replace('__PRECACHE__', json.dumps(urls, indent=1))
    (SITE / 'sw.js').write_text(sw, encoding='utf-8')


def lastmod(src):
    """Tarikh commit terakhir fail sumber (YYYY-MM-DD); kalau tiada git, guna tarikh fail."""
    import subprocess, datetime
    try:
        d = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', str(src)], cwd=SITE,
                           capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception:
        d = ''
    return d or datetime.date.fromtimestamp(src.stat().st_mtime).isoformat()


def build_en_redirects():
    """Alamat English lama (contoh /en/pages/ulasan) → alamat baru, termasuk ?query dan #hash."""
    for bm, en in EN_PATH.items():
        new, rel = page_url(bm, 'en'), en.split('/')[-1].removesuffix('.html')   # rel: folder sama, jalan juga secara tempatan
        (SITE / 'en' / bm).write_text(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{new}">
<meta http-equiv="refresh" content="0; url={rel}">
<script>location.replace('{rel}' + location.search + location.hash)</script>
</head><body><p>This page has moved to <a href="{rel}">{new}</a>.</p></body></html>
''', encoding='utf-8')


def build():
    out = [build_page(src, 'ms') for src in sorted((HERE / 'pages').glob('*.html'))]
    out += [build_page(src, 'en') for src in sorted((HERE / 'pages' / 'en').glob('*.html'))]
    # sitemap
    urls = [p for p in out if not p.endswith('404.html')]
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for p in sorted(urls, key=lambda x: (x.startswith('en/'), x != 'index.html', x)):
        if p in NOINDEX:
            continue
        lang = 'en' if p.startswith('en/') else 'ms'
        path = EN_PATH_BM.get(p[3:], p[3:]) if lang == 'en' else p   # path BM (kunci sumber)
        src = HERE / 'pages' / ('en' if lang == 'en' else '') / ('index.html' if path == 'index.html' else path.split('/')[-1])
        lines = [f'  <url><loc>{page_url(path, lang)}</loc><lastmod>{lastmod(src)}</lastmod>']
        if path in out and 'en/' + EN_PATH.get(path, path) in out:
            lines += [f'    <xhtml:link rel="alternate" hreflang="ms-MY" href="{page_url(path, "ms")}"/>',
                      f'    <xhtml:link rel="alternate" hreflang="en" href="{page_url(path, "en")}"/>',
                      f'    <xhtml:link rel="alternate" hreflang="x-default" href="{page_url(path, "ms")}"/>']
        sm += lines + ['  </url>']
    sm.append('</urlset>')
    (SITE / 'sitemap.xml').write_text('\n'.join(sm) + '\n', encoding='utf-8')
    build_short_links()
    build_en_redirects()
    build_pwa(out)
    print('built:', ', '.join(out), '+ short links:', ', '.join('/' + k for k in SHORT))


if __name__ == '__main__':
    build()
