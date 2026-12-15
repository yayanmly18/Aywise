<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Income;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// Endpoint CRUD pemasukan dan pemeriksaan kepemilikan data akun.
class IncomeController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Income::with('order:id,order_code')->where('user_id', $request->user()->id)->latest('income_date');
        if ($request->filled('from')) $query->whereDate('income_date', '>=', $request->date('from'));
        if ($request->filled('to')) $query->whereDate('income_date', '<=', $request->date('to'));
        if ($request->filled('month')) $query->whereRaw("DATE_FORMAT(income_date, '%Y-%m') = ?", [$request->string('month')]);
        if ($search = $request->string('search')->toString()) $query->where('description', 'like', "%{$search}%");
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }
    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['order_id' => ['nullable', 'exists:orders,id', 'unique:incomes,order_id'], 'income_date' => ['required', 'date'], 'description' => ['required', 'string', 'max:255'], 'amount' => ['required', 'numeric', 'min:0']]);
        $data['user_id'] = $request->user()->id;
        return response()->json(['data' => Income::create($data)], 201);
    }
    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Request $request, Income $income): JsonResponse { abort_unless($income->user_id === $request->user()->id, 404); return response()->json(['data' => $income->load('order')]); }
    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Income $income): JsonResponse
    {
        abort_unless($income->user_id === $request->user()->id, 404);
        $income->update($request->validate(['income_date' => ['sometimes', 'required', 'date'], 'description' => ['sometimes', 'required', 'string', 'max:255'], 'amount' => ['sometimes', 'required', 'numeric', 'min:0']]));
        return response()->json(['data' => $income->fresh()]);
    }
    // Menghapus data yang dipilih.
    public function destroy(Request $request, Income $income): JsonResponse { abort_unless($income->user_id === $request->user()->id, 404); $income->delete(); return response()->json(['message' => 'Pemasukan berhasil dihapus.']); }
}
