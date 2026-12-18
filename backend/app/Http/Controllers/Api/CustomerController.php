<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// Mengelola data pelanggan beserta relasi ukuran dan pesanan mereka.
class CustomerController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Customer::query()->withCount('orders')
            ->when($request->filled('from'), fn ($q) => $q->whereDate('created_at', '>=', $request->date('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('created_at', '<=', $request->date('to')))
            ->latest('id');
        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")
                ->orWhere('customer_code', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%"));
        }
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }

    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_code' => ['nullable', 'string', 'max:30', 'unique:customers,customer_code'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:25'],
            'address' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ]);
        $data['customer_code'] ??= 'PLG-'.str_pad((string) ((Customer::max('id') ?? 0) + 1), 3, '0', STR_PAD_LEFT);
        $customer = Customer::create($data);
        return response()->json(['data' => $customer], 201);
    }

    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Customer $customer): JsonResponse
    {
        return response()->json(['data' => $customer->load([
            'measurements',
            'orders' => fn ($query) => $query->with(['details', 'payment'])->latest('order_date')->latest('id'),
        ])]);
    }

    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'customer_code' => ['sometimes', 'required', 'string', 'max:30', Rule::unique('customers')->ignore($customer->id)],
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:25'],
            'address' => ['sometimes', 'nullable', 'string'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);
        $customer->update($data);
        return response()->json(['data' => $customer->fresh()]);
    }

    // Menghapus data yang dipilih.
    public function destroy(Customer $customer): JsonResponse
    {
        if ($customer->orders()->exists() || $customer->measurements()->exists()) {
            return response()->json(['message' => 'Pelanggan memiliki pesanan atau ukuran yang masih terkait.'], 409);
        }
        $customer->delete();
        return response()->json(['message' => 'Pelanggan berhasil dihapus.']);
    }
}
