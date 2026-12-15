import { useState } from "react";
import { iniciarSesion, registrar } from "../lib/api.js";

export default function FormularioCuenta({ onEntrar }) {
  const [modo, setModo] = useState("login");
  const [email, setEmail] = useState("");
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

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
    <form onSubmit={enviar} className="formulario">
      <h2>{modo === "login" ? "Iniciar sesión" : "Crear cuenta"}</h2>

      <label>
        Correo
        <input type="email" value={email} required autoComplete="email" onChange={(e) => setEmail(e.target.value)} />
      </label>

      {modo === "registro" && (
        <label>
          Alias
          <input value={alias} required minLength={2} maxLength={30} onChange={(e) => setAlias(e.target.value)} />
        </label>
      )}

      <label>
        Contraseña
        <input type="password" value={password} required minLength={8} maxLength={72}
					autoComplete={modo === "login" ? "current-password" : "new-password"}
					onChange={(e) => setPassword(e.target.value)} 
				/>
      </label>

      {error && <p className="aviso error" role="alert">{error}</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? "Enviando…" : modo === "login" ? "Entrar" : "Registrarme"}
      </button>

      <button type="button" className="enlace"
        onClick={() => { setError(""); setModo(modo === "login" ? "registro" : "login"); }}
			>
        {modo === "login" ? "¿No tienes cuenta? Regístrate" : "¿Ya tienes cuenta? Entra"}
      </button>
    </form>
  );
}