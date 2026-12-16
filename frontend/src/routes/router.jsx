import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import SelectorEmocion from "../features/SelectorEmocion.jsx";
import VistaPartida from "../features/VistaPartida.jsx";
import Historial from "../features/Historial.jsx";
import Catalogo from "../features/Catalogo.jsx";

export default function AppRoutes({
  usuario,
  cargando,
  error,
  partida,
  onSalir,
  onReintentar,
  onEntrar,
  onAbrirPartida,
  onCambioPartida,
}) {
  return (
    <Routes>
      <Route
        element={
          <Layout
            usuario={usuario}
            cargando={cargando}
            error={error}
            partida={partida}
            onSalir={onSalir}
            onReintentar={onReintentar}
            onEntrar={onEntrar}
          />
        }
      >
        <Route index element={<SelectorEmocion onCreada={onAbrirPartida} />} />
        <Route
          path="partida/:id"
          element={<VistaPartida partida={partida} onCambio={onCambioPartida} />}
        />
        <Route
          path="historial"
          element={
            <Historial
              recarga={partida ? `${partida.id}-${partida.version}` : "ninguna"}
              onAbrir={onAbrirPartida}
            />
          }
        />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
