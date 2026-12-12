# Akaun Belajar QA: setup Supabase + Google

Akaun membolehkan pengguna log masuk dengan Google dan menyelaraskan progress antara device.
Kod dah siap (`js/sync.js`) tetapi **tak aktif** selagi `AUTH` dalam `_src/build.py` kosong.

Kira-kira 30 minit. Semua percuma.

## 1. Buat projek Supabase
1. Daftar di https://supabase.com (boleh guna akaun GitHub).
2. **New project**
   - Name: `belajarqa`
   - Region: **Southeast Asia (Singapore)**, paling dekat dengan Malaysia
   - Database password: jana yang kuat dan simpan dalam password manager. Kod laman tak perlukan password ni.

## 2. Cipta jadual progress
1. Buka **SQL Editor > New query**.
2. Tampal semua isi `_src/supabase/setup.sql`, kemudian tekan **Run**.
3. Pastikan keluar "Success" (baris terakhir memaparkan ID jadual cron).
4. Semak jadual padam automatik: **Integrations > Cron** (atau `select jobname, schedule from cron.job;`).
   Patut ada `bqa-purge-inactive-accounts` dan `bqa-purge-old-auth-logs`. Ini janji tempoh simpanan dalam Notis privasi.

## 3. Google OAuth client (Google Cloud Console)
1. Pergi ke https://console.cloud.google.com, kemudian buat projek baru `Belajar QA`.
2. Buka **APIs & Services > OAuth consent screen** (atau **Google Auth Platform**):
   - App name: `Belajar QA`
   - Support email: emel korang
   - Audience: **External**
   - Scopes: hanya `email`, `profile` dan `openid`. Ketiga-tiganya tak sensitif, jadi Google tak perlu semak app.
   - **Branding**: App home page `https://belajarqa.my`, Privacy policy `https://belajarqa.my/pages/privasi`,
     Authorized domain `belajarqa.my` (dan domain Supabase `supabase.co`).
   - **Publish app** (status *In production*). Kalau tak, hanya "test users" boleh log masuk.
3. Buka **Credentials > Create credentials > OAuth client ID**:
   - Type: **Web application**
   - Authorized redirect URIs (semua ni):
     - `https://belajarqa.my/pages/progress` dan `https://belajarqa.my/en/pages/progress`
       (log masuk terus: page Google tunjuk "Belajar QA", bukan alamat Supabase)
     - `https://<PROJEK>.supabase.co/auth/v1/callback` (cara sandaran "Cuba cara lain";
       salin URL tepat dari Supabase: **Authentication > Sign In / Providers > Google**)
     - Untuk cuba di komputer sendiri: `http://localhost:8000/pages/progress` dan `http://localhost:8000/en/pages/progress`
4. Salin **Client ID** dan **Client secret**.

## 4. Sambung Google ke Supabase
1. Dalam Supabase, buka **Authentication > Sign In / Providers > Google**, kemudian **Enable**.
2. Tampal Client ID dan Client secret, kemudian **Save**.
3. Matikan provider **Email** (laman ni guna Google sahaja).
   Client secret hanya disimpan dalam Supabase. Jangan letak dalam repo atau beri kepada sesiapa.

## 5. URL yang dibenarkan
Dalam Supabase, buka **Authentication > URL Configuration**:
- Site URL: `https://belajarqa.my`
- Redirect URLs: tambah `https://belajarqa.my/**`
  (pilihan, untuk cuba di komputer sendiri: `http://localhost:8000/**`)

## 6. Aktifkan di laman
1. Dalam Supabase, buka **Project Settings > API Keys** dan salin:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **Publishable key** (`sb_publishable_...`), atau **anon public** key untuk projek lama
2. Isi `AUTH` dalam `_src/build.py`:
   ```python
   AUTH = {'url': 'https://xxxx.supabase.co', 'key': 'sb_publishable_...',
           'google': '<CLIENT_ID>.apps.googleusercontent.com'}
   ```
   Ketiga-tiganya memang awam (Client ID bukan rahsia; Client secret kekal dalam Supabase sahaja). Keselamatan datang dari Row Level Security dalam `setup.sql`:
   setiap pengguna hanya boleh baca dan tulis progress sendiri.
   **JANGAN** guna `service_role` atau secret key.
3. Kemas kini ujian `test_a11` (ia semak nilai AUTH), kemudian `python3 _src/build.py` dan commit.

## 7. PDPA: sebelum buka kepada pengguna
1. **Emel privasi**: `PRIVACY_EMAIL` = privacy@belajarqa.my (Cloudflare Email Routing ke Gmail pemilik). Kalau tukar, guna emel awam khas,
   bukan emel kerja. Kosong = Notis privasi guna borang feedback. Permintaan akses perlu dibalas dalam 21 hari.
2. **Perjanjian pemprosesan data (DPA)**: tiada tindakan. DPA Supabase dah termasuk dalam Terms of Service mereka untuk semua organisasi
   (rujuk **Organization settings > Legal documents > View DPA**).
3. **Pengesahan dua faktor (MFA)** untuk akaun Supabase, Google Cloud dan GitHub yang mengurus laman ni.
4. **Pelan pelanggaran data**: kalau data akaun bocor, maklumkan Pesuruhjaya Perlindungan Data Peribadi dalam 72 jam
   dan pengguna yang terjejas. Langkah pertama: tukar kunci di Supabase (**Project Settings > API Keys**) dan semak log.
5. Kalau cara data digunakan berubah, kemas kini `_src/pages/privasi.html` dan `_src/pages/en/privasi.html` (serta tarikh).

## Perlu tahu
- **Projek percuma "tidur" selepas 7 hari tanpa aktiviti.** Kalau tiada sesiapa log masuk seminggu,
  buka dashboard Supabase dan tekan *Restore*. Semakan harian (GitHub Actions) boleh ditambah untuk ping projek supaya ia kekal aktif.
- Had percuma: 50,000 pengguna aktif sebulan, database 500 MB. Satu pengguna guna kira-kira 2–20 KB.
- Padam akaun: pengguna sendiri boleh padam di page **Progress saya** (fungsi `delete_my_account`).
- Muat turun data: butang **Muat turun data saya** di page Progress (fail JSON: profil + progress).
- Data yang disegerak sengaja minimum: draf test case dan bug report (teks bebas) kekal dalam browser je.
- Teks privasi di footer dan page Progress bertukar automatik bila `AUTH` diisi.
