#!/usr/bin/env python3
"""Belajar QA ebook builder: turns the website lessons into a PDF ebook (BM and English).

Run from the repo root (needs Playwright + Google Chrome, same as the test suite):
    python _src/ebook.py [output_dir]
Writes Belajar-QA-ebook-BM.pdf and Belajar-QA-ebook-EN.pdf (default output: _ebook/).

Content comes from the built pages (lesson sections) and data/*.json, so rebuild the site
first (python3 _src/build.py) after editing lessons, then run this again.
"""
import functools, html, json, pathlib, re, socketserver, sys, threading, http.server, os, datetime

SITE = pathlib.Path(__file__).resolve().parent.parent
BASE = 'https://belajarqa.github.io/'
UTM = 'utm_source=ebook'
MODULE_PAGES = ['start-here', 'fundamentals', 'manual-testing', 'automation', 'tools', 'career']

T = {
    'ms': dict(
        lang='ms', file='Belajar-QA-ebook-BM.pdf',
        title='Dari Zero ke QA Hero',
        subtitle='Panduan lengkap belajar software testing untuk newbie dan career switcher non-IT',
        edition='Edisi Disember 2026 · Percuma',
        about_h='Tentang ebook ni',
        about=[
            'Ebook ni kumpulkan semua pelajaran dari website <b>Belajar QA</b> dalam satu fail. Senang nak baca offline, dalam LRT, atau print.',
            '<b>Untuk siapa?</b> Newbie, fresh grad dan sesiapa yang nak tukar career ke QA, walaupun tak ada background IT.',
        ],
        how_h='Cara guna ebook ni',
        how=['Baca satu bab pada satu masa. Setiap bab = satu modul di website.',
             'Lepas setiap bab, buat latihan di website: Practice Lab, kuiz dan Test Case Playground.',
             'Ambil kuiz sijil modul (lulus 80%) dan dapatkan sijil untuk LinkedIn korang.'],
        online_h='Ada lagi di website',
        online='Latihan interaktif, kuiz, sijil modul dan progress level hanya ada di website. Semuanya percuma, tak perlu daftar.',
        note='Kandungan ni panduan umum sahaja, bukan jaminan dapat kerja. Sijil Belajar QA ialah sijil pembelajaran kendiri, bukan kelayakan rasmi atau akreditasi.',
        share='Percuma untuk dikongsi. Boleh hantar ebook ni kepada sesiapa, asalkan tak diubah atau dijual.',
        toc_h='Isi kandungan', chapter='Bab', lessons='pelajaran', appendix='Lampiran',
        practice_h='Praktis bab ni',
        practice='Dah habis baca? Uji kefahaman korang dan dapatkan sijil modul ni di website:',
        cert_link='Ambil kuiz sijil', lab_link='Buka Practice Lab',
        gloss_h='Glosari QA', gloss_sub='Istilah yang korang akan dengar di tempat kerja, dalam kelas dan masa interview.',
        eg='Contoh',
        quiz_h='Uji diri', quiz_sub='Jawab dulu, kemudian semak jawapan di hujung lampiran ni. Nak skor automatik? Cuba kuiz di website.',
        answers_h='Jawapan', levels={'beginner': 'Beginner', 'intermediate': 'Intermediate', 'advanced': 'Advanced'},
        back_h='Teruskan belajar',
        back_lead='Ebook ni baru permulaan. Di website, korang boleh terus praktis dan kumpul sijil.',
        back_items=[('🧪', 'Practice Lab', 'Tulis test case dan bug report sebenar', 'pages/practice-lab'),
                    ('🎯', 'Kuiz', '3 level, dengan penerangan setiap jawapan', 'pages/practice-lab#kuiz'),
                    ('🎓', 'Sijil modul', 'Lulus kuiz sijil, share ke LinkedIn', 'pages/progress#sijil'),
                    ('📲', 'Dapatkan app', 'Pasang di home screen, boleh guna offline', '')],
        community='Join channel Telegram untuk update dan tips',
        coffee='Suka ebook ni? Belanja kopi ☕',
        feedback='Ada cadangan? Bagi feedback',
        page='Muka surat',
    ),
    'en': dict(
        lang='en', file='Belajar-QA-ebook-EN.pdf',
        title='From Zero to QA Hero',
        subtitle='A complete guide to learning software testing for beginners and non-IT career switchers',
        edition='December 2026 edition · Free',
        about_h='About this ebook',
        about=[
            'This ebook collects every lesson from the <b>Belajar QA</b> website in one file. Easy to read offline, on your commute, or in print.',
            '<b>Who is it for?</b> Beginners, fresh grads and anyone moving into QA, even with no IT background.',
        ],
        how_h='How to use this ebook',
        how=['Read one chapter at a time. Each chapter is one module on the website.',
             'After each chapter, practise on the website: Practice Lab, quizzes and the Test Case Playground.',
             'Take the module certificate quiz (pass mark 80%) and get a certificate for your LinkedIn.'],
        online_h='More on the website',
        online='Interactive exercises, quizzes, module certificates and progress levels are on the website. All free, no sign-up.',
        note='This content is general guidance only, not a job guarantee. Belajar QA certificates are self-paced learning certificates, not an official qualification or accreditation.',
        share='Free to share. Send this ebook to anyone, as long as it is not changed or sold.',
        toc_h='Contents', chapter='Chapter', lessons='lessons', appendix='Appendix',
        practice_h='Practise this chapter',
        practice='Finished reading? Test yourself and earn this module’s certificate on the website:',
        cert_link='Take the certificate quiz', lab_link='Open the Practice Lab',
        gloss_h='QA Glossary', gloss_sub='The terms you will hear at work, in class and in QA interviews.',
        eg='Example',
        quiz_h='Test yourself', quiz_sub='Answer first, then check the answers at the end of this appendix. Want automatic scoring? Try the quiz on the website.',
        answers_h='Answers', levels={'beginner': 'Beginner', 'intermediate': 'Intermediate', 'advanced': 'Advanced'},
        back_h='Keep learning',
        back_lead='This ebook is just the start. On the website you can keep practising and collect certificates.',
        back_items=[('🧪', 'Practice Lab', 'Write real test cases and bug reports', 'pages/practice-lab'),
                    ('🎯', 'Quizzes', '3 levels, with an explanation for every answer', 'pages/practice-lab#kuiz'),
                    ('🎓', 'Module certificates', 'Pass the certificate quiz, share on LinkedIn', 'pages/progress#sijil'),
                    ('📲', 'Install the app', 'Add it to your home screen, works offline', '')],
        community='Join the Telegram channel for updates and tips',
        coffee='Enjoyed this ebook? Buy us a coffee ☕',
        feedback='Got ideas? Give feedback',
        page='Page',
    ),
}
TELEGRAM = 'https://t.me/belajarqa'
COFFEE = 'https://buymeacoffee.com/belajarqa'
FEEDBACK = 'https://docs.google.com/forms/d/e/1FAIpQLScKTR1RsyawZIUmAIvJ995n3M2REhDTOSoOBnSYVwjmrskr-w/viewform'


