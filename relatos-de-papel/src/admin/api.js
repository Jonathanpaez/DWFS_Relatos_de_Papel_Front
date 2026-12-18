// Capa de API del área administrativa. Habla con server/server.js (/api/*).
// El token del personal va en sessionStorage, separado de la sesión de la tienda.

const TOKEN_KEY = "rp-token";
export const SESSION_EXPIRED = "rp-admin:sesion-caducada";

let token = sessionStorage.getItem(TOKEN_KEY) || "";

export const getToken = () => token;

export const setToken = (value) => {
  token = value;
  if (value) sessionStorage.setItem(TOKEN_KEY, value);
  else sessionStorage.removeItem(TOKEN_KEY);
};

export async function api(path, { method = "GET", body } = {}) {
  const response = await fetch("/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && token) {
    // Sesión caducada (p. ej. se reinició el servidor): AuthProvider escucha este aviso y vuelve al acceso.
    setToken("");
    window.dispatchEvent(new Event(SESSION_EXPIRED));
  }
  if (!response.ok) {
    if (!data.error && (response.status === 404 || response.status >= 500)) throw new Error("No hay conexión con el servidor del panel (¿está en marcha?)");
    throw new Error(data.error || "Error " + response.status);
  }
  return data;
}

export const upload = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      api("/upload", { method: "POST", body: { nombre: file.name, data: reader.result } }).then(
        (result) => resolve({ ...result, nombre: file.name }),
        reject
      );
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
