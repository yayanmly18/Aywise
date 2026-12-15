<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Income;
use App\Models\Order;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

// Mengelola pembayaran pesanan dan menyelaraskan catatan pemasukan.
class PaymentController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Payment::with('order.customer')->latest('id')
            ->when($request->filled('status'), fn ($q) => $q->where('payment_status', $request->string('status')))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('payment_date', '>=', $request->date('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('payment_date', '<=', $request->date('to')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $search = $request->string('search')->toString();
                $q->whereHas('order', fn ($order) => $order->where('order_code', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($customer) => $customer->where('name', 'like', "%{$search}%")));
            });
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }
    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['order_id' => ['required', 'exists:orders,id', 'unique:payments,order_id'], 'amount' => ['required', 'numeric', 'min:0'], 'payment_status' => ['required', Rule::in(['Belum Bayar', 'Lunas'])], 'payment_date' => ['nullable', 'date'], 'payment_method' => ['nullable', 'string', 'max:50'], 'notes' => ['nullable', 'string']]);
        $payment = DB::transaction(fn () => $this->savePayment($data, $request));
        return response()->json(['data' => $payment->load('order.customer')], 201);
    }
    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Payment $payment): JsonResponse { return response()->json(['data' => $payment->load('order.customer')]); }
    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Payment $payment): JsonResponse
    {
        $data = $request->validate(['amount' => ['sometimes', 'required', 'numeric', 'min:0'], 'payment_status' => ['sometimes', 'required', Rule::in(['Belum Bayar', 'Lunas'])], 'payment_date' => ['sometimes', 'nullable', 'date'], 'payment_method' => ['sometimes', 'nullable', 'string', 'max:50'], 'notes' => ['sometimes', 'nullable', 'string']]);
        DB::transaction(fn () => $this->savePayment($data, $request, $payment));
        return response()->json(['data' => $payment->fresh()->load('order.customer')]);
    }
    // Menghapus data yang dipilih.
    public function destroy(Request $request, Payment $payment): JsonResponse
    {
        DB::transaction(function () use ($request, $payment) {
            Income::where('order_id', $payment->order_id)->where('user_id', $request->user()->id)->delete();
            $payment->delete();
        });
        return response()->json(['message' => 'Pembayaran berhasil dihapus.']);
    }
    // Menyimpan pembayaran dan memperbarui catatan keuangan terkait.
    private function savePayment(array $data, Request $request, ?Payment $payment = null): Payment
    {
        $payment ??= new Payment(['order_id' => $data['order_id']]);
        $payment->fill($data);
        if (($data['payment_status'] ?? $payment->payment_status) === 'Lunas') $payment->payment_date ??= now()->toDateString();
        $payment->save();
        $order = Order::with('customer')->findOrFail($payment->order_id);
        if ($payment->payment_status === 'Lunas') {
            Income::updateOrCreate(['order_id' => $order->id], [
                'user_id' => $request->user()->id, 'income_date' => $payment->payment_date ?? now()->toDateString(),
                'description' => 'Pembayaran '.$order->order_code.' - '.$order->customer->name, 'amount' => $payment->amount,
            ]);
        } else {
            Income::where('order_id', $order->id)->where('user_id', $request->user()->id)->delete();
        }
        return $payment;
    }
}
