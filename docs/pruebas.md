# Pruebas

Cada prueba indica **qué se hizo**, **qué salió** y **qué demuestra**. Las pruebas por curl se ejecutaron en CMD de Windows con `curl.exe`; los archivos `login.json`, `crear.json`, etc. y `cookies.txt` no se suben al repositorio.

## 1. Reglas del juego (sin React ni SQL)

Comando:

```bash
docker compose exec web php /var/www/tests/test_juego.php
```

Salida:

```
✔ 0,1,2 es línea
✔ 5,3,4 es línea
✔ 0,4,8 NO es línea
✔ 9 casillas son bingo
✔ 8 casillas NO son bingo
✔ marcar antes del sorteo
✔ marca válida
✔ repetir marca
✔ casilla 9 no existe
✔ marcar tras bingo
✔ solo 8 elegibles: no se crea
✔ mix 4 calma + 10 energía: se rechaza
✔ mix con la misma emoción dos veces
✔ simple: 9 canciones distintas
✔ mix: 5 de calma y 4 de energía
✔ filtro por tema cine
✔ sorteo: 9-15 canciones, sin duplicados, incluye el cartón (x200)
✔ con 9 elegibles el sorteo tiene exactamente 9
Todo OK
```

**Qué demuestra:** que las reglas funcionan de forma aislada, con arrays de prueba. El sorteo es aleatorio, así que no se comprueba un valor concreto sino sus propiedades (entre 9 y 15 canciones, sin duplicados, incluye las 9 del cartón), repetidas 200 veces.

| Caso del enunciado | Resultado |
|---|---|
| Solo 8 canciones elegibles | ✔ rechazado (`not_enough_songs`) |
| Mix con 4 canciones de una emoción y 10 de otra | ✔ rechazado (`not_enough_songs`) |
| Marcar antes del sorteo | ✔ rechazado (`not_drawn_yet`) |
| Marcas 0-1-2 | ✔ línea |
| Marcas 0-4-8 | ✔ no es línea |
| Nueve marcas | ✔ bingo |

Casos que **fallan** a propósito (y se comprueba que lo hacen): casilla inexistente (`invalid_position`), marca repetida (`already_marked`), marcar tras el bingo (`game_finished`) y mix con la misma emoción dos veces (`invalid_mode`).

---

## 2. Peticiones GET y POST, con éxito y con error

### GET con éxito: catálogo
```
curl.exe -i http://localhost:8093/api/catalogo.php
```
**Salió:** 200 con `{"ok":true,"data":[...]}`.
**Demuestra:** que PHP lee el catálogo de Supabase y lo devuelve normalizado.

### GET con método no permitido
```
curl.exe -i -X POST http://localhost:8093/api/catalogo.php
```
**Salió:** 405 con la cabecera `Allow: GET` y `{"ok":false,"error":{"code":"method_not_allowed",...}}`.

### POST con éxito: disponibilidad
```
curl.exe -i -X POST http://localhost:8093/api/disponibilidad.php -H "Content-Type: application/json" -d "{\"emotion\":\"calma\",\"themes\":[]}"
```
**Salió:** 200 con `"count":12` y el conteo de las 12 emociones en `por_emocion`.

### POST con error: emoción inventada
```
curl.exe -i -X POST http://localhost:8093/api/disponibilidad.php -H "Content-Type: application/json" -d "{\"emotion\":\"inventada\"}"
```
**Salió:** 422 con `"code":"invalid_emotion"`.
**Demuestra:** que el servidor valida la entrada aunque la interfaz ya limite las opciones. Un cliente que se salte React sigue recibiendo el error.

### Body que no es JSON
**Salió:** 400 `invalid_json`. **Demuestra:** que `leer_json` rechaza un body mal formado en lugar de fallar con un error interno.

### Selector con emoción disponible y otra deshabilitada
![Selector con Calma disponible y Rabia deshabilitada](img/01-selector-disponibilidad.png)

