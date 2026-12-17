import { useState } from "react";
import { iniciarSesion, registrar } from "../lib/api.js";

export default function FormularioCuenta({ onEntrar }) {
  const [modo, setModo] = useState("login");
  const [email, setEmail] = useState("");
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  function cambiarModo(nuevoModo) {
    setError("");
    setModo(nuevoModo);
  }

  async function enviar(e) {
    e.preventDefault();
    setError("");
    setEnviando(true);

    try {
      if (modo === "registro") {
        await registrar(email, alias, password);
      }
      const usuario = await iniciarSesion(email, password);
      onEntrar(usuario);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const inputClass =
    "w-full px-3 py-2 rounded-lg border border-gray-700 bg-fondo text-gray-100 focus:border-acento-oscuro";

  return (
    <section
      className="bg-superficie border border-gray-800 rounded-xl p-9 shadow-xl max-w-md w-full mx-auto my-4"
      aria-labelledby="titulo-acceso"
    >
      <div className="grid grid-cols-2 gap-2 mb-9" role="tablist" aria-label="Modo de acceso">
        <button
          type="button"
          role="tab"
          aria-selected={modo === "login"}
          className={`px-3 py-2 rounded-lg font-semibold border cursor-pointer transition-colors ${
            modo === "login"
              ? "bg-acento border-acento hover:bg-acento-oscuro text-white"
              : "bg-superficie-alt border-gray-700 text-gray-200 hover:border-gray-600"
          }`}
          onClick={() => cambiarModo("login")}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === "registro"}
          className={`px-3 py-2 rounded-lg font-semibold border cursor-pointer transition-colors ${
            modo === "registro"
              ? "bg-acento border-acento hover:bg-acento-oscuro text-white"
              : "bg-superficie-alt border-gray-700 text-gray-200 hover:border-gray-600"
          }`}
          onClick={() => cambiarModo("registro")}
        >
          Crear cuenta
        </button>
      </div>

      <h2 id="titulo-acceso" className="text-3xl text-center font-bold mb-9 text-gray-100">
        {modo === "login" ? "Iniciar sesión" : "Crear cuenta"}
      </h2>

      <form onSubmit={enviar} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-2">
          <label htmlFor="cuenta-email" className="text-sm font-semibold text-gray-200">
            Correo electrónico
          </label>
          <input
            id="cuenta-email"
            type="email"
            className={inputClass}
            value={email}
            required
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {modo === "registro" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="cuenta-alias" className="text-sm font-semibold text-gray-200">
              Alias
            </label>
            <input
              id="cuenta-alias"
              type="text"
              className={inputClass}
              value={alias}
              required
              minLength={2}
              maxLength={30}
              autoComplete="nickname"
              onChange={(e) => setAlias(e.target.value)}
            />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="cuenta-password" className="text-sm font-semibold text-gray-200">
            Contraseña
          </label>
          <input
            id="cuenta-password"
            type="password"
            className={inputClass}
            value={password}
            required
            minLength={8}
            maxLength={72}
            autoComplete={modo === "login" ? "current-password" : "new-password"}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p className="p-3 rounded-lg border border-acento bg-rose-500/15 text-rose-200 text-sm font-semibold" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="mt-4 px-4 py-2.5 rounded-lg bg-acento hover:bg-acento-oscuro disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold cursor-pointer transition-colors"
        >
          {enviando ? "Enviando…" : modo === "login" ? "Entrar" : "Registrarme"}
        </button>
      </form>
    </section>
  );
}
