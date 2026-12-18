/* Relatos de Papel · Administración — React 18 + hooks (sin paso de compilación, vía htm) */
(() => {
'use strict';
const { useState, useEffect, useReducer, useContext, useMemo, useCallback, useRef, useId, useSyncExternalStore, useDeferredValue, createContext } = React;
const html = htm.bind(React.createElement);

/* ───────── Utilidades ───────── */
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const money = n => '$ ' + Number(n || 0).toFixed(2);
const fdate = s => (s ? s.split('-').reverse().join('/') : '');
const hoy = () => new Date().toISOString().slice(0, 10);
const kb = n => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
const csv = (name, head, rows) => {
  const q = v => { let s = String(v ?? ''); if (/^[=+@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ───────── Capa de API ───────── */
let TOKEN = sessionStorage.getItem('rp-token') || '';
const setToken = t => { TOKEN = t; t ? sessionStorage.setItem('rp-token', t) : sessionStorage.removeItem('rp-token'); };
async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(TOKEN && { Authorization: 'Bearer ' + TOKEN }) }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && TOKEN) { setToken(''); location.hash = '/login'; location.reload(); }
  if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
  return j;
}
const upload = f => new Promise((ok, ko) => {
  const r = new FileReader();
  r.onload = () => api('/upload', { method: 'POST', body: { nombre: f.name, data: r.result } }).then(x => ok({ ...x, nombre: f.name }), ko);
  r.onerror = () => ko(new Error('No se pudo leer el archivo'));
  r.readAsDataURL(f);
});

/* ───────── Contextos y hooks propios ───────── */
const AuthCtx = createContext(), ToastCtx = createContext(), SaleCtx = createContext();
const useAuth = () => useContext(AuthCtx), useToast = () => useContext(ToastCtx);

// Router por hash con useSyncExternalStore
const subscribe = cb => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
const useRoute = () => useSyncExternalStore(subscribe, () => location.hash.replace(/^#\/?/, ''));
const go = p => { location.hash = '/' + p; };

// Tema claro/oscuro persistente
function useTheme() {
  const [t, setT] = useState(document.documentElement.dataset.theme || 'light');
  useEffect(() => { document.documentElement.dataset.theme = t; localStorage.setItem('rp-tema', t); }, [t]);
  return [t, useCallback(() => setT(x => (x === 'dark' ? 'light' : 'dark')), [])];
}

// Colección REST: carga, guarda y elimina (useState + useEffect + useCallback)
function useCollection(name) {
  const [items, setItems] = useState([]), [loading, setLoading] = useState(!!name), toast = useToast();
  const load = useCallback(async () => {
    if (!name) return;
    try { setItems(await api('/' + name)); } catch (e) { toast(e.message, 'err'); } finally { setLoading(false); }
  }, [name, toast]);
  useEffect(() => { load(); }, [load]);
  const save = useCallback(async rec => { const r = rec.id ? await api(`/${name}/${rec.id}`, { method: 'PUT', body: rec }) : await api('/' + name, { method: 'POST', body: rec }); await load(); return r; }, [name, load]);
  const remove = useCallback(async id => { await api(`/${name}/${id}`, { method: 'DELETE' }); await load(); }, [name, load]);
  return { items, loading, save, remove, reload: load };
}

/* ───────── Proveedores ───────── */
function ToastProvider({ children }) {
  const [list, dispatch] = useReducer((s, a) => (a.t === 'add' ? [...s, a.x] : s.filter(x => x.id !== a.id)), []);
  const push = useCallback((msg, kind = 'ok') => { const id = Math.random(); dispatch({ t: 'add', x: { id, msg, kind } }); setTimeout(() => dispatch({ t: 'del', id }), 4200); }, []);
  return html`<${ToastCtx.Provider} value=${push}>${children}<div className="toasts" role="status" aria-live="polite">${list.map(x => html`<div key=${x.id} className=${'toast ' + x.kind}>${x.msg}</div>`)}</div><//>`;
}
function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [ready, setReady] = useState(!TOKEN);
  useEffect(() => { if (TOKEN) api('/me').then(setUser).catch(() => setToken('')).finally(() => setReady(true)); }, []);
  const login = useCallback(async (correo, clave) => { const r = await api('/login', { method: 'POST', body: { correo, clave } }); setToken(r.token); setUser(r.user); }, []);
  const logout = useCallback(async () => { try { await api('/logout', { method: 'POST' }); } catch {} setToken(''); setUser(null); }, []);
  const can = useCallback(k => !!user && (user.modulos.includes('*') || user.modulos.includes(k)), [user]);
  const value = useMemo(() => ({ user, setUser, login, logout, can, ready }), [user, login, logout, can, ready]);
  return html`<${AuthCtx.Provider} value=${value}>${children}<//>`;
}
const saleInit = { cliente: null, ci: '0000000000', lineas: [] };
function saleReducer(s, a) {
  switch (a.t) {
    case 'cliente': return { ...s, cliente: a.c };
    case 'ci': return { ...s, ci: a.v };
    case 'add': return s.lineas.some(l => l.id === a.id) ? { ...s, lineas: s.lineas.map(l => (l.id === a.id ? { ...l, cant: l.cant + 1 } : l)) } : { ...s, lineas: [...s.lineas, { id: a.id, cant: 1 }] };
    case 'cant': return { ...s, lineas: s.lineas.map(l => (l.id === a.id ? { ...l, cant: a.v } : l)) };
    case 'del': return { ...s, lineas: s.lineas.filter(l => l.id !== a.id) };
    case 'reset': return saleInit;
    default: return s;
  }
}
const SaleProvider = ({ children }) => html`<${SaleCtx.Provider} value=${useReducer(saleReducer, saleInit)}>${children}<//>`;

/* ───────── Componentes base ───────── */
function ThemeToggle() {
  const [t, toggle] = useTheme();
  return html`<button className="btn sec icon" onClick=${toggle} aria-label=${t === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title=${t === 'dark' ? 'Modo claro' : 'Modo oscuro'}>${t === 'dark' ? '☀' : '☾'}</button>`;
}
function Modal({ title, sub, onClose, size = '', children }) {
  const ref = useRef(), id = useId(), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement, el = ref.current;
    (el.querySelector('input:not([type=hidden]),select,textarea,.btn.pri') || el).focus();
    const key = e => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('input,select,textarea,button,a[href]')].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); };
  }, []);
  return html`<div className="overlay" onMouseDown=${e => e.target === e.currentTarget && onClose()}>
    <div className=${'modal ' + size} role="dialog" aria-modal="true" aria-labelledby=${id} ref=${ref} tabIndex="-1">
      <header><div><h2 id=${id}>${title}</h2>${sub && html`<p className="muted">${sub}</p>`}</div><button type="button" className="btn ghost sm" onClick=${onClose}>Cerrar ×</button></header>
      ${children}
    </div></div>`;
}
const Confirm = ({ title, text, yes = 'Sí, eliminar', no = 'No, cancelar', onYes, onNo }) => html`
  <${Modal} title=${title} onClose=${onNo} size="sm"><p className="muted">${text}</p>
  <div className="foot"><button className="btn sec" onClick=${onNo}>${no}</button><button className="btn pri" onClick=${onYes}>${yes}</button></div><//>`;

