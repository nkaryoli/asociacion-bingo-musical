import { NavLink } from "react-router-dom";

export default function Header({ usuario, partida, onSalir }) {
  return (
    <header className="cabecera">
      <h1>Bingo musical</h1>

      {usuario && (
        <>
          <nav className="nav-principal" aria-label="Navegación principal">
            <NavLink
              to={partida ? `/partida/${partida.id}` : "/"}
              end={!partida}
              className={({ isActive }) => (isActive ? "btn btn-primario" : "btn")}
            >
              {partida ? `Partida #${partida.id}` : "Jugar"}
            </NavLink>
            <NavLink
              to="/historial"
              className={({ isActive }) => (isActive ? "btn btn-primario" : "btn")}
            >
              Historial
            </NavLink>
            <NavLink
              to="/catalogo"
              className={({ isActive }) => (isActive ? "btn btn-primario" : "btn")}
            >
              Catálogo
            </NavLink>
          </nav>

          <div className="usuario-barra">
            <span>
              Hola, <strong>{usuario.alias}</strong>
            </span>
            <button type="button" onClick={onSalir}>
              Cerrar sesión
            </button>
          </div>
        </>
      )}
    </header>
  );
}
