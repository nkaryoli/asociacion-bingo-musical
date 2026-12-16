import { useCallback, useEffect, useState } from "react";
import { listarPartidas, leerPartida } from "../lib/api.js";

export default function Historial({ recarga, onAbrir }) {
  const [partidas, setPartidas] = useState(null);
  const [error, setError] = useState("");
  const [abriendoId, setAbriendoId] = useState(null);

  const reintentar = useCallback(() => {
    setError("");
    setPartidas(null);
    listarPartidas()
      .then((lista) => setPartidas(lista))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    let vigente = true;

    listarPartidas()
      .then((lista) => {
        if (vigente) {
          setPartidas(lista);
          setError("");
        }
      })
      .catch((e) => {
        if (vigente) setError(e.message);
      });

    return () => {
      vigente = false;
    };
  }, [recarga]);

  async function abrir(id) {
    setError("");
    setAbriendoId(id);
    try {
      onAbrir(await leerPartida(id));
    } catch (e) {
      setError(e.message);
    } finally {
      setAbriendoId(null);
    }
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-historial">
      <h2 id="titulo-historial">Mis partidas</h2>

      {error && (
        <div className="aviso error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={reintentar}>
            Reintentar
          </button>
        </div>
      )}

      {!error && partidas === null && (
        <p className="aviso info" role="status">
          Cargando historial…
        </p>
      )}

      {!error && partidas !== null && partidas.length === 0 && (
        <p className="aviso">Todavía no has jugado ninguna partida.</p>
      )}

      {!error && partidas && partidas.length > 0 && (
        <ul className="lista-historial">
          {partidas.map((p) => {
            const terminada =
              p.estado === "finished" || p.estado === "won" || p.estado === "abandoned";
            return (
              <li key={p.id} className="item-historial">
                <div className="item-historial-info">
                  <strong>Partida #{p.id}</strong>
                  <span>
                    {p.modo} · {p.emociones.join(" + ")} · ronda {p.ronda}/{p.total_sorteo}
                  </span>
                  <div className="badges">
                    {terminada ? (
                      <span className="badge badge-bingo">Terminada</span>
                    ) : p.linea ? (
                      <span className="badge badge-linea">Con línea</span>
                    ) : (
                      <span className="badge">En curso</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={abriendoId === p.id}
                  onClick={() => abrir(p.id)}
                >
                  {abriendoId === p.id ? "Cargando…" : terminada ? "Revisar" : "Reanudar"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
