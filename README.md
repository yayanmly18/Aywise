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
- Analisis rekomendasi menggunakan metode Fuzzy Mamdani dengan input total unit pakaian dari seluruh rincian pesanan dan total pendapatan bulanan. Beberapa pesanan dari pelanggan yang sama ikut dijumlahkan berdasarkan kuantitas tiap rincian, bukan dihitung sebagai satu baris pesanan. Parameter input mengikuti draft penelitian: jumlah pesanan 60, 100, dan 150 unit; pendapatan Rp1.000.000, Rp2.600.000, dan Rp4.000.000. Proses rekomendasi menerapkan implikasi MIN, agregasi MAX, dan defuzzifikasi Centroid, lalu memetakan kategori ke rekomendasi pada draft penelitian; hasilnya menjadi bahan pertimbangan pemilik usaha.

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

