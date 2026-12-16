import { useState } from "react";
import { avanzarSorteo, marcarCasilla, leerPartida } from "../lib/api.js";
import Casilla from "./Casilla.jsx";

export default function Tablero({ partida, onCambio }) {
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [falloAudio, setFalloAudio] = useState(false);

  const terminada = partida.estado === "finished";
  const quedan = partida.ronda < partida.total_sorteo;
  const ultima = partida.sonadas[partida.sonadas.length - 1];

  async function ejecutar(accion) {
    if (ocupado) return;
    setError("");
    setOcupado(true);
    try {
      onCambio(await accion());
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        try {
          onCambio(await leerPartida(partida.id));
        } catch (e2) {
          setError(e2.message);
        }
      }
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="tarjeta">
      <h2>Partida {partida.id}</h2>

      <p role="status">
        Ronda {partida.ronda} de {partida.total_sorteo}
        {partida.linea && " · ¡Línea!"}
        {terminada && " · ¡BINGO!"}
      </p>

      <p>
        {ultima
          ? <>Suena: <strong>{ultima.title}</strong> — {ultima.artist}
            {ultima && (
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
            )}
            {falloAudio && (
              <p className="aviso error" role="alert">No se pudo cargar el audio de esta canción.</p>
            )}
          </>
          : "Todavía no ha sonado ninguna canción"
        }
      </p>

      <button
        type="button"
        onClick={() => { setAutoplay(true); ejecutar(() => avanzarSorteo(partida)); }}
        disabled={ocupado || terminada || !quedan}
      >
        Siguiente canción
      </button>

      {error && <p className="aviso error" role="alert">{error}</p>}

      <div className="carton">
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