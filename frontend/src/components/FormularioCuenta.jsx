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

  return (
    <section className="tarjeta tarjeta-acceso" aria-labelledby="titulo-acceso">
      <div className="tabs-acceso" role="tablist" aria-label="Modo de acceso">
        <button
          type="button"
          role="tab"
          aria-selected={modo === "login"}
          className={modo === "login" ? "btn-primario" : ""}
          onClick={() => cambiarModo("login")}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={modo === "registro"}
          className={modo === "registro" ? "btn-primario" : ""}
          onClick={() => cambiarModo("registro")}
        >
          Crear cuenta
        </button>
      </div>

      <h2 id="titulo-acceso">
        {modo === "login" ? "Iniciar sesión" : "Crear cuenta"}
      </h2>

      <form onSubmit={enviar}>
        <div className="campo">
          <label htmlFor="cuenta-email">Correo electrónico</label>
          <input
            id="cuenta-email"
            type="email"
            value={email}
            required
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {modo === "registro" && (
          <div className="campo">
            <label htmlFor="cuenta-alias">Alias</label>
            <input
              id="cuenta-alias"
              type="text"
              value={alias}
              required
              minLength={2}
              maxLength={30}
              autoComplete="nickname"
              onChange={(e) => setAlias(e.target.value)}
            />
          </div>
        )}

        <div className="campo">
          <label htmlFor="cuenta-password">Contraseña</label>
          <input
            id="cuenta-password"
            type="password"
            value={password}
            required
            minLength={8}
            maxLength={72}
            autoComplete={modo === "login" ? "current-password" : "new-password"}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p className="aviso error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primario" disabled={enviando}>
          {enviando ? "Enviando…" : modo === "login" ? "Entrar" : "Registrarme"}
        </button>
      </form>
    </section>
  );
}