def site_url(path, lang):
    """Absolute site link with ebook tracking; path like 'pages/tools#sql' or ''."""
    path, _, frag = path.partition('#')
    path = re.sub(r'\.html$', '', path).lstrip('/')
    if path == 'index':
        path = ''
    pre = 'en/' if lang == 'en' else ''
    url = BASE + pre + path + ('&' if '?' in path else '?') + UTM
    return url + ('#' + frag if frag else '')


def pretty(url):
    """Visible form of a site link: no https://, no tracking."""
    u = re.sub(r'^https?://', '', url)
    u = re.sub(r'[?&]utm_[^#]*', '', u)
    return u.rstrip('/')


# ---------------------------------------------------------------- extraction
EXTRACT_JS = r"""
() => {
  const out = {title: '', lead: '', lessons: []};
  const hero = document.querySelector('.page-hero');
  if (hero) {
    out.title = (hero.querySelector('h1') || {}).textContent || '';
    out.lead = (hero.querySelector('.lead') || {}).innerHTML || '';
  }
  document.querySelectorAll('section.lesson[id]').forEach(s => {
    const c = s.cloneNode(true);
    c.querySelectorAll('script,noscript,canvas,form,button,select,textarea,.btn-row,.lesson-foot,.rate,.sr,[data-cert],[hidden]').forEach(e => e.remove());
    c.querySelectorAll('input[type=checkbox]').forEach(e => { const sp = document.createElement('span'); sp.className = 'cbox'; sp.textContent = '☐'; e.replaceWith(sp); });
    c.querySelectorAll('a[href]').forEach(a => {
      a.setAttribute('data-href', a.getAttribute('href'));
      a.removeAttribute('href');
      a.removeAttribute('class');
    });
    c.querySelectorAll('details').forEach(d => {
      const box = document.createElement('div'); box.className = 'box more';
      const sm = d.querySelector(':scope > summary');
      if (sm) { const h = document.createElement('h4'); h.innerHTML = sm.innerHTML; sm.remove(); box.appendChild(h); }
      while (d.firstChild) box.appendChild(d.firstChild);
      d.replaceWith(box);
    });
    c.querySelectorAll('[id]').forEach(e => { if (e !== c) e.removeAttribute('id'); });
    const h = c.querySelector('h2');
    const title = h ? h.textContent.trim() : s.id;
    if (h) h.remove();
    out.lessons.push({id: s.id, title, html: c.innerHTML});
  });
  return out;
}
"""


def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def translate_path(self, path):
            fs = super().translate_path(path)
            return fs + '.html' if not os.path.exists(fs) and os.path.exists(fs + '.html') else fs
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(SITE)))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}/'


def fix_links(fragment, lang, page_path, internal):
    """Links to lessons/chapters inside the book jump within the PDF; other site links become
    absolute (with /en/ and tracking); external links stay as they are.
    internal: {'pages/slug': 'ch-id', 'pages/slug#lesson': 'l-lesson'}"""
    def rep(m):
        href = html.unescape(m.group(1))
        if href.startswith(('http://', 'https://', 'mailto:')):
            return f'href="{html.escape(href)}"'
        if href.startswith('#'):
            href = page_path + href
        href = re.sub(r'^(\.\./)+', '', href)
        href = re.sub(r'^en/', '', href)
        path, _, frag = href.partition('#')
        path = re.sub(r'\.html$', '', path)
        key = path + ('#' + frag if frag else '')
        if key in internal:
            return f'href="#{internal[key]}"'
        return f'href="{html.escape(site_url(href, lang))}"'
    return re.sub(r'data-href="([^"]*)"', rep, fragment)


