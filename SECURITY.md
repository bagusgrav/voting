# Kebijakan Keamanan

## Versi yang Didukung

Hanya versi **`v0.1.x` (Prototype)** yang menerima pembaruan keamanan. Versi
lain, termasuk versi yang lebih lama atau eksperimen yang belum dirilis, tidak
termasuk dalam cakupan dukungan keamanan.

## Pelaporan Kerentanan

Laporkan dugaan kerentanan melalui **GitHub Private Vulnerability Reporting**
untuk repositori ini, melalui tab **Security** → **Report a vulnerability**:

<https://github.com/bagusgrav/voting/security/advisories/new>

Gunakan kanal privat tersebut, bukan GitHub Issue publik, agar rincian yang
belum diperbaiki tidak langsung terekspos. Fitur pelaporan privat harus aktif
pada pengaturan repositori agar kanal ini dapat digunakan. Jika fitur tersebut
tidak tersedia, jangan memublikasikan rincian sensitif; hubungi maintainer
repositori untuk meminta kanal pelaporan privat yang aktif.

Jangan menyertakan data pemilih nyata, kredensial, atau rahasia pihak lain dalam
laporan. Sertakan versi/commit yang terdampak, dampak yang diperkirakan, langkah
reproduksi yang aman, dan mitigasi sementara jika diketahui.

## Cakupan

Repositori ini adalah **Voting Auditability Tool**, prototipe eksperimental
untuk edukasi dan eksperimen auditabilitas. Ini bukan sistem production-ready,
bukan layanan pemilu, dan tidak boleh digunakan untuk pemilu nyata atau data
pemilih sensitif. Laporan yang menyangkut kode dalam repositori ini tetap dapat
diajukan, tetapi penerimaan laporan tidak berarti proyek memiliki kontrol atau
jaminan keamanan tertentu.

## Proses Pengungkapan

Maintainer berupaya mengakui penerimaan laporan dalam **lima hari kerja** dan
berkoordinasi dengan pelapor mengenai validasi, perbaikan, dan pengungkapan
yang bertanggung jawab. Ini adalah target upaya, bukan jaminan waktu atau
komitmen bahwa setiap laporan akan menghasilkan rilis perbaikan. Waktu
penanganan dapat bergantung pada tingkat risiko, kemampuan mereproduksi isu,
dan ketersediaan maintainer.

Mohon berikan waktu yang wajar untuk investigasi dan perbaikan sebelum
mempublikasikan rincian teknis. Jika isu tidak dapat direproduksi atau berada di
luar cakupan, maintainer akan berupaya menjelaskan alasannya.

## Penafian

Proyek ini merupakan prototipe v0.1 dan belum boleh dianggap telah diaudit
secara independen hanya karena dokumentasi keamanan tersedia. **Jangan gunakan
proyek ini untuk pemilu nyata tanpa audit independen, peninjauan protokol,
pengujian operasional, dan persetujuan yang sesuai.** Dokumentasi ini bukan
jaminan bahwa sistem bebas dari kecurangan atau kerentanan.
