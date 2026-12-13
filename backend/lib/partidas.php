<?php
declare(strict_types=1);

function buscar_partida_por_request(int $usuario_id, string $request_id): ?int
{
	$q = db()->prepare('SELECT id FROM partidas WHERE usuario_id = :u AND request_id = :r');
	$q->execute(['u' => $usuario_id, 'r' => $request_id]);
	$id = $q->fetchColumn();

	return $id === false ? null : (int) $id;
}

/** Crea la partida. Devuelve [id, creada]; creada=false si el request_id ya existía. */
function crear_partida(int $usuario_id, string $request_id, string $modo, array $emociones, array $temas): array
{
	$existente = buscar_partida_por_request($usuario_id, $request_id);
	
	if ($existente !== null) {
		return [$existente, false];
	}

	// Reglas y catálogo ANTES de abrir la transacción: no se mantiene una
	// transacción abierta mientras se espera a un servicio externo.
	$catalogo = obtener_catalogo();
	$carton = construir_carton($catalogo, $modo, $emociones, $temas);
	$sorteo = construir_sorteo($carton, canciones_elegibles($catalogo, $emociones, $temas));
	$casilla_de = array_flip(array_column($carton, 'id'));   // id de canción => posición 0..8

	$pdo = db();

	try {
		$pdo->beginTransaction();

		$q = $pdo->prepare(
			'INSERT INTO partidas (usuario_id, request_id, modo, filtros, total_sorteo)
			VALUES (:u, :r, :m, :f, :t)'
		);

		$q->execute([
			'u' => $usuario_id, 'r' => $request_id, 'm' => $modo,
			'f' => json_encode(['emociones' => $emociones, 'temas' => $temas], JSON_UNESCAPED_UNICODE),
			't' => count($sorteo),
		]);

		$partida_id = (int) $pdo->lastInsertId();

		$ins = $pdo->prepare(
			'INSERT INTO partida_canciones
				(partida_id, origen_id, title, artist, audio_path, theme_slug, emotion_slug, posicion_sorteo, posicion_carton)
			VALUES (:p, :o, :ti, :ar, :au, :th, :em, :ps, :pc)'
		);

		foreach ($sorteo as $i => $c) {
			$ins->execute([
				'p' => $partida_id, 'o' => $c['id'], 'ti' => $c['title'], 'ar' => $c['artist'],
				'au' => $c['audio_path'], 'th' => $c['theme_slug'], 'em' => $c['emotion_slug'],
				'ps' => $i + 1,
				'pc' => $casilla_de[$c['id']] ?? null,   // null = extra del sorteo, fuera del cartón
			]);
		}

		$pdo->commit();

	} catch (PDOException $e) {
		if ($pdo->inTransaction()) {
			$pdo->rollBack();
		}
		// Doble clic: otra petición con el mismo request_id ganó la carrera.
		if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
			$existente = buscar_partida_por_request($usuario_id, $request_id);
			if ($existente !== null) {
				return [$existente, false];
			}
		}

		throw $e;
	}

	return [$partida_id, true];
}

/** Estado público de una partida PROPIA; null si no existe o es de otra cuenta. */
function cargar_partida(int $id, int $usuario_id): ?array
{
	$q = db()->prepare(
		'SELECT id, modo, filtros, ronda, total_sorteo, version, estado, linea
		FROM partidas 
		WHERE id = :id AND usuario_id = :u'
	);

	$q->execute(['id' => $id, 'u' => $usuario_id]);
	$p = $q->fetch();

	if ($p === false) {
		return null;
	}

	$q = db()->prepare(
		'SELECT origen_id, title, artist, audio_path, theme_slug, emotion_slug,	posicion_sorteo, posicion_carton, marcada
		FROM partida_canciones 
		WHERE partida_id = :id 
		ORDER BY posicion_sorteo'
	);

	$q->execute(['id' => $id]);

	$ronda = (int) $p['ronda'];
	$carton = [];
	$sonadas = [];
	foreach ($q->fetchAll() as $c) {
		$sono = (int) $c['posicion_sorteo'] <= $ronda;
		
		if ($sono) {
			$sonadas[] = [
				'id' => (int) $c['origen_id'], 
				'title' => $c['title'],
				'artist' => $c['artist'], 
				'audio_path' => $c['audio_path']
			];
		}

		if ($c['posicion_carton'] !== null) {
			$pos = (int) $c['posicion_carton'];
			$carton[$pos] = [
				'posicion' => $pos, 'id' => (int) $c['origen_id'],
				'title' => $c['title'], 'artist' => $c['artist'], 'audio_path' => $c['audio_path'],
				'emotion_slug' => $c['emotion_slug'], 'theme_slug' => $c['theme_slug'],
				'marcada' => (bool) $c['marcada'], 'sonada' => $sono,
			];
		}
	}
	
	ksort($carton);
	$filtros = json_decode((string) $p['filtros'], true) ?: [];

	return [
		'id' => (int) $p['id'], 'modo' => $p['modo'],
		'emociones' => $filtros['emociones'] ?? [], 'temas' => $filtros['temas'] ?? [],
		'ronda' => $ronda, 'total_sorteo' => (int) $p['total_sorteo'],
		'version' => (int) $p['version'], 'estado' => $p['estado'], 'linea' => (bool) $p['linea'],
		'carton' => array_values($carton),
		'sonadas' => $sonadas,
	];
}