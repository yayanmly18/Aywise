<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\FuzzyAnalysis;
use App\Models\Income;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnalysisController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $month = $request->validate(['month' => ['sometimes', 'date_format:Y-m']])['month'] ?? now()->format('Y-m');
        $start = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
        $end = $start->copy()->endOfMonth();
        $userId = $request->user()->id;
        $orders = Order::whereBetween('order_date', [$start, $end])->count();
        $revenue = (float) Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->sum('amount');
        $expenses = (float) Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->sum('amount');

        $orderMembership = $this->memberships((float) $orders, 20, 50, 80);
        $revenueMembership = $this->memberships($revenue, 1500000, 3500000, 5500000);
        $rules = [
            'low' => ['low' => 'low', 'medium' => 'low', 'high' => 'medium'],
            'medium' => ['low' => 'low', 'medium' => 'medium', 'high' => 'high'],
            'high' => ['low' => 'medium', 'medium' => 'high', 'high' => 'high'],
        ];
        $output = ['low' => 0.0, 'medium' => 0.0, 'high' => 0.0];
        foreach ($orderMembership as $orderBand => $orderDegree) {
            foreach ($revenueMembership as $revenueBand => $revenueDegree) {
                $target = $rules[$revenueBand][$orderBand];
                $output[$target] = max($output[$target], min($orderDegree, $revenueDegree));
            }
        }
        $denominator = array_sum($output);
        $score = $denominator > 0 ? round((25 * $output['low'] + 50 * $output['medium'] + 75 * $output['high']) / $denominator, 2) : 0;
        $category = $score < 40 ? 'Rendah' : ($score < 65 ? 'Sedang' : 'Tinggi');
        $recommendation = match ($category) {
            'Rendah' => 'Perkuat promosi lokal, hubungi kembali pelanggan lama, dan tinjau layanan yang paling diminati.',
            'Tinggi' => 'Pertahankan kualitas pengerjaan, atur kapasitas produksi, dan jaga ketersediaan bahan.',
            default => 'Pesanan dan pendapatan masih dapat ditingkatkan. Evaluasi harga, biaya bahan, dan promosi pelanggan.',
        };

        $analysis = FuzzyAnalysis::updateOrCreate(
            ['user_id' => $userId, 'period_start' => $start->toDateString(), 'period_end' => $end->toDateString()],
            ['total_orders' => $orders, 'total_revenue' => $revenue, 'fuzzy_score' => $score, 'recommendation_category' => $category, 'recommendation' => $recommendation],
        );

        return response()->json(['data' => [
            'period' => $month, 'total_orders' => $orders, 'total_revenue' => $revenue, 'total_expenses' => $expenses,
            'membership' => ['orders' => $orderMembership, 'revenue' => $revenueMembership],
            'output_membership' => $output, 'score' => (float) $analysis->fuzzy_score,
            'category' => $analysis->recommendation_category, 'recommendation' => $analysis->recommendation,
        ]]);
    }

    private function memberships(float $value, float $lowLimit, float $midPoint, float $highLimit): array
    {
        return [
            'low' => $value <= $lowLimit ? 1 : max(0, ($midPoint - $value) / ($midPoint - $lowLimit)),
            'medium' => $value <= $lowLimit || $value >= $highLimit ? 0 : ($value <= $midPoint ? ($value - $lowLimit) / ($midPoint - $lowLimit) : ($highLimit - $value) / ($highLimit - $midPoint)),
            'high' => $value >= $highLimit ? 1 : max(0, ($value - $midPoint) / ($highLimit - $midPoint)),
        ];
    }
}
