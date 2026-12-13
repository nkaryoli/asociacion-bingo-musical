<?php
declare(strict_types=1);

/** Regla del juego incumplida. El endpoint la convertirá en un 422. */
final class ReglaIncumplida extends RuntimeException
{
	public function __construct(public readonly string $codigo, string $mensaje)
	{
		parent::__construct($mensaje);
	}
}

/** Las únicas combinaciones que cuentan como línea: filas horizontales. */
const FILAS_CARTON = [[0, 1, 2], [3, 4, 5], [6, 7, 8]];

/** $marcadas: lista de posiciones (0..8) ya marcadas. */
function hay_linea(array $marcadas): bool
{
	foreach (FILAS_CARTON as $fila) {
		if (array_diff($fila, $marcadas) === []) {
			return true;
		}
	}
	return false;
}

function hay_bingo(array $marcadas): bool
{
	return array_diff(range(0, 8), $marcadas) === [];
}

/**
 * Comprueba si se puede marcar $posicion. No devuelve nada: si algo falla, lanza.
 * $carton:   lista de 9 canciones, la clave es la posición 0..8
 * $sonadas:  ids de las canciones que ya han sonado
 * $marcadas: posiciones ya marcadas
 */
function validar_marca(array $carton, array $sonadas, array $marcadas, int $posicion): void
{
	if (hay_bingo($marcadas)) {
		throw new ReglaIncumplida('game_finished', 'La partida ya terminó con bingo');
	}
	if (!isset($carton[$posicion])) {
		throw new ReglaIncumplida('invalid_position', 'Esa casilla no existe');
	}
	if (in_array($posicion, $marcadas, true)) {
		throw new ReglaIncumplida('already_marked', 'Esa casilla ya está marcada');
	}
	if (!in_array($carton[$posicion]['id'], $sonadas, true)) {
		throw new ReglaIncumplida('not_drawn_yet', 'Esa canción todavía no ha sonado');
	}
}

/** Canciones de UNA emoción. Temas: OR entre ellos; vacío = sin filtro de tema. */
function filtrar_canciones(array $catalogo, string $emocion, array $temas): array
{
	return array_values(array_filter(
		$catalogo,
		fn(array $c) => $c['emotion_slug'] === $emocion && ($temas === [] || in_array($c['theme_slug'], $temas, true))
	));
}

/** Todas las canciones que pueden aparecer en la partida (unión de las emociones). */
function canciones_elegibles(array $catalogo, array $emociones, array $temas): array
{
	$todas = [];
	foreach ($emociones as $emocion) {
		$todas = array_merge($todas, filtrar_canciones($catalogo, $emocion, $temas));
	}
	return $todas;
}

/** Devuelve 9 canciones en orden de casilla (clave = posición 0..8). */
function construir_carton(array $catalogo, string $modo, array $emociones, array $temas): array
{
	$emociones = array_values($emociones);
	$cupos = match ($modo) {
		'simple' => count($emociones) === 1 ? [9] : null,
		'mix'    => count($emociones) === 2 && $emociones[0] !== $emociones[1] ? [5, 4] : null,
		default  => null,
	};

	if ($cupos === null) {
		throw new ReglaIncumplida('invalid_mode', 'Modo o emociones no válidos');
	}

	$carton = [];

	foreach ($cupos as $i => $cupo) {
		$candidatas = filtrar_canciones($catalogo, $emociones[$i], $temas);
		if (count($candidatas) < $cupo) {
			throw new ReglaIncumplida('not_enough_songs',	"Faltan canciones de {$emociones[$i]}: hay " . count($candidatas) . " y se necesitan $cupo");
		}
		shuffle($candidatas);
		$carton = array_merge($carton, array_slice($candidatas, 0, $cupo));
	}
	
	shuffle($carton);   // en mix, que las dos emociones queden mezcladas
	return $carton;
}

/** Orden del sorteo: las 9 del cartón + de 0 a 6 extras, sin duplicados. */
function construir_sorteo(array $carton, array $elegibles): array
{
	$ids_carton = array_column($carton, 'id');
	$extras = array_values(array_filter(
		$elegibles,
		fn(array $c) => !in_array($c['id'], $ids_carton, true)
	));
	shuffle($extras);
	$n_extras = random_int(0, min(6, count($extras)));

	$sorteo = array_merge($carton, array_slice($extras, 0, $n_extras));
	shuffle($sorteo);
	return $sorteo;
}