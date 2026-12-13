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
	$posicion = $in['posicion'] ?? null;
	
	if (!is_int($id) || !is_int($version) || !is_int($posicion)) {
		throw new ErrorApi(422, 'invalid_input', 'id, version y posicion deben ser enteros');
	}

	marcar_casilla($id, $usuario['id'], $version, $posicion);
	responder_json(cargar_partida($id, $usuario['id']));
});