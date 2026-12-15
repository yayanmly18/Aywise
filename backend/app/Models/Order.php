<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

// Model pesanan dan relasi ke pelanggan, rincian, pembayaran, serta pemasukan.
class Order extends Model
{
    protected $fillable = ['order_code', 'customer_id', 'order_date', 'due_date', 'total_amount', 'work_status', 'pickup_status', 'notes'];
    protected function casts(): array { return ['order_date' => 'date', 'due_date' => 'date', 'total_amount' => 'decimal:2']; }
    public function customer(): BelongsTo { return $this->belongsTo(Customer::class); }
    public function details(): HasMany { return $this->hasMany(OrderDetail::class); }
    public function payment(): HasOne { return $this->hasOne(Payment::class); }
    public function income(): HasOne { return $this->hasOne(Income::class); }
}
