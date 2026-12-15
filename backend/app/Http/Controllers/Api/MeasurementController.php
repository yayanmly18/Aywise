<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Measurement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Mengelola catatan ukuran badan yang terhubung ke pelanggan.
class MeasurementController extends Controller
{
    private array $sizeRules = [
        'customer_id' => ['required', 'exists:customers,id'],
        'measurement_date' => ['required', 'date'],
        'chest_cm' => ['nullable', 'numeric', 'min:0'], 'waist_cm' => ['nullable', 'numeric', 'min:0'],
        'hip_cm' => ['nullable', 'numeric', 'min:0'], 'shoulder_cm' => ['nullable', 'numeric', 'min:0'],
        'sleeve_cm' => ['nullable', 'numeric', 'min:0'], 'garment_length_cm' => ['nullable', 'numeric', 'min:0'],
        'notes' => ['nullable', 'string'],
    ];

    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Measurement::with('customer:id,name,customer_code')->latest('measurement_date')->latest('id');
        if ($request->filled('customer_id')) $query->where('customer_id', $request->integer('customer_id'));
        if ($request->filled('from')) $query->whereDate('measurement_date', '>=', $request->date('from'));
        if ($request->filled('to')) $query->whereDate('measurement_date', '<=', $request->date('to'));
        if ($search = $request->string('search')->toString()) $query->whereHas('customer', fn ($q) => $q->where('name', 'like', "%{$search}%"));
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }

    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse { return response()->json(['data' => Measurement::create($request->validate($this->sizeRules))->load('customer')], 201); }
    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Measurement $measurement): JsonResponse { return response()->json(['data' => $measurement->load('customer')]); }
    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Measurement $measurement): JsonResponse
    {
        $rules = collect($this->sizeRules)->map(fn ($rule) => array_merge(['sometimes'], $rule))->all();
        $measurement->update($request->validate($rules));
        return response()->json(['data' => $measurement->fresh()->load('customer')]);
    }
    // Menghapus data yang dipilih.
    public function destroy(Measurement $measurement): JsonResponse { $measurement->delete(); return response()->json(['message' => 'Ukuran berhasil dihapus.']); }
}
