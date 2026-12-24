# AYWISE Tailor

AYWISE Tailor adalah aplikasi dashboard untuk membantu usaha jahit mengelola data pelanggan, ukuran pakaian, layanan, pesanan, pembayaran, pemasukan, dan pengeluaran. Aplikasi juga menyediakan ringkasan usaha, laporan bulanan, dan analisis rekomendasi.

## Fitur

- **Dashboard** — ringkasan pesanan, pelanggan, pemasukan, pengeluaran, tren keuangan, dan status pesanan untuk periode yang dipilih.
- **Data Pelanggan** — simpan dan kelola nama, nomor telepon, alamat, dan catatan pelanggan.
- **Data Ukuran** — simpan tanggal pengukuran serta ukuran dada, pinggang, pinggul, bahu, lengan, dan panjang pakaian, terhubung dengan pelanggan.
- **Data Layanan** — kelola jenis layanan jahit, deskripsi, harga standar, dan status aktif.
- **Data Pesanan** — buat pesanan dengan beberapa item pakaian, layanan, jumlah, dan data ukuran; pantau proses serta pengambilan pesanan.
- **Cetak Label** — cetak kode pesanan, nama pelanggan, pakaian, layanan, dan tanggal pesanan dari detail pesanan.
- **Pembayaran** — catat status dan metode pembayaran yang terkait dengan pesanan.
- **Pemasukan dan Pengeluaran** — catat transaksi usaha dan pantau nominalnya.
- **Laporan Usaha** — pilih bulan untuk melihat statistik dan rincian transaksi, lalu ekspor laporan bulanan yang dapat dibuka di Excel.
- **Analisis & Rekomendasi** — lihat analisis bulanan berdasarkan data usaha.
- **Tampilan** — pencarian dan filter data, tema gelap, serta navigasi sidebar yang dapat diringkas.

### Cetak label

Pilih **Cetak Label** dari detail pesanan, lalu pilih **Cetak Label** pada pratinjau untuk membuka dialog cetak perangkat. Tata letak label disiapkan untuk kertas thermal 58 × 80 mm. Sesuaikan ukuran kertas dan skala di dialog cetak dengan printer yang digunakan.

