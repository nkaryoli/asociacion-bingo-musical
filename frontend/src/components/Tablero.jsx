import { useState } from "react";
import { avanzarSorteo, marcarCasilla, leerPartida } from "../lib/api.js";
import Casilla from "./Casilla.jsx";

export default function Tablero({ partida, onCambio }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [falloAudio, setFalloAudio] = useState(false);

  const terminada = partida.estado === "finished" || partida.estado === "won" || partida.estado === "abandoned";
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
    <section className="tarjeta" aria-labelledby="titulo-tablero">
      <div className="tablero-cabecera">
        <h2 id="titulo-tablero">Partida #{partida.id}</h2>
        <div className="badges" role="status">
          <span className="badge">
            Ronda {partida.ronda} de {partida.total_sorteo}
          </span>
          {partida.linea && <span className="badge badge-linea">¡Línea!</span>}
          {terminada && <span className="badge badge-bingo">¡BINGO!</span>}
        </div>
      </div>

      <div className="reproductor">
        {ultima ? (
          <>
            <p className="reproductor-info">
              Suena: <strong>{ultima.title}</strong> — {ultima.artist}
            </p>
            <audio
              key={ultima.id}
              controls
              autoPlay={autoplay}
              src={ultima.audio_path}
              onError={() => setFalloAudio(true)}
              onPlay={() => setFalloAudio(false)}
            >
              Tu navegador no admite audio.
            </audio>
            {falloAudio && (
              <p className="aviso error" role="alert">
                No se pudo cargar el audio de esta canción.
              </p>
            )}
          </>
        ) : (
          <p className="reproductor-info">
            Todavía no ha sonado ninguna canción. Pulsa «Siguiente canción» para empezar.
          </p>
        )}

        <button
          type="button"
          className="btn-primario"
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

      {error && (
        <p className="aviso error" role="alert">
          {error}
        </p>
      )}

      <div className="carton" role="group" aria-label="Cartón 3 por 3">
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
