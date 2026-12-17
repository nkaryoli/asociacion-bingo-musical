import { NavLink } from "react-router-dom";

export default function Header({ usuario, partida, onSalir }) {
  const linkClass = ({ isActive }) =>
    `inline-flex items-center justify-center px-3.5 py-2 rounded-lg font-semibold border transition-colors ${
      isActive
        ? "bg-rose-600 border-rose-600 text-white hover:bg-rose-700"
        : "bg-[#161922] border-slate-700 text-slate-100 hover:bg-[#1f2430] hover:border-slate-500"
    }`;

  return (
    <header className="w-full max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
      <h1 className="text-2xl font-bold text-slate-100">Bingo musical</h1>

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

          <div className="flex items-center gap-3 flex-wrap text-sm">
            <span className="text-slate-300">
              Hola, <strong className="text-white">{usuario.alias}</strong>
            </span>
            <button
              type="button"
              onClick={onSalir}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-[#161922] text-slate-100 font-semibold hover:bg-[#1f2430] hover:border-slate-500 cursor-pointer transition-colors"
            >
              Cerrar sesión
            </button>
          </div>
        </>
      )}
    </header>
  );
}
