<?php
declare(strict_types=1);

function iniciar_sesion(): void
{
	if (session_status() === PHP_SESSION_ACTIVE) {
		return;
	}
	session_name('BINGOSESSID');
	session_set_cookie_params([
		'lifetime' => 0,          // dura hasta cerrar el navegador
		'path'     => '/',
		'httponly' => true,       // JavaScript no puede leer la cookie
		'samesite' => 'Lax',
		'secure'   => false,      // localhost va por HTTP; en producción, true
	]);
	session_start();
}

/** Datos de la sesión (id, email, alias) o null si no hay login. */
function usuario_actual(): ?array
{
	iniciar_sesion();
	$u = $_SESSION['usuario'] ?? null;
	return is_array($u) ? $u : null;
}

function exigir_login(): array
{
	$u = usuario_actual();
	if ($u === null) {
		throw new ErrorApi(401, 'unauthenticated', 'Necesitas iniciar sesión');
	}
	return $u;
}

function token_csrf(): string
{
	iniciar_sesion();

	if (!isset($_SESSION['csrf'])) {
		$_SESSION['csrf'] = bin2hex(random_bytes(32));
	}

	return $_SESSION['csrf'];
}

function exigir_csrf(): void
{
	iniciar_sesion();
	$esperado = $_SESSION['csrf'] ?? '';
	$recibido = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

	if (!is_string($esperado) || $esperado === '' || !hash_equals($esperado, $recibido)) {
		throw new ErrorApi(403, 'csrf_invalid', 'Token CSRF incorrecto');
	}
}