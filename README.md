# Axac Animation

Web statis (HTML, CSS, JS biasa) tanpa proses build. Halaman: `index.html` (Request, Chat Global, pintu Chat Admin) dan `chat.html` (daftar, masuk, chat pribadi, alat admin).

## Pasang

1. Upload semua isi folder ini ke repo GitHub (`index.html`, `chat.html`, `css`, `js`, `supabase.sql`, `README.md`).
2. Di Vercel: **Add New > Project**, pilih repo, **Deploy**. Framework pilih **Other**. Setiap commit baru ke GitHub otomatis dideploy ulang.

## Akun

- Request dan chat global wajib login. Username akun dibuat sama dengan nama TikTok (huruf kecil, angka, `_` dan titik, 2 sampai 24 karakter). Nama di request dan chat diisi otomatis dari akun, tidak bisa dipalsukan.
- Akun baru otomatis jadi **member**. Admin satu-satunya: `axacown`. Username yang menyerupai admin dipesan dan tidak bisa dipakai orang lain.
- Di Supabase, **Authentication > Sign In / Providers > Email > Confirm email** harus mati. Login pakai username, jadi email di belakang layar hanya formalitas (`username@axacchat.app`).
- Lupa password: admin mereset dari Supabase **Authentication > Users**.
- Jadikan akun lain admin: `update public.profiles set is_admin = true where username = '...';`

## Alat admin (login sebagai admin di `/chat.html`)

- **Inbox**: lihat penonton yang chat, balas.
- **Request**: ubah status (menunggu, masuk, ditunda), isi video, hapus. Ada form **Tambah penghuni** untuk memasukkan nama dari komentar TikTok yang belum punya akun.
- **Chat global**: hapus pesan.
- **Anggota**: cari akun, **Blokir** (dengan alasan, dua langkah), **Buka blokir**, **Reset password** (lu kasih password baru ke orangnya). Admin tidak bisa diblokir dari sini.
- **Ringkasan**: jumlah anggota, request per status, chat 24 jam, percakapan yang perlu dibalas.
- **Pengumuman**: ubah teks status dan info rilis di beranda tanpa deploy ulang, dan **kunci chat global** saat ramai.
- Tiap aksi punya animasi dan suara sendiri (blokir: palu dan getar layar). Member bisa ganti password sendiri lewat **Ganti password**.
- Teks status di beranda sekarang dibaca dari database (tab **Pengumuman**); `statusText` di `js/config.js` hanya cadangan.

## Perumahan di beranda

Canvas di bagian atas beranda (`js/scene.js`) menggambar satu rumah untuk tiap penghuni, datanya dari tabel `requests`. Status "masuk video" = rumah lebih besar dengan bendera. Permintaan yang menyebut "kolam" mendapat kolam renang. Kalau belum ada request, yang tampil lahan kosong.

## Lagu

- Pemutar di header memutar 6 lagu Kevin MacLeod (incompetech.com, lisensi Creative Commons Attribution 4.0). Kredit wajib ada dan sudah dicantumkan di footer.
- Urutan sumber: file di folder `audio/` (lihat `audio/README.txt`), lalu langsung dari incompetech.com, lalu musik sintesis bawaan.
- Taruh file MP3-nya di `audio/` kalau mau berat dan cepat: tiap lagu beberapa MB, dan file itu hanya diunduh saat pengunjung menyalakan musik.

## Keamanan

- `vercel.json` memasang header keamanan (CSP, anti-iframe, nosniff, HSTS). Kalau menambah layanan luar (font, skrip, lagu dari situs lain), tambahkan domainnya ke CSP di file itu.
- Di Supabase: batas kirim di server (maks 3 pesan per 10 detik, 40 per 10 menit, 5 request per jam per akun, admin dikecualikan), kunci fungsi, dan aturan RLS. Detail di `supabase.sql`.
- Yang hanya bisa diatur di dashboard Supabase: **Authentication > Attack Protection** (CAPTCHA untuk pendaftaran) dan **Password security** (blokir password bocor, butuh paket Pro).

## Karakter, suara, animasi

- Axac digambar dari kode lewat engine canvas (`js/lib.js`, `js/chars.js`, `js/axac.js`, `js/axac_poses.js`), tanpa file gambar. Pose baru ditambah di `js/axac_poses.js`.
- Efek suara disintesis di browser (`js/fx.js`), termasuk klik mouse ala ASMR (tekan dan lepas beda bunyi, nada sedikit acak). Default mati; pengunjung menyalakannya lewat tombol **Suara** di header.
- Animasi mati otomatis di perangkat yang memakai "kurangi gerakan".

## Database

`supabase.sql` adalah catatan semua perubahan yang sudah dijalankan di proyek Supabase. Jangan dijalankan dua kali.

## Batas yang perlu diketahui

- Username TikTok tidak diverifikasi: siapa cepat dia dapat. Kalau ada yang memakai nama orang lain, hapus atau ubah akunnya di Supabase **Authentication > Users**.
- Pembatas kirim 3 detik hanya di browser. Belum ada perlindungan spam yang serius.
