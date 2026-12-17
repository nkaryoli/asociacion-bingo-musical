# API

Base: `http://localhost:8093/api/` (desde React, rutas relativas `/api/...` mediante el proxy de Vite).

## Convenciones

**Éxito**
```json
{ "ok": true, "data": { } }
```

**Error**
```json
{ "ok": false, "error": { "code": "not_enough_songs", "message": "Faltan canciones de calma: hay 6 y se necesitan 9" } }
```

- `code` es estable y pensado para el código; `message` es para la persona.
- Todas las respuestas llevan `Content-Type: application/json; charset=utf-8` y `Cache-Control: no-store`.
- El body de los POST es JSON (`Content-Type: application/json`), no un formulario.
- **Sesión:** cookie `BINGOSESSID` (`HttpOnly`, `SameSite=Lax`), que el navegador envía sola.
- **CSRF:** los POST privados llevan la cabecera `X-CSRF-Token` con el token que devuelven `login.php` y `session.php`.

## Resumen de rutas

| Método y ruta | Sesión | CSRF | Respuestas |
|---|---|---|---|
| `GET /api/catalogo.php` | no | no | 200 · 405 · 503 |
| `POST /api/disponibilidad.php` | no | no | 200 · 400 · 405 · 422 · 503 |
| `POST /api/register.php` | no | no | 201 · 400 · 422 |
| `POST /api/login.php` | no | no | 200 · 401 |
| `GET /api/session.php` | opcional | no | 200 |
| `POST /api/logout.php` | sí | sí | 200 · 403 |
| `POST /api/partidas/crear.php` | sí | sí | 201 · 200 · 401 · 403 · 422 · 503 |
| `GET /api/partidas/listar.php` | sí | no | 200 · 401 |
| `GET /api/partidas/leer.php?id=` | sí | no | 200 · 401 · 404 · 422 |
| `POST /api/partidas/avanzar.php` | sí | sí | 200 · 401 · 403 · 404 · 409 · 422 |
| `POST /api/partidas/marcar.php` | sí | sí | 200 · 401 · 403 · 404 · 409 · 422 |

Orden de comprobaciones en las rutas privadas: método (405) → sesión (401) → CSRF (403) → body (400/422) → reglas (422/409) → persistencia.

---

## Catálogo y disponibilidad

### `GET /api/catalogo.php`
Canciones activas del catálogo.

```json
{ "ok": true, "data": [
  { "id": 1, "title": "Lago de cristal", "artist": "Orquesta Brisa",
    "audio_path": "/audio/pausa.mp3", "theme_slug": "cine", "emotion_slug": "calma" }
] }
```

### `POST /api/disponibilidad.php`
Valida una emoción y los temas y cuenta cuántas canciones hay por emoción con esos temas (OR entre temas). No guarda nada.

Petición: `{ "emotion": "calma", "themes": ["cine"] }` (`themes` es opcional).

```json
{ "ok": true, "data": {
  "emotion": "calma", "themes": ["cine"], "count": 4,
  "por_emocion": { "calma": 4, "alegria": 1, "rabia": 0 }
} }
```

Errores: 422 `invalid_emotion` o `invalid_theme`.

---

## Cuentas

### `POST /api/register.php`
Petición: `{ "email": "ana@test.com", "alias": "Ana", "password": "clave12345" }`

- Correo válido (máx. 254), alias de 2 a 30 caracteres, contraseña de 8 a 72.
- 201: `{ "email": "ana@test.com", "alias": "Ana" }`
- 422: `invalid_email`, `invalid_alias`, `invalid_password`, `email_taken`

### `POST /api/login.php`
Petición: `{ "email": "...", "password": "..." }`

- 200: `{ "usuario": { "alias", "email" }, "csrf": "<token>" }` y cabecera `Set-Cookie: BINGOSESSID=...; HttpOnly; SameSite=Lax`
- 401 `invalid_credentials` (mismo mensaje si falla el correo o la contraseña)

### `GET /api/session.php`
- Con sesión: `{ "usuario": { "alias", "email" }, "csrf": "<token>" }`
- Sin sesión: `{ "usuario": null, "csrf": null }` (sigue siendo 200)

### `POST /api/logout.php`
Cabecera `X-CSRF-Token`. 200: `{ "cerrada": true }`. 403 `csrf_invalid` si falta o es incorrecto.

---

## Partidas

### Forma de una partida
Es lo que devuelven `crear`, `leer`, `avanzar` y `marcar`.

