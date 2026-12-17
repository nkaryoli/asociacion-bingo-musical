# Arquitectura

## Visión general

```
┌────────────┐   HTTP + JSON    ┌───────────────┐   PDO (SQL)    ┌──────────┐
│  React     │ ───────────────► │  PHP / Apache │ ─────────────► │ MariaDB  │
│  (Vite)    │ ◄─────────────── │  (backend)    │                │          │
└────────────┘  {ok, data|error}│               │   HTTPS/cURL   ┌──────────┐
                                │               │ ─────────────► │ Supabase │
                                └───────────────┘                └──────────┘
```


**Regla principal:** la interfaz pide y el servidor decide. React nunca calcula cartones, sorteos, marcas, líneas ni bingos: pinta lo que PHP confirma.

## Reparto de responsabilidades

| Responsabilidad | React | PHP | MariaDB | Supabase |
|---|---|---|---|---|
| Mostrar pantallas, formularios y avisos | ✔ | | | |
| Validar entradas | ayuda al usuario | **validación real** | restricciones (CHECK, UNIQUE) | |
| Construir cartón y sorteo | | ✔ | | |
| Decidir si una marca es válida, línea o bingo | | ✔ | | |
| Guardar cuentas y partidas | | | ✔ | |
| Guardar el catálogo de canciones | | | | ✔ |
| Sesión y token CSRF | guarda el token en memoria | ✔ | | |

## Decisiones de diseño

### Qué se publica y qué no
Apache solo sirve `backend/public/`. Las reglas, la conexión a la base de datos y las claves viven en `backend/lib/`, que no se puede pedir por URL.

### Contrato de respuesta único
Toda respuesta es JSON con la forma `{"ok": true, "data": ...}` o `{"ok": false, "error": {"code", "message"}}`. Una función, `ejecutar_api`, envuelve cada endpoint: convierte `ErrorApi` y `ReglaIncumplida` en la respuesta correcta y cualquier otro fallo en un 500 genérico, dejando el detalle solo en el log del servidor.

### Reglas sin HTTP ni SQL
`backend/lib/juego.php` contiene funciones puras (cartón, sorteo, marcas, línea y bingo) que reciben arrays y devuelven resultados. Lanzan `ReglaIncumplida` y es `ejecutar_api` quien la traduce a un 422. Por eso se pueden probar en la consola sin React ni base de datos.

### Dónde se guarda la partida
El sorteo se calcula **una sola vez**, al crear la partida, y se guarda en MariaDB.

- `partidas`: usuario, modo, filtros, ronda (cuántas canciones han sonado), total del sorteo, versión, estado, línea y `request_id`.
- `partida_canciones`: una fila por canción del sorteo, con `posicion_sorteo` (1 a 15), `posicion_carton` (0 a 8, o `NULL` si es extra) y `marcada`.

Una canción "ha sonado" cuando `posicion_sorteo <= ronda`. El servidor solo envía las canciones ya sonadas, nunca el orden futuro.

Los datos de cada canción (título, artista, audio) se **copian** a `partida_canciones`. Si el catálogo cambia después en Supabase, las partidas antiguas siguen mostrando lo que se jugó.

### Protecciones en la base de datos
- `UNIQUE (usuario_id, request_id)`: la creación de partidas es idempotente. Un doble clic o un reintento no duplica la partida (200 con la misma partida en lugar de 201).
- `CHECK` sobre `total_sorteo`, `ronda`, `posicion_sorteo` y `posicion_carton`.
- `CHECK (marcada = FALSE OR posicion_carton IS NOT NULL)`: no se puede marcar una canción que no está en el cartón, aunque hubiera un fallo en PHP.
- `UNIQUE` sobre las posiciones de sorteo y cartón dentro de una partida.
- `ON DELETE CASCADE` desde usuarios a partidas y de partidas a canciones.

### Concurrencia: versión de la partida
Cada partida tiene un contador `version`. El cliente envía la versión que conoce y cada cambio se aplica con:

