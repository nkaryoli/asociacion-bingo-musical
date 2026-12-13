<?php
declare(strict_types=1);
require __DIR__ . '/../../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	$usuario = exigir_login();
	exigir_csrf();
	$in = leer_json();

	$request_id = $in['request_id'] ?? null;
	if (!is_string($request_id)
		|| !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $request_id)
	) {
		throw new ErrorApi(422, 'invalid_request_id', 'request_id debe ser un UUID');
	}

	$modo = $in['modo'] ?? null;
	if (!in_array($modo, ['simple', 'mix'], true)) {
		throw new ErrorApi(422, 'invalid_mode', 'El modo debe ser simple o mix');
	}

	$emociones = $in['emociones'] ?? null;

	if (!is_array($emociones) || !array_is_list($emociones)) {
		throw new ErrorApi(422, 'invalid_emotion', 'Las emociones deben ser una lista');
	}

	foreach ($emociones as $e) {
		if (!es_emocion_valida($e)) {
			throw new ErrorApi(422, 'invalid_emotion', 'Emoción no permitida');
		}
	}

	$temas = $in['temas'] ?? [];
	if (!is_array($temas) || !array_is_list($temas)) {
		throw new ErrorApi(422, 'invalid_theme', 'Los temas deben ser una lista');
	}

	foreach ($temas as $t) {
		if (!es_tema_valido($t)) {
			throw new ErrorApi(422, 'invalid_theme', 'Tema no permitido');
		}
	}
	$temas = array_values(array_unique($temas));

	[$id, $creada] = crear_partida($usuario['id'], $request_id, $modo, $emociones, $temas);

	responder_json(cargar_partida($id, $usuario['id']), $creada ? 201 : 200);
});