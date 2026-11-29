# Dashboard admin — keputusan desain

Tanggal: 1 Oktober 2026

## Pemahaman yang disepakati

- Optimasi dimulai dari dashboard dan navigasi admin Mediator Markaz Arabiyah.
- Tampilan harus lebih berisi, memiliki karakter, dan mempermudah pekerjaan admin.
- Pengguna utama adalah admin yang memeriksa pendaftaran dan layanan camaba.
- Pengguna meminta warna tema yang sekarang tetap dipakai.
- Pengguna meminta ornamen pada latar agar tampilan tidak terlalu polos, sekaligus perbaikan UI/UX.
- Data berasal dari aplikasi; tidak menambahkan statistik, aktivitas, maupun identitas pengguna fiktif.

## Asumsi dan batasan

- Autentikasi, izin akses, penyimpanan, dan proses verifikasi tetap mengikuti aplikasi yang ada.
- Skala dan keandalan mengikuti aplikasi saat ini. Pembacaan antrean dibatasi lima pendaftar dan hanya memilih kolom yang ditampilkan.
- Komponen menggunakan Next.js, Tailwind, CSS Modules, dan Lucide yang tersedia. Tidak menambahkan dependensi untuk ornamen.
- Tidak mengubah beranda, portal camaba, database, atau memigrasikan data.
- Ornamen tidak menerima interaksi dan tidak menjadi informasi yang harus dibaca pembaca layar.

## Log keputusan

| Keputusan | Alternatif | Alasan |
| --- | --- | --- |
| Mulai dari admin | Beranda/pendaftaran atau portal camaba | Pilihan eksplisit pengguna. |
| Pertahankan emas–krem dan warna status | Mengganti palet | Permintaan eksplisit pengguna. |
| Panel kerja dengan penyegaran visual dan ornamen | Penyegaran kosmetik saja atau analitik dominan | Ringkasan dan tugas nyata mengisi ruang serta membantu navigasi. Pengguna memperjelas prioritas warna dan ornamen. |
| Ornamen geometris berupa SVG lokal | Foto, ilustrasi raster, atau dekorasi animasi | Selaras dengan identitas Markaz, ringan, tajam, mudah dirawat. |
| CSS admin dibatasi pada komponen | Mengganti token global | Mencegah perubahan visual pada portal dan beranda. |

## Kontrak desain

- Hierarki: identitas dan navigasi; judul dan filter periode; ringkasan; antrean verifikasi dan informasi gelombang; grafik.
- Ornamen: pola geometris pada latar dan bidang judul, berkontras rendah. Bidang tabel dan grafik tetap jelas terbaca.
- Tipografi: identitas merek mempertahankan Amiri; antarmuka operasional menggunakan Inter untuk keterbacaan.
- Ringkasan: total pendaftar, terverifikasi, menunggu verifikasi, dan mundur. Angka mengikuti periode yang dipilih.
- Filter periode diletakkan di atas dan diberi label bahwa ringkasan, antrean, serta grafik gelombang mengikuti pilihan. Grafik lintas periode tetap diberi konteks terpisah.
- Antrean: lima pendaftar terbaru yang belum diverifikasi dan belum mundur dalam periode terpilih; nama, nomor pendaftaran, gelombang, tanggal, tautan detail. Verifikasi tetap dilakukan melalui alur yang tersedia.
- Informasi gelombang menggunakan periode terpilih dan tanggal asli; akses ke konfigurasi periode tersedia.
- Sidebar dikelompokkan menurut pekerjaan; halaman turunan menandai menu induk aktif. Menu ponsel mendukung Escape, pengelolaan fokus, dan penguncian scroll.
- Keadaan: belum ada periode, belum ada pendaftar, antrean selesai, memuat data, gagal memuat data, dan pergantian periode sedang berlangsung.
- Responsif: desktop menggunakan dua kolom utama, ponsel satu kolom; tabel dapat digulir di dalam panel tanpa membuat halaman melebar.
- Tema terang/gelap menggunakan warna tema/status yang sudah ada dan ornamen dengan kontras disesuaikan.

## Implementasi dan verifikasi

1. Tambahkan SVG ornamen lokal dan gaya admin yang terisolasi.
2. Rapikan shell, navigasi, tipografi, dan aksesibilitas menu ponsel.
3. Susun dashboard dengan data server, filter periode yang jelas, antrean terbatas, dan informasi gelombang.
4. Selaraskan grafik dengan palet dan sediakan ringkasan data serta keadaan kosong.
5. Periksa TypeScript, lint file yang berubah, dan hasil render desktop/ponsel bila lingkungan mendukung.

Risiko utama adalah kontras ornamen dan limpahan layout ponsel; keduanya diperiksa melalui hasil render. Pengujian visual dengan data contoh harus diberi konteks sebagai pratinjau, bukan data produksi.
