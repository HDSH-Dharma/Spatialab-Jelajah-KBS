-- ============================================================
-- Jelajah KBS · skema Supabase (Postgres)
-- Satu project bisa melayani banyak destinasi (kolom destination_id).
-- Data publik (zona, satwa, status, jadwal, pengumuman) bisa dibaca siapa saja.
-- Perubahan operasional hanya oleh akun ber-role 'pengelola' untuk destinasinya.
-- ============================================================

-- ---------- destinasi & profil ----------
create table if not exists public.destinations (
  id          text primary key,
  name        text not null,
  plan        text not null default 'standard' check (plan in ('basic', 'standard', 'premium')),
  max_points  int  not null default 100,
  data_as_of  text,
  tickets     jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  email          text,
  name           text not null default '',
  role           text not null default 'pengunjung' check (role in ('pengunjung', 'pengelola')),
  destination_id text references public.destinations (id) on delete set null,
  created_at     timestamptz not null default now()
);

-- ---------- konten destinasi ----------
create table if not exists public.zones (
  destination_id text not null references public.destinations (id) on delete cascade,
  id             text not null,
  name           text not null,
  short_name     text,
  cat            text not null check (cat in ('satwa', 'wahana', 'layanan', 'staf')),
  icon           text,
  price          text,
  status         text not null default 'buka' check (status in ('buka', 'cek', 'tutup')),
  dwell          int  not null default 0,
  tags           text[] not null default '{}',
  description    text,
  tips           text,
  pos            double precision[] not null,
  verified       boolean not null default false,
  plan           jsonb not null default '{}'::jsonb, -- atribut perencana itinerary (usia, kategori, akses); lihat src/data.js
  updated_at     timestamptz not null default now(),
  primary key (destination_id, id)
);

create table if not exists public.pois (
  destination_id text not null references public.destinations (id) on delete cascade,
  id             text not null,
  name           text not null,
  type           text not null,
  pos            double precision[] not null,
  verified       boolean not null default false,
  updated_at     timestamptz not null default now(),
  primary key (destination_id, id)
);

create table if not exists public.animals (
  destination_id text not null references public.destinations (id) on delete cascade,
  id             text not null,
  name           text not null,
  name_en        text,
  latin          text,
  iucn           text,
  zone_id        text,
  fact           text,
  updated_at     timestamptz not null default now(),
  primary key (destination_id, id)
);

create table if not exists public.qr_points (
  destination_id text not null references public.destinations (id) on delete cascade,
  id             text not null,
  name           text not null,
  hint           text,
  pos            double precision[] not null,
  primary key (destination_id, id)
);

create table if not exists public.schedules (
  id             bigint generated always as identity primary key,
  destination_id text not null references public.destinations (id) on delete cascade,
  t              time not null,
  dur            int  not null default 20,
  title          text not null,
  zone_id        text,
  note           text not null default '',
  created_at     timestamptz not null default now()
);
create index if not exists schedules_dest_t on public.schedules (destination_id, t);

-- ---------- status operasional (diubah pengelola, tampil realtime) ----------
-- key: 'z:<zona>' | 'p:<fasilitas>' | 'e:<jalur>'
create table if not exists public.item_status (
  destination_id text not null references public.destinations (id) on delete cascade,
  key            text not null check (key ~ '^[zpe]:[a-z0-9-]+$'),
  closed         boolean not null default false,
  verified       boolean,
  updated_at     timestamptz not null default now(),
  updated_by     uuid default auth.uid() references auth.users (id) on delete set null,
  primary key (destination_id, key)
);

create table if not exists public.announcements (
  id             bigint generated always as identity primary key,
  destination_id text not null references public.destinations (id) on delete cascade,
  text           text not null check (char_length(text) between 1 and 300),
  level          text not null default 'info' check (level in ('info', 'penting')),
  auto           boolean not null default false,
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id) on delete set null
);
create index if not exists announcements_dest_created on public.announcements (destination_id, created_at desc);

create table if not exists public.change_log (
  id             bigint generated always as identity primary key,
  destination_id text not null references public.destinations (id) on delete cascade,
  what           text not null check (char_length(what) <= 300),
  who_name       text,
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid() references auth.users (id) on delete set null
);
create index if not exists change_log_dest_created on public.change_log (destination_id, created_at desc);

-- ---------- data milik pengunjung ----------
create table if not exists public.favorites (
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination_id text not null references public.destinations (id) on delete cascade,
  item_key       text not null,
  created_at     timestamptz not null default now(),
  primary key (user_id, destination_id, item_key)
);

create table if not exists public.passport_stamps (
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination_id text not null references public.destinations (id) on delete cascade,
  animal_id      text not null,
  created_at     timestamptz not null default now(),
  primary key (user_id, destination_id, animal_id)
);

create table if not exists public.visit_plans (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  destination_id text not null references public.destinations (id) on delete cascade,
  title          text not null,
  stops          text[] not null,
  saved_label    text,
  created_at     timestamptz not null default now()
);
create index if not exists visit_plans_user on public.visit_plans (user_id, destination_id, created_at desc);

-- ---------- analitik (Key Metric lean canvas) ----------
create table if not exists public.qr_scans (
  id             bigint generated always as identity primary key,
  destination_id text not null references public.destinations (id) on delete cascade,
  qr_id          text not null,
  source         text not null default 'url' check (source in ('url', 'menu')),
  user_id        uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now()
);
create index if not exists qr_scans_dest_created on public.qr_scans (destination_id, created_at);

create table if not exists public.surveys (
  id             bigint generated always as identity primary key,
  destination_id text not null references public.destinations (id) on delete cascade,
  user_id        uuid default auth.uid() references auth.users (id) on delete set null,
  rating         smallint not null check (rating between 1 and 5),
  comment        text check (char_length(comment) <= 500),
  created_at     timestamptz not null default now()
);

-- kuota harian Kobi (hanya diakses edge function lewat service role)
create table if not exists public.kobi_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  count   int  not null default 0,
  primary key (user_id, day)
);
