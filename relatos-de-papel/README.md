# Relatos de Papel · aplicación React + Node

Un solo proyecto con dos partes:

- **Tienda en línea** (proyecto principal): React 19 + React Router 7 + Vite, en `src/`.
- **Área administrativa** (antes el proyecto `relatos-admin`): integrada en `src/admin/` y servida en **`/admin`**.
  Usa la API REST de `server/server.js` (Node sin dependencias), con acceso del personal y permisos por rol.

Las normas del equipo, el reparto del trabajo y la regla de integración en `main` están en el [README principal](../README.md).

## Ejecutar

Necesitas Node.js 20.19 o superior (`node -v`). En Linux Mint instala uno actual con [nvm](https://github.com/nvm-sh/nvm) (`nvm install --lts`).

```bash
npm install
npm run dev      # tienda en http://localhost:5173 · panel en http://localhost:5173/admin
```

`npm run dev` arranca a la vez Vite (5173) y la API del panel (3000); Vite reenvía `/api` y `/uploads` al servidor Node.
Ctrl+C detiene los dos. Si prefieres dos terminales: `npm run dev:api` y `npm run dev:front`.

### Producción (un único servidor)

```bash
npm run build    # genera dist/
npm start        # http://localhost:3000 (tienda) y http://localhost:3000/admin (panel)
                 # otro puerto: PORT=8080 npm start
```

`server/server.js` sirve la tienda compilada, la API del panel y los archivos subidos desde el mismo puerto,
y devuelve `index.html` para las rutas de React Router (recargar `/admin/libros` o `/books/123` funciona).

| Script | Para qué |
|---|---|
| `npm run dev` | Tienda + API en desarrollo, con recarga en caliente |
| `npm run build` | Versión de producción de la tienda y el panel en `dist/` |
| `npm start` | Servidor único de producción (Node) |
| `npm run lint` | Revisa el código con Oxlint |

## Cuentas de prueba

Tienda (`/login`): `ana@relatos.com / 1234` (lectora) · `admin@relatos.com / admin123` (administrador).

Personal del panel (`/admin/login`):

| Correo | Clave | Rol |
|---|---|---|
| admin@relatosdepapel.com | Admin2026! | Administrador (todos los módulos) |
| diego.segura@relatosdepapel.com | Cambiar123 | Atención al cliente (pide cambiar la clave al entrar) |
| juan.jimenez@relatosdepapel.com | Cambiar123 | Atención al cliente |
| eustaquio.mendez@relatosdepapel.com | Cambiar123 | Atención al cliente (deshabilitado) |

## Cómo se llega al panel

- En la tienda, al iniciar sesión como administrador aparece **Administración** en el menú superior.
- Para todo el personal hay un enlace **Acceso del personal** en el pie de página.
- Desde el panel, **← Tienda** vuelve a la tienda.

El panel pide su propio acceso porque sus cuentas, claves (con hash) y permisos viven en el servidor;
la sesión de la tienda sigue siendo simulada en el navegador.

## Estructura

```
index.html, vite.config.js     Vite (con proxy /api y /uploads en desarrollo)
src/                           tienda (vistas, componentes, contextos, hooks)
src/admin/                     área administrativa
  AdminApp.jsx                 rutas /admin/*, menú de administración, resumen
  views/                       Crud (módulo genérico), Ventas, Access (acceso, clave)
  components/                  ui.jsx (modal, formulario, buscador…), modals.jsx
  modules.jsx                  configuración de cada módulo (Libros, Clientes, Roles, Cupones…)
  providers.jsx, hooks.js      sesión del personal, avisos, venta, tema claro/oscuro
  api.js                       llamadas a /api
  admin.css                    estilos del panel, todos bajo .rp-admin (no tocan la tienda)
server/server.js               API + archivos subidos + tienda compilada
server/data/db.json            base de datos del panel (se crea sola; no se sube a git)
server/uploads/                portadas, fotos y adjuntos (no se suben a git)
scripts/dev.js                 arranca Vite y la API a la vez
```

## Módulos del panel

| Ruta | Qué hace |
|---|---|
| `/admin` | Resumen con accesos según el rol |
| `/admin/libros` | CRUD, búsqueda por autor/título, portada |
| `/admin/ventas` | Venta en mostrador con IVA 15 % (descuenta stock) |
| `/admin/contactos` | Clientes; «Seleccionar» abre una venta con ese cliente |
| `/admin/roles` | Roles y módulos permitidos |
| `/admin/cupones` | Cupones, asignar clientes y libros, exportar CSV |
| `/admin/usuarios` | Personal del sistema |
| `/admin/reclamos` | Incidencias con adjuntos |
| `/admin/resenas` | Aprobación de reseñas |

## Despliegue

El panel necesita el servidor Node (API y archivos en disco), así que el proyecto completo se despliega en un
servicio que ejecute Node de forma continua (Render, Railway, un VPS…): comando de compilación `npm install && npm run build`,
comando de inicio `npm start`. En Vercel (`vercel.json`) solo funciona la tienda: `/admin` cargará, pero sin API no podrá iniciar sesión.

Antes de producción: HTTPS delante (nginx/Caddy), cambia las claves de ejemplo y, si crece el volumen, sustituye
`db.json` por MySQL/PostgreSQL (toda la lógica de datos está en `server/server.js`).
