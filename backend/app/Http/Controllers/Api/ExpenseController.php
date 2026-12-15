<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Endpoint CRUD pengeluaran, dibatasi pada catatan milik akun yang login.
class ExpenseController extends Controller
{
    // Mengambil daftar data untuk ditampilkan di frontend.
    public function index(Request $request): JsonResponse
    {
        $query = Expense::where('user_id', $request->user()->id)->latest('expense_date');
        if ($request->filled('from')) $query->whereDate('expense_date', '>=', $request->date('from'));
        if ($request->filled('to')) $query->whereDate('expense_date', '<=', $request->date('to'));
        if ($request->filled('month')) $query->whereRaw("DATE_FORMAT(expense_date, '%Y-%m') = ?", [$request->string('month')]);
        if ($search = $request->string('search')->toString()) $query->where('description', 'like', "%{$search}%");
        return response()->json($query->paginate(min($request->integer('per_page', 10), 100)));
    }
    // Memvalidasi lalu menyimpan data baru.
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['expense_date' => ['required', 'date'], 'description' => ['required', 'string', 'max:255'], 'amount' => ['required', 'numeric', 'min:0'], 'notes' => ['nullable', 'string']]);
        $data['user_id'] = $request->user()->id;
        return response()->json(['data' => Expense::create($data)], 201);
    }
    // Mengambil satu data beserta relasi yang diperlukan.
    public function show(Request $request, Expense $expense): JsonResponse { abort_unless($expense->user_id === $request->user()->id, 404); return response()->json(['data' => $expense]); }
    // Memvalidasi lalu memperbarui data yang dipilih.
    public function update(Request $request, Expense $expense): JsonResponse
    {
        abort_unless($expense->user_id === $request->user()->id, 404);
        $expense->update($request->validate(['expense_date' => ['sometimes', 'required', 'date'], 'description' => ['sometimes', 'required', 'string', 'max:255'], 'amount' => ['sometimes', 'required', 'numeric', 'min:0'], 'notes' => ['sometimes', 'nullable', 'string']]));
        return response()->json(['data' => $expense->fresh()]);
    }
    // Menghapus data yang dipilih.
    public function destroy(Request $request, Expense $expense): JsonResponse { abort_unless($expense->user_id === $request->user()->id, 404); $expense->delete(); return response()->json(['message' => 'Pengeluaran berhasil dihapus.']); }
}
