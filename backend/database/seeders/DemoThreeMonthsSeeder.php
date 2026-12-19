<?php

namespace Database\Seeders;

use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DemoThreeMonthsSeeder extends Seeder
{
    public function run(): void
    {
        $userId = DB::table('users')->value('id');
        if (!$userId) {
            throw new \RuntimeException('Buat akun pengguna sebelum menjalankan seeder data contoh.');
        }

        $services = [
            ['name' => 'Jahit Kemeja', 'price' => 125000],
            ['name' => 'Jahit Celana', 'price' => 110000],
            ['name' => 'Jahit Dress', 'price' => 250000],
            ['name' => 'Permak Pakaian', 'price' => 35000],
        ];

        foreach ($services as $service) {
            DB::table('services')->updateOrInsert(
                ['service_name' => $service['name']],
                ['description' => 'Data contoh AYWISE', 'default_price' => $service['price'], 'is_active' => true,
                    'updated_at' => now(), 'created_at' => now()]
            );
        }
        $serviceIds = DB::table('services')->whereIn('service_name', array_column($services, 'name'))->pluck('id', 'service_name');

        $people = [
            ['Nadia Putri', '081234560101'], ['Budi Santoso', '081234560102'],
            ['Siti Rahma', '081234560103'], ['Andi Pratama', '081234560104'],
            ['Rina Marlina', '081234560105'], ['Dewi Anggraini', '081234560106'],
            ['Fajar Nugraha', '081234560107'], ['Maya Lestari', '081234560108'],
            ['Rizky Ramadhan', '081234560109'], ['Lina Oktaviani', '081234560110'],
            ['Dimas Saputra', '081234560111'], ['Ayu Wulandari', '081234560112'],
        ];

        foreach ($people as $index => [$name, $phone]) {
            DB::table('customers')->updateOrInsert(
                ['customer_code' => 'DEMO-'.str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT)],
                ['name' => $name, 'phone' => $phone, 'address' => 'Jl. Melati No. '.($index + 1),
                    'notes' => 'Pelanggan data contoh', 'updated_at' => now(), 'created_at' => now()]
            );
        }
        $customerIds = DB::table('customers')->where('customer_code', 'like', 'DEMO-%')->orderBy('id')->pluck('id')->all();

        $today = CarbonImmutable::now('Asia/Bangkok')->startOfDay();
        $start = $today->subMonths(2)->startOfMonth();
        $orderCount = 0;
        $expenseCount = 0;
        $expenseLabels = ['Pembelian kain', 'Benang dan perlengkapan', 'Listrik dan air', 'Perawatan mesin'];

        DB::transaction(function () use ($userId, $serviceIds, $customerIds, $today, $start, &$orderCount, &$expenseCount, $expenseLabels) {
            for ($month = 0; $month < 3; $month++) {
                $monthStart = $start->addMonths($month);
                $daysInMonth = min($monthStart->daysInMonth, $today->day);
                $ordersThisMonth = $month === 2 ? 12 : 14;

                for ($i = 1; $i <= $ordersThisMonth; $i++) {
                    $day = 1 + (($i * 2 + $month * 3) % max(1, $daysInMonth));
                    $orderDate = $monthStart->setDay(min($day, $daysInMonth));
                    if ($orderDate->gt($today)) $orderDate = $today;
                    $code = 'DEMO-ORD-'.$orderDate->format('ym').'-'.str_pad((string) $i, 3, '0', STR_PAD_LEFT);
                    if (DB::table('orders')->where('order_code', $code)->exists()) continue;

                    $customerId = $customerIds[($orderCount + $i) % count($customerIds)];
                    $serviceName = ['Jahit Kemeja', 'Jahit Celana', 'Jahit Dress', 'Permak Pakaian'][($i + $month) % 4];
                    $serviceId = $serviceIds[$serviceName];
                    $quantity = 1 + (($i + $month) % 3 === 0 ? 1 : 0);
                    $unitPrice = (int) DB::table('services')->where('id', $serviceId)->value('default_price');
                    $total = $unitPrice * $quantity;
                    $dueDate = $orderDate->addDays(7 + ($i % 8));
                    $paid = (($i + $month) % 4 !== 0);
                    $status = $dueDate->lt($today) ? 'Selesai' : ((($i + $month) % 2) ? 'Diproses' : 'Menunggu');
                    if ($dueDate->gte($today) && $status === 'Selesai') $status = 'Diproses';

                    $orderId = DB::table('orders')->insertGetId([
                        'order_code' => $code, 'customer_id' => $customerId,
                        'order_date' => $orderDate->toDateString(), 'due_date' => $dueDate->toDateString(),
                        'total_amount' => $total, 'work_status' => $status, 'pickup_status' => 'Belum Diambil',
                        'notes' => 'Pesanan data contoh', 'created_at' => $orderDate, 'updated_at' => $orderDate,
                    ]);
                    DB::table('order_details')->insert([
                        'order_id' => $orderId, 'service_id' => $serviceId, 'garment_name' => $serviceName,
                        'quantity' => $quantity, 'unit_price' => $unitPrice, 'subtotal' => $total,
                        'garment_label_code' => $code.'-01', 'notes' => null,
                        'created_at' => $orderDate, 'updated_at' => $orderDate,
                    ]);
                    DB::table('payments')->insert([
                        'order_id' => $orderId, 'amount' => $total,
                        'payment_status' => $paid ? 'Lunas' : 'Belum Bayar',
                        'payment_date' => $paid ? $orderDate->toDateString() : null,
                        'payment_method' => $paid ? ['Tunai', 'Transfer', 'QRIS'][$i % 3] : null,
                        'notes' => 'Pembayaran data contoh', 'created_at' => $orderDate, 'updated_at' => $orderDate,
                    ]);
                    if ($paid) {
                        DB::table('incomes')->insert([
                            'user_id' => $userId, 'order_id' => $orderId, 'income_date' => $orderDate->toDateString(),
                            'description' => 'Pembayaran '.$code.' - data contoh', 'amount' => $total,
                            'created_at' => $orderDate, 'updated_at' => $orderDate,
                        ]);
                    }
                    $orderCount++;
                }

                foreach ([5, 15, 25, 30] as $expenseIndex => $day) {
                    $expenseDate = $monthStart->setDay(min($day, $daysInMonth));
                    if ($expenseDate->gt($today)) continue;
                    $description = '[DEMO] '.$expenseLabels[$expenseIndex].' '.$monthStart->format('Y-m');
                    if (DB::table('expenses')->where('user_id', $userId)->where('description', $description)->exists()) continue;
                    DB::table('expenses')->insert([
                        'user_id' => $userId, 'expense_date' => $expenseDate->toDateString(),
                        'description' => $description, 'amount' => [450000, 125000, 275000, 90000][$expenseIndex],
                        'notes' => 'Pengeluaran data contoh', 'created_at' => $expenseDate, 'updated_at' => $expenseDate,
                    ]);
                    $expenseCount++;
                }
            }
        });

        $this->command?->info("Data contoh ditambahkan: {$orderCount} pesanan dan {$expenseCount} pengeluaran, untuk {$start->format('Y-m')} sampai {$today->format('Y-m')}.");
    }
}
