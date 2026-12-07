-- Belajar QA: jadual progress untuk akaun (Supabase).
-- Jalankan SEKALI dalam Supabase: SQL Editor > New query > tampal semua > Run.
-- Selamat dijalankan semula (guna "if not exists" / "or replace").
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
