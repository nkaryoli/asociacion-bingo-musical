<?php
declare(strict_types=1);

// Los avisos de PHP van al log, nunca dentro del JSON.
ini_set('display_errors', '0');
ini_set('log_errors', '1');

require_once __DIR__ . '/http.php';
require_once __DIR__ . '/catalogo.php';
require_once __DIR__ . '/emociones.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/juego.php';
require_once __DIR__ . '/sesion.php';
require_once __DIR__ . '/partidas.php';