function FileInput({ id, value, onChange, accept }) {
  const ref = useRef(), [busy, setBusy] = useState(false), toast = useToast();
  const pick = async e => { const f = e.target.files[0]; if (!f) return; setBusy(true); try { onChange((await upload(f)).url); } catch (x) { toast(x.message, 'err'); } finally { setBusy(false); e.target.value = ''; } };
  return html`<div className="file"><input ref=${ref} id=${id} type="file" hidden accept=${accept} onChange=${pick}/>
    <button type="button" className="btn tonal sm" onClick=${() => ref.current.click()} disabled=${busy}>Seleccionar archivo</button>
    <span className="muted">${busy ? 'Subiendo…' : value ? value.split('/').pop() : 'Sin archivos seleccionados'}</span></div>`;
}
const validate = (fs, v) => {
  const e = {};
  fs.forEach(f => {
    if (f.show && !f.show(v) || f.ro) return;
    const x = v[f.k];
    if (f.req && (x === undefined || x === null || x === '')) e[f.k] = 'Campo obligatorio';
    else if (x !== undefined && x !== null && x !== '') {
      if (f.t === 'email' && !/^\S+@\S+\.\S+$/.test(x)) e[f.k] = 'Escribe un correo válido';
      if (f.t === 'number' && (isNaN(x) || +x < (f.min ?? 0) || (f.max != null && +x > f.max))) e[f.k] = `Debe ser un número entre ${f.min ?? 0} y ${f.max ?? '∞'}`;
    }
  });
  return e;
};
function Field({ f, v, set, err }) {
  const id = useId(), val = v[f.k] ?? (f.t === 'check' || f.t === 'switch' ? false : f.t === 'checks' ? [] : ''), dis = !!f.ro;
  const on = e => set(f.k, f.t === 'number' && e.target.value !== '' ? e.target.valueAsNumber : e.target.value);
  let c;
  if (f.t === 'switch') return html`<div className="fld"><label className="sw"><input type="checkbox" role="switch" checked=${val} onChange=${e => set(f.k, e.target.checked)}/><i/>${f.l}</label></div>`;
  if (f.t === 'check') return html`<div className="fld"><label className="opt"><input type="checkbox" checked=${val} onChange=${e => set(f.k, e.target.checked)}/>${f.l}</label></div>`;
  if (f.t === 'textarea') c = html`<textarea id=${id} value=${val} disabled=${dis} onChange=${on}/>`;
  else if (f.t === 'select') c = html`<select id=${id} value=${val} onChange=${on}><option value="">Seleccionar…</option>${f.opts.map(o => html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>`)}</select>`;
  else if (f.t === 'file') c = html`<${FileInput} id=${id} value=${val} accept=${f.accept} onChange=${u => set(f.k, u)}/>`;
  else if (f.t === 'radio') c = html`<div className="group row" role="radiogroup">${f.opts.map(o => html`<label key=${o[0]} className="opt"><input type="radio" name=${f.k} checked=${val === o[0]} onChange=${() => set(f.k, o[0])}/>${o[1]}</label>`)}</div>`;
  else if (f.t === 'checks') c = html`<div className="group">${f.opts.map(o => html`<label key=${o[0]} className="opt"><input type="checkbox" checked=${val.includes(o[0])} onChange=${e => set(f.k, e.target.checked ? [...val, o[0]] : val.filter(x => x !== o[0]))}/>${o[1]}</label>`)}</div>`;
  else c = html`<input id=${id} type=${f.t || 'text'} step=${f.step} min=${f.t === 'number' ? f.min ?? 0 : undefined} value=${val} disabled=${dis} autoComplete=${f.t === 'password' ? 'new-password' : 'off'} onChange=${on}/>`;
  const help = typeof f.help === 'function' ? f.help(v) : f.help;
  return html`<div className=${'fld' + (f.w === 1 ? ' half' : '')}>
    ${f.t === 'radio' || f.t === 'checks' ? html`<span className="lbl">${f.l}</span>` : html`<label htmlFor=${id}>${f.l}${f.req ? ' *' : ''}</label>`}
    ${c}${help && html`<small>${help}</small>`}${err && html`<small className="err" role="alert">${err}</small>`}</div>`;
}
function Form({ fields, init, onSubmit, label, check }) {
  const [v, setV] = useState(init), [err, setErr] = useState({}), [busy, setBusy] = useState(false);
  useEffect(() => { setV(init); setErr({}); }, [init]);
  const set = useCallback((k, x) => setV(p => ({ ...p, [k]: x })), []);
  const submit = async e => {
    e.preventDefault();
    const er = { ...validate(fields, v), ...(check ? check(v) : {}) };
    setErr(er); if (Object.keys(er).length) return;
    setBusy(true); try { await onSubmit(v); } catch (x) { setErr({ _: x.message }); } finally { setBusy(false); }
  };
  return html`<form onSubmit=${submit} noValidate className="grid">
    ${fields.filter(f => !f.show || f.show(v)).map(f => html`<${Field} key=${f.k} f=${f} v=${v} set=${set} err=${err[f.k]}/>`)}
    ${err._ && html`<p className="err" role="alert">${err._}</p>`}
    <div className="fld"><button className="btn pri full" disabled=${busy}>${busy ? 'Guardando…' : label}</button></div></form>`;
}
const Bar = ({ q, setQ, fk, setFk, filters, ph }) => html`<div className="bar">
  <label className="search"><span className="sr">Buscar</span><input type="search" placeholder=${ph || 'Buscar…'} value=${q} onChange=${e => setQ(e.target.value)}/></label>
  <div className="chips" role="group" aria-label="Filtrar por">${[['*', 'Todo'], ...filters].map(([k, l]) => html`<button key=${k} type="button" aria-pressed=${fk === k} className=${'chip' + (fk === k ? ' on' : '')} onClick=${() => setFk(k)}>${l}</button>`)}</div></div>`;
const Head = ({ crumb, title, sub, children }) => html`<div>
  <div className="crumbs"><a href="#/">Administración</a><span aria-hidden="true">/</span><b>${crumb}</b></div>
  <div className="head"><div><h1>${title}</h1><p className="muted">${sub}</p></div>
  <div className="acts">${children}<button className="btn sec" onClick=${() => go('')}>Cerrar ×</button></div></div></div>`;
const Tag = ({ k, children }) => html`<span className=${'tag ' + k}>${children}</span>`;

/* Selector múltiple/simple (asignar clientes y libros, añadir libros a la venta) */
function Picker({ title, sub, items, cols, nameKey, filters, ph, selected = [], onSave, onClose, single, label }) {
  const [sel, setSel] = useState(selected), [q, setQ] = useState(''), [fk, setFk] = useState('*'), dq = useDeferredValue(q);
  const rows = useMemo(() => { const t = norm(dq); return items.filter(r => !t || (fk === '*' ? cols.map(c => c[0]) : [fk]).some(k => norm(r[k]).includes(t))); }, [items, dq, fk, cols]);
  const toggle = id => (single ? onSave(id) : setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])));
  return html`<${Modal} title=${title} sub=${sub} onClose=${onClose} size="lg">
    <${Bar} q=${q} setQ=${setQ} fk=${fk} setFk=${setFk} filters=${filters} ph=${ph}/>
    <div className="tw"><table><thead><tr>${cols.map(c => html`<th key=${c[0]}>${c[1]}</th>`)}<th/></tr></thead><tbody>
      ${rows.map(r => html`<tr key=${r.id} onClick=${() => toggle(r.id)}>${cols.map(c => html`<td key=${c[0]}>${c[2] ? c[2](r) : r[c[0]]}</td>`)}
        <td className="act"><button className=${'btn sm ' + (sel.includes(r.id) ? 'pri' : 'sec')}>${single ? 'Añadir' : sel.includes(r.id) ? 'Seleccionado' : 'Seleccionar'}</button></td></tr>`)}
    </tbody></table>${!rows.length && html`<p className="empty muted">Sin resultados</p>`}</div>
    ${!single && html`<div className="chips" style=${{ margin: '16px 0' }}><b>Seleccionados (${sel.length})</b>
      ${sel.map(id => { const r = items.find(x => x.id === id); return r && html`<button key=${id} className="chip on" onClick=${() => toggle(id)}>${r[nameKey]} ×</button>`; })}</div>
      <div className="foot"><button className="btn pri" onClick=${() => onSave(sel)}>${label}</button></div>`}<//>`;
}

