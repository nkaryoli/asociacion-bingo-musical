import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { obtenerSesion, cerrarSesion } from "./lib/api.js";
import AppRoutes from "./routes/router.jsx";

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [partida, setPartida] = useState(null);
  const navigate = useNavigate();

  const cargarSesion = useCallback(async () => {
    setCargando(true);
    setError("");
    try {
      const u = await obtenerSesion();
      setUsuario(u);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let vigente = true;
    obtenerSesion()
      .then((u) => { if (vigente) setUsuario(u); })
      .catch((e) => { if (vigente) setError(e.message); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, []);

  async function salir() {
    setError("");
    try {
      await cerrarSesion();
      setUsuario(null);
      setPartida(null);
      navigate("/");
    } catch (e) {
      setError(e.message);
    }
  }

  function abrirPartida(p) {
    setPartida(p);
    navigate(`/partida/${p.id}`);
  }

  return (
    <AppRoutes
      usuario={usuario}
      cargando={cargando}
      error={error}
      partida={partida}
      onSalir={salir}
      onReintentar={cargarSesion}
      onEntrar={setUsuario}
      onAbrirPartida={abrirPartida}
      onCambioPartida={setPartida}
    />
  );
}
