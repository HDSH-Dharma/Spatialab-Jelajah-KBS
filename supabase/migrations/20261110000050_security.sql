-- ============================================================
-- Jelajah KBS · fungsi, hak akses (GRANT/REVOKE), Row Level Security, realtime
-- Lanjutan dari 20261110000000_init.sql (tabel harus sudah ada).
-- ============================================================

-- ============================================================
-- Fungsi bantu
-- ============================================================
create or replace function public.is_manager(dest text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'pengelola' and (destination_id = dest or destination_id is null)
  );
$$;

-- profil otomatis setiap ada akun baru (role default: pengunjung)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- jadikan sebuah akun pengelola destinasi (jalankan dari SQL Editor / service role)
create or replace function public.promote_to_manager(user_email text, dest text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set role = 'pengelola', destination_id = dest where lower(email) = lower(user_email);
  if not found then raise exception 'Akun % belum terdaftar', user_email; end if;
end;
$$;

-- ganti seluruh jadwal destinasi sekaligus (dipakai konsol pengelola)
create or replace function public.replace_schedule(dest text, items jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager(dest) then raise exception 'Hanya pengelola' using errcode = '42501'; end if;
  delete from public.schedules where destination_id = dest;
  insert into public.schedules (destination_id, t, dur, title, zone_id, note)
  select dest, (i ->> 't')::time, coalesce((i ->> 'dur')::int, 20), left(coalesce(i ->> 'title', 'Acara'), 120), i ->> 'zone', left(coalesce(i ->> 'note', ''), 200)
  from jsonb_array_elements(items) as i;
end;
$$;

-- angka dasbor pengelola: akses QR per hari, titik terpopuler, rata-rata survei
create or replace function public.dashboard_stats(dest text, days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  since date := (now() at time zone 'Asia/Jakarta')::date - (days - 1);
  since_ts timestamptz := since::timestamp at time zone 'Asia/Jakarta';
  result jsonb;
begin
  if not public.is_manager(dest) then raise exception 'Hanya pengelola' using errcode = '42501'; end if;
  select jsonb_build_object(
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object('d', g.day::text, 'v', coalesce(c.n, 0)) order by g.day), '[]'::jsonb)
      from (select gs::date as day from generate_series(since::timestamp, (now() at time zone 'Asia/Jakarta')::date::timestamp, interval '1 day') as gs) g
      left join (
        select (created_at at time zone 'Asia/Jakarta')::date as day, count(*) as n
        from public.qr_scans where destination_id = dest and created_at >= since_ts
        group by 1
      ) c on c.day = g.day
    ),
    'top', (
      select coalesce(jsonb_agg(jsonb_build_object('qr', qr_id, 'v', n) order by n desc), '[]'::jsonb)
      from (select qr_id, count(*) as n from public.qr_scans where destination_id = dest and created_at >= since_ts group by qr_id order by n desc limit 5) t
    ),
    'survey', (select jsonb_build_object('avg', round(avg(rating)::numeric, 1), 'n', count(*)) from public.surveys where destination_id = dest)
  ) into result;
  return result;
end;
$$;

-- kuota Kobi: +1 untuk hari ini (WIB), kembalikan true bila masih di bawah batas
create or replace function public.kobi_hit(uid uuid, lim int)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.kobi_usage as k (user_id, day, count)
  values (uid, (now() at time zone 'Asia/Jakarta')::date, 1)
  on conflict (user_id, day) do update set count = k.count + 1
  returning k.count into n;
  return n <= lim;
end;
$$;

revoke execute on function public.promote_to_manager(text, text) from public, anon, authenticated;
revoke execute on function public.kobi_hit(uuid, int) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
-- fungsi khusus akun yang login (pengelola diperiksa di dalam fungsi)
revoke execute on function public.is_manager(text) from public, anon;
revoke execute on function public.dashboard_stats(text, int) from public, anon;
revoke execute on function public.replace_schedule(text, jsonb) from public, anon;
grant execute on function public.is_manager(text) to authenticated, service_role;
grant execute on function public.dashboard_stats(text, int) to authenticated, service_role;
grant execute on function public.replace_schedule(text, jsonb) to authenticated, service_role;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.destinations    enable row level security;
alter table public.profiles        enable row level security;
alter table public.zones           enable row level security;
alter table public.pois            enable row level security;
alter table public.animals         enable row level security;
alter table public.qr_points       enable row level security;
alter table public.schedules       enable row level security;
alter table public.item_status     enable row level security;
alter table public.announcements   enable row level security;
alter table public.change_log      enable row level security;
alter table public.favorites       enable row level security;
alter table public.passport_stamps enable row level security;
alter table public.visit_plans     enable row level security;
alter table public.qr_scans        enable row level security;
alter table public.surveys         enable row level security;
alter table public.kobi_usage      enable row level security;

-- konten publik: semua orang boleh baca
create policy "baca publik" on public.destinations  for select using (true);
create policy "baca publik" on public.zones         for select using (true);
create policy "baca publik" on public.pois          for select using (true);
create policy "baca publik" on public.animals       for select using (true);
create policy "baca publik" on public.qr_points     for select using (true);
create policy "baca publik" on public.schedules     for select using (true);
create policy "baca publik" on public.item_status   for select using (true);
create policy "baca publik" on public.announcements for select using (true);

-- pengelola mengubah konten & status destinasinya
create policy "pengelola ubah" on public.zones         for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola ubah" on public.pois          for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola ubah" on public.animals       for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola ubah" on public.qr_points     for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola ubah" on public.schedules     for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola ubah" on public.item_status   for all to authenticated using (public.is_manager(destination_id)) with check (public.is_manager(destination_id));
create policy "pengelola kirim" on public.announcements for insert to authenticated with check (public.is_manager(destination_id));
create policy "pengelola hapus" on public.announcements for delete to authenticated using (public.is_manager(destination_id));
create policy "pengelola baca"  on public.change_log    for select to authenticated using (public.is_manager(destination_id));
create policy "pengelola tulis" on public.change_log    for insert to authenticated with check (public.is_manager(destination_id));

-- profil: hanya milik sendiri; kolom yang boleh diubah dibatasi lewat GRANT di bawah
create policy "profil sendiri" on public.profiles for select to authenticated using (id = auth.uid());
create policy "ubah profil sendiri" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name) on public.profiles to authenticated;

-- data pribadi pengunjung
create policy "milik sendiri" on public.favorites       for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "milik sendiri" on public.passport_stamps for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "milik sendiri" on public.visit_plans     for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- analitik: siapa pun boleh mencatat, hanya pengelola yang membaca
create policy "catat scan" on public.qr_scans for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
create policy "pengelola baca" on public.qr_scans for select to authenticated using (public.is_manager(destination_id));
create policy "isi survei" on public.surveys for insert to authenticated with check (user_id = auth.uid());
create policy "baca survei" on public.surveys for select to authenticated using (user_id = auth.uid() or public.is_manager(destination_id));
-- kobi_usage: tanpa policy = tertutup untuk anon/authenticated (service role tetap bisa)

-- ============================================================
-- Realtime: perubahan status, pengumuman, dan jadwal langsung sampai ke pengunjung
-- ============================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.item_status;   exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.announcements; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.schedules;     exception when duplicate_object then null; end;
  end if;
end $$;
