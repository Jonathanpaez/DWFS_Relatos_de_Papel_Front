// Utilidades del área administrativa.

export const ADMIN_BASE = "/admin";
export const adminPath = (p = "") => (p ? `${ADMIN_BASE}/${p}` : ADMIN_BASE);

export const norm = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const money = (n) => "$ " + Number(n || 0).toFixed(2);
export const fdate = (s) => (s ? s.split("-").reverse().join("/") : "");
export const hoy = () => new Date().toISOString().slice(0, 10);
export const kb = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");

export const csv = (name, head, rows) => {
  const q = (v) => {
    let s = String(v ?? "");
    if (/^[=+@]/.test(s)) s = "'" + s; // evita inyección de fórmulas en Excel
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + [head, ...rows].map((r) => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" })
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
