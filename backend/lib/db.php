<?php
declare(strict_types=1);

function db(): PDO
{
    static $pdo = null;              // una conexión por petición
    if ($pdo instanceof PDO) return $pdo;
    $host = getenv('DB_HOST') ?: 'mariadb';
    $base = getenv('DB_NAME') ?: 'bingo';
    try {
        $pdo = new PDO("mysql:host=$host;dbname=$base;charset=utf8mb4",
            getenv('DB_USER') ?: '', getenv('DB_PASSWORD') ?: '', [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
    } catch (PDOException $e) {
        error_log('[bingo] MariaDB: ' . $e->getMessage());
        throw new ErrorApi(503, 'db_unavailable',
            'La base de datos no está disponible');
    }
    return $pdo;
}
