create extension if not exists pgcrypto;

create or replace function public.set_updated_at_timestamp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_safe_plain_text(p_val text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    p_val is null
    or (
      p_val !~* '<[[:space:]]*/?[[:space:]]*(script|iframe|object|embed|svg|math|meta|link|base|form|style|img)'
      and p_val !~* '(javascript:|vbscript:|data:text/html|data:image/svg\+xml)'
    );
$$;

grant execute on function public.is_safe_plain_text(text) to anon, authenticated;

create or replace function public.is_safe_cv_image_url(p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    p_url is null
    or p_url = ''
    or (
      char_length(p_url) <= 350000
      and p_url !~ '[[:space:]<>"]'
      and (
        (
          p_url ~ '^/[A-Za-z0-9._/-]+\.(png|jpe?g|webp|svg)$'
          and p_url not like '//%'
          and strpos(p_url, '..') = 0
        )
        or p_url ~* '^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$'
        or p_url ~* '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/.*)?$'
      )
    );
$$;

grant execute on function public.is_safe_cv_image_url(text) to anon, authenticated;

create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  hit_count integer not null default 1,
  window_started_at timestamptz not null default now()
);

create index if not exists idx_rate_limit_buckets_window
  on public.rate_limit_buckets(window_started_at);

alter table public.rate_limit_buckets enable row level security;
revoke all on public.rate_limit_buckets from public, anon, authenticated;

create or replace function public.get_request_actor_fingerprint()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_headers jsonb;
  v_ip text := '';
begin
  if v_uid is not null then
    return 'uid:' || v_uid::text;
  end if;

  begin
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
    v_ip := coalesce(
      nullif(trim(split_part(coalesce(v_headers->>'cf-connecting-ip', ''), ',', 1)), ''),
      nullif(trim(split_part(coalesce(v_headers->>'x-real-ip', ''), ',', 1)), ''),
      nullif(trim(split_part(coalesce(v_headers->>'x-forwarded-for', ''), ',', 1)), '')
    );
  exception
    when others then
      v_ip := '';
  end;

  if v_ip is not null and v_ip <> '' then
    return 'ip:' || left(v_ip, 64);
  end if;

  return 'anon:shared';
end;
$$;

revoke all on function public.get_request_actor_fingerprint() from public, anon, authenticated;

create or replace function public.enforce_db_rate_limit(
  p_scope text,
  p_max_hits integer,
  p_window_seconds integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor text;
  v_key text;
  v_hits integer;
  v_started timestamptz;
  v_wait_sec integer;
begin

  if current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin')
     or coalesce(current_setting('kinetra.allow_admin_seed', true), '') = 'true' then
    return;
  end if;

  if random() < 0.03 then
    delete from public.rate_limit_buckets
    where window_started_at < now() - interval '2 hours';
  end if;

  v_actor := public.get_request_actor_fingerprint();
  v_key := left(coalesce(p_scope, 'op'), 60) || ':' || v_actor;

  select hit_count, window_started_at
  into v_hits, v_started
  from public.rate_limit_buckets
  where bucket_key = v_key
  for update;

  if found and v_started + make_interval(secs => p_window_seconds) > now() then
    if v_hits >= p_max_hits then
      v_wait_sec := greatest(
        1,
        ceil(extract(epoch from ((v_started + make_interval(secs => p_window_seconds)) - now())))::integer
      );
      raise exception 'Batas keamanan database (Rate-Limit Lapis 3) tercapai untuk aksi ini. Silakan tunggu % detik.', v_wait_sec;
    end if;

    update public.rate_limit_buckets
    set hit_count = hit_count + 1
    where bucket_key = v_key;
  else
    insert into public.rate_limit_buckets (bucket_key, hit_count, window_started_at)
    values (v_key, 1, now())
    on conflict (bucket_key) do update
      set hit_count = 1,
          window_started_at = now();
  end if;
end;
$$;

revoke all on function public.enforce_db_rate_limit(text, integer, integer) from public, anon, authenticated;

create or replace function public.enforce_table_mutation_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  if pg_trigger_depth() > 1 then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  perform public.enforce_db_rate_limit('tbl:' || tg_table_name, 30, 60);

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_table_mutation_rate_limit() from public, anon, authenticated;

create table if not exists public.therapist_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique check (email ~* '^[a-z0-9._%+-]+@gmail\.com$'),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{9,15}$'),
  account_role text not null default 'therapist' check (account_role in ('therapist', 'admin')),
  str_number text,
  str_valid_until text default 'Seumur Hidup',
  specialty text default 'Fisioterapi Umum & Homecare',
  is_verified boolean not null default false,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.therapist_profiles
  add column if not exists account_role text not null default 'therapist',
  add column if not exists str_number text,
  add column if not exists str_valid_until text default 'Seumur Hidup',
  add column if not exists specialty text default 'Fisioterapi Umum & Homecare',
  add column if not exists is_verified boolean not null default false,
  add column if not exists last_login_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.therapist_profiles drop constraint if exists therapist_profiles_account_role_check;
alter table public.therapist_profiles
  add constraint therapist_profiles_account_role_check
  check (account_role in ('therapist', 'admin'));

create or replace function public.has_valid_mfa_assurance()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    case
      when exists (
        select 1
        from auth.mfa_factors mf
        where mf.user_id = auth.uid()
          and mf.status = 'verified'
      )
      then coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
      else true
    end;
$$;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_valid_mfa_assurance()
    and exists (
      select 1
      from public.therapist_profiles
      where id = auth.uid()
        and account_role = 'admin'
    );
$$;

create or replace function public.is_therapist_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_valid_mfa_assurance()
    and exists (
      select 1
      from public.therapist_profiles
      where id = auth.uid()
        and account_role = 'therapist'
    );
$$;

create or replace function public.protect_account_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('kinetra.allow_admin_seed', true), '') <> 'true'
     and not public.is_admin_user() then
    if tg_op = 'INSERT' then
      new.account_role := 'therapist';
      new.is_verified := false;
    elsif tg_op = 'UPDATE' then
      new.account_role := old.account_role;
      new.is_verified := old.is_verified;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_account_role on public.therapist_profiles;
create trigger trg_protect_account_role
before insert or update on public.therapist_profiles
for each row execute function public.protect_account_role_escalation();

drop trigger if exists trg_therapist_profiles_updated_at on public.therapist_profiles;
create trigger trg_therapist_profiles_updated_at
before update on public.therapist_profiles
for each row execute function public.set_updated_at_timestamp();

alter table public.therapist_profiles enable row level security;
revoke all on public.therapist_profiles from anon;
grant select, insert, update, delete on public.therapist_profiles to authenticated;

drop policy if exists "Terapis membaca profil sendiri" on public.therapist_profiles;
create policy "Terapis membaca profil sendiri"
  on public.therapist_profiles for select
  to authenticated
  using ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user());

