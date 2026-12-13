<?php
declare(strict_types=1);
require __DIR__ . '/../../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	$usuario = exigir_login();
	exigir_csrf();
	$in = leer_json();
	$id = $in['id'] ?? null;
	$version = $in['version'] ?? null;

	if (!is_int($id) || !is_int($version)) {
		throw new ErrorApi(422, 'invalid_input', 'id y version deben ser enteros');
	}
	
	avanzar_sorteo($id, $usuario['id'], $version);
	responder_json(cargar_partida($id, $usuario['id']));
});