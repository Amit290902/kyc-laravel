<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Daily Service Expiry Alert Engine Schedule (Runs daily at 11:14 PM and after midnight)
Schedule::command('services:send-expiry-alerts')->dailyAt('23:14')->timezone(config('app.timezone', 'Asia/Kolkata'));
Schedule::command('services:send-expiry-alerts')->dailyAt('00:05')->timezone(config('app.timezone', 'Asia/Kolkata'));
