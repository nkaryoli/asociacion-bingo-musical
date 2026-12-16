import { EMOCION_POR_SLUG } from "../lib/emociones.js";

export default function Casilla({ cancion, desactivada, onMarcar }) {
  const emocion = EMOCION_POR_SLUG[cancion.emotion_slug];
  const clases = ["casilla", cancion.marcada && "marcada", cancion.sonada && "sonada"]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={clases}
      style={{ "--color-emocion": emocion?.color ?? "#999" }}
      aria-pressed={cancion.marcada}
      disabled={desactivada || cancion.marcada}
      onClick={() => onMarcar(cancion.posicion)}
    >
      <strong>{cancion.title}</strong>
      <small>{cancion.artist}</small>
      <small>
        {emocion?.nombre ?? cancion.emotion_slug}
        {cancion.sonada && " · ha sonado"}
        {cancion.marcada && " · ✓ marcada"}
      </small>
    </button>
  );
}