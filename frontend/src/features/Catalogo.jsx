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
    <div className="flex flex-col items-center gap-6 w-full py-9">
      <h2
        id="titulo-catalogo"
        className="bg-linear-to-r from-acento to-texto bg-clip-text text-transparent text-5xl font-bold"
      >
        Catálogo musical
      </h2>

      <section
        className="w-full bg-superficie/30 border border-slate-800/50 rounded-xl p-9 shadow-xl flex flex-col gap-6"
        aria-labelledby="titulo-catalogo"
      >

      {error && (
        <div
          className="p-4 rounded-lg border border-rose-500 bg-rose-500/15 text-rose-200 font-semibold flex items-center justify-between gap-4"
          role="alert"
        >
          <p>{error}</p>
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg border border-slate-600 bg-superficie text-slate-100 hover:bg-superficie-alt cursor-pointer"
            onClick={cargar}
          >
            Reintentar
          </button>
        </div>
      )}

      {!error && canciones === null && (
        <p className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-200" role="status">
          Cargando catálogo…
        </p>
      )}

      {!error && canciones !== null && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="catalogo-emocion" className="text-xl font-semibold text-slate-200">
              Filtrar por emoción
            </label>
            <select
              id="catalogo-emocion"
              className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-fondo text-slate-100"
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

          <fieldset className="border border-acento-oscuro/50 rounded-lg p-6">
            <legend className="font-semibold px-2 text-slate-200">
              Filtrar por temas (OR)
            </legend>
            <div className="flex flex-wrap gap-2 mt-1">
              {TEMAS.map((t) => (
                <label
                  key={t.slug}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-acento-oscuro/25 bg-linear-to-t from-acento-oscuro/5 to-texto/5 text-sm cursor-pointer hover:border-acento-oscuro/70"
                >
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

          <p className="p-3 rounded-lg border border-slate-800 bg-superficie text-slate-200 text-sm" role="status">
            Mostrando <strong className="text-white">{filtradas.length}</strong> canciones
          </p>

          {filtradas.length === 0 ? (
            <p className="p-3 rounded-lg border border-slate-800 bg-superficie text-slate-300">
              No hay canciones que coincidan con los filtros seleccionados.
            </p>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtradas.map((c) => {
                const em = EMOCION_POR_SLUG[c.emotion_slug];
                return (
                  <li
                    key={c.id}
                    className="flex flex-col gap-1 p-3.5 rounded-lg border-2 border-slate-700 border-l-10 bg-superficie"
                    style={{ borderLeftColor: em?.color ?? "#64748b" }}
                  >
                    <strong className="text-slate-100 leading-snug">{c.title}</strong>
                    <small className="text-slate-300">{c.artist}</small>
                    <small className="flex justify-between gap-2 mt-auto pt-1.5 text-slate-400 text-xs">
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
    </div>
  );
}