# ---------------------------------------------------------------- book html
CSS = r"""
@page { size: 148mm 210mm; margin: 17mm 15mm 18mm;
  @bottom-center { content: counter(page); font: 600 8.5pt 'Inter', sans-serif; color: #9A8DB8; } }
@page cover { margin: 0; @bottom-center { content: none; } }
@page plain { @bottom-center { content: none; } }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 9.6pt/1.62 'Inter', system-ui, sans-serif; color: #2B2140; }
h1, h2, h3, h4 { font-family: 'Plus Jakarta Sans', sans-serif; color: #1E1433; letter-spacing: -.01em; break-after: avoid; }
a { color: #6A45CF; text-decoration: none; }
b, strong { color: #1E1433; }
p { margin: 0 0 .7em; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 .8em; padding-left: 1.3em; }
li { margin: .15em 0; }
code { font: 8.6pt 'JetBrains Mono', monospace; background: #F1ECFC; padding: .05em .3em; border-radius: 3px; color: #4B2FA8; }
pre { font: 7.9pt/1.5 'JetBrains Mono', monospace; background: #1E1433; color: #EDE7FB; padding: 10px 12px; border-radius: 8px;
      white-space: pre-wrap; word-break: break-word; break-inside: avoid; margin: 0 0 .9em; }
pre code { background: none; color: inherit; padding: 0; font: inherit; }
table { width: 100%; border-collapse: collapse; font-size: 8.2pt; margin: 0 0 .9em; break-inside: auto; }
th, td { border-bottom: 1px solid #E4DEF2; padding: 5px 6px; text-align: left; vertical-align: top; }
th { background: #F1ECFC; color: #1E1433; font-weight: 700; }
tr { break-inside: avoid; }
.sheet { break-before: page; }

/* cover */
.cover { page: cover; width: 148mm; height: 210mm; position: relative; overflow: hidden; color: #fff;
  background: radial-gradient(120mm 90mm at 100% 0%, #9C7BEF 0%, rgba(156,123,239,0) 70%), linear-gradient(160deg, #7954DB 0%, #4B2FA8 60%, #2A1A63 100%); }
.cover .px { position: absolute; width: 4mm; height: 4mm; background: #fff; }
.cover .brand { position: absolute; top: 18mm; left: 16mm; display: flex; align-items: center; gap: 3mm; font: 800 15pt 'Plus Jakarta Sans'; }
.cover .brand i { display: grid; place-items: center; width: 10mm; height: 10mm; border-radius: 2.8mm; background: #fff; color: #7954DB; font-style: normal; font-size: 13pt; }
.cover .brand b { color: #D9CCFB; }
.cover .lang { position: absolute; top: 19mm; right: 16mm; font: 700 8pt 'Inter'; letter-spacing: .12em; padding: 1.6mm 3mm; border: 1px solid rgba(255,255,255,.45); border-radius: 99px; }
.cover h1 { position: absolute; left: 16mm; right: 16mm; top: 64mm; margin: 0; color: #fff; font-size: 36pt; line-height: 1.02; letter-spacing: -.035em; }
.cover h1 span { color: #D9CCFB; }
.cover .sub { position: absolute; left: 16mm; right: 22mm; top: 112mm; font: 500 11.5pt/1.45 'Inter'; color: #EDE6FF; }
.cover .hero { position: absolute; right: 16mm; bottom: 30mm; }
.cover .foot { position: absolute; left: 16mm; right: 16mm; bottom: 16mm; display: flex; justify-content: space-between; align-items: end; font: 600 8.5pt 'Inter'; color: #E5DCFF; }
.cover .foot b { color: #fff; font-size: 10pt; }

/* front matter */
.front { page: plain; }
.front h2 { font-size: 17pt; margin: 0 0 4mm; }
.front h3 { font-size: 11pt; margin: 6mm 0 2mm; }
.callout { border-radius: 8px; padding: 9px 12px; margin: 0 0 .9em; break-inside: avoid; background: #F5F1FD; border: 1px solid #E4DAFB; }
.callout.warn { background: #FFF7E8; border-color: #F6DFAE; }
.small { font-size: 8.2pt; color: #6B6182; }

/* toc */
.toc h2 { font-size: 17pt; margin: 0 0 5mm; }
.toc ol { list-style: none; padding: 0; margin: 0; }
.toc li { margin: 0; }
.toc li { border-bottom: 1px solid #EEE8F8; }
.toc .ch { display: flex; gap: 3mm; align-items: baseline; padding: 2.4mm 0; }
.toc .ch .n { font: 800 9pt 'Plus Jakarta Sans'; color: #7954DB; min-width: 13mm; }
.toc .ch a { font: 700 10.5pt 'Plus Jakarta Sans'; color: #1E1433; flex: 1; }
.toc .ch .pg { font: 700 9pt 'Inter'; color: #7954DB; }
.toc .ls { font-size: 8.2pt; color: #6B6182; padding: 0 0 2mm 16mm; margin-top: -1mm; }

/* chapter opener */
.opener { page: plain; padding-top: 14mm; }
.opener .num { font: 800 10pt 'Inter'; letter-spacing: .16em; color: #7954DB; text-transform: uppercase; }
.opener .icon { font-size: 26pt; margin: 3mm 0 1mm; }
.opener h1 { font-size: 26pt; line-height: 1.05; margin: 0 0 4mm; letter-spacing: -.03em; }
.opener .lead { font-size: 10.5pt; color: #4F4466; margin-bottom: 7mm; }
.opener ol { counter-reset: l; list-style: none; padding: 0; border-top: 1px solid #E4DEF2; }
.opener ol li { counter-increment: l; display: flex; gap: 3mm; padding: 1.5mm 0; border-bottom: 1px solid #EEE8F8; font-size: 9pt; }
.opener ol li::before { content: counter(l, decimal-leading-zero); font: 800 8.5pt 'Inter'; color: #B9A2F2; min-width: 7mm; }

/* lessons */
.lesson { margin: 0 0 7mm; }
.lesson + .lesson { break-before: auto; }
.lesson > h2 { font-size: 14pt; line-height: 1.2; margin: 0 0 3mm; padding-top: 2mm; }
.lesson > h2 .k { display: block; font: 700 7.5pt 'Inter'; letter-spacing: .12em; color: #9A8DB8; text-transform: uppercase; margin-bottom: 1mm; }
.lesson h3 { font-size: 10.6pt; margin: 3mm 0 1.5mm; }
.box { border: 1px solid #E4DEF2; border-radius: 8px; padding: 8px 11px; margin: 0 0 .8em; break-inside: avoid; background: #FBFAFE; }
.box > :last-child { margin-bottom: 0; }
.box h3 { margin-top: 0; }
.box.tip { background: #EFFAF3; border-color: #C7EBD3; }
.box.warn { background: #FFF7E8; border-color: #F6DFAE; }
.box.note { background: #F1ECFC; border-color: #DCCFFA; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm; margin: 0 0 .8em; }
.grid > .box { margin: 0; }
.grid > .box p { font-size: 8.8pt; }
ul.eg { list-style: none; padding: 0; margin: .3em 0 0; }
ul.eg li { font-size: 8.5pt; color: #4F4466; padding-left: 4mm; position: relative; }
ul.eg li::before { content: '→'; position: absolute; left: 0; color: #7954DB; }
ul.check { list-style: none; padding: 0; }
ul.check li { display: flex; gap: 2mm; }
.cbox { color: #7954DB; }
.tag { display: inline-block; font: 700 7.5pt 'Inter'; padding: .2mm 2mm; border-radius: 99px; background: #EEE8F8; }
.tag.ok { background: #DDF5E5; color: #1C6B3A; } .tag.bad { background: #FCE1E1; color: #A12C2C; } .tag.warn { background: #FFF0D2; color: #8A5A00; }
.muted { color: #6B6182; }
.tw { overflow: visible; }
.practice { break-inside: avoid; margin-top: 6mm; border-radius: 10px; padding: 10px 13px; background: #1E1433; color: #E9E3F8; }
.practice h3 { color: #fff; margin: 0 0 1.5mm; font-size: 11pt; }
.practice p { margin: 0 0 2mm; font-size: 9pt; }
.practice a { color: #D9CCFB; font-weight: 700; }
.practice .u { display: block; font: 7.6pt 'JetBrains Mono', monospace; color: #B9A2F2; }

/* appendix */
.app h1 { font-size: 22pt; margin: 0 0 2mm; letter-spacing: -.02em; }
.app .k { font: 800 9pt 'Inter'; letter-spacing: .16em; color: #7954DB; text-transform: uppercase; }
.app .sub { color: #6B6182; margin-bottom: 5mm; }
.term { break-inside: avoid; padding: 2.2mm 0; border-bottom: 1px solid #EEE8F8; }
.term h4 { margin: 0; font-size: 10pt; display: flex; justify-content: space-between; gap: 3mm; }
.term h4 span { font: 600 7pt 'Inter'; color: #7954DB; background: #F1ECFC; border-radius: 99px; padding: .4mm 2mm; white-space: nowrap; align-self: center; }
.term p { margin: .8mm 0 0; font-size: 8.8pt; }
.term .ex { color: #6B6182; font-size: 8.3pt; }
.letter { font: 800 13pt 'Plus Jakarta Sans'; color: #7954DB; margin: 4mm 0 0; break-after: avoid; }
.q { break-inside: avoid; margin: 0 0 4mm; }
.q .qh { font-weight: 700; color: #1E1433; }
.q .qh span { color: #7954DB; }
.q ol { list-style: upper-alpha; margin: 1mm 0 0; font-size: 9pt; }
.lvl { font: 800 8pt 'Inter'; letter-spacing: .12em; text-transform: uppercase; color: #7954DB; margin: 5mm 0 2mm; break-after: avoid; }
.ans { font-size: 8.6pt; break-inside: avoid; padding: 1.4mm 0; border-bottom: 1px solid #EEE8F8; }
.ans b { color: #7954DB; }

/* back */
.back { page: plain; padding-top: 14mm; }
.back h2 { font-size: 22pt; margin: 0 0 3mm; letter-spacing: -.02em; }
.back .lead { font-size: 10.5pt; color: #4F4466; margin-bottom: 6mm; }
.feat { display: flex; gap: 4mm; align-items: center; padding: 3.2mm 0; border-bottom: 1px solid #EEE8F8; }
.feat .e { font-size: 16pt; width: 10mm; text-align: center; }
.feat b { display: block; font: 700 10.5pt 'Plus Jakarta Sans'; }
.feat span { font-size: 8.8pt; color: #6B6182; }
.cta { display: block; margin: 8mm 0 6mm; text-align: center; background: #7954DB; color: #fff !important; border-radius: 99px; padding: 4mm; font: 800 12pt 'Plus Jakarta Sans'; }
.links p { margin: 0 0 2mm; font-size: 9pt; }

/* ================= design layer ================= */
:root { --ac: #7954DB; }
@page { @top-right { content: "Belajar QA"; font: 700 7pt 'Plus Jakarta Sans', sans-serif; color: #B9A2F2; vertical-align: bottom; padding-bottom: 4mm; } }
@page opener { margin: 0; @top-right { content: none; } @bottom-center { content: none; } }
@page backp { margin: 0; @top-right { content: none; } @bottom-center { content: none; } }
@page plain { @top-right { content: none; } }
li::marker { color: var(--ac); font-weight: 700; }

/* front pages: accent bar */
.front > h2::before, .app > .k::before { content: ''; display: block; width: 14mm; height: 1.6mm; border-radius: 1mm; margin-bottom: 4mm;
  background: linear-gradient(90deg, #7954DB, #B9A2F2); }
.callout { border-left: 3px solid #7954DB; }
.callout.warn { border-left-color: #E5A93B; }

/* toc */
.toc li { border-bottom: 0; margin: 0 0 2mm; padding: 2.2mm 3mm; border-radius: 3mm; background: #FAF8FE; border-left: 3px solid var(--ac); }
.toc .ch { padding: 0; align-items: center; }
.toc .ch .n { display: inline-block; min-width: 0; width: 19mm; font-size: 7.5pt; letter-spacing: .04em; text-transform: uppercase; color: var(--ac); }
.toc .ch .pg { min-width: 7mm; text-align: center; color: #fff; background: var(--ac); border-radius: 99px; padding: .4mm 1.6mm; font-size: 8pt; }
.toc .ls { padding: .6mm 0 0 22mm; margin: 0; }

/* chapter opener: full-bleed colour band */
.opener { page: opener; padding: 0; height: 210mm; position: relative; overflow: hidden; }
.opener .band { position: relative; height: 84mm; padding: 16mm 15mm 0; color: #fff; overflow: hidden;
  background: radial-gradient(90mm 70mm at 100% 0%, color-mix(in srgb, var(--ac) 55%, #fff) 0%, transparent 70%),
              linear-gradient(155deg, var(--ac) 0%, color-mix(in srgb, var(--ac) 55%, #1E1433) 100%); }
.opener .band .big { position: absolute; right: 8mm; bottom: -14mm; font: 800 120pt/1 'Plus Jakarta Sans'; color: rgba(255,255,255,.13); letter-spacing: -.04em; }
.opener .band .px { position: absolute; width: 3.5mm; height: 3.5mm; background: #fff; }
.opener .num { color: rgba(255,255,255,.85); font-size: 9pt; }
.opener .icon { display: grid; place-items: center; width: 15mm; height: 15mm; border-radius: 4mm; background: rgba(255,255,255,.95);
  font-size: 19pt; margin: 4mm 0 4mm; box-shadow: 0 2mm 5mm rgba(20,10,50,.25); }
.opener h1 { color: #fff; font-size: 25pt; margin: 0; }
.opener .body { padding: 8mm 15mm 0; }
.opener .lead { margin-bottom: 5mm; font-size: 10pt; }
.opener ol { border-top: 0; }
.opener ol li { border-bottom: 1px dashed #E4DEF2; padding: 1.35mm 0; align-items: baseline; }
.opener ol li::before { content: counter(l); display: inline-grid; place-items: center; width: 5.2mm; height: 5.2mm; min-width: 5.2mm; border-radius: 1.5mm;
  background: color-mix(in srgb, var(--ac) 14%, #fff); color: var(--ac); font: 800 7.5pt 'Inter'; }

/* lessons */
.lesson > h2 { display: flex; align-items: center; gap: 2.6mm; break-inside: avoid; font-size: 13.5pt; padding: 0 0 2.2mm; margin: 0 0 3.5mm;
  border-bottom: 1.5px solid #EEE8F8; position: relative; }
.lesson > h2::after { content: ''; position: absolute; left: 0; bottom: -1.5px; width: 16mm; height: 1.5px; background: var(--ac); }
.lesson > h2 .k { display: inline-grid; place-items: center; flex: none; margin: 0; min-width: 9mm; height: 7mm; padding: 0 1.6mm; border-radius: 2mm;
  background: var(--ac); color: #fff; font: 800 8pt 'Inter'; letter-spacing: 0; }
.lesson > h2 + * { break-before: avoid; }
.lesson h3 { color: color-mix(in srgb, var(--ac) 70%, #1E1433); }
.lesson h3::before { content: ''; display: inline-block; width: 1.6mm; height: 1.6mm; background: var(--ac); margin: 0 1.8mm .5mm 0; vertical-align: middle; }
.box { border-left: 3px solid color-mix(in srgb, var(--ac) 45%, #fff); }
.box.tip { border-left-color: #3BB273; }
.box.warn { border-left-color: #E5A93B; }
.box.note { border-left-color: var(--ac); }
.box.more { background: color-mix(in srgb, var(--ac) 6%, #fff); border-color: color-mix(in srgb, var(--ac) 22%, #fff); border-left-color: var(--ac); }
.box.more > h4 { margin: 0 0 1.5mm; font-size: 9.6pt; color: color-mix(in srgb, var(--ac) 70%, #1E1433); }
.box.more > h4::before { content: '💡 '; }
table { border-collapse: separate; border-spacing: 0; border: 1px solid #E4DEF2; border-radius: 2.5mm; overflow: hidden; }
th { background: color-mix(in srgb, var(--ac) 13%, #fff); color: color-mix(in srgb, var(--ac) 65%, #1E1433); font-size: 7.8pt; text-transform: uppercase; letter-spacing: .03em; }
tr:nth-child(even) td { background: #FBFAFE; }
tr:last-child td { border-bottom: 0; }
pre { border-left: 3px solid var(--ac); }
.practice { position: relative; overflow: hidden; background: linear-gradient(150deg, color-mix(in srgb, var(--ac) 80%, #1E1433), #1E1433); }
.practice::after { content: ''; position: absolute; right: 5mm; top: 5mm; width: 3mm; height: 3mm; background: rgba(255,255,255,.25);
  box-shadow: 4mm 4mm 0 rgba(255,255,255,.15), -4mm 8mm 0 rgba(255,255,255,.1); }

/* appendix */
.app { --ac: #7954DB; }
.letter { display: inline-grid; place-items: center; width: 8mm; height: 8mm; border-radius: 2.4mm; background: #7954DB; color: #fff; font-size: 11pt; margin: 5mm 0 1mm; }
.q { padding: 2.5mm 3mm; border-radius: 2.5mm; background: #FAF8FE; border: 1px solid #EEE8F8; }
.q .qh span { display: inline-grid; place-items: center; min-width: 6mm; height: 6mm; border-radius: 1.8mm; background: #7954DB; color: #fff; font-size: 7.5pt; margin-right: 1mm; }
.lvl { display: inline-block; background: #F1ECFC; padding: 1mm 3mm; border-radius: 99px; }

/* back page: full-bleed like the cover */
.back { page: backp; height: 210mm; padding: 22mm 15mm 0; color: #EDE6FF; position: relative; overflow: hidden;
  background: radial-gradient(120mm 90mm at 0% 100%, #9C7BEF 0%, rgba(156,123,239,0) 70%), linear-gradient(200deg, #7954DB 0%, #4B2FA8 55%, #2A1A63 100%); }
.back h2 { color: #fff; }
.back .lead { color: #E5DCFF; }
.back .feat { background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.16); border-radius: 3mm; padding: 2.6mm 3.5mm; margin: 0 0 2mm; }
.back .feat .e { background: #fff; border-radius: 2.5mm; height: 10mm; display: grid; place-items: center; font-size: 14pt; }
.back .feat b { color: #fff; }
.back .feat span { color: #D9CCFB; }
.back .cta { background: #fff; color: #4B2FA8 !important; margin: 6mm 0 5mm; }
.back .links a { color: #fff; }
.back .links p { color: #D9CCFB; }
.back .px { position: absolute; width: 4mm; height: 4mm; background: #fff; }
"""


