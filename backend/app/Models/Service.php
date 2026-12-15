<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Model katalog layanan jahit beserta harga dan status aktifnya.
class Service extends Model
{
    protected $fillable = ['service_name', 'description', 'default_price', 'is_active'];
    protected function casts(): array { return ['default_price' => 'decimal:2', 'is_active' => 'boolean']; }
    public function orderDetails(): HasMany { return $this->hasMany(OrderDetail::class); }
}
