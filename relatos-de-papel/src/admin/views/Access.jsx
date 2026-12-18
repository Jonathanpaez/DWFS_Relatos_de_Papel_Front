// Acceso del personal, recuperación de contraseña y cambio de clave temporal.
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { api } from "../api.js";
import { Modal, ThemeToggle } from "../components/ui.jsx";
import { useAdminAuth, useToast } from "../hooks.js";
import { adminPath } from "../utils.js";
import { useDocumentTitle } from "../../hooks/useDocumentTitle.js";

export function AdminLogin() {
  const { user, login } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [f, setF] = useState({ correo: "", clave: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [rec, setRec] = useState(false);
  useDocumentTitle("Acceso del personal");

  const destino = location.state?.from?.pathname || adminPath();
  if (user) return <Navigate to={destino} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(f.correo.trim(), f.clave);
      navigate(destino, { replace: true });
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  };

  return (
    <main className="adm-login">
      <Link to="/" className="back">
        ← Volver a la tienda
      </Link>
      <div className="corner">
        <ThemeToggle />
      </div>
      <form className="card login-card" onSubmit={submit}>
        <div className="brand">
          <span className="logo">RP</span>Relatos de Papel
        </div>
        <div>
          <h1>Acceso del personal</h1>
          <p className="muted">Ingresa con tu cuenta corporativa.</p>
        </div>
        <div className="tabs">
          <button type="button" onClick={() => navigate("/login")} title="Acceso de lectores en la tienda en línea">
            Ingresar
          </button>
          <button type="button" disabled title="Disponible en la tienda en línea">
            Crear cuenta
          </button>
          <button type="button" aria-selected="true">
            Personal
          </button>
        </div>
        <div className="fld">
          <label htmlFor="lc">Correo</label>
          <input
            id="lc"
            type="email"
            autoComplete="username"
            required
            placeholder="nombre@correo.com"
            value={f.correo}
            onChange={(e) => setF({ ...f, correo: e.target.value })}
          />
        </div>
        <div className="fld">
          <label htmlFor="lk">Clave</label>
          <input
            id="lk"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={f.clave}
            onChange={(e) => setF({ ...f, clave: e.target.value })}
          />
        </div>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <button className="btn pri full" disabled={busy}>
          {busy ? "Ingresando…" : "Acceso a personal"}
        </button>
        <button type="button" className="btn ghost full" onClick={() => setRec(true)}>
          Recuperar contraseña
        </button>
      </form>
      {rec && <Recuperar onClose={() => setRec(false)} />}
    </main>
  );
}

function Recuperar({ onClose }) {
  const [c, setC] = useState("");
  const [ok, setOk] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    await api("/recuperar", { method: "POST", body: { correo: c } }).catch(() => {});
    setOk(true);
  };
  return (
    <Modal title="Recuperar contraseña" sub="Un administrador restablecerá tu clave temporal." onClose={onClose} size="sm">
      {ok ? (
        <>
          <p>Si el correo pertenece al personal, el administrador recibirá tu solicitud.</p>
          <div className="foot">
            <button type="button" className="btn pri" onClick={onClose}>
              Entendido
            </button>
          </div>
        </>
      ) : (
        <form className="grid" onSubmit={enviar}>
          <div className="fld">
            <label htmlFor="rc">Correo</label>
            <input id="rc" type="email" required value={c} onChange={(e) => setC(e.target.value)} />
          </div>
          <div className="fld">
            <button className="btn pri full">Enviar solicitud</button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function CambiarClave() {
  const { setUser } = useAdminAuth();
  const toast = useToast();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState("");
  const enviar = async (e) => {
    e.preventDefault();
    if (a.length < 8) return setErr("Usa al menos 8 caracteres");
    if (a !== b) return setErr("Las claves no coinciden");
    try {
      setUser(await api("/clave", { method: "POST", body: { nueva: a } }));
      toast("Clave actualizada");
    } catch (x) {
      setErr(x.message);
    }
  };
  return (
    <Modal title="Crea tu clave personal" sub="Tu clave temporal debe cambiarse antes de continuar." onClose={() => {}}>
      <form className="grid" onSubmit={enviar}>
        <div className="fld">
          <label htmlFor="n1">Nueva clave</label>
          <input id="n1" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} />
        </div>
        <div className="fld">
          <label htmlFor="n2">Repite la clave</label>
          <input id="n2" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} />
        </div>
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <div className="fld">
          <button className="btn pri full">Guardar clave</button>
        </div>
      </form>
    </Modal>
  );
}