def pixel_hero_svg(px=3.2):
    """The site's pixel QA hero (from js/pixel-kit.js sprites) as inline SVG, for the cover."""
    body = ['..HHHH..', '.HHHHHH.', '.SSSSSS.', '.SEESSS.', '.SSSSSS.', '..SSSS..', '.PPPPPP.', 'PPPPPPPP', 'S.PPPP.S', '..PPPP..', '..DD.DD.', '..DD.DD.']
    glass = ['.GGG.', 'G...G', 'G...G', 'G...G', '.GGG.', '....H']
    col = {'H': '#5B3A1E', 'S': '#F2C49B', 'E': '#1E1433', 'P': '#D9CCFB', 'D': '#2A1A63', 'G': '#FFFFFF'}
    rects = []
    for y, row in enumerate(body):
        for x, ch in enumerate(row):
            if ch in col:
                rects.append(f'<rect x="{x*px}" y="{y*px}" width="{px}" height="{px}" fill="{col[ch]}"/>')
    for y, row in enumerate(glass):
        for x, ch in enumerate(row):
            if ch in col:
                rects.append(f'<rect x="{(x+8)*px}" y="{(y+5)*px}" width="{px}" height="{px}" fill="{col[ch]}"/>')
    check = [(0, 2), (1, 3), (2, 4), (3, 3), (4, 2), (5, 1), (6, 0)]
    for x, y in check:
        rects.append(f'<rect x="{(x+15)*px}" y="{(y+8)*px}" width="{px}" height="{px}" fill="#8DF0B0"/>')
    w, h = 23 * px, 13 * px
    return f'<svg width="{w}mm" height="{h}mm" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">{"".join(rects)}</svg>'


