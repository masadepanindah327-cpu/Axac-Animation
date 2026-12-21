// Dua nilai Supabase di bawah mengaktifkan database. Kosongkan keduanya untuk mode lokal (data cuma di browser).
// Anon key memang boleh terlihat publik; keamanan diatur lewat aturan RLS di supabase.sql.
window.AXAC_CONFIG = {
  supabaseUrl: "https://hogyqbfwrfnwhrvodqky.supabase.co",
  supabaseKey: "sb_publishable_KDYmK0Pl-Ou6Qwhv9LGFNw_4JWKIc3N",
  // Domain email di belakang layar untuk akun username (penonton tidak melihatnya).
  chatEmailDomain: "axacchat.app",
  // Teks status di tab Request. Ubah kapan saja.
  statusText: "Bagian 3 lagi dikerjakan. Komentar yang telat atau belum masuk, komen lagi di video berikutnya.",
  // Isi kalau tanggal rilis sudah pasti, contoh: "Rilis Sabtu malam". Kosong = tidak ditampilkan.
  rilisText: ""
};
