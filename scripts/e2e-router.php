<?php

$publicPath = realpath(__DIR__.'/../public');
$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$assetPath = realpath($publicPath.DIRECTORY_SEPARATOR.ltrim((string) $requestPath, '/\\'));

if ($assetPath !== false && is_file($assetPath) && str_starts_with($assetPath, $publicPath.DIRECTORY_SEPARATOR)) {
    return false;
}

require $publicPath.DIRECTORY_SEPARATOR.'index.php';
