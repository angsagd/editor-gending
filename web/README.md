# GND Bali — versi web

Versi web dari *Editor Notasi Gending Bali* (`editorNotasiGendingBali.exe`). Dibuat ulang dengan HTML, CSS, dan JS biasa, tanpa build step.

- Situs: https://gending.bakpasir.web.id/
- Lisensi: [MIT](../LICENSE)
- Ringkasan proyek dan hasil reverse engineering aplikasi asli: [README utama](../README.md)

## Asal-usul dan penyesuaian teori

Versi web ini dibuat ulang (*re-create*) oleh Gde Sastrawangsa pada tahun 2026. Sumbernya adalah aplikasi desktop Windows yang disusun pada tahun 2014 oleh I Made Gede Yudiyana untuk skripsi di ITB STIKOM Bali.

Aplikasi desktop 2014 memakai teori sesuai kebutuhan skripsi pada saat itu. Saat dibuat ulang, teorinya disesuaikan dan ditambah berdasarkan sumber akademik, sebagian terbit sesudah 2014. Karena itu, tahun sumber yang dikutip bisa lebih baru daripada tahun skripsi.

**Disesuaikan:**
- Tanda oktaf jadi tiga register; titik dua dihapus.
- Penalaan memakai hasil pengukuran gamelan, bukan nada standar 12-TET.
- Gantungan jadi garis lengkung dan dibunyikan legato.
- Label birama "4/4" dihapus.

**Ditambahkan:**
- Ombak pengumbang–pengisep.
- Tanda kolotomik: kempli, kempur, dan gong, yang ikut berbunyi saat diputar. Ketiganya bisa dipasang bersamaan pada satu notasi.
- Tanda ulang `||: :||`.
- Laras Gambangan, dengan nada deung dan daing.
- Rentang bilah per instrumen.

