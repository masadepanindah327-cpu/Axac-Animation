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
grant execute on function admin_thread(text) to anon;
-- Admin membaca dan membalas lewat Table Editor: tambah baris room='admin', thread=<kode>, is_admin=true.
-- Mengubah status request: edit kolom status (menunggu / masuk / ditunda) dan video di Table Editor.
