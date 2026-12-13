<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/bootstrap.php';

ejecutar_api(function (): void {
	exigir_metodo('POST');
	$entrada = leer_json();
	$email = $entrada['email'] ?? null;
	$alias = $entrada['alias'] ?? null;
	$clave = $entrada['password'] ?? null;

	if (!is_string($email) || strlen($email) > 254
		|| filter_var(trim($email), FILTER_VALIDATE_EMAIL) === false) {
		throw new ErrorApi(422, 'invalid_email', 'Correo no válido');
	}
	if (!is_string($alias) || mb_strlen(trim($alias)) < 2 || mb_strlen(trim($alias)) > 30) {
		throw new ErrorApi(422, 'invalid_alias', 'El alias debe tener entre 2 y 30 caracteres');
	}
	if (!is_string($clave) || strlen($clave) < 8 || strlen($clave) > 72) {
		throw new ErrorApi(422, 'invalid_password', 'La contraseña debe tener entre 8 y 72 caracteres');
	}

	$email = strtolower(trim($email));
	$alias = trim($alias);

	try {
		$q = db()->prepare(
			'INSERT INTO usuarios (email, alias, password_hash) VALUES (:email, :alias, :hash)'
		);
		$q->execute([
			'email' => $email,
			'alias' => $alias,
			'hash'  => password_hash($clave, PASSWORD_DEFAULT),
		]);
	} catch (PDOException $e) {
		if ((int) ($e->errorInfo[1] ?? 0) === 1062) {   // UNIQUE de email
			throw new ErrorApi(422, 'email_taken', 'Ese correo ya está registrado');
		}
		throw $e;
	}

	responder_json(['email' => $email, 'alias' => $alias], 201);
});