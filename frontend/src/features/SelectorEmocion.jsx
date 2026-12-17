import { useEffect, useRef, useState } from 'react';
import { postJson, postPrivado } from '../lib/api.js';
import { EMOCIONES, TEMAS } from '../lib/emociones.js';

// Solo para pintar. Quien decide si se puede crear es PHP.
const MINIMOS = { simple: [9], mix: [5, 4] };

export default function SelectorEmocion({ onCreada }) {
  const [modo, setModo] = useState('simple');
  const [primera, setPrimera] = useState('');
  const [segunda, setSegunda] = useState('');
  const [temas, setTemas] = useState([]);
  const [conteo, setConteo] = useState(null);      // {calma: 12, rabia: 2, ...}
  const [cargandoDisp, setCargandoDisp] = useState(true);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  // Un UUID por intento: si se reenvía la misma petición, PHP no duplica la partida.
  const requestId = useRef(crypto.randomUUID());

  // Cada vez que cambian los temas, se vuelve a preguntar a PHP cuántas hay.
  useEffect(() => {
    let vigente = true;

    postJson('/api/disponibilidad.php', { emotion: 'calma', themes: temas })
      .then(d => {
        if (vigente) {
          setConteo(d.por_emocion);
          setError('');
        }
      })
      .catch(e => {
        if (vigente) setError(e.message);
      })
      .finally(() => {
        if (vigente) setCargandoDisp(false);
      });

    return () => { vigente = false; };
  }, [temas]);

  const minimos = MINIMOS[modo];
  const elegidas = modo === 'simple' ? [primera] : [primera, segunda];
  const listo = conteo !== null
    && elegidas.every((slug, i) => slug && conteo[slug] >= minimos[i])
    && (modo === 'simple' || primera !== segunda);

  function alternarTema(slug) {
    setCargandoDisp(true);
    setTemas(actuales => actuales.includes(slug)
      ? actuales.filter(t => t !== slug)
      : [...actuales, slug]);
  }

  async function crear(evento) {
    evento.preventDefault();
    setError('');
    setCreando(true);
    try {
      const partida = await postPrivado('/api/partidas/crear.php', {
        request_id: requestId.current,
        modo,
        emociones: elegidas,
        temas,
      });

      requestId.current = crypto.randomUUID();     // la siguiente partida será otra petición
      onCreada(partida);
    } catch (e) {
      setError(e.message);
    } finally {
      setCreando(false);
    }
  }

  function opciones(indice, otraElegida) {
    return EMOCIONES.map(e => {
      const n = conteo ? conteo[e.slug] : 0;
      const sinCanciones = conteo !== null && n < minimos[indice];
      const repetida = e.slug === otraElegida;
      return (
        <option key={e.slug} value={e.slug} disabled={sinCanciones || repetida}>
          {e.nombre} ({n}){sinCanciones ? ' · no disponible' : ''}
        </option>
      );
    });
  }

  const selectClass =
    'w-full px-3 py-2 rounded-lg border border-slate-700 bg-[#0d0f14] text-slate-100';

  return (
    <div className='flex flex-col items-center gap-6 py-9'>
      <h2 id="titulo-config" className="bg-linear-to-r from-acento to-texto bg-clip-text text-transparent text-5xl font-bold">
        Nueva partida
      </h2>

      <form
        className="bg-superficie/30 border border-slate-800/50 rounded-xl p-9 shadow-xl flex flex-col gap-9"
        onSubmit={crear}
        aria-labelledby="titulo-config"
      >
        <fieldset className="border border-acento-oscuro/50 rounded-lg p-6">
          <legend className="font-semibold px-2 text-slate-200">Modo de juego</legend>
          <div className="flex flex-wrap gap-3 mt-1">
            <label className="w-full inline-flex items-center gap-2 px-6 py-2 rounded-lg border border-acento-oscuro/25 bg-linear-to-t from-acento-oscuro/5 to-texto/5 text-sm cursor-pointer hover:border-acento-oscuro/70">
              <input
                type="radio"
                name="modo"
                checked={modo === 'simple'}
                onChange={() => { setModo('simple'); setSegunda(''); }}
              />
              Simple (9 de una emoción)
            </label>
            <label className="w-full inline-flex items-center gap-2 px-6 py-2 rounded-lg border border-acento-oscuro/25 bg-linear-to-t from-acento-oscuro/5 to-texto/5 text-sm cursor-pointer hover:border-acento-oscuro/70">
              <input
                type="radio"
                name="modo"
                checked={modo === 'mix'}
                onChange={() => setModo('mix')}
              />
              Mix (5 + 4 de dos emociones)
            </label>
          </div>
        </fieldset>

        <div className={modo === 'mix' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="emocion1" className="text-sm font-semibold text-slate-200">
              {modo === 'simple' ? 'Emoción (9 canciones)' : 'Emoción principal (5)'}
            </label>
            <select
              id="emocion1"
              className={selectClass}
              value={primera}
              onChange={e => setPrimera(e.target.value)}
            >
              <option value="">Elige una…</option>
              {opciones(0, modo === 'mix' ? segunda : null)}
            </select>
          </div>

          {modo === 'mix' && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="emocion2" className="text-sm font-semibold text-slate-200">
                Segunda emoción (4)
              </label>
              <select
                id="emocion2"
                className={selectClass}
                value={segunda}
                onChange={e => setSegunda(e.target.value)}
              >
                <option value="">Elige una…</option>
                {opciones(1, primera)}
              </select>
            </div>
          )}
        </div>

        <fieldset className="border border-acento-oscuro/50 rounded-lg p-6">
          <legend className="font-semibold px-2 text-slate-200">
            Temas (opcional, se combinan con OR)
          </legend>
          <div className="flex flex-wrap gap-2 mt-1">
            {TEMAS.map(t => (
              <label
                key={t.slug}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-linear-to-t from-acento-oscuro/30 to-superficie/5 hover:from-acento-oscuro/70 text-sm cursor-pointer border-transparent  hover:border-acento"
              >
                <input
                  type="checkbox"
                  checked={temas.includes(t.slug)}
                  onChange={() => alternarTema(t.slug)}
                />
                {t.nombre}
              </label>
            ))}
          </div>
        </fieldset>

        {cargandoDisp && (
          <p className="p-3 text-texto" role="status">
            Comprobando disponibilidad en el catálogo . . .
          </p>
        )} 

        {error && (
          <p className="p-3 rounded-lg border border-red-400 bg-red-200/5 text-red-500 text-sm font-semibold" role="alert">
            {error}
          </p>
        )}

        <div>
          <button
            type="submit"
            disabled={!listo || creando || cargandoDisp}
            className="px-4 py-2.5 rounded-lg bg-acento hover:bg-acento-oscuro disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
          >
            {creando ? 'Creando partida…' : 'Crear partida'}
          </button>
        </div>
      </form>
    </div>
  );
}
