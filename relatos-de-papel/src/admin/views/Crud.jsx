// Módulo CRUD genérico: tabla + formulario lateral + ventanas.
import { useCallback, useContext, useDeferredValue, useMemo, useState } from "react";
import { Bar, Confirm, Form, Head, Modal, Tag } from "../components/ui.jsx";
import { SaleContext } from "../context.js";
import { useAdminAuth, useCollection, useGo, useToast } from "../hooks.js";
import { csv, norm } from "../utils.js";

export default function Crud({ m }) {
  const { user } = useAdminAuth();
  const toast = useToast();
  const go = useGo();
  const [, dispatch] = useContext(SaleContext);
  const { items, loading, save, remove } = useCollection(m.col);
  const aux = useCollection(m.needs).items;
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [fk, setFk] = useState("*");
  const [selId, setSelId] = useState(null);
  const [modal, setModal] = useState(null);

  const fields = useMemo(() => m.fields(aux), [m, aux]);
  const rows = useMemo(() => {
    const t = norm(dq);
    const sv = m.sv || ((r, k) => r[k]);
    return items.filter((r) => {
      if (m.status && fk !== "*" && !m.status(fk, r)) return false;
      const ks = !m.status && fk !== "*" ? [fk] : m.search;
      return !t || ks.some((k) => norm(sv(r, k, aux)).includes(t));
    });
  }, [items, dq, fk, m, aux]);

  const sel = items.find((x) => x.id === selId);
  const side = m.side !== false;
  const init = useMemo(() => (sel ? (m.fill ? m.fill(sel, user) : sel) : null), [sel, m, user]);
  const close = useCallback(() => setModal(null), []);

  const guardar = async (v) => {
    await save(v);
    toast("Guardado correctamente");
    setModal(null);
  };
  const editar = (r) => (m.editModal ? setModal({ type: "edit", init: r }) : setSelId(r.id));
  const exportar = () => {
    csv(
      "cupones.csv",
      m.cols.map((c) => c[1]),
      rows.map((r) => [r.codigo, r.descuento + "%", r.usos, r.limiteUsuario, r.desde, r.hasta])
    );
    toast("Lista exportada");
  };
  const borrar = async () => {
    try {
      await remove(modal.id);
      setSelId((s) => (s === modal.id ? null : s));
      toast("Registro eliminado");
    } catch (e) {
      toast(e.message, "err");
    }
    close();
  };

  const recModal = modal && items.find((x) => x.id === modal.id);
  const Extra = m.Modal;

  return (
    <section>
      <Head crumb={m.crumb} title={m.title} sub={m.sub}>
        {m.exportar && (
          <button type="button" className="btn sec" onClick={exportar}>
            Exportar
          </button>
        )}
        {!m.noNew && (
          <button type="button" className="btn pri" onClick={() => setModal({ type: "new", init: m.blank || {} })}>
            {m.newLabel || "Nuevo"}
          </button>
        )}
      </Head>

      <div className={"split" + (side ? "" : " one")}>
        <div className="card">
          <Bar q={q} setQ={setQ} fk={fk} setFk={setFk} filters={m.filters} ph={"Buscar en " + m.crumb.toLowerCase() + "…"} />
          <div className="tw">
            <table>
              <thead>
                <tr>
                  {m.cols.map((c) => (
                    <th key={c[0]}>{c[1]}</th>
                  ))}
                  <th>
                    <span className="sr">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.id}
                    className={r.id === selId ? "sel" : ""}
                    tabIndex="0"
                    onClick={() => side && setSelId(r.id)}
                    onKeyDown={(e) => e.key === "Enter" && side && setSelId(r.id)}
                  >
                    {m.cols.map((c) => (
                      <td key={c[0]}>{c[2] ? c[2](r, aux) : r[c[0]]}</td>
                    ))}
                    <td className="act">
                      {(m.btns || []).map((b) => (
                        <button
                          key={b[2]}
                          type="button"
                          className={"btn sm " + b[1]}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (b[2] === "pick") m.pick(r, { dispatch, go });
                            else setModal({ type: b[2], id: r.id });
                          }}
                        >
                          {b[0]}
                        </button>
                      ))}
                      {m.edit !== null && (
                        <button
                          type="button"
                          className="btn sm sec"
                          onClick={(e) => {
                            e.stopPropagation();
                            editar(m.fill ? m.fill(r, user) : r);
                          }}
                        >
                          {m.edit || "Editar"}
                        </button>
                      )}
                      {!m.noDel && (
                        <button
                          type="button"
                          className="btn sm ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModal({ type: "del", id: r.id });
                          }}
                        >
                          Borrar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p className="empty muted">{loading ? "Cargando…" : "No hay registros que coincidan."}</p>}
          </div>
          <p className="count muted">
            Mostrando {rows.length} {rows.length === 1 ? "registro" : "registros"}
          </p>
        </div>

        {side && (
          <aside className="card side">
            <header>
              <h2>{m.editTitle}</h2>
              <Tag k="ed">Edición</Tag>
            </header>
            {init ? (
              <Form fields={fields} init={init} label={m.saveLabel} check={m.check} onSubmit={guardar} />
            ) : (
              <p className="muted">Selecciona un registro de la tabla para {(m.edit || "editar").toLowerCase()}lo.</p>
            )}
          </aside>
        )}
      </div>

      {modal && (modal.type === "new" || modal.type === "edit") && (
        <Modal title={m.modal[0]} sub={m.modal[1]} onClose={close}>
          <Form fields={fields} init={modal.init} label="Guardar" check={m.check} onSubmit={guardar} />
        </Modal>
      )}
      {modal && modal.type === "del" && <Confirm title={m.del[0]} text={m.del[1]} onNo={close} onYes={borrar} />}
      {modal && Extra && !["new", "edit", "del"].includes(modal.type) && recModal && <Extra rec={recModal} close={close} save={save} />}
    </section>
  );
}
