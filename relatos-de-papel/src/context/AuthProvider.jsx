import { useEffect } from "react";
import { AuthContext } from "./AuthContext.js";
import { USERS } from "../data/users.js";
import { SEED_ORDERS } from "../data/orders.js";
import { usePersistentState } from "../hooks/usePersistentState.js";
import { removeStorage } from "../utils/storage.js";

// La sesión va en sessionStorage: se recupera al recargar y se borra al
// cerrar la pestaña. Los pedidos, en localStorage. La contraseña, en ningún
// sitio: toSessionUser la deja fuera a propósito (RNF-03).
const SESSION_KEY = "relatos.session.v1";
const NEW_ORDERS_KEY = "relatos.newOrders.v1";

const LOGIN_DELAY_MS = 600;

const toSessionUser = ({ id, name, email, role, phone, address, memberSince }) => ({
  id,
  name,
  email,
  role,
  phone,
  address,
  memberSince,
});

export default function AuthProvider({ children }) {
  const [user, setUser] = usePersistentState(SESSION_KEY, null, "session");
  const [newOrders, setNewOrders] = usePersistentState(NEW_ORDERS_KEY, []);

  // Efecto de montaje: la sesión se guardó en localStorage en una versión
  // anterior. Si a alguien le quedó allí, lo borramos para no tener dos
  // copias de lo mismo en el navegador.
  useEffect(() => {
    removeStorage(SESSION_KEY, "local");
  }, []);

  const login = (email, password) =>
    new Promise((resolve) => {
      setTimeout(() => {
        const normalizedEmail = email.trim().toLowerCase();
        const found = USERS.find(
          (candidate) => candidate.email === normalizedEmail && candidate.password === password
        );
        if (found) setUser(toSessionUser(found));
        resolve(Boolean(found));
      }, LOGIN_DELAY_MS);
    });

  const logout = () => setUser(null);

  const orders = user
    ? [...SEED_ORDERS, ...newOrders]
        .filter((order) => order.userEmail === user.email)
        .toSorted((a, b) => new Date(b.date) - new Date(a.date))
    : [];

  const addOrder = (order) => {
    if (!user) return;
    setNewOrders((current) => [...current, { ...order, userEmail: user.email }]);
  };

  const value = {
    user,
    isAdmin: user?.role === "admin",
    orders,
    login,
    logout,
    addOrder,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
