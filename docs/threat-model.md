# Model Ancaman — Voting Auditability Tool

**Status:** gambaran prototipe v0.1 berdasarkan kode yang tersedia. Dokumen ini
bukan hasil audit keamanan dan tidak menyatakan bahwa kontrol yang direncanakan
telah diterapkan.

## 1. Pendahuluan

Voting Auditability Tool adalah prototipe edukasi untuk mengeksplorasi
auditabilitas pemungutan suara digital. Tujuan desainnya adalah memisahkan
identitas/kelayakan pemilih dari isi surat suara: komponen yang memeriksa
kelayakan seharusnya tidak dapat mengaitkan identitas dengan suara yang
diserahkan, sementara catatan suara dapat diperiksa secara terpisah.

Pemisahan tersebut adalah tujuan desain, bukan jaminan dari implementasi saat
ini. API yang ada menerima data demo; alur penerbitan kredensial, autentikasi
pemilih, dan pengikatan kriptografis antara kredensial dengan surat suara belum
terhubung ke alur API/frontend yang terlihat. Proyek ini **bukan sistem
production-ready dan bukan untuk pemilu nyata**.

## 2. Aset

| Aset | Keterangan dan kondisi saat ini |
|---|---|
| Identitas dan kelayakan pemilih | Aset yang hendak dilindungi oleh desain. API yang tersedia tidak menerima identitas pemilih dan tidak menyediakan pemeriksaan kelayakan. Tidak ada issuer/layanan identitas dalam alur implementasi yang diperiksa. |
| Isi surat suara | Harus tetap rahasia dan utuh. Frontend demo saat ini mengirim pilihan kandidat sebagai teks biasa pada field `encrypted_ballot`; nama field tersebut tidak berarti datanya terenkripsi. API menyimpan dan mengembalikan nilai itu. |
| Kredensial, nullifier, dan tanda tangan | Dimaksudkan untuk membatasi suara ganda dan membuktikan otorisasi. API menerima string nullifier dan signature tanpa validasi kriptografis. Frontend mengirim nullifier acak buatan klien dan nilai `"dummy_sig"`. |
| Kunci kriptografi | Modul Rust menyediakan fungsi bantu tanda tangan buta RSA dan pengujian fungsi, tetapi alur layanan tidak memanggilnya. Penyimpanan, distribusi, rotasi, dan pemisahan kunci belum diimplementasikan atau ditunjukkan. |
| Catatan suara / data audit | Disimpan dalam tabel SQLite `votes` dan dapat diambil melalui `/results`. Data ini bukan log append-only yang tahan manipulasi. |
| Ketersediaan dan konsistensi hasil | API dan basis data demo harus tersedia agar suara dapat dikirim dan catatan diperiksa. Tidak ada mekanisme replikasi atau pemulihan yang ditetapkan pada implementasi yang diperiksa. |

## 3. Batas Kepercayaan dan Alur Data

```text
Browser pemilih
    │ JSON: nullifier, encrypted_ballot, signature
    │ (frontend demo memakai HTTP localhost sebagai default)
    ▼
Rust/Axum API ───────► SQLite (`/var/data/voting/central.sqlite`)
    ▲                            │
    │ JSON seluruh catatan      │ pembacaan
    └──────── Python verifier ◄──┘ melalui GET /results
```

### Browser dan frontend Next.js

- Frontend membentuk permintaan `POST /submit_vote` dengan tiga field: `nullifier`,
  `encrypted_ballot`, dan `signature`.
- Dalam implementasi halaman saat ini, nullifier dibuat menggunakan angka acak
  di klien, pilihan kandidat dikirim sebagai teks biasa, dan signature adalah
  string tetap `"dummy_sig"`. Tidak ada autentikasi atau penerbitan kredensial
  yang terlihat pada alur ini.
- Halaman audit mengambil respons `/results`. Frontend tidak memegang atau
  memvalidasi kunci kriptografi.
- URL API default menggunakan HTTP localhost. Konfigurasi TLS dan perlindungan
  transport untuk deployment tidak ditetapkan di kode frontend yang diperiksa.

### Rust/Axum service

- API menerima `POST /submit_vote`, menyimpan nilai yang dikirim, dan
  mengembalikan status duplikasi jika nilai nullifier yang sama melanggar
  batasan unik basis data. Batasan ini hanya membandingkan string nullifier;
  bukan bukti bahwa satu manusia hanya dapat memilih sekali.
