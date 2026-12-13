CREATE TABLE IF NOT EXISTS usuarios (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	email VARCHAR(254) NOT NULL,
	alias VARCHAR(30) NOT NULL,
	password_hash VARCHAR(255) NOT NULL,
	creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT uq_usuarios_email UNIQUE (email)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS partidas (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	usuario_id INT UNSIGNED NOT NULL,
	request_id CHAR(36) NOT NULL,
	modo ENUM ('simple', 'mix') NOT NULL,
	filtros JSON NOT NULL,
	ronda TINYINT UNSIGNED NOT NULL DEFAULT 0,
	total_sorteo TINYINT UNSIGNED NOT NULL,
	version INT UNSIGNED NOT NULL DEFAULT 1,
	estado ENUM ('active', 'finished') NOT NULL DEFAULT 'active',
	linea BOOLEAN NOT NULL DEFAULT FALSE,
	creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT fk_partidas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
	CONSTRAINT uq_partidas_request UNIQUE (usuario_id, request_id),
	CONSTRAINT ck_partidas_total CHECK (total_sorteo BETWEEN 9 AND 15),
	CONSTRAINT ck_partidas_ronda CHECK (ronda <= total_sorteo)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS partida_canciones (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	partida_id INT UNSIGNED NOT NULL,
	origen_id INT NOT NULL,
	title VARCHAR(200) NOT NULL,
	artist VARCHAR(200) NOT NULL,
	audio_path VARCHAR(100) NULL,
	theme_slug VARCHAR(30) NOT NULL,
	emotion_slug VARCHAR(30) NOT NULL,
	posicion_sorteo TINYINT UNSIGNED NOT NULL,
	posicion_carton TINYINT UNSIGNED NULL,
	marcada BOOLEAN NOT NULL DEFAULT FALSE,
	CONSTRAINT fk_pc_partida FOREIGN KEY (partida_id) REFERENCES partidas (id) ON DELETE CASCADE,
	CONSTRAINT uq_pc_sorteo UNIQUE (partida_id, posicion_sorteo),
	CONSTRAINT uq_pc_carton UNIQUE (partida_id, posicion_carton),
	CONSTRAINT uq_pc_origen UNIQUE (partida_id, origen_id),
	CONSTRAINT ck_pc_sorteo CHECK (posicion_sorteo BETWEEN 1 AND 15),
	CONSTRAINT ck_pc_carton CHECK (
		posicion_carton IS NULL
		OR posicion_carton BETWEEN 0 AND 8
	),
	CONSTRAINT ck_pc_marcada CHECK (
		marcada = FALSE
		OR posicion_carton IS NOT NULL
	)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;