Rincian dan sumber tiap perubahan ada di bagian [Perbedaan yang disengaja](#perbedaan-yang-disengaja). Ringkasannya juga tampil di menu **Tentang** di aplikasi.

## Menjalankan

Aplikasi ini harus dibuka lewat server HTTP, bukan `file://`, karena glyph dan audio dimuat dengan `fetch`:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory web
```

Lalu buka http://127.0.0.1:8765. Folder `web/` bisa langsung di-hosting di hosting statis mana pun. Fitur **Share** memerlukan PHP: jalankan `php -S 127.0.0.1:8765 -t web` sebagai gantinya.

Petunjuk lengkap (klik dua kali `jalankan.bat` / `jalankan.command`, browser yang didukung, akses dari tablet, hosting, dan mengatasi masalah) ada di [MENJALANKAN.md](MENJALANKAN.md).

## PWA, versi desktop, dan menu Download

Aplikasi ini tersedia dalam tiga bentuk dengan isi editor yang sama:

| Bentuk | Cara mendapatkan | Menu Download |
|---|---|---|
| **Web** | Dibuka di browser dari hosting | Ada |
| **PWA** (aplikasi web terpasang) | Menu **Download** → **Pasang aplikasi**, atau ikon pasang di bilah alamat Chrome/Edge. Di iPhone/iPad: Bagikan → Tambah ke Layar Utama | Ada |
| **Desktop** Windows, macOS, Ubuntu/Linux | Menu **Download** → pilih installer | Tidak ada; menu tetap seperti sebelumnya |

**PWA:**
- `manifest.webmanifest` berisi nama, ikon (termasuk ikon *maskable* untuk Android), dan warna tema.
- `sw.js` menyimpan semua halaman, glyph, dan sampel suara (±7,5 MB) di cache, sehingga aplikasi tetap bisa dipakai tanpa internet.
  - Halaman, skrip, dan CSS selalu diambil dari jaringan dulu, jadi pembaruan langsung terpakai.
  - Isi `assets/` diambil dari cache. **Naikkan `VERSION` di `sw.js` setiap kali glyph, suara, atau ikon diganti.**
- PWA terpasang di Chrome/Edge juga bisa dipilih untuk membuka berkas `.gnd` langsung dari sistem operasi.
- Pemasangan PWA dan service worker hanya aktif di HTTPS atau `localhost`.

**Menu Download** membaca `download/latest.json` untuk menampilkan installer desktop beserta ukurannya, dan menandai installer yang cocok dengan sistem operasi pengguna. Alamat unduhannya mengarah ke [rilis GitHub](https://github.com/angsagd/editor-gending/releases) lewat kolom `base` di berkas itu. Bila berkas itu tidak ada, setiap baris bertuliskan "belum tersedia". Isi `download/` tidak pernah di-cache service worker.

**Versi desktop** dibuat dengan Electron dari folder `web/` yang sama. Kode dan cara build-nya ada di folder `desktop/` (tidak disertakan di repositori). Di versi desktop, menu Download dan service worker tidak dipakai, dan berkas `.gnd` bisa dibuka dengan klik dua kali.

**Periksa pembaruan** ada di modal **Tentang**, di samping nomor versi. Beberapa detik setelah aplikasi dibuka, pembaruan juga diperiksa diam-diam, dan pemberitahuan muncul bila ada versi baru.
- **Web/PWA:** `version.json` di server dibandingkan dengan `APP_VERSION` di `app.js`. Bila versi di server lebih baru, **Perbarui sekarang** memperbarui service worker, menunggu semua aset baru terunduh, lalu memuat ulang halaman.
- **Desktop:** proses utama Electron (`desktop/updater.js`) memeriksa rilis terbaru di GitHub, lalu mengunduh installer untuk sistem itu. Checksum installer dicocokkan dengan `SHA256SUMS.txt` di rilis sebelum dipasang:
  - **Windows:** installer berjalan senyap dan membuka aplikasi lagi.
  - **macOS:** `GND Bali.app` diganti dari `.dmg`, lalu aplikasi dijalankan ulang. Bila folder aplikasi tidak bisa ditulisi, `.dmg` dibuka untuk dipasang manual.
  - **AppImage:** berkasnya diganti, lalu aplikasi dijalankan ulang.
  - **.deb:** dipasang dengan `pkexec`, yang meminta kata sandi admin. Bila gagal, paket dibuka di aplikasi pemasang.

  Di macOS ada juga menu **GND Bali → Periksa Pembaruan…**.
- **Saat merilis versi baru,** samakan nomor versi di tiga tempat: `APP_VERSION` di `app.js`, `version.json`, dan `desktop/package.json`. Naikkan juga `VERSION` di `sw.js`. Unggah `SHA256SUMS.txt` bersama installer ke rilis GitHub.

Ikon aplikasi (aksara ᬕ di kotak emas, sama dengan logo di kepala halaman) ada di `assets/icons/`. Ikon itu dibuat dari font Noto Serif Balinese; sumber 1024 px-nya ada di `re-tools/app-icon-1024.png`.

## Fitur (setara aplikasi asli)

- Notasi dang/ding/dong/deng/dung/spasi, 3 tingkat oktaf (rendah/sedang/tinggi), dan 8 durasi (¼ sampai 4 ketukan).
- Aturan ketukan (kelompok 4 ketukan): durasi yang tidak pas ditolak, sama seperti aslinya.
- Garis atas otomatis untuk notasi di bawah satu ketukan; ¼ ketukan mendapat garis ganda.
- Gantungan bawah 1–4.
- Klik notasi untuk mengganti nada, oktaf, atau durasi, atau untuk menghapusnya.
- Laras Pelog/Slendro dan instrumen Gangsa/Jublag, memakai sampel asli yang dikompres ke AAC mono.
- Putar/henti dengan highlight notasi yang sedang berbunyi; tempo 30–120 BPM, dengan langkah 5 BPM.
- Buka dan simpan `.gnd` (kompatibel dengan versi Windows), dan cetak.

## Tambahan dibanding aslinya

- Undo/redo dan pintasan keyboard (tekan `?` untuk daftarnya).
- **Berkas** (daftar notasi yang tersimpan di browser):
  - **Penyimpanan:** saat menekan **Baru**, **Buka**, atau memuat berkas dari daftar, notasi yang sedang dikerjakan disalin ke localStorage (`gnd-web-berkas-v1`). Penyimpanan ini terpisah dari draf (`gnd-web-draft-v1`). Bila notasi belum disimpan ke `.gnd`, dialog konfirmasi muncul dulu, dan penyalinan baru terjadi setelah **OK**.
  - **Nama berkas:** judul gending, atau `Tanpa Judul 01`, `Tanpa Judul 02`, dan seterusnya bila belum berjudul.
  - **Yang tidak disalin:** notasi kosong, dan notasi yang isinya sama persis dengan berkas yang sudah ada (mis. baru dimuat dari daftar dan belum diubah).
  - **Menu Berkas:** membuka daftar yang diurutkan dari yang terbaru. Setiap berkas bisa **dimuat** sebagai draf atau **dihapus** (dengan konfirmasi).
  - **Batasan:** data hanya ada di browser itu, dan ikut hilang bila data situs dihapus.
- **Tema terang/gelap** (tombol matahari/bulan sabit di header, sebelah kiri Share; juga di versi desktop): bawaan gelap. Pilihan disimpan di localStorage (`gnd-web-theme-v1`). Kertas, cetakan, dan ekspor tidak ikut berubah.
- **Share** (ikon di paling kanan header; hanya versi web/PWA, tidak ada di versi desktop):
  - **Membagikan:** gending (judul, laras, instrumen, tempo, dan semua notasi) dikirim ke `share.php` dan disimpan sebagai `data/<8 huruf kecil acak>.json`. Alamat browser berubah menjadi `/#/abcdefgh`, dan link-nya disalin ke clipboard.
  - **Isi link tidak pernah berubah.** Bila gending diubah, alamat langsung dibersihkan, dan share berikutnya mendapat nama baru. Share tanpa perubahan memakai link yang sama.
  - **Membuka link:** router membaca hash, lalu mengambil isi dari `share.php?id=abcdefgh`. Notasi yang sedang dikerjakan disalin dulu ke Berkas.
  - **Alamat juga dibersihkan** saat memakai Baru, Buka, Simpan, atau memuat dari Berkas.
  - **Batasan:** perlu server dengan PHP 7.2+ dan internet. Siapa pun yang punya link bisa membukanya. Belum ada penghapusan, masa berlaku, atau pembatasan jumlah share. Ukuran dibatasi 512 KB dan 10.000 notasi.
- **Tombol nada mengikuti laras:** 3×2 untuk Pelog/Slendro (6 tombol) dan 4×2 untuk Gambangan (8 tombol).
- **Tampilan mobile** berlaku untuk lebar layar di bawah 768 px, atau tinggi di bawah 540 px (ponsel melintang). PC dan tablet melintang tetap seperti biasa.
  - Header hanya berisi tombol ☰ dan subjudul. Logo, menu, dan nama berkas pindah ke laci samping (offcanvas) yang ditutup dengan Esc, ketuk area gelap, atau memilih menu.
  - Tombol nada hanya menampilkan aksara, tanpa huruf pintasan dan nama nada.
  - Status bar hanya berisi teks status tanpa label "Status :"; jumlah notasi, durasi, dan tempo disembunyikan. Tombol **Paskan** ditulis `=`.
  - **Panel kontrol ringkas:** hanya tombol nada, oktaf, 8 durasi dalam satu baris, serta ▶ ■ ⌫ ⋯ (atau Hapus/Selesai saat notasi dipilih). Tombol **⋯** membuka lembar **Lainnya** berisi judul, gantungan, kempli/kempur/gong, tanda ulang, tempo, dan pengaturan. Lembar ditutup dengan ✕, Esc, atau ketuk area gelap. Di ponsel tegak, panel ada di bawah kertas, dan lembarnya muncul dari bawah. Di ponsel melintang (tinggi di bawah 540 px), panel ada di kanan kertas, dan lembarnya muncul di sisi kanan.
- **Nada diketik dengan huruf, satu baris keyboard per oktaf.** Hurufnya tertulis langsung di pojok tiap tombol nada dan berganti mengikuti oktaf yang aktif. Mengetik huruf dari baris lain juga memindahkan pilihan oktaf di panel.

  | Oktaf | Pelog / Slendro (ding dong deng dung dang) | Gambangan (ding dong deng deung dung dang daing) |
  |---|---|---|
  | Tinggi | `q w e r t` | `q w e r t y u` |
  | Sedang | `a s d f g` | `a s d f g h j` |
  | Rendah | `z x c v b` | `z x c v b n m` |

  `p` adalah spasi di semua oktaf. Huruf deung/daing (`y u h j n m`) di laras Pelog/Slendro ditolak dengan pesan. Durasi tetap `1`–`8` dan gong `0` (juga `(` `)`). Karena `g` kini dipakai untuk nada, pintasan gantungan pindah ke **`l`** (lengkung). Kempli `-`, kempur `+`, dan tanda ulang `[` `]` tidak berubah.
- **Ganti laras dan instrumen dari keyboard:** `,` Pelog, `.` Slendro, `/` Gambangan; `;` gangsa, `'` jublag. Aturannya sama dengan tombol di panel: pindah dari Gambangan ditolak bila notasi masih berisi deung/daing.
- Menu **Tentang** (di sebelah Bantuan) berisi asal-usul aplikasi, penyesuaian teori saat re-create, serta teori dan sumber akademik yang dipakai.
- Draf tersimpan otomatis di `localStorage`.
- Putar mulai dari notasi yang sedang dipilih.
- **Zoom kertas 50%–200%**: tombol −, persentase (kembali ke 100%), +, dan **Paskan** di pojok kanan bawah, Ctrl/Cmd + `+`/`−`/`0`, atau Ctrl/Cmd + scroll (juga cubit di trackpad) di atas kertas. Zoom hanya mengubah tampilan di layar, tidak memengaruhi cetak, dan ikut tersimpan di draf.
- **Aksara resolusi tinggi (4×, 84×152 piksel)**: glyph asli 21×38 piksel diperbesar dengan `re-tools/make_glyphs.py`. Skrip ini memakai interpolasi halus lalu menajamkan tepinya, sehingga bentuk goresan aslinya tetap sama tetapi tajam sampai 200%. Hasil cetak ikut lebih tajam. Titik oktaf dan spasi digambar ulang sebagai lingkaran pada posisi aslinya. Glyph asli tetap tersimpan di `extracted/Resources/`, dan sumber 21×38 deung/daing di `re-tools/glyph-src/`.

## Perbedaan yang disengaja

- **Tiga tingkat oktaf**: notasi Bali hanya mengenal titik di bawah (oktaf rendah, *pengangkep ageng*), tanpa tanda (sedang), dan titik di atas (tinggi, *pengangkep alit*), menurut Rai (ISI Denpasar) serta Suharta & Yulianti (2011). Tanda dua titik (oktaf 1 dan 5 di aplikasi asli) dihapus. Kode oktaf di berkas tetap 2/3/4 sehingga kompatibel; berkas atau draf lama yang berisi oktaf 1/5 disesuaikan ke rendah/tinggi saat dibuka, disertai pemberitahuan.
- **Rentang bilah per instrumen** (Suharta & Yulianti 2011, ISI Denpasar): gangsa (pemade) 10 bilah, dong rendah sampai ding tinggi; jublag (calung) 5 bilah, ding sampai dang sedang. Oktaf sedang gangsa berbunyi di oktaf III gamelan Peliatan, sedangkan jublag satu oktaf lebih rendah (oktaf II). Notasi di luar rentang bilah tampil pudar di editor, tetapi tidak pudar saat dicetak. Cara membunyikannya dipilih dengan kotak centang **Bunyikan oktaf asli** di panel Pengaturan. Kalau dicentang (bawaan), notasi berbunyi di oktafnya sendiri, sehingga ketiga register selalu berbeda. Untuk gangsa: rendah = oktaf II, sedang = III, tinggi = IV gamelan Peliatan; jublag satu oktaf lebih rendah. Kalau tidak dicentang, notasi dipindah ke oktaf terdekat yang ada di bilah, seperti dimainkan di gamelan sebenarnya, sehingga bisa berbunyi sama dengan nada sejenis di oktaf sebelahnya. Pilihan ini ikut tersimpan di draf.
- Ketukan diberi sedikit jarak antar-kelompok agar garis atasnya tidak menyambung.
- **Simpan Sebagai** dan **Ekspor PNG** dihapus. Sebagai gantinya ada menu **Berkas** (lihat di atas).
- **Penalaan dari pengukuran akademik**: sampel asli disetel 12-TET (A=440). Versi web menggesernya ke frekuensi gamelan sungguhan. Pelog memakai gong kebyar Peliatan (Vitale & Sethares 2021), yang menempatkan ding sebagai nada terendah dan dang tertinggi dalam satu gembyang. Slendro memakai rata-rata interval gender wayang (Kartawan 2014). Sampel `PELOG/U5` yang cacat tidak dipakai.
- **Ombak**: setiap nada dibunyikan berpasangan, pengumbang dan pengisep. Pelog berselisih sekitar 8 Hz (Vitale & Sethares 2021) dan Slendro sekitar 6 Hz (Kartawan 2014), sehingga terdengar ombak seperti gamelan Bali. Ombak Gambangan disamakan dengan Pelog karena sumbernya tidak memberi angka.
- **Tanda kolotomik**: kempli (–) dan kempur (+) di atas nada, gong berupa nada dalam kurung, mengikuti I Wayan Rai S., *Tabuh Telu Pegongan* (ISI Denpasar). Kempli, kempur, dan gong bisa dipasang bersamaan pada satu notasi. Bila kempli dan kempur sama-sama ada, garis kempli diletakkan di atas tanda +. Tanda ini disimpan di bagian ke-4 berkas (`…;Judul;Pelog;3k 7g`); satu notasi dengan beberapa tanda ditulis sebagai beberapa kode, mis. `7p 7g`. Berkas Pelog/Slendro **tanpa** tanda tetap terbaca aplikasi Windows. Berkas **dengan** tanda, nada deung/daing, atau laras Gambangan tidak terbaca.
- **Bunyi kempli, kempur, dan gong**: saat diputar, tanda kolotomik ikut berbunyi bersama nadanya. Ketiganya disintesis di browser karena tidak ada sampel rekaman. Bunyinya dibuat dari gelombang sinus dengan parsial tak-harmonis, peluruhan, dan bunyi pukulan, sehingga mirip tetapi tidak sama dengan gamelan asli. Nilainya perkiraan telinga, bukan pengukuran:
  - kempli: pendek dan kering (±620 Hz, ±0,2 detik);
  - kempur: rendah dengan ombak (±146 Hz, ±2,6 detik);
  - gong: sangat rendah dan panjang, dengan ombak lambat dan nada yang sedikit turun setelah dipukul (±66 Hz, ±6,5 detik).

  Bunyi ini tidak diredam oleh nada berikutnya, jadi gong tetap berdengung setelah lagu selesai. Kotak centang **Bunyikan kempli, kempur, gong** dan slider **Volume tanda** (bawaan 80%) ada di panel Pengaturan dan ikut tersimpan di draf. Saat tanda dipasang dengan **Suara tombol notasi** aktif, bunyinya terdengar sebagai contoh. Semua suara kini melewati limiter agar nada yang bertumpuk tidak pecah (clipping).
- **Tanda ulang `||:` `:||`**: tanda pengulangan lagu (contoh notasi Rai; Kusuma, Sudirga & Diana Putra 2023, bersumber Rembang 1985). Bagian di antara keduanya diputar dua kali; `:||` tanpa pasangan kembali ke awal lagu. Disimpan di bagian ke-4 berkas sebagai `0[` dan `7]`.
- **Laras Gambangan**: pelog saih pitu dengan 7 nada, ding‑dong‑deng‑deung‑dung‑dang‑daing. Nada pemero deung ditulis dengan suku ilut, daing dengan pepet (Kusuma, Sudirga & Diana Putra 2023, *Pensi* 3(2), ISI Denpasar, Tabel 1, bersumber Rembang 1985). Glyph keduanya dibuat dari font Noto Serif Balinese. Penalaannya memakai skala "Pelog Saih Pitu Gambang" (DaMuSc/Rechberger 2018) dengan ding dipatok ke ding Pelog. Laras ini punya sampel suara sendiri di `assets/audio/<instrumen>/gambangan/` (7 nada × 5 oktaf), dibuat dari sampel Pelog gamelan yang sama dengan `re-tools/make_gambangan_samples.py`. Setiap sampel Pelog terdekat digeser nadanya ke nada pengumbang Gambangan, sehingga deung dan daing kini punya sampel sendiri yang sudah tertala.
- **Gantungan sebagai garis lengkung (ligatura)**: tidak ada sumber akademik notasi Bali yang mendefinisikan "gantungan" sebagai tanda notasi. Dalam aksara Bali, gantungan adalah huruf yang melekat di bawah aksara dasar. Dalam karawitan Jawa, "gantungan" berarti satu nada yang ditahan. Fungsi gantungan di aplikasi ini, yaitu menghubungkan beberapa nada lintas ketukan, paling dekat dengan **garis lengkung di bawah lambang nada untuk menggabungkan nada yang berbeda** (ligatura/legato) dalam notasi karawitan Indonesia. Karena itu kurung siku diganti garis lengkung, dan saat diputar nada-nada di dalamnya dibunyikan bersambung (tidak diredam). Format berkas tidak berubah.
- **Tanpa label "4/4"**: notasi Bali tidak memakai tanda birama, jadi label itu dihapus. Pengelompokan 4 ketukan tetap dipakai.
- Tempo pemutaran tepat sesuai ketukan. Aslinya menambahkan 200 ms di setiap notasi.

## Menyimpan berkas

- **Chrome/Edge desktop:** memakai dialog simpan bawaan. Ctrl+S berikutnya langsung menimpa berkas yang sama.
- **Firefox, Safari, dan browser lain:** setiap Simpan **mengunduh** salinan baru. Browser mungkin menamainya `nama (1).gnd`; ini keterbatasan browser tersebut, bukan bug.
- Kecocokan dengan versi Windows bisa dicek dengan `python3 re-tools/gnd_original_check.py berkas.gnd`, yang menerapkan aturan baca aplikasi C# asli.

## Hasil pengujian

Pengujian terakhir: **19 Desember 2026**, versi dengan aksara 4× dan zoom 50–200%. Pintasan huruf per oktaf diuji ulang di hari yang sama setelah diganti. Hasilnya sekitar 135 pemeriksaan, **semuanya lolos**. Tidak ada galat di konsol.

**Cara menguji:** aplikasi dijalankan lewat `python3 -m http.server` dan diuji di browser berbasis Chromium. Penyimpanan diuji dengan File System Access API dan unduhan cadangannya. Untuk itu dialog simpan/buka, unduhan, `confirm`, dan `print` disimulasikan di dalam halaman. Pengujian lain:

- Bunyi dicek dengan mencatat sampel dan `playbackRate` setiap nada yang diputar.
- Masukan diuji lewat event keyboard dan mouse simulasi, ditambah tekanan tombol keyboard sungguhan.
- Tampilan dicek dengan tangkapan layar, termasuk di zoom 200%.

| Area | Yang diuji | Hasil |
|---|---|---|
| Keadaan awal | 0 notasi, Pelog, gangsa, oktaf sedang, durasi 1, 60 BPM, zoom 100%, "Bunyikan oktaf asli" dicentang, deung/daing tersembunyi, undo nonaktif | ✅ |
| Menulis notasi | Huruf per baris oktaf (`q`… tinggi, `a`… sedang, `z`… rendah, `p` spasi), dengan huruf di tiap tombol nada yang berganti mengikuti oktaf; oktaf panel ikut baris huruf; huruf deung/daing di Pelog/Slendro ditolak dengan pesan; oktaf ↑↓ berhenti di rendah/tinggi; 8 durasi (tombol 1–8); durasi yang tidak pas dengan ketukan ditolak dengan pesan | ✅ |
| Tanda kolotomik & ulang | Kempli `-`, kempur `+`, gong `0`/`(`/`)` beserta tombolnya; tekan lagi untuk melepas; `[` `]` untuk `‖:` `:‖`; tanda dipasang di notasi terpilih atau notasi terakhir | ✅ |
| Gantungan | Tombol `l` dan pilihan 1–4; gantungan bersambung ditolak; garis lengkung tergambar | ✅ |
| Mengedit | Pilih dengan klik/panah; klik ulang atau Esc untuk batal pilih; ganti nada/oktaf/tanda; hapus (ditolak bila merusak ketukan); Backspace; undo/redo dengan Ctrl/Cmd+Z, Ctrl+Shift+Z, Ctrl+Y, dan tombol | ✅ |
| Judul | `;` dan baris baru dibuang; nama berkas mengikuti judul; judul tampil di kertas; bisa di-undo; tanda "belum disimpan" muncul | ✅ |
| Laras | Pelog/Slendro/Gambangan; deung/daing hanya bisa di Gambangan; pindah laras ditolak bila notasi berisi deung/daing | ✅ |
| Rentang bilah | Keterangan gangsa Pelog 10 nada (dong rendah – ding tinggi), jublag 5 nada (ding – dang sedang), gangsa Gambangan 14 nada; notasi di luar bilah tampil pudar dan diberi keterangan, tetapi tidak pudar di cetakan | ✅ |
| Suara (oktaf asli) | Pelog dan Slendro: 15 nada (5 × 3 register) berbunyi berbeda semua. Gambangan: 21 nada dari sampel Gambangan sendiri (`playbackRate` 1). Jublag satu oktaf di bawah gangsa | ✅ |
| Suara (oktaf asli dimatikan) | Nada di luar bilah dipindah ke oktaf bilah terdekat: gangsa ke bilah 10/14 nada, jublag ke oktaf sedang | ✅ |
| Ombak | Pengisep selalu lebih tinggi dari pengumbang di setiap nada | ✅ |
| Pemutaran | Urutan dengan tanda ulang (`i ‖:o e:‖ u` → i o e o e u); 60 BPM = 1 detik per ketukan; tempo 30–120 BPM dengan tombol nonaktif di batas; klik angka tempo kembali ke 60; putar dari notasi terpilih; sorotan merah berjalan; Spasi/■ untuk berhenti; nada dalam gantungan tidak diredam (legato); putar notasi kosong menampilkan pesan; suara tombol bisa dinyalakan/dimatikan | ✅ |
| Tata letak mobile (20 Des) | 375×812: tombol Gambangan 4×2 dan Pelog 3×2 tanpa huruf/nama; header hanya ☰ + subjudul; laci terbuka dengan fokus di "Baru", pintasan huruf diabaikan saat laci terbuka, Esc/area gelap/memilih Bantuan menutupnya; status tanpa label, Notasi/Durasi/Tempo tersembunyi, tombol `=`; tidak ada gulir horizontal halaman. 812×375 memakai tata letak mobile. 1024×768 dan 1366×800 tetap seperti sebelumnya; 4×2 Gambangan muat di panel 320 px dengan huruf dan nama | ✅ |
| Panel ringkas (20 Des) | 375×812: panel berisi nada, oktaf, durasi, ▶ ■ ⌫ ⋯; kertas setinggi 491 px; ⋯ membuka lembar (fokus ke ✕) berisi Judul, Gantungan, Tanda, Tempo, Pengaturan; mengetik judul dan memasang kempur dari lembar berfungsi; Esc (fokus kembali ke ⋯), area gelap, dan ✕ menutup lembar. 812×375: panel kanan 325 px tanpa gulir, kertas 487 px, lembar di sisi kanan. 1024×768 dan 1366×800: ⋯ tersembunyi dan tidak membuka apa pun, tempo kembali di samping ▶, urutan grup sama seperti sebelumnya | ✅ |
| Berkas (22 Des) | Menu tanpa Simpan Sebagai dan Ekspor PNG; konfirmasi ditolak → draf tetap dan tidak ada berkas tersalin; OK → draf disalin lalu dikosongkan; nama "Tanpa Judul 01", judul gending, lalu "Tanpa Judul 02"; draf kosong tidak disalin; daftar urut terbaru dengan jumlah notasi, laras, waktu; Muat mengisi draf (judul, notasi, tidak kotor) dan menutup dialog; memuat berkas yang sama tanpa perubahan tidak membuat salinan; draf yang diubah lalu memuat berkas lain → konfirmasi lalu salinan baru; Hapus dibatalkan → tetap, OK → terhapus dari daftar; Buka menyalin draf sebelum dialog berkas; kunci draf dan berkas terpisah | ✅ |
| Versi 1.4.0 (22 Des) | **Tanda gabungan:** `-` `+` `0` pada satu notasi → kempli, kempur, dan gong terpasang bersama (tiga tombol menyala, `aria-pressed`). Menekan `-` lagi hanya melepas kempli. Di kertas, garis kempli di atas tanda +, tidak bertabrakan dengan titik oktaf tinggi. Saat diputar, ketiga bunyi mulai bersamaan (13 osilator pada detik yang sama). Simpan menulis `3k 3p 3g`, dan membukanya kembali memulihkan tanda yang sama. Berkas `.gnd` versi lama (`0k 1p 2g`) serta draf/Berkas versi lama dengan `k` (3 = gong) terbaca benar. **Tempo:** 60 → + → 65; batas 120 dan 30 BPM dengan tombol nonaktif; klik angka kembali ke 60; tempo lama 1250 ms terbaca 48 BPM, lalu + → 50 dan − → 45, 40; Berkas lama 750 ms → 80 BPM. **Sidebar:** tidak ada lagi teks keterangan (`.note`) di panel maupun lembar ⋯; rentang bilah pindah ke tooltip tombol instrumen; keterangan gantungan, tanda, tempo, dan rentang bilah ada di Bantuan. Tata letak 1366×800, 375×812, dan 812×375 tanpa gulir horizontal; tidak ada galat konsol | ✅ |
| Bunyi kolotomik (20 Des) | Kempli/kempur/gong berbunyi tepat pada waktu notasi bertanda (detik 0, 3, 5 / 2 / 7 pada 60 BPM); gong tetap berdengung setelah lagu selesai; puncak sinyal 0,86 setelah limiter (sebelumnya 1,27 tanpa tanda, artinya clipping); volume 0% dan kotak centang mati sama-sama tanpa bunyi tanda; slider nonaktif saat dimatikan; pengaturan tersimpan di draf; tombol ■ menghentikan dengungan gong; memasang tanda membunyikan contoh; panah di slider tidak mengubah oktaf; undo mengembalikan tanda | ✅ |
| Simpan | Ctrl+S pertama membuka dialog; Simpan berikutnya menimpa berkas yang sama tanpa dialog; dialog dibatalkan → tetap "belum disimpan"; tanpa File System Access → diunduh; isi berkas sesuai format | ✅ |
| Buka | Konfirmasi bila ada perubahan; tanda kolotomik/ulang/gantungan terbaca; oktaf 1/5 lama disesuaikan ke rendah/tinggi dengan pemberitahuan; format asli 3 bagian dengan CRLF; input file biasa sebagai cadangan | ✅ |
| Versi web 1.5.0: Share (22 Des) | **Server:** simpan dan baca kembali (termasuk aksara dan tanda kutip); nama yang sudah ada tidak ditimpa (tabrakan dipaksa); nama tidak valid, isi rusak, kiriman terlalu besar, metode lain, dan folder tanpa izin tulis ditolak dengan pesan. **Browser:** share mengubah alamat dan menyalin link; share tanpa perubahan → link sama; edit notasi atau tempo → alamat bersih, lalu share → nama baru; zoom tidak membersihkan alamat; Baru, Buka, Simpan, dan Muat berkas membersihkan alamat; membuka link menyalin draf lama ke Berkas; muat ulang halaman tidak membuat salinan; mengedit saat memuat membatalkan pemuatan; link salah atau tidak ada, server mati, dan server tanpa PHP → pesan yang jelas. Tombol tampil di 375×812 dan 812×375 tanpa gulir horizontal | ✅ |
| Versi web 1.5.1: cache (22 Des) | Server tiruan dengan header seperti hosting (`max-age` 30 hari untuk JS/CSS): dari 1.5.1 ke versi berikutnya, kode dan CSS baru terpakai pada kunjungan pertama, dan service worker ikut berganti. Dari 1.5.0, versi baru terpakai pada kunjungan kedua, tanpa campuran berkas lama dan baru. Cache luring hanya menyimpan satu salinan tiap berkas | ✅ |
| Versi web 1.6.0: tema terang/gelap (24 Des) | Tombol mengganti tema dan ikonnya, pilihan bertahan setelah dimuat ulang, kertas tetap sama; tampilan diperiksa pada lebar 1280, 800, dan 375 piksel; menu tetap satu baris mulai 768 piksel. Versi desktop belum diuji | ✅ |
| Berkas rusak | Ditolak dengan pesan: ekstensi bukan `.gnd`, kode notasi salah, durasi tidak pas ketukan, deung di laras Pelog, struktur salah, tanda merujuk notasi yang tidak ada | ✅ |
| Cetak | Per baris (`print-row`, lebar 862) tanpa kursor/pilihan/pudar; tampilan editor pulih setelah cetak | ✅ |
| Zoom | Langkah 100→200% dengan tombol + nonaktif di 200%, minimum 50% dengan tombol − nonaktif; lebar kertas tepat 2× di 200%; Ctrl/Cmd `+` `=` `−` `0` (tidak ikut memasang kempur/kempli/gong); Ctrl+scroll memperbesar dan scroll biasa tidak; klik persentase kembali ke 100%; Paskan memuatkan kertas di layar; klik memilih notasi yang tepat di 200%; aksara tetap tajam | ✅ |
| Aksara 4× | Semua glyph 84×152 piksel, termasuk deung/daing dan varian titik atas/bawah | ✅ |
| Draf | Setelah dimuat ulang, notasi, judul, instrumen, "oktaf asli", tempo, zoom, dan tanda "belum disimpan" pulih. Draf berisi nilai tidak valid (oktaf 1/5, gantungan salah, tempo/zoom di luar batas, laras huruf kecil) dibersihkan. Draf yang bukan JSON diabaikan tanpa galat | ✅ |
| Kompatibilitas Windows | Berkas Pelog/Slendro tanpa tanda lolos `gnd_original_check.py`. Berkas dengan tanda atau laras Gambangan tidak lolos; ini memang batasan yang disengaja (lihat di atas) | ✅ |

**Catatan:** setelah aksara diganti, browser yang pernah membuka editor mungkin masih menampilkan aksara lama dari cache. Tekan Ctrl+Shift+R (Mac: Cmd+Shift+R) sekali untuk memuat ulang.
