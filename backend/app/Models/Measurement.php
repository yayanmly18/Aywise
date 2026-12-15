<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Model ukuran badan; angka desimal dan tanggal dikonversi sesuai tipe datanya.
class Measurement extends Model
{
    protected $fillable = ['customer_id', 'measurement_date', 'chest_cm', 'waist_cm', 'hip_cm', 'shoulder_cm', 'sleeve_cm', 'garment_length_cm', 'notes'];
    protected function casts(): array { return ['measurement_date' => 'date', 'chest_cm' => 'decimal:2', 'waist_cm' => 'decimal:2', 'hip_cm' => 'decimal:2', 'shoulder_cm' => 'decimal:2', 'sleeve_cm' => 'decimal:2', 'garment_length_cm' => 'decimal:2']; }
    public function customer(): BelongsTo { return $this->belongsTo(Customer::class); }
}
