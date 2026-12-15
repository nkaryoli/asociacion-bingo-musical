<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	$entrada = leer_json();      // {"emotion":"calma","themes":["cine"]}
	$emocion = $entrada['emotion'] ?? null;

	if (!es_emocion_valida($emocion)) {
		throw new ErrorApi(422, 'invalid_emotion', 'Emoción no permitida');
	}

	$temas = $entrada['themes'] ?? [];

	if (!is_array($temas) || !array_is_list($temas)) {
		throw new ErrorApi(422, 'invalid_theme', 'Los temas deben ser una lista');
	}

	foreach ($temas as $tema) {
		if (!es_tema_valido($tema)) {
			throw new ErrorApi(422, 'invalid_theme', 'Tema no permitido');
		}
	}

	$temas = array_values(array_unique($temas));

	$catalogo = obtener_catalogo();
	$por_emocion = [];

	foreach (array_keys(EMOCIONES) as $slug) {
		$por_emocion[$slug] = count(filtrar_canciones($catalogo, $slug, $temas));
	}

	responder_json([
			'emotion'     => $emocion,
			'themes'      => $temas,
			'count'       => $por_emocion[$emocion],
			'por_emocion' => $por_emocion,
	]);
});
