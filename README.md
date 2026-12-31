# Malam Tahun Baru

Game web kembang api tahun baru dengan sudut pandang orang pertama. Pilih Burj Khalifa, Monas, atau London Eye, naikkan kemeriahan, lalu tunggu hitung mundur.

## Menjalankan

Tidak perlu proses build. Sajikan foldernya, misalnya `npx serve`, atau aktifkan GitHub Pages: Settings → Pages → Deploy from a branch → `main` / root.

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
- `lib/three.min.js`: three.js r128 (MIT)