- API tidak memvalidasi kelayakan pemilih, isi surat suara, signature, atau
  nullifier secara kriptografis. `GET /results` mengembalikan seluruh catatan,
  termasuk nullifier dan nilai ballot/signature.
- Server bind ke `0.0.0.0` dengan port default 3000 dan memasang CORS permisif.
  Pengamanan akses, TLS, dan pembatasan asal tidak tampak diterapkan oleh entry
  point yang diperiksa.
- Modul blind-signature berada di kode Rust, tetapi endpoint dan alur yang
  diperiksa tidak menggunakannya. Tidak ada kunci yang dipegang API untuk
  memeriksa signature dalam alur tersebut.

### Penyimpanan SQLite

- Rust service menggunakan SQLite pada `/var/data/voting/central.sqlite`.
  Konfigurasi mengaktifkan WAL, `synchronous=NORMAL`, foreign keys, dan
  busy-timeout 5 detik.
- Tabel `votes` memiliki batasan `UNIQUE` pada nullifier. SQLite dan batasan
  tersebut tidak membuat catatan append-only atau anti-manipulasi; pihak yang
  dapat menulis basis data dapat mengubah atau menghapus catatan.
- Enkripsi saat tersimpan, kontrol akses operasional, backup, dan pemeriksaan
  integritas independen tidak ditunjukkan pada kode yang diperiksa.

### Python verifier

- Verifier meminta `GET /results`, memeriksa bentuk dasar JSON, menghitung
  duplikasi string nullifier, dan melaporkan jumlah catatan.
- Verifier tidak memeriksa signature, isi ballot, enkripsi, kelayakan pemilih,
  konsistensi terhadap sumber lain, atau kelengkapan log. Status lulus hanya
  berarti pemeriksaan duplikasi yang terbatas itu tidak menemukan duplikasi di
  data yang diterima; itu bukan bukti bahwa hasil pemilu benar.
- Verifier tidak memegang kunci kriptografi untuk validasi dalam implementasi
  yang diperiksa.

### Pemegang kunci

Belum ada pemegang kunci operasional yang dapat ditetapkan dari alur aplikasi
saat ini. Fungsi pembantu Rust dapat menghasilkan pasangan kunci RSA, tetapi
tidak menetapkan penyimpanan atau pemilik kunci dan tidak terhubung ke endpoint
vote. Pemisahan kunci issuer, API, dan auditor karena itu **belum diterapkan**.

## 4. Ancaman dan Mitigasi

| Ancaman | Kontrol yang benar-benar tersedia | Batasan / status |
|---|---|---|
| Pemilih jahat atau pengiriman berulang | Kolom `nullifier` pada SQLite memiliki batasan unik; pengiriman ulang dengan nilai nullifier yang sama tidak menambah baris kedua. | **Mitigasi sangat terbatas.** Klien membuat nullifier acak baru, API tidak memverifikasi kaitannya dengan identitas/kredensial, dan signature tidak divalidasi. Satu orang dapat mengirim nilai baru; ini tidak mencegah double voting oleh orang yang sama. Blind signature hanya tersedia sebagai fungsi bantu dan belum terintegrasi. Penerbitan kredensial, pemeriksaan kelayakan, dan validasi proof adalah **rencana/TODO**, bukan kontrol aktif. |
| Kompromi atau operator server jahat | Basis data menyimpan baris suara; endpoint hasil menyediakan catatan untuk diperiksa dan verifier Python dapat mendeteksi nullifier duplikat pada data yang diterimanya. | Tidak ada ledger append-only, hash-chain/checkpoint bertanda tangan, verifikasi integritas independen, atau kontrol yang membuktikan kelengkapan data. Administrator dengan akses tulis dapat mengubah SQLite dan respons API. Server juga dapat menghilangkan/menyensor catatan. Append-only ledger, mekanisme verifikasi integritas, pencatatan yang dapat direplikasi, dan pemisahan kunci merupakan **rencana yang harus dirancang dan diverifikasi**, bukan mitigasi saat ini. |
| Pengaitan identitas dengan pilihan | API yang diperiksa tidak menerima field identitas pemilih. | Ini tidak membuktikan anonimitas menyeluruh. Frontend tidak menggunakan kredensial buta dalam alur vote; nullifier, waktu, alamat jaringan, log infrastruktur, atau kolusi komponen dapat membantu korelasi. Selain itu, field ballot pada demo adalah pilihan teks biasa, bukan ciphertext. Pemisahan issuer/API dan perlindungan metadata belum diterapkan. |
| Pemalsuan surat suara atau signature | Tidak ada validasi kriptografis pada endpoint pengiriman. | **Tidak dimitigasi pada alur aktif.** String signature apa pun diterima jika lolos parsing JSON dan penyimpanan. Modul blind-signature tidak digunakan oleh API. |
| Coercion atau vote buying | Tidak ada kontrol yang terlihat. | Sistem digital murni tidak dapat memastikan pemilih bebas dari paksaan atau mencegah pemilih menunjukkan/memperjualbelikan pilihannya. Mekanisme seperti receipt-freeness atau pemungutan suara ulang yang aman tidak tersedia. |
| Pengungkapan isi ballot | Tidak ada enkripsi ballot yang diterapkan pada frontend demo yang diperiksa. | Tidak boleh mengirim pilihan atau data pemilih sensitif ke deployment publik. Field bernama `encrypted_ballot` bukan bukti enkripsi. |
| Manipulasi hasil atau audit palsu | Verifier melakukan pemeriksaan dasar atas nullifier duplikat dalam respons API. | Verifier mengambil data dari endpoint yang sama-sama dikendalikan server dan tidak memvalidasi kriptografi atau kelengkapan. Hasil `AUDIT PASSED` tidak memverifikasi tally ataupun mencegah server memberikan tampilan berbeda kepada auditor. |

