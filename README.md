# Bingo musical de emociones

Aplicación web de bingo musical: cada persona se registra, elige una emoción (y opcionalmente temas), recibe un cartón de 9 canciones y marca las que van sonando hasta conseguir línea o bingo.

- **Interfaz:** React (Vite). Solo muestra lo que el servidor confirma.
- **Servidor:** PHP 8 con Apache. Crea el cartón, hace el sorteo y decide si una marca, una línea o un bingo son válidos.
- **Datos de partidas y cuentas:** MariaDB.
- **Catálogo de canciones:** Supabase (solo lectura, con RLS).

```
React (5174)  ──HTTP + JSON──►  PHP/Apache (8093)  ──PDO──►  MariaDB
                                       └────HTTPS (cURL)────►  Supabase
```

Más detalle en [`docs/arquitectura.md`](docs/arquitectura.md), [`docs/api.md`](docs/api.md) y [`docs/pruebas.md`](docs/pruebas.md).

## Demo

### Selector de Emociones

![Página de inicio](docs/img/demo_select_partida.png)

### Partida
![Partida en curso](docs/img/demo_partida.png)

### Catalogo

![Partida en curso](docs/img/demo_catalogo.png)


## Requisitos

- Docker Desktop (con `docker compose`)
- Node.js 20 o superior y npm (o pnpm)
- Una cuenta gratuita de Supabase

## Arranque desde cero

### 1. Variables de entorno

```bash
cp .env.example .env        # Windows: copy .env.example .env
```

Abre `.env` y cambia `DB_PASSWORD` y `DB_ROOT_PASSWORD`. El archivo `.env` no se sube a Git.

### 2. Catálogo en Supabase

1. Crea un proyecto en Supabase.
2. En **SQL Editor**, ejecuta por este orden los archivos de `sql/supabase/`:
   1. `01-catalogo.sql` (tabla, RLS y política de solo lectura)
   2. `02-datos.sql` (canciones de ejemplo)
   3. `03-mas-canciones.sql` (amplía el catálogo para que el modo simple sea posible)
3. Copia la **Project URL** y la **Publishable key** (nunca la secret) a tu `.env`:
   ```
   SUPABASE_URL=https://TU_PROYECTO.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

### 3. Backend (PHP + MariaDB)

```bash
docker compose up -d --build
docker compose ps           # web y mariadb deben estar en marcha
```

Al arrancar con el volumen vacío, MariaDB ejecuta `sql/mariadb/01-esquema.sql` y crea las tablas `usuarios`, `partidas` y `partida_canciones`. Si cambias el esquema, recrea la base (borra los datos):

```bash
docker compose down -v
docker compose up -d
```

Comprobación rápida: `http://localhost:8093/api/catalogo.php` debe devolver `{"ok":true,"data":[...]}`.

### 4. Frontend (React)

```bash
cd frontend
npm install
npm run dev -- --port 5174
```

Abre `http://localhost:5174`. Vite reenvía `/api` y `/audio` a `http://localhost:8093`, así que no hay problemas de CORS.

> Con pnpm: `pnpm install` y `pnpm dev --port 5174`. No mezcles los dos gestores en el mismo proyecto.

## Pruebas de las reglas

Las reglas del juego (`backend/lib/juego.php`) se prueban con arrays, sin React ni SQL:

```bash
docker compose exec web php /var/www/tests/test_juego.php
```

Deben salir todas las líneas con ✔ y `Todo OK`. Si da "Could not open input file", comprueba que `compose.yaml` monta `./backend/tests` en `/var/www/tests`.

El resto de pruebas (curl y navegador) están documentadas en [`docs/pruebas.md`](docs/pruebas.md).

## Recorrido de uso

1. Regístrate (correo, alias y contraseña de 8 a 72 caracteres) e inicia sesión.
2. Elige el modo: **simple** (9 canciones de una emoción) o **mix** (5 + 4 de dos emociones). Las emociones sin canciones suficientes aparecen deshabilitadas.
3. Pulsa **Crear partida** y después **Siguiente canción** para que vaya sonando el sorteo.
4. Marca las casillas de las canciones que ya han sonado. El servidor valida cada marca.
5. Al completar una fila se anuncia la **línea**; al completar las 9 casillas, el **bingo** y la partida termina.
6. En **Mis partidas** puedes recuperar cualquier partida tuya, incluso tras cerrar sesión.

## Estructura del repositorio

```
├── compose.yaml · .env.example · .gitignore
├── docker/Dockerfile
├── backend/
│   ├── public/      ← lo único que publica Apache
│   │   ├── api/     (endpoints JSON; partidas/ para las rutas privadas)
│   │   └── audio/   (no incluido en el repositorio)
│   ├── lib/         ← reglas, sesión, base de datos y catálogo
│   └── tests/       ← pruebas de reglas
├── sql/mariadb/ · sql/supabase/
├── frontend/        (Vite + React)
└── docs/            arquitectura · api · pruebas
```

## Audio

Los archivos de audio **no se incluyen en el repositorio**. Para que suenen, copia tus archivos `.mp3` u `.ogg` en `backend/public/audio/`. El catálogo apunta por defecto a `/audio/pausa.mp3`. Si falta el archivo, la interfaz muestra un aviso y el juego sigue funcionando.

## Limitaciones conocidas

- El catálogo es ficticio y solo seis emociones llegan a las 9 canciones que exige el modo simple; el resto solo puede usarse en el modo mix o aparece deshabilitado.
- La cookie de sesión usa `secure => false` porque se trabaja en `localhost` por HTTP. En producción debe ser `true` y servirse por HTTPS.
- No hay límite de intentos de login ni recuperación de contraseña.