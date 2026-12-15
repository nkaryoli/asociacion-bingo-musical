import { useEffect, useState } from "react";
import { obtenerSesion, cerrarSesion } from "./lib/api.js";
import FormularioCuenta from "./components/FormularioCuenta.jsx";
import SelectorEmocion from "./components/SelectorEmocion.jsx";
import Carton from "./components/Carton.jsx";

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [partida, setPartida] = useState(null);

  useEffect(() => {
    let vigente = true;
    obtenerSesion()
      .then((u) => { if (vigente) setUsuario(u); })
      .catch((e) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  async function salir() {
    try {
      await cerrarSesion();
      setUsuario(null);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="contenedor">
      <h1>Bingo musical</h1>
      {cargando && <p role="status">Comprobando sesión…</p>}
      {error && <p className="aviso error" role="alert">{error}</p>}

      {!cargando && !usuario && <FormularioCuenta onEntrar={setUsuario} />}

      {!cargando && usuario && (
        <>
          <p>Hola, <strong>{usuario.alias}</strong>{" "}
            <button onClick={salir}>Cerrar sesión</button>
          </p>
          <SelectorEmocion onCreada={setPartida} />
          {partida && (
            <section>
              <h2>Partida {partida.id}</h2>
              <Carton canciones={partida.carton} />
            </section>
          )}
        </>
      )}
    </main>
  );
}