<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Invoice extends Model
{
    use HasFactory;

    protected $table = 'invoices';

    protected $fillable = [
        'uuid',
        'invoice_number',
        'user_id',
        'user_service_id',
        'service_id',
        'service_pricing_id',
        'service_name',
        'category_name',
        'plan_name',
        'duration',
        'start_date',
        'end_date',
        'subtotal',
        'tax_rate',
        'tax_amount',
        'total_amount',
        'currency',
        'status',
        'cancellation_reason',
        'approved_by_admin_id',
        'approved_at',
        'cancelled_by_admin_id',
        'cancelled_at',
        'created_by_admin_id',
        'pdf_file_path',
        'notes',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'subtotal' => 'decimal:2',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'approved_at' => 'datetime',
        'cancelled_at' => 'datetime',
    ];

    protected $appends = [
        'formatted_amount',
        'formatted_status',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($invoice) {
            if (empty($invoice->uuid)) {
                $invoice->uuid = (string) Str::uuid();
            }
            if (empty($invoice->invoice_number)) {
                $invoice->invoice_number = static::generateInvoiceNumber();
            }
        });
    }

    public static function generateInvoiceNumber(): string
    {
        $prefix = 'INV-' . date('Ymd') . '-';
        $maxAttempts = 10;
        for ($i = 0; $i < $maxAttempts; $i++) {
            $num = $prefix . strtoupper(Str::random(5));
            if (! static::where('invoice_number', $num)->exists()) {
                return $num;
            }
        }
        return $prefix . strtoupper(Str::random(8));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id');
    }

    public function userService(): BelongsTo
    {
        return $this->belongsTo(UserService::class, 'user_service_id');
    }

    public function pricing(): BelongsTo
    {
        return $this->belongsTo(ServicePricing::class, 'service_pricing_id');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'approved_by_admin_id');
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'cancelled_by_admin_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by_admin_id');
    }

    public function getFormattedAmountAttribute(): string
    {
        return '₹' . number_format((float) $this->total_amount, 2);
    }

    public function getFormattedStatusAttribute(): string
    {
        return ucfirst($this->status ?: 'pending');
    }
}
