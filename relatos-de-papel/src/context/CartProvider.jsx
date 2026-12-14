import { useState } from "react";
import { CartContext } from "./CartContext.js";
import { BOOKS } from "../data/books.js";

export default function CartProvider({ children }) {
  const [lines, setLines] = useState([]);

  const addToCart = (book, quantity = 1) => {
    if (
      !book?.id ||
      book.active === false ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return false;
    }

    const currentQuantity =
      lines.find((line) => line.book.id === book.id)?.quantity ?? 0;
    if (currentQuantity + quantity > (book.stock ?? 0)) return false;

    setLines((currentLines) => {
      const existingLine = currentLines.find((line) => line.book.id === book.id);
      if (existingLine) {
        return currentLines.map((line) =>
          line.book.id === book.id
            ? { ...line, quantity: line.quantity + quantity }
            : line
        );
      }
      return [...currentLines, { book, quantity }];
    });

    return true;
  };

  const updateQuantity = (bookId, quantity) => {
    const line = lines.find((item) => item.book.id === bookId);
    if (
      !line ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > (line.book.stock ?? 0)
    ) {
      return false;
    }

    setLines((currentLines) =>
      currentLines.map((item) =>
        item.book.id === bookId ? { ...item, quantity } : item
      )
    );
    return true;
  };

  const removeFromCart = (bookId) => {
    setLines((currentLines) =>
      currentLines.filter((line) => line.book.id !== bookId)
    );
  };

  const stockOf = (bookId) => {
    const line = lines.find((item) => item.book.id === bookId);
    const book = line?.book ?? BOOKS.find((item) => item.id === bookId);
    if (!book || book.active === false) return 0;
    return Math.max(0, (book.stock ?? 0) - (line?.quantity ?? 0));
  };

  const value = {
    lines,
    totalItems: lines.reduce((total, line) => total + line.quantity, 0),
    totalPrice: lines.reduce(
      (total, line) => total + line.book.price * line.quantity,
      0
    ),
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart: () => setLines([]),
    stockOf,
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}