<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	exigir_csrf();

	$_SESSION = [];
	$c = session_get_cookie_params();
	setcookie(session_name(), '', [
		'expires'  => time() - 3600,
		'path'     => $c['path'],
		'httponly' => true,
		'samesite' => 'Lax',
	]);
	session_destroy();
	responder_json(['cerrada' => true]);
});