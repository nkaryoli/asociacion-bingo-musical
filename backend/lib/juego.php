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