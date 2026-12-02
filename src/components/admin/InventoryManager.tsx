"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { deleteOrphanFiles, purgeArchived, scanOrphanFiles, setProductsStatus } from "@/app/admin/actions";
import { cop } from "@/lib/config";
import { GENDER_LABEL, type Gender } from "@/lib/products";

export type InvRow = {
  id: string;
  name: string;
  brand: string;
  gender: string;
  category: string;
  sku: string;
  price: number;
  sale: number | null;
  status: "active" | "draft" | "archived";
  image: string;
  stock: number;
  missing: string[];
};

type Tab = "active" | "draft" | "archived";
type Kind = "hide" | "remove" | "activate" | "purge";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "active", label: "En la tienda", hint: "Lo que ven los clientes ahora." },
  { id: "draft", label: "Ocultos", hint: "Quitados por un tiempo (por ejemplo, sin unidades). Se reactivan con “Activar”." },
  { id: "archived", label: "Quitados", hint: "Ya no se venden. Puedes reactivarlos o borrarlos para siempre." },
];
const STEP = 30;
const NEXT_STATUS: Record<Exclude<Kind, "purge">, Row["status"]> = { hide: "draft", remove: "archived", activate: "active" };
type Row = InvRow;

const mb = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** `demo` = vista previa local: todo funciona en pantalla pero no toca Supabase. */
export default function InventoryManager({ initial, demo = false }: { initial: InvRow[]; demo?: boolean }) {
  const [rows, setRows] = useState(initial);
  const [tab, setTab] = useState<Tab>("active");
  const [brand, setBrand] = useState("");
  const [gender, setGender] = useState("");
  const [q, setQ] = useState("");
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [shown, setShown] = useState(STEP);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [scan, setScan] = useState<{ count: number; bytes: number; sample: string[] } | null>(null);

  const inTab = useMemo(() => rows.filter((r) => r.status === tab), [rows, tab]);
  const brands = useMemo(() => {
    const m = new Map<string, number>();
    inTab.forEach((r) => m.set(r.brand || "Sin marca", (m.get(r.brand || "Sin marca") ?? 0) + 1));
    return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [inTab]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return inTab.filter((r) => {
      if (brand && (r.brand || "Sin marca") !== brand) return false;
      if (gender && r.gender !== gender) return false;
      if (onlyIncomplete && r.missing.length === 0) return false;
      if (t && !`${r.name} ${r.sku} ${r.brand}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [inTab, brand, gender, q, onlyIncomplete]);

  const visible = list.slice(0, shown);
  const selected = list.filter((r) => sel.has(r.id)).map((r) => r.id);
  const allVisibleSelected = visible.length > 0 && visible.every((r) => sel.has(r.id));

  const resetView = () => { setShown(STEP); setSel(new Set()); setMsg(null); };
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSel((s) => { const n = new Set(s); visible.forEach((r) => (allVisibleSelected ? n.delete(r.id) : n.add(r.id))); return n; });

  const run = (ids: string[], kind: Kind) => {
    if (!ids.length) return;
    const first = rows.find((r) => r.id === ids[0]);
    const what = ids.length === 1 ? `“${first?.name}”` : `${ids.length} productos`;
    const text =
      kind === "hide" ? `¿Ocultar ${what} de la tienda por ahora? Dejan de verse en el momento y los reactivas cuando quieras desde “Ocultos”.`
      : kind === "remove" ? `¿Quitar ${what}? Ya no se venden. Siguen guardados en “Quitados” por si los necesitas.`
      : kind === "activate" ? `¿Activar ${what}? Vuelven a verse en la tienda.`
      : `¿Borrar ${what} para siempre? También se borran sus fotos. No se puede deshacer.`;
    if (!confirm(text)) return;
    start(async () => {
      const r = demo
        ? { ok: true as const, changed: ids.length }
        : kind === "purge" ? await purgeArchived(ids) : await setProductsStatus(ids, NEXT_STATUS[kind]);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      const done = new Set(ids);
      const n = r.changed ?? ids.length;
      setRows((all) => kind === "purge" ? all.filter((x) => !done.has(x.id)) : all.map((x) => (done.has(x.id) ? { ...x, status: NEXT_STATUS[kind] } : x)));
      setSel(new Set());
      setMsg({
        ok: true,
        text:
          kind === "hide" ? `Listo: ${n} oculto(s). Se reactivan desde la pestaña “Ocultos”.`
          : kind === "remove" ? `Listo: ${n} quitado(s) de la tienda.`
          : kind === "activate" ? `Listo: ${n} activado(s) en la tienda.${n < ids.length ? ` ${ids.length - n} no se activaron por datos incompletos.` : ""}`
          : `Listo: ${n} borrado(s) para siempre.`,
      });
    });
  };

  const doScan = () => start(async () => {
    if (demo) return setScan({ count: 0, bytes: 0, sample: [] });
    const r = await scanOrphanFiles();
    if (!r.ok) return setMsg({ ok: false, text: r.error });
    setScan({ count: r.count ?? 0, bytes: r.bytes ?? 0, sample: r.sample ?? [] });
  });
  const doClean = () => {
    if (!scan?.count || !confirm(`¿Borrar ${scan.count} archivo(s) sin uso (${mb(scan.bytes)})? Ningún producto los usa. No se puede deshacer.`)) return;
    start(async () => {
      const r = demo ? { ok: true as const, count: 0 } : await deleteOrphanFiles();
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setScan(null);
      setMsg({ ok: true, text: `Listo: ${r.count ?? 0} archivo(s) sin uso borrados.` });
    });
  };

  const input = "h-11 rounded-xl border border-line px-3 text-[15px] bg-paper focus:border-ink outline-none";
  const count = (t: Tab) => rows.filter((r) => r.status === t).length;
  const small = "btn !min-h-10 !px-4 !text-[11px]";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Ajuste de inventario</h1>
        <Link href={demo ? "/admin/vista-previa/nuevo" : "/admin/inventario/nuevo"} className="btn btn-primary !min-h-11">+ Agregar referencia</Link>
      </div>
      {demo && <p className="mt-3 rounded-xl bg-concrete px-4 py-3 text-sm font-semibold">Vista previa local: puedes probar todo, pero no se guarda nada. En el panel real los cambios se aplican en la tienda.</p>}

      <div role="tablist" aria-label="Estado" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setBrand(""); resetView(); }}
            className={`px-4 py-3 text-sm font-bold whitespace-nowrap -mb-px border-b-2 ${tab === t.id ? "border-ink" : "border-transparent text-muted"}`}>
            {t.label} <span className="font-normal text-muted">({count(t.id)})</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{TABS.find((t) => t.id === tab)?.hint}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block"><span className="sr-only">Marca</span>
          <select className={`${input} w-full`} value={brand} onChange={(e) => { setBrand(e.target.value); resetView(); }}>
            <option value="">Todas las marcas ({inTab.length})</option>
            {brands.map(([b, n]) => <option key={b} value={b}>{b} ({n})</option>)}
          </select></label>
        <label className="block"><span className="sr-only">Género</span>
          <select className={`${input} w-full`} value={gender} onChange={(e) => { setGender(e.target.value); resetView(); }}>
            <option value="">Todos los géneros</option>
            {(Object.keys(GENDER_LABEL) as Gender[]).map((g) => <option key={g} value={g}>{GENDER_LABEL[g]}</option>)}
          </select></label>
        <label className="block lg:col-span-2"><span className="sr-only">Buscar</span>
          <input className={`${input} w-full`} placeholder="Buscar por nombre o referencia" value={q} onChange={(e) => { setQ(e.target.value); resetView(); }} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5 accent-black" checked={onlyIncomplete} onChange={(e) => { setOnlyIncomplete(e.target.checked); resetView(); }} />Mostrar solo los incompletos (sin marca, nombre, precio o foto)</label>

      {msg && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${msg.ok ? "bg-concrete" : "bg-danger text-white"}`}>{msg.text}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3 sticky top-0 z-10 bg-paper py-3 border-y border-line">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5 accent-black" checked={allVisibleSelected} onChange={toggleAll} />Seleccionar los {visible.length} visibles</label>
        <span className="text-sm text-muted">{list.length} resultado(s){selected.length ? ` · ${selected.length} seleccionado(s)` : ""}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {tab === "active" && <button disabled={!selected.length || pending} onClick={() => run(selected, "hide")} className={`${small} btn-ghost`}>Ocultar por ahora</button>}
          {tab !== "active" && <button disabled={!selected.length || pending} onClick={() => run(selected, "activate")} className={`${small} btn-primary`}>Activar</button>}
          {tab !== "archived" && <button disabled={!selected.length || pending} onClick={() => run(selected, "remove")} className={`${small} btn-ghost`}>Quitar (ya no se vende)</button>}
          {tab === "archived" && <button disabled={!selected.length || pending} onClick={() => run(selected, "purge")} className={`${small} btn-ghost`}>Borrar para siempre</button>}
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-concrete p-8 text-center">No hay productos con esos filtros.</p>
      ) : (
        <ul className="divide-y divide-line">
          {visible.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <input type="checkbox" aria-label={`Seleccionar ${r.name}`} className="size-6 accent-black shrink-0" checked={sel.has(r.id)} onChange={() => toggle(r.id)} />
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-concrete">
                <Image src={r.image} alt="" fill sizes="64px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{r.name}</p>
                <p className="text-sm text-muted truncate">{r.brand || "Sin marca"} · {GENDER_LABEL[r.gender as Gender] ?? r.gender} · {r.sku}</p>
                <p className="text-sm">{cop(r.sale ?? r.price)}{r.sale && <span className="text-muted line-through ml-2">{cop(r.price)}</span>} <span className="text-muted">· {r.stock} u.</span></p>
                {r.missing.length > 0 && <p className="mt-1 text-xs font-bold text-danger">Incompleto: falta {r.missing.join(", ").toLowerCase()}</p>}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                {!demo && <Link href={`/admin/productos/${r.id}`} className={`${small} btn-ghost`}>Editar</Link>}
                {r.status === "active" && <button disabled={pending} onClick={() => run([r.id], "hide")} className={`${small} btn-ghost`}>Ocultar</button>}
                {r.status !== "active" && <button disabled={pending} onClick={() => run([r.id], "activate")} className={`${small} btn-primary`}>Activar</button>}
                {r.status !== "archived" && <button disabled={pending} onClick={() => run([r.id], "remove")} className={`${small} btn-primary`}>Quitar</button>}
                {r.status === "archived" && <button disabled={pending} onClick={() => run([r.id], "purge")} className={`${small} btn-ghost`}>Borrar</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.length > shown && (
        <div className="mt-6 text-center"><button onClick={() => setShown((n) => n + STEP)} className="btn btn-ghost">Ver más ({list.length - shown})</button></div>
      )}

      <details className="mt-12 rounded-2xl border border-line p-5">
        <summary className="cursor-pointer font-extrabold">Limpiar archivos</summary>
        <p className="mt-3 text-sm text-muted">Busca fotos guardadas que ya no usa ningún producto (por ejemplo, de referencias que borraste) y las elimina. Las fotos en uso no se tocan.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button onClick={doScan} disabled={pending} className="btn btn-ghost !min-h-11">{pending && !scan ? "Buscando…" : "Buscar archivos sin uso"}</button>
          {scan && scan.count === 0 && <span className="text-sm font-semibold">No hay archivos sin uso. Todo está limpio.</span>}
          {scan && scan.count > 0 && (
            <>
              <span className="text-sm font-semibold">{scan.count} archivo(s) sin uso · {mb(scan.bytes)}</span>
              <button onClick={doClean} disabled={pending} className="btn btn-primary !min-h-11">Borrar archivos sin uso</button>
            </>
          )}
        </div>
        {scan && scan.count > 0 && scan.sample.length > 0 && <p className="mt-3 text-xs text-muted break-all">Ejemplos: {scan.sample.join(" · ")}</p>}
      </details>
    </div>
  );
}
