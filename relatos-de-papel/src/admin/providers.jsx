import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { api, getToken, setToken, SESSION_EXPIRED } from "./api.js";
import { AdminAuthContext, SaleContext, ThemeContext, ToastContext } from "./context.js";

const THEME_KEY = "rp-tema";

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* almacenamiento no disponible */
    }
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  const value = useMemo(() => [theme, toggle], [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function ToastProvider({ children }) {
  const [list, dispatch] = useReducer((s, a) => (a.t === "add" ? [...s, a.x] : s.filter((x) => x.id !== a.id)), []);
  const push = useCallback((msg, kind = "ok") => {
    const id = Math.random();
    dispatch({ t: "add", x: { id, msg, kind } });
    setTimeout(() => dispatch({ t: "del", id }), 4200);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((x) => (
          <div key={x.id} className={"toast " + x.kind}>
            {x.msg}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (getToken())
      api("/me")
        .then(setUser)
        .catch(() => setToken(""))
        .finally(() => setReady(true));
    const expired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED, expired);
    return () => window.removeEventListener(SESSION_EXPIRED, expired);
  }, []);

  const login = useCallback(async (correo, clave) => {
    const r = await api("/login", { method: "POST", body: { correo, clave } });
    setToken(r.token);
    setUser(r.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/logout", { method: "POST" });
    } catch {
      /* si el servidor no responde, la sesión local se cierra igual */
    }
    setToken("");
    setUser(null);
  }, []);

  const can = useCallback((k) => Boolean(user) && (user.modulos.includes("*") || user.modulos.includes(k)), [user]);
  const value = useMemo(() => ({ user, setUser, login, logout, can, ready }), [user, login, logout, can, ready]);
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

const saleInit = { cliente: null, ci: "0000000000", lineas: [] };

function saleReducer(s, a) {
  switch (a.t) {
    case "cliente":
      return { ...s, cliente: a.c };
    case "ci":
      return { ...s, ci: a.v };
    case "add":
      return s.lineas.some((l) => l.id === a.id)
        ? { ...s, lineas: s.lineas.map((l) => (l.id === a.id ? { ...l, cant: l.cant + 1 } : l)) }
        : { ...s, lineas: [...s.lineas, { id: a.id, cant: 1 }] };
    case "cant":
      return { ...s, lineas: s.lineas.map((l) => (l.id === a.id ? { ...l, cant: a.v } : l)) };
    case "del":
      return { ...s, lineas: s.lineas.filter((l) => l.id !== a.id) };
    case "reset":
      return saleInit;
    default:
      return s;
  }
}

export function SaleProvider({ children }) {
  const value = useReducer(saleReducer, saleInit);
  return <SaleContext.Provider value={value}>{children}</SaleContext.Provider>;
}
