import { CatalogContext } from "./CatalogContext.js";
import { BOOKS, cover } from "../data/books.js";
import { useAuth } from "../hooks/useAuth.js";
import { usePersistentState } from "../hooks/usePersistentState.js";

const CATALOG_KEY = "relatos.catalog.v1";
const AUDIT_KEY = "relatos.auditLog.v1";

const NUMERIC_FIELDS = ["price", "stock", "year", "pages", "rating"];

function normalize(data) {
  const result = { ...data };
  NUMERIC_FIELDS.forEach((field) => {
    if (field in result) result[field] = Number(result[field]);
  });
  return result;
}

export default function CatalogProvider({ children }) {
  const { user } = useAuth();
  const [books, setBooks] = usePersistentState(CATALOG_KEY, BOOKS);
  const [auditLog, setAuditLog] = usePersistentState(AUDIT_KEY, []);

  const getBook = (id) => books.find((book) => book.id === id);

  const logChange = (action, book, fields = []) => {
    const entry = {
      id: `AU-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString(),
      action,
      bookId: book.id,
      bookTitle: book.title,
      fields,
      user: user?.email ?? user?.name ?? "anónimo",
    };
    setAuditLog((previous) => [entry, ...previous]);
  };

  const nextId = () => {
    const max = books.reduce((acc, book) => Math.max(acc, Number(book.id.slice(3)) || 0), 0);
    return `BK-${String(max + 1).padStart(4, "0")}`;
  };

  const addBook = (data) => {
    const id = nextId();
    const book = {
      active: true,
      rating: 0,
      reviews: [],
      ...normalize(data),
      id,
      coverUrl: data.coverUrl || cover(id),
    };
    setBooks((previous) => [...previous, book]);
    logChange("alta", book);
    return book;
  };

  const updateBook = (id, changes) => {
    const current = getBook(id);
    if (!current) return false;

    const normalized = normalize(changes);
    const fields = Object.keys(normalized).filter(
      (field) => field !== "id" && normalized[field] !== current[field]
    );
    if (fields.length === 0) return true;

    const patch = Object.fromEntries(fields.map((field) => [field, normalized[field]]));
    setBooks((previous) => previous.map((book) => (book.id === id ? { ...book, ...patch } : book)));
    logChange("edición", { ...current, ...patch }, fields);
    return true;
  };

  const setActive = (id, active) => {
    const current = getBook(id);
    if (!current) return false;
    if (current.active === active) return true;

    setBooks((previous) => previous.map((book) => (book.id === id ? { ...book, active } : book)));
    logChange(active ? "reactivación" : "retirada", current, ["active"]);
    return true;
  };

  const checkStock = (lines) =>
    lines
      .map((line) => {
        const book = getBook(line.bookId);
        const available = book?.active ? book.stock : 0;
        return { ...line, available };
      })
      .filter((line) => line.quantity > line.available);

  const discountStock = (lines) => {
    const sold = new Map();
    lines.forEach((line) => {
      sold.set(line.bookId, (sold.get(line.bookId) ?? 0) + line.quantity);
    });
    setBooks((previous) =>
      previous.map((book) =>
        sold.has(book.id) ? { ...book, stock: Math.max(0, book.stock - sold.get(book.id)) } : book
      )
    );
  };

  const value = {
    books,
    auditLog,
    getBook,
    addBook,
    updateBook,
    setActive,
    checkStock,
    discountStock,
  };

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}
