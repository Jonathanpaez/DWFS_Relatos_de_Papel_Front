// Ventanas específicas: portada del libro, adjuntos del reclamo y acciones del cupón.
import { useRef, useState } from "react";
import { upload } from "../api.js";
import { useCollection, useToast } from "../hooks.js";
import { csv, kb, money } from "../utils.js";
import { Modal, Picker } from "./ui.jsx";

export function PortadaModal({ rec, close, save }) {
  const [url, setUrl] = useState(rec.portada || "");
  const toast = useToast();
  const guardar = async () => {
    if (url !== (rec.portada || "")) {
      try {
        await save({ ...rec, portada: url.trim() });
        toast("Portada actualizada");
      } catch (e) {
        toast(e.message, "err");
      }
    }
  };
  return (
    <Modal title="Portada del libro" sub={rec.titulo} onClose={close} size="sm">
      <div className="cover">
        {url ? (
          <img
            src={url}
            alt={"Portada de " + rec.titulo}
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        ) : (
          "Carátula"
        )}
      </div>
      <div className="fld">
        <label htmlFor="pdir">Dirección</label>
        <input id="pdir" placeholder="Ruta o URL de la imagen" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={guardar} />
      </div>
    </Modal>
  );
}

export function AdjuntosModal({ rec, close, save }) {
  const toast = useToast();
  const ref = useRef(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const files = rec.adjuntos || [];

  const add = async (list) => {
    setBusy(true);
    try {
      const nuevos = [];
      for (const f of list) nuevos.push(await upload(f));
      await save({ ...rec, adjuntos: [...files, ...nuevos.map((n) => ({ nombre: n.nombre, url: n.url, size: n.size }))] });
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Archivos adjuntos" sub="Evidencias enviadas con el reclamo." onClose={close}>
      <div
        className={"drop" + (over ? " on" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add([...e.dataTransfer.files]);
        }}
      >
        <b>Arrastra archivos aquí</b>
        <span className="muted">o</span>
        <input
          ref={ref}
          type="file"
          hidden
          multiple
          accept="image/*,.pdf"
          onChange={(e) => {
            add([...e.target.files]);
            e.target.value = "";
          }}
        />
        <button type="button" className="btn tonal sm" onClick={() => ref.current.click()} disabled={busy}>
          {busy ? "Subiendo…" : "Seleccionar archivo"}
        </button>
      </div>
      <div className="files">
        {files.map((f, i) => (
          <div className="fl" key={f.url}>
            {/\.pdf$/.test(f.url) ? <span className="th">PDF</span> : <img src={f.url} alt="" />}
            <div>
              <a href={f.url} target="_blank" rel="noopener noreferrer">
                {f.nombre}
              </a>
              <br />
              <small>{kb(f.size)}</small>
            </div>
            <button type="button" className="btn ghost sm" onClick={() => save({ ...rec, adjuntos: files.filter((_, j) => j !== i) })}>
              Quitar
            </button>
          </div>
        ))}
        {!files.length && <p className="muted">Este reclamo aún no tiene adjuntos.</p>}
      </div>
      <div className="foot">
        <button type="button" className="btn pri" onClick={close}>
          Listo
        </button>
      </div>
    </Modal>
  );
}

export function AccionesModal({ rec, close, save }) {
  const toast = useToast();
  const [paso, setPaso] = useState("menu");
  const cli = useCollection("contactos");
  const lib = useCollection("libros");

  const guardar = async (campo, ids, msg) => {
    try {
      await save({ ...rec, [campo]: ids });
      toast(msg);
      close();
    } catch (e) {
      toast(e.message, "err");
    }
  };

  if (paso === "clientes")
    return (
      <Picker
        title="Clientes a aplicar cupón"
        sub="Selecciona los clientes que podrán usar este cupón."
        items={cli.items}
        nameKey="nombre"
        cols={[
          ["codigo", "Código"],
          ["nombre", "Nombre"],
        ]}
        filters={[
          ["nombre", "Nombre"],
          ["codigo", "Código"],
        ]}
        ph="Buscar por nombre o código"
        selected={rec.clientes || []}
        label="Guardar selección de usuarios"
        onClose={close}
        onSave={(ids) => guardar("clientes", ids, "Clientes asignados al cupón")}
      />
    );

  if (paso === "libros")
    return (
      <Picker
        title="Libros a aplicar cupón"
        sub="Selecciona los títulos que tendrán el descuento."
        items={lib.items}
        nameKey="titulo"
        cols={[
          ["codigo", "Código"],
          ["titulo", "Título"],
          ["autor", "Autor"],
          ["precio", "Precio", (r) => money(r.precio)],
        ]}
        filters={[
          ["autor", "Autor"],
          ["titulo", "Título"],
        ]}
        ph="Buscar por título, autor o código"
        selected={rec.libros || []}
        label="Guardar selección de libros"
        onClose={close}
        onSave={(ids) => guardar("libros", ids, "Libros asignados al cupón")}
      />
    );

  const exportar = () => {
    const c = (rec.clientes || [])
      .map((id) => cli.items.find((x) => x.id === id))
      .filter(Boolean)
      .map((x) => ["Cliente", x.codigo, x.nombre]);
    const l = (rec.libros || [])
      .map((id) => lib.items.find((x) => x.id === id))
      .filter(Boolean)
      .map((x) => ["Libro", x.codigo, x.titulo]);
    csv(`cupon-${rec.codigo}.csv`, ["Tipo", "Código", "Nombre"], [...c, ...l]);
    toast("Lista exportada");
  };

  return (
    <Modal title="Acciones del cupón" sub={rec.codigo} onClose={close} size="sm">
      <div className="menu">
        <button type="button" className="btn sec" onClick={() => setPaso("clientes")}>
          Asignar Clientes <span>›</span>
        </button>
        <button type="button" className="btn sec" onClick={() => setPaso("libros")}>
          Asignar Libros <span>›</span>
        </button>
        <button type="button" className="btn sec" onClick={exportar}>
          Exportar Lista <span>›</span>
        </button>
      </div>
    </Modal>
  );
}
