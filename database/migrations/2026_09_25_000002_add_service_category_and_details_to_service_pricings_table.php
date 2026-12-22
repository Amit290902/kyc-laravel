<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_pricings', function (Blueprint $table) {
            $table->foreignId('service_category_id')->nullable()->after('uuid')->constrained('service_categories')->nullOnDelete();
            $table->string('name')->nullable()->after('service_category_id');
            $table->text('description')->nullable()->after('duration');
            $table->foreignId('service_id')->nullable()->change();
        });

        // Auto-populate service_category_id and name for existing records
        try {
            $records = DB::table('service_pricings')
                ->join('services', 'service_pricings.service_id', '=', 'services.id')
                ->select('service_pricings.id', 'services.category_id', 'services.name as service_name', 'service_pricings.duration')
                ->get();

            foreach ($records as $r) {
                DB::table('service_pricings')->where('id', $r->id)->update([
                    'service_category_id' => $r->category_id,
                    'name' => $r->service_name . ' - ' . $r->duration,
                ]);
            }
        } catch (\Throwable $e) {
            // Ignore during initial migrations
        }
    }

    public function down(): void
    {
        Schema::table('service_pricings', function (Blueprint $table) {
            $table->dropForeign(['service_category_id']);
            $table->dropColumn(['service_category_id', 'name', 'description']);
        });
    }
};
