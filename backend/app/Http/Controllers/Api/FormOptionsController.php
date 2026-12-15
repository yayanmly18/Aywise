<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Service;
use Illuminate\Http\JsonResponse;

// Menyediakan pilihan referensi yang dibutuhkan formulir frontend.
class FormOptionsController extends Controller
{
    // Menjalankan permintaan utama controller ini.
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'customers' => Customer::query()->select('id', 'customer_code', 'name')->orderBy('name')->limit(100)->get(),
            'services' => Service::query()->select('id', 'service_name', 'default_price', 'is_active')->orderBy('service_name')->limit(100)->get(),
            'orders' => Order::query()->select('id', 'order_code', 'customer_id')->with(['customer:id,name', 'payment:id,order_id'])->latest('id')->limit(100)->get(),
        ]);
    }
}
