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

function listar_partidas(int $usuario_id): array
{
	$q = db()->prepare(
		'SELECT id, modo, filtros, ronda, total_sorteo, version, estado, linea, creado_en
		FROM partidas 
		WHERE usuario_id = :u 
		ORDER BY id DESC'
	);
	$q->execute(['u' => $usuario_id]);

	return array_map(function (array $p): array {
		$f = json_decode((string) $p['filtros'], true) ?: [];
		return [
				'id' => (int) $p['id'], 'modo' => $p['modo'],
				'emociones' => $f['emociones'] ?? [], 'temas' => $f['temas'] ?? [],
				'ronda' => (int) $p['ronda'], 'total_sorteo' => (int) $p['total_sorteo'],
				'version' => (int) $p['version'], 'estado' => $p['estado'],
				'linea' => (bool) $p['linea'], 'creado_en' => $p['creado_en'],
		];
	}, $q->fetchAll());
}

/** Hace sonar la siguiente canción. Lanza 404, 409 o ReglaIncumplida. */
function avanzar_sorteo(int $id, int $usuario_id, int $version): void
{
	$q = db()->prepare(
		'SELECT version, estado, ronda, total_sorteo FROM partidas WHERE id = :id AND usuario_id = :u'
	);
	$q->execute(['id' => $id, 'u' => $usuario_id]);
	$p = $q->fetch();
	
	if ($p === false) {
		throw new ErrorApi(404, 'not_found', 'Partida no encontrada');
	}

	if ((int) $p['version'] !== $version) {
		throw new ErrorApi(409, 'version_conflict', 'La partida ha cambiado: vuelve a consultarla');
	}

	if ($p['estado'] !== 'active') {
		throw new ReglaIncumplida('game_finished', 'La partida ya terminó con bingo');
	}
	
	if ((int) $p['ronda'] >= (int) $p['total_sorteo']) {
		throw new ReglaIncumplida('draw_finished', 'Ya han sonado todas las canciones');
	}

	$u = db()->prepare(
		'UPDATE partidas SET ronda = ronda + 1, version = version + 1
		WHERE id = :id AND usuario_id = :u AND version = :v'
	);
	$u->execute(['id' => $id, 'u' => $usuario_id, 'v' => $version]);

	if ($u->rowCount() !== 1) {          // otra petición se adelantó entre el SELECT y el UPDATE
		throw new ErrorApi(409, 'version_conflict', 'La partida ha cambiado: vuelve a consultarla');
	}
}

/** Marca una casilla del cartón. Las reglas las decide juego.php. */
function marcar_casilla(int $id, int $usuario_id, int $version, int $posicion): void
{
	$pdo = db();
	try {
		$pdo->beginTransaction();

		$q = $pdo->prepare('SELECT version, ronda FROM partidas WHERE id = :id AND usuario_id = :u');
		$q->execute(['id' => $id, 'u' => $usuario_id]);
		$p = $q->fetch();
		
		if ($p === false) {
			throw new ErrorApi(404, 'not_found', 'Partida no encontrada');
		}

		if ((int) $p['version'] !== $version) {
			throw new ErrorApi(409, 'version_conflict', 'La partida ha cambiado: vuelve a consultarla');
		}

		$ronda = (int) $p['ronda'];

		$q = $pdo->prepare(
			'SELECT origen_id, posicion_sorteo, posicion_carton, marcada
			FROM partida_canciones WHERE partida_id = :id'
		);
		$q->execute(['id' => $id]);
		
		$carton = [];
		$sonadas = [];
		$marcadas = [];

		foreach ($q->fetchAll() as $c) {
			if ((int) $c['posicion_sorteo'] <= $ronda) {
				$sonadas[] = (int) $c['origen_id'];
			}
			if ($c['posicion_carton'] !== null) {
				$pos = (int) $c['posicion_carton'];
				$carton[$pos] = ['id' => (int) $c['origen_id']];
				if ((int) $c['marcada'] === 1) {
					$marcadas[] = $pos;
				}
			}
		}

		validar_marca($carton, $sonadas, $marcadas, $posicion);   // lanza ReglaIncumplida

		$marcadas[] = $posicion;
		$u = $pdo->prepare(
			'UPDATE partidas SET version = version + 1, linea = :l, estado = :e
			WHERE id = :id AND version = :v'
		);
		$u->execute([
			'l' => hay_linea($marcadas) ? 1 : 0,
			'e' => hay_bingo($marcadas) ? 'finished' : 'active',
			'id' => $id, 'v' => $version,
		]);

		if ($u->rowCount() !== 1) {
			throw new ErrorApi(409, 'version_conflict', 'La partida ha cambiado: vuelve a consultarla');
		}

		$m = $pdo->prepare(
			'UPDATE partida_canciones SET marcada = 1 
			WHERE partida_id = :id AND posicion_carton = :p'
		);
		$m->execute(['id' => $id, 'p' => $posicion]);
		$pdo->commit();
	} catch (Throwable $e) {
		if ($pdo->inTransaction()) {
			$pdo->rollBack();
		}
		throw $e;
	}
}