```sql
UPDATE partidas SET ... , version = version + 1 WHERE id = :id AND version = :v
```

Si dos pestañas actúan a la vez, la segunda no encuentra ninguna fila (`rowCount() = 0`) y recibe un **409**. React vuelve a leer la partida para mostrar el estado real.

### Transacciones
Crear una partida y marcar una casilla modifican varias filas. Ambas operaciones usan `beginTransaction` / `commit` y hacen `rollBack` ante cualquier fallo. En la creación, la consulta al catálogo externo se hace **antes** de abrir la transacción, para no mantenerla abierta mientras se espera a Supabase.

### Aislamiento entre cuentas
Todas las consultas de partidas filtran por `usuario_id`. Una partida ajena y una inexistente son indistinguibles: ambas dan 404.

### Seguridad de cuentas y sesión

| Medida | Para qué |
|---|---|
| `password_hash` / `password_verify` | Nunca se guarda la contraseña; el hash lleva su propia sal. |
| Mismo mensaje si falla el correo o la contraseña | No revela qué correos existen. |
| `session_regenerate_id(true)` tras el login | Evita la fijación de sesión. |
| Cookie `BINGOSESSID` con `HttpOnly` y `SameSite=Lax` | JavaScript no puede leerla; no viaja en peticiones cruzadas simples. |
| Token CSRF en la cabecera `X-CSRF-Token` | Una web ajena no conoce el token, así que no puede falsificar peticiones POST. |
| Consultas preparadas (PDO) | Evitan la inyección SQL. |
| `display_errors=0` y errores al log | No se filtran rutas ni SQL al cliente ni se rompe el JSON. |
| Escape automático de React | Evita XSS al mostrar títulos con HTML (la canción de prueba `<b>Prueba</b>`). |

El token CSRF se guarda solo en memoria en el frontend. Tras recargar la página se recupera llamando a `session.php`.

### Catálogo en Supabase
La tabla `canciones` tiene RLS activada y una política que solo permite leer las canciones activas al rol anónimo. PHP la consulta con cURL usando la clave **publishable**, que se pasa por variables de entorno. La clave secret no se usa nunca. Si Supabase no responde, el servidor devuelve un 503 con un mensaje genérico.

### Frontend
- Todas las peticiones salen de `frontend/src/lib/api.js`, que comprueba tanto el status HTTP como el campo `ok` (`fetch` no falla con un 422 o un 500).
- Los componentes no conocen URLs ni cabeceras: llaman a funciones como `marcarCasilla` o `listarPartidas`.
- Ante un 409, el tablero vuelve a leer la partida en vez de reintentar a ciegas.
- Accesibilidad: formularios con `label`, avisos con `role="alert"` y `role="status"`, `aria-pressed` en las casillas, foco visible y `lang="es"`. El color de cada emoción nunca es la única señal: el nombre y el estado de cada casilla también van en texto.

## Mapa de archivos principales

| Archivo | Función |
|---|---|
| `backend/lib/http.php` | `ErrorApi`, `responder_json`, `responder_error`, `exigir_metodo`, `leer_json`, `ejecutar_api` |
| `backend/lib/bootstrap.php` | Configuración de errores y carga del resto de librerías |
| `backend/lib/juego.php` | Reglas del juego y `ReglaIncumplida` |
| `backend/lib/sesion.php` | Sesión, usuario actual y CSRF |
| `backend/lib/partidas.php` | Crear, cargar, listar, avanzar y marcar partidas |
| `backend/public/api/*.php` | Endpoints (ver [`api.md`](api.md)) |
| `sql/mariadb/01-esquema.sql` | Tablas de usuarios y partidas |
| `sql/supabase/*.sql` | Catálogo, RLS y datos |
| `frontend/src/lib/api.js` | Único punto de peticiones HTTP |
| `frontend/src/components/` | Formulario de cuenta, selector, tablero, casilla, historial |