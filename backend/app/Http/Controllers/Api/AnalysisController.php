<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\FuzzyAnalysis;
use App\Models\Income;
use App\Models\Order;
use App\Models\OrderDetail;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Menghitung analisis fuzzy dari riwayat pesanan dan pemasukan.
class AnalysisController extends Controller
{
    // Menjalankan permintaan utama controller ini.
    public function __invoke(Request $request): JsonResponse
    {
        $month = $request->validate(['month' => ['sometimes', 'date_format:Y-m']])['month'] ?? now()->format('Y-m');
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        $end = $start->copy()->endOfMonth();
        $userId = $request->user()->id;
        $orders = (int) OrderDetail::whereHas('order', fn ($query) => $query->whereBetween('order_date', [$start, $end]))->sum('quantity');
        $revenue = (float) Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->sum('amount');
        $expenses = (float) Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->sum('amount');

        // Do not produce a fuzzy score when neither input has transaction data.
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

        // Derive each input range from recorded monthly history up to the
        // selected period, so later periods do not affect earlier analyses.
        $orderHistory = [];
        foreach (Order::whereDate('order_date', '<=', $end)->withSum('details', 'quantity')->get(['id', 'order_date']) as $order) {
            $key = Carbon::parse($order->order_date)->format('Y-m');
            $orderHistory[$key] = ($orderHistory[$key] ?? 0) + (int) ($order->details_sum_quantity ?? 0);
        }
        $revenueHistory = [];
        foreach (Income::where('user_id', $userId)->whereDate('income_date', '<=', $end)->get(['income_date', 'amount']) as $income) {
            $key = Carbon::parse($income->income_date)->format('Y-m');
            $revenueHistory[$key] = ($revenueHistory[$key] ?? 0) + (float) $income->amount;
        }
        $historyKeys = array_unique([...array_keys($orderHistory), ...array_keys($revenueHistory), $month]);
        sort($historyKeys);
        $historyStart = Carbon::createFromFormat('Y-m', $historyKeys[0])->startOfMonth();
        $orderHistoryValues = [];
        $revenueHistoryValues = [];
        for ($historyMonth = $historyStart->copy(); $historyMonth <= $start; $historyMonth->addMonth()) {
            $key = $historyMonth->format('Y-m');
            $orderHistoryValues[] = (float) ($orderHistory[$key] ?? 0);
            $revenueHistoryValues[] = (float) ($revenueHistory[$key] ?? 0);
        }
        $orderParameters = $this->historicalParameters($orderHistoryValues, 1.0);
        $revenueParameters = $this->historicalParameters($revenueHistoryValues, 1.0);
        $orderMembership = $this->memberships((float) $orders, ...$orderParameters);
        $revenueMembership = $this->memberships($revenue, ...$revenueParameters);
        $rules = [
            // Rows are order sets; columns are revenue sets (Table 3.5).
            'low' => ['low' => 'high', 'medium' => 'high', 'high' => 'medium'],
            'medium' => ['low' => 'medium', 'medium' => 'low', 'high' => 'high'],
            'high' => ['low' => 'medium', 'medium' => 'high', 'high' => 'high'],
        ];
        $output = ['low' => 0.0, 'medium' => 0.0, 'high' => 0.0];
        foreach ($orderMembership as $orderBand => $orderDegree) {
            foreach ($revenueMembership as $revenueBand => $revenueDegree) {
                $target = $rules[$orderBand][$revenueBand];
                $output[$target] = max($output[$target], min($orderDegree, $revenueDegree));
            }
        }
        // Mamdani clipping + MAX aggregation, followed by continuous Centroid
        // approximation over the document's 0..100 output universe.
        $score = round($this->centroid($output), 2);
        $resultMembership = $this->outputMemberships($score);
        $categoryKey = array_keys($resultMembership, max($resultMembership), true)[0];
        $category = ['low' => 'Rendah', 'medium' => 'Sedang', 'high' => 'Tinggi'][$categoryKey];
        $recommendation = match ($category) {
            'Rendah' => 'Pertahankan kondisi usaha dan lakukan pemantauan secara berkala.',
            'Sedang' => 'Evaluasi harga dan biaya operasional untuk meningkatkan kinerja usaha.',
            'Tinggi' => 'Tingkatkan promosi dan kapasitas pelayanan untuk mendukung perkembangan usaha.',
        };

        $analysis = FuzzyAnalysis::updateOrCreate(
            ['user_id' => $userId, 'period_start' => $start->toDateString(), 'period_end' => $end->toDateString()],
            ['total_orders' => $orders, 'total_revenue' => $revenue, 'fuzzy_score' => $score, 'recommendation_category' => $category, 'recommendation' => $recommendation],
        );

        return response()->json(['data' => [
            'period' => $month, 'total_orders' => $orders, 'total_revenue' => $revenue, 'total_expenses' => $expenses,
            'parameters' => ['orders' => $orderParameters, 'revenue' => $revenueParameters],
            'membership' => ['orders' => $orderMembership, 'revenue' => $revenueMembership],
            'output_membership' => $output, 'result_membership' => $resultMembership, 'score' => (float) $analysis->fuzzy_score,
            'category' => $analysis->recommendation_category, 'recommendation' => $analysis->recommendation,
        ]]);
    }

    // Menghitung derajat keanggotaan fuzzy untuk nilai masukan.
    private function memberships(float $value, float $lowLimit, float $midPoint, float $highLimit): array
    {
        return [
            'low' => $value <= $lowLimit ? 1 : max(0, ($midPoint - $value) / ($midPoint - $lowLimit)),
            'medium' => $value <= $lowLimit || $value >= $highLimit ? 0 : ($value <= $midPoint ? ($value - $lowLimit) / ($midPoint - $lowLimit) : ($highLimit - $value) / ($highLimit - $midPoint)),
            'high' => $value >= $highLimit ? 1 : max(0, ($value - $midPoint) / ($highLimit - $midPoint)),
        ];
    }

    // Menghitung keanggotaan pada himpunan keluaran fuzzy.
    private function outputMemberships(float $value): array
    {
        return $this->memberships($value, 0, 50, 100);
    }

    /** @return array{0: float, 1: float, 2: float} */
    // Menentukan parameter fuzzy dari rentang data historis.
    private function historicalParameters(array $values, float $minimumSpread): array
    {
        if ($values === []) $values = [0.0];
        $low = min($values);
        $middle = array_sum($values) / count($values);
        $high = max($values);
        if ($high <= $low) {
            $spread = max(abs($high) * 0.01, $minimumSpread);
            $low = max(0.0, $low - $spread);
            $high += $spread;
        }

        return [$low, $middle, $high];
    }

    // Mengubah hasil agregasi fuzzy menjadi nilai tegas.
    private function centroid(array $activation): float
    {
        $steps = 10000;
        $width = 100 / $steps;
        $area = 0.0;
        $moment = 0.0;
        for ($i = 0; $i < $steps; $i++) {
            $z = ($i + 0.5) * $width;
            $sets = $this->outputMemberships($z);
            $aggregated = max(
                min($activation['low'], $sets['low']),
                min($activation['medium'], $sets['medium']),
                min($activation['high'], $sets['high']),
            );
            $area += $aggregated * $width;
            $moment += $z * $aggregated * $width;
        }

        return $area > 0 ? $moment / $area : 0.0;
    }
}
