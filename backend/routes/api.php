<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\FormOptionsController;
use App\Http\Controllers\Api\IncomeController;
use App\Http\Controllers\Api\MeasurementController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ServiceController;
use Illuminate\Support\Facades\Route;

// Semua endpoint API diberi versi v1 agar perubahan berikutnya bisa tetap kompatibel.
Route::prefix('v1')->group(function () {
    // Login dibatasi agar percobaan kata sandi tidak bisa dilakukan terlalu cepat.
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

    // Endpoint selain login hanya dapat dipakai dengan token Sanctum yang valid.
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::get('/dashboard', DashboardController::class);
        Route::get('/analysis', AnalysisController::class);
        Route::get('/form-options', FormOptionsController::class);

        // Resource CRUD untuk data pelanggan, ukuran, layanan, pesanan, dan keuangan.
        Route::apiResource('customers', CustomerController::class);
        Route::apiResource('measurements', MeasurementController::class);
        Route::apiResource('services', ServiceController::class);
        Route::apiResource('orders', OrderController::class);
        Route::apiResource('payments', PaymentController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
        Route::apiResource('incomes', IncomeController::class);
        Route::apiResource('expenses', ExpenseController::class);
    });
});
