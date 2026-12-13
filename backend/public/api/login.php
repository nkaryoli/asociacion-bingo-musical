<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	$entrada = leer_json();
	$email = $entrada['email'] ?? null;
	$clave = $entrada['password'] ?? null;

	$fila = false;
	if (is_string($email) && is_string($clave)) {
		$q = db()->prepare(
			'SELECT id, email, alias, password_hash FROM usuarios WHERE email = :email'
		);
		$q->execute(['email' => strtolower(trim($email))]);
		$fila = $q->fetch();
	}

	// Mismo error si falla el correo o la contraseña
	if ($fila === false || !password_verify((string) $clave, $fila['password_hash'])) 
	{
		throw new ErrorApi(401, 'invalid_credentials', 'Correo o contraseña incorrectos');
	}

	iniciar_sesion();
	session_regenerate_id(true);          // evita la fijación de sesión
	unset($_SESSION['csrf']);             // token nuevo para esta sesión
	$_SESSION['usuario'] = [
		'id'    => (int) $fila['id'],
		'email' => $fila['email'],
		'alias' => $fila['alias'],
	];

	responder_json([
		'usuario' => ['alias' => $fila['alias'], 'email' => $fila['email']],
		'csrf'    => token_csrf(),
	]);
});