# Ulang Tahun Istriku Vina Humaidah

Kartu ulang tahun pop-up 3D di GitHub Pages. Tamu membuka kartu, menggambar atau mengetik
ucapan, lalu ucapan itu tersimpan di Cloud Firestore dan bisa dibaca semua orang yang membuka kartu.
Seluruh tampilan kartu berbahasa Indonesia.

- Alamat: https://muzadidil.github.io/GITHUBPAGES_ulang_tahun_vina_humaidah_html/
- Project Firebase: `ulang-tahun-vina-humaidah` (akun aemitra.id@gmail.com), Firestore di asia-southeast2 (Jakarta).

## Cara kerja

- `index.html` + `app.js`: kartunya (diekspor dari artifact; semua teks sudah diterjemahkan ke bahasa Indonesia).
- `firebase-shim.js`: memberi kartu API database/pengguna kecil yang dibutuhkannya, dengan Firestore di belakangnya.
  Tiap tamu masuk secara anonim (tanpa password). Ucapan disimpan di koleksi `notes`, satu dokumen
  per tamu (`items`: maksimal 6 ucapan, `name`: nama yang diketik tamu, `at`, `v`).
- `firestore.rules`: semua orang boleh membaca; tamu hanya bisa membuat, mengubah, atau menghapus dokumennya sendiri.

## Mengelola ucapan

- Baca atau hapus ucapan: https://console.firebase.google.com/project/ulang-tahun-vina-humaidah/firestore
- Pasang ulang aturan: `npx firebase-tools deploy --only firestore`
- Konfigurasi web Firebase di dalam `firebase-shim.js` memang publik; yang menjaga data adalah aturan di atas.

## Mengubah tulisan di kartu

Teks yang tergambar di kartu 3D (sampul, tiket, spanduk, lembar ucapan) ada di objek `Pn` di dalam `app.js`
(cari `cover1:`). Hanya tulisan besar di dalam kartu (`headline1`, `headline2`) dan judul tiket (`ticket1`) yang
mengecil otomatis bila terlalu panjang. Tulisan lainnya berukuran tetap, jadi usahakan panjangnya mirip yang sudah ada.
