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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint therapist_email_gmail_only check (lower(email) like '%@gmail.com')
);

alter table public.therapist_profiles enable row level security;

-- Kebijakan RLS: Terapis dapat melihat dan memperbarui profil miliknya sendiri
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

-- Trigger otomatis mengisi tabel therapist_profiles saat akun baru mendaftar di Supabase Auth
create or replace function public.handle_new_therapist_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(coalesce(new.email, '')) not like '%@gmail.com' then
    raise exception 'Pendaftaran terapis wajib menggunakan alamat email @gmail.com';
  end if;

  insert into public.therapist_profiles (id, full_name, email, whatsapp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'Mitra Fisioterapis'),
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'whatsapp', '-')
  )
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
