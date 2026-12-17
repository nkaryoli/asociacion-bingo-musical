import { EMOCION_POR_SLUG } from "../lib/emociones.js";

export default function Casilla({ cancion, desactivada, onMarcar }) {
  const emocion = EMOCION_POR_SLUG[cancion.emotion_slug];

  const estadoTexto = cancion.marcada
    ? "✓ Marcada"
    : cancion.sonada
      ? "● Ha sonado"
      : "";

  const estadoClases = cancion.marcada
    ? "bg-green-500/15 border-green-400"
    : cancion.sonada
      ? "bg-white/5 border-slate-400 shadow-md"
      : "bg-black/20 border-slate-700 hover:border-slate-500";

  return (
    <button
      type="button"
      className={`flex flex-col gap-1 p-3.5 h-32 rounded-lg border text-centro cursor-pointer transition-colors disabled:opacity-85 disabled:cursor-not-allowed ${estadoClases}`}
      style={cancion.marcada ? undefined : { borderColor: emocion?.color ?? "#64748b" }}
      aria-pressed={cancion.marcada}
      disabled={desactivada || cancion.marcada}
      onClick={() => onMarcar(cancion.posicion)}
    >
      <strong className="text-slate-100 leading-snug">{cancion.title}</strong>
      <small className="text-slate-300">{cancion.artist}</small>
      <small className="flex justify-between gap-2 mt-auto pt-1.5 text-slate-400 text-xs">
        <span style={{ color: emocion?.color ?? "#64748b" }}>{emocion?.nombre ?? cancion.emotion_slug}</span>
        <span>{estadoTexto}</span>
      </small>
    </button>
  );
}
