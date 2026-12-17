import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { leerPartida } from "../lib/api.js";
import Tablero from "../components/Tablero.jsx";

export default function VistaPartida({ partida, onCambio }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(!partida || String(partida.id) !== id);
  const [error, setError] = useState("");

  useEffect(() => {
    if (partida && String(partida.id) === id) {
      return;
    }
    let vigente = true;
    leerPartida(id)
      .then((p) => {
        if (vigente) {
          onCambio(p);
          setError("");
        }
      })
      .catch((e) => {
        if (vigente) setError(e.message);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [id, partida, onCambio]);

  return (
    <>
      <div className="flex justify-between">
        <button
          type="button"
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-superficie text-slate-100 font-semibold hover:bg-superficie-alt cursor-pointer transition-colors"
          onClick={() => {
            onCambio(null);
            navigate("/");
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-left preview-icon"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
          Nueva partida
        </button>
        <span className="flex items-center justify-center px-4 py-1.5 rounded-full text-sm font-bold bg-superficie-alt border border-slate-600 text-slate-200">
          Ronda {partida.ronda} de {partida.total_sorteo}
        </span>
      </div>

      <div className="flex justify-center">
        <h2 id="titulo-tablero" className="text-4xl font-bold text-slate-100">
          Partida #{partida.id}
        </h2>
      </div>

      {cargando && (
        <p className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200" role="status">
          Cargando partida…
        </p>
      )}
      {error && (
        <p className="p-3 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 font-semibold" role="alert">
          {error}
        </p>
      )}
      {!cargando && !error && partida && String(partida.id) === id && (
        <Tablero key={partida.id} partida={partida} onCambio={onCambio} />
      )}
    </>
  );
}
