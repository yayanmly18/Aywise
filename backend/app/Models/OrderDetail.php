<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Satu item layanan di dalam sebuah pesanan.
class OrderDetail extends Model
{
    protected $fillable = ['order_id', 'service_id', 'measurement_id', 'garment_name', 'quantity', 'unit_price', 'subtotal', 'garment_label_code', 'notes'];
    protected function casts(): array { return ['unit_price' => 'decimal:2', 'subtotal' => 'decimal:2']; }
    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
    public function service(): BelongsTo { return $this->belongsTo(Service::class); }
    public function measurement(): BelongsTo { return $this->belongsTo(Measurement::class); }
}
