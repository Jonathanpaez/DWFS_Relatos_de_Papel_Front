import { CartContext } from "./CartContext.js";

// PROVISIONAL: P3 lo sustituye por la versión real
export default function CartProvider({ children }) {
  const value = {
    lines: [],
    totalItems: 0,
    totalPrice: 0,
    addToCart: () => false,
    updateQuantity: () => {},
    removeFromCart: () => {},
    clearCart: () => {},
    stockOf: () => 0,
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}