ACCENTS = ['#7954DB', '#4F63D9', '#0E8F8C', '#D9467A', '#C9620F', '#2E8B57']


def page_css(lang, chapters):
    """Running header per chapter (named @page) in the chapter's colour."""
    L = T[lang]
    css = []
    for i, ch in enumerate(chapters, 1):
        ac = ACCENTS[(i - 1) % len(ACCENTS)]
        label = f'{L["chapter"]} {i} · {ch["title"]}'.replace('"', '')
        css.append(f'@page c{i} {{ @top-left {{ content: "{label}"; font: 600 7pt Inter, sans-serif; color: {ac}; vertical-align: bottom; padding-bottom: 4mm; }}'
                   f' @bottom-center {{ color: {ac}; font-weight: 800; }} }}')
    css.append(f'@page apx {{ @top-left {{ content: "{L["appendix"]}"; font: 600 7pt Inter, sans-serif; color: #7954DB; vertical-align: bottom; padding-bottom: 4mm; }} }}')
    css.append('.app { page: apx; }')
    return '\n'.join(css)


def build_html(lang, chapters, glossary, quiz, pages=None):
    L = T[lang]
    e = html.escape
    pages = pages or {}
    out = [f'<!doctype html><html lang="{L["lang"]}"><head><meta charset="utf-8"><title>Belajar QA: {e(L["title"])}</title>'
           '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap">'
           f'<style>{CSS}\n{page_css(lang, chapters)}</style></head><body>']
    # cover
    t1, _, t2 = L['title'].rpartition(' ') if lang == 'ms' else L['title'].rpartition(' ')
    title_html = e(L['title']).replace('QA Hero', '<span>QA Hero</span>')
    dots = ''.join(f'<span class="px" style="left:{x}mm;top:{y}mm;opacity:{o}"></span>' for x, y, o in
                   [(118, 30, .25), (128, 40, .15), (110, 48, .12), (134, 58, .2), (12, 150, .1), (22, 160, .16), (124, 150, .12)])
    out.append(f'<section class="cover">{dots}<div class="brand"><i>✓</i><span>Belajar <b>QA</b></span></div>'
               f'<div class="lang">{"BAHASA MELAYU" if lang == "ms" else "ENGLISH"}</div>'
               f'<h1>{title_html}</h1><div class="sub">{e(L["subtitle"])}</div>'
               f'<div class="hero">{pixel_hero_svg()}</div>'
               f'<div class="foot"><span>{e(L["edition"])}</span><b>belajarqa.github.io</b></div></section>')
    # about
    home = site_url('', lang)
    out.append(f'<section class="sheet front"><h2>{e(L["about_h"])}</h2>' + ''.join(f'<p>{p}</p>' for p in L['about'])
               + f'<h3>{e(L["how_h"])}</h3><ol>' + ''.join(f'<li>{e(x)}</li>' for x in L['how']) + '</ol>'
               + f'<div class="callout"><b>{e(L["online_h"])}</b><br>{e(L["online"])}<br><a href="{e(home)}">{e(pretty(home))}</a></div>'
               + f'<div class="callout warn small">{e(L["note"])}</div><p class="small">{e(L["share"])}</p>'
               + f'<p class="small">© {datetime.date.today().year} Belajar QA</p></section>')
    # toc
    toc = [f'<section class="sheet toc front"><h2>{e(L["toc_h"])}</h2><ol>']
    for i, ch in enumerate(chapters, 1):
        pg = pages.get(f'ch-{ch["id"]}', '')
        toc.append(f'<li style="--ac:{ACCENTS[(i - 1) % len(ACCENTS)]}"><div class="ch"><span class="n">{e(L["chapter"])} {i}</span><a href="#ch-{ch["id"]}">{e(ch["icon"])} {e(ch["title"])}</a><span class="pg">{pg}</span></div>'
                   f'<div class="ls">{len(ch["lessons"])} {e(L["lessons"])}</div></li>')
    for key, label, anchor in [('A', L['gloss_h'], 'app-gloss'), ('B', L['quiz_h'], 'app-quiz')]:
        toc.append(f'<li><div class="ch"><span class="n">{e(L["appendix"])} {key}</span><a href="#{anchor}">{e(label)}</a><span class="pg">{pages.get(anchor, "")}</span></div></li>')
    toc.append('</ol></section>')
    out.append(''.join(toc))
    # chapters
    for i, ch in enumerate(chapters, 1):
        ac = ACCENTS[(i - 1) % len(ACCENTS)]
        px = ''.join(f'<span class="px" style="left:{x}mm;top:{y}mm;opacity:{o}"></span>' for x, y, o in
                     [(112, 14, .3), (122, 22, .18), (104, 28, .14), (130, 34, .22), (96, 12, .1)])
        out.append(f'<section class="sheet opener" id="ch-{ch["id"]}" style="--ac:{ac}"><div class="band">{px}<div class="big">{i:02d}</div>'
                   f'<div class="num">{e(L["chapter"])} {i}</div><div class="icon">{e(ch["icon"])}</div><h1>{e(ch["title"])}</h1></div>'
                   f'<div class="body"><div class="lead">{ch["lead"]}</div><ol>'
                   + ''.join(f'<li>{e(l["title"])}</li>' for l in ch['lessons']) + '</ol></div></section>')
        body = [f'<section class="sheet chapter" style="--ac:{ac};page:c{i}">']
        for j, l in enumerate(ch['lessons'], 1):
            body.append(f'<article class="lesson" id="l-{l["id"]}"><h2><span class="k">{i}.{j}</span>{e(l["title"])}</h2>{l["html"]}</article>')
        cert = site_url(ch['page'] + '#sijil', lang)
        lab = site_url('pages/practice-lab', lang)
        body.append(f'<div class="practice"><h3>✍️ {e(L["practice_h"])}</h3><p>{e(L["practice"])}</p>'
                    f'<p><a href="{e(cert)}">🎓 {e(L["cert_link"])} →</a><span class="u">{e(pretty(cert))}</span></p>'
                    f'<p><a href="{e(lab)}">🧪 {e(L["lab_link"])} →</a><span class="u">{e(pretty(lab))}</span></p></div></section>')
        out.append(''.join(body))
    # glossary
    terms = sorted(glossary['terms'], key=lambda t: t['term'].lower())
    g = [f'<section class="sheet app" id="app-gloss"><div class="k">{e(L["appendix"])} A</div><h1>{e(L["gloss_h"])}</h1><p class="sub">{e(L["gloss_sub"])}</p>']
    letter = ''
    for t in terms:
        first = t['term'][0].upper()
        if first != letter:
            letter = first
            g.append(f'<div class="letter">{e(letter)}</div>')
        g.append(f'<div class="term"><h4>{e(t["term"])}<span>{e(t["cat"])}</span></h4><p>{e(t["def"])}</p>'
                 + (f'<p class="ex">{e(L["eg"])}: {e(t["ex"])}</p>' if t.get('ex') else '') + '</div>')
    g.append('</section>')
    out.append(''.join(g))
    # quiz
    q = [f'<section class="sheet app" id="app-quiz"><div class="k">{e(L["appendix"])} B</div><h1>{e(L["quiz_h"])}</h1><p class="sub">{e(L["quiz_sub"])}</p>']
    n = 0
    order = []
    for lv in ['beginner', 'intermediate', 'advanced']:
        qs = [x for x in quiz['questions'] if x['level'] == lv]
        if not qs:
            continue
        q.append(f'<div class="lvl">{e(L["levels"][lv])}</div>')
        for x in qs:
            n += 1
            order.append((n, x))
            q.append(f'<div class="q"><div class="qh"><span>{n}.</span> {e(x["q"])}</div><ol>' + ''.join(f'<li>{e(o)}</li>' for o in x['o']) + '</ol></div>')
    q.append(f'<h2 style="font-size:14pt;margin:8mm 0 2mm;break-before:page">{e(L["answers_h"])}</h2>')
    for n, x in order:
        q.append(f'<div class="ans"><b>{n}. {"ABCDEFG"[x["a"]]}</b> · {e(x.get("e", ""))}</div>')
    q.append('</section>')
    out.append(''.join(q))
    # back
    bdots = ''.join(f'<span class="px" style="left:{x}mm;top:{y}mm;opacity:{o}"></span>' for x, y, o in
                    [(120, 12, .22), (130, 20, .14), (112, 22, .1), (14, 186, .14), (24, 194, .1), (128, 190, .16)])
    b = [f'<section class="sheet back">{bdots}<h2>{e(L["back_h"])}</h2><p class="lead">{e(L["back_lead"])}</p>']
    for emo, name, desc, path in L['back_items']:
        url = site_url(path, lang)
        b.append(f'<a class="feat" href="{e(url)}"><span class="e">{emo}</span><div><b>{e(name)}</b><span>{e(desc)}</span></div></a>')
    b.append(f'<a class="cta" href="{e(home)}">{e(pretty(home))} →</a><div class="links">'
             f'<p>✈️ <a href="{TELEGRAM}">{e(L["community"])}</a></p><p><a href="{COFFEE}">{e(L["coffee"])}</a></p>'
             f'<p>💬 <a href="{FEEDBACK}">{e(L["feedback"])}</a></p></div></section>')
    out.append(''.join(b))
    out.append('</body></html>')
    return ''.join(out)


