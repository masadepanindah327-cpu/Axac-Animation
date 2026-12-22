-- SUDAH dijalankan di proyek hogyqbfwrfnwhrvodqky. Disimpan di sini sebagai catatan; jangan jalankan dua kali.
-- Jalankan sekali di Supabase: SQL Editor > New query > paste > Run.
create table if not exists requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  username text not null check (char_length(username) between 1 and 40),
  char_name text check (char_name is null or char_length(char_name) <= 40),
  wish text not null check (char_length(wish) between 1 and 140),
  status text not null default 'menunggu' check (status in ('menunggu','masuk','ditunda')),
  video text
);
create table if not exists messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  room text not null check (room in ('global','admin')),
  thread text,
  name text not null check (char_length(name) between 1 and 24),
  body text not null check (char_length(body) between 1 and 500),
  is_admin boolean not null default false
);
alter table requests enable row level security;
alter table messages enable row level security;

-- Hak akses tabel untuk anon (RLS di bawah yang membatasi barisnya).
grant usage on schema public to anon;
grant select, insert on requests to anon;
grant select, insert on messages to anon;

-- Pengunjung (anon): baca semua request, kirim request baru berstatus 'menunggu'.
create policy "baca request" on requests for select to anon using (true);
create policy "kirim request" on requests for insert to anon
  with check (status = 'menunggu' and video is null);

-- Chat global boleh dibaca semua. Chat admin TIDAK bisa dibaca langsung lewat tabel.
create policy "baca chat global" on messages for select to anon using (room = 'global');
create policy "kirim pesan" on messages for insert to anon
  with check (is_admin = false and ((room = 'global' and thread is null) or (room = 'admin' and thread is not null and char_length(thread) = 24)));

-- Pengunjung membaca percakapan admin miliknya lewat kode thread (acak, tersimpan di browser).
create or replace function admin_thread(t text)
returns table(name text, body text, created_at timestamptz, is_admin boolean)
language sql security definer set search_path = public as $$
  select name, body, created_at, is_admin from messages
  where room = 'admin' and thread = t and char_length(t) = 24
  order by created_at asc limit 100
$$;
revoke all on function admin_thread(text) from public;
grant execute on function admin_thread(text) to anon;
-- Admin membaca dan membalas lewat Table Editor: tambah baris room='admin', thread=<kode>, is_admin=true.
-- Mengubah status request: edit kolom status (menunggu / masuk / ditunda) dan video di Table Editor.

-- ===== Tahap 2 (sudah dijalankan): akun username + password dan chat pribadi =====
-- Tabel profiles (trigger on_auth_user_created), dm, fungsi is_admin(), username_free(), admin_inbox().
-- Chat admin lama (messages.room='admin', admin_thread, kolom thread) dihapus.
-- Aturan: penonton hanya membaca/mengirim di percakapannya sendiri; hanya profil dengan is_admin=true
-- yang melihat semua percakapan dan membalas. Jadikan admin lewat SQL setelah daftar:
--   update public.profiles set is_admin = true where username = 'axacown';

-- ===== Tahap 3 (sudah dijalankan): admin, peran member, alat admin =====
-- axacown dijadikan admin. profiles.role dihitung otomatis: 'admin' atau 'member'.
-- Username yang menyerupai admin (admin, owner, axac*admin/own, dll) dipesan lewat is_reserved_username().
-- Admin boleh menghapus baris messages dan requests (moderasi) dan mengubah status/video request.

-- ===== Tahap 4 (sudah dijalankan): wajib login untuk request dan chat global =====
-- Username mengikuti pola nama TikTok: huruf kecil, angka, _ dan titik, 2-24 karakter (tidak diawali/diakhiri titik).
-- requests dan messages punya kolom user_id. Trigger stamp_owner() mengisi user_id, username/name, dan is_admin
-- dari akun yang login, jadi nama tidak bisa dipalsukan. Pengunjung tanpa login tidak bisa menulis.

-- ===== Tahap 5 (sudah dijalankan): batas kirim dan kunci fungsi =====
-- rate_limit() + trigger zz_rate_requests/zz_rate_messages/zz_rate_dm (admin dikecualikan).
-- EXECUTE is_admin() dicabut dari anon; rls_auto_enable() dikunci dari anon dan authenticated.

-- ===== Tahap 6 (sudah dijalankan): isi awal penghuni, tambah penghuni oleh admin, anti peniru =====
-- 21 penghuni dari komentar video (bagian 2 = masuk, bagian 3 = menunggu) dimasukkan ke requests.
-- stamp_owner(): admin boleh mengisi username sendiri (nama dari komentar TikTok); non-admin selalu memakai nama akunnya.
-- is_reserved_username(): nama peniru admin ikut diblokir termasuk pengganti angka (axac0wn, 4dmin).

-- ===== Tahap 7 (sudah dijalankan): blokir, pengaturan situs, statistik, reset password =====
-- profiles.banned/banned_reason/banned_at; site_settings (status_text, rilis_text, chat_locked, dibaca publik, diubah admin).
-- Fungsi admin_ban, admin_unban, admin_reset_password, admin_stats (semua memeriksa is_admin di dalamnya), chat_open().
-- stamp_owner() menolak akun diblokir; rate_limit() sudah diperbaiki (cek kolom from_admin hanya untuk tabel dm).
-- Akun yang diblokir juga diberi auth.users.banned_until sehingga tidak bisa masuk dan sesinya dihapus.
