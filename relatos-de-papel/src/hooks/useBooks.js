import { useEffect, useState } from "react";
import { useCatalog } from "./useCatalog.js";

const SIMULATED_LATENCY_MS = 600;

export function useBooks() {
  const { books } = useCatalog();
  const [loading, setLoading] = useState(true);
  const [error] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), SIMULATED_LATENCY_MS);
    return () => clearTimeout(timer);
  }, []);

  return { books: loading ? [] : books, loading, error };
}
