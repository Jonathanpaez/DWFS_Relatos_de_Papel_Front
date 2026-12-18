// Relatos de Papel — servidor único sin dependencias (Node >= 18)
//  · /api/*      API REST del área administrativa (sesiones, permisos por rol, subida de archivos)
//  · /uploads/*  portadas, fotos y adjuntos subidos desde el panel
//  · resto       la tienda React compilada (dist/), con vuelta a index.html para las rutas de React Router
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, '..', 'dist'), UP = path.join(__dirname, 'uploads'), DBF = path.join(__dirname, 'data', 'db.json');
const COLS = ['libros', 'usuarios', 'contactos', 'roles', 'reclamos', 'resenas', 'cupones'];
const UNICO = { libros: 'codigo', usuarios: 'codigo', contactos: 'codigo', roles: 'codigo', cupones: 'codigo' };
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.pdf': 'application/pdf', '.svg': 'image/svg+xml' };
const TIPOS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };

const uid = () => crypto.randomBytes(6).toString('hex');
const hash = (p, s = crypto.randomBytes(16).toString('hex')) => s + ':' + crypto.scryptSync(p, s, 32).toString('hex');
const okPass = (p, h) => { const [s, x] = (h || ':').split(':'); const y = hash(p, s).split(':')[1]; return x && x.length === y.length && crypto.timingSafeEqual(Buffer.from(x, 'hex'), Buffer.from(y, 'hex')); };
const fail = (s, m) => Object.assign(new Error(m), { status: s });
const r2 = n => Math.round(n * 100) / 100;

// ---------- Base de datos (archivo JSON) ----------
function seed() {
  const roles = [
    { id: 'r1', codigo: '01', nombre: 'Atención al cliente', modulos: ['contactos', 'ventas', 'reclamos', 'resenas'] },
    { id: 'r2', codigo: '02', nombre: 'Administrador', modulos: ['*'] },
    { id: 'r3', codigo: '03', nombre: 'Bodega', modulos: ['libros'] }];
  const u = (codigo, nombre, correo, rolId, habilitado, clave) => ({ id: uid(), codigo, nombre, correo, rolId, habilitado, foto: '', hash: hash(clave), debeCambiar: clave !== 'Admin2026!' });
  const L = (codigo, titulo, autor, editorial, precio, stock, isbn, f, pop, pos, resumen) => ({ id: uid(), codigo, titulo, autor, editorial, precio, stock, isbn, fechaEdicion: f, popularidad: pop, posicion: pos, resumen, portada: '' });
  const libros = [
    L('0456', 'Don Quijote de la Mancha', 'Miguel de Cervantes', 'Editorial 1', 18.5, 25, '9788420412146', '2015-04-23', 95, 1, 'Las aventuras de un hidalgo que enloquece leyendo libros de caballerías.'),
    L('03056', 'Viaje al centro de la Tierra', 'Julio Verne', 'Editorial 2', 14, 18, '9788491050124', '2017-06-01', 80, 2, 'Una expedición desciende por un volcán islandés hacia el interior del planeta.'),
    L('0678', 'Cien años de soledad', 'Gabriel García Márquez', 'Editorial 3', 21.9, 30, '9780307474728', '2009-03-10', 98, 3, 'La saga de los Buendía en el mítico pueblo de Macondo.')];
  const c = (codigo, nombre, correo, pais) => ({ id: uid(), codigo, nombre, correo, pais, telefono: '', direccion: '', habilitado: true, empleado: false });
  const contactos = [c('0233', 'Juan Castro', 'juan.castro@correo.com', 'Ecuador'), c('0456', 'Pedro Pérez', 'pedro.perez@correo.com', 'Ecuador'), c('0678', 'Álvaro Navarro', 'alvaro.navarro@correo.com', 'Colombia')];
  const rc = (pedido, fecha, cliente, resuelto) => ({ id: uid(), pedido, fecha, cliente, telefono: '', incidencia: '', solucion: '', resuelto, reembolsar: false, adjuntos: [] });
  const rs = (l, cliente, correo, texto, estado) => ({ id: uid(), codigo: l.codigo, titulo: l.titulo, autor: l.autor, editorial: l.editorial, isbn: l.isbn, cliente, correo, texto, estado, razon: '', revisador: '' });
  return {
    roles, libros, contactos,
    usuarios: [u('02', 'Administrador general', 'admin@relatosdepapel.com', 'r2', true, 'Admin2026!'), u('07264', 'Diego Segura', 'diego.segura@relatosdepapel.com', 'r1', true, 'Cambiar123'), u('05768', 'Juan Jiménez', 'juan.jimenez@relatosdepapel.com', 'r1', true, 'Cambiar123'), u('0412', 'Eustaquio Méndez', 'eustaquio.mendez@relatosdepapel.com', 'r1', false, 'Cambiar123')],
    reclamos: [rc('0233', '2027-01-12', 'Juan Castro', false), rc('0456', '2027-01-15', 'Pedro Pérez', true), rc('0678', '2027-01-20', 'Álvaro Navarro', false)],
    resenas: [rs(libros[0], 'Juan Castro', 'juan.castro@correo.com', 'Una obra maestra, aunque el ritmo es pausado.', 'recibida'), rs(libros[1], 'Pedro Pérez', 'pedro.perez@correo.com', 'Aventura clásica, muy entretenida.', 'aprobada'), rs(libros[2], 'Álvaro Navarro', 'alvaro.navarro@correo.com', 'Texto con lenguaje ofensivo.', 'no aprobada')],
    cupones: [
      { id: uid(), codigo: 'NAVIDADMAS', descuento: 8, usos: 80, limiteUsuario: 1, desde: '2026-12-01', hasta: '2026-12-25', habilitado: true, limTemporada: false, soloSuscritos: false, soloNuevos: false, porMonto: false, montoMin: 0, clientes: [], libros: [] },
      { id: uid(), codigo: 'DIAMAMÁMAS', descuento: 5, usos: 20, limiteUsuario: 1, desde: '2027-05-01', hasta: '2027-05-28', habilitado: true, limTemporada: false, soloSuscritos: false, soloNuevos: false, porMonto: false, montoMin: 0, clientes: [], libros: [] }],
    ventas: []
  };
}
let db;
try { db = JSON.parse(fs.readFileSync(DBF, 'utf8')); } catch { fs.mkdirSync(path.dirname(DBF), { recursive: true }); db = seed(); }
const guardar = () => { const t = DBF + '.tmp'; fs.writeFileSync(t, JSON.stringify(db, null, 2)); fs.renameSync(t, DBF); };
guardar(); fs.mkdirSync(UP, { recursive: true });

