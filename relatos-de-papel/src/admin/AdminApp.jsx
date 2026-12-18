// Área administrativa integrada en la tienda (antes relatos-admin, app independiente).
// Se monta en /admin/* desde App.jsx y tiene su propio diseño, tema claro/oscuro,
// acceso del personal y permisos por rol contra la API de server/server.js.
import { useState } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import "./admin.css";
import { Confirm, ThemeToggle } from "./components/ui.jsx";
import { useAdminAuth, useTheme } from "./hooks.js";
import { MODS, NAV, TILES } from "./modules.jsx";
import { AdminAuthProvider, SaleProvider, ThemeProvider, ToastProvider } from "./providers.jsx";
import { adminPath } from "./utils.js";
import { AdminLogin, CambiarClave } from "./views/Access.jsx";
import Crud from "./views/Crud.jsx";
import Ventas from "./views/Ventas.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

function Dashboard() {
  const { can } = useAdminAuth();
  return (
    <section>
      <div className="head">
        <div>
          <h1>Panel de administración</h1>
          <p className="muted">Accede rápidamente a cada módulo del sistema.</p>
        </div>
      </div>
      <div className="tiles">
        {NAV.filter((n) => n[0] && can(n[0])).map(([k, l]) => (
          <Link key={k} className="tile" to={adminPath(k)}>
            <span className="ic" aria-hidden="true">
              {TILES[k][0]}
            </span>
            <div>
              <h3>{l}</h3>
              <p>{TILES[k][1]}</p>
            </div>
            <span className="go" aria-hidden="true">
              ›
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Modulo() {
  const { mod } = useParams();
  const { can } = useAdminAuth();
  const volver = <Link to={adminPath()}>Volver al resumen</Link>;
  if (!MODS[mod] && mod !== "ventas") return <p className="card">Sección no encontrada. {volver}</p>;
  if (!can(mod)) return <p className="card">Tu rol no tiene acceso a este módulo. {volver}</p>;
  return mod === "ventas" ? <Ventas /> : <Crud key={mod} m={MODS[mod]} />;
}

// Diseño del panel: barra superior con el menú de administración + contenido.
function Shell() {
  const { user, ready, can, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [salir, setSalir] = useState(false);
  useDocumentTitle("Administración");

  if (!ready) return <p className="page muted">Cargando…</p>;
  if (!user) return <Navigate to={adminPath("login")} replace state={{ from: location }} />;

  return (
    <>
      <header className="top">
        <Link to={adminPath()} className="brand">
          <span className="logo">RP</span>Relatos de Papel
        </Link>
        <nav aria-label="Menú de administración">
          {NAV.filter((n) => n[0] === "" || can(n[0])).map(([k, l]) => (
            <NavLink key={k} to={adminPath(k)} end={k === ""}>
              {l}
            </NavLink>
          ))}
        </nav>
        <Link to="/" className="back" title="Ir a la tienda en línea">
          ← Tienda
        </Link>
        <span className="who">
          {user.nombre} · {user.rol}
        </span>
        <ThemeToggle />
        <button type="button" className="btn sec" title={user.nombre + " · " + user.rol} onClick={() => setSalir(true)}>
          Cerrar sesión
        </button>
      </header>
      <main className="page">
        <Outlet />
      </main>
      {user.debeCambiar && <CambiarClave />}
      {salir && (
        <Confirm
          title="¿Cerrar la sesión?"
          text="Volverás a la pantalla de acceso y tendrás que ingresar de nuevo para administrar."
          yes="Sí, cerrar sesión"
          no="No, continuar"
          onNo={() => setSalir(false)}
          onYes={async () => {
            await logout();
            navigate(adminPath("login"), { replace: true });
          }}
        />
      )}
    </>
  );
}

function Frame() {
  const [theme] = useTheme();
  return (
    <div className="rp-admin" data-theme={theme}>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<AdminLogin />} />
          <Route element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path=":mod" element={<Modulo />} />
            <Route path="*" element={<Navigate to={adminPath()} replace />} />
          </Route>
        </Routes>
      </ToastProvider>
    </div>
  );
}

export default function AdminApp() {
  return (
    <ThemeProvider>
      <AdminAuthProvider>
        <SaleProvider>
          <Frame />
        </SaleProvider>
      </AdminAuthProvider>
    </ThemeProvider>
  );
}
