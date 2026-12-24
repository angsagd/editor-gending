# Petunjuk menjalankan GND Bali versi web

Versi web ini terdiri dari berkas HTML, CSS, JavaScript, gambar, dan suara biasa. Tidak perlu memasang paket, membangun (*build*), atau koneksi internet. Yang dibutuhkan hanya:

1. **Browser modern**: Chrome, Edge, Firefox, atau Safari versi terbaru.
2. **Server HTTP lokal** yang menyajikan folder `web/`. Cara paling mudah memakai Python 3, yang sudah ada di macOS dan Linux. Di Windows, pasang dari [python.org](https://www.python.org/downloads/) dan centang *Add python.exe to PATH* saat memasang.

> **Kenapa tidak cukup klik dua kali `index.html`?** Jika dibuka sebagai `file://`, browser memblokir pemuatan glyph aksara dan sampel suara (`fetch`). Lembar notasi akan kosong dan tidak ada bunyi. Editor harus dibuka lewat alamat `http://`.

---

## Cara 1 — klik dua kali (paling mudah)

| Sistem | Berkas | Keterangan |
|---|---|---|
| Windows | `web\jalankan.bat` | Klik dua kali. Jendela hitam akan terbuka, lalu browser membuka editor. |
| macOS | `web/jalankan.command` | Klik dua kali. Pertama kali, macOS mungkin menolak berkas dari internet: klik kanan → **Buka** → **Buka**. |
| Linux | `web/jalankan.command` | Jalankan `./jalankan.command` dari terminal. |

Editor terbuka di **http://127.0.0.1:8765**. **Biarkan jendela terminal tetap terbuka** selama memakai editor; tutup jendela itu (atau tekan `Ctrl+C`) untuk berhenti.

Jika berkas `jalankan.command` tidak bisa dijalankan di macOS/Linux, beri izin eksekusi sekali saja:

```bash
chmod +x web/jalankan.command
```

## Cara 2 — lewat terminal

Dari folder proyek (`editor-gending`):

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Di Windows, ganti `python3` dengan `py -3` atau `python`:

```bash
py -3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Lalu buka **http://127.0.0.1:8765** di browser. Tekan `Ctrl+C` di terminal untuk berhenti.

### Tanpa Python

Server statis apa pun bisa dipakai, asalkan akarnya folder `web/`. Contoh:

| Alat | Perintah / cara |
|---|---|
| Node.js | `npx serve web -l 8765` |
| PHP | `php -S 127.0.0.1:8765 -t web` |
| VS Code | Pasang ekstensi *Live Server*, buka `web/index.html`, klik **Go Live** |

---

## Browser yang didukung

Semua fitur menulis, memutar, cetak, dan daftar **Berkas** berjalan di keempat browser. Yang berbeda hanya cara **menyimpan** ke `.gnd`:

| Browser | Simpan (`Ctrl+S`) |
|---|---|
| Chrome / Edge (desktop) | Pertama kali membuka dialog simpan; berikutnya menimpa berkas yang sama langsung |
| Firefox / Safari | Mengunduh berkas `.gnd` ke folder unduhan |

Catatan:

- **Suara** baru aktif setelah klik atau tombol pertama, karena browser melarang suara otomatis. Jika tidak ada bunyi, klik sekali di halaman lalu tekan Spasi.
- **Draf** tersimpan otomatis di browser (localStorage) dan dipulihkan saat halaman dibuka lagi. Draf terikat pada alamat: `http://127.0.0.1:8765` dan `http://localhost:8765` dianggap dua tempat berbeda, jadi pakai alamat yang sama setiap kali.
- Draf dan daftar **Berkas** bukan pengganti berkas `.gnd`. Keduanya ikut hilang bila data situs di browser dihapus, jadi simpan karya ke `.gnd` secara berkala.

## Memakai dari perangkat lain (tablet, HP) di jaringan yang sama

Jalankan server agar menerima koneksi dari jaringan lokal:

```bash
python3 -m http.server 8765 --bind 0.0.0.0 --directory web
```

Lalu buka `http://<alamat-IP-komputer>:8765` di perangkat lain. Alamat IP bisa dilihat di pengaturan Wi‑Fi komputer.

Keterbatasan: lewat alamat IP biasa (bukan `127.0.0.1`/`localhost` dan bukan HTTPS), browser tidak mengizinkan dialog simpan berkas. Simpan akan selalu berupa unduhan. Hanya lakukan ini di jaringan yang Anda percaya, karena siapa pun di jaringan itu bisa membuka editor.

## Memasang di hosting

Folder `web/` bisa diunggah apa adanya ke hosting statis mana pun (GitHub Pages, Netlify, Cloudflare Pages, hosting cPanel biasa). Pastikan:

- Seluruh isi `web/` ikut terunggah, termasuk `assets/glyph/` dan `assets/audio/`.
- Situs disajikan lewat **HTTPS**, supaya dialog simpan berkas di Chrome/Edge berfungsi, dan aplikasi bisa dipasang sebagai PWA.
- Unggah `download/latest.json`; berkas ini dibaca menu **Download**.
  - Installer desktop di-hosting di [GitHub Releases](https://github.com/angsagd/editor-gending/releases), dan `latest.json` sudah menunjuk ke sana. Jadi **hanya `latest.json` yang perlu diunggah**, bukan installernya (±560 MB).
  - Untuk rilis baru:
    1. Buat rilis GitHub dengan tag baru, misalnya `v1.1.0`.
    2. Dari folder `desktop/`, jalankan `node scripts/publish-web.js --base https://github.com/angsagd/editor-gending/releases/download/v1.1.0/`.
    3. Commit dan push `latest.json` yang baru, lalu deploy lewat cPanel (atau unggah berkasnya secara manual).
  - Bila installer ingin disajikan dari hosting sendiri, jalankan `npm run publish-web` tanpa `--base`. Perintah ini menyalin installer ke `download/`, lalu installer harus ikut diunggah.
- **Memperbarui lewat cPanel (tanpa unggah manual):** buka **Git Version Control → Manage → Pull or Deploy**, tekan **Update from Remote**, lalu **Deploy HEAD Commit**. Daftar berkas yang disalin dan folder tujuannya ada di `.cpanel.yml` di folder utama repo. Isi `data/` tidak disentuh. `download/latest.json` ikut disalin, jadi menu **Download** diperbarui dengan cara yang sama setelah rilis desktop.
- Setelah mengganti glyph, suara, atau ikon, naikkan `VERSION` di `sw.js` agar pengguna PWA mendapat aset baru.
- Saat merilis versi baru, naikkan juga nomor di `version.json`, `APP_VERSION` di `app.js`, dan `?v=` pada `style.css` dan `app.js` di `index.html` (nomornya harus sama), serta `VERSION` di `sw.js`. Tanpa `?v=` yang baru, browser bisa memakai `app.js` lama, karena sebagian hosting menyuruhnya menyimpan berkas itu sampai 30 hari. Dengan begitu, **Tentang → Periksa pembaruan** dan pemberitahuan otomatis tahu bahwa ada versi baru. Versi desktop dinomori terpisah: aplikasi desktop memeriksa rilis terbaru di GitHub, jadi versi web boleh naik tanpa rilis desktop.

- Untuk fitur **Share**, hosting harus mendukung **PHP 7.2+** (di hosting statis, tombolnya hanya menampilkan pesan galat):
  - Unggah `share.php` dan folder `data/` beserta `.htaccess` (berkas tersembunyi) dan `index.php` di dalamnya. Bila tertinggal, `share.php` membuatnya sendiri.
  - Folder `assets/` (beserta semua subfoldernya), `data/`, dan `download/` berisi `index.php` yang membalas **404**, agar daftar isinya tidak tampil di browser. Sertakan saat mengunggah. Jangan menaruh `index.php` di folder utama, karena bisa menggantikan `index.html`.
  - Folder `data/` harus bisa ditulisi PHP (biasanya izin `755`).
  - **Jangan menghapus atau menimpa folder `data/` di hosting saat mengunggah versi baru**: semua gending yang sudah di-share ada di sana. Cadangkan secara berkala.
  - Di server Nginx, `.htaccess` tidak berlaku; blokir akses langsung ke `/data/` di konfigurasi server.

Berkas `jalankan.bat`, `jalankan.command`, `README.md`, dan `MENJALANKAN.md` tidak dibutuhkan di hosting dan boleh tidak diunggah.

---

## Mengatasi masalah

| Gejala | Penyebab dan solusi |
|---|---|
| Lembar notasi kosong, notasi tidak tampil | Halaman dibuka sebagai `file://`. Jalankan lewat server (Cara 1 atau 2). |
| `Address already in use` / `port 8765 sudah dipakai` | Server lain masih berjalan. Tutup jendela terminal sebelumnya, atau pakai port lain, misalnya `8766`: `python3 -m http.server 8766 --bind 127.0.0.1 --directory web`, lalu buka `http://127.0.0.1:8766`. |
| `python3: command not found` / `'python' is not recognized` | Python belum terpasang atau belum masuk PATH. Pasang dari python.org (Windows: centang *Add python.exe to PATH*), atau pakai cara tanpa Python di atas. |
| Tidak ada suara | Klik sekali di halaman dulu; periksa volume dan tab browser tidak dibisukan; periksa sakelar **Suara tombol notasi** di panel (hanya untuk bunyi saat menekan tombol). |
| Perubahan kode tidak terlihat | Browser memakai salinan lama. Muat ulang paksa: `Ctrl+Shift+R` (Windows/Linux) atau `Cmd+Shift+R` (macOS). |
| Draf lama hilang | Alamat berbeda dari sebelumnya (lihat catatan draf), atau data situs browser dihapus. |
| Share gagal: "perlu PHP" | Server yang dipakai tidak menjalankan PHP, misalnya server Python dari Cara 1 dan 2. Jalankan `php -S 127.0.0.1:8765 -t web`. |
| Simpan selalu mengunduh berkas | Normal di Firefox/Safari, atau bila dibuka lewat alamat IP tanpa HTTPS. Pakai Chrome/Edge di `127.0.0.1` untuk menimpa berkas langsung. |

## Memeriksa berkas untuk aplikasi Windows lama

Berkas `.gnd` tanpa tanda kolotomik, tanda ulang, dan laras Gambangan tetap bisa dibuka aplikasi C# asli. Untuk memeriksa sebuah berkas:

```bash
python3 re-tools/gnd_original_check.py nama-berkas.gnd
```
