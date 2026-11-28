# Integrasi Taman Carita 3D dan logo Dehayuk — 28 November 2026

Sumber yang dipertahankan:

- Gemini `5ed5323`: mesin 3D statis, aturan bersama, model, audio, UI, dan simpanan `dehayuk.taman-carita.solo.v1`.
- Gemini `6e05562`: sampul dan kartu Taman terbaru, dipertahankan byte-for-byte.
- Gemini `ebd44ee`: enam PNG logo utama Dehayuk dari clone bersih lokal. Commit ini belum berada pada origin/main ketika diperiksa; aset diambil langsung dari objek Git-nya, bukan dibuat ulang.
- Cabang `experience-20261128`: perbaikan portal dan 14 game lain, pengaman game yang diturunkan, modal, input, serta perbaikan PWA. Mesin kebun 2D lama **tidak** dipasang di atas game 3D. Dua berkas garden-art/garden-experience yang tidak digunakan telah dihapus dari cabang integrasi; riwayat Git tetap menyimpannya.

Penyesuaian:

- Logo utama dipasang pada header, favicon, apple touch, dan manifest. Enam alias `*-20261128.png` memisahkan cache gambar lama; ID, scope, start_url PWA tetap sama.
- Sampul/kartu memakai versi `kebun-3d-20261128`. Metadata dan petunjuk tidak lagi menjanjikan ronde, kombo, atau tanaman mesin lama. Gambar sosial hanya turunan ukuran dari sampul Gemini.
- Service worker dan penyimpan portal sama-sama v6. Pembaruan mempertahankan cache game aktif dan tidak menghapus localStorage/progres. Manifest dan aset yang berubah diperiksa ulang melalui jaringan.
- Web Locks mengizinkan satu tab memiliki kebun; pengecekan revisi juga melindungi dari versi/tab lama. Simpanan tidak valid/tidak kompatibel tidak ditimpa. Gagal menyimpan menampilkan dialog dan menyediakan unduhan cadangan, bukan mengaku tersimpan.
- Pengaduan menggunakan menu Suggest an idea yang sudah ada dan modul Lapor Dehayuk; tautan privasi menunjuk kebijakan Dehayuk. Kredit, lisensi mesin, Three.js, dan kredit aset bawaan dipertahankan.
- Taman memerlukan WebGL2. Aset lengkap sekitar 77 MB dan belum disertifikasi untuk salinan offline lengkap. Portal menandainya "Buka dengan internet", bukan mengaku selesai offline setelah hanya menyimpan HTML.

Batas saat rilis: kebun lokal per browser/perangkat, bukan sinkronisasi cloud atau multiplayer; unduhan cadangan belum memiliki alur impor; UI game 3D bawaan masih Inggris/Bulgaria dan beberapa ilustrasi bertuliskan Taman Cerita. Ini bukan pergantian logo utama Dehayuk yang diminta pemilik. Bahasa Indonesia dan penyatuan ejaan ilustrasi memerlukan pekerjaan tersendiri, bukan ditutupi dengan mengganti alt text.

Uji baru: `uji-taman-solo.mjs`, `uji-taman-save-browser.mjs`, `uji-taman-assets.mjs`, `uji-taman-browser.mjs`. Uji katalog membedakan 14 self-test aturan lama dari smoke test mesin 3D aktual. Hasil sebelum pembaruan kebun 3D tidak dinyatakan berlaku untuk mesin baru.

Gerbang lama `npm run cek` **belum lulus**: baseline Gemini `6e05562` menghasilkan 382 kegagalan/11 peringatan; integrasi 378/10. Mayoritas berasal dari format GLB/WASM/dokumen/modul 3D yang tidak dikenali pemeriksa 2D dan kontrak `rAgain` untuk kebun yang berlangsung terus. Batas ukuran/rasio sampul, konfigurasi Gelanggang lama, serta deteksi laporan yang hanya membaca HTML juga masih dilaporkan. Pemeriksa tidak dilonggarkan untuk membuat hasil hijau. Rilis web memakai hasil uji aset/aturan/permainan/browser yang dicatat terpisah; sertifikasi APK Android tidak diklaim.

## Sampul pilihan pemilik — cerita-adventure-20261128

Permintaan lanjutan pemilik mengganti sampul dengan `Taman Cerita Farm Adventure.png`. Gambar diadaptasi dengan imagegen menjadi master 16:10, lalu dikodekan menjadi sampul JPEG1280×800 (196589B), kartu WebP480×300 (40282B), dan gambar sosial1200×630 (192975B). Ketiganya berada dalam batas mutu ukuran/rasio sampul. Tulisan sumber "TAMAN CERITA" dipertahankan; nama slug dan penyimpanan tidak berubah. Asli, master, prompt dan cara reproduksi ada di `taman-carita/artwork/`.

Referensi Portal, halaman informasi, OG/Twitter memakai alias `cerita-adventure-20261128`. Alias sebelumnya `kebun-3d-20261128` tetap utuh. Generator kini mempertahankan kartu berversi milik game aktif, tetap membuang kartu game yang diturunkan; mengganti media tidak lagi menghapus URL kartu yang mungkin masih digunakan katalog dalam cache. Mesin 3D, data, logo utama dan worker tidak diubah. Uji sampul18, logo54, aturan simpanan39, routing24 serta permainan 3D/penyimpanan pada empat ukuran layar lulus. Pemeriksa lama menjadi375 kegagalan/10 peringatan: tiga temuan sampul sudah diperbaiki, bukan dilonggarkan.