drop policy if exists "Terapis membuat profil sendiri" on public.therapist_profiles;
create policy "Terapis membuat profil sendiri"
  on public.therapist_profiles for insert
  to authenticated
  with check (
    ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(specialty)
  );

drop policy if exists "Terapis memperbarui profil sendiri" on public.therapist_profiles;
create policy "Terapis memperbarui profil sendiri"
  on public.therapist_profiles for update
  to authenticated
  using ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
  with check (
    ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(specialty)
  );

drop policy if exists "Admin menghapus profil terapis" on public.therapist_profiles;
create policy "Admin menghapus profil terapis"
  on public.therapist_profiles for delete
  to authenticated
  using (public.is_admin_user() and account_role <> 'admin');

create table if not exists public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique check (email ~* '^[a-z0-9._%+-]+@gmail\.com$'),
  whatsapp text not null check (whatsapp ~ '^\+?[0-9]{9,15}$'),
  age text not null default '-',
  gender text not null default 'Laki-laki' check (gender in ('Laki-laki', 'Perempuan')),
  occupation text not null default '-',
  address text not null default '' check (char_length(address) <= 400),
  medical_notes text not null default '' check (char_length(medical_notes) <= 600),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_profiles
  add column if not exists age text not null default '-',
  add column if not exists gender text not null default 'Laki-laki',
  add column if not exists occupation text not null default '-',
  add column if not exists address text not null default '',
  add column if not exists medical_notes text not null default '',
  add column if not exists last_login_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_customer_profiles_updated_at on public.customer_profiles;
create trigger trg_customer_profiles_updated_at
before update on public.customer_profiles
for each row execute function public.set_updated_at_timestamp();

create or replace function public.is_customer_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_valid_mfa_assurance()
    and exists (
      select 1
      from public.customer_profiles
      where id = auth.uid()
    );
$$;

alter table public.customer_profiles enable row level security;
revoke all on public.customer_profiles from anon;
grant select, insert, update, delete on public.customer_profiles to authenticated;

drop policy if exists "Pelanggan membaca profil sendiri" on public.customer_profiles;
create policy "Pelanggan membaca profil sendiri"
  on public.customer_profiles for select
  to authenticated
  using ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user());

drop policy if exists "Pelanggan membuat profil sendiri" on public.customer_profiles;
create policy "Pelanggan membuat profil sendiri"
  on public.customer_profiles for insert
  to authenticated
  with check (
    ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(address)
    and public.is_safe_plain_text(medical_notes)
  );