// ---------- Utilidades HTTP ----------
const json = (res, s, o) => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const leer = req => new Promise((ok, ko) => { let n = 0; const b = []; req.on('data', c => { n += c.length; if (n > 8e6) { ko(fail(413, 'Archivo demasiado grande (máx. 5 MB)')); req.destroy(); } else b.push(c); }); req.on('end', () => { try { ok(b.length ? JSON.parse(Buffer.concat(b)) : {}); } catch { ko(fail(400, 'JSON no válido')); } }); req.on('error', ko); });
const sesiones = new Map();
const modsDe = u => (db.roles.find(r => r.id === u.rolId) || { modulos: [] }).modulos;
const pub = u => ({ id: u.id, nombre: u.nombre, rol: (db.roles.find(r => r.id === u.rolId) || {}).nombre || '', modulos: modsDe(u), debeCambiar: !!u.debeCambiar, foto: u.foto });
const sinHash = ({ hash: _h, ...u }) => u;
const intentos = new Map();

async function api(req, res, [a, id]) {
  const m = req.method;
  if (a === 'login' && m === 'POST') {
    const { correo = '', clave = '' } = await leer(req), k = req.socket.remoteAddress + correo.toLowerCase(), t = intentos.get(k) || { n: 0, hasta: 0 };
    if (t.hasta > Date.now()) throw fail(429, 'Demasiados intentos. Espera un minuto.');
    const u = db.usuarios.find(x => (x.correo || '').toLowerCase() === correo.trim().toLowerCase());
    if (!u || !okPass(clave, u.hash)) { t.n++; if (t.n >= 5) { t.hasta = Date.now() + 6e4; t.n = 0; } intentos.set(k, t); throw fail(401, 'Correo o clave incorrectos'); }
    if (!u.habilitado) throw fail(403, 'Tu cuenta está deshabilitada');
    intentos.delete(k);
    const token = crypto.randomBytes(24).toString('hex'); sesiones.set(token, u.id);
    return json(res, 200, { token, user: pub(u) });
  }
  if (a === 'recuperar' && m === 'POST') { await leer(req); return json(res, 200, { ok: true }); }
  const token = (req.headers.authorization || '').slice(7), me = db.usuarios.find(x => x.id === sesiones.get(token));
  if (!me || !me.habilitado) throw fail(401, 'Sesión no válida');
  const mods = modsDe(me), can = k => mods.includes('*') || mods.includes(k);
  if (a === 'logout') { sesiones.delete(token); return json(res, 200, { ok: true }); }
  if (a === 'me') return json(res, 200, pub(me));
  if (a === 'clave' && m === 'POST') {
    const { nueva = '' } = await leer(req);
    if (nueva.length < 8) throw fail(400, 'La clave debe tener al menos 8 caracteres');
    me.hash = hash(nueva); me.debeCambiar = false; guardar(); return json(res, 200, pub(me));
  }
  if (a === 'upload' && m === 'POST') {
    const { data = '' } = await leer(req), mt = /^data:([\w/+.-]+);base64,(.+)$/s.exec(data);
    if (!mt || !TIPOS[mt[1]]) throw fail(400, 'Formato no permitido (PNG, JPG, WEBP, GIF o PDF)');
    const buf = Buffer.from(mt[2], 'base64'); if (buf.length > 5 * 1024 * 1024) throw fail(413, 'Archivo demasiado grande (máx. 5 MB)');
    const nombre = uid() + '.' + TIPOS[mt[1]]; fs.writeFileSync(path.join(UP, nombre), buf);
    return json(res, 201, { url: '/uploads/' + nombre, size: buf.length });
  }
  if (a === 'ventas') {
    if (m === 'GET') return json(res, 200, db.ventas);
    if (m !== 'POST') throw fail(405, 'Método no permitido');
    if (!can('ventas')) throw fail(403, 'No tienes permiso para este módulo');
    const b = await leer(req), cli = db.contactos.find(x => x.id === b.clienteId);
    if (!cli) throw fail(400, 'Selecciona un cliente');
    if (!/^\d{10,13}$/.test(b.ci || '')) throw fail(400, 'CI no válida (10 a 13 dígitos)');
    if (!Array.isArray(b.items) || !b.items.length) throw fail(400, 'Añade al menos un libro');
    const items = b.items.map(i => { const l = db.libros.find(x => x.id === i.id), c = Math.floor(+i.cant); if (!l || !(c > 0)) throw fail(400, 'Línea de venta no válida'); if (l.stock < c) throw fail(409, `Stock insuficiente de «${l.titulo}» (quedan ${l.stock})`); return { l, c }; });
    items.forEach(({ l, c }) => { l.stock -= c; });
    const subtotal = r2(items.reduce((s, { l, c }) => s + l.precio * c, 0)), iva = r2(subtotal * 0.15);
    const v = { id: uid(), numero: String(db.ventas.length + 1).padStart(6, '0'), fecha: new Date().toISOString(), clienteId: cli.id, cliente: cli.nombre, ci: b.ci, vendedor: me.nombre, items: items.map(({ l, c }) => ({ id: l.id, codigo: l.codigo, titulo: l.titulo, pvp: l.precio, cant: c })), subtotal, iva, total: r2(subtotal + iva) };
    db.ventas.push(v); guardar(); return json(res, 201, v);
  }
  if (!COLS.includes(a)) throw fail(404, 'Recurso no encontrado');
  if (m === 'GET') return json(res, 200, a === 'usuarios' ? db.usuarios.map(sinHash) : db[a]);
  if (!can(a)) throw fail(403, 'No tienes permiso para este módulo');
  const lista = db[a];
  if (m === 'DELETE') {
    const i = lista.findIndex(x => x.id === id); if (i < 0) throw fail(404, 'No existe el registro');
    if (a === 'usuarios' && id === me.id) throw fail(409, 'No puedes eliminar tu propia cuenta');
    lista.splice(i, 1); guardar(); return json(res, 200, { ok: true });
  }
  if (m !== 'POST' && m !== 'PUT') throw fail(405, 'Método no permitido');
  const b = await leer(req); delete b.hash; delete b.debeCambiar;
  const prev = m === 'PUT' ? lista.find(x => x.id === id) : null;
  if (m === 'PUT' && !prev) throw fail(404, 'No existe el registro');
  const k = UNICO[a];
  if (k && !String(b[k] || '').trim()) throw fail(400, 'El código es obligatorio');
  if (k && lista.some(x => x[k] === b[k] && x.id !== id)) throw fail(409, `Ya existe un registro con el código ${b[k]}`);
  if (a === 'cupones') b.codigo = String(b.codigo).trim().toUpperCase();
  if (a === 'usuarios') {
    if (!/^\S+@\S+\.\S+$/.test(b.correo || '')) throw fail(400, 'Correo no válido');
    if (db.usuarios.some(x => x.correo.toLowerCase() === b.correo.toLowerCase() && x.id !== id)) throw fail(409, 'Ese correo ya está registrado');
    if (!prev && !b.clave) throw fail(400, 'La clave temporal es obligatoria');
    if (b.clave) { if (b.clave.length < 8) throw fail(400, 'La clave debe tener al menos 8 caracteres'); b.hash = hash(b.clave); b.debeCambiar = true; }
    delete b.clave;
    if (prev && prev.id === me.id && b.habilitado === false) throw fail(409, 'No puedes deshabilitar tu propia cuenta');
  }
  if (a === 'libros') { ['precio', 'stock'].forEach(f => { if (!(+b[f] >= 0)) throw fail(400, `${f} no válido`); b[f] = +b[f]; }); }
  const rec = prev ? Object.assign(prev, b, { id }) : { id: uid(), ...b };
  if (!prev) lista.push(rec);
  guardar(); return json(res, prev ? 200 : 201, a === 'usuarios' ? sinHash(rec) : rec);
}

