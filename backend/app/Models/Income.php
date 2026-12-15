<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Model transaksi pemasukan yang dapat terhubung ke pesanan.
class Income extends Model
{
    protected $fillable = ['user_id', 'order_id', 'income_date', 'description', 'amount'];
    protected function casts(): array { return ['income_date' => 'date', 'amount' => 'decimal:2']; }
    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
