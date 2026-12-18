# Relatos de Papel · Área administrativa

Aplicación full stack del área administrativa, construida a partir del modelo de Penpot
(`Nuevo_Archivo_1_7_.penpot`): 9 pantallas, 6 ventanas de formulario y 5 diálogos de confirmación.

- **Front-end:** HTML + CSS3 + JavaScript con **React 18 y Hooks** (sin paso de compilación, vía `htm`).
- **Back-end:** Node.js sin dependencias (API REST, sesiones, permisos por rol, subida de archivos).
- **Datos:** archivo `data/db.json` (se crea solo con datos de ejemplo del modelo).
- **Sin internet:** React y htm van incluidos en `public/vendor/`.

## Ejecutar (Linux Mint)

Necesitas Node.js 18 o superior (`node -v`). El Node de los repositorios de Mint suele ser antiguo; instala uno actual con
[nvm](https://github.com/nvm-sh/nvm) (`nvm install --lts`).

    cd relatos-admin
    node server.js            # o: npm start
    # abre http://localhost:3000   (otro puerto: PORT=8080 node server.js)

No hay `npm install`: no existen dependencias.

## Cuentas de prueba

| Correo | Clave | Rol |
|---|---|---|
| admin@relatosdepapel.com | Admin2026! | Administrador (todo) |
| diego.segura@relatosdepapel.com | Cambiar123 | Atención al cliente (pide cambiar la clave al entrar) |
| juan.jimenez@relatosdepapel.com | Cambiar123 | Atención al cliente |
| eustaquio.mendez@relatosdepapel.com | Cambiar123 | Atención al cliente (deshabilitado) |

Cambia la clave del administrador antes de usarlo fuera de pruebas.

## Del modelo Penpot al código

| Pantalla del modelo | Ruta | Qué hace |
|---|---|---|
| Login Administrador / PrevioSalir | `#/login` | Acceso del personal, recuperar contraseña, confirmar cierre de sesión |
| Administracion | `#/` | Panel con accesos rápidos (según permisos del rol) |
| Libros + Libro + Imagen de Portada + Previo Borrar Libro | `#/libros` | CRUD, búsqueda por Todo/Autor/Título, ver y cambiar portada |
| Ventas en Mostrador | `#/ventas` | Cliente, CI, libros, resumen con IVA 15 %, pagar (descuenta stock) |
| Gestión de Contactos + Contactos | `#/contactos` | CRUD de clientes; «Seleccionar» abre una venta con ese cliente |
| Gestión Roles + Roles | `#/roles` | CRUD de roles |
| Manejo de Cupones + Cupón + Acciones + Búsquedas | `#/cupones` | CRUD, filtros Activos/Vencidos, asignar clientes y libros, exportar CSV |
| Gestión de Usuarios (Personal) + Usuario | `#/usuarios` | CRUD del personal, foto, habilitar/deshabilitar |
| Registro de Reclamos + Archivos adjuntos | `#/reclamos` | Detalle, resuelto/reembolsar, adjuntos con arrastrar y soltar |
| Aprobación de Reseñas | `#/resenas` | Revisión: aprobar o rechazar con razón obligatoria |

## Hooks usados

`useState`, `useEffect`, `useReducer` (venta y notificaciones), `useContext` (sesión, avisos, venta),
`useMemo`, `useCallback`, `useRef` (foco y archivos), `useId` (etiquetas accesibles),
`useSyncExternalStore` (router por hash), `useDeferredValue` (búsqueda fluida) y los hooks propios
`useTheme`, `useRoute` y `useCollection`.

## Estructura

    server.js             API + archivos estáticos
    public/index.html     página base (aplica el tema antes de pintar)
    public/css/app.css    estilos CSS3, variables para modo claro y oscuro
    public/js/app.js      componentes y hooks
    public/vendor/        React, ReactDOM y htm (copias locales)
    data/db.json          base de datos (se genera sola)
    uploads/              portadas, fotos y adjuntos

## Ajustes sobre el modelo

- Usuarios: campo **Correo de acceso** (el login pide correo y el modelo no lo traía).
- Roles: casillas de **Módulos permitidos** para que el rol limite el menú y la API.
- Cupones: campos **Límite por usuario** y **Monto mínimo** (la tabla y la casilla del modelo los exigen).
- Reclamos: botón **Nuevo** (el modelo solo permitía editar los existentes).
- Pantalla de acceso: «Ingresar» y «Crear cuenta» quedan inactivas (pertenecen a la tienda).

## Antes de producción

Sirve detrás de HTTPS (nginx/Caddy), cambia las claves de ejemplo y, si crece el volumen, sustituye `db.json`
por MySQL/PostgreSQL: toda la lógica de datos está en `server.js`.