function enviar(res, f, cache) {
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': cache });
  fs.createReadStream(f).pipe(res);
}
const esArchivo = f => fs.existsSync(f) && fs.statSync(f).isFile();
function estatico(req, res, p) {
  const sube = p.startsWith('/uploads/'), base = sube ? UP : PUB, rel = sube ? p.slice(9) : p.slice(1);
  let f;
  try { f = path.normalize(path.join(base, decodeURIComponent(rel))); } catch { res.writeHead(400); return res.end('Ruta no válida'); }
  if (!f.startsWith(base + path.sep) && f !== base) { res.writeHead(404); return res.end('No encontrado'); }
  if (esArchivo(f)) return enviar(res, f, p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  // Archivo que no existe: un adjunto o un recurso con extensión da 404; cualquier otra ruta es de React Router.
  if (sube || path.extname(p)) { res.writeHead(404); return res.end('No encontrado'); }
  const index = path.join(PUB, 'index.html');
  if (!esArchivo(index)) { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Falta compilar la tienda: ejecuta «npm run build» y vuelve a iniciar el servidor.'); }
  enviar(res, index, 'no-cache');
}

http.createServer(async (req, res) => {
  try {
    const p = new URL(req.url, 'http://x').pathname;
    if (p.startsWith('/api/')) await api(req, res, p.slice(5).split('/').filter(Boolean)); else estatico(req, res, p);
  } catch (e) { if (!e.status) console.error(e); if (!res.headersSent) json(res, e.status || 500, { error: e.status ? e.message : 'Error interno del servidor' }); }
}).listen(PORT, () => console.log(process.env.RP_DEV
  ? `API del panel → http://localhost:${PORT}/api  (Vite la reenvía desde http://localhost:5173)`
  : `Relatos de Papel → http://localhost:${PORT}  (tienda)  ·  http://localhost:${PORT}/admin  (administración)`));
