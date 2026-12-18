// Venta en mostrador: cliente, libros, resumen con IVA 15 % y pago (descuenta stock en el servidor).
import { useContext, useMemo, useState } from "react";
import { api } from "../api.js";
import { Head, Picker } from "../components/ui.jsx";
import { SaleContext } from "../context.js";
import { useCollection, useGo, useToast } from "../hooks.js";
import { money } from "../utils.js";

export default function Ventas() {
  const { items: libros, reload } = useCollection("libros");
  const toast = useToast();
  const go = useGo();
  const [s, d] = useContext(SaleContext);
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);

  const lines = useMemo(
    () => s.lineas.map((l) => ({ ...l, b: libros.find((b) => b.id === l.id) })).filter((l) => l.b),
    [s.lineas, libros]
  );
  const sub = useMemo(() => lines.reduce((a, l) => a + l.b.precio * l.cant, 0), [lines]);
  const iva = Math.round(sub * 15) / 100;
  const total = Math.round((sub + iva) * 100) / 100;

  const pagar = async () => {
    if (!s.cliente) return toast("Selecciona un cliente antes de pagar", "err");
    if (!/^\d{10,13}$/.test(s.ci)) return toast("La CI debe tener entre 10 y 13 dígitos", "err");
    if (!lines.length) return toast("Añade al menos un libro", "err");
    setBusy(true);
    try {
      const v = await api("/ventas", {
        method: "POST",
        body: { clienteId: s.cliente.id, ci: s.ci, items: lines.map((l) => ({ id: l.id, cant: l.cant })) },
      });
      toast(`Venta ${v.numero} registrada · ${money(v.total)}`);
      d({ t: "reset" });
      reload();
    } catch (e) {
      toast(e.message, "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <Head crumb="Ventas en tienda" title="Venta en mostrador" sub="Registra una compra presencial: cliente, libros y pago." />
      <div className="venta">
        <div className="stack">
          <div className="card">
            <h2>Cliente</h2>
            <div className="grid" style={{ marginTop: 14 }}>
              <div className="fld">
                <div className="row2">
                  <div className="fld">
                    <label htmlFor="vcli">Cliente</label>
                    <input id="vcli" readOnly value={s.cliente ? s.cliente.nombre : ""} placeholder="Ningún cliente seleccionado" />
                  </div>
                  <button type="button" className="btn sec" onClick={() => go("contactos")}>
                    Buscar cliente
                  </button>
                </div>
              </div>
              <div className="fld">
                <label htmlFor="vci">CI</label>
                <input
                  id="vci"
                  inputMode="numeric"
                  maxLength="13"
                  value={s.ci}
                  onChange={(e) => d({ t: "ci", v: e.target.value.replace(/\D/g, "") })}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="head" style={{ margin: "0 0 8px" }}>
              <h2>Libros de la venta</h2>
              <button type="button" className="btn tonal sm" onClick={() => setPick(true)}>
                Añadir libro
              </button>
            </div>
            <div className="tw">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Título</th>
                    <th>PVP</th>
                    <th>Cant.</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id}>
                      <td>{l.b.codigo}</td>
                      <td>{l.b.titulo}</td>
                      <td>{money(l.b.precio)}</td>
                      <td>
                        <input
                          className="qty"
                          type="number"
                          min="1"
                          max={l.b.stock}
                          aria-label={"Cantidad de " + l.b.titulo}
                          value={l.cant}
                          onChange={(e) => d({ t: "cant", id: l.id, v: Math.max(1, Math.min(l.b.stock, e.target.valueAsNumber || 1)) })}
                        />
                      </td>
                      <td className="act">
                        <button type="button" className="btn ghost sm" onClick={() => d({ t: "del", id: l.id })}>
                          Quitar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!lines.length && <p className="empty muted">Aún no hay libros en la venta.</p>}
            </div>
          </div>
        </div>

        <aside className="card side">
          <h2>Resumen</h2>
          <div className="sum" style={{ margin: "16px 0 20px" }}>
            <div>
              <span className="muted">Subtotal</span>
              <span>{money(sub)}</span>
            </div>
            <div>
              <span className="muted">Impuestos (15 %)</span>
              <span>{money(iva)}</span>
            </div>
            <div className="tot">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>
          <button type="button" className="btn pri full" onClick={pagar} disabled={busy}>
            {busy ? "Procesando…" : "Pagar"}
          </button>
        </aside>
      </div>

      {pick && (
        <Picker
          title="Añadir libro"
          sub="Elige un título disponible en stock."
          single
          items={libros.filter((b) => b.stock > 0)}
          nameKey="titulo"
          cols={[
            ["codigo", "Código"],
            ["titulo", "Título"],
            ["autor", "Autor"],
            ["stock", "Stock"],
            ["precio", "PVP", (r) => money(r.precio)],
          ]}
          filters={[
            ["autor", "Autor"],
            ["titulo", "Título"],
          ]}
          ph="Buscar por título, autor o código"
          onClose={() => setPick(false)}
          onSave={(id) => {
            d({ t: "add", id });
            setPick(false);
          }}
        />
      )}
    </section>
  );
}
