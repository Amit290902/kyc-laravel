<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Admin Secret Route Code
    |--------------------------------------------------------------------------
    |
    | 10-character mixed-case secret required to access the admin portal login.
    | Any request to standard /admin or /login paths will be rejected with 404.
    |
    */
    'route_code' => env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'),

    /*
    |--------------------------------------------------------------------------
    | Regular Admin Secret Route Code
    |--------------------------------------------------------------------------
    |
    | A different 10-character route code for the limited Admin panel.
    |
    */
    'panel_route_code' => env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'),

    /*
    |--------------------------------------------------------------------------
    | OTP Lifetime (minutes)
    |--------------------------------------------------------------------------
    */
    'otp_lifetime_minutes' => (int) env('ADMIN_OTP_LIFETIME', 10),

    /*
    |--------------------------------------------------------------------------
    | Super Admin Configuration
    |--------------------------------------------------------------------------
    |
    | Super admin account and fixed developer OTP recipient for testing.
    |
    */
    'super_admin_email' => env('SUPER_ADMIN_EMAIL', 'worthmarketresearch@gmail.com'),
    'super_admin_otp_email' => env('SUPER_ADMIN_OTP_EMAIL', 'Priyankasingh191982@gmail.com'),
];
