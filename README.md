# AYWISE Tailor

AYWISE Tailor adalah aplikasi dashboard untuk membantu usaha jahit mengelola data pelanggan, ukuran pakaian, layanan, pesanan, pembayaran, pemasukan, dan pengeluaran. Aplikasi juga menyediakan ringkasan usaha, laporan bulanan, dan analisis rekomendasi.

## Fitur

- **Dashboard** — ringkasan pesanan, pelanggan, pemasukan, pengeluaran, tren keuangan, dan status pesanan untuk periode yang dipilih.
- **Data Pelanggan** — simpan dan kelola nama, nomor telepon, alamat, dan catatan pelanggan.
- **Data Ukuran** — simpan tanggal pengukuran serta ukuran dada, pinggang, pinggul, bahu, lengan, dan panjang pakaian, terhubung dengan pelanggan.
- **Data Layanan** — kelola jenis layanan jahit, deskripsi, harga standar, dan status aktif.
- **Data Pesanan** — buat pesanan dengan beberapa item pakaian, layanan, jumlah, dan data ukuran; pantau proses serta pengambilan pesanan.
- **Pembayaran** — catat status dan metode pembayaran yang terkait dengan pesanan.
- **Pemasukan dan Pengeluaran** — catat transaksi usaha dan pantau nominalnya.
- **Laporan Usaha** — pilih bulan untuk melihat statistik dan rincian transaksi, lalu ekspor laporan bulanan yang dapat dibuka di Excel.
- **Analisis & Rekomendasi** — lihat analisis bulanan berdasarkan data usaha.
- **Tampilan** — pencarian dan filter data, tema gelap, serta navigasi sidebar yang dapat diringkas.

## Teknologi

- Frontend: React 19, TypeScript, Vite 8, Tailwind CSS 4, dan lucide-react.
- Backend: Laravel 12, PHP 8.2+, Laravel Sanctum, dan MySQL/MariaDB.
- Komunikasi frontend dan backend menggunakan REST API JSON.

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
- Ekspor laporan menggunakan periode bulan yang sedang dipilih.
- Analisis rekomendasi menggunakan metode Fuzzy Mamdani dengan input jumlah pesanan dan total pendapatan bulanan. Parameter input untuk kedua variabel dihitung dari data historis bulanan sampai periode yang dipilih: nilai minimum, rata-rata, dan maksimum. Bulan tanpa aktivitas di antara bulan pertama dan periode analisis dihitung sebagai nol. Proses rekomendasi menerapkan implikasi MIN, agregasi MAX, dan defuzzifikasi Centroid; hasilnya menjadi bahan pertimbangan pemilik usaha.

## Struktur proyek

```text
src/                  Aplikasi React
  App.tsx             Halaman, komponen, dan alur utama aplikasi
  index.css           Gaya global dan tema
  lib/api.ts          Klien REST API dan token sesi
backend/              API Laravel, autentikasi, dan akses database
public/               Aset statis frontend
```

