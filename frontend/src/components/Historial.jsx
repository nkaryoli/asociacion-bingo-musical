import { useEffect, useState } from "react";
import { listarPartidas, leerPartida } from "../lib/api.js";

export default function Historial({ recarga, onAbrir }) {
  const [partidas, setPartidas] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
		
    listarPartidas()
      .then((lista) => { if (vigente) setPartidas(lista); })
      .catch((e) => { if (vigente) setError(e.message); });

    return () => { vigente = false; };
  }, [recarga]);   

  async function abrir(id) {
    try {
      onAbrir(await leerPartida(id));
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <p className="aviso error" role="alert">{error}</p>;
  if (partidas === null) return <p role="status">Cargando historial…</p>;

  return (
    <section className="tarjeta">
      <h2>Mis partidas</h2>
      {partidas.length === 0 && <p>Todavía no has jugado ninguna.</p>}
      <ul>
        {partidas.map((p) => (
          <li key={p.id}>
            #{p.id} · {p.modo} · {p.emociones.join(" + ")} · ronda {p.ronda}/{p.total_sorteo}
            {p.estado === "finished" ? " · terminada" : p.linea ? " · con línea" : ""}
            {" "}
            <button type="button" onClick={() => abrir(p.id)}>Abrir</button>
          </li>
        ))}
      </ul>
    </section>
  );
}