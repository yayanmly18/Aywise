<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Model transaksi pengeluaran usaha.
class Expense extends Model
{
    protected $fillable = ['user_id', 'expense_date', 'description', 'amount', 'notes'];
    protected function casts(): array { return ['expense_date' => 'date', 'amount' => 'decimal:2']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
