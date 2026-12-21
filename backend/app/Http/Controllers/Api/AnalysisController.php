<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\FuzzyAnalysis;
use App\Models\Income;
use App\Models\OrderDetail;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Controller ini mengambil data satu bulan, menjalankan Fuzzy Mamdani,
// menyimpan hasilnya, lalu mengirim hasil analisis ke frontend.
class AnalysisController extends Controller
{
    // Laravel memanggil method ini saat endpoint GET /api/v1/analysis diakses.
    public function __invoke(Request $request): JsonResponse
    {
        // Terima bulan dengan format YYYY-MM. Jika tidak dikirim, pakai bulan sekarang.
        $month = $request->validate(['month' => ['sometimes', 'date_format:Y-m']])['month'] ?? now()->format('Y-m');
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        $end = $start->copy()->endOfMonth();
        $userId = $request->user()->id;

        // Input fuzzy pertama adalah jumlah unit pakaian, bukan jumlah transaksi.
        // Karena itu yang dijumlahkan adalah quantity setiap detail pesanan pada bulan ini.
        $orders = (int) OrderDetail::whereHas('order', fn ($query) => $query->whereBetween('order_date', [$start, $end]))->sum('quantity');
        // Input kedua adalah total pemasukan milik akun yang sedang login.
        $revenue = (float) Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->sum('amount');
        // Pengeluaran ditampilkan sebagai konteks laporan, tetapi bukan input fuzzy.
        $expenses = (float) Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->sum('amount');

        // Jika kedua input tidak punya transaksi, skor fuzzy tidak bermakna.
        // Hapus hasil lama pada bulan itu supaya frontend tidak menampilkan hasil kedaluwarsa.
        $incomeCount = Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->count();
        if ($orders === 0 && $incomeCount === 0) {
            FuzzyAnalysis::where('user_id', $userId)
                ->whereDate('period_start', $start->toDateString())
                ->whereDate('period_end', $end->toDateString())
                ->delete();

            return response()->json(['data' => [
                'period' => $month, 'no_data' => true,
                'total_orders' => 0, 'total_revenue' => $revenue, 'total_expenses' => $expenses,
                'parameters' => null, 'membership' => null, 'output_membership' => null,
                'result_membership' => null, 'score' => null, 'category' => null, 'recommendation' => null,
            ]]);
        }

        // Parameter Tabel 3.4: titik transisi jumlah pesanan 80, 100, dan 300.
        // Himpunan Rendah turun dari 1 pada 0 unit menjadi 0 pada 80 unit;
        // contoh 56 unit pada dokumen menghasilkan derajat Rendah 0,3.
        $orderParameters = [80.0, 100.0, 300.0];
        $revenueParameters = [1_000_000.0, 2_600_000.0, 4_000_000.0];
        // Fuzzifikasi mengubah angka asli menjadi derajat keanggotaan 0..1
        // pada himpunan low (Rendah), medium (Sedang), dan high (Tinggi).
        // Operator ... membentangkan isi array parameter menjadi argumen fungsi.
        $orderMembership = $this->orderMemberships((float) $orders, ...$orderParameters);
        $revenueMembership = $this->memberships($revenue, ...$revenueParameters);

        $rules = [
            // Basis aturan Tabel 3.5. Kunci terluar adalah himpunan jumlah pesanan,
            // kunci di dalamnya adalah himpunan pendapatan, dan nilainya adalah output.
            // Contoh: pesanan Rendah DAN pendapatan Rendah menghasilkan rekomendasi Tinggi.
            'low' => ['low' => 'high', 'medium' => 'high', 'high' => 'medium'],
            'medium' => ['low' => 'medium', 'medium' => 'low', 'high' => 'high'],
            'high' => ['low' => 'medium', 'medium' => 'high', 'high' => 'high'],
        ];
        // Mulai dengan aktivasi nol untuk tiga himpunan output.
        $output = ['low' => 0.0, 'medium' => 0.0, 'high' => 0.0];
        foreach ($orderMembership as $orderBand => $orderDegree) {
            foreach ($revenueMembership as $revenueBand => $revenueDegree) {
                $target = $rules[$orderBand][$revenueBand];
                // Implikasi MIN: kekuatan aturan adalah nilai terkecil dari dua input.
                // Agregasi MAX: bila beberapa aturan menuju output sama, simpan aktivasi terbesar.
                $output[$target] = max($output[$target], min($orderDegree, $revenueDegree));
            }
        }
        // Defuzzifikasi Centroid mengubah output fuzzy menjadi satu skor 0..100.
        // Skor dibulatkan 2 angka desimal sebelum kategori dan keanggotaan akhirnya dicari.
        $score = round($this->centroid($output), 2);
        $resultMembership = $this->outputMemberships($score);
        // Pilih himpunan dengan derajat tertinggi sebagai kategori hasil.
        $categoryKey = array_keys($resultMembership, max($resultMembership), true)[0];
        $category = ['low' => 'Rendah', 'medium' => 'Sedang', 'high' => 'Tinggi'][$categoryKey];
        // Ubah kategori fuzzy menjadi saran kalimat sesuai pemetaan Tabel 3.10.
        $recommendation = match ($category) {
            'Rendah' => 'Mempertahankan kualitas jahitan dan menyelesaikan pesanan tepat waktu.',
            'Sedang' => 'Mengevaluasi harga jahit sesuai tingkat kesulitan pekerjaan, menjaga kualitas pelayanan, dan memperhatikan ketepatan waktu penyelesaian pesanan.',
            'Tinggi' => 'Meningkatkan promosi, mempertahankan kualitas jahitan, menjaga kepuasan pelanggan, serta mengatur jadwal pengerjaan pesanan.',
        };

        // Simpan atau perbarui satu hasil untuk akun dan rentang tanggal ini.
        $analysis = FuzzyAnalysis::updateOrCreate(
            ['user_id' => $userId, 'period_start' => $start->toDateString(), 'period_end' => $end->toDateString()],
            ['total_orders' => $orders, 'total_revenue' => $revenue, 'fuzzy_score' => $score, 'recommendation_category' => $category, 'recommendation' => $recommendation],
        );

        // Kirim juga parameter dan derajat keanggotaan agar halaman analisis
        // dapat menampilkan rincian proses, bukan hanya skor akhirnya.
        return response()->json(['data' => [
            'period' => $month, 'total_orders' => $orders, 'total_revenue' => $revenue, 'total_expenses' => $expenses,
            'parameters' => ['orders' => $orderParameters, 'revenue' => $revenueParameters],
            'membership' => ['orders' => $orderMembership, 'revenue' => $revenueMembership],
            'output_membership' => $output, 'result_membership' => $resultMembership, 'score' => (float) $analysis->fuzzy_score,
            'category' => $analysis->recommendation_category, 'recommendation' => $analysis->recommendation,
        ]]);
    }

