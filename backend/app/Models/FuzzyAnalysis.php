<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Model untuk menyimpan hasil analisis fuzzy per periode dan akun.
class FuzzyAnalysis extends Model
{
    protected $fillable = ['user_id', 'period_start', 'period_end', 'total_orders', 'total_revenue', 'fuzzy_score', 'recommendation_category', 'recommendation'];
    protected function casts(): array { return ['period_start' => 'date', 'period_end' => 'date', 'total_revenue' => 'decimal:2', 'fuzzy_score' => 'decimal:4']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
