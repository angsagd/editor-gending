# GND Bali — Editor Notasi Gending Bali

Editor notasi gending Bali untuk menulis, mendengarkan, menyimpan, mencetak, dan mengekspor notasi laras **Pelog**, **Slendro**, dan **Gambangan**. Versi web ini dibuat ulang (*re-create*) oleh Gde Sastrawangsa pada tahun 2026. Sumbernya adalah aplikasi desktop Windows yang disusun pada tahun 2014 oleh I Made Gede Yudiyana untuk skripsi di ITB STIKOM Bali.

**Coba langsung:** https://gending.bakpasir.web.id/

Aplikasi ini bisa dipakai di browser, dipasang sebagai aplikasi (PWA) yang tetap jalan tanpa internet, atau diunduh sebagai aplikasi desktop untuk Windows, macOS, dan Ubuntu/Linux. Untuk memasang atau mengunduh, buka menu **Download** di aplikasinya.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [web/README.md](web/README.md) | Fitur, asal-usul dan penyesuaian teori, perbedaan dengan aplikasi asli, PWA dan menu Download, format berkas, hasil pengujian |
| [web/MENJALANKAN.md](web/MENJALANKAN.md) | Cara menjalankan di komputer sendiri, browser yang didukung, akses dari tablet/HP, memasang di hosting, dan mengatasi masalah |
| [Reverse engineering](#reverse-engineering-aplikasi-asli) (di bawah) | Analisis aplikasi desktop asli: isi installer, arsitektur, format notasi dan berkas `.gnd`, audio, glyph, bug, dan verifikasi teori |

Isi repositori:
- `web/`: seluruh aplikasi (HTML, CSS, JS, glyph, dan sampel suara). Tidak perlu build; cukup disajikan lewat server HTTP statis. Fitur Share memerlukan PHP (`share.php`, menyimpan ke `web/data/`).
- `web/download/`: `latest.json`, yang dibaca menu Download. Installer desktopnya ada di [GitHub Releases](https://github.com/angsagd/editor-gending/releases), bukan di repositori.

## Lisensi

Kode versi web ini dirilis dengan [lisensi MIT](LICENSE) © 2026 Gde Sastrawangsa. Kode boleh dipakai, diubah, dan disebarkan ulang, termasuk untuk keperluan komersial, asalkan pemberitahuan hak cipta dan teks lisensinya tetap disertakan. Perangkat lunak ini disediakan apa adanya, tanpa jaminan.

Aplikasi desktop asli (2014) adalah karya I Made Gede Yudiyana. Sampel suara gamelan dan bentuk aksara nada di `web/assets/` berasal dari aplikasi asli tersebut: sebagian dikompres, diperbesar, atau ditala ulang. Lisensi MIT di atas berlaku untuk karya re-create ini.

## Reverse engineering aplikasi asli

### 1. Ringkasan

| Item | Temuan |
|---|---|
| Produk | **GND Bali** v1.0.0 — *Editor Notasi Gending Bali* |
| Pembuat (MSI) | `BALE DIGITAL` |
| Asal kode | Proyek skripsi; path PDB: `D:\DESKTOP APP\APLIKASI SKRIPSI FIX\...\24Feb2014 Sianga\editorNotasiGendingBali\` |
| Teknologi | C# WinForms, .NET Framework 4.0 Client Profile, x86 |
| Installer | Visual Studio Setup Project (`setup.exe` = bootstrapper VS, `GND Bali.msi`) |
| Tanggal build MSI | 1 Feb 2018 (kode © 2014) |

Temuan terpenting: **MSI ikut membawa source code C# lengkap** (`.cs`, `.csproj`, `.resx`, `.pdb`). String unik di `editorNotasiGendingBali.exe` cocok dengan source tersebut, jadi tidak perlu dekompilasi IL.

### 2. Isi file `Release/`

#### `setup.exe` (418 KB)
Bootstrapper standar Visual Studio (`vsbootstrapper`). Ia hanya:
1. Mengecek registry `HKLM\Software\Microsoft\NET Framework Setup\NDP\v4\Client`.
2. Kalau belum ada, mengunduh/memasang *.NET Framework 4 Client Profile*.
3. Menjalankan `msiexec` untuk `GND Bali.msi`.

#### `GND Bali.msi` (161 MB)
- `UpgradeCode {D4485CD1-95F3-4E3B-B707-3812CB314E03}`, `ProductCode {36A6B2E9-B314-4AC5-B1E3-92F1687ED2E1}`
- Satu CAB tertanam (112 file, kompresi MSZIP).
- Shortcut “GND Bali” dipasang di Desktop, Start Menu, dan folder instalasi.

Hasil ekstraksi (struktur folder sama dengan hasil instalasi) ada di folder `extracted/` (tidak disertakan di repositori):

```
extracted/
├── editorNotasiGendingBali.exe     # aplikasi (732 KB)
├── editorNotasiGendingBali.pdb     # debug symbols
├── editorNotasiGendingBali.csproj  # ← source ikut terkirim
├── Program.cs, editorUtama.cs (3173 baris), editorUtama.Designer.cs
├── editorUtama.resx, Properties/*.cs, Properties/Resources.resx
├── help/Tutorial Penggunaan Aplikasi Editor Notasi Gending Bali.chm
├── GANGSA/{PELOG,SLENDRO}/{A,I,U,E,O}/{X}1..5.wav   # 50 sampel
├── JUBLAG/{PELOG,SLENDRO}/{A,I,U,E,O}/{X}1..5.wav   # 50 sampel
└── Resources/                      # 151 gambar diekstrak dari .exe
```

`Resources/` tidak ada di MSI. Gambar-gambar ini saya ekstrak dari blob `.resources` di dalam `.exe`: glyph aksara, garis, gantungan, dan skin UI.

### 3. Arsitektur aplikasi

Satu form saja (`editorUtama`), tanpa model data terpisah. Seluruh state disimpan di **`TextBox` tersembunyi `textEditor`** sebagai string kode notasi. Tiap notasi digambar sebagai `PictureBox` yang ditaruh di `panelNotasi`, dan `Name` PictureBox itu berisi kode notasinya.

Fitur menu:
- **Berkas**: Baru, Buka, Simpan, Simpan Sebagai (`.gnd`), Simpan Sebagai Gambar (JPG/PNG per halaman), Pratinjau Cetak, Cetak, Keluar
- **Pengaturan**: Laras (Pelog/Slendro), Instrumen (Gangsa/Jublag), Suara tombol, Tempo (Naik/Turun/Standar)
- **Bantuan**: membuka file CHM

### 4. Format kode notasi

Tiap notasi adalah token yang dipisah spasi:

```
<id>-<nada><oktaf><durasi><gantungan>
```

| Field | Nilai | Arti |
|---|---|---|
| `id` | 0,1,2,… | Urutan; **wajib sama dengan indeks** (dicek saat dibuka) |
| `nada` | `a` `i` `o` `e` `u` `s` | dAng, dIng, dOng, dEng, dUng, `s` = spasi/rest |
| `oktaf` | 1–5 | 3 = tengah; 1–2 = titik di bawah; 4–5 = titik di atas |
| `durasi` | 0–7 | indeks tabel durasi di bawah |
| `gantungan` | 0–4 | 0 = tanpa; 1–4 = jenis gantungan bawah |

Tabel durasi (`listDurasi`), dengan 1 ketukan = 100 px:

| idx | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| ketukan | 1/4 | 1/2 | 3/4 | 1 | 1.5 | 2 | 3 | 4 |

Validasi saat input: jumlah durasi dalam satu ketukan tidak boleh melewati batas ketukan (`(posisi + durasi) % 100 == 0 || < 100`). Garis atas (pembagi ketukan) dan gantungan digambar otomatis dari posisi itu.

### 5. Format berkas `.gnd`

Teks polos, satu baris, tiga field dipisah `;`:

```
<kode notasi dipisah spasi>;<judul gending>;<Pelog|Slendro>
```

Contoh (lihat [`contoh.gnd`](contoh.gnd)):
```
0-i330 1-o330 2-e330 3-u330 4-a430 ;Contoh Gending;Pelog
```

Validasi saat dibuka (`prosesBukaBerkas`):
- Harus tepat 3 field.
- Tiap token panjangnya `len(id) + 5`, `id` numerik dan sama dengan indeksnya.
- nada ∈ {a,i,u,e,o,s}, oktaf 0–5, durasi 0–7.
- Notasi lalu “diketik ulang” lewat jalur input yang sama, sehingga aturan ketukan ikut dicek.

Catatan: karakter `;` di judul akan merusak file karena tidak di-escape.

### 6. Audio

- Diputar dengan `System.Media.SoundPlayer` dari path relatif `"{GANGSA|JUBLAG}/{PELOG|SLENDRO}/{N}/{N}{oktaf}.wav"`. Akibatnya aplikasi harus dijalankan dengan working directory di folder instalasi.
- Semua WAV: IEEE float 32-bit, stereo, 44.1 kHz, 6 detik (~2 MB per file).
- Playback memakai `Timer`: interval = `durasi × tempo + 200 ms`. `tempo` default 1000 ms per ketukan, bisa diatur dari 750 sampai 2000 dengan langkah 250.

Analisis nada dasar (FFT) menunjukkan sampel ini **disetel ke 12-TET Barat (A=440 Hz)**, bukan tuning gamelan asli:

| Laras | dIng | dOng | dEng | dUng | dAng |
|---|---|---|---|---|---|
| Pelog (okt 3) | 554.9 (C#5) | 588 (D5) | 659.5 (E5) | 830.9 (G#5) | 440 (A4)* |
| Slendro (okt 3) | 440 (A4) | 494.5 (B4) | 554.9 (C#5) | 659.5 (E5) | 740 (F#5) |

\* Pada Pelog, `dAng` di oktaf yang sama justru satu oktaf **di bawah** `dIng`. Kemungkinan ini kekeliruan pemetaan sampel.
Ada anomali lain: `PELOG/U/U5.wav` terukur ~2488 Hz, padahal seharusnya ~3322 Hz. Di Jublag, pitch file yang sama tidak terdeteksi wajar.

### 7. Glyph aksara

`Resources/{dang,ding,dong,deng,dung}{B2,B1,,A1,A2}.png` adalah aksara notasi Bali (ᬤᬂ dst.). Titik di bawah atau di atas menandai oktaf. Varian berakhiran `p` (mis. `dangp.png`) adalah versi “sedang diputar” (highlight). Pemetaan oktaf ke file: 1→`B1`, 2→`B2`, 3→tanpa akhiran, 4→`A1`, 5→`A2`.
Pemetaan bawahnya terbalik secara visual: `B1` punya 1 titik, `B2` punya 2 titik. Akibatnya oktaf terendah (1) justru tampil dengan 1 titik. Versi web ([web/](web/)) memperbaiki ini.

### 8. Bug / kelemahan yang terlihat

1. Path WAV relatif ke working directory, bukan ke lokasi `.exe`.
2. Semua `catch` menelan exception tanpa log (mis. `lansungSimpanBerkas`).
3. Pemisah `;` dan spasi tidak di-escape.
4. Saat mengganti notasi (`cekInputNotasi`, cabang edit), yang dikirim ke `pilihGmbrAksara` adalah **indeks** durasi, padahal cabang input biasa mengirim **label** durasi (`"1/4"`).
5. Source code dan PDB ikut terdistribusi di installer.
6. `tampilFileName` menambahkan akhiran `"...txt"` pada nama `.gnd` yang panjang.
7. Menu Keluar: bila memilih "Ya, simpan" lalu dialog simpan dibatalkan, aplikasi tetap keluar dan notasi hilang.
8. Menutup jendela lewat tombol X tidak menanyakan apa pun, karena kode konfirmasinya dikomentari (`editorUtama_FormClosed`).
9. Pemutaran menambahkan 200 ms di setiap notasi (`addInterval`), sehingga tempo tidak akurat.
10. `SoundPlayer` hanya bisa membunyikan satu suara, sehingga nada sebelumnya terpotong mendadak.

### 9. Cara mereproduksi ekstraksi

Script yang dipakai (Python + `olefile`, CAB diekstrak dengan `bsdtar` bawaan macOS):
- Decode nama stream MSI (base-64 MSI) → baca `_StringPool` dan `_StringData` → baca tabel `File`, `Component`, `Directory`.
- Ekstrak stream CAB → `tar -xf` → ganti nama tiap file dari *File key* ke nama asli dan pindahkan ke direktorinya.
- Baca blob `.resources` (magic `0xBEEFCACE`) di `.exe` → potong PNG/ICO per nama resource.

### 9. Verifikasi teori terhadap referensi

Sumber yang dipakai:
- **[Bantuan]** berkas bantuan aplikasi (`help/*.chm`), halaman "Pengenalan Notasi Gending Bali" dan "Cara membuat notasi".
- **[Rai]** I Wayan Rai S., *Tabuh Telu Pegongan dalam Karawitan Bali*, ISI Denpasar, bagian "Penjelasan Singkat Tentang Notasi" (hlm. xviii–xix).
- **[Rindik]** Yusadara dkk., "Aplikasi Musik Editor Gamelan Rindik dengan Notasi Bali Berbasis Android", JUTIK Undhira, hlm. 391.
- **[Wiki]** Wikipedia: *Pelog*, *Slendro*, *Gamelan gong kebyar*.

| Aspek | Implementasi | Referensi | Status |
|---|---|---|---|
| Aksara nada | ding=ulu, dong=tedong, deng=taleng, dung=suku, dang=carik | Sama persis di [Rai] dan [Rindik] | ✅ Benar |
| Tanda oktaf dasar | titik bawah = rendah, tanpa titik = tengah, titik atas = tinggi | Sama di [Rai] | ✅ Benar |
| Tanda 2 titik (oktaf 1 & 5) | Asli: oktaf 1 = 1 titik, oktaf 2 = 2 titik. Web: dibalik | [Rai] hanya mendefinisikan ±1 oktaf | ⚠️ Perluasan; pembalikan di versi web logis tetapi tidak ada sumber eksplisit |
| Urutan nada | ding‑dong‑deng‑dung‑dang naik | [Wiki]: gembyang mulai dari ding, naik sampai dang | ✅ Benar |
| Letak dang terhadap ding pada oktaf yang sama | Asli: dang di bawah ding (A4 < C#5). Web: dang di atas dung | [Bantuan] menulis Pelog "a i o e u a'" = do mi fa sol si do' (dang = do dasar). [Wiki] menaruh dang di puncak gembyang | ❓ Sumber bertentangan; perlu keputusan |
| Interval Pelog | sampel 12‑TET: dang A, ding C#, dong D, deng E, dung G# = do mi fa sol si | Cocok dengan [Bantuan]. Selisir sesungguhnya tidak 12‑TET dan berbeda antar perangkat gamelan [Wiki] | ⚠️ Pendekatan, diakui [Bantuan] ("tidak dengan nada yang sempurna") |
| Interval Slendro | ding A, dong B, deng C#, dung E, dang F# = do re mi sol la | Cocok dengan [Bantuan]. Slendro aslinya mendekati 5 langkah hampir sama besar [Wiki] | ⚠️ Pendekatan kasar |
| Ombak (pengumbang/pengisep) | tidak ada, satu sampel per nada | Instrumen Bali dimainkan berpasangan dengan penalaan berbeda [Wiki] | ⚠️ Disederhanakan |
| Laras Gambangan | tidak tersedia | Disebut di [Bantuan] sebagai laras ketiga | ❌ Tidak diimplementasikan (asli juga tidak) |
| Birama | 4/4, 2 birama per baris, garis nilai di atas nada | [Rai]: notasi Bali bersifat preskriptif; gilak 8 ketukan per gongan | ⚠️ Konvensi Barat/notasi angka, bukan tradisi Bali |
| Tanda kolotomik | tidak ada | [Rai]: kempli "‑" dan kempur "+" di atas nada, gong "(.)" | ❌ Tidak ada |
| Rentang instrumen | 5 oktaf untuk gangsa dan jublag | Gangsa 10 bilah, 2 oktaf; jublag 1 oktaf, 5 bilah [Wiki] | ⚠️ Melebihi rentang instrumen asli |
| Gantungan | busur di bawah N nada | Tidak dibahas di sumber yang ditemukan | ❓ Belum terverifikasi |

#### 9.1 Perubahan versi web setelah verifikasi

Atas permintaan pengguna, versi web kini mengikuti sumber akademik, bukan teori di bantuan versi C#.
Sumber tambahan:
- **[V&S]** Vitale & Sethares 2021, "Balinese Gamelan Tuning", *Analytical Approaches to World Music* 9(2), Fig. 7. Berisi frekuensi gong kebyar Peliatan dan menyatakan ding sebagai nada terendah.
- **[Kartawan]** I Made Kartawan 2014, *Tuning in Gender Wayang*, tesis MA UBC, Tabel 3.2 dan bab ombak.

| Aspek | Sebelum | Sekarang |
|---|---|---|
| Letak dang (Pelog) | Asli: di bawah ding | Di puncak gembyang, di atas dung, sesuai [V&S]: urutan i-o-e-u-a dengan ding terendah |
| Penalaan Pelog | 12-TET (do mi fa sol si) | Frekuensi terukur Peliatan, oktaf notasi 1–5 = oktaf I–V [V&S]. Oktaf 5 selain ding diekstrapolasi ×2 |
| Penalaan Slendro | 12-TET (do re mi sol la) | Interval begbeg [Kartawan], 223 / 251,3 / 230,6 / 238 / 270 cent, dinormalkan ke 1200, dengan ding tengah = 440 Hz |
| Ombak | tidak ada | Pengumbang + pengisep dibunyikan bersamaan: Pelog sesuai tabel (sekitar 8 Hz), Slendro +6 Hz (pengumbang lambat [Kartawan]) |
| Tanda kolotomik | tidak ada | kempli "–", kempur "+", gong "( )" [Rai]; disimpan di bagian ke-4 berkas |
| Label 4/4 | ada | dihapus; notasi Bali tidak memakai tanda birama [Rai] |

Tambahan berikutnya:
- **[Pensi]** I Putu Budi Satya Kusuma, I Komang Sudirga & I Wayan Diana Putra 2023, "Pembelajaran Gamelan Gong Kebyar Berbasis Metode Inovatif Notasi Dingdong pada Sekaa Gong Mredhu Kumara", *Pensi* 3(2), 88–98, ISI Denpasar, [doi:10.59997/pensi.v3i2.1111](https://doi.org/10.59997/pensi.v3i2.1111), Tabel 1 dan 2 (bersumber Rembang 1985). Isinya: 7 nada pokok (3 ding/ulu, 4 dong/tedong, 5 deng/taleng, 6 deung/suku ilut, 7 dung/suku, 1 dang, 2 daing/pepet), serta simbol "|| … ||" untuk pengulangan lagu.
- **[Ghurnita]** Radha 2023, *Ghurnita* 3(3). Menyebut deung (6) dan daing (2) sebagai nada pemero saih pitu.
- **[DaMuSc]** "Pelog Saih Pitu Gambang" (Rechberger 2018): 0, 186, 320, 502, 707, 816, 996 cent.

| Aspek | Implementasi |
|---|---|
| Tanda ulang | `||:` sebelum notasi dan `:||` sesudah notasi; diputar dua kali; disimpan sebagai `N[` / `N]` di bagian ke-4 |
| Laras Gambangan | Nada baru `w` = deung (suku ilut) dan `y` = daing (pepet), hanya boleh di laras ini. Penalaan [DaMuSc] dengan ding = ding Pelog Peliatan; ombak +8 Hz (asumsi, sumber tidak memberi angka). Sampel suara sendiri (70 berkas, `assets/audio/*/gambangan/`) dibuat dari sampel Pelog dengan `re-tools/make_gambangan_samples.py` |

**Gantungan.** Penelusuran sumber akademik tidak menemukan "gantungan" sebagai tanda notasi karawitan Bali. [Rai], [Pensi], dan [Ghurnita] tidak menyebutnya. Istilah ini memang dipakai di tempat lain, tetapi dengan arti berbeda:
- **Aksara Bali:** gantungan adalah konsonan yang melekat di bawah aksara dasar.
- **Karawitan Jawa:** gantungan berarti nada tunggal yang ditahan (*balungan nggantung*).
- **[Rai]:** "pukulan megantung" berarti pukulan kendang di luar ketukan (*off beat*).

Padanan terdekat untuk fungsi gantungan di aplikasi ini adalah garis lengkung di bawah lambang nada (ligatura/legato), yang dipakai untuk menggabungkan nada yang berbeda menurut ensiklopedi karawitan Disparbud Jawa Barat dan materi Seni Budaya SMA. Versi web kini menggambarnya sebagai garis lengkung dan memutarnya legato. Format berkas dan aturan validasinya tidak berubah.

**Oktaf dan rentang.** Sumber tambahan **[Suharta]**: I Wayan Suharta & Ni Ketut Dewi Yulianti 2011, laporan penelitian ISI Denpasar *Signifikansi Bahasa Inggris dalam Proses Belajar-Mengajar Gamelan Gong Kebyar*, hlm. 38–41. Isinya:
- Hanya ada tiga register: rendah, sedang, tinggi.
- Giying 10 bilah, dari ndong rendah sampai nding sedang.
- Pemade 10 bilah, dari ndong sampai nding.
- Kantil 10 bilah, dari ndong sedang sampai nding tinggi.
- Calung (jublag) 5 bilah, nding sampai ndang di oktaf sedang.
- Jegogan 5 bilah di oktaf rendah.

| Aspek | Sebelum | Sekarang |
|---|---|---|
| Tingkat oktaf | 5 (dengan tanda 2 titik) | 3: titik bawah / tanpa / titik atas [Rai], [Suharta]. Kode berkas 2/3/4; oktaf 1/5 lama disesuaikan saat dibuka |
| Rentang gangsa | 5 oktaf | 10 bilah: dong rendah – ding tinggi; oktaf sedang = oktaf III Peliatan |
| Rentang jublag | 5 oktaf, setinggi gangsa | 5 bilah: ding – dang sedang; berbunyi satu oktaf di bawah gangsa (oktaf II) |
| Nada di luar rentang | – | Ditampilkan pudar di editor. Dibunyikan di oktaf aslinya (bawaan) atau dipindah ke oktaf terdekat yang ada di bilah, sesuai kotak centang "Bunyikan oktaf asli" |

Untuk Slendro dan Gambangan dipakai pola yang sama: gangsa = semua nada oktaf sedang, ditambah nada rendah kecuali ding dan ding tinggi; jublag = oktaf sedang saja. Untuk Gambangan pola ini menghasilkan 14 bilah, sama dengan gambang (14 bilah, Bali Express 2024). Penerapan pola gangsa pada Slendro dan Gambangan adalah perluasan; sumber hanya merinci gong kebyar.
