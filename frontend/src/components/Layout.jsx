import { Outlet } from "react-router-dom";
import Header from "./Header.jsx";
import FormularioCuenta from "./FormularioCuenta.jsx";

export default function Layout({
  usuario,
  cargando,
  error,
  partida,
  onSalir,
  onReintentar,
  onEntrar,
}) {
  return (
    <main className="contenedor">
      <Header
        usuario={!cargando ? usuario : null}
        partida={partida}
        onSalir={onSalir}
      />

      {cargando && (
        <p className="aviso info" role="status">
          Comprobando sesión…
        </p>
      )}

      {error && (
        <div className="aviso error" role="alert">
          <p>{error}</p>
          {!usuario && (
            <button type="button" onClick={onReintentar}>
              Reintentar
            </button>
          )}
        </div>
      )}

      {!cargando && !usuario && !error && <FormularioCuenta onEntrar={onEntrar} />}
      <div className="main-outlet">
        {!cargando && usuario && <Outlet />}
      </div>
    </main>
  );
}
