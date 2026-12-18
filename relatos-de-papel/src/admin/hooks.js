import { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "./api.js";
import { AdminAuthContext, ThemeContext, ToastContext } from "./context.js";
import { adminPath } from "./utils.js";

export const useAdminAuth = () => useContext(AdminAuthContext);
export const useToast = () => useContext(ToastContext);
export const useTheme = () => useContext(ThemeContext);

// Navegar dentro del panel: go("libros") -> /admin/libros, go("") -> /admin
export function useGo() {
  const navigate = useNavigate();
  return useCallback((p) => navigate(adminPath(p)), [navigate]);
}

// Colección REST: carga, guarda y elimina (useState + useEffect + useCallback)
export function useCollection(name) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(Boolean(name));
  const toast = useToast();

  const load = useCallback(async () => {
    if (!name) return;
    try {
      setItems(await api("/" + name));
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setLoading(false);
    }
  }, [name, toast]);

  useEffect(() => {
    // Sincroniza con el servidor: el estado cambia cuando llega la respuesta, no durante el efecto.
    // oxlint-disable-next-line react/set-state-in-effect
    load();
  }, [load]);

  const save = useCallback(
    async (rec) => {
      const r = rec.id
        ? await api(`/${name}/${rec.id}`, { method: "PUT", body: rec })
        : await api("/" + name, { method: "POST", body: rec });
      await load();
      return r;
    },
    [name, load]
  );

  const remove = useCallback(
    async (id) => {
      await api(`/${name}/${id}`, { method: "DELETE" });
      await load();
    },
    [name, load]
  );

  return { items, loading, save, remove, reload: load };
}