# ---------------------------------------------------------------- page numbers (from the PDF itself)
def heading_pages(pdf_bytes, ids):
    """Find which page each named destination (#id) lands on, by reading Chrome's PDF /Dests."""
    import zlib
    data = pdf_bytes
    objs = {}
    for m in re.finditer(rb'(\d+) 0 obj\s*(.*?)endobj', data, re.S):
        objs[int(m.group(1))] = m.group(2)
    # page objects in order: walk /Pages /Kids
    def kids(num):
        o = objs.get(num, b'')
        if b'/Type /Page' in o and b'/Kids' not in o:
            return [num]
        km = re.search(rb'/Kids\s*\[(.*?)\]', o, re.S)
        res = []
        for k in re.findall(rb'(\d+) 0 R', km.group(1) if km else b''):
            res += kids(int(k))
        return res
    root = next((n for n, o in objs.items() if re.search(rb'/Type\s*/Pages\b', o) and b'/Parent' not in o), None)
    order = kids(root) if root else []
    pageno = {p: i + 1 for i, p in enumerate(order)}
    found = {}
    # dests may be inline dict /Dests or name tree; scan all (name) [N 0 R /XYZ ...] pairs
    for m in re.finditer(rb'\((.*?)\)\s*\[\s*(\d+) 0 R\s*/XYZ', data):
        name = m.group(1).decode('latin-1')
        if name in ids:
            found[name] = pageno.get(int(m.group(2)), '')
    for m in re.finditer(rb'/([A-Za-z0-9_\-]+)\s*\[\s*(\d+) 0 R\s*/XYZ', data):
        name = m.group(1).decode('latin-1')
        if name in ids and name not in found:
            found[name] = pageno.get(int(m.group(2)), '')
    return found


