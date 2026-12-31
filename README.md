# Malam Tahun Baru

Game web kembang api tahun baru dengan sudut pandang orang pertama. Pilih Burj Khalifa, Monas, atau London Eye, naikkan kemeriahan, lalu tunggu hitung mundur.

## Memasang (game + multiplayer)

Game dan server multiplayer dipasang bersama sebagai satu Cloudflare Worker. Paket gratis cukup.

**Lewat dashboard:** Workers & Pages → Create → Import a repository → pilih `tahunbaru`. Nama Worker harus `tahunbaru`, build command dikosongkan, deploy command `npx wrangler deploy`. Setiap push ke `main` akan terpasang otomatis.

**Lewat terminal:** `npx wrangler login`, lalu `npx wrangler deploy` dari folder ini.

Alamatnya `https://tahunbaru.<subdomain-kamu>.workers.dev`.

GitHub Pages juga bisa dipakai untuk halamannya, tetapi mode bareng tetap butuh Worker di atas. Alamat Worker diatur di `SERVER` (`js/net.js`), dan asal halaman yang diizinkan di `ALLOWED_ORIGINS` (`wrangler.toml`).

**Mencoba di komputer sendiri:** `npx wrangler dev`, lalu buka alamat yang muncul.

## Main bareng

Tekan **Main bareng**, buat ruang, lalu kirim kode atau linknya. Satu ruang memuat 12 orang. Tuan rumah (pemain pertama) bisa memindahkan lokasi, melompat ke 10 detik terakhir, dan mengulang hitung mundur. Ruang kosong dihapus setelah 10 menit.

## Kontrol

| | HP | Komputer |
|---|---|---|
| Melihat | geser layar | geser mouse, atau klik untuk mengunci mouse |
| Berjalan | tuas kiri | WASD |
| Menyalakan | tombol merah | spasi, atau klik saat mouse terkunci |
| Mengayun (kawat, suar) | tahan tombol merah | tahan spasi |
| Ganti kembang api | ketuk ikon | Q, E, 1–6, roda mouse |

## Kualitas grafis

Empat tingkat: Rendah, Sedang, Tinggi, Ultra. Mode Otomatis menebak dari GPU, lalu menyesuaikan resolusi dan tingkat dari fps yang terukur.

## Berkas

- `js/core.js`: tingkat kualitas, shader bersama, bloom, tekstur
- `js/geometry.js`: pembuat bentuk 3D
- `js/places.js`: tiga lokasi, penonton, air, langit
- `js/fireworks.js`: partikel GPU, jenis ledakan, daftar kembang api (`ITEMS`)
- `js/hand.js`: tangan dan benda yang dipegang
- `js/audio.js`: suara sintetis
- `js/main.js`: kontrol, waktu, aksi, pertunjukan tengah malam
- `js/net.js`: main bareng, sosok pemain lain
- `server/index.js`: server ruang (Durable Object)
- `lib/three.min.js`: three.js r128 (MIT)
