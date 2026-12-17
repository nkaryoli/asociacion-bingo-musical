import { NavLink } from "react-router-dom";

export default function Header({ usuario, partida, onSalir }) {
  const linkClass = ({ isActive }) =>
    `inline-flex items-center justify-center px-4 py-2 rounded-lg font-semibold transition-colors ${
      isActive
        ? "text-white border-b-2 border-acento bg-linear-to-t from-acento-oscuro/50 via-transparent to-transparent"
        : "text-slate-300 hover:bg-linear-to-t hover:from-superficie-alt hover:to-transparent"
    }`;

  return (
    <header className="w-full px-9 rounded-lg flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 shadow-lg shadow-acento-oscuro/30">
      <h1 className="text-4xl font-bold text-acento">Bingo musical</h1>

      {usuario && (
        <>
          <nav className="flex flex-wrap gap-2" aria-label="Navegación principal">
            <NavLink to={partida ? `/partida/${partida.id}` : "/"} end={!partida} className={linkClass}>
              {partida ? `Partida #${partida.id}` : "Jugar"}
            </NavLink>
            <NavLink to="/historial" className={linkClass}>
              Historial
            </NavLink>
            <NavLink to="/catalogo" className={linkClass}>
              Catálogo
            </NavLink>
          </nav>

          <div className="flex items-center gap-6 flex-wrap text-sm">
            <div className="text-slate-300 flex flex-wrap items-center justify-center gap-2">
              <div
                className="
                rounded-full bg-linear-to-tr flex items-center justify-center font-extrabold text-white shrink-0
                from-rose-400 to-acento-oscuro
                w-10 h-10 text-xl
                shadow-[0_0_20px_color-mix(in_srgb,var(--color-sonic-fuchsia)_40%,transparent),0_0_50px_color-mix(in_srgb,var(--color-sonic-fuchsia)_28%,transparent),0_0_90px_color-mix(in_srgb,var(--color-sonic-violet)_22%,transparent)]
                "
            
              >
                <div
                  className="w-full h-full text-slate-300 bg-acento-oscuro rounded-full flex items-center justify-center overflow-hidden"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-user-round preview-icon"><path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/></svg>
                </div>
              </div>
              <strong className="text-white">{usuario.alias}</strong>
            </div>
            <button
              type="button"
              onClick={onSalir}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="px-2 py-2 rounded-lg border border-acento-oscuro/70 bg-superficie text-acento-oscuro/90 font-semibold hover:bg-superficie-alt hover:text-acento hover:border-acento cursor-pointer transition-colors"
            >
              <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-log-out preview-icon"><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/></svg>
            </button>
          </div>
        </>
      )}
    </header>
  );
}
