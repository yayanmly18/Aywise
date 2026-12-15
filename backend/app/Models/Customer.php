<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Representasi tabel pelanggan dan relasinya ke ukuran serta pesanan.
class Customer extends Model
{
    protected $fillable = ['customer_code', 'name', 'phone', 'address', 'notes'];

    public function measurements(): HasMany { return $this->hasMany(Measurement::class); }
    public function orders(): HasMany { return $this->hasMany(Order::class); }
}
