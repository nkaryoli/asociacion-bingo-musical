<?php
declare(strict_types=1);
require __DIR__ . '/../lib/juego.php';

$fallos = 0;
$comprobar = function (string $nombre, bool $ok) use (&$fallos): void {
    echo ($ok ? '✔ ' : '✘ ') . $nombre . PHP_EOL;
    if (!$ok) {
        $fallos++;
    }
};
// Devuelve el código de la regla incumplida, o null si no lanzó nada.
$codigo_de = function (callable $f): ?string {
	try {
		$f();
		return null;
	} catch (ReglaIncumplida $e) {
		return $e->codigo;
	}
};

$carton = array_map(fn(int $i) => ['id' => 100 + $i], range(0, 8));

$comprobar('0,1,2 es línea',          hay_linea([0, 1, 2]));
$comprobar('5,3,4 es línea',          hay_linea([5, 3, 4]));
$comprobar('0,4,8 NO es línea',       !hay_linea([0, 4, 8]));
$comprobar('9 casillas son bingo',    hay_bingo(range(0, 8)));
$comprobar('8 casillas NO son bingo', !hay_bingo(range(0, 7)));

$comprobar('marcar antes del sorteo', $codigo_de(fn() => validar_marca($carton, [], [], 0)) === 'not_drawn_yet');
$comprobar('marca válida',            $codigo_de(fn() => validar_marca($carton, [100], [], 0)) === null);
$comprobar('repetir marca',           $codigo_de(fn() => validar_marca($carton, [100], [0], 0)) === 'already_marked');
$comprobar('casilla 9 no existe',     $codigo_de(fn() => validar_marca($carton, [100], [], 9)) === 'invalid_position');
$comprobar('marcar tras bingo',       $codigo_de(fn() => validar_marca($carton, range(100, 108), range(0, 8), 3)) === 'game_finished');

echo $fallos === 0 ? 'Todo OK' : "$fallos fallos";
echo PHP_EOL;
exit($fallos === 0 ? 0 : 1);