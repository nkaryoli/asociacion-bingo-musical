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
    <div className="flex flex-col items-center gap-9 w-full py-9">
      <h2
        id="titulo-historial"
        className="bg-linear-to-r from-acento to-texto bg-clip-text text-transparent text-5xl font-bold"
      >
        Mis partidas
      </h2>

      <section
        className="w-full flex flex-col gap-4 bg-superficie/30 border border-slate-800/50 rounded-xl p-9 shadow-xl"
        aria-labelledby="titulo-historial"
      >
        {error && (
          <div
            className="p-4 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 font-semibold flex items-center justify-between gap-4"
            role="alert"
          >
            <p>{error}</p>
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg border border-slate-600 bg-superficie text-slate-100 hover:bg-superficie-alt cursor-pointer"
              onClick={reintentar}
            >
              Reintentar
            </button>
          </div>
        )}

        {!error && partidas === null && (
          <p className="p-3 rounded-lg border border-acento/40 bg-acento/10 text-rose-200" role="status">
            Cargando historial…
          </p>
        )}

        {!error && partidas !== null && partidas.length === 0 && (
          <p className="p-4 rounded-lg border border-acento-oscuro/25 bg-linear-to-t from-acento-oscuro/5 to-texto/5 text-slate-300 text-center">
            Todavía no has jugado ninguna partida.
          </p>
        )}

        {!error && partidas && partidas.length > 0 && (
          <ul className="flex flex-col gap-4">
            {partidas.map((p) => {
              const terminada =
                p.estado === "finished" || p.estado === "won" || p.estado === "abandoned";
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-acento-oscuro/25 bg-linear-to-t from-acento-oscuro/5 to-texto/5 hover:border-acento-oscuro/70 transition-colors"
                >
                  <div className="flex flex-col gap-1">
                    <strong className="text-slate-100 text-lg">Partida #{p.id}</strong>
                    <span className="text-sm text-slate-300">
                      {p.modo} · {p.emociones.join(" + ")} · ronda {p.ronda}/{p.total_sorteo}
                    </span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {terminada ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-400 text-emerald-300">
                          Terminada
                        </span>
                      ) : p.linea ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-400 text-amber-300">
                          Con línea
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-superficie border border-slate-600 text-slate-200">
                          En curso
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={abriendoId === p.id}
                    className="px-4 py-2 rounded-lg border border-acento-oscuro/40 bg-superficie text-slate-100 font-semibold hover:bg-acento hover:border-acento hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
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
    </div>
  );
}
