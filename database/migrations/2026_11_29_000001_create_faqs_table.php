<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->text('question');
            $table->longText('answer');
            $table->integer('order')->default(1)->index();
            $table->string('status', 20)->default('active')->index();
            $table->timestamps();
        });

        // Seed initial FAQs from existing static content
        $initialFaqs = [
            [
                'question' => 'How will I receive research recommendations and alerts?',
                'answer' => 'Our research calls are dispatched in real-time through encrypted instant SMS and WhatsApp channels with explicit entry levels, multiple targets, and mandatory stop-losses. Our support desk is always on standby to guide you through position management.',
                'order' => 1,
                'status' => 'active',
            ],
            [
                'question' => 'Do you provide both intraday and positional recommendations?',
                'answer' => 'Yes, we provide both intraday and positional recommendations based on rigorous technical and fundamental research, tailored to your risk profile.',
                'order' => 2,
                'status' => 'active',
            ],
            [
                'question' => 'Is Moneyara Research SEBI registered and aligned with BSE regulations?',
                'answer' => 'Yes, Moneyara Research is a SEBI-registered Research Analyst and fully adheres to all regulatory frameworks and compliance guidelines laid down by SEBI and BSE.',
                'order' => 3,
                'status' => 'active',
            ],
            [
                'question' => 'What is the risk profiling and KYC verification process?',
                'answer' => 'As per SEBI mandates, every client must complete mandatory KYC verification and a risk profiling questionnaire before subscribing to any research service.',
                'order' => 4,
                'status' => 'active',
            ],
            [
                'question' => 'Can I upgrade or customize my research plan after subscribing?',
                'answer' => 'Yes, you can upgrade or customize your advisory service plan at any time by contacting our support desk or through your client dashboard.',
                'order' => 5,
                'status' => 'active',
            ],
        ];

        $now = now();
        foreach ($initialFaqs as $faq) {
            DB::table('faqs')->insert([
                'uuid' => (string) Str::uuid(),
                'question' => $faq['question'],
                'answer' => $faq['answer'],
                'order' => $faq['order'],
                'status' => $faq['status'],
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('faqs');
    }
};
