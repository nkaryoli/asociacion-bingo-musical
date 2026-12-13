<?php
declare(strict_types=1);
require __DIR__ . '/../../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('GET');
	$usuario = exigir_login();
	$id = $_GET['id'] ?? null;

	if (!is_string($id) || !ctype_digit($id)) {
		throw new ErrorApi(422, 'invalid_id', 'id no válido');
	}

	$partida = cargar_partida((int) $id, $usuario['id']);

	if ($partida === null) {
		throw new ErrorApi(404, 'not_found', 'Partida no encontrada');
	}
	
	responder_json($partida);
});