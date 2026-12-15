<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Model pembayaran yang terhubung ke satu pesanan.
class Payment extends Model
{
    protected $fillable = ['order_id', 'amount', 'payment_status', 'payment_date', 'payment_method', 'notes'];
    protected function casts(): array { return ['amount' => 'decimal:2', 'payment_date' => 'date']; }
    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
}
