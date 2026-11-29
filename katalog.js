// Katalog Dehayuk: satu-satunya tempat mendaftarkan game dan kategori.
// Portal, app Android, halaman info, peta situs, dan aturan iklan membaca daftar ini sendiri.
// Menambah game:
//   1. buat folder game (/<slug>/index.html dan sampul.jpg 16:10);
//   2. tambahkan satu entri di DEHAYUK.game. Teks panjang (deskripsi, caraMain, kontrol, orientasi,
//      diperbarui) boleh ditulis di entri itu juga;
//   3. jalankan "npm run situs": teks panjang dipindah ke info/<slug>.json, berkas ini ditulis ulang ringkas,
//      lalu sampul kecil, halaman info, dan peta situs dibuat. "npm run cek" gagal bila langkah ini terlupa.
// Isian pilihan: skor (angka urutan populer, makin besar makin depan), tag (daftar kata untuk pencarian
// dan "Putar selanjutnya"), ikon (alamat gambar persegi 256x256; tanpa ikon dipakai huruf pertama nama).
// Kategori tampil sebagai baris di Beranda setelah punya minimal 4 game (2 selama katalog di bawah 12 game),
// dan di halaman Kategori serta menu samping begitu punya 1 game.
// Slug tidak boleh diganti setelah tayang: rekor, simpanan, dan link tantangan pemain memakai slug.
window.DEHAYUK = {
  kategori: [
    { id: "santai", nama: "Santai", ajakan: "Main tanpa buru-buru, cocok sambil rebahan.", warna: "#E0712B", ikon: "M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 9h2a2 2 0 0 1 0 4h-2M7 3v3M11 3v3" },
    { id: "otak", nama: "Asah Otak", ajakan: "Pikir dulu, baru jalan.", warna: "#6A4BC4", ikon: "M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3zM9 18h6v2H9z" },
    { id: "refleks", nama: "Refleks", ajakan: "Cepat, tepat, bikin deg-degan.", warna: "#D6336C", ikon: "M13 2L4 14h7l-1 8 9-12h-7z" },
    { id: "kata", nama: "Kata", ajakan: "Bermain dengan bahasa Indonesia.", warna: "#2F6CD6", ikon: "M4 19L9 5h2l5 14M6 14h8M17 8h3M18.5 6.5v3" },
    { id: "tradisional", nama: "Tradisional", ajakan: "Permainan warisan Nusantara.", warna: "#B23F3A", ikon: "M12 2l2.6 6.6L21 9l-5 4.6L17.5 21 12 17.3 6.5 21 8 13.6 3 9l6.4-.4z" },
    { id: "bareng", nama: "Main Bareng", ajakan: "Seru bersama teman dan keluarga.", warna: "#2E9A5C", ikon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0zM16 11a3 3 0 1 0 0-6M17 14a5 5 0 0 1 4.5 6" }
  ],
  game: [
    { slug: "balok-jatuh", nama: "Balok Jatuh", genre: "Balok klasik", ajakan: "Geser, putar, lengkapi baris. Nostalgia klasik dengan warna baru!", kategori: ["refleks","otak"], warna: "#43CEE1", sampul: "/balok-jatuh/sampul.jpg", ditambahkan: "2026-10-22", unggulan: true, media: "n1" },
    { slug: "iris-buah", nama: "Iris Buah Nusantara", genre: "Iris buah", ajakan: "Usap buah segar, rangkai kombo, dan panen skor!", kategori: ["refleks","santai"], warna: "#38BA91", sampul: "/iris-buah/sampul.jpg", ditambahkan: "2026-10-12", unggulan: true, media: "tropical-splash-20261129" },
    { slug: "ludo", nama: "Ludo Nusantara", genre: "Papan strategi", ajakan: "Lempar dadu, pilih langkah, pulang jadi juara!", kategori: ["bareng","otak"], warna: "#58C4F2", sampul: "/ludo/sampul.jpg", ditambahkan: "2026-10-12", unggulan: true, tag: ["ludo","dadu","papan","keluarga","komputer","berempat"], media: "n1" },
    { slug: "jatuh-buah", nama: "Jatuh Buah", genre: "Gabung buah", ajakan: "Satukan buah kembar sampai jadi Durian sang raja buah!", kategori: ["santai","otak"], warna: "#F28A4B", sampul: "/jatuh-buah/sampul.jpg", ditambahkan: "2026-09-27", unggulan: true, media: "n1" },
    { slug: "blok-ledak", nama: "Blok Ledak", genre: "Puzzle balok", ajakan: "Susun balok, penuhi baris, ledakkan!", kategori: ["otak","santai"], warna: "#7440D6", sampul: "/blok-ledak/sampul.jpg", ditambahkan: "2026-09-27", unggulan: true, media: "n1" },
    { slug: "tumpuk-lapis", nama: "Tumpuk Lapis", genre: "Tumpuk tepat waktu", ajakan: "Satu ketuk, satu lapis: seberapa tinggi menara kue lapismu?", kategori: ["refleks","santai"], warna: "#FF8FB8", sampul: "/tumpuk-lapis/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, media: "n1" },
    { slug: "oyen-nyebrang", nama: "Oyen Nyebrang", genre: "Nyebrang jalan", ajakan: "Bantu Oyen nyebrang jalan, kali, dan rel sejauh mungkin!", kategori: ["refleks","santai"], warna: "#F2902E", sampul: "/oyen-nyebrang/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, media: "n1" },
    { slug: "susun-kata", nama: "Susun Kata", genre: "Teka-teki kata", ajakan: "Geser jari di roda huruf, susun kata, penuhi teka-teki silang!", kategori: ["kata","otak"], warna: "#7E5CE0", sampul: "/susun-kata/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, media: "tropical-20261129" },
    { slug: "congklak", nama: "Congklak", genre: "Papan tradisional", ajakan: "Tabur biji, nembak lubang lawan, penuhi lumbungmu!", kategori: ["tradisional","otak","bareng"], warna: "#1F8A82", sampul: "/congklak/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, tag: ["congklak","dakon","papan","tradisional","biji","strategi","berdua","nusantara"], media: "n1" },
    { slug: "jajan-manis", nama: "Jajan Manis", genre: "Cocok tiga", ajakan: "Tukar jajanan pasar, jejerkan tiga, lalu ledakkan!", kategori: ["otak","santai"], warna: "#FF7EB6", sampul: "/jajan-manis/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, media: "pasar-clean-20261129" },
    { slug: "bola-pantul", nama: "Bola Pantul", genre: "Tembak pantul", ajakan: "Bidik, lepas, dan pantulkan puluhan bola untuk memecah balok berangka!", kategori: ["refleks","santai"], warna: "#8F5CF0", sampul: "/bola-pantul/sampul.jpg", ditambahkan: "2026-09-28", unggulan: true, media: "neon-20261022" },
    { slug: "catur", nama: "Catur", genre: "Papan strategi", ajakan: "Kalahkan komputer dari Pemula sampai Master, lalu pecahkan skakmat harian!", kategori: ["otak","bareng"], warna: "#43318F", sampul: "/catur/sampul.jpg", ditambahkan: "2026-10-01", unggulan: true, tag: ["catur","chess","papan","strategi","skakmat","teka-teki","berdua","rating"], media: "n1" },
    { slug: "mahjong-nusantara", nama: "Mahjong Nusantara", genre: "Pasangan ubin", ajakan: "Cocokkan gambar Nusantara, buka tumpukan, tuntaskan susunannya!", kategori: ["otak","santai"], warna: "#287E71", sampul: "/mahjong-nusantara/sampul.jpg", ditambahkan: "2026-10-11", unggulan: true, media: "n1" },
    { slug: "sortir-cairan", nama: "Sortir Cairan", genre: "Puzzle warna", ajakan: "Tuang, satukan warna, dan rapikan semua botol!", kategori: ["otak","santai"], warna: "#A574EE", sampul: "/sortir-cairan/sampul.jpg", ditambahkan: "2026-10-08", unggulan: true, tag: ["warna","cairan","sortir"], media: "neon-20261022" },
    { slug: "taman-carita", nama: "Taman Carita", genre: "Kebun 3D santai", ajakan: "Bangun kebun 3D, tanam, panen, dan selesaikan pesanan!", kategori: ["santai","otak"], warna: "#2E9A5C", sampul: "/taman-carita/sampul.jpg", ditambahkan: "2026-11-26", unggulan: true, tag: ["kebun","pertanian","3d","tanam","panen"], media: "cerita-adventure-20261128", offline: false },
    { slug: "biliar-8-bola", nama: "Biliar 8 Bola 3D", genre: "Biliar 3D", ajakan: "Bidik, atur spin, dan kuasai meja 3D!", kategori: ["otak","bareng"], warna: "#138B67", sampul: "/biliar-8-bola/sampul.jpg", ditambahkan: "2026-11-30", unggulan: true, offline: false },
    { slug: "menara-langit", nama: "Menara Langit", genre: "Susun menara", ajakan: "Susun tepat dan bangun menara tertinggi!", kategori: ["refleks","santai"], warna: "#27A889", sampul: "/menara-langit/sampul.jpg", ditambahkan: "2026-11-30", unggulan: true, offline: true },
    { slug: "balap-futuristik", nama: "Balap Futuristik 3D", genre: "Balap antigravitasi", ajakan: "Taklukkan lintasan kota futuristik!", kategori: ["refleks"], warna: "#16A7C9", sampul: "/balap-futuristik/sampul.jpg", ditambahkan: "2026-11-30", unggulan: true, offline: true }
  ]
};
