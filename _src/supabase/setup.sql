-- Belajar QA: jadual progress untuk akaun (Supabase).
-- Jalankan SEKALI dalam Supabase: SQL Editor > New query > tampal semua > Run.
-- Selamat dijalankan semula (guna "if not exists" / "or replace"; jadual cron diganti ikut nama).
--
-- Setiap pengguna ada SATU baris: progress mereka dalam bentuk JSON (doc).
-- Row Level Security: pengguna hanya boleh baca/tulis baris sendiri. Tiada akses tanpa log masuk.

create table if not exists public.progress (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  doc        jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  -- Had saiz supaya akaun tak boleh disalah guna sebagai storan percuma (~200 KB)
  constraint progress_doc_size check (pg_column_size(doc) < 200000)
);

alter table public.progress enable row level security;

drop policy if exists "progress: baca sendiri" on public.progress;
create policy "progress: baca sendiri" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "progress: tambah sendiri" on public.progress;
create policy "progress: tambah sendiri" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "progress: kemas kini sendiri" on public.progress;
create policy "progress: kemas kini sendiri" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Hanya pengguna yang log masuk boleh guna jadual ni (tiada delete terus: guna delete_my_account)
revoke all on public.progress from anon, authenticated;
grant select, insert, update on public.progress to authenticated;

-- updated_at dikemas kini automatik
create or replace function public.progress_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before update on public.progress
  for each row execute function public.progress_touch();

-- Butang "Padam akaun" di page Progress: padam akaun sendiri + progressnya (PDPA).
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- Tempoh simpanan (PDPA: Prinsip Penyimpanan) ----------
-- Dijanjikan dalam Notis privasi (pages/privasi): akaun tak aktif 24 bulan dipadam, log log masuk dipadam selepas 90 hari.
-- Guna pg_cron (Supabase: Database > Extensions > pg_cron). Baris di bawah aktifkannya kalau belum.
create extension if not exists pg_cron with schema pg_catalog;

-- Akaun tak aktif: tiada log masuk DAN tiada kemas kini progress selama 24 bulan. Progress ikut terpadam (on delete cascade).
create or replace function public.purge_inactive_accounts() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from auth.users u
  where greatest(u.created_at, coalesce(u.last_sign_in_at, u.created_at),
                 coalesce((select p.updated_at from public.progress p where p.user_id = u.id), u.created_at))
        < now() - interval '24 months';
  get diagnostics n = row_count;
  return n;
end $$;

-- Log log masuk (alamat IP & browser) lebih 90 hari
create or replace function public.purge_old_auth_logs() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from auth.audit_log_entries where created_at < now() - interval '90 days';
  get diagnostics n = row_count;
  return n;
end $$;

-- Hanya pentadbir (cron) boleh jalankan; bukan pengguna laman
revoke execute on function public.purge_inactive_accounts() from public, anon, authenticated;
revoke execute on function public.purge_old_auth_logs() from public, anon, authenticated;

-- Jalan setiap Ahad pukul 3 pagi (waktu UTC). cron.schedule dengan nama yang sama menggantikan jadual lama.
select cron.schedule('bqa-purge-inactive-accounts', '17 3 * * 0', 'select public.purge_inactive_accounts()');
select cron.schedule('bqa-purge-old-auth-logs', '27 3 * * 0', 'select public.purge_old_auth_logs()');
