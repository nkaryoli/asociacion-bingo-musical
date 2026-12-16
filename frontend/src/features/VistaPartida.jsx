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
      <div className="barra-partida">
        <button
          type="button"
          onClick={() => {
            onCambio(null);
            navigate("/");
          }}
        >
          ← Nueva partida
        </button>
      </div>

      {cargando && (
        <p className="aviso info" role="status">
          Cargando partida…
        </p>
      )}
      {error && (
        <p className="aviso error" role="alert">
          {error}
        </p>
      )}
      {!cargando && !error && partida && String(partida.id) === id && (
        <Tablero key={partida.id} partida={partida} onCambio={onCambio} />
      )}
    </>
  );
}
