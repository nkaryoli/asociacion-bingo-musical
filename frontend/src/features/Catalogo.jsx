import { useCallback, useEffect, useState } from "react";
import { obtenerCatalogo } from "../lib/api.js";
import { EMOCIONES, EMOCION_POR_SLUG, TEMAS } from "../lib/emociones.js";

export default function Catalogo() {
  const [canciones, setCanciones] = useState(null);
  const [error, setError] = useState("");
  const [emocionFiltro, setEmocionFiltro] = useState("");
  const [temasFiltro, setTemasFiltro] = useState([]);

  const cargar = useCallback(() => {
    setError("");
    setCanciones(null);
    obtenerCatalogo()
      .then((lista) => setCanciones(lista))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    let vigente = true;
    obtenerCatalogo()
      .then((lista) => {
        if (vigente) setCanciones(lista);
      })
      .catch((e) => {
        if (vigente) setError(e.message);
      });
    return () => {
      vigente = false;
    };
  }, []);

  function alternarTema(slug) {
    setTemasFiltro((actuales) =>
      actuales.includes(slug) ? actuales.filter((t) => t !== slug) : [...actuales, slug]
    );
  }

  const filtradas = (canciones ?? []).filter((c) => {
    const coincideEmocion = !emocionFiltro || c.emotion_slug === emocionFiltro;
    const coincideTema =
      temasFiltro.length === 0 || temasFiltro.includes(c.theme_slug);
    return coincideEmocion && coincideTema;
  });

  return (
    <section className="tarjeta" aria-labelledby="titulo-catalogo">
      <h2 id="titulo-catalogo">Catálogo musical</h2>

      {error && (
        <div className="aviso error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={cargar}>
            Reintentar
          </button>
        </div>
      )}

      {!error && canciones === null && (
        <p className="aviso info" role="status">
          Cargando catálogo…
        </p>
      )}

      {!error && canciones !== null && (
        <>
          <div className="campo">
            <label htmlFor="catalogo-emocion">Filtrar por emoción</label>
            <select
              id="catalogo-emocion"
              value={emocionFiltro}
              onChange={(e) => setEmocionFiltro(e.target.value)}
            >
              <option value="">Todas las emociones ({canciones.length})</option>
              {EMOCIONES.map((em) => {
                const count = canciones.filter((c) => c.emotion_slug === em.slug).length;
                return (
                  <option key={em.slug} value={em.slug}>
                    {em.nombre} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <fieldset className="fieldset-grupo">
            <legend>Filtrar por temas (OR)</legend>
            <div className="chips-grupo">
              {TEMAS.map((t) => (
                <label key={t.slug} className="chip">
                  <input
                    type="checkbox"
                    checked={temasFiltro.includes(t.slug)}
                    onChange={() => alternarTema(t.slug)}
                  />
                  {t.nombre}
                </label>
              ))}
            </div>
          </fieldset>

          <p className="aviso" role="status">
            Mostrando <strong>{filtradas.length}</strong> canciones
          </p>

          {filtradas.length === 0 ? (
            <p className="aviso">No hay canciones que coincidan con los filtros seleccionados.</p>
          ) : (
            <ul className="grid-catalogo">
              {filtradas.map((c) => {
                const em = EMOCION_POR_SLUG[c.emotion_slug];
                return (
                  <li
                    key={c.id}
                    className="casilla"
                    style={{ "--color-emocion": em?.color ?? "#64748b" }}
                  >
                    <strong>{c.title}</strong>
                    <small>{c.artist}</small>
                    <small className="casilla-meta">
                      <span>{em?.nombre ?? c.emotion_slug}</span>
                      {c.theme_slug && <span>{c.theme_slug}</span>}
                    </small>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
