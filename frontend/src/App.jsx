import { useCallback, useEffect, useState } from "react";
import { obtenerSesion, cerrarSesion } from "./lib/api.js";
import FormularioCuenta from "./components/FormularioCuenta.jsx";
import SelectorEmocion from "./components/SelectorEmocion.jsx";
import Tablero from "./components/Tablero.jsx";
import Historial from "./components/Historial.jsx";

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [partida, setPartida] = useState(null);

  const cargarSesion = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const u = await obtenerSesion();
      setUsuario(u);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let vigente = true;
    obtenerSesion()
      .then((u) => { if (vigente) setUsuario(u); })
      .catch((e) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  async function salir() {
    setError("");
    try {
      await cerrarSesion();
      setUsuario(null);
      setPartida(null);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="contenedor">
      <header className="cabecera">
        <h1>Bingo musical</h1>
        {!cargando && usuario && (
          <div className="usuario-barra">
            <span>
              Hola, <strong>{usuario.alias}</strong>
            </span>
            <button type="button" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        )}
      </header>

      {cargando && (
        <p className="aviso info" role="status">
          Comprobando sesión…
        </p>
      )}

      {error && (
        <div className="aviso error" role="alert">
          <p>{error}</p>
          {!usuario && (
            <button type="button" onClick={cargarSesion}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {!cargando && !usuario && !error && <FormularioCuenta onEntrar={setUsuario} />}

      {!cargando && usuario && (
        <>
          <SelectorEmocion onCreada={setPartida} />

          {partida && <Tablero key={partida.id} partida={partida} onCambio={setPartida} />}

          <Historial
            recarga={partida ? `${partida.id}-${partida.version}` : "ninguna"}
            onAbrir={setPartida}
          />
        </>
      )}
    </main>
  );
}
