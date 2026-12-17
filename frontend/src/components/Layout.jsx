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
    <main className="min-h-screen w-full mx-auto p-5 flex flex-col gap-5">
      <Header
        usuario={!cargando ? usuario : null}
        partida={partida}
        onSalir={onSalir}
      />

      {cargando && (
        <p
          className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200 max-w-5xl w-full mx-auto"
          role="status"
        >
          Comprobando sesión…
        </p>
      )}

      {error && (
        <div
          className="p-4 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 font-semibold max-w-5xl w-full mx-auto flex items-center justify-between gap-4"
          role="alert"
        >
          <p>{error}</p>
          {!usuario && (
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg border border-slate-500 bg-superficie text-slate-100 hover:bg-superficie-alt cursor-pointer"
              onClick={onReintentar}
            >
              Reintentar
            </button>
          )}
        </div>
      )}

      {!cargando && !usuario && !error && <FormularioCuenta onEntrar={onEntrar} />}

      {!cargando && usuario && (
        <div className="flex-1 w-full max-w-5xl mx-auto flex flex-col justify-center gap-4">
          <Outlet />
        </div>
      )}
    </main>
  );
}
