# belajarqa.github.io

**Belajar QA** — *Belajar. Praktis. Jadi QA.* A free software testing (QA) course in Bahasa Melayu for people with no IT background. Static site on GitHub Pages: plain HTML, CSS and JavaScript, no framework, no backend.

Live: https://belajarqa.github.io

## Structure

```
index.html              Home
404.html                Not found page
pages/                  start-here, learn, fundamentals, manual-testing, automation,
                        tools, practice-lab, career, glossary, progress
css/style.css           Design tokens (light/dark), layout, header/nav, footer
css/components.css      Cards, buttons, callouts, quiz, tools, glossary, dashboard
js/main.js              Theme, mobile nav, toast, copy, progress store, lesson footer, TOC
js/progress.js          Roadmap checklist, stages, progress dashboard
js/quiz.js              Quiz engine (data/quiz.json)
js/certificate.js       Module certificates: quiz (data/cert-quiz.json, pass 80%) + PNG/print in the browser
js/pixel-kit.js         Shared pixel sprites and animations (homepage, 404, quiz, progress)
js/bugreport.js         Bug Report Generator
js/playground.js        Test Case Playground (CSV export)
js/glossary.js          Searchable glossary (data/glossary.json)
js/assessment.js        Career path self-assessment
data/                   lessons.json, quiz.json, cert-quiz.json, glossary.json
data/en/                English copies of the data files
en/                     English site (generated, same pages under /en/)
assets/og-image.png     Social share image
_src/                   Page sources + build script (not published)
tests/                  Playwright test suite
```

## Editing pages

Pages are plain HTML and can be edited directly, but the shared header, footer and `<head>` are repeated in every page. To change them once, edit the partials in `_src/pages/` (and the template in `_src/build.py`) and rebuild from the repo root:

```bash
python3 _src/build.py
```

Folders starting with `_` are not published by GitHub Pages, so `_src/` stays private to the repo.

**Always rebuild after editing `css/` or `js/`.** The build adds `?v=<hash>` to every CSS/JS link so browsers load the new files instead of a cached copy.

Quiz questions, glossary terms and the lesson list live in `data/*.json`.

## English version

Every BM partial in `_src/pages/<name>.html` has an English twin in `_src/pages/en/<name>.html` (no English 404). The build writes them to `en/` with `lang="en"`, hreflang links and a header switch (EN/BM). Keep ids, classes and lesson ids identical in both languages: progress and certificates are shared. Text inside scripts uses `BQA.t('BM', 'English')`; page links in scripts use `BQA.home`, and `BQA.loadJSON('data/x.json')` reads `data/en/x.json` on English pages. The switch remembers the reader's choice (`bqa-lang` in localStorage) and redirects to the same page in that language next time.

## Running the tests

```bash
python3 -m venv .venv && .venv/bin/pip install playwright pytest
.venv/bin/python -m pytest tests -v
```

Uses installed Google Chrome by default; set `BQA_BROWSER=chromium` (after `.venv/bin/playwright install chromium`) to use bundled Chromium. Analytics requests are blocked during tests.

## Data and privacy

Progress, drafts and test cases are stored in the browser's `localStorage` only (per browser, per device). Nothing is sent to a server except Google Analytics page and event hits.
