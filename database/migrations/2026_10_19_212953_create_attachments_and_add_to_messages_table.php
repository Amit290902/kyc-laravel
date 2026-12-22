<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Create attachments table
        if (! Schema::hasTable('attachments')) {
            Schema::create('attachments', function (Blueprint $table) {
                $table->id();
                $table->string('group_id', 64)->index();
                $table->string('file_path', 500);
                $table->string('file_url', 500);
                $table->string('file_name', 255)->nullable();
                $table->string('file_type', 100)->nullable();
                $table->unsignedBigInteger('file_size')->nullable();
                $table->timestamps();
            });
        }

        // 2. Add attachment column to messages table
        if (Schema::hasTable('messages') && ! Schema::hasColumn('messages', 'attachment')) {
            Schema::table('messages', function (Blueprint $table) {
                $table->string('attachment', 500)->nullable()->after('message');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('messages') && Schema::hasColumn('messages', 'attachment')) {
            Schema::table('messages', function (Blueprint $table) {
                $table->dropColumn('attachment');
            });
        }

        Schema::dropIfExists('attachments');
    }
};
