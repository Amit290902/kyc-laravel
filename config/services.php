<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'firebase' => [
        'project_id' => env('FIREBASE_PROJECT_ID'),
        'credentials_path' => env('FIREBASE_CREDENTIALS_PATH'),
    ],

    'digio' => [
        'enabled' => filter_var(env('DIGIO_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        'environment' => env('DIGIO_ENV', 'production'),
        'base_url' => rtrim((string) env('DIGIO_BASE_URL', 'https://api.digio.in'), '/'),
        'client_id' => env('DIGIO_CLIENT_ID'),
        'client_secret' => env('DIGIO_CLIENT_SECRET'),
        'template_name' => env('DIGIO_TEMPLATE_NAME', 'DIGILOCKER_AADHAAR_PAN'),
        'video_template_name' => env('DIGIO_VIDEO_TEMPLATE_NAME'),
        'webhook_secret' => env('DIGIO_WEBHOOK_SECRET'),
        'redirect_url' => env('DIGIO_REDIRECT_URL'),
        'expire_in_days' => (int) env('DIGIO_EXPIRE_IN_DAYS', 7),
        'admin_email' => env('DIGIO_ADMIN_EMAIL', 'info@kyc-portal.local'),
    ],

    'external_api' => [
        'token' => env('EXTERNAL_API_TOKEN'),
    ],

    'cvl_kra' => [
        'enabled' => filter_var(env('CVL_KRA_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        'base_url' => rtrim((string) env('CVL_KRA_BASE_URL', 'https://api.kracvl.com/int/api'), '/'),
        'user_id' => (string) env('CVL_KRA_USER_ID', ''),
        'pos_code' => (string) env('CVL_KRA_POS_CODE', ''),
        'password' => (string) env('CVL_KRA_PASSWORD', ''),
        'aes_key' => (string) env('CVL_KRA_AES_KEY', ''),
        'api_key' => (string) env('CVL_KRA_API_KEY', ''),
    ],

];