```json
{
  "id": 5, "modo": "simple",
  "emociones": ["calma"], "temas": [],
  "ronda": 2, "total_sorteo": 12,
  "version": 3, "estado": "active", "linea": false,
  "carton": [
    { "posicion": 0, "id": 12, "title": "Agua quieta", "artist": "Orquesta Brisa",
      "audio_path": "/audio/pausa.mp3", "emotion_slug": "calma", "theme_slug": "cine",
      "marcada": false, "sonada": true }
  ],
  "sonadas": [
    { "id": 12, "title": "Agua quieta", "artist": "Orquesta Brisa", "audio_path": "/audio/pausa.mp3" }
  ]
}
```

- `carton` tiene 9 casillas ordenadas por posición (0 a 8).
- `ronda` es cuántas canciones han sonado; `sonadas` solo incluye esas. **El orden futuro del sorteo nunca se envía.**
- `version` cambia con cada acción aceptada.
- `estado` es `active` o `finished` (bingo). `linea` pasa a `true` al completar una fila y no vuelve a `false`.

### `POST /api/partidas/crear.php`
Petición:
```json
{ "request_id": "3f2b8c1e-5a4d-4e7b-9c1a-2d6f8e0b7a11", "modo": "simple",
  "emociones": ["calma"], "temas": [] }
```

- `request_id`: UUID generado por el cliente, único por intento de creación.
- `modo`: `simple` (1 emoción, 9 canciones) o `mix` (2 emociones distintas: 5 de la primera y 4 de la segunda).
- **201** con la partida si es nueva. **200** con la misma partida si el `request_id` ya existía (idempotencia).
- 422: `invalid_request_id`, `invalid_mode`, `invalid_emotion`, `invalid_theme`, `not_enough_songs`
- 503: `catalog_unavailable` si Supabase no responde

### `GET /api/partidas/listar.php`
Historial de las partidas de la cuenta, de la más reciente a la más antigua.

```json
{ "ok": true, "data": [
  { "id": 5, "modo": "simple", "emociones": ["calma"], "temas": [],
    "ronda": 12, "total_sorteo": 12, "version": 4, "estado": "finished",
    "linea": true, "creado_en": "2026-12-13 18:27:20" }
] }
```

### `GET /api/partidas/leer.php?id=5`
Partida completa (ver arriba). 404 `not_found` si no existe **o si es de otra cuenta**; 422 `invalid_id` si el id no es un número.

### `POST /api/partidas/avanzar.php`
Petición: `{ "id": 5, "version": 1 }`. Hace sonar la siguiente canción.

- 200 con la partida actualizada (`ronda + 1`, `version + 1`)
- 404 `not_found` · 409 `version_conflict`
- 422: `invalid_input`, `game_finished`, `draw_finished`

### `POST /api/partidas/marcar.php`
Petición: `{ "id": 5, "version": 2, "posicion": 3 }`. Marca una casilla del cartón.

- 200 con la partida actualizada; puede traer `linea: true` o `estado: "finished"`
- 404 `not_found` · 409 `version_conflict`
- 422: `invalid_input`, `game_finished`, `invalid_position`, `already_marked`, `not_drawn_yet`

---

## Códigos de error

| Status | `code` | Cuándo |
|---|---|---|
| 400 | `invalid_json` | El body no es un objeto JSON |
| 401 | `unauthenticated` | No hay sesión |
| 401 | `invalid_credentials` | Correo o contraseña incorrectos |
| 403 | `csrf_invalid` | Falta el token CSRF o es incorrecto |
| 404 | `not_found` | Partida inexistente o ajena |
| 405 | `method_not_allowed` | Método HTTP no permitido (cabecera `Allow` con el correcto) |
| 409 | `version_conflict` | La versión enviada ya no es la actual |
| 422 | `invalid_emotion`, `invalid_theme`, `invalid_mode`, `invalid_id`, `invalid_input`, `invalid_request_id` | Entrada con formato o valor no válido |
| 422 | `invalid_email`, `invalid_alias`, `invalid_password`, `email_taken` | Registro |
| 422 | `not_enough_songs` | No hay canciones suficientes para el cartón |
| 422 | `game_finished`, `draw_finished`, `invalid_position`, `already_marked`, `not_drawn_yet` | Regla del juego incumplida |
| 500 | `server_error`, `no_response` | Fallo interno; el detalle solo queda en el log |
| 503 | `catalog_unavailable` | Supabase no responde |

> Los fallos de conexión con MariaDB también deben salir como 503 (según el diseño del curso). Comprueba en `backend/lib/db.php` el `code` que devuelves y, si es distinto, actualiza esta tabla.