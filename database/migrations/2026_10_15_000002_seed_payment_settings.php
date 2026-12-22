<?php

use App\Models\Setting;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $defaults = [
            'payment_bank_name' => 'M Small Finance Bank',
            'payment_account_name' => 'Moneyara Research Services',
            'payment_account_number' => '1234567890',
            'payment_ifsc' => 'SBI000000',
            'payment_swift_code' => 'ABCDIIII',
            'payment_account_type' => 'Current Account',
            'payment_branch' => 'Main Branch',
            'payment_upi_id' => 'money@marketservice',
            'payment_upi_name' => 'Moneyara Research Services',
            'payment_note' => 'Choose your preferred payment method to activate your Moneyara Research services instantly via encrypted gateway.',
        ];

        foreach ($defaults as $key => $val) {
            Setting::updateOrCreate(
                ['key' => $key],
                [
                    'value' => $val,
                    'group' => 'payment',
                    'type' => 'text',
                    'label' => ucwords(str_replace('_', ' ', $key)),
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Setting::whereIn('key', [
            'payment_bank_name',
            'payment_account_name',
            'payment_account_number',
            'payment_ifsc',
            'payment_swift_code',
            'payment_account_type',
            'payment_branch',
            'payment_upi_id',
            'payment_upi_name',
            'payment_note',
        ])->delete();
    }
};
