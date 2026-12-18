import { createContext } from "react";

// Contextos del área administrativa (independientes de los de la tienda).
export const AdminAuthContext = createContext(null);
export const ToastContext = createContext(() => {});
export const SaleContext = createContext(null);
export const ThemeContext = createContext(["light", () => {}]);
