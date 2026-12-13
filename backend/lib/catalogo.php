<?php
declare(strict_types=1);

/** Pide a Supabase las canciones activas (solo lectura). */
function pedir_catalogo_supabase(): array
{
	$url   = rtrim((string) getenv('SUPABASE_URL'), '/');
	$clave = (string) getenv('SUPABASE_PUBLISHABLE_KEY');

	if ($url === '' || $clave === '') {
		throw new ErrorApi(503, 'catalog_not_configured', 'El catálogo no está configurado');
	}

	$consulta = http_build_query([
		'select' => 'id,title,artist,audio_path,theme_slug,emotion_slug,active',
		'active' => 'eq.true',
		'order'  => 'id.asc',
	]);
	
	$curl = curl_init("$url/rest/v1/canciones?$consulta");

	curl_setopt_array($curl, [
		CURLOPT_RETURNTRANSFER => true,
		CURLOPT_TIMEOUT        => 8,
		CURLOPT_HTTPHEADER     => ['apikey: ' . $clave, 'Accept: application/json'],
	]);
	
	$body   = curl_exec($curl);
	$status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
	$error  = curl_error($curl);

	// 1) ¿Error de red?  2) ¿Status 200?  3) ¿JSON con forma de lista?
	if ($body === false) {
		error_log('[bingo] Supabase sin respuesta: ' . $error);
		throw new ErrorApi(503, 'catalog_unavailable', 'El catálogo no responde');
	}

	if ($status !== 200) {
		error_log("[bingo] Supabase respondió $status");
		throw new ErrorApi(503, 'catalog_unavailable', 'El catálogo no está disponible');
	}

	$filas = json_decode($body, true);
	if (!is_array($filas) || !array_is_list($filas)) {
		throw new ErrorApi(503, 'catalog_invalid', 'El catálogo devolvió un formato inesperado');
	}

	return $filas;
}

function normalizar_cancion(mixed $fila): ?array
{
	if (!is_array($fila) || ($fila['active'] ?? false) !== true) {
		return null;                         // inactiva o mal formada
	}

	if (!is_int($fila['id'] ?? null)
		|| !is_string($fila['title'] ?? null)
		|| !is_string($fila['artist'] ?? null)
		|| !es_tema_valido($fila['theme_slug'] ?? null)
		|| !es_emocion_valida($fila['emotion_slug'] ?? null)) {
		return null;
	}

	$audio = $fila['audio_path'] ?? '';

	return [
		'id'           => $fila['id'],
		'title'        => $fila['title'],
		'artist'       => $fila['artist'],
		'audio_path'   => is_string($audio) && preg_match('#^/audio/[a-z0-9-]+\.(mp3|ogg)$#', $audio) ? $audio : null,
		'theme_slug'   => $fila['theme_slug'],
		'emotion_slug' => $fila['emotion_slug'],
	];
}

function obtener_catalogo(): array
{
	$canciones = [];
	foreach (pedir_catalogo_supabase() as $fila) {
		$cancion = normalizar_cancion($fila);
		if ($cancion !== null) $canciones[] = $cancion;
	}
	return $canciones;
}
