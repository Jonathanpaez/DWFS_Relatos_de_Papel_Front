import { CatalogContext } from "./CatalogContext.js";
import { BOOKS } from "../data/books.js";

// TODO: 
export default function CatalogProvider({ children }) {
  const value = {
    books: BOOKS,
    auditLog: [],
    getBook: (id) => BOOKS.find((b) => b.id === id),
    addBook: () => {},
    updateBook: () => {},
    setActive: () => {},
    checkStock: () => [],
    discountStock: () => {},
  };
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}