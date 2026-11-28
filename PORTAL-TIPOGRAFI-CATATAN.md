# Koreksi lingkup: huruf dan ikon, bukan background

Pemilik memperjelas referensi pada 28 November 2026: yang diinginkan ialah
karakter huruf/nama dan ikon hijau–emas, bukan perubahan background tambahan.
Patokan background yang dipertahankan adalah rilis `90693f3`.

## Implementasi

- `kit/v2/lettering.css` memberi isi jade/teal mengilap dan tepian emas pada
  huruf judul/nama yang relevan. Gradasi CSS hanya di-clip ke bentuk huruf.
  Teks kecil tetap sederhana. Ikon pada permukaan emas memakai hijau lebih gelap.
- `kit/v2/lettering.js` mempertahankan siluet ikon SVG dan menambahkan garis
  emas non-interaktif. Glyph Unicode menu yang dikenal diganti SVG konsisten;
  tombol, label aksesibel, dan handler aslinya dipertahankan.
- Menu game opt-in v2 mendapat material ikon yang sama. Nama HTML serta teks
  SVG pada logo menu diolah tanpa merasterkan atau mengganti sampul. Pembungkus
  huruf memakai elemen inline netral agar tidak berbenturan dengan CSS lama
  seperti `h1 span` dan `.letters i`. Judul hasil pertandingan bukan target.
- Warna bidak/papan/penanda aman/bahaya, canvas, bitmap, aturan, simpanan, serta
  background halaman/panel/tombol tidak diubah. `portal-theme.css`, manifest,
  katalog, dan file gambar tetap sama dengan patokan di atas.
- Cache v8 mencakup dua aset huruf/ikon. Jalur upgrade yang sudah diuji tetap
  mempertahankan game tersimpan dan memblokir game yang diturunkan pemilik.

## Pemeriksaan

`node scripts/uji-lettering.cjs` membandingkan halaman yang sama dengan adapter
diblokir dan diaktifkan: background/surface dan ukuran layout dibandingkan,
semua 14 menu game lama diperiksa, begitu pula viewport portal 320/393/1440 px,
mode forced-colors, duplikasi ikon, overflow dan exception. Screenshot dilihat
langsung; ini bukan klaim sertifikasi desain atau aksesibilitas universal.
Pemeriksaan ink-only lulus 88 butir pada 14 menu. Tambahan 24 kombinasi tinta
ikon gelap/latar tombol lama memberi minimum 3,10:1; teks tombol pada tiga
titik gradasi emas lama minimum 4,85:1. Uji tema 95 butir/32 tampilan, alur
portal 29 butir, serta dialog bertingkat 33 butir juga lulus.

Regresi tambahan mencakup alur portal, keyboard/dialog, Settings → Report,
kontras tinta tombol, cache offline, serta pemeriksaan gambar/logo asli.
Pengujian dialog native memakai klik browser sesungguhnya, bukan klik eval-only
tanpa aktivasi pengguna. Port browser uji dipilih dengan `DEHAYUK_CDP_PORT`;
browser dan penyimpanan konteks uji terpisah dari sesi pemilik.

Tidak ada perubahan pada DNS/hosting, backend, atau proyek CBS/Combest. Batasan
game 3D, backend online dan pemeriksa lama tetap mengikuti `experience-release.json`.
