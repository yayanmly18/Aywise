<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Sample data aligned with the September 2026 calculation in PROGRES YAAYN.pdf.
 * Re-running this seeder replaces only its own sample orders, incomes, and expenses.
 */
class DemoThreeMonthsSeeder extends Seeder
{
    public function run(): void
    {
        $userId = DB::table('users')->value('id');
        if (!$userId) {
            throw new \RuntimeException('Buat akun pengguna sebelum menjalankan seeder data contoh.');
        }

        $services = [
            ['Jahit Kemeja', 125000], ['Jahit Celana', 110000],
            ['Jahit Dress', 250000], ['Permak Pakaian', 35000],
        ];
        foreach ($services as [$name, $price]) {
            DB::table('services')->updateOrInsert(
                ['service_name' => $name],
                ['description' => 'Data contoh AYWISE', 'default_price' => $price, 'is_active' => true,
                    'updated_at' => now(), 'created_at' => now()]
            );
        }
        $serviceIds = DB::table('services')->whereIn('service_name', array_column($services, 0))
            ->pluck('id', 'service_name');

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
        $customerIds = DB::table('customers')->where('customer_code', 'like', 'DEMO-%')
            ->orderBy('id')->pluck('id')->all();

        // Sept is the document's worked example. Oct follows the stated combined
        // Sep-Oct totals (108 orders and Rp6,295,000); Nov is a distinct comparison.
        $months = [
            ['month' => '2026-09', 'orders' => 56, 'revenue' => 3425000, 'expense' => 180000],
            ['month' => '2026-10', 'orders' => 52, 'revenue' => 2870000, 'expense' => 251000],
            ['month' => '2026-11', 'orders' => 68, 'revenue' => 3750000, 'expense' => 290000],
        ];

        DB::transaction(function () use ($userId, $serviceIds, $customerIds, $months) {
            foreach ($months as $monthData) {
                $prefix = 'DEMO-REF-'.$monthData['month'].'-';
                $oldOrderIds = DB::table('orders')->where('order_code', 'like', $prefix.'%')->pluck('id');
                // Clear the earlier rolling demo seeder's records for these exact
                // comparison months so they do not get added on top of this sample.
                $legacyMonth = substr(str_replace('-', '', $monthData['month']), 2);
                $legacyOrderIds = DB::table('orders')->where('order_code', 'like', 'DEMO-ORD-'.$legacyMonth.'-%')->pluck('id');
                $oldOrderIds = $oldOrderIds->merge($legacyOrderIds)->unique();
                if ($oldOrderIds->isNotEmpty()) {
                    DB::table('incomes')->whereIn('order_id', $oldOrderIds)->delete();
                    DB::table('payments')->whereIn('order_id', $oldOrderIds)->delete();
                    DB::table('order_details')->whereIn('order_id', $oldOrderIds)->delete();
                    DB::table('orders')->whereIn('id', $oldOrderIds)->delete();
                }
                DB::table('expenses')->where('user_id', $userId)
                    ->where(function ($query) use ($monthData) {
                        $query->where('description', 'like', '[DEMO REF '.$monthData['month'].']%')
                            ->orWhere('description', 'like', '[DEMO] % '.$monthData['month']);
                    })->delete();

                // A separate worked-example seeder already inserted the exact
                // September rows from the PDF. Keep those instead of duplicating them.
                $hasWorkedSeptember = $monthData['month'] === '2026-09'
                    && DB::table('orders')->where('order_code', 'like', 'SAMPLE-FUZZY-SEP26-%')->exists();

                $date = new \DateTimeImmutable($monthData['month'].'-01');
                $daysInMonth = (int) $date->format('t');
                $baseAmount = intdiv($monthData['revenue'], $monthData['orders']);
                $remainder = $monthData['revenue'] % $monthData['orders'];

                for ($i = 1; !$hasWorkedSeptember && $i <= $monthData['orders']; $i++) {
                    $day = 1 + (($i * 5) % $daysInMonth);
                    $orderDate = $date->setDate((int) $date->format('Y'), (int) $date->format('m'), $day);
                    $dateText = $orderDate->format('Y-m-d');
                    $code = $prefix.str_pad((string) $i, 3, '0', STR_PAD_LEFT);
                    $amount = $baseAmount + ($i <= $remainder ? 1 : 0);
                    $serviceName = ['Jahit Kemeja', 'Jahit Celana', 'Jahit Dress', 'Permak Pakaian'][($i - 1) % 4];
                    $orderId = DB::table('orders')->insertGetId([
                        'order_code' => $code,
                        'customer_id' => $customerIds[($i - 1) % count($customerIds)],
                        'order_date' => $dateText,
                        'due_date' => $orderDate->modify('+10 days')->format('Y-m-d'),
                        'total_amount' => $amount,
                        // Trigger database memvalidasi pembayaran sebelum pesanan
                        // dapat diubah menjadi sudah diambil; contoh dibiarkan menunggu.
                        'work_status' => 'Selesai', 'pickup_status' => 'Belum Diambil',
                        'notes' => 'Pesanan pembanding fuzzy September-November 2026',
                        'created_at' => $dateText, 'updated_at' => $dateText,
                    ]);
                    DB::table('order_details')->insert([
                        'order_id' => $orderId, 'service_id' => $serviceIds[$serviceName],
                        'garment_name' => $serviceName, 'quantity' => 1,
                        'unit_price' => $amount, 'subtotal' => $amount,
                        'garment_label_code' => $code.'-01', 'notes' => null,
                        'created_at' => $dateText, 'updated_at' => $dateText,
                    ]);
                    DB::table('payments')->insert([
                        'order_id' => $orderId, 'amount' => $amount, 'payment_status' => 'Lunas',
                        'payment_date' => $dateText, 'payment_method' => ['Tunai', 'Transfer', 'QRIS'][$i % 3],
                        'notes' => 'Pembayaran data contoh', 'created_at' => $dateText, 'updated_at' => $dateText,
                    ]);
                    DB::table('incomes')->insert([
                        'user_id' => $userId, 'order_id' => $orderId, 'income_date' => $dateText,
                        'description' => 'Pembayaran '.$code.' - data contoh', 'amount' => $amount,
                        'created_at' => $dateText, 'updated_at' => $dateText,
                    ]);
                }

                DB::table('expenses')->insert([
                    'user_id' => $userId, 'expense_date' => $date->setDate((int) $date->format('Y'), (int) $date->format('m'), 8)->format('Y-m-d'),
                    'description' => '[DEMO REF '.$monthData['month'].'] Biaya operasional contoh',
                    'amount' => $monthData['expense'], 'notes' => 'Pengeluaran data contoh pembanding',
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        });

        $this->command?->info('Data contoh disiapkan: Sep 56 / Rp3.425.000; Okt 52 / Rp2.870.000; Nov 68 / Rp3.750.000.');
    }
}
