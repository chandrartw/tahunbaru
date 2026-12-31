# Malam Tahun Baru

Game web kembang api tahun baru dengan sudut pandang orang pertama. Pilih Burj Khalifa, Monas, atau London Eye, bidik ke mana saja, lalu tunggu formasi tengah malam.

## Jam WIB dan formasi

Jam di dalam game adalah jam WIB sungguhan. Setiap pukul 00.00 WIB, ikon di lokasi itu menembakkan formasinya sendiri selama satu menit. Tombol **Lihat simulasinya** memutar hitung mundur 10 detik dan formasinya kapan saja, lalu jam kembali ke WIB.

- **Burj Khalifa:** titik tembak bertingkat di kedua sisi menara, spiral, air terjun, mahkota di puncak, tongkang di danau, laser, dan air mancur.
- **London Eye:** dua belas dentang Big Ben, tembakan radial dari lingkar luar dan poros roda, serta tongkang di Thames.
- **Monas:** 24 titik mengelilingi tugu, mahkota dari lidah api, merah putih, video mapping, dan air mancur. Susunan ini adaptasi, karena tata letak tembakan aslinya tidak terdokumentasi.

Koreografinya ada di `js/show.js`.

## Memasang (game + multiplayer)

Game dan server multiplayer dipasang bersama sebagai satu Cloudflare Worker. Paket gratis cukup.

**Lewat dashboard:** Workers & Pages → Create → Import a repository → pilih `tahunbaru`. Nama Worker harus `tahunbaru`, build command dikosongkan, deploy command `npx wrangler deploy`. Setiap push ke `main` akan terpasang otomatis.

**Lewat terminal:** `npx wrangler login`, lalu `npx wrangler deploy` dari folder ini.

Alamatnya `https://tahunbaru.<subdomain-kamu>.workers.dev`.

GitHub Pages juga bisa dipakai untuk halamannya, tetapi mode bareng tetap butuh Worker di atas. Alamat Worker diatur di `SERVER` (`js/net.js`), dan asal halaman yang diizinkan di `ALLOWED_ORIGINS` (`wrangler.toml`).

**Mencoba di komputer sendiri:** `npx wrangler dev`, lalu buka alamat yang muncul.

## Main bareng

Tekan **Main bareng**, lalu buat ruang atau masuk ke ruang yang sedang buka di daftar. Ruang yang dibuat dengan pilihan **Ruang privat** tidak tampil di daftar dan hanya bisa dimasuki lewat kode atau link. Satu ruang memuat 18 orang. Tuan rumah (pemain pertama) bisa memindahkan lokasi. Tombol simulasi pukul 00.00 di dalam ruang hanya muncul untuk nickname yang diatur di `ADMIN` (`server/index.js`). Ruang kosong dihapus setelah 10 menit.

### Pembatas supaya tetap gratis

Main bareng berhenti sebelum kuota harian gratis Cloudflare habis. Atur di `wrangler.toml`: `MAX_RUANG` (ruang aktif bersamaan), `PESAN_HARIAN`, dan `DETIK_HARIAN`. Hitungannya kembali nol setiap pukul 07.00 WIB. Main sendiri tidak memakai kuota ini.

## Kontrol

| | HP | Komputer |
|---|---|---|
| Melihat | geser layar | geser mouse, atau klik untuk mengunci mouse |
| Berjalan | tuas kiri | WASD |
| Menyalakan | tombol merah | spasi, atau klik saat mouse terkunci |
| Mengayun (kawat, suar) | tahan tombol merah | tahan spasi |
| Ganti kembang api | ketuk ikon | Tab dan Shift+Tab, Q dan E, 1–6, roda mouse |

## Kualitas grafis

Empat tingkat: Rendah, Sedang, Tinggi, Ultra. Mode Otomatis menebak dari GPU, lalu menyesuaikan resolusi dan tingkat dari fps yang terukur.

## Berkas

- `js/core.js`: tingkat kualitas, shader bersama, bloom, tekstur
- `js/geometry.js`: pembuat bentuk 3D
- `js/places.js`: tiga lokasi, penonton, air, langit
- `js/fireworks.js`: partikel GPU, jenis ledakan, daftar kembang api (`ITEMS`)
- `js/show.js`: jam WIB, formasi tiap ikon, drone
- `js/hand.js`: tangan dan benda yang dipegang
- `js/audio.js`: suara sintetis
- `js/main.js`: kontrol, waktu, aksi, pertunjukan tengah malam
- `js/net.js`: main bareng, sosok pemain lain
- `server/index.js`: server ruang (Durable Object)
- `lib/three.min.js`: three.js r128 (MIT)
