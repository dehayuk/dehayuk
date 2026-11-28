# Tema portal Dehayuk · 28 November 2026

Permintaan pemilik: gunakan pola warna emas dan hijau teal/emerald dari referensi,
tanpa mengganti sampul game. Perbaiki sampul pada riwayat dan ringkas tombol instalasi.

## Perubahan

- `portal-theme.css` adalah lapisan visual portal setelah `portal-experience.css`.
  Dasar emerald gelap `#041b1c`, panel teal, teks ivory `#faf6e9`, dan aksen emas
  champagne `#edce83`. Gradasi emas dipakai untuk aksi utama, bukan semua teks.
- Warna konsisten pada navigasi desktop/HP, pencarian, kategori, favorit, offline,
  dialog instalasi, toolbar/bantuan pemain, dan halaman privasi. Gambar referensi
  tidak dipakai sebagai latar; tidak ada watermark atau foto referensi yang disalin.
- “Terakhir dimainkan” sekarang memakai sampul versi katalog yang sama dengan
  daftar utama. Sebelumnya ia sengaja memilih ikon persegi; ikon Taman lama inilah
  yang terlihat pada laporan pemilik. Riwayat tidak dihapus atau diubah formatnya.
- Tombol instalasi atas hanya ikon, target 44×44 px, dengan nama aksesibel
  “Pasang aplikasi Dehayuk” dan tooltip. Alur native/fallback dan aturan sembunyi
  pada mode standalone tetap menggunakan `pwa.js` yang sama.
- Cache `dehayuk-v7` memasukkan tema beralamat versi eksplisit. Migrasi yang ada
  mempertahankan berkas game tersimpan, tetap membuang game yang diturunkan.
  Identitas/scope/start URL dan ikon PWA tidak berubah; dua warna manifest diselaraskan.

## Verifikasi sebelum publikasi

- Uji tema: 95 pemeriksaan, 32 kombinasi rute/viewport pada 320, 393, 768, 1440 px;
  sampul terbaru benar-benar dimuat, instalasi/fokus dialog, target sentuh, tidak ada
  overflow, dan tidak ada exception JavaScript. Screenshot dilihat langsung.
- Delapan pasangan warna teks utama: minimum 4,98:1. Teks gelap di semua titik
  gradasi tombol emas: minimum 7,45:1. Ini pemeriksaan terarah, bukan sertifikasi WCAG penuh.
- Regresi portal: 29 pemeriksaan alur, 21 tampilan aksesibilitas tanpa kontrol
  tanpa nama/target kecil/overflow, dan 24 tata letak termasuk pemain tertanam.
- Regresi logo: 54 pemeriksaan; sampul Taman: 18 pemeriksaan; cache: 16;
  routing game diturunkan dan siklus instalasi/pembaruan PWA: 24.
- Game 3D Taman benar-benar dibuka: pilih slot, tanam gandum, koin 300→298,
  muat ulang mempertahankan progres; empat ukuran layar tanpa error/resource hilang.
- Tidak ada perubahan pada bitmap sampul/logo, katalog, aturan atau mesin game,
  backend, kunci simpanan, hosting, atau DNS. Proyek CBS/Combest tidak disentuh.

## Batasan tetap

Ini rilis tema web, bukan pembangunan ulang game atau sertifikasi APK Android.
Keterbatasan game/backend serta pemeriksa mutu lama tetap tercatat di
`experience-release.json`; tidak diklaim semua audit lulus atau seluruh multiplayer aktif.
Jangan hapus data situs sebagai cara memperbarui tema: data progres Taman masih
tersimpan lokal pada browser/perangkat. Muat ulang atau gunakan tombol Perbarui
jika versi aplikasi lama masih terbuka.

## Pengujian ulang

Jalankan preview lokal pada port 4345 dan Chrome debug uji terpisah. Script CDP
membuka konteks browser terisolasi dan menutup hanya konteks miliknya. Port bisa
diatur melalui `DEHAYUK_CDP_PORT`; pengujian 3D memakai `CANVAS_DEBUG_URL`.

    node scripts/uji-portal-theme.cjs
    node scripts/uji-portal-experience-flows.cjs
    node scripts/uji-portal-experience-a11y.cjs
    node scripts/uji-portal-experience-browser.cjs
    node scripts/uji-portal-experience-static.cjs
    node scripts/uji-experience-offline.cjs
    node scripts/uji-experience-routing.mjs
    node scripts/uji-logo-release.mjs --browser
    node scripts/uji-taman-cover.mjs
    node scripts/uji-taman-solo.mjs
    node scripts/uji-taman-browser.mjs