    // Fungsi keanggotaan input/output berbentuk bahu kiri, segitiga, dan bahu kanan.
    // $lowLimit, $midPoint, dan $highLimit masing-masing adalah a, b, dan c.
    private function memberships(float $value, float $lowLimit, float $midPoint, float $highLimit): array
    {
        return [
            // Rendah: bernilai 1 sampai a, turun linear ke 0 pada b.
            'low' => $value <= $lowLimit ? 1 : max(0, ($midPoint - $value) / ($midPoint - $lowLimit)),
            // Sedang: naik dari a ke b, lalu turun dari b ke c; di luar [a,c] bernilai 0.
            'medium' => $value <= $lowLimit || $value >= $highLimit ? 0 : ($value <= $midPoint ? ($value - $lowLimit) / ($midPoint - $lowLimit) : ($highLimit - $value) / ($highLimit - $midPoint)),
            // Tinggi: naik linear dari b, lalu bernilai 1 mulai c.
            'high' => $value >= $highLimit ? 1 : max(0, ($value - $midPoint) / ($highLimit - $midPoint)),
        ];
    }

    // Fungsi jumlah pesanan mengikuti batas bawah 0 dan transisi Tabel 3.4.
    // Rendah turun pada rentang 0..80, Sedang berbentuk segitiga 80..100..300,
    // dan Tinggi naik dari 100 hingga penuh pada 300.
    private function orderMemberships(float $value, float $lowLimit, float $midPoint, float $highLimit): array
    {
        return [
            'low' => $value <= 0 ? 1 : max(0, ($lowLimit - $value) / $lowLimit),
            'medium' => $value <= $lowLimit || $value >= $highLimit ? 0 : ($value <= $midPoint ? ($value - $lowLimit) / ($midPoint - $lowLimit) : ($highLimit - $value) / ($highLimit - $midPoint)),
            'high' => $value >= $highLimit ? 1 : max(0, ($value - $midPoint) / ($highLimit - $midPoint)),
        ];
    }

    // Semesta output rekomendasi adalah 0..100 dengan titik tengah 50.
    private function outputMemberships(float $value): array
    {
        return $this->memberships($value, 0, 50, 100);
    }

    // Menghitung centroid numerik dari tiga output yang sudah diagregasi.
    private function centroid(array $activation): float
    {
        // Bagi semesta 0..100 menjadi interval kecil; titik tengah tiap interval
        // dipakai untuk memperkirakan integral luas dan momen secara numerik.
        $steps = 10000;
        $width = 100 / $steps;
        $area = 0.0;
        $moment = 0.0;
        for ($i = 0; $i < $steps; $i++) {
            $z = ($i + 0.5) * $width;
            // Derajat keanggotaan output Rendah, Sedang, dan Tinggi pada titik z.
            $sets = $this->outputMemberships($z);
            // Potong tiap kurva sesuai aktivasi aturan (MIN), lalu gabungkan (MAX).
            $aggregated = max(
                min($activation['low'], $sets['low']),
                min($activation['medium'], $sets['medium']),
                min($activation['high'], $sets['high']),
            );
            $area += $aggregated * $width;
            // Momen = posisi z dikali tinggi kurva dan lebar interval.
            $moment += $z * $aggregated * $width;
        }

        // Rumus centroid: jumlah momen dibagi jumlah luas. Jika tidak ada area aktif,
        // kembalikan 0 untuk menghindari pembagian dengan nol.
        return $area > 0 ? $moment / $area : 0.0;
    }
}
