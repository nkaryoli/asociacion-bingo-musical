import { EMOCION_POR_SLUG } from "../lib/emociones.js";

export default function Casilla({ cancion, desactivada, onMarcar }) {
  const emocion = EMOCION_POR_SLUG[cancion.emotion_slug];

  const estadoTexto = cancion.marcada
    ? "✓ Marcada"
    : cancion.sonada
      ? "● Ha sonado"
      : "Pendiente";

  const estadoClases = cancion.marcada
    ? "bg-emerald-500/15 border-emerald-400"
    : cancion.sonada
      ? "bg-[#1f2430] border-slate-300 shadow-md"
      : "bg-[#1f2430] border-slate-700 hover:border-slate-500";

  return (
    <button
      type="button"
      className={`flex flex-col gap-1 p-3.5 rounded-lg border-2 border-l-10 text-left cursor-pointer transition-colors disabled:opacity-85 disabled:cursor-not-allowed ${estadoClases}`}
      style={{ borderLeftColor: emocion?.color ?? "#64748b" }}
      aria-pressed={cancion.marcada}
      disabled={desactivada || cancion.marcada}
      onClick={() => onMarcar(cancion.posicion)}
    >
      <strong className="text-slate-100 leading-snug">{cancion.title}</strong>
      <small className="text-slate-300">{cancion.artist}</small>
      <small className="flex justify-between gap-2 mt-auto pt-1.5 text-slate-400 text-xs">
        <span>{emocion?.nombre ?? cancion.emotion_slug}</span>
        <span>{estadoTexto}</span>
      </small>
    </button>
  );
}
