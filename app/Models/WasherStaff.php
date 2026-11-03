<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WasherStaff extends Model
{
    use HasFactory;

    protected $table = 'washer_staffs';

    protected $fillable = [
        'name',
        'status'
    ];

    public function serviceJobs(): HasMany
    {
        return $this->hasMany(ServiceJob::class);
    }
}
