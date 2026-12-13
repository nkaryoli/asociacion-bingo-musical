<?php
declare(strict_types=1);
require __DIR__ . '/../../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('GET');
	$usuario = exigir_login();
	responder_json(listar_partidas($usuario['id']));
});