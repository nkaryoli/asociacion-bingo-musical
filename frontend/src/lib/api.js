export async function api(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(ruta, { ...opciones, credentials: "same-origin" });
  } catch {
    throw new Error("No hay conexión con PHP");
  }

  let json;
  try {
    json = await respuesta.json();
  } catch {
    throw new Error("PHP no devolvió JSON válido");
  }

  if (!respuesta.ok || json?.ok !== true) {
    const error = new Error(json?.error?.message ?? `HTTP ${respuesta.status}`);
    error.status = respuesta.status;
    error.code = json?.error?.code;
    throw error;
  }
  return json.data;
}

export function postJson(ruta, datos, csrf = null) {
  const headers = { "Content-Type": "application/json" };
  if (csrf) headers["X-CSRF-Token"] = csrf;
  return api(ruta, { method: "POST", headers, body: JSON.stringify(datos) });
}

// El token CSRF vive solo en memoria (nunca en localStorage).
let csrf = null;

/** POST a una ruta privada: añade siempre el token guardado. */
export const postPrivado = (ruta, datos = {}) => postJson(ruta, datos, csrf);

/** Al cargar la página: ¿hay sesión? Recupera también el token. */
export async function obtenerSesion() {
  const data = await api("/api/session.php");
  csrf = data.csrf;
  return data.usuario; // {alias, email} o null
}

export async function iniciarSesion(email, password) {
  const data = await postJson("/api/login.php", { email, password });
  csrf = data.csrf;
  return data.usuario;
}

export const registrar = (email, alias, password) => {
  return postJson("/api/register.php", { email, alias, password });
};

export async function cerrarSesion() {
  await postJson("/api/logout.php", {}, csrf);
  csrf = null;
}

export const listarPartidas = () => api("/api/partidas/listar.php");
export const leerPartida = (id) => api(`/api/partidas/leer.php?id=${id}`);
export const obtenerCatalogo = () => api("/api/catalogo.php");

// Cada acción envía la versión que el cliente conoce: PHP decide si sigue vigente.
export const avanzarSorteo = (p) => {
  return postPrivado("/api/partidas/avanzar.php", { id: p.id, version: p.version });
}

export const marcarCasilla = (p, posicion) => {
  return (
    postPrivado("/api/partidas/marcar.php", {
      id: p.id,
      version: p.version,
      posicion,
    })
  );
}