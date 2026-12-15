import { useEffect, useRef, useState } from "react";

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.warn(`[usePersistentState] No se pudo leer "${key}"`, error);
    return fallback;
  }
}

export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() =>
    readStorage(key, typeof initialValue === "function" ? initialValue() : initialValue)
  );

  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`[usePersistentState] No se pudo guardar "${key}"`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
