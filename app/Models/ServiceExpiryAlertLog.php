<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceExpiryAlertLog extends Model
{
    use HasFactory;

    protected $table = 'service_expiry_alert_logs';

    protected $fillable = [
        'user_id',
        'user_service_id',
        'offset_day',
        'alert_date',
        'channels',
        'status',
        'error_message',
    ];

    protected $casts = [
        'offset_day' => 'integer',
        'alert_date' => 'date:Y-m-d',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function userService(): BelongsTo
    {
        return $this->belongsTo(UserService::class, 'user_service_id');
    }
}
