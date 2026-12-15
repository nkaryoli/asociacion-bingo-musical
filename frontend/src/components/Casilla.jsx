export default function Casilla({ cancion, desactivada, onMarcar }) {
  const clases = ["casilla", cancion.marcada && "marcada", cancion.sonada && "sonada"].filter(Boolean).join(" ");

  return (
    <button
      type="button"
      className={clases}
      aria-pressed={cancion.marcada}
      disabled={desactivada || cancion.marcada}
      onClick={() => onMarcar(cancion.posicion)}
    >
      <strong>{cancion.title}</strong>
      <small>{cancion.artist}</small>
    </button>
  );
}