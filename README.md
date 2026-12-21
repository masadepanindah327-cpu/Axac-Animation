# Axac Animation

Web statis (HTML, CSS, JS biasa) berisi tiga tab: Request penghuni, Chat Global, dan Chat Admin. Tidak ada proses build.

## Pasang ke GitHub dan Vercel

1. Buka repo `Axac-Animation` di GitHub, klik **Add file > Upload files**, lalu seret semua isi folder ini (`index.html`, `css`, `js`, `supabase.sql`, `README.md`). Klik **Commit changes**.
2. Buka vercel.com, **Add New > Project**, pilih repo `Axac-Animation`, lalu **Deploy**. Framework pilih **Other**, kolom lain biarkan kosong.
3. Setiap kali lu commit perubahan di GitHub, Vercel deploy ulang sendiri.

## Aktifkan database (supaya chat dan request dibaca semua orang)

Tanpa langkah ini web jalan dalam mode lokal: data cuma tersimpan di browser masing-masing dan ada pemberitahuan di halaman.

1. Buat akun dan project gratis di supabase.com.
2. Buka **SQL Editor**, paste isi `supabase.sql`, klik **Run**.
3. Buka **Project Settings > API**. Salin **Project URL** dan **anon public key** ke `js/config.js`, lalu commit.

## Sehari-hari

- Ubah teks status di tab Request: edit `statusText` dan `rilisText` di `js/config.js`.
- Ubah status request: Supabase **Table Editor > requests**, edit kolom `status` (`menunggu`, `masuk`, `ditunda`) dan kolom `video` (misalnya `Bagian 4`).
- Balas chat admin: Table Editor > `messages`, tambah baris dengan `room` = `admin`, `thread` = kode dari pesan pengunjung tadi, `is_admin` = true. Panel admin yang lebih enak belum dibuat.
- Moderasi chat global: hapus baris di `messages`.

## Karakter

Axac digambar langsung dari kode lewat engine canvas di `js/lib.js`, `js/chars.js`, `js/axac.js`, dan `js/axac_poses.js`, jadi tidak ada file gambar. Pose baru ditambah di `js/axac_poses.js` (tiga pose tambahan: `ngetik`, `pede`, `ngacung`), lalu dipanggil di `POSE` pada `js/app.js`. Font judul Poppins dimuat dari Google Fonts.

## Batas yang perlu lu tahu

- Pembatas kirim 3 detik dan batas panjang pesan hanya di browser dan di aturan database. Belum ada perlindungan spam yang serius.
- Kode chat admin tersimpan di browser pengunjung. Ganti HP atau hapus data browser berarti percakapan lamanya tidak terbuka lagi.

## Suara, musik, animasi

- Efek suara dan musik loop dibuat langsung di browser lewat WebAudio, jadi tidak ada file audio dan tidak ada masalah hak cipta. Default mati. Pengunjung menyalakannya lewat tombol **Suara** dan **Musik** di header.
- Animasi: masuk bertahap, scroll reveal, transisi antar tab, huruf judul bergerak, skeleton loading, tombol loading, toast, ripple klik, confetti saat request terkirim, maskot memantul. Semua mati otomatis kalau perangkat memakai "kurangi gerakan".
- Ubah durasi dan easing di token `--dur-s`, `--dur-m`, `--ease-out` di `css/style.css`.