**Qué se hizo:** se abrió el selector en modo simple.
**Qué salió:** Calma aparece con 12 canciones y Rabia, con 2, aparece deshabilitada.
**Qué demuestra:** que la interfaz usa los conteos que calcula PHP. Aun así, enviar `rabia` a mano a `crear.php` da un 422 `not_enough_songs`: deshabilitar la opción es una ayuda, no la protección.

---

## 3. Cuentas y sesión

### Registro
```
curl.exe -i -X POST http://localhost:8093/api/register.php -H "Content-Type: application/json" -d "@reg.json"
```
**Salió:** 201. Repetido con el mismo correo: 422 `email_taken`.
**Demuestra:** que la unicidad la garantiza el `UNIQUE` de MariaDB y que PHP traduce el error 1062 a un mensaje claro.

### Login
```
curl.exe -i -c cookies.txt -X POST http://localhost:8093/api/login.php -H "Content-Type: application/json" -d "@login.json"
```
**Salió:** 200 con el alias, el token `csrf` y `Set-Cookie: BINGOSESSID=...; path=/; HttpOnly; SameSite=Lax`. En la respuesta aparecen **dos** `Set-Cookie` con identificadores distintos: el primero lo crea `session_start()` y el segundo `session_regenerate_id(true)` tras autenticar.
**Demuestra:** protección contra la fijación de sesión y cookie inaccesible desde JavaScript.

![Login en Network](img/07-network-login.png)

Login con contraseña incorrecta: **401** `invalid_credentials`, con el mismo mensaje que si el correo no existe.

### Logout y CSRF
| Paso | Resultado |
|---|---|
| `session.php` con la cookie | 200 con el alias |
| `logout.php` sin token | **403** `csrf_invalid` |
| `logout.php` con `X-CSRF-Token` | 200 y la cookie se borra |
| `session.php` después | 200 con `"usuario":null` |

### Ruta privada tras cerrar sesión
```
curl.exe -i -b cookies.txt http://localhost:8093/api/partidas/listar.php
```
**Salió:** 401 `unauthenticated`.
**Demuestra:** que, sin sesión, las rutas privadas no responden datos.

---

## 4. Crear partida

| Prueba | Resultado |
|---|---|
| `crear.php` sin token CSRF | 403 `csrf_invalid` |
| `crear.php` sin cookie | 401 `unauthenticated` |
| Emoción sin canciones suficientes (calma, antes de ampliar el catálogo) | 422 `not_enough_songs`: "Faltan canciones de calma: hay 6 y se necesitan 9" |
| Crear con Calma y token | **201**, cartón de 9 canciones, `ronda: 0`, `version: 1`, `sonadas: []`, `total_sorteo: 12` |
| Repetir exactamente la misma petición (mismo `request_id`) | **200** con el mismo `id` |

```sql
SELECT COUNT(*) FROM partidas;      -- 1, aunque se llamó dos veces
```

**Demuestra:** que la creación es idempotente (`UNIQUE (usuario_id, request_id)`), que la partida se guarda en una transacción y que el cliente no recibe el orden futuro del sorteo.

---

## 5. Marcas, línea y bingo (validados en PHP)

Para llegar a la línea y al bingo sin hacer decenas de llamadas, se preparó el estado en MariaDB y la última jugada se hizo con la API. El SQL solo prepara el escenario: quien decide que hay línea o bingo es `marcar.php`.

### Marcar antes de que suene
**Qué se hizo:** `POST marcar.php` con `{"id":5,"version":1,"posicion":0}` sin avanzar el sorteo.
**Qué salió:** 422 `not_drawn_yet`.
**Qué demuestra:** que PHP compara la casilla con la ronda guardada en MariaDB.

![Error en la interfaz al marcar antes de tiempo](img/02-error-marcar-antes.png)

### Repetir una marca
**Qué salió:** 422 `already_marked`.

### Línea
**Qué se hizo:** con las casillas 0 y 1 marcadas, se marcó la 2 por la API.
**Qué salió:** 200 con `"linea":true`; la versión pasó de 2 a 3.

![Línea en el tablero](img/03-linea.png)

