// MOCK de usuarios. No hay vista de registro: el enunciado de DWFS lo excluye,
// así que "los usuarios ya existen".
//
// Los correos y contraseñas son los que fija el manual v3 y los que usa la
// prueba de aceptación A (paso 5: ana@relatos.com / 1234). No los cambies sin
// avisar: el guion del vídeo y la corrección van con estos datos.
//
// role = "customer" (lector) o "admin" (personal de la librería).
// ⚠️ Solo para la Actividad 1: en el back-end las contraseñas irán con hash
// (RNF-03). Aquí nunca se guardan en el navegador.

export const USERS = [
  {
    id: "US-001",
    name: "Ana Torres",
    email: "ana@relatos.com",
    password: "1234",
    role: "customer",
    phone: "+593 99 123 4567",
    address: "Av. Amazonas N24-100, Quito",
    memberSince: "2025-03-14",
  },
  {
    id: "US-002",
    name: "Luis Andrade",
    email: "luis@relatos.com",
    password: "abcd",
    role: "customer",
    phone: "+593 97 456 1122",
    address: "Calle Larga 7-45, Cuenca",
    memberSince: "2026-01-09",
  },
  {
    id: "US-900",
    name: "Lucía Herrera",
    email: "admin@relatos.com",
    password: "admin123",
    role: "admin",
    phone: "+593 98 765 4321",
    address: "Relatos de Papel · Tienda física",
    memberSince: "2024-01-01",
  },
];

export const ROLE_LABELS = { customer: "Lector", admin: "Administrador" };
