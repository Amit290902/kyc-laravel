<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserService extends Model
{
    use HasFactory;

    protected $table = 'user_services';

    protected $fillable = [
        'user_id',
        'service_id',
        'service_category_id',
        'service_pricing_id',
        'service_name',
        'category_name',
        'plan_name',
        'custom_price',
        'gst_applicable',
        'start_date',
        'end_date',
        'assigned_by_admin_id',
        'status',
        'notes',
    ];

    protected $casts = [
        'custom_price' => 'decimal:2',
        'gst_applicable' => 'boolean',
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(ServiceCategory::class, 'service_category_id');
    }

    public function pricing(): BelongsTo
    {
        return $this->belongsTo(ServicePricing::class, 'service_pricing_id');
    }

    public function assignedByAdmin(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'assigned_by_admin_id');
    }

    /**
     * Check if this service assignment is currently active within start_date and end_date.
     */
    public function isValidForDate(?\Carbon\CarbonInterface $date = null): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        $checkDate = $date ? $date->toDateString() : today()->toDateString();

        if ($this->start_date && $this->start_date->toDateString() > $checkDate) {
            return false;
        }

        if ($this->end_date && $this->end_date->toDateString() < $checkDate) {
            return false;
        }

        return true;
    }
}