### Bingo
**Qué se hizo:** con las demás casillas marcadas, se marcó la 8.
**Qué salió:** 200 con `"estado":"finished"` (y `linea` sigue en `true`); la versión pasó de 3 a 4.

![Bingo en el tablero](img/04-bingo.png)

### Marcar o avanzar tras el bingo
```
curl.exe -i -b cookies.txt -X POST http://localhost:8093/api/partidas/marcar.php -H "Content-Type: application/json" -H "X-CSRF-Token: TOKEN" -d "{\"id\":5,\"version\":4,\"posicion\":3}"
curl.exe -i -b cookies.txt -X POST http://localhost:8093/api/partidas/avanzar.php -H "Content-Type: application/json" -H "X-CSRF-Token: TOKEN" -d "{\"id\":5,\"version\":4}"
```
**Salió:** los dos dan 422 `game_finished`.
**Demuestra:** que el servidor lo rechaza aunque la interfaz no lo hubiera bloqueado.

### Petición POST de marcar vista en la red
![marcar.php en Network](img/08-network-marcar.png)

---

## 6. Concurrencia: versión antigua (409)

**Qué se hizo:** se abrió la misma partida en dos pestañas. En la A se pulsó "Siguiente canción"; después, en la B (sin recargar), también.
**Qué salió:** la pestaña B recibió **409** `version_conflict`, mostró el aviso y volvió a leer la partida (`leer.php`) para mostrar el estado real.
**Qué demuestra:** que `UPDATE ... WHERE id = :id AND version = :v` detecta el cambio. Si `rowCount()` no es 1, alguien se adelantó. La interfaz no reintenta a ciegas, porque el estado pudo cambiar en algo más que la ronda.

![409 en Network](img/05-network-409.png)

También se probó por curl con `"version":1` en una partida que ya iba por otra versión: 409.

---

## 7. Aislamiento entre cuentas

| Petición | Cuenta | Resultado |
|---|---|---|
| `GET leer.php?id=5` | Ana (propietaria) | 200 |
| `GET leer.php?id=5` | Bea | **404** `not_found` |

**Qué demuestra:** que todas las consultas filtran por `usuario_id` y que una partida ajena es indistinguible de una inexistente. El historial de Bea tampoco muestra la partida de Ana.

---

## 8. La partida se conserva

**Qué se hizo:** se jugó una partida, se cerró sesión, se volvió a entrar y se abrió desde "Mis partidas".
**Qué salió:** la partida aparece con las mismas marcas, ronda y estado.
**Qué demuestra:** que el estado vive en MariaDB (`partidas` y `partida_canciones`) y no en React.

![Historial de partidas](img/06-historial.png)

---

## 9. Interfaz: audio y accesibilidad

- **Audio:** al pulsar "Siguiente canción" suena la canción actual. Solo se carga el audio de las canciones que ya han sonado. Si el archivo no existe, aparece un aviso y el juego continúa.
  ![Reproductor de audio](img/10-audio.png)
- **Teclado:** se completó un recorrido (elegir modo, crear partida, avanzar y marcar) solo con Tab, Espacio y Enter, con foco visible.
- **Color:** cada casilla muestra el nombre de su emoción y su estado ("ha sonado", "marcada") en texto, además del color.
- **Lighthouse (Accessibility, modo Snapshot):** puntuación **XX / 100**.
  ![Lighthouse](img/09-lighthouse.png)
  Avisos pendientes: _(anota aquí los que salgan o "ninguno")_.

---

## 10. Casos que fallan y cómo se comportan

| Situación | Resultado |
|---|---|
| Método HTTP incorrecto | 405 con `Allow` |
| Body que no es JSON | 400 `invalid_json` |
| Emoción o tema inexistente | 422 |
| Mix con una sola emoción o con la misma dos veces | 422 `invalid_mode` |
| `version` o `id` como texto en lugar de número | 422 `invalid_input` |
| Sin sesión | 401 |
| Token CSRF ausente o incorrecto | 403 |
| Partida ajena o inexistente | 404 |
| Versión antigua | 409 |
| Marca no válida, partida terminada, sorteo agotado | 422 |