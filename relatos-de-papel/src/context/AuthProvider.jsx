import { AuthContext } from "./AuthContext.js";

// TODO: provisional
export default function AuthProvider({ children }) {
  const value = {
    user: null,
    isAdmin: false,
    orders: [],
    login: () => false,
    logout: () => {},
    addOrder: () => {},
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}