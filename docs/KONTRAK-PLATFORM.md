# Kontrak Platform Dehayuk

Dokumen ini adalah pagar arsitektur, bukan daftar ide. Sumber yang diperiksa mesin berada di
`scripts/platform/game-contract.json`.

## Aturan pusat

1. Semua game memakai Kit untuk penyimpanan, setelan, laporan, kemajuan, dan papan peringkat.
2. Sebuah game boleh berbeda pada mekanik, kontrol, durasi, dan cara menghitung skor. Nama aksi umum,
   status sesi, navigasi, serta batas data harus sama.
3. Mode umum hanya `normal`, `daily`, `practice`, `local`, dan `online`. Tantang Offline lama tidak
   ditampilkan lagi; pembacanya tetap dipertahankan sementara agar tautan lama tidak rusak.
4. Setiap game online memiliki tepat satu Gelanggang publik aktif pada satu waktu. Dua pemain
   bertanding dan pengguna lain masuk antrean/menonton untuk game tersebut. Gelanggang antar-game
   boleh berjalan bersamaan; arena kedua dalam game yang sama tidak dibuka. Pilot saat ini adalah
   `tumpuk-lapis/raja`, ditampilkan sebagai **Gelanggang Utama**.
5. Skor browser adalah hiburan, bukan bukti finansial. Hadiah bernilai tidak boleh berasal dari hasil
   yang hanya diklaim klien. Token tetap nonaktif sampai identitas, anti-curang, ledger, ekonomi,
   kepatuhan, dan hasil server-terverifikasi selesai.

## Siklus game baku

Game baru memakai `DehayukKit.session`: `start → pause/resume → finish` atau `cancel`. API ini
menghasilkan event `dehayuk:game-*`, mencegah penyelesaian ganda, dan menolak pemberian kemajuan
dari pertandingan online yang belum diverifikasi server. Game lama dimigrasikan bertahap setelah
uji regresi masing-masing; kompatibilitas tidak dikorbankan demi perubahan serentak.

Game persisten tanpa akhir tunggal (Taman Carita) dan pertandingan yang belum mempunyai hasil
server-terverifikasi (Biliar) memakai pengecualian eksplisit `not-applicable`; keduanya tidak boleh
diam-diam memberi XP atau masuk papan. Menara Langit dan Balap Futuristik sudah memakai siklus baku.

## Gerbang mutu

`npm run cek` memeriksa kecocokan seluruh katalog dengan kontrak, aksi menu yang diperbolehkan,
status offline, batas hadiah, serta jumlah arena publik. `npm run cek:platform` menjalankan pemeriksaan
kontrak saja. Perubahan yang membuat arena kedua atau game tanpa kontrak akan gagal sebelum rilis.
