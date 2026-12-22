<?php

/**
 * Laravel - A PHP Framework For Web Artisans
 *
 * Emulate Apache's "mod_rewrite" functionality from the built-in PHP web server.
 * Allows testing locally with "php artisan serve".
 */

$publicPath = getcwd();

$uri = urldecode(
    parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? ''
);

// Only let PHP built-in server serve actual static files directly (not directories or route paths).
// Route paths and directories are delegated to Laravel's index.php.
if ($uri !== '/' && is_file($publicPath.$uri)) {
    return false;
}

$formattedDateTime = date('D M j H:i:s Y');
$requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$remoteAddress = ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1').':'.($_SERVER['REMOTE_PORT'] ?? '8000');
file_put_contents('php://stdout', "[$formattedDateTime] $remoteAddress [$requestMethod] URI: $uri\n");

require_once $publicPath.'/index.php';
