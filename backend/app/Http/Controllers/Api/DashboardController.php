<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Income;
use App\Models\Order;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Menyusun angka ringkasan dan tren untuk halaman dashboard.
class DashboardController extends Controller
{
    // Menjalankan permintaan utama controller ini.
    public function __invoke(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'month' => ['sometimes', 'date_format:Y-m'],
            'from' => ['required_with:to', 'date_format:Y-m-d'],
            'to' => ['required_with:from', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        if (isset($filters['from'], $filters['to'])) {
            $start = Carbon::parse($filters['from'])->startOfDay();
            $end = Carbon::parse($filters['to'])->endOfDay();
            $period = $start->format('Y-m');
        } else {
            $period = $filters['month'] ?? now()->format('Y-m');
            $start = Carbon::createFromFormat('Y-m', $period)->startOfMonth();
            $end = $start->copy()->endOfMonth();
        }
        $days = $start->copy()->startOfDay()->diffInDays($end->copy()->startOfDay()) + 1;
        $previousStart = $start->copy()->subDays($days);
        $previousEnd = $start->copy()->subSecond();
        $userId = $request->user()->id;

        $revenue = Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->sum('amount');
        $previousRevenue = Income::where('user_id', $userId)->whereBetween('income_date', [$previousStart, $previousEnd])->sum('amount');
        $expenses = Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->sum('amount');
        $orderQuery = Order::whereBetween('order_date', [$start, $end]);
        $orderUnitsQuery = DB::table('orders')->join('order_details', 'orders.id', '=', 'order_details.order_id')->whereBetween('orders.order_date', [$start, $end]);
        $ordersCount = (int) (clone $orderUnitsQuery)->sum('order_details.quantity');
        $previousOrders = (int) DB::table('orders')->join('order_details', 'orders.id', '=', 'order_details.order_id')->whereBetween('orders.order_date', [$previousStart, $previousEnd])->sum('order_details.quantity');
        $statusCounts = (clone $orderUnitsQuery)->selectRaw('orders.work_status as work_status, SUM(order_details.quantity) as total')->groupBy('orders.work_status')->pluck('total', 'work_status');
        $dailyIncome = Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->selectRaw('DATE(income_date) as day, SUM(amount) as total')->groupBy('day')->pluck('total', 'day');
        $dailyExpense = Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->selectRaw('DATE(expense_date) as day, SUM(amount) as total')->groupBy('day')->pluck('total', 'day');
        $dailyOrders = (clone $orderUnitsQuery)->selectRaw('DATE(orders.order_date) as day, SUM(order_details.quantity) as total')->groupBy('day')->pluck('total', 'day');
        $trends = collect(range(0, $days - 1))->map(function ($offset) use ($start, $dailyIncome, $dailyExpense, $dailyOrders) {
            $date = $start->copy()->addDays($offset)->toDateString();
            return ['date' => $date, 'day' => (int) Carbon::parse($date)->day, 'income' => (float) ($dailyIncome[$date] ?? 0), 'expense' => (float) ($dailyExpense[$date] ?? 0), 'orders' => (int) ($dailyOrders[$date] ?? 0)];
        });
        $recentOrders = (clone $orderQuery)->with(['customer:id,name,customer_code', 'payment:id,order_id,payment_status'])->latest('id')->limit(5)->get();
        $activities = collect()
            ->merge(Income::with('order:id,order_code')->where('user_id', $userId)->whereBetween('income_date', [$start, $end])->latest('created_at')->limit(3)->get()->map(fn ($item) => ['type' => 'income', 'title' => 'Pembayaran diterima', 'description' => $item->description, 'amount' => (float) $item->amount, 'created_at' => $item->created_at]))
            ->merge((clone $orderQuery)->with('customer:id,name')->latest('created_at')->limit(3)->get()->map(fn ($item) => ['type' => 'order', 'title' => 'Pesanan baru dibuat', 'description' => $item->order_code.' • '.$item->customer?->name, 'amount' => null, 'created_at' => $item->created_at]))
            ->sortByDesc('created_at')->take(5)->values();

        return response()->json(['data' => [
            'period' => ['month' => $period, 'start' => $start->toDateString(), 'end' => $end->toDateString()],
            'stats' => [
                'orders' => $ordersCount, 'orders_change_percent' => $this->percentChange($ordersCount, $previousOrders),
                'customers' => Customer::count(), 'revenue' => (float) $revenue,
                'revenue_change_percent' => $this->percentChange((float) $revenue, (float) $previousRevenue), 'expenses' => (float) $expenses,
            ],
            'order_status' => [
                'waiting' => (int) ($statusCounts['Menunggu'] ?? 0), 'processing' => (int) ($statusCounts['Diproses'] ?? 0),
                'completed' => (int) ($statusCounts['Selesai'] ?? 0), 'cancelled' => (int) ($statusCounts['Dibatalkan'] ?? 0),
            ],
            'trends' => $trends, 'recent_orders' => $recentOrders, 'activities' => $activities,
            'transactions' => collect()
                ->merge(Income::where('user_id', $userId)->whereBetween('income_date', [$start, $end])->with('order:id,order_code')->latest('income_date')->get()->map(fn ($item) => ['date' => $item->income_date, 'reference' => $item->order?->order_code ?? 'Manual', 'description' => $item->description, 'type' => 'Pemasukan', 'amount' => (float) $item->amount]))
                ->merge(Expense::where('user_id', $userId)->whereBetween('expense_date', [$start, $end])->latest('expense_date')->get()->map(fn ($item) => ['date' => $item->expense_date, 'reference' => 'EXP-'.$item->id, 'description' => $item->description, 'type' => 'Pengeluaran', 'amount' => (float) $item->amount]))
                ->sortByDesc('date')->values(),
        ]]);
    }

    // Menghitung persentase perubahan dibanding periode sebelumnya.
    private function percentChange(float|int $current, float|int $previous): ?float
    {
        if ($previous == 0) return $current == 0 ? 0 : null;
        return round((($current - $previous) / $previous) * 100, 1);
    }
}
