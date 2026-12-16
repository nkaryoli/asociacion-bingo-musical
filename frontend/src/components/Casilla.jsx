import { EMOCION_POR_SLUG } from "../lib/emociones.js";

export default function Casilla({ cancion, desactivada, onMarcar }) {
  const emocion = EMOCION_POR_SLUG[cancion.emotion_slug];
  const clases = ["casilla", cancion.marcada && "marcada", cancion.sonada && "sonada"]
    .filter(Boolean)
    .join(" ");

  const estadoTexto = cancion.marcada
    ? "✓ Marcada"
    : cancion.sonada
      ? "● Ha sonado"
      : "Pendiente";

  return (
    <button
      type="button"
      className={clases}
      style={{ "--color-emocion": emocion?.color ?? "#64748b" }}
      aria-pressed={cancion.marcada}
      disabled={desactivada || cancion.marcada}
      onClick={() => onMarcar(cancion.posicion)}
    >
      <strong className="casilla-titulo">{cancion.title}</strong>
      <small className="casilla-artista">{cancion.artist}</small>
      <small className="casilla-meta">
        <span>{emocion?.nombre ?? cancion.emotion_slug}</span>
        <span>{estadoTexto}</span>
      </small>
    </button>
  );
}
