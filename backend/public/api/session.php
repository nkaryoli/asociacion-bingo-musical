<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('GET');
	$u = usuario_actual();
	responder_json($u === null
		? ['usuario' => null, 'csrf' => null]
		: ['usuario' => ['alias' => $u['alias'], 'email' => $u['email']],	'csrf'    => token_csrf()]);
});