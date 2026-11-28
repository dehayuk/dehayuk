# Logo Coffee dan tema hitam

Permintaan pemilik: mengganti logo utama Dehayuk dengan `Dehayuk Coffee Game Badge.png`, menggunakannya untuk loading, dan mengembalikan latar utama menjadi hitam. Ini perubahan identitas web Dehayuk, bukan proyek CBS/Combest.

## Identitas dan aset

- Master asli 1254×1254 dengan alpha disimpan sebagai `ikon/dehayuk-coffee-owner-20261128.png`. SHA-256: `9a01485fbce02d16b7a3bf3cbe88090249fe8cd0af291d17ab2e3bbd666a4ffd`.
- Tidak digambar ulang dengan AI. Ekspor ikon hanya memakai resampling Canvas dari gambar asli. Varian `any` mempertahankan transparansi; Apple diberi bantalan hitam; maskable menyimpan seluruh piksel sumber di dalam safe-circle 80% agar tidak terpotong mask perangkat.
- Enam ikon canonical dan alias baru `*-coffee-20261128.png` digunakan portal, instalasi/PWA, tab browser dan semua 15 game aktif. Tombol beranda game menampilkan logo dengan nama aksesibel dan target sentuh minimal 44px.
- Halaman informasi statis `/main/<slug>/` diperbarui melalui generator, bukan edit terpisah yang akan tertimpa build berikutnya. Sampul dan identitas judul game tidak diganti menjadi logo Dehayuk.
- OG utama dan gambar pratinjau PWA diperbarui; versi lama `*-20261128.png` tetap utuh bagi katalog/aplikasi yang masih dicache. `id`, `scope`, `start_url` dan pintasan PWA tidak diubah. Ikon launcher aplikasi yang sudah terpasang tetap mengikuti jadwal pembaruan metadata browser/OS.

## Warna dan loading

- Background portal, navigasi, player chrome, privasi, halaman informasi dan loader kembali hitam `#080a0c`, dengan permukaan charcoal. Tipografi/ikon jade–gold dari persetujuan sebelumnya tetap dipakai. Sampul, gambar game dan warna penanda aturan tidak diwarnai ulang.
- `kit/v2/brand.css` memakai badge yang diam dan cincin emas–hijau berputar. Tidak ada putaran pada wajah/tulisan logo. `prefers-reduced-motion` serta pengaturan reduced-motion Taman menghentikan putaran.
- Loading portal berakhir pada pemuatan iframe yang benar-benar berisi penanda game. Dokumen error HTTP tidak lagi dianggap game siap. Pemulihan coba lagi/buka langsung dan konfirmasi muat ulang tetap ada.
- Empat belas game memakai overlay boot sampai `window.load`, tanpa persentase palsu atau waktu tunggu wajib. Jika berkas brand JS gagal, handler cadangan menghapus overlay saat load; tanpa JS overlay disembunyikan. Link beranda selalu tersedia saat pemuatan lambat.
- Taman Carita memakai loader mesin 3D aslinya dengan badge baru, bukan overlay kedua. Status, progres, pemilihan slot, recovery simpanan dan penanganan kegagalan mesin tetap miliknya.
- Cache dinaikkan ke `dehayuk-v9` pada worker dan penyimpanan offline manual; dependensi brand baru diprecache. Migrasi game tersimpan dan blok tiga game yang diturunkan tetap dipertahankan. Tidak ada penghapusan localStorage/progres pemain.

## Verifikasi

Pengujian khusus tersedia pada `scripts/uji-coffee-brand.cjs`, `uji-logo-release.mjs`, `uji-portal-theme.cjs`, `uji-experience-offline.cjs` serta suite portal/game yang sudah ada. Berkas aturan, render, model, sampul dan engine aktif dibandingkan dengan commit sebelum perubahan `fb3fbd0`. Hasil browser memakai konteks tersendiri dan data uji; akun/skor/laporan eksternal diblok.

Hasil lokal: 61 pemeriksaan logo, 95 pemeriksaan tema/32 tampilan, 26 pemeriksaan upgrade/offline, 29 alur portal, 21 tampilan aksesibilitas tanpa tombol tak bernama/target kecil/overflow, serta 1587 pemeriksaan brand (1441 berkas engine/artwork terlindungi; 60 tampilan). Loader asli 3D lolos delapan pemeriksaan pada empat ukuran layar. Seluruh 15 game pada 60 tampilan lolos; 14 suite core legacy lolos dan Taman menjalankan claim/plant/save/reload aktual. Inspeksi browser juga membandingkan dua menu canvas dengan HTML commit sebelumnya: layout tetap sama; pengujian resize menunggu debounce 120ms dan rekonstruksi sprite selesai sebelum memeriksa batas tombol, tanpa melonggarkan asersi.

Ini bukan sertifikasi audit universal, penggantian engine, migrasi multiplayer, atau rilis APK Android. Keterbatasan jaringan/online yang sudah dicatat pada `experience-release.json` tetap berlaku.