drop policy if exists "Pelanggan memperbarui profil sendiri" on public.customer_profiles;
create policy "Pelanggan memperbarui profil sendiri"
  on public.customer_profiles for update
  to authenticated
  using ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
  with check (
    ((auth.uid() = id and public.has_valid_mfa_assurance()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(address)
    and public.is_safe_plain_text(medical_notes)
  );

drop policy if exists "Admin menghapus profil pelanggan" on public.customer_profiles;
create policy "Admin menghapus profil pelanggan"
  on public.customer_profiles for delete
  to authenticated
  using (public.is_admin_user());

create or replace function public.handle_new_therapist_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := lower(coalesce(new.raw_user_meta_data->>'role', 'therapist'));
  v_name text := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Pengguna Kinetra');
  v_wa text := coalesce(nullif(regexp_replace(new.raw_user_meta_data->>'whatsapp', '[^0-9+]', '', 'g'), ''), '0800000000');
begin
  if coalesce(current_setting('kinetra.allow_admin_seed', true), '') = 'true' then
    return new;
  end if;

  if v_role = 'customer' then
    insert into public.customer_profiles (id, full_name, email, whatsapp)
    values (
      new.id,
      v_name,
      lower(trim(new.email)),
      v_wa
    )
    on conflict (id) do update
      set full_name = excluded.full_name,
          whatsapp = excluded.whatsapp,
          updated_at = now();
  else
    insert into public.therapist_profiles (id, full_name, email, whatsapp, account_role)
    values (
      new.id,
      v_name,
      lower(trim(new.email)),
      v_wa,
      'therapist'
    )
    on conflict (id) do update
      set full_name = excluded.full_name,
          whatsapp = excluded.whatsapp,
          updated_at = now();

    insert into public.therapist_availability (therapist_id)
    values (new.id)
    on conflict (therapist_id) do nothing;
  end if;

  return new;
exception
  when others then
    return new;
end;
$$;

drop trigger if exists on_auth_user_created_therapist on auth.users;
create trigger on_auth_user_created_therapist
after insert on auth.users
for each row execute function public.handle_new_therapist_user();

create table if not exists public.therapist_availability (
  therapist_id uuid primary key references public.therapist_profiles(id) on delete cascade,
  availability_status text not null default 'available'
    check (availability_status in ('available', 'busy', 'leave')),
  active_days text[] not null default array['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
  start_time text not null default '08:00' check (start_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  end_time text not null default '20:00' check (end_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  max_daily_visits integer not null default 5 check (max_daily_visits between 1 and 20),
  coverage_area text not null default 'Surabaya (Homecare)',
  notes text default '',
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_therapist_availability_updated_at on public.therapist_availability;
create trigger trg_therapist_availability_updated_at
before update on public.therapist_availability
for each row execute function public.set_updated_at_timestamp();

alter table public.therapist_availability enable row level security;
revoke all on public.therapist_availability from anon;
grant select on public.therapist_availability to anon, authenticated;
grant insert, update, delete on public.therapist_availability to authenticated;

drop policy if exists "Publik melihat jam praktik terapis" on public.therapist_availability;
create policy "Publik melihat jam praktik terapis"
  on public.therapist_availability for select
  to anon, authenticated
  using (true);

drop policy if exists "Terapis kelola jam praktik sendiri" on public.therapist_availability;
drop policy if exists "Terapis simpan jam praktik sendiri" on public.therapist_availability;
create policy "Terapis simpan jam praktik sendiri"
  on public.therapist_availability for insert
  to authenticated
  with check (
    ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
    and public.is_safe_plain_text(coverage_area)
    and public.is_safe_plain_text(notes)
  );

drop policy if exists "Terapis ubah jam praktik sendiri" on public.therapist_availability;
create policy "Terapis ubah jam praktik sendiri"
  on public.therapist_availability for update
  to authenticated
  using ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
  with check (
    ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
    and public.is_safe_plain_text(coverage_area)
    and public.is_safe_plain_text(notes)
  );

drop policy if exists "Admin hapus jam praktik terapis" on public.therapist_availability;
create policy "Admin hapus jam praktik terapis"
  on public.therapist_availability for delete
  to authenticated
  using (public.is_admin_user());

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  therapist_id uuid references public.therapist_profiles(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  age text not null default '-',
  gender text not null default 'Laki-laki' check (gender in ('Laki-laki', 'Perempuan')),
  whatsapp text default '',
  occupation text default '-',
  address text not null default 'Surabaya',
  service_name text default 'Managemen Nyeri',
  practitioner_name text default '',
  chief_complaint text not null default '-',
  medical_red_flags text default 'Tidak ada riwayat alergi / infeksius',
  status text not null default 'waiting_first_visit',
  source text not null default 'website' check (source in ('website', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.patients alter column therapist_id drop not null;
alter table public.patients
  add column if not exists customer_id uuid references public.customer_profiles(id) on delete set null,
  add column if not exists service_name text default 'Managemen Nyeri',
  add column if not exists practitioner_name text default '',
  add column if not exists source text not null default 'website';

alter table public.patients drop constraint if exists patients_status_check;
alter table public.patients
  add constraint patients_status_check
  check (status in ('waiting_first_visit', 'active', 'home_program', 'completed', 'inactive'));

create index if not exists idx_patients_therapist_id on public.patients(therapist_id, updated_at desc);
create index if not exists idx_patients_customer_id on public.patients(customer_id, updated_at desc);

drop trigger if exists trg_patients_updated_at on public.patients;
create trigger trg_patients_updated_at
before update on public.patients
for each row execute function public.set_updated_at_timestamp();

alter table public.patients enable row level security;
revoke all on public.patients from anon;
grant select, insert, update, delete on public.patients to authenticated;

drop policy if exists "Terapis kelola pasien pegangan sendiri" on public.patients;
drop policy if exists "Terapis melihat pasien pegangan" on public.patients;
create policy "Terapis melihat pasien pegangan"
  on public.patients for select
  to authenticated
  using (
    public.is_admin_user()
    or (public.is_therapist_user() and therapist_id = auth.uid())
  );

drop policy if exists "Pelanggan melihat status program sendiri" on public.patients;
create policy "Pelanggan melihat status program sendiri"
  on public.patients for select
  to authenticated
  using (public.is_customer_user() and customer_id = auth.uid());

drop policy if exists "Terapis menambah pasien manual" on public.patients;
create policy "Terapis menambah pasien manual"
  on public.patients for insert
  to authenticated
  with check (
    ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(address)
    and public.is_safe_plain_text(chief_complaint)
  );

drop policy if exists "Terapis memperbarui status program pasien" on public.patients;
create policy "Terapis memperbarui status program pasien"
  on public.patients for update
  to authenticated
  using (
    public.is_admin_user()
    or (public.is_therapist_user() and therapist_id = auth.uid())
  )
  with check (
    ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user())
    and public.is_safe_plain_text(full_name)
    and public.is_safe_plain_text(address)
    and public.is_safe_plain_text(chief_complaint)
  );

drop policy if exists "Terapis menghapus pasien sendiri" on public.patients;
create policy "Terapis menghapus pasien sendiri"
  on public.patients for delete
  to authenticated
  using ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user());

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  therapist_id uuid references public.therapist_profiles(id) on delete set null,
  patient_id uuid references public.patients(id) on delete set null,
  patient_name text not null check (char_length(trim(patient_name)) between 2 and 120),
  patient_age text not null default '-',
  patient_gender text not null default 'Laki-laki' check (patient_gender in ('Laki-laki', 'Perempuan')),
  patient_whatsapp text default '',
  patient_address text not null default 'Surabaya' check (char_length(patient_address) <= 400),
  patient_occupation text default '-',
  service_name text not null check (char_length(trim(service_name)) between 2 and 140),
  booking_date date not null,
  booking_time text not null check (booking_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  practitioner_name text not null check (char_length(trim(practitioner_name)) between 2 and 140),
  chief_complaint text not null default '-' check (char_length(chief_complaint) <= 600),
  medical_history text default 'Tidak ada' check (char_length(medical_history) <= 600),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'rescheduled', 'cancelled')),
  source text not null default 'website' check (source in ('website', 'manual')),
  therapist_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_date_time on public.bookings(booking_date asc, booking_time asc);
create index if not exists idx_bookings_therapist_id on public.bookings(therapist_id);

alter table public.bookings
  add column if not exists customer_id uuid references public.customer_profiles(id) on delete set null,
  add column if not exists booking_type text not null default 'single',
  add column if not exists package_group_id uuid,
  add column if not exists session_number integer not null default 1,
  add column if not exists total_sessions integer not null default 1;

alter table public.bookings drop constraint if exists bookings_booking_type_check;
alter table public.bookings
  add constraint bookings_booking_type_check
  check (booking_type in ('single', 'package_6'));

alter table public.bookings drop constraint if exists bookings_session_number_check;
alter table public.bookings
  add constraint bookings_session_number_check
  check (session_number between 1 and 6);

alter table public.bookings drop constraint if exists bookings_total_sessions_check;
alter table public.bookings
  add constraint bookings_total_sessions_check
  check (total_sessions in (1, 6));

create index if not exists idx_bookings_customer_id on public.bookings(customer_id, booking_date desc);
create index if not exists idx_bookings_package_group on public.bookings(package_group_id, session_number asc);

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at_timestamp();

create or replace function public.enforce_therapist_only_reschedule()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.booking_date is distinct from old.booking_date
     or new.booking_time is distinct from old.booking_time
     or (new.status = 'rescheduled' and old.status is distinct from 'rescheduled') then
    if not (public.is_therapist_user() or public.is_admin_user()) then
      raise exception 'Akses ditolak: Penjadwalan ulang (perubahan tanggal/jam kunjungan) hanya dapat dilakukan oleh Fisioterapis atau Administrator.';
    end if;
  end if;

  if not public.is_admin_user() and not public.is_therapist_user() then
    if old.status <> 'pending'
       or new.status not in ('pending', 'cancelled')
       or new.therapist_id is distinct from old.therapist_id
       or new.patient_id is distinct from old.patient_id
       or new.customer_id is distinct from old.customer_id
       or new.patient_name is distinct from old.patient_name
       or new.service_name is distinct from old.service_name
       or new.practitioner_name is distinct from old.practitioner_name
       or new.therapist_notes is distinct from old.therapist_notes
       or new.source is distinct from old.source then
      raise exception 'Akses ditolak: Pelanggan hanya diizinkan membatalkan pesanan miliknya yang masih berstatus Menunggu Konfirmasi.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_therapist_only_reschedule on public.bookings;
create trigger trg_enforce_therapist_only_reschedule
before update on public.bookings
for each row execute function public.enforce_therapist_only_reschedule();

create or replace function public.enforce_booking_rate_limit_and_sanitization()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hourly_count integer := 0;
  v_daily_count integer := 0;
  v_wa_tail text := right(regexp_replace(coalesce(new.patient_whatsapp, ''), '[^0-9]', '', 'g'), 9);
begin
  if not (
    public.is_safe_plain_text(new.patient_name)
    and public.is_safe_plain_text(new.patient_address)
    and public.is_safe_plain_text(new.service_name)
    and public.is_safe_plain_text(new.practitioner_name)
    and public.is_safe_plain_text(new.chief_complaint)
    and public.is_safe_plain_text(new.medical_history)
    and public.is_safe_plain_text(new.therapist_notes)
  ) then
    raise exception 'Input pemesanan ditolak oleh sistem keamanan database karena mengandung karakter berbahaya.';
  end if;

  if coalesce(new.booking_type, 'single') = 'package_6' then
    new.total_sessions := 6;
    if coalesce(new.session_number, 1) > 1 then
      if not public.is_admin_user() then
        raise exception 'Akses ditolak: Jadwal sesi ke-2 sampai ke-6 pada Paket 6 Sesi hanya dapat ditambahkan oleh Administrator.';
      end if;
      if new.package_group_id is null then
        raise exception 'ID grup paket wajib disertakan untuk sesi lanjutan.';
      end if;
    else
      new.session_number := 1;
      if new.package_group_id is null then
        new.package_group_id := new.id;
      end if;
    end if;
  else
    new.booking_type := 'single';
    new.session_number := 1;
    new.total_sessions := 1;
    new.package_group_id := null;
  end if;

  if coalesce(new.source, 'website') = 'website'
     and not public.is_admin_user()
     and not public.is_therapist_user() then

    perform public.enforce_db_rate_limit('booking_website_submit', 5, 60);

    if auth.uid() is not null then
      select count(*) into v_hourly_count
      from public.bookings b
      where b.customer_id = auth.uid()
        and b.created_at > now() - interval '1 hour';

      select count(*) into v_daily_count
      from public.bookings b
      where b.customer_id = auth.uid()
        and b.created_at > now() - interval '24 hours';
    elsif char_length(v_wa_tail) = 9 then
      select count(*) into v_hourly_count
      from public.bookings b
      where right(regexp_replace(coalesce(b.patient_whatsapp, ''), '[^0-9]', '', 'g'), 9) = v_wa_tail
        and b.created_at > now() - interval '1 hour';

      select count(*) into v_daily_count
      from public.bookings b
      where right(regexp_replace(coalesce(b.patient_whatsapp, ''), '[^0-9]', '', 'g'), 9) = v_wa_tail
        and b.created_at > now() - interval '24 hours';
    end if;

    if v_hourly_count >= 6 or v_daily_count >= 15 then
      raise exception 'Batas keamanan pemesanan tercapai sementara (maksimal 6 pengajuan per jam). Silakan tunggu beberapa saat.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_booking_rate_limit_and_sanitization on public.bookings;
create trigger trg_booking_rate_limit_and_sanitization
before insert on public.bookings
for each row execute function public.enforce_booking_rate_limit_and_sanitization();

create or replace function public.assign_booking_therapist_by_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matched_id uuid;
  matched_customer_id uuid;
  existing_patient_id uuid;
  v_wa_tail text;
begin

  if new.customer_id is null and auth.uid() is not null then
    if exists (select 1 from public.customer_profiles cp where cp.id = auth.uid()) then
      new.customer_id := auth.uid();
    end if;
  end if;

  if new.customer_id is null and new.patient_whatsapp is not null then
    v_wa_tail := right(regexp_replace(new.patient_whatsapp, '[^0-9]', '', 'g'), 9);
    if char_length(v_wa_tail) = 9
       and v_wa_tail not in (
         '800000000', '000000000', '111111111', '222222222', '333333333',
         '444444444', '555555555', '666666666', '777777777', '888888888', '999999999'
       ) then
      select cp.id into matched_customer_id
      from public.customer_profiles cp
      where right(regexp_replace(cp.whatsapp, '[^0-9]', '', 'g'), 9) = v_wa_tail
      limit 1;

      if matched_customer_id is not null then
        new.customer_id := matched_customer_id;
      end if;
    end if;
  end if;

  if new.therapist_id is not null then
    if not exists (
      select 1
      from public.therapist_profiles tp
      where tp.id = new.therapist_id
        and tp.account_role = 'therapist'
    ) then
      new.therapist_id := null;
    end if;
  end if;

  if new.therapist_id is null and new.practitioner_name is not null then
    select cv.therapist_id into matched_id
    from public.therapist_cvs cv
    join public.therapist_profiles tp on tp.id = cv.therapist_id
    where tp.account_role = 'therapist'
      and lower(trim(cv.display_name)) = lower(trim(new.practitioner_name))
    limit 1;

    if matched_id is null then
      select tp.id into matched_id
      from public.therapist_profiles tp
      where tp.account_role = 'therapist'
        and (
          lower(trim(tp.full_name)) = lower(trim(new.practitioner_name))
          or lower(trim(new.practitioner_name)) like '%' || lower(split_part(trim(tp.full_name), ',', 1)) || '%'
        )
      limit 1;
    end if;

    if matched_id is not null then
      new.therapist_id := matched_id;
    end if;
  end if;

  select p.id into existing_patient_id
  from public.patients p
  where (
      (new.customer_id is not null and p.customer_id = new.customer_id)
      or lower(trim(p.full_name)) = lower(trim(new.patient_name))
    )
    and (
      (new.therapist_id is not null and p.therapist_id = new.therapist_id)
      or (new.therapist_id is null and p.therapist_id is null)
    )
  order by p.updated_at desc
  limit 1;

  if existing_patient_id is not null then
    update public.patients
    set therapist_id = coalesce(therapist_id, new.therapist_id),
        customer_id = coalesce(customer_id, new.customer_id),
        age = coalesce(nullif(new.patient_age, '-'), age),
        gender = coalesce(new.patient_gender, gender),
        whatsapp = case
          when new.patient_whatsapp is not null and trim(new.patient_whatsapp) <> ''
            then new.patient_whatsapp
          else whatsapp
        end,
        occupation = coalesce(nullif(new.patient_occupation, '-'), occupation),
        address = coalesce(new.patient_address, address),
        service_name = coalesce(new.service_name, service_name),
        practitioner_name = coalesce(new.practitioner_name, practitioner_name),
        chief_complaint = coalesce(nullif(new.chief_complaint, '-'), chief_complaint),
        medical_red_flags = coalesce(new.medical_history, medical_red_flags),
        updated_at = now()
    where id = existing_patient_id;

    new.patient_id := existing_patient_id;
  else
    insert into public.patients (
      therapist_id,
      customer_id,
      full_name,
      age,
      gender,
      whatsapp,
      occupation,
      address,
      service_name,
      practitioner_name,
      chief_complaint,
      medical_red_flags,
      status,
      source
    )
    values (
      new.therapist_id,
      new.customer_id,
      new.patient_name,
      coalesce(new.patient_age, '-'),
      coalesce(new.patient_gender, 'Laki-laki'),
      coalesce(new.patient_whatsapp, ''),
      coalesce(new.patient_occupation, '-'),
      coalesce(new.patient_address, 'Surabaya'),
      coalesce(new.service_name, 'Managemen Nyeri'),
      coalesce(new.practitioner_name, ''),
      coalesce(new.chief_complaint, '-'),
      coalesce(new.medical_history, 'Tidak ada riwayat alergi / infeksius'),
      case when new.source = 'manual' then 'active' else 'waiting_first_visit' end,
      coalesce(new.source, 'website')
    )
    returning id into existing_patient_id;

    new.patient_id := existing_patient_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_assign_booking_therapist on public.bookings;
create trigger trg_assign_booking_therapist
before insert on public.bookings
for each row execute function public.assign_booking_therapist_by_name();

alter table public.bookings enable row level security;

revoke all on public.bookings from anon;
grant insert on public.bookings to anon;
grant select, insert, update, delete on public.bookings to authenticated;

drop policy if exists "Publik kirim form booking homecare" on public.bookings;
create policy "Publik kirim form booking homecare"
  on public.bookings for insert
  to anon, authenticated
  with check (
    char_length(trim(patient_name)) between 2 and 120
    and status = 'pending'
    and source = 'website'
    and coalesce(therapist_notes, '') = ''
    and coalesce(booking_type, 'single') in ('single', 'package_6')
    and coalesce(session_number, 1) = 1
    and (customer_id is null or customer_id = auth.uid())
    and (auth.uid() is null or public.has_valid_mfa_assurance())
    and public.is_safe_plain_text(patient_name)
    and public.is_safe_plain_text(patient_address)
    and public.is_safe_plain_text(chief_complaint)
  );

drop policy if exists "Terapis melihat antrean booking" on public.bookings;
create policy "Terapis melihat antrean booking"
  on public.bookings for select
  to authenticated
  using (
    public.is_admin_user()
    or (public.is_therapist_user() and therapist_id = auth.uid())
  );

drop policy if exists "Terapis menambah jadwal manual" on public.bookings;
create policy "Terapis menambah jadwal manual"
  on public.bookings for insert
  to authenticated
  with check (
    ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user())
    and public.is_safe_plain_text(patient_name)
    and public.is_safe_plain_text(patient_address)
    and public.is_safe_plain_text(chief_complaint)
  );

drop policy if exists "Terapis memperbarui status booking" on public.bookings;
create policy "Terapis memperbarui status booking"
  on public.bookings for update
  to authenticated
  using (
    public.is_admin_user()
    or (public.is_therapist_user() and therapist_id = auth.uid())
  )
  with check (
    ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user())
    and public.is_safe_plain_text(therapist_notes)
  );

drop policy if exists "Terapis menghapus booking sendiri" on public.bookings;
create policy "Terapis menghapus booking sendiri"
  on public.bookings for delete
  to authenticated
  using ((public.is_therapist_user() and therapist_id = auth.uid()) or public.is_admin_user());

drop policy if exists "Pelanggan melihat jadwal booking sendiri" on public.bookings;
create policy "Pelanggan melihat jadwal booking sendiri"
  on public.bookings for select
  to authenticated
  using (public.is_customer_user() and customer_id = auth.uid());

drop policy if exists "Pelanggan membatalkan booking pending sendiri" on public.bookings;
create policy "Pelanggan membatalkan booking pending sendiri"
  on public.bookings for update
  to authenticated
  using (public.is_customer_user() and customer_id = auth.uid() and status = 'pending')
  with check (
    public.is_customer_user()
    and customer_id = auth.uid()
    and status in ('pending', 'cancelled')
  );

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  therapist_id uuid not null references public.therapist_profiles(id) on delete cascade,
  patient_id uuid references public.patients(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  patient_name text not null check (char_length(trim(patient_name)) between 2 and 120),
  session_date date not null default current_date,
  session_number integer not null default 0 check (session_number between 0 and 500),
  service_name text not null default 'Managemen Nyeri',
  pain_scale integer not null default 5 check (pain_scale between 0 and 10),
  vital_notes text default '',
  soap_subjective text not null check (char_length(trim(soap_subjective)) between 1 and 2000),
  soap_objective text not null check (char_length(trim(soap_objective)) between 1 and 2000),
  soap_assessment text not null check (char_length(trim(soap_assessment)) between 1 and 2000),
  soap_plan text not null check (char_length(trim(soap_plan)) between 1 and 2000),
  home_program text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.medical_records drop constraint if exists medical_records_session_number_check;
alter table public.medical_records
  add constraint medical_records_session_number_check
  check (session_number between 0 and 500);

alter table public.medical_records drop constraint if exists medical_records_soap_subjective_check;
alter table public.medical_records
  add constraint medical_records_soap_subjective_check
  check (char_length(trim(soap_subjective)) between 1 and 2000);

alter table public.medical_records drop constraint if exists medical_records_soap_objective_check;
alter table public.medical_records
  add constraint medical_records_soap_objective_check
  check (char_length(trim(soap_objective)) between 1 and 2000);

alter table public.medical_records drop constraint if exists medical_records_soap_assessment_check;
alter table public.medical_records
  add constraint medical_records_soap_assessment_check
  check (char_length(trim(soap_assessment)) between 1 and 2000);

alter table public.medical_records drop constraint if exists medical_records_soap_plan_check;
alter table public.medical_records
  add constraint medical_records_soap_plan_check
  check (char_length(trim(soap_plan)) between 1 and 2000);

create index if not exists idx_medical_records_therapist_date
  on public.medical_records(therapist_id, session_date desc, created_at desc);

drop trigger if exists trg_medical_records_updated_at on public.medical_records;
create trigger trg_medical_records_updated_at
before update on public.medical_records
for each row execute function public.set_updated_at_timestamp();

alter table public.medical_records enable row level security;
revoke all on public.medical_records from anon;
grant select, insert, update, delete on public.medical_records to authenticated;

drop policy if exists "Terapis kelola rekam medis SOAP sendiri" on public.medical_records;
create policy "Terapis kelola rekam medis SOAP sendiri"
  on public.medical_records for all
  to authenticated
  using ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
  with check (
    ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
    and public.is_safe_plain_text(patient_name)
    and public.is_safe_plain_text(soap_subjective)
    and public.is_safe_plain_text(soap_objective)
    and public.is_safe_plain_text(soap_assessment)
    and public.is_safe_plain_text(soap_plan)
    and public.is_safe_plain_text(home_program)
  );

drop policy if exists "Pelanggan melihat progres sesi & latihan mandiri sendiri" on public.medical_records;
create policy "Pelanggan melihat progres sesi & latihan mandiri sendiri"
  on public.medical_records for select
  to authenticated
  using (
    public.is_customer_user()
    and exists (
      select 1
      from public.patients pt
      where pt.id = medical_records.patient_id
        and pt.customer_id = auth.uid()
    )
  );

create table if not exists public.therapist_cvs (
  therapist_id uuid primary key references public.therapist_profiles(id) on delete cascade,
  slug text not null unique check (char_length(trim(slug)) between 2 and 160),
  display_name text not null check (char_length(trim(display_name)) between 2 and 140),
  str_number text not null default '',
  role text not null default 'Fisioterapis Profesional',
  specialty_label text not null default 'Fisioterapi Umum & Homecare',
  gender text not null default 'Laki-laki' check (gender in ('Laki-laki', 'Perempuan')),
  experience_years integer not null default 1 check (experience_years between 0 and 60),
  price integer not null default 250000 check (price between 50000 and 5000000),
  location text not null default 'Surabaya (Homecare & Klinik)',
  image_url text not null default '',
  summary text not null default '',
  education jsonb not null default '[]'::jsonb,
  career jsonb not null default '[]'::jsonb,
  certifications jsonb not null default '[]'::jsonb,
  clinical_focus jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_therapist_cvs_published
  on public.therapist_cvs(is_published, created_at asc);

drop trigger if exists trg_therapist_cvs_updated_at on public.therapist_cvs;
create trigger trg_therapist_cvs_updated_at
before update on public.therapist_cvs
for each row execute function public.set_updated_at_timestamp();

create or replace function public.sync_profile_to_therapist_cv()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.therapist_cvs
  set display_name = new.full_name,
      str_number = coalesce(new.str_number, str_number),
      updated_at = now()
  where therapist_id = new.id;
  return new;
end;
$$;

drop trigger if exists trg_sync_profile_to_cv on public.therapist_profiles;
create trigger trg_sync_profile_to_cv
after update of full_name, str_number on public.therapist_profiles
for each row execute function public.sync_profile_to_therapist_cv();

alter table public.therapist_cvs enable row level security;
revoke all on public.therapist_cvs from anon;
grant select on public.therapist_cvs to anon, authenticated;
grant insert, update, delete on public.therapist_cvs to authenticated;

drop policy if exists "Publik melihat CV terapis terverifikasi" on public.therapist_cvs;
create policy "Publik melihat CV terapis terverifikasi"
  on public.therapist_cvs for select
  to anon, authenticated
  using (
    is_published = true
    and char_length(trim(display_name)) >= 2
    and char_length(trim(coalesce(str_number, ''))) >= 3
  );

drop policy if exists "Terapis membaca CV sendiri" on public.therapist_cvs;
create policy "Terapis membaca CV sendiri"
  on public.therapist_cvs for select
  to authenticated
  using ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user());

drop policy if exists "Terapis membuat CV sendiri" on public.therapist_cvs;
create policy "Terapis membuat CV sendiri"
  on public.therapist_cvs for insert
  to authenticated
  with check (
    ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
    and public.is_safe_plain_text(display_name)
    and public.is_safe_plain_text(summary)
    and public.is_safe_cv_image_url(image_url)
  );

drop policy if exists "Terapis memperbarui CV sendiri" on public.therapist_cvs;
create policy "Terapis memperbarui CV sendiri"
  on public.therapist_cvs for update
  to authenticated
  using ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
  with check (
    ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user())
    and public.is_safe_plain_text(display_name)
    and public.is_safe_plain_text(summary)
    and public.is_safe_cv_image_url(image_url)
  );

drop policy if exists "Terapis menghapus CV sendiri" on public.therapist_cvs;
create policy "Terapis menghapus CV sendiri"
  on public.therapist_cvs for delete
  to authenticated
  using ((auth.uid() = therapist_id and public.is_therapist_user()) or public.is_admin_user());

create or replace function public.seed_kinetra_admin_account(
  p_default_id uuid,
  p_email text,
  p_full_name text,
  p_whatsapp text,
  p_derived_password text
)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_user_id uuid;
  v_clean_email text := lower(trim(p_email));
begin
  perform set_config('kinetra.allow_admin_seed', 'true', true);

  select id into v_user_id
  from auth.users
  where lower(email) = v_clean_email
  limit 1;

  if v_user_id is null then
    v_user_id := p_default_id;

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      email_change_token_current,
      reauthentication_token,
      phone_change,
      phone_change_token
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_clean_email,
      crypt(p_derived_password, gen_salt('bf', 10)),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'full_name', p_full_name,
        'whatsapp', p_whatsapp,
        'role', 'admin',
        'email_verified', true
      ),
      false,
      now(),
      now(),
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      ''
    );
  else
    update auth.users
    set email_confirmed_at = coalesce(email_confirmed_at, now()),
        confirmation_token = coalesce(confirmation_token, ''),
        email_change = coalesce(email_change, ''),
        email_change_token_new = coalesce(email_change_token_new, ''),
        recovery_token = coalesce(recovery_token, ''),
        updated_at = now()
    where id = v_user_id;
  end if;

  if not exists (
    select 1 from auth.identities where user_id = v_user_id and provider = 'email'
  ) then
    insert into auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    )
    values (
      gen_random_uuid(),
      v_user_id,
      v_user_id::text,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', v_clean_email,
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      now(),
      now(),
      now()
    );
  end if;

  insert into public.therapist_profiles (
    id,
    full_name,
    email,
    whatsapp,
    account_role,
    specialty,
    is_verified
  )
  values (
    v_user_id,
    p_full_name,
    v_clean_email,
    p_whatsapp,
    'admin',
    'Administrator Utama Kinetra Physio',
    true
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        account_role = 'admin',
        is_verified = true,
        updated_at = now();

  perform set_config('kinetra.allow_admin_seed', 'false', true);
end;
$$;

revoke all on function public.seed_kinetra_admin_account(uuid, text, text, text, text) from public, anon, authenticated;

select public.seed_kinetra_admin_account(
  'a0000000-0000-4000-8000-000000000001'::uuid,
  'michael.kinetraphysio@gmail.com',
  'Admin Michael',
  '081803435906',
  'kp1$AsXLJBeB1ccvcgoiEDtQkd0WqvaolHAEzFgQz3c3fT4'
);

select public.seed_kinetra_admin_account(
  'a0000000-0000-4000-8000-000000000002'::uuid,
  'tsaniodi.kinetraphysio@gmail.com',
  'Admin Tsaniodi',
  '081803435906',
  'kp1$2N1PwqhdHzIJKAkxRvk1G9nHTJCxsD2E9bc71pCv1AY'
);

create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action_type text not null check (char_length(trim(action_type)) between 2 and 80),
  target_table text default '',
  target_id text default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_security_audit_actor_time
  on public.security_audit_logs(actor_id, action_type, created_at desc);

alter table public.security_audit_logs enable row level security;
revoke all on public.security_audit_logs from anon, authenticated;
grant select on public.security_audit_logs to authenticated;

drop policy if exists "Admin membaca log audit keamanan" on public.security_audit_logs;
create policy "Admin membaca log audit keamanan"
  on public.security_audit_logs for select
  to authenticated
  using (public.is_admin_user());

create or replace function public.write_security_audit_log(
  p_action_type text,
  p_target_table text default '',
  p_target_id text default '',
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.security_audit_logs (actor_id, action_type, target_table, target_id, metadata)
  values (
    auth.uid(),
    left(coalesce(p_action_type, 'unknown'), 80),
    left(coalesce(p_target_table, ''), 80),
    left(coalesce(p_target_id, ''), 120),
    coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;

revoke all on function public.write_security_audit_log(text, text, text, jsonb) from public, anon, authenticated;

create or replace function public.enforce_rpc_rate_limit(
  p_action_type text,
  p_max_calls integer,
  p_window_minutes integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Akses ditolak: Sesi autentikasi diperlukan.';
  end if;

  perform public.enforce_db_rate_limit(
    'rpc:' || coalesce(p_action_type, 'unknown'),
    p_max_calls,
    greatest(60, p_window_minutes * 60)
  );
end;
$$;

revoke all on function public.enforce_rpc_rate_limit(text, integer, integer) from public, anon, authenticated;

create or replace function public.audit_sensitive_data_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'therapist_profiles' and tg_op = 'UPDATE' then
    if new.is_verified is distinct from old.is_verified or new.account_role is distinct from old.account_role then
      perform public.write_security_audit_log(
        'therapist_privilege_or_str_updated',
        'therapist_profiles',
        new.id::text,
        jsonb_build_object(
          'old_verified', old.is_verified,
          'new_verified', new.is_verified,
          'old_role', old.account_role,
          'new_role', new.account_role
        )
      );
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    perform public.write_security_audit_log(
      'clinical_record_deleted',
      tg_table_name,
      old.id::text,
      jsonb_build_object('deleted_at', now())
    );
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_audit_therapist_profiles on public.therapist_profiles;
create trigger trg_audit_therapist_profiles
after update on public.therapist_profiles
for each row execute function public.audit_sensitive_data_changes();

drop trigger if exists trg_audit_bookings_delete on public.bookings;
create trigger trg_audit_bookings_delete
after delete on public.bookings
for each row execute function public.audit_sensitive_data_changes();

drop trigger if exists trg_audit_patients_delete on public.patients;
create trigger trg_audit_patients_delete
after delete on public.patients
for each row execute function public.audit_sensitive_data_changes();

drop trigger if exists trg_audit_medical_records_delete on public.medical_records;
create trigger trg_audit_medical_records_delete
after delete on public.medical_records
for each row execute function public.audit_sensitive_data_changes();

create or replace function public.cascade_delete_auth_user_on_profile_delete()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if coalesce(current_setting('kinetra.allow_admin_seed', true), '') = 'true' then
    return old;
  end if;

  if pg_trigger_depth() > 1 then
    return old;
  end if;

  delete from auth.users where id = old.id;
  return old;
exception
  when others then
    return old;
end;
$$;

drop trigger if exists trg_cascade_delete_auth_therapist on public.therapist_profiles;
create trigger trg_cascade_delete_auth_therapist
after delete on public.therapist_profiles
for each row execute function public.cascade_delete_auth_user_on_profile_delete();

drop trigger if exists trg_cascade_delete_auth_customer on public.customer_profiles;
create trigger trg_cascade_delete_auth_customer
after delete on public.customer_profiles
for each row execute function public.cascade_delete_auth_user_on_profile_delete();

drop trigger if exists trg_rl_l3_therapist_profiles on public.therapist_profiles;
create trigger trg_rl_l3_therapist_profiles
before insert or update or delete on public.therapist_profiles
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_customer_profiles on public.customer_profiles;
create trigger trg_rl_l3_customer_profiles
before insert or update or delete on public.customer_profiles
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_therapist_availability on public.therapist_availability;
create trigger trg_rl_l3_therapist_availability
before insert or update or delete on public.therapist_availability
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_therapist_cvs on public.therapist_cvs;
create trigger trg_rl_l3_therapist_cvs
before insert or update or delete on public.therapist_cvs
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_patients on public.patients;
create trigger trg_rl_l3_patients
before insert or update or delete on public.patients
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_bookings on public.bookings;
create trigger trg_rl_l3_bookings
before insert or update or delete on public.bookings
for each row execute function public.enforce_table_mutation_rate_limit();

drop trigger if exists trg_rl_l3_medical_records on public.medical_records;
create trigger trg_rl_l3_medical_records
before insert or update or delete on public.medical_records
for each row execute function public.enforce_table_mutation_rate_limit();

create or replace function public.admin_reset_therapist_password(
  p_therapist_id uuid,
  p_derived_password text
)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Akses ditolak: Hanya Administrator yang diizinkan mengganti kata sandi akun terapis.';
  end if;

  perform public.enforce_rpc_rate_limit('admin_reset_therapist_password', 15, 15);

  if p_derived_password is null
     or p_derived_password not like 'kp1$%'
     or char_length(p_derived_password) not between 40 and 100 then
    raise exception 'Format hash kata sandi tidak valid.';
  end if;

  if not exists (
    select 1
    from public.therapist_profiles
    where id = p_therapist_id
      and account_role = 'therapist'
  ) then
    raise exception 'Akun mitra terapis tidak ditemukan.';
  end if;

  update auth.users
  set encrypted_password = crypt(p_derived_password, gen_salt('bf', 12)),
      updated_at = now()
  where id = p_therapist_id;

  perform public.write_security_audit_log(
    'admin_reset_therapist_password',
    'auth.users',
    p_therapist_id::text,
    '{}'::jsonb
  );
end;
$$;

revoke all on function public.admin_reset_therapist_password(uuid, text) from public, anon;
grant execute on function public.admin_reset_therapist_password(uuid, text) to authenticated;

create or replace function public.admin_list_therapists_mfa_status()
returns table (user_id uuid, has_totp boolean)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Akses ditolak: Khusus Administrator.';
  end if;

  return query
  select
    tp.id as user_id,
    exists (
      select 1
      from auth.mfa_factors mf
      where mf.user_id = tp.id
        and mf.status = 'verified'
    ) as has_totp
  from public.therapist_profiles tp
  where tp.account_role = 'therapist';
end;
$$;

revoke all on function public.admin_list_therapists_mfa_status() from public, anon;
grant execute on function public.admin_list_therapists_mfa_status() to authenticated;

create or replace function public.admin_reset_therapist_mfa(p_therapist_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Akses ditolak: Hanya Administrator yang diizinkan mereset 2FA terapis.';
  end if;

  perform public.enforce_rpc_rate_limit('admin_reset_therapist_mfa', 10, 15);

  delete from auth.mfa_factors
  where user_id = p_therapist_id;

  perform public.write_security_audit_log(
    'admin_reset_therapist_mfa',
    'auth.mfa_factors',
    p_therapist_id::text,
    '{}'::jsonb
  );
end;
$$;

revoke all on function public.admin_reset_therapist_mfa(uuid) from public, anon;
grant execute on function public.admin_reset_therapist_mfa(uuid) to authenticated;

create or replace function public.sync_customer_records_by_whatsapp()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wa_tail text;
begin
  if not public.is_customer_user() then
    return;
  end if;

  perform public.enforce_db_rate_limit('rpc:sync_customer_wa', 30, 60);

  select right(regexp_replace(cp.whatsapp, '[^0-9]', '', 'g'), 9)
  into v_wa_tail
  from public.customer_profiles cp
  where cp.id = auth.uid();

  if v_wa_tail is not null
     and char_length(v_wa_tail) = 9
     and v_wa_tail not in (
       '800000000', '000000000', '111111111', '222222222', '333333333',
       '444444444', '555555555', '666666666', '777777777', '888888888', '999999999'
     ) then
    update public.bookings
    set customer_id = auth.uid(),
        updated_at = now()
    where customer_id is null
      and right(regexp_replace(coalesce(patient_whatsapp, ''), '[^0-9]', '', 'g'), 9) = v_wa_tail;

    update public.patients
    set customer_id = auth.uid(),
        updated_at = now()
    where customer_id is null
      and right(regexp_replace(coalesce(whatsapp, ''), '[^0-9]', '', 'g'), 9) = v_wa_tail;
  end if;
end;
$$;

revoke all on function public.sync_customer_records_by_whatsapp() from public, anon;
grant execute on function public.sync_customer_records_by_whatsapp() to authenticated;

drop function if exists public.customer_reset_own_password(text, text);

create or replace function public.customer_reset_own_password(
  p_derived_password text
)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
begin
  if auth.uid() is null or not public.is_customer_user() then
    raise exception 'Akses ditolak: Hanya akun pelanggan yang sedang login yang dapat mengganti kata sandi.';
  end if;

  perform public.enforce_rpc_rate_limit('customer_reset_own_password', 5, 30);

  if p_derived_password is null
     or p_derived_password not like 'kp1$%'
     or char_length(p_derived_password) not between 40 and 100 then
    raise exception 'Format enkripsi kata sandi baru tidak valid.';
  end if;

  update auth.users
  set encrypted_password = crypt(p_derived_password, gen_salt('bf', 12)),
      updated_at = now()
  where id = auth.uid();

  perform public.write_security_audit_log(
    'customer_reset_own_password',
    'auth.users',
    auth.uid()::text,
    '{}'::jsonb
  );
end;
$$;

revoke all on function public.customer_reset_own_password(text) from public, anon;
grant execute on function public.customer_reset_own_password(text) to authenticated;

alter table public.therapist_profiles replica identity full;
alter table public.customer_profiles replica identity full;
alter table public.therapist_availability replica identity full;
alter table public.therapist_cvs replica identity full;
alter table public.patients replica identity full;
alter table public.bookings replica identity full;
alter table public.medical_records replica identity full;

do $$
declare
  v_tbl text;
  v_tables text[] := array[
    'therapist_profiles',
    'customer_profiles',
    'therapist_availability',
    'therapist_cvs',
    'patients',
    'bookings',
    'medical_records'
  ];
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_tbl in array v_tables loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_tbl);
      end if;
    end loop;
  end if;
end;
$$;
