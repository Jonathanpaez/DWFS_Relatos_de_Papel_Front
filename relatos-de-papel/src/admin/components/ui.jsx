// Componentes base del panel: modal, confirmación, formularios, buscador y selector.
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { upload } from "../api.js";
import { useGo, useTheme, useToast } from "../hooks.js";
import { adminPath, norm } from "../utils.js";

export function ThemeToggle() {
  const [t, toggle] = useTheme();
  return (
    <button
      type="button"
      className="btn sec icon"
      onClick={toggle}
      aria-label={t === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={t === "dark" ? "Modo claro" : "Modo oscuro"}
    >
      {t === "dark" ? "☀" : "☾"}
    </button>
  );
}

export function Modal({ title, sub, onClose, size = "", children }) {
  const ref = useRef(null);
  const id = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    (el.querySelector("input:not([type=hidden]),select,textarea,.btn.pri") || el).focus();
    const key = (e) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const f = [...el.querySelectorAll("input,select,textarea,button,a[href]")].filter((x) => !x.disabled && x.offsetParent);
      if (!f.length) return;
      const a = f[0];
      const z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        z.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === z) {
        a.focus();
        e.preventDefault();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      if (prev && prev.focus) prev.focus();
    };
  }, []);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal " + size} role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} tabIndex="-1">
        <header>
          <div>
            <h2 id={id}>{title}</h2>
            {sub && <p className="muted">{sub}</p>}
          </div>
          <button type="button" className="btn ghost sm" onClick={onClose}>
            Cerrar ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ title, text, yes = "Sí, eliminar", no = "No, cancelar", onYes, onNo }) {
  return (
    <Modal title={title} onClose={onNo} size="sm">
      <p className="muted">{text}</p>
      <div className="foot">
        <button type="button" className="btn sec" onClick={onNo}>
          {no}
        </button>
        <button type="button" className="btn pri" onClick={onYes}>
          {yes}
        </button>
      </div>
    </Modal>
  );
}

function FileInput({ id, value, onChange, accept }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setBusy(true);
    try {
      onChange((await upload(f)).url);
    } catch (x) {
      toast(x.message, "err");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };
  return (
    <div className="file">
      <input ref={ref} id={id} type="file" hidden accept={accept} onChange={pick} />
      <button type="button" className="btn tonal sm" onClick={() => ref.current.click()} disabled={busy}>
        Seleccionar archivo
      </button>
      <span className="muted">{busy ? "Subiendo…" : value ? value.split("/").pop() : "Sin archivos seleccionados"}</span>
    </div>
  );
}

const validate = (fields, v) => {
  const e = {};
  fields.forEach((f) => {
    if ((f.show && !f.show(v)) || f.ro) return;
    const x = v[f.k];
    if (f.req && (x === undefined || x === null || x === "")) e[f.k] = "Campo obligatorio";
    else if (x !== undefined && x !== null && x !== "") {
      if (f.t === "email" && !/^\S+@\S+\.\S+$/.test(x)) e[f.k] = "Escribe un correo válido";
      if (f.t === "number" && (isNaN(x) || +x < (f.min ?? 0) || (f.max != null && +x > f.max)))
        e[f.k] = `Debe ser un número entre ${f.min ?? 0} y ${f.max ?? "∞"}`;
    }
  });
  return e;
};

function Field({ f, v, set, err }) {
  const id = useId();
  const val = v[f.k] ?? (f.t === "check" || f.t === "switch" ? false : f.t === "checks" ? [] : "");
  const dis = Boolean(f.ro);
  const on = (e) => set(f.k, f.t === "number" && e.target.value !== "" ? e.target.valueAsNumber : e.target.value);

  if (f.t === "switch")
    return (
      <div className="fld">
        <label className="sw">
          <input type="checkbox" role="switch" checked={val} onChange={(e) => set(f.k, e.target.checked)} />
          <i />
          {f.l}
        </label>
      </div>
    );
  if (f.t === "check")
    return (
      <div className="fld">
        <label className="opt">
          <input type="checkbox" checked={val} onChange={(e) => set(f.k, e.target.checked)} />
          {f.l}
        </label>
      </div>
    );

  let control;
  if (f.t === "textarea") control = <textarea id={id} value={val} disabled={dis} onChange={on} />;
  else if (f.t === "select")
    control = (
      <select id={id} value={val} onChange={on}>
        <option value="">Seleccionar…</option>
        {f.opts.map((o) => (
          <option key={o[0]} value={o[0]}>
            {o[1]}
          </option>
        ))}
      </select>
    );
  else if (f.t === "file") control = <FileInput id={id} value={val} accept={f.accept} onChange={(u) => set(f.k, u)} />;
  else if (f.t === "radio")
    control = (
      <div className="group row" role="radiogroup">
        {f.opts.map((o) => (
          <label key={o[0]} className="opt">
            <input type="radio" name={f.k} checked={val === o[0]} onChange={() => set(f.k, o[0])} />
            {o[1]}
          </label>
        ))}
      </div>
    );
  else if (f.t === "checks")
    control = (
      <div className="group">
        {f.opts.map((o) => (
          <label key={o[0]} className="opt">
            <input
              type="checkbox"
              checked={val.includes(o[0])}
              onChange={(e) => set(f.k, e.target.checked ? [...val, o[0]] : val.filter((x) => x !== o[0]))}
            />
            {o[1]}
          </label>
        ))}
      </div>
    );
  else
    control = (
      <input
        id={id}
        type={f.t || "text"}
        step={f.step}
        min={f.t === "number" ? (f.min ?? 0) : undefined}
        value={val}
        disabled={dis}
        autoComplete={f.t === "password" ? "new-password" : "off"}
        onChange={on}
      />
    );

  const help = typeof f.help === "function" ? f.help(v) : f.help;
  return (
    <div className={"fld" + (f.w === 1 ? " half" : "")}>
      {f.t === "radio" || f.t === "checks" ? (
        <span className="lbl">{f.l}</span>
      ) : (
        <label htmlFor={id}>
          {f.l}
          {f.req ? " *" : ""}
        </label>
      )}
      {control}
      {help && <small>{help}</small>}
      {err && (
        <small className="err" role="alert">
          {err}
        </small>
      )}
    </div>
  );
}

