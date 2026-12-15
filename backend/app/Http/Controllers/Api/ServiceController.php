<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Mengelola daftar layanan jahit dan harga standar yang ditawarkan.
class ServiceController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Service::query()->withCount('orderDetails')->orderBy('service_name');
        if ($request->boolean('active_only')) $query->where('is_active', true);
        if ($request->filled('status') && in_array($request->string('status')->toString(), ['Aktif', 'Nonaktif'], true)) $query->where('is_active', $request->string('status')->toString() === 'Aktif');
        if ($search = $request->string('search')->toString()) $query->where('service_name', 'like', "%{$search}%");
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }
    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $service = Service::create($request->validate(['service_name' => ['required', 'string', 'max:120'], 'description' => ['nullable', 'string'], 'default_price' => ['required', 'numeric', 'min:0'], 'is_active' => ['sometimes', 'boolean']]));
        return response()->json(['data' => $service], 201);
    }
    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Service $service): JsonResponse { return response()->json(['data' => $service->loadCount('orderDetails')]); }
    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Service $service): JsonResponse
    {
        $service->update($request->validate(['service_name' => ['sometimes', 'required', 'string', 'max:120'], 'description' => ['sometimes', 'nullable', 'string'], 'default_price' => ['sometimes', 'required', 'numeric', 'min:0'], 'is_active' => ['sometimes', 'boolean']]));
        return response()->json(['data' => $service->fresh()]);
    }
    // Menghapus data yang dipilih.
    public function destroy(Service $service): JsonResponse
    {
        if ($service->orderDetails()->exists()) return response()->json(['message' => 'Layanan sudah digunakan pada detail pesanan.'], 409);
        $service->delete(); return response()->json(['message' => 'Layanan berhasil dihapus.']);
    }
}