/* ───────── Modales específicos ───────── */
function PortadaModal({ rec, close, save }) {
  const [url, setUrl] = useState(rec.portada || ''), toast = useToast();
  const guardar = async () => { if (url !== (rec.portada || '')) { try { await save({ ...rec, portada: url.trim() }); toast('Portada actualizada'); } catch (e) { toast(e.message, 'err'); } } };
  return html`<${Modal} title="Portada del libro" sub=${rec.titulo} onClose=${close} size="sm">
    <div className="cover">${url ? html`<img src=${url} alt=${'Portada de ' + rec.titulo} onError=${e => { e.target.style.display = 'none'; }}/>` : 'Carátula'}</div>
    <div className="fld"><label htmlFor="pdir">Dirección</label><input id="pdir" placeholder="Ruta o URL de la imagen" value=${url} onChange=${e => setUrl(e.target.value)} onBlur=${guardar}/></div><//>`;
}
function AdjuntosModal({ rec, close, save }) {
  const toast = useToast(), ref = useRef(), [over, setOver] = useState(false), [busy, setBusy] = useState(false), files = rec.adjuntos || [];
  const add = async list => {
    setBusy(true);
    try { const nuevos = []; for (const f of list) nuevos.push(await upload(f)); await save({ ...rec, adjuntos: [...files, ...nuevos.map(n => ({ nombre: n.nombre, url: n.url, size: n.size }))] }); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return html`<${Modal} title="Archivos adjuntos" sub="Evidencias enviadas con el reclamo." onClose=${close}>
    <div className=${'drop' + (over ? ' on' : '')} onDragOver=${e => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${e => { e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}>
      <b>Arrastra archivos aquí</b><span className="muted">o</span>
      <input ref=${ref} type="file" hidden multiple accept="image/*,.pdf" onChange=${e => { add([...e.target.files]); e.target.value = ''; }}/>
      <button className="btn tonal sm" onClick=${() => ref.current.click()} disabled=${busy}>${busy ? 'Subiendo…' : 'Seleccionar archivo'}</button></div>
    <div className="files">${files.map((f, i) => html`<div className="fl" key=${f.url}>
      ${/\.pdf$/.test(f.url) ? html`<span className="th">PDF</span>` : html`<img src=${f.url} alt=""/>`}
      <div><a href=${f.url} target="_blank" rel="noopener">${f.nombre}</a><br/><small>${kb(f.size)}</small></div>
      <button className="btn ghost sm" onClick=${() => save({ ...rec, adjuntos: files.filter((_, j) => j !== i) })}>Quitar</button></div>`)}
      ${!files.length && html`<p className="muted">Este reclamo aún no tiene adjuntos.</p>`}</div>
    <div className="foot"><button className="btn pri" onClick=${close}>Listo</button></div><//>`;
}
function AccionesModal({ rec, close, save }) {
  const toast = useToast(), [paso, setPaso] = useState('menu'), cli = useCollection('contactos'), lib = useCollection('libros');
  const guardar = async (campo, ids, msg) => { try { await save({ ...rec, [campo]: ids }); toast(msg); close(); } catch (e) { toast(e.message, 'err'); } };
  if (paso === 'clientes') return html`<${Picker} title="Clientes a aplicar cupón" sub="Selecciona los clientes que podrán usar este cupón." items=${cli.items} nameKey="nombre" cols=${[['codigo', 'Código'], ['nombre', 'Nombre']]} filters=${[['nombre', 'Nombre'], ['codigo', 'Código']]} ph="Buscar por nombre o código" selected=${rec.clientes || []} label="Guardar selección de usuarios" onClose=${close} onSave=${ids => guardar('clientes', ids, 'Clientes asignados al cupón')}/>`;
  if (paso === 'libros') return html`<${Picker} title="Libros a aplicar cupón" sub="Selecciona los títulos que tendrán el descuento." items=${lib.items} nameKey="titulo" cols=${[['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['precio', 'Precio', r => money(r.precio)]]} filters=${[['autor', 'Autor'], ['titulo', 'Título']]} ph="Buscar por título, autor o código" selected=${rec.libros || []} label="Guardar selección de libros" onClose=${close} onSave=${ids => guardar('libros', ids, 'Libros asignados al cupón')}/>`;
  const exportar = () => {
    const c = (rec.clientes || []).map(id => cli.items.find(x => x.id === id)).filter(Boolean).map(x => ['Cliente', x.codigo, x.nombre]);
    const l = (rec.libros || []).map(id => lib.items.find(x => x.id === id)).filter(Boolean).map(x => ['Libro', x.codigo, x.titulo]);
    csv(`cupon-${rec.codigo}.csv`, ['Tipo', 'Código', 'Nombre'], [...c, ...l]); toast('Lista exportada');
  };
  return html`<${Modal} title="Acciones del cupón" sub=${rec.codigo} onClose=${close} size="sm"><div className="menu">
    <button className="btn sec" onClick=${() => setPaso('clientes')}>Asignar Clientes <span>›</span></button>
    <button className="btn sec" onClick=${() => setPaso('libros')}>Asignar Libros <span>›</span></button>
    <button className="btn sec" onClick=${exportar}>Exportar Lista <span>›</span></button></div><//>`;
}

/* ───────── Configuración de los módulos (modelo Penpot → CRUD) ───────── */
const NAV = [['', 'Resumen'], ['libros', 'Libros'], ['ventas', 'Ventas en tienda'], ['contactos', 'Clientes'], ['roles', 'Roles'], ['cupones', 'Cupones'], ['usuarios', 'Usuarios'], ['reclamos', 'Incidencias'], ['resenas', 'Reseñas']];
const TILES = { libros: ['L', 'Catálogo, precios y stock'], ventas: ['V', 'Ventas en mostrador'], contactos: ['C', 'Contactos registrados'], roles: ['R', 'Perfiles de acceso'], cupones: ['C', 'Descuentos y promociones'], usuarios: ['U', 'Personal del sistema'], reclamos: ['I', 'Reclamos y reembolsos'], resenas: ['R', 'Moderación de reseñas'] };
const habil = r => (r.habilitado ? html`<${Tag} k="ok">Habilitado<//>` : html`<${Tag} k="bad">Deshabilitado<//>`);
const ESTADO_RES = { recibida: ['wa', 'Recibida'], aprobada: ['ok', 'Aprobada'], 'no aprobada': ['bad', 'No aprobada'] };

const MODS = {
  libros: {
    col: 'libros', crumb: 'Libros', title: 'Libros', sub: 'Administra el catálogo: títulos, precios, stock y portadas.',
    cols: [['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['editorial', 'Editorial']], filters: [['autor', 'Autor'], ['titulo', 'Título']], search: ['codigo', 'titulo', 'autor', 'editorial'],
    editTitle: 'Editar libro', saveLabel: 'Modificar', modal: ['Libro', 'Registra o actualiza un título del catálogo.'], blank: { stock: 0, precio: 0 },
    btns: [['Ver portada', 'tonal', 'portada']], Modal: PortadaModal,
    del: ['¿Eliminar este libro?', 'Se quitará del catálogo. Esta acción no se puede deshacer.'],
    fields: () => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'titulo', l: 'Título', req: 1 },
      { k: 'autor', l: 'Autor', w: 1, req: 1 }, { k: 'editorial', l: 'Editorial', w: 1, req: 1 },
      { k: 'precio', l: 'Precio de venta', t: 'number', step: '0.01', w: 1, req: 1 }, { k: 'stock', l: 'Stock', t: 'number', w: 1, req: 1 },
      { k: 'isbn', l: 'Código ISBN', w: 1 }, { k: 'fechaEdicion', l: 'Fecha edición', t: 'date', w: 1 },
      { k: 'popularidad', l: 'Popularidad', t: 'number', w: 1 }, { k: 'posicion', l: 'Posición', t: 'number', w: 1 },
      { k: 'resumen', l: 'Resumen', t: 'textarea' }, { k: 'portada', l: 'Imagen de portada', t: 'file', accept: 'image/*' }]
  },
  usuarios: {
    col: 'usuarios', needs: 'roles', crumb: 'Usuarios (personal)', title: 'Usuarios del personal', sub: 'Cuentas con acceso al panel de administración.',
    cols: [['codigo', 'Código'], ['nombre', 'Nombre'], ['rol', 'Rol', (r, aux) => (aux.find(x => x.id === r.rolId) || {}).nombre || '—'], ['estado', 'Estado', habil]],
    filters: [['nombre', 'Nombre'], ['rol', 'Rol']], search: ['codigo', 'nombre', 'rol'], sv: (r, k, aux) => (k === 'rol' ? (aux.find(x => x.id === r.rolId) || {}).nombre : r[k]),
    editTitle: 'Editar usuario', saveLabel: 'Modificar', modal: ['Usuario', 'Personal con acceso al sistema.'], blank: { habilitado: true },
    del: ['¿Eliminar este usuario?', 'Perderá el acceso al sistema. Esta acción no se puede deshacer.'],
    fields: aux => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Nombre', req: 1 }, { k: 'correo', l: 'Correo de acceso', t: 'email', req: 1 },
      { k: 'clave', l: 'Clave temporal', t: 'password', help: v => (v.id ? 'Déjalo vacío para conservar la clave actual.' : 'El usuario deberá cambiarla en su primer ingreso.') },
      { k: 'rolId', l: 'Rol', t: 'select', req: 1, opts: aux.map(r => [r.id, r.nombre]) }, { k: 'foto', l: 'Foto', t: 'file', accept: 'image/*' }, { k: 'habilitado', l: 'Habilitado', t: 'switch' }]
  },
  contactos: {
    col: 'contactos', crumb: 'Clientes', title: 'Clientes', sub: 'Contactos registrados. Selecciona uno para iniciar una venta en tienda.',
    cols: [['codigo', 'Código'], ['nombre', 'Nombre'], ['correo', 'Correo']], filters: [['nombre', 'Nombre'], ['codigo', 'Código']], search: ['codigo', 'nombre', 'correo'],
    editTitle: 'Datos del cliente', saveLabel: 'Guardar', modal: ['Contacto', 'Datos del cliente para ventas y envíos.'], blank: { habilitado: true }, edit: null,
    btns: [['Seleccionar', 'pri', 'pick']], pick: (r, { dispatch }) => { dispatch({ t: 'cliente', c: r }); go('ventas'); },
    del: ['¿Eliminar este contacto?', 'Se quitará de tu lista de clientes. Esta acción no se puede deshacer.'],
    fields: () => [
      { k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Nombre completo', req: 1 }, { k: 'correo', l: 'Correo', t: 'email', req: 1 },
      { k: 'pais', l: 'País', w: 1 }, { k: 'telefono', l: 'Teléfono', w: 1 }, { k: 'direccion', l: 'Dirección de envío' },
      { k: 'habilitado', l: 'Habilitado', t: 'switch' }, { k: 'empleado', l: 'Es empleado de Relatos de Papel', t: 'check' }]
  },
  roles: {
    col: 'roles', crumb: 'Roles', title: 'Roles', sub: 'Perfiles de acceso asignables al personal.',
    cols: [['codigo', 'Código'], ['nombre', 'Rol']], filters: [['codigo', 'Código'], ['nombre', 'Nombre del rol']], search: ['codigo', 'nombre'],
    editTitle: 'Editar rol', saveLabel: 'Guardar rol', modal: ['Rol', 'Perfil de permisos para el personal.'], blank: { modulos: [] },
    del: ['¿Eliminar este rol?', 'Los usuarios con este rol quedarán sin permisos asignados.'],
    fields: () => [{ k: 'codigo', l: 'Código interno', req: 1 }, { k: 'nombre', l: 'Rol', req: 1 },
      { k: 'modulos', l: 'Módulos permitidos', t: 'checks', opts: NAV.filter(n => n[0]).map(n => [n[0], n[1]]) }]
  },
  reclamos: {
    col: 'reclamos', crumb: 'Incidencias', title: 'Registro de reclamos', sub: 'Gestiona incidencias, soluciones y reembolsos de pedidos.',
    cols: [['pedido', 'Pedido'], ['cliente', 'Cliente'], ['fecha', 'Fecha', r => fdate(r.fecha)], ['estado', 'Estado', r => (r.resuelto ? html`<${Tag} k="ok">Resuelto<//>` : html`<${Tag} k="wa">Pendiente<//>`)]],
    filters: [['cliente', 'Nombre'], ['pedido', 'Pedido'], ['fecha', 'Fecha']], search: ['pedido', 'cliente', 'fecha'], sv: (r, k) => (k === 'fecha' ? fdate(r.fecha) + ' ' + r.fecha : r[k]),
    editTitle: 'Detalle del reclamo', saveLabel: 'Guardar', modal: ['Reclamo', 'Registra una incidencia de un pedido.'], blank: { fecha: hoy(), adjuntos: [] }, noDel: true,
    btns: [['Adjuntos', 'tonal', 'adjuntos']], Modal: AdjuntosModal,
    fields: () => [
      { k: 'pedido', l: 'Número de pedido', w: 1, req: 1 }, { k: 'fecha', l: 'Fecha de reclamo', t: 'date', w: 1, req: 1 },
      { k: 'cliente', l: 'Cliente', req: 1 }, { k: 'telefono', l: 'Teléfono' }, { k: 'incidencia', l: 'Incidencia', t: 'textarea', req: 1 }, { k: 'solucion', l: 'Solución', t: 'textarea' },
      { k: 'resuelto', l: 'Resuelto', t: 'check' }, { k: 'reembolsar', l: 'Reembolsar', t: 'check' }]
  },
  resenas: {
    col: 'resenas', crumb: 'Reseñas', title: 'Aprobación de reseñas', sub: 'Revisa las reseñas enviadas por los clientes antes de publicarlas.',
    cols: [['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['cliente', 'Cliente'], ['estado', 'Estado', r => html`<${Tag} k=${ESTADO_RES[r.estado][0]}>${ESTADO_RES[r.estado][1]}<//>`]],
    filters: [['recibida', 'Recibidas'], ['aprobada', 'Aprobadas'], ['no aprobada', 'No aprobadas']], status: (fk, r) => r.estado === fk, search: ['codigo', 'titulo', 'autor', 'cliente'],
    editTitle: 'Revisión', saveLabel: 'Guardar', edit: 'Revisar', noNew: true, noDel: true, fill: (r, u) => ({ ...r, revisador: r.revisador || u.nombre }),
    check: v => (v.estado === 'no aprobada' && !String(v.razon || '').trim() ? { razon: 'Indica la razón de la no aprobación' } : v.estado === 'recibida' ? { estado: 'Elige si la reseña se aprueba o no' } : {}),
    fields: () => [
      { k: 'cliente', l: 'Nombre completo', w: 1, ro: 1 }, { k: 'correo', l: 'Correo', w: 1, ro: 1 }, { k: 'codigo', l: 'Código interno', w: 1, ro: 1 }, { k: 'isbn', l: 'Código ISBN', w: 1, ro: 1 },
      { k: 'titulo', l: 'Título', ro: 1 }, { k: 'autor', l: 'Autor', w: 1, ro: 1 }, { k: 'editorial', l: 'Editorial', w: 1, ro: 1 }, { k: 'texto', l: 'Reseña del cliente', t: 'textarea', ro: 1 },
      { k: 'estado', l: 'Decisión', t: 'radio', opts: [['aprobada', 'Reseña aprobada'], ['no aprobada', 'Reseña no aprobada']] },
      { k: 'razon', l: 'Razón de no aprobación', t: 'textarea', show: v => v.estado === 'no aprobada' }, { k: 'revisador', l: 'Revisador', ro: 1 }]
  },
  cupones: {
    col: 'cupones', crumb: 'Cupones', title: 'Cupones', sub: 'Crea y administra descuentos para clientes y libros.', side: false, newLabel: 'Crear', exportar: true,
    cols: [['codigo', 'Código'], ['descuento', 'Descuento', r => '- ' + r.descuento + '%'], ['usos', 'Usos'], ['limiteUsuario', 'Límite por usuario'], ['desde', 'Válido desde', r => fdate(r.desde)], ['hasta', 'Válido hasta', r => fdate(r.hasta)]],
    filters: [['activo', 'Activos'], ['vencido', 'Vencidos']], status: (fk, r) => (fk === 'activo' ? r.habilitado && r.hasta >= hoy() : r.hasta < hoy()), search: ['codigo'],
    modal: ['Cupón', 'Define el descuento y sus condiciones de uso.'], blank: { descuento: 0, usos: 1, limiteUsuario: 1, habilitado: true, clientes: [], libros: [] }, noDel: true, edit: 'Modificar', editModal: true,
    btns: [['Acciones', 'tonal', 'acciones']], Modal: AccionesModal,
    check: v => (v.desde && v.hasta && v.desde > v.hasta ? { hasta: 'Debe ser igual o posterior a la fecha inicial' } : {}),
    fields: () => [
      { k: 'codigo', l: 'Código de cupón', req: 1 }, { k: 'descuento', l: 'Descuento (%)', t: 'number', w: 1, req: 1, min: 1, max: 100 }, { k: 'usos', l: 'Cantidad de usos', t: 'number', w: 1, req: 1, min: 1 },
      { k: 'limiteUsuario', l: 'Límite por usuario', t: 'number', w: 1, req: 1, min: 1 }, { k: 'montoMin', l: 'Monto mínimo de compra (USD)', t: 'number', step: '0.01', w: 1, req: 1, show: v => v.porMonto },
      { k: 'desde', l: 'Fecha de validez desde', t: 'date', w: 1, req: 1 }, { k: 'hasta', l: 'Fecha de validez hasta', t: 'date', w: 1, req: 1 },
      { k: 'limTemporada', l: 'Limitar número de usos en temporada', t: 'check' }, { k: 'soloSuscritos', l: 'Sólo a clientes suscritos', t: 'check' }, { k: 'soloNuevos', l: 'Sólo a clientes nuevos', t: 'check' },
      { k: 'porMonto', l: 'Por cantidad comprada (USD)', t: 'check' }, { k: 'habilitado', l: 'Cupón habilitado', t: 'switch' }]
  }
};

/* ───────── Módulo CRUD genérico: tabla + formulario lateral + ventanas ───────── */
function Crud({ m }) {
  const { user } = useAuth(), toast = useToast(), [, dispatch] = useContext(SaleCtx);
  const { items, loading, save, remove } = useCollection(m.col), aux = useCollection(m.needs).items;
  const [q, setQ] = useState(''), dq = useDeferredValue(q), [fk, setFk] = useState('*'), [selId, setSelId] = useState(null), [modal, setModal] = useState(null);
  const fields = useMemo(() => m.fields(aux), [m, aux]);
  const rows = useMemo(() => {
    const t = norm(dq), sv = m.sv || ((r, k) => r[k]);
    return items.filter(r => {
      if (m.status && fk !== '*' && !m.status(fk, r)) return false;
      const ks = !m.status && fk !== '*' ? [fk] : m.search;
      return !t || ks.some(k => norm(sv(r, k, aux)).includes(t));
    });
  }, [items, dq, fk, m, aux]);
  const sel = items.find(x => x.id === selId), side = m.side !== false;
  const init = useMemo(() => (sel ? (m.fill ? m.fill(sel, user) : sel) : null), [sel, m, user]);
  const close = useCallback(() => setModal(null), []);
  const guardar = async v => { await save(v); toast('Guardado correctamente'); setModal(null); };
  const editar = r => (m.editModal ? setModal({ type: 'edit', init: r }) : setSelId(r.id));
  const exportar = () => { csv('cupones.csv', m.cols.map(c => c[1]), rows.map(r => [r.codigo, r.descuento + '%', r.usos, r.limiteUsuario, r.desde, r.hasta])); toast('Lista exportada'); };
  const crear = html`${m.exportar && html`<button className="btn sec" onClick=${exportar}>Exportar</button>`}${!m.noNew && html`<button className="btn pri" onClick=${() => setModal({ type: 'new', init: m.blank || {} })}>${m.newLabel || 'Nuevo'}</button>`}`;
  return html`<section>
    <${Head} crumb=${m.crumb} title=${m.title} sub=${m.sub}>${crear}<//>
    <div className=${'split' + (side ? '' : ' one')}>
      <div className="card">
        <${Bar} q=${q} setQ=${setQ} fk=${fk} setFk=${setFk} filters=${m.filters} ph=${'Buscar en ' + m.crumb.toLowerCase() + '…'}/>
        <div className="tw"><table><thead><tr>${m.cols.map(c => html`<th key=${c[0]}>${c[1]}</th>`)}<th><span className="sr">Acciones</span></th></tr></thead><tbody>
          ${rows.map(r => html`<tr key=${r.id} className=${r.id === selId ? 'sel' : ''} tabIndex="0" onClick=${() => side && setSelId(r.id)} onKeyDown=${e => e.key === 'Enter' && side && setSelId(r.id)}>
            ${m.cols.map(c => html`<td key=${c[0]}>${c[2] ? c[2](r, aux) : r[c[0]]}</td>`)}
            <td className="act">
              ${(m.btns || []).map(b => html`<button key=${b[2]} className=${'btn sm ' + b[1]} onClick=${e => { e.stopPropagation(); b[2] === 'pick' ? m.pick(r, { dispatch }) : setModal({ type: b[2], id: r.id }); }}>${b[0]}</button>`)}
              ${m.edit !== null && html`<button className="btn sm sec" onClick=${e => { e.stopPropagation(); editar(m.fill ? m.fill(r, user) : r); }}>${m.edit || 'Editar'}</button>`}
              ${!m.noDel && html`<button className="btn sm ghost" onClick=${e => { e.stopPropagation(); setModal({ type: 'del', id: r.id }); }}>Borrar</button>`}</td></tr>`)}
        </tbody></table>${!rows.length && html`<p className="empty muted">${loading ? 'Cargando…' : 'No hay registros que coincidan.'}</p>`}</div>
        <p className="count muted">Mostrando ${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}</p>
      </div>
      ${side && html`<aside className="card side"><header><h2>${m.editTitle}</h2><${Tag} k="ed">Edición<//></header>
        ${init ? html`<${Form} fields=${fields} init=${init} label=${m.saveLabel} check=${m.check} onSubmit=${guardar}/>` : html`<p className="muted">Selecciona un registro de la tabla para ${(m.edit || 'editar').toLowerCase()}lo.</p>`}</aside>`}
    </div>
    ${modal && (modal.type === 'new' || modal.type === 'edit') && html`<${Modal} title=${m.modal[0]} sub=${m.modal[1]} onClose=${close}><${Form} fields=${fields} init=${modal.init} label="Guardar" check=${m.check} onSubmit=${guardar}/><//>`}
    ${modal && modal.type === 'del' && html`<${Confirm} title=${m.del[0]} text=${m.del[1]} onNo=${close} onYes=${async () => { try { await remove(modal.id); setSelId(s => (s === modal.id ? null : s)); toast('Registro eliminado'); } catch (e) { toast(e.message, 'err'); } close(); }}/>`}
    ${modal && m.Modal && !['new', 'edit', 'del'].includes(modal.type) && items.find(x => x.id === modal.id) && html`<${m.Modal} rec=${items.find(x => x.id === modal.id)} close=${close} save=${save}/>`}
  </section>`;
}

/* ───────── Venta en mostrador ───────── */
function Ventas() {
  const { items: libros, reload } = useCollection('libros'), toast = useToast(), [s, d] = useContext(SaleCtx);
  const [pick, setPick] = useState(false), [busy, setBusy] = useState(false);
  const lines = useMemo(() => s.lineas.map(l => ({ ...l, b: libros.find(b => b.id === l.id) })).filter(l => l.b), [s.lineas, libros]);
  const sub = useMemo(() => lines.reduce((a, l) => a + l.b.precio * l.cant, 0), [lines]), iva = Math.round(sub * 15) / 100, total = Math.round((sub + iva) * 100) / 100;
  const pagar = async () => {
    if (!s.cliente) return toast('Selecciona un cliente antes de pagar', 'err');
    if (!/^\d{10,13}$/.test(s.ci)) return toast('La CI debe tener entre 10 y 13 dígitos', 'err');
    if (!lines.length) return toast('Añade al menos un libro', 'err');
    setBusy(true);
    try { const v = await api('/ventas', { method: 'POST', body: { clienteId: s.cliente.id, ci: s.ci, items: lines.map(l => ({ id: l.id, cant: l.cant })) } }); toast(`Venta ${v.numero} registrada · ${money(v.total)}`); d({ t: 'reset' }); reload(); }
    catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  return html`<section><${Head} crumb="Ventas en tienda" title="Venta en mostrador" sub="Registra una compra presencial: cliente, libros y pago."/>
    <div className="venta"><div className="stack">
      <div className="card"><h2>Cliente</h2><div className="grid" style=${{ marginTop: 14 }}>
        <div className="fld"><div className="row2"><div className="fld"><label htmlFor="vcli">Cliente</label><input id="vcli" readOnly value=${s.cliente ? s.cliente.nombre : ''} placeholder="Ningún cliente seleccionado"/></div>
          <button className="btn sec" onClick=${() => go('contactos')}>Buscar cliente</button></div></div>
        <div className="fld"><label htmlFor="vci">CI</label><input id="vci" inputMode="numeric" maxLength="13" value=${s.ci} onChange=${e => d({ t: 'ci', v: e.target.value.replace(/\D/g, '') })}/></div></div></div>
      <div className="card"><div className="head" style=${{ margin: '0 0 8px' }}><h2>Libros de la venta</h2><button className="btn tonal sm" onClick=${() => setPick(true)}>Añadir libro</button></div>
        <div className="tw"><table><thead><tr><th>Código</th><th>Título</th><th>PVP</th><th>Cant.</th><th/></tr></thead><tbody>
          ${lines.map(l => html`<tr key=${l.id}><td>${l.b.codigo}</td><td>${l.b.titulo}</td><td>${money(l.b.precio)}</td>
            <td><input className="qty" type="number" min="1" max=${l.b.stock} aria-label=${'Cantidad de ' + l.b.titulo} value=${l.cant} onChange=${e => d({ t: 'cant', id: l.id, v: Math.max(1, Math.min(l.b.stock, e.target.valueAsNumber || 1)) })}/></td>
            <td className="act"><button className="btn ghost sm" onClick=${() => d({ t: 'del', id: l.id })}>Quitar</button></td></tr>`)}</tbody></table>
          ${!lines.length && html`<p className="empty muted">Aún no hay libros en la venta.</p>`}</div></div></div>
      <aside className="card side"><h2>Resumen</h2><div className="sum" style=${{ margin: '16px 0 20px' }}>
        <div><span className="muted">Subtotal</span><span>${money(sub)}</span></div><div><span className="muted">Impuestos (15 %)</span><span>${money(iva)}</span></div>
        <div className="tot"><span>Total</span><span>${money(total)}</span></div></div>
        <button className="btn pri full" onClick=${pagar} disabled=${busy}>${busy ? 'Procesando…' : 'Pagar'}</button></aside></div>
    ${pick && html`<${Picker} title="Añadir libro" sub="Elige un título disponible en stock." single items=${libros.filter(b => b.stock > 0)} nameKey="titulo" cols=${[['codigo', 'Código'], ['titulo', 'Título'], ['autor', 'Autor'], ['stock', 'Stock'], ['precio', 'PVP', r => money(r.precio)]]} filters=${[['autor', 'Autor'], ['titulo', 'Título']]} ph="Buscar por título, autor o código" onClose=${() => setPick(false)} onSave=${id => { d({ t: 'add', id }); setPick(false); }}/>`}
  </section>`;
}

/* ───────── Acceso, resumen y estructura general ───────── */
function Login() {
  const { login } = useAuth(), [f, setF] = useState({ correo: '', clave: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [rec, setRec] = useState(false);
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { await login(f.correo.trim(), f.clave); go(''); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  return html`<main className="login"><div className="corner"><${ThemeToggle}/></div>
    <form className="card login-card" onSubmit=${submit}>
      <div className="brand"><span className="logo">RP</span>Relatos de Papel</div>
      <div><h1>Acceso del personal</h1><p className="muted">Ingresa con tu cuenta corporativa.</p></div>
      <div className="tabs"><button type="button" disabled title="Disponible en la tienda en línea">Ingresar</button><button type="button" disabled title="Disponible en la tienda en línea">Crear cuenta</button><button type="button" aria-selected="true">Personal</button></div>
      <div className="fld"><label htmlFor="lc">Correo</label><input id="lc" type="email" autoComplete="username" required placeholder="nombre@correo.com" value=${f.correo} onChange=${e => setF({ ...f, correo: e.target.value })}/></div>
      <div className="fld"><label htmlFor="lk">Clave</label><input id="lk" type="password" autoComplete="current-password" required placeholder="••••••••" value=${f.clave} onChange=${e => setF({ ...f, clave: e.target.value })}/></div>
      ${err && html`<p className="err" role="alert">${err}</p>`}
      <button className="btn pri full" disabled=${busy}>${busy ? 'Ingresando…' : 'Acceso a personal'}</button>
      <button type="button" className="btn ghost full" onClick=${() => setRec(true)}>Recuperar contraseña</button></form>
    ${rec && html`<${Recuperar} onClose=${() => setRec(false)}/>`}</main>`;
}
function Recuperar({ onClose }) {
  const [c, setC] = useState(''), [ok, setOk] = useState(false);
  const enviar = async e => { e.preventDefault(); await api('/recuperar', { method: 'POST', body: { correo: c } }).catch(() => {}); setOk(true); };
  return html`<${Modal} title="Recuperar contraseña" sub="Un administrador restablecerá tu clave temporal." onClose=${onClose} size="sm">
    ${ok ? html`<p>Si el correo pertenece al personal, el administrador recibirá tu solicitud.</p><div className="foot"><button className="btn pri" onClick=${onClose}>Entendido</button></div>`
      : html`<form className="grid" onSubmit=${enviar}><div className="fld"><label htmlFor="rc">Correo</label><input id="rc" type="email" required value=${c} onChange=${e => setC(e.target.value)}/></div><div className="fld"><button className="btn pri full">Enviar solicitud</button></div></form>`}<//>`;
}
function CambiarClave() {
  const { setUser } = useAuth(), toast = useToast(), [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState('');
  const enviar = async e => {
    e.preventDefault();
    if (a.length < 8) return setErr('Usa al menos 8 caracteres');
    if (a !== b) return setErr('Las claves no coinciden');
    try { setUser(await api('/clave', { method: 'POST', body: { nueva: a } })); toast('Clave actualizada'); } catch (x) { setErr(x.message); }
  };
  return html`<${Modal} title="Crea tu clave personal" sub="Tu clave temporal debe cambiarse antes de continuar." onClose=${() => {}}>
    <form className="grid" onSubmit=${enviar}><div className="fld"><label htmlFor="n1">Nueva clave</label><input id="n1" type="password" autoComplete="new-password" value=${a} onChange=${e => setA(e.target.value)}/></div>
    <div className="fld"><label htmlFor="n2">Repite la clave</label><input id="n2" type="password" autoComplete="new-password" value=${b} onChange=${e => setB(e.target.value)}/></div>
    ${err && html`<p className="err" role="alert">${err}</p>`}<div className="fld"><button className="btn pri full">Guardar clave</button></div></form><//>`;
}
function Dashboard() {
  const { can } = useAuth();
  return html`<section><div className="head"><div><h1>Panel de administración</h1><p className="muted">Accede rápidamente a cada módulo del sistema.</p></div></div>
    <div className="tiles">${NAV.filter(n => n[0] && can(n[0])).map(([k, l]) => html`<a key=${k} className="tile" href=${'#/' + k}><span className="ic" aria-hidden="true">${TILES[k][0]}</span><div><h3>${l}</h3><p>${TILES[k][1]}</p></div><span className="go" aria-hidden="true">›</span></a>`)}</div></section>`;
}
function Shell() {
  const { user, can, logout } = useAuth(), route = useRoute(), key = route.split('/')[0], [salir, setSalir] = useState(false);
  let view;
  if (key === '') view = html`<${Dashboard}/>`;
  else if (!MODS[key] && key !== 'ventas') view = html`<p className="card">Sección no encontrada. <a href="#/">Volver al resumen</a></p>`;
  else if (!can(key)) view = html`<p className="card">Tu rol no tiene acceso a este módulo. <a href="#/">Volver al resumen</a></p>`;
  else view = key === 'ventas' ? html`<${Ventas}/>` : html`<${Crud} key=${key} m=${MODS[key]}/>`;
  return html`<header className="top"><div className="brand"><span className="logo">RP</span>Relatos de Papel</div>
    <nav aria-label="Módulos">${NAV.filter(n => n[0] === '' || can(n[0])).map(([k, l]) => html`<a key=${k} href=${'#/' + k} aria-current=${key === k ? 'page' : undefined}>${l}</a>`)}</nav>
    <span className="who">${user.nombre} · ${user.rol}</span><${ThemeToggle}/><button className="btn sec" title=${user.nombre + ' · ' + user.rol} onClick=${() => setSalir(true)}>Cerrar sesión</button></header>
    <main className="page">${view}</main>
    ${user.debeCambiar && html`<${CambiarClave}/>`}
    ${salir && html`<${Confirm} title="¿Cerrar la sesión?" text="Volverás a la pantalla de acceso y tendrás que ingresar de nuevo para administrar." yes="Sí, cerrar sesión" no="No, continuar" onNo=${() => setSalir(false)} onYes=${async () => { await logout(); go('login'); }}/>`}`;
}
function App() {
  const { user, ready } = useAuth(), route = useRoute();
  useEffect(() => { if (ready && !user && route !== 'login') go('login'); if (user && route === 'login') go(''); }, [ready, user, route]);
  if (!ready) return html`<p className="page muted">Cargando…</p>`;
  return user ? html`<${Shell}/>` : html`<${Login}/>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${ToastProvider}><${AuthProvider}><${SaleProvider}><${App}/><//><//><//>`);
})();
