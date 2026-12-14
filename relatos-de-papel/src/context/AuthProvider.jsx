import { AuthContext } from "./AuthContext.js";
import { USERS } from "../data/users.js";
import { SEED_ORDERS } from "../data/orders.js";
import { usePersistentState } from "../hooks/usePersistentState.js";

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
  const [user, setUser] = usePersistentState(SESSION_KEY, null);
  const [newOrders, setNewOrders] = usePersistentState(NEW_ORDERS_KEY, []);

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