def main():
    from playwright.sync_api import sync_playwright
    out_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SITE / '_ebook'
    out_dir.mkdir(parents=True, exist_ok=True)
    httpd, base = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        for lang in ('ms', 'en'):
            pre = 'en/' if lang == 'en' else ''
            data_dir = SITE / 'data' / ('en' if lang == 'en' else '')
            lessons = json.loads((data_dir / 'lessons.json').read_text(encoding='utf-8'))
            glossary = json.loads((data_dir / 'glossary.json').read_text(encoding='utf-8'))
            quiz = json.loads((data_dir / 'quiz.json').read_text(encoding='utf-8'))
            mods = {m['page'].split('/')[-1].removesuffix('.html'): m for m in lessons['modules']}
            ctx = browser.new_context(java_script_enabled=False)
            pg = ctx.new_page()
            chapters = []
            for slug in MODULE_PAGES:
                pg.goto(f'{base}{pre}pages/{slug}')
                got = pg.evaluate(EXTRACT_JS)
                m = mods[slug]
                lead = re.sub(r'<a ([^>]*?)href=', r'<a \1data-href=', got['lead']) if got['lead'] else html.escape(m['desc'])
                chapters.append({'id': m['id'], 'title': m['title'], 'icon': m['icon'], 'page': f'pages/{slug}',
                                 'lead': lead, 'lessons': got['lessons']})
            ctx.close()
            internal = {}
            for c in chapters:
                internal[c['page']] = f'ch-{c["id"]}'
                for l in c['lessons']:
                    internal[f'{c["page"]}#{l["id"]}'] = f'l-{l["id"]}'
            for c in chapters:
                c['lead'] = fix_links(c['lead'], lang, c['page'], internal)
                for l in c['lessons']:
                    l['html'] = fix_links(l['html'], lang, c['page'], internal)
            ids = [f'ch-{c["id"]}' for c in chapters] + ['app-gloss', 'app-quiz']
            page = browser.new_page()
            # pass 1: find page numbers; pass 2: print them in the contents
            page.set_content(build_html(lang, chapters, glossary, quiz), wait_until='networkidle')
            page.evaluate('document.fonts.ready')
            nums = heading_pages(page.pdf(prefer_css_page_size=True, print_background=True), ids)
            page.set_content(build_html(lang, chapters, glossary, quiz, nums), wait_until='networkidle')
            page.evaluate('document.fonts.ready')
            dest = out_dir / T[lang]['file']
            page.pdf(path=str(dest), prefer_css_page_size=True, print_background=True, outline=True, tagged=True)
            (out_dir / (dest.stem + '.html')).write_text(build_html(lang, chapters, glossary, quiz, nums), encoding='utf-8')
            print(dest.name, 'pages found:', nums)
            page.close()
        browser.close()
    httpd.shutdown()


if __name__ == '__main__':
    main()
