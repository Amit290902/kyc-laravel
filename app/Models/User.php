<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Models\Concerns\HasUuid;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasUuid, Notifiable, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'profile_image',
        'status',
        'sos',
        'otp',
        'otp_expires_at',
        'otp_attempts',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'otp',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'otp_expires_at' => 'datetime',
            'otp_attempts' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (User $user) {
            try {
                if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'sos') && empty($user->sos)) {
                    $user->sos = static::generateUniqueSos();
                }
            } catch (\Throwable) {
                // Fail-safe if migration is pending
            }
        });
    }

    public static function generateUniqueSos(): string
    {
        try {
            if (! \Illuminate\Support\Facades\Schema::hasColumn('users', 'sos')) {
                return 'SOS_' . strtoupper(\Illuminate\Support\Str::random(20));
            }

            do {
                $sos = 'SOS_' . strtoupper(\Illuminate\Support\Str::random(20));
            } while (static::where('sos', $sos)->exists());

            return $sos;
        } catch (\Throwable) {
            return 'SOS_' . strtoupper(\Illuminate\Support\Str::random(20));
        }
    }

    public function getSos(): string
    {
        if (empty($this->sos)) {
            $this->sos = static::generateUniqueSos();
            try {
                if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'sos')) {
                    $this->save();
                }
            } catch (\Throwable) {}
        }

        return (string) $this->sos;
    }

    public function kycProfile(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(KycProfile::class)->latestOfMany();
    }

    public function mitcProfile(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(MitcProfile::class)->latestOfMany();
    }

    public function mitcProfiles(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(MitcProfile::class);
    }

    public function messages(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Message::class, 'recipient_user_id');
    }

    public function deviceNotifications(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(DeviceNotificationToken::class);
    }

    public function clientNotifications(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(ClientNotification::class);
    }

    public function services(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(Service::class, 'user_services', 'user_id', 'service_id')
            ->withPivot([
                'service_category_id',
                'service_pricing_id',
                'service_name',
                'category_name',
                'plan_name',
                'start_date',
                'end_date',
                'assigned_by_admin_id',
                'status',
                'notes',
            ])
            ->withTimestamps();
    }

    public function userServices(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(UserService::class, 'user_id');
    }

    public function clientServices(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(UserService::class, 'user_id');
    }

    public function invoices(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(Invoice::class, 'user_id');
    }
}
