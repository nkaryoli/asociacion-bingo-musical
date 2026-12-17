import { useState } from "react";
import { avanzarSorteo, marcarCasilla, leerPartida } from "../lib/api.js";
import Casilla from "./Casilla.jsx";

export default function Tablero({ partida, onCambio }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [falloAudio, setFalloAudio] = useState(false);

  const terminada =
    partida.estado === "finished" || partida.estado === "won" || partida.estado === "abandoned";
  const quedan = partida.ronda < partida.total_sorteo;
  const ultima = partida.sonadas[partida.sonadas.length - 1];

  async function ejecutar(accion) {
    if (ocupado) return;
    setError("");
    setOcupado(true);
    try {
      onCambio(await accion());
    } catch (e) {
      if (e.status === 409) {
        setError("Conflicto de versión (409): la partida se actualizó. Recargando estado…");
        try {
          onCambio(await leerPartida(partida.id));
        } catch (e2) {
          setError(e2.message);
        }
      } else {
        setError(e.message);
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section
      className="bg-[#161922] border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col gap-4"
      aria-labelledby="titulo-tablero"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titulo-tablero" className="text-xl font-bold text-slate-100">
          Partida #{partida.id}
        </h2>
        <div className="flex flex-wrap gap-2" role="status">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#1f2430] border border-slate-600 text-slate-200">
            Ronda {partida.ronda} de {partida.total_sorteo}
          </span>
          {partida.linea && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-400 text-amber-300">
              ¡Línea!
            </span>
          )}
          {terminada && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-400 text-emerald-300">
              ¡BINGO!
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 p-4 rounded-lg bg-[#1f2430] border border-slate-800">
        {ultima ? (
          <>
            <p className="text-slate-200">
              Suena: <strong className="text-white">{ultima.title}</strong> — {ultima.artist}
            </p>
            <audio
              key={ultima.id}
              controls
              autoPlay={autoplay}
              src={ultima.audio_path}
              className="w-full"
              onError={() => setFalloAudio(true)}
              onPlay={() => setFalloAudio(false)}
            >
              Tu navegador no admite audio.
            </audio>
            {falloAudio && (
              <p
                className="p-3 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 text-sm font-semibold"
                role="alert"
              >
                No se pudo cargar el audio de esta canción.
              </p>
            )}
          </>
        ) : (
          <p className="text-slate-300">
            Todavía no ha sonado ninguna canción. Pulsa «Siguiente canción» para empezar.
          </p>
        )}

        <div>
          <button
            type="button"
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
            onClick={() => {
              setAutoplay(true);
              ejecutar(() => avanzarSorteo(partida));
            }}
            disabled={ocupado || terminada || !quedan}
          >
            {ocupado
              ? "Actualizando…"
              : terminada
                ? "Partida finalizada"
                : !quedan
                  ? "Sorteo completado"
                  : "Siguiente canción"}
          </button>
        </div>
      </div>

      {error && (
        <p
          className="p-3 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 text-sm font-semibold"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="group" aria-label="Cartón 3 por 3">
        {partida.carton.map((c) => (
          <Casilla
            key={c.id}
            cancion={c}
            desactivada={ocupado || terminada}
            onMarcar={(pos) => ejecutar(() => marcarCasilla(partida, pos))}
          />
        ))}
      </div>
    </section>
  );
}