## 5. Di Luar Cakupan

Ancaman berikut tidak ditangani atau tidak dapat dinyatakan tertangani oleh
prototipe ini:

- DDoS, ketersediaan layanan, sensor, dan kapasitas skala produksi.
- Kompromi host/OS, akun administrator, pipeline build/deployment, atau
  infrastruktur jaringan.
- Side-channel, analisis waktu/jaringan, korelasi metadata, dan kolusi operator.
- Malware pada perangkat pemilih, ekstensi browser berbahaya, atau antarmuka
  yang menampilkan pilihan berbeda dari yang dikirim.
- Paksaan, jual-beli suara, dan bukti yang dapat digunakan untuk memaksa
  pemilih membuktikan pilihannya.
- Manajemen kunci produksi, rotasi/pencabutan kunci, pemulihan bencana, backup,
  dan perlindungan data saat tersimpan.
- Ancaman tata kelola pemilu, proses hukum, distribusi perangkat, dan audit
  independen protokol maupun operasional.

## 6. Penafian

Ini adalah prototipe untuk edukasi dan auditabilitas, bukan sistem pemungutan
suara production-ready. Dokumentasi ini bukan bukti bahwa kode telah diaudit dan
bukan jaminan bebas kecurangan, manipulasi, atau kebocoran. Jangan gunakan
proyek ini untuk pemilu nyata tanpa audit independen, rancangan protokol yang
lengkap, serta kontrol teknis dan operasional yang telah diuji.

## Asumsi & TODO Verifikasi Sebelum Commit

- Pastikan GitHub Private Vulnerability Reporting benar-benar diaktifkan untuk
  repositori; tautan pelaporan di `SECURITY.md` tidak membuktikan fitur aktif.
- Pastikan versi dukungan `v0.1.x` sesuai kebijakan rilis dan pemeliharaan
  Thortech.
- Tinjau kembali alur frontend/API: contoh saat ini mengirim pilihan sebagai
  teks, signature dummy, dan nullifier acak; pastikan dokumentasi ini masih
  akurat pada commit yang akan dirilis.
- Pastikan tidak ada route, middleware, service issuer, atau konfigurasi
  deployment tambahan yang tidak tercakup oleh inspeksi kode ini, terutama
  autentikasi, TLS, CORS, dan validasi signature.
- Verifikasi bahwa tidak ada pihak yang mengklaim SQLite sebagai append-only,
  atau verifier sebagai validasi tally/kriptografi; implementasikan dan uji
  kontrol tersebut sebelum membuat klaim semacam itu.
- Jika hendak menambahkan kanal email sekunder, pastikan alamatnya aktif dan
  dipantau sebelum dicantumkan dalam kebijakan pelaporan. Kanal email tidak
  dicantumkan saat ini karena status pemantauannya belum terverifikasi.
- Pastikan maintainer dan pemilik proyek meninjau disclaimer serta kebijakan
  disclosure sebelum publikasi. Dokumen ini sendiri bukan audit keamanan.