Pencetakan dari HP mengikuti dukungan browser, sistem operasi, dan printer. Di iPhone/iPad, gunakan printer yang mendukung AirPrint. Di Android, pilih printer yang tersedia melalui layanan cetak perangkat. Sebagian printer thermal Bluetooth memerlukan aplikasi resmi produsennya dan tidak muncul di dialog cetak browser. [Panduan AirPrint Apple](https://support.apple.com/en-gb/109349) · [Panduan cetak Chrome Android](https://support.google.com/chrome/answer/1069693)

## Teknologi

- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS 4, dan Remix Icon melalui CDN.
- Backend: Laravel 12, PHP 8.2+, Laravel Sanctum, dan MySQL/MariaDB.
- Komunikasi frontend dan backend menggunakan REST API JSON.

## Implementasi Sistem

### b. Implementasi Frontend

Antarmuka AYWISE Tailor dibangun menggunakan React 19 dan TypeScript. React menyusun halaman dan komponen interaktif, sementara TypeScript membantu memberi tipe pada kode aplikasi. Vite digunakan untuk menjalankan server pengembangan dan membuat build frontend. Tailwind CSS 4 diintegrasikan melalui plugin Vite; gaya antarmuka juga dilengkapi CSS proyek pada `src/index.css`.

Komponen dan alur utama halaman berada di `src/App.tsx`. Kode komunikasi API berada di `src/lib/api.ts`, sedangkan ikon digunakan melalui komponen di `src/lib/icons.tsx`.

### c. Implementasi Backend

Backend dibangun menggunakan Laravel 12 dan PHP 8.2 atau lebih baru. Rute versi pertama didefinisikan di `backend/routes/api.php` dengan prefix `/api/v1`. API menyediakan autentikasi, ringkasan dashboard, analisis, opsi formulir, serta operasi data pelanggan, ukuran, layanan, pesanan, pembayaran, pemasukan, dan pengeluaran.

Controller pada `backend/app/Http/Controllers/Api` menerima request, menjalankan validasi dan aturan proses, lalu mengembalikan response JSON. Sebagian besar response data memakai pembungkus `data`; Laravel mengembalikan error validasi dengan status HTTP yang sesuai. Model Eloquent pada `backend/app/Models` mewakili entitas dan relasi yang digunakan aplikasi.

Validasi dilakukan di controller sebelum data dibuat atau diperbarui, termasuk pemeriksaan tipe, nilai minimum, format tanggal, status yang diperbolehkan, serta keberadaan relasi. Endpoint login dibatasi dengan throttle. Endpoint lainnya dilindungi Laravel Sanctum dan memerlukan bearer token; data transaksi dibatasi berdasarkan akun pengguna yang sedang login. Laravel terhubung ke MySQL atau MariaDB melalui konfigurasi koneksi pada `backend/.env`, dan skema dikelola melalui migrasi.

### d. Integrasi Frontend dan Backend

Frontend mengirim dan menerima JSON melalui Fetch API. URL dasar API dapat diatur menggunakan `VITE_API_URL` dan secara bawaan menunjuk ke `http://127.0.0.1:8000/api/v1`. Modul `src/lib/api.ts` menangani header JSON, bearer token, parsing response, dan pesan error. Request GET yang sama dan masih berlangsung dapat menggunakan request aktif yang sama.

Saat pengguna login, token disimpan di `sessionStorage` atau `localStorage` sesuai pilihan ingat saya. Token dikirim pada request yang memerlukan autentikasi, lalu dihapus ketika logout. Backend memeriksa token melalui middleware Sanctum sebelum menjalankan endpoint terlindungi.

### e. Implementasi Fitur Sistem

Fitur yang dibangun mencakup dashboard dan ringkasan keuangan, pengelolaan pelanggan dan ukuran, layanan jahit, pesanan beserta beberapa detail pakaian, pembayaran, pemasukan dan pengeluaran, laporan bulanan, serta cetak label pesanan. Sistem juga menyediakan pencarian, filter, navigasi data, dan analisis rekomendasi bulanan.

Analisis menggunakan metode Fuzzy Mamdani dengan total unit pakaian dari seluruh rincian pesanan dan pendapatan bulanan sebagai input. Kuantitas pada semua transaksi dalam periode terpilih dijumlahkan. Controller menerapkan implikasi MIN, agregasi MAX, dan defuzzifikasi Centroid, kemudian mengirim skor, kategori, rekomendasi, parameter, serta derajat keanggotaan ke frontend. Parameter jumlah unit adalah 80, 100, dan 300; parameter pendapatan adalah Rp1.000.000, Rp2.600.000, dan Rp4.000.000. Hasil analisis disimpan per pengguna dan periode.

### f. Implementasi Tampilan Responsif

Antarmuka menyediakan tema terang dan gelap, termasuk penyesuaian warna panel, teks, tabel, dan komponen status. Layout menyesuaikan lebar layar: navigasi dan konten dashboard ditata untuk desktop, sedangkan pada layar kecil beberapa bagian seperti navigasi, ringkasan, tabel, dan pemilih periode menggunakan susunan serta kontrol yang lebih sesuai untuk mobile. Gaya responsif diatur melalui media query dalam `src/index.css`.

## Menjalankan aplikasi

Frontend dan backend dijalankan sebagai proses terpisah. Pastikan Node.js, npm, PHP, Composer, dan MySQL atau MariaDB tersedia.

### Frontend

Di direktori utama proyek:

```bash
npm install
```

Buat file `.env` dari `.env.example` bila belum ada. Atur URL API jika backend berjalan di alamat lain:

```env
VITE_API_URL=http://127.0.0.1:8000/api/v1
```

Jalankan server pengembangan:

```bash
npm run dev
```

Perintah frontend lain:

```bash
npm run build       # membuat build produksi di dist/
npm run preview     # melihat build produksi secara lokal
npm run format      # memformat kode dengan oxfmt
```

### Backend

Panduan konfigurasi backend yang lebih lengkap tersedia di [backend/README.md](backend/README.md). Secara ringkas:

1. Siapkan database MySQL/MariaDB sesuai skema AYWISE dan atur koneksi database di `backend/.env`.
2. Pasang dependensi dan siapkan konfigurasi Laravel:

   ```bash
   cd backend
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan migrate
   ```

3. Buat akun pemilik:

   ```bash
   php artisan aywise:create-owner
   ```

4. Jalankan API:

   ```bash
   php artisan serve --host=127.0.0.1 --port=8000
   ```

Atur `FRONTEND_URL` pada `backend/.env` agar mencakup origin tempat frontend dibuka. Backend menggunakan autentikasi bearer token melalui Laravel Sanctum. Akun pemilik dibuat secara lokal dan kredensialnya tidak disimpan di repository.

## Alur data dan aturan usaha

- Data operasional disimpan melalui API Laravel ke database; frontend memerlukan backend aktif dan akun yang dapat login.
- Endpoint API memakai prefix `/api/v1`. Endpoint utama meliputi `/login`, `/dashboard`, `/analysis`, `/form-options`, dan resource pelanggan, ukuran, layanan, pesanan, pembayaran, pemasukan, serta pengeluaran.
- Pesanan dapat berisi satu atau lebih detail pakaian. Pembuatan pesanan menyiapkan pembayaran awal berstatus **Belum Bayar**.
- Pembayaran berstatus **Lunas** mencatat pemasukan secara otomatis.
- Pesanan hanya dapat ditandai sudah diambil setelah pengerjaan selesai dan pembayaran lunas.
- Ringkasan jumlah pesanan di Dashboard, Laporan, dan kartu status Data Pesanan menghitung total unit pada detail pakaian; tabel dan paginasi Data Pesanan tetap menghitung transaksi.
- Ekspor laporan menggunakan periode bulan yang sedang dipilih.
- Analisis rekomendasi menggunakan metode Fuzzy Mamdani dengan total kuantitas unit pakaian dari seluruh rincian pesanan dan total pendapatan bulanan sebagai input. Beberapa rincian dalam satu pesanan dan beberapa pesanan pelanggan yang sama semuanya ikut dijumlahkan sesuai kuantitasnya. Parameter jumlah unit adalah 80, 100, dan 300; pendapatan Rp1.000.000, Rp2.600.000, dan Rp4.000.000. Proses rekomendasi menerapkan implikasi MIN, agregasi MAX, dan defuzzifikasi Centroid, lalu memetakan kategori ke rekomendasi; hasilnya menjadi bahan pertimbangan pemilik usaha.
- `DemoThreeMonthsSeeder` menyediakan data pembanding September–November 2026. September mengikuti contoh dokumen: 56 transaksi dan pendapatan Rp3.425.000; Oktober mengikuti total September–Oktober pada dokumen: 52 transaksi dan Rp2.870.000; November memakai data pembanding 68 transaksi dan Rp3.750.000.

## Pengujian Black Box

Pengujian dilakukan melalui HTTP ke API Laravel menggunakan akun dan data sementara. **40 pemeriksaan lulus.**

| Fitur | Pemeriksaan | Hasil |
|---|---|---|
| Login dan sesi | Login valid/tidak valid, baca profil, logout, dan token setelah logout | Lulus |
| Pelanggan | Create, read, update, delete | Lulus |
| Ukuran | Create, read, update, delete | Lulus |
| Layanan | Create, read, update, delete | Lulus |
| Pesanan | Buat/baca pesanan dan detail, ubah status, validasi pengambilan sebelum selesai dan lunas | Lulus |
| Pembayaran | Pembayaran awal otomatis, daftar/baca, ubah status, hapus; pemasukan otomatis saat lunas | Lulus |
| Pemasukan | Create, read, update, delete | Lulus |
| Pengeluaran | Create, read, update, delete | Lulus |
| Dashboard dan laporan | Ambil ringkasan transaksi untuk periode bulanan | Lulus |
| Analisis | Ambil hasil analisis untuk periode yang berisi transaksi | Lulus |
| Pratinjau label | Detail pesanan menyediakan kode label | Lulus |
| Cetak label | Dialog browser dan printer fisik | Belum diuji otomatis |

Akun dan data sementara pengujian sudah dibersihkan. Pencetakan perlu dicoba melalui browser dan perangkat printer yang digunakan.

## Struktur proyek

```text
src/                  Aplikasi React
  App.tsx             Halaman, komponen, dan alur utama aplikasi
  index.css           Gaya global dan tema
  lib/api.ts          Klien REST API dan token sesi
  lib/icons.tsx       Komponen ikon Remix Icon
backend/              API Laravel, autentikasi, dan akses database
public/               Aset statis frontend
vite.config.ts        Konfigurasi server dan build frontend
.aywise/make/         Metadata situs dan skrip proyek
```

