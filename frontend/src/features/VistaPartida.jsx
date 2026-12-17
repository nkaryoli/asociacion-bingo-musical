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
      <div className="flex justify-start">
        <button
          type="button"
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-[#161922] text-slate-100 font-semibold hover:bg-[#1f2430] hover:border-slate-500 cursor-pointer transition-colors"
          onClick={() => {
            onCambio(null);
            navigate("/");
          }}
        >
          ← Nueva partida
        </button>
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
