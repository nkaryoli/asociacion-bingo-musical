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
      className="bg-super ficie bord er border-slate-800 rounded-xl p- 9 shadow-xl flex flex-col gap-6"
      aria-labelledby="titulo-tablero"
    >

      <div className="flex flex-wrap justify-center gap-6 p-3" role="status">
        {partida.linea && (
          <span className="px-6 py-2 rounded-lg text-xl font-bold bg-amber-500/15 border border-amber-400 text-amber-300">
            ¡Línea!
          </span>
        )}
        {terminada && (
          <span className="px-6 py-2 rounded-lg text-xl font-bold bg-emerald-500/15 border border-emerald-400 text-emerald-300">
            ¡BINGO!
          </span>
        )}
      </div>



      {error && (
        <p className="p-3 rounded-lg border border-red-500 bg-rose-500/5 text-rose-200 text-sm font-semibold" role="alert">
          {error}
        </p>
      )}


      <div className="flex gap-6">
        <div className="w-1/3 flex flex-col gap-6 py-6 px-8 rounded-lg bg-superficie border border-slate-900">
          {ultima ? (
            <>
              <div className="space-y-1 text-slate-200">
                <p className="">Sonando: <span className="text-white">{ultima.title}</span></p>
                <p>
                  Artista: <span className="text-white">{ultima.artist}</span>
                </p>
              </div>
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
              className="w-full px-4 py-2 rounded-lg bg-acento hover:bg-acento-oscuro disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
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

        <div className="w-2/3 bg-superficie border border-slate-900 rounded-xl p-9 shadow-xl grid grid-cols-1 sm:grid-cols-3 gap-6" role="group" aria-label="Cartón 3 por 3">
          {partida.carton.map((c) => (
            <Casilla
              key={c.id}
              cancion={c}
              desactivada={ocupado || terminada}
              onMarcar={(pos) => ejecutar(() => marcarCasilla(partida, pos))}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
