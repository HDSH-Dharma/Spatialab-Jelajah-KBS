-- Tingkat keramaian per zona.
-- Diisi pengelola lewat Konsol → Keramaian, dibaca semua pengunjung (realtime, karena item_status sudah ada di publikasi supabase_realtime).
-- Aturan akses tidak berubah: policy "baca publik" (semua boleh baca) dan "pengelola ubah" (hanya pengelola destinasi) pada item_status.
alter table public.item_status add column if not exists crowd smallint check (crowd between 0 and 3);
alter table public.item_status add column if not exists crowd_at timestamptz;
comment on column public.item_status.crowd is '0 sepi, 1 sedang, 2 ramai, 3 padat; null = belum ada laporan. Aplikasi menyembunyikan laporan yang lebih tua dari 3 jam.';
comment on column public.item_status.crowd_at is 'Waktu laporan keramaian terakhir';