export function Form({ fields, init, onSubmit, label, check }) {
  const [v, setV] = useState(init);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  // Si cambia el registro seleccionado, el formulario se reinicia con sus datos.
  const [prevInit, setPrevInit] = useState(init);
  if (init !== prevInit) {
    setPrevInit(init);
    setV(init);
    setErr({});
  }
  const set = useCallback((k, x) => setV((p) => ({ ...p, [k]: x })), []);
  const submit = async (e) => {
    e.preventDefault();
    const er = { ...validate(fields, v), ...(check ? check(v) : {}) };
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await onSubmit(v);
    } catch (x) {
      setErr({ _: x.message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate className="grid">
      {fields
        .filter((f) => !f.show || f.show(v))
        .map((f) => (
          <Field key={f.k} f={f} v={v} set={set} err={err[f.k]} />
        ))}
      {err._ && (
        <p className="err" role="alert">
          {err._}
        </p>
      )}
      <div className="fld">
        <button className="btn pri full" disabled={busy}>
          {busy ? "Guardando…" : label}
        </button>
      </div>
    </form>
  );
}

export function Bar({ q, setQ, fk, setFk, filters, ph }) {
  return (
    <div className="bar">
      <label className="search">
        <span className="sr">Buscar</span>
        <input type="search" placeholder={ph || "Buscar…"} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="chips" role="group" aria-label="Filtrar por">
        {[["*", "Todo"], ...filters].map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={fk === k}
            className={"chip" + (fk === k ? " on" : "")}
            onClick={() => setFk(k)}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Head({ crumb, title, sub, children }) {
  const go = useGo();
  return (
    <div>
      <div className="crumbs">
        <Link to={adminPath()}>Administración</Link>
        <span aria-hidden="true">/</span>
        <b>{crumb}</b>
      </div>
      <div className="head">
        <div>
          <h1>{title}</h1>
          <p className="muted">{sub}</p>
        </div>
        <div className="acts">
          {children}
          <button type="button" className="btn sec" onClick={() => go("")}>
            Cerrar ×
          </button>
        </div>
      </div>
    </div>
  );
}

export const Tag = ({ k, children }) => <span className={"tag " + k}>{children}</span>;

// Selector múltiple/simple (asignar clientes y libros, añadir libros a la venta)
export function Picker({ title, sub, items, cols, nameKey, filters, ph, selected = [], onSave, onClose, single, label }) {
  const [sel, setSel] = useState(selected);
  const [q, setQ] = useState("");
  const [fk, setFk] = useState("*");
  const dq = useDeferredValue(q);
  const rows = useMemo(() => {
    const t = norm(dq);
    return items.filter((r) => !t || (fk === "*" ? cols.map((c) => c[0]) : [fk]).some((k) => norm(r[k]).includes(t)));
  }, [items, dq, fk, cols]);
  const toggle = (id) => (single ? onSave(id) : setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])));

  return (
    <Modal title={title} sub={sub} onClose={onClose} size="lg">
      <Bar q={q} setQ={setQ} fk={fk} setFk={setFk} filters={filters} ph={ph} />
      <div className="tw">
        <table>
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c[0]}>{c[1]}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => toggle(r.id)}>
                {cols.map((c) => (
                  <td key={c[0]}>{c[2] ? c[2](r) : r[c[0]]}</td>
                ))}
                <td className="act">
                  <button type="button" className={"btn sm " + (sel.includes(r.id) ? "pri" : "sec")}>
                    {single ? "Añadir" : sel.includes(r.id) ? "Seleccionado" : "Seleccionar"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty muted">Sin resultados</p>}
      </div>
      {!single && (
        <>
          <div className="chips" style={{ margin: "16px 0" }}>
            <b>Seleccionados ({sel.length})</b>
            {sel.map((id) => {
              const r = items.find((x) => x.id === id);
              return (
                r && (
                  <button key={id} type="button" className="chip on" onClick={() => toggle(id)}>
                    {r[nameKey]} ×
                  </button>
                )
              );
            })}
          </div>
          <div className="foot">
            <button type="button" className="btn pri" onClick={() => onSave(sel)}>
              {label}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
