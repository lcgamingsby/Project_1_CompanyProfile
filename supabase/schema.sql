-- ============================================================================
-- KINETRA PHYSIO — Skema Database Supabase untuk Akun Mitra Fisioterapis
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create table if not exists public.therapist_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  whatsapp text not null,
  str_number text,
  specialty text,
  is_verified boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint therapist_fullname_length check (char_length(btrim(full_name)) between 2 and 120),
  constraint therapist_email_gmail_only check (email ~* '^[a-z0-9._%+-]+@gmail\.com$'),
  constraint therapist_whatsapp_digits_only check (whatsapp ~ '^\+?[0-9]{9,15}$')
);

-- Tambahkan kolom & constraint baru dengan aman bila tabel sudah pernah dibuat sebelumnya
alter table public.therapist_profiles
  add column if not exists last_login_at timestamptz;

alter table public.therapist_profiles
  drop constraint if exists therapist_email_gmail_only;
alter table public.therapist_profiles
  add constraint therapist_email_gmail_only check (email ~* '^[a-z0-9._%+-]+@gmail\.com$');

alter table public.therapist_profiles
  drop constraint if exists therapist_whatsapp_digits_only;
alter table public.therapist_profiles
  add constraint therapist_whatsapp_digits_only check (whatsapp ~ '^\+?[0-9]{9,15}$');

alter table public.therapist_profiles
  drop constraint if exists therapist_fullname_length;
alter table public.therapist_profiles
  add constraint therapist_fullname_length check (char_length(btrim(full_name)) between 2 and 120);

-- Aktifkan Row Level Security (RLS) dan cabut akses baca/tulis anonim
alter table public.therapist_profiles enable row level security;
revoke all on public.therapist_profiles from anon;
grant select, insert, update on public.therapist_profiles to authenticated;

drop policy if exists "Terapis dapat membaca profil sendiri" on public.therapist_profiles;
create policy "Terapis dapat membaca profil sendiri"
  on public.therapist_profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Terapis dapat membuat profil sendiri" on public.therapist_profiles;
create policy "Terapis dapat membuat profil sendiri"
  on public.therapist_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Terapis dapat mengubah profil sendiri" on public.therapist_profiles;
create policy "Terapis dapat mengubah profil sendiri"
  on public.therapist_profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger otomatis memperbarui kolom updated_at
create or replace function public.set_therapist_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_therapist_profiles_updated_at on public.therapist_profiles;
create trigger trg_therapist_profiles_updated_at
  before update on public.therapist_profiles
  for each row
  execute function public.set_therapist_updated_at();

-- Trigger otomatis mengisi public.therapist_profiles saat akun baru mendaftar di auth.users
create or replace function public.handle_new_therapist_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_email text;
  v_clean_name text;
  v_clean_wa text;
begin
  v_clean_email := lower(btrim(coalesce(new.email, '')));
  if v_clean_email !~* '^[a-z0-9._%+-]+@gmail\.com$' then
    raise exception 'Pendaftaran terapis wajib menggunakan alamat email @gmail.com yang valid';
  end if;

  v_clean_name := left(
    regexp_replace(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', 'Mitra Fisioterapis')), '[<>]', '', 'g'),
    120
  );
  if char_length(v_clean_name) < 2 then
    v_clean_name := 'Mitra Fisioterapis';
  end if;

  v_clean_wa := regexp_replace(coalesce(new.raw_user_meta_data ->> 'whatsapp', ''), '[^0-9+]', '', 'g');
  if v_clean_wa !~ '^\+?[0-9]{9,15}$' then
    v_clean_wa := '000000000';
  end if;

  insert into public.therapist_profiles (id, full_name, email, whatsapp)
  values (new.id, v_clean_name, v_clean_email, v_clean_wa)
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    whatsapp = excluded.whatsapp,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_therapist on auth.users;
create trigger on_auth_user_created_therapist
  after insert on auth.users
  for each row
  execute function public.handle_new_therapist_user();
