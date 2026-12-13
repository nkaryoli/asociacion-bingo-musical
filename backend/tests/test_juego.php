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

function catalogo_falso(array $cuantas): array
{
	$catalogo = [];
	$id = 1;
	foreach ($cuantas as $emocion => $n) {
		for ($i = 0; $i < $n; $i++) {
			$catalogo[] = [
				'id' => $id++, 
				'title' => "$emocion $i", 
				'artist' => 'X',
				'audio_path' => null, 
				'theme_slug' => $i % 2 === 0 ? 'cine' : 'pop',
				'emotion_slug' => $emocion];
		}
	}
	return $catalogo;
}

$comprobar('solo 8 elegibles: no se crea',
  $codigo_de(fn() => construir_carton(catalogo_falso(['calma' => 8]), 'simple', ['calma'], [])) === 'not_enough_songs');
$comprobar('mix 4 calma + 10 energía: se rechaza',
  $codigo_de(fn() => construir_carton(catalogo_falso(['calma' => 4, 'energia' => 10]), 'mix', ['calma', 'energia'], [])) === 'not_enough_songs');
$comprobar('mix con la misma emoción dos veces',
  $codigo_de(fn() => construir_carton(catalogo_falso(['calma' => 20]), 'mix', ['calma', 'calma'], [])) === 'invalid_mode');

$simple = construir_carton(catalogo_falso(['calma' => 12]), 'simple', ['calma'], []);
$comprobar('simple: 9 canciones distintas',
  count($simple) === 9 && count(array_unique(array_column($simple, 'id'))) === 9);

$mix = construir_carton(catalogo_falso(['calma' => 6, 'energia' => 6]), 'mix', ['calma', 'energia'], []);
$comprobar('mix: 5 de calma y 4 de energía',
  count(array_filter($mix, fn($c) => $c['emotion_slug'] === 'calma')) === 5
    && count(array_filter($mix, fn($c) => $c['emotion_slug'] === 'energia')) === 4);

$solo_cine = filtrar_canciones(catalogo_falso(['calma' => 10]), 'calma', ['cine']);
$comprobar('filtro por tema cine', $solo_cine !== [] && array_diff(array_column($solo_cine, 'theme_slug'), ['cine']) === []);

// El sorteo es aleatorio: se repite 200 veces para fiarse del resultado.
$sorteo_ok = true;

for ($i = 0; $i < 200; $i++) {
	$cat = catalogo_falso(['calma' => 20]);
	$c = construir_carton($cat, 'simple', ['calma'], []);
	$s = construir_sorteo($c, canciones_elegibles($cat, ['calma'], []));
	$ids = array_column($s, 'id');
	if (count($s) < 9 || count($s) > 15
		|| count(array_unique($ids)) !== count($ids)
		|| array_diff(array_column($c, 'id'), $ids) !== []) 
	{
		$sorteo_ok = false;
	}
}

$comprobar('sorteo: 9-15 canciones, sin duplicados, incluye el cartón (x200)', $sorteo_ok);

$cat9 = catalogo_falso(['calma' => 9]);
$c9 = construir_carton($cat9, 'simple', ['calma'], []);
$comprobar('con 9 elegibles el sorteo tiene exactamente 9', count(construir_sorteo($c9, canciones_elegibles($cat9, ['calma'], []))) === 9);

echo $fallos === 0 ? 'Todo OK' : "$fallos fallos";
echo PHP_EOL;
exit($fallos === 0 ? 0 : 1);