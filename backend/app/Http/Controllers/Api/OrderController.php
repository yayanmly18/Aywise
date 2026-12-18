<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

// Membuat dan mengelola pesanan, rincian layanan, serta kode pesanan.
class OrderController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['customer:id,name,customer_code', 'payment:id,order_id,amount,payment_status,payment_date,payment_method'])
            ->when($request->filled('status'), fn ($q) => $q->where('work_status', $request->string('status')))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('order_date', '>=', $request->date('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('order_date', '<=', $request->date('to')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->string('search')->toString();
                $q->where(fn ($sub) => $sub->where('order_code', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$search}%")));
            })->latest('order_date')->latest('id');
        $orders = $query->paginate(min($request->integer('per_page', 10), 100));
        $statusCounts = (clone $query)->setEagerLoads([])->reorder()
            ->join('order_details', 'orders.id', '=', 'order_details.order_id')
            ->selectRaw('orders.work_status as work_status, SUM(order_details.quantity) as total')
            ->groupBy('orders.work_status')->get()->keyBy('work_status');
        $stats = [
            'total_units' => (int) $statusCounts->sum('total'),
            'waiting' => (int) ($statusCounts['Menunggu']->total ?? 0),
            'processing' => (int) ($statusCounts['Diproses']->total ?? 0),
            'done' => (int) ($statusCounts['Selesai']->total ?? 0),
        ];
        return response()->json([
            ...$orders->toArray(),
            'stats' => $stats,
        ]);
    }

    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_code' => ['nullable', 'string', 'max:40', 'unique:orders,order_code'],
            'customer_id' => ['required', 'exists:customers,id'],
            'order_date' => ['required', 'date'], 'due_date' => ['nullable', 'date', 'after_or_equal:order_date'],
            'work_status' => ['sometimes', Rule::in(['Menunggu', 'Diproses', 'Selesai', 'Dibatalkan'])],
            'notes' => ['nullable', 'string'],
            'details' => ['required', 'array', 'min:1'],
            'details.*.service_id' => ['required', 'exists:services,id'],
            'details.*.measurement_id' => ['nullable', 'exists:measurements,id'],
            'details.*.garment_name' => ['required', 'string', 'max:120'],
            'details.*.quantity' => ['required', 'integer', 'min:1'],
            'details.*.unit_price' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'details.*.garment_label_code' => ['nullable', 'string', 'max:50', 'unique:order_details,garment_label_code'],
            'details.*.notes' => ['nullable', 'string'],
        ]);

        $order = DB::transaction(function () use ($data) {
            $details = $data['details'];
            $servicePrices = Service::whereIn('id', collect($details)->pluck('service_id')->unique())->get()->keyBy('id');
            $total = collect($details)->sum(fn ($item) => (float) $servicePrices[$item['service_id']]->default_price * (int) $item['quantity']);
            $code = $data['order_code'] ?? $this->nextOrderCode($data['order_date']);
            $order = Order::create([
                'order_code' => $code, 'customer_id' => $data['customer_id'], 'order_date' => $data['order_date'],
                'due_date' => $data['due_date'] ?? null, 'total_amount' => $total,
                'work_status' => $data['work_status'] ?? 'Menunggu', 'pickup_status' => 'Belum Diambil', 'notes' => $data['notes'] ?? null,
            ]);
            foreach ($details as $detail) {
                $detail['unit_price'] = $servicePrices[$detail['service_id']]->default_price;
                $detail['order_id'] = $order->id;
                $detail['subtotal'] = (float) $detail['unit_price'] * (int) $detail['quantity'];
                $order->details()->create($detail);
            }
            $order->payment()->create(['amount' => $total, 'payment_status' => 'Belum Bayar']);
            return $order;
        });

        return response()->json(['data' => $order->load(['customer', 'details.service', 'payment'])], 201);
    }

    // Membuat kode pesanan berikutnya berdasarkan tanggal.
    private function nextOrderCode(string $date): string
    {
        $prefix = 'ORD-'.date('ym', strtotime($date)).'-';
        $next = Order::where('order_code', 'like', $prefix.'%')->count() + 1;
        return $prefix.str_pad((string) $next, 3, '0', STR_PAD_LEFT);
    }

    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Order $order): JsonResponse { return response()->json(['data' => $order->load(['customer', 'details.service', 'details.measurement', 'payment'])]); }

    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate([
            'due_date' => ['sometimes', 'nullable', 'date', 'after_or_equal:'.$order->order_date->toDateString()],
            'work_status' => ['sometimes', Rule::in(['Menunggu', 'Diproses', 'Selesai', 'Dibatalkan'])],
            'pickup_status' => ['sometimes', Rule::in(['Belum Diambil', 'Sudah Diambil'])],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);
        $workStatus = $data['work_status'] ?? $order->work_status;
        $paymentStatus = $order->payment?->payment_status;
        if (($data['pickup_status'] ?? null) === 'Sudah Diambil' && ($workStatus !== 'Selesai' || $paymentStatus !== 'Lunas')) {
            return response()->json(['message' => 'Pesanan harus selesai dan lunas sebelum diambil.'], 422);
        }
        $order->update($data);
        return response()->json(['data' => $order->fresh()->load(['customer', 'payment'])]);
    }

    // Menghapus data yang dipilih.
    public function destroy(Order $order): JsonResponse
    {
        if ($order->payment()->where('payment_status', 'Lunas')->exists() || $order->income()->exists()) return response()->json(['message' => 'Pesanan sudah memiliki transaksi lunas atau pemasukan, sehingga tidak dapat dihapus.'], 409);
        DB::transaction(function () use ($order) {
            $order->payment()->delete();
            $order->details()->delete();
            $order->delete();
        });
        return response()->json(['message' => 'Pesanan berhasil dihapus.']);
    }
}
