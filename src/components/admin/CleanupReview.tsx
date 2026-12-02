"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { removeProducts } from "@/app/admin/limpiar-actions";

export type CleanItem = { id: string; sku: string; brand: string; name: string; gender: string; price: number; status: string; images: string[] };

const KEY = "deivic-limpiar-v1";
const money = (n: number) => `$${n.toLocaleString("es-CO")}`;

/**
 * Revisión rápida, un producto a la vez y con la foto grande.
 * "Eliminar" lo marca y pasa al siguiente; "Conservar" solo pasa. Nada se borra hasta pulsar "Borrar marcados".
 * El avance se guarda en este navegador: puedes cerrar y seguir donde ibas.
 */
export default function CleanupReview({ items }: { items: CleanItem[] }) {
  const [all, setAll] = useState(items);
  const [brand, setBrand] = useState("");
  const [pos, setPos] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const brands = useMemo(() => Array.from(new Set(all.map((i) => i.brand).filter(Boolean))).sort(), [all]);
  const list = useMemo(() => (brand ? all.filter((i) => i.brand === brand) : all), [all, brand]);
  const item = list[pos];
  const isMarked = item ? marked.has(item.id) : false;

  // Recupera el avance guardado (marcados y producto en que ibas).
  useEffect(() => {
    const restore = () => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { marked: string[]; at: string } | null;
        if (saved) {
          const ids = new Set(items.map((i) => i.id));
          setMarked(new Set(saved.marked.filter((id) => ids.has(id))));
          const idx = items.findIndex((i) => i.id === saved.at);
          if (idx >= 0) setPos(idx);
        }
      } catch { /* sin almacenamiento: empieza desde cero */ }
      setLoaded(true);
    };
    const t = setTimeout(restore, 0);
    return () => clearTimeout(t);
  }, [items]);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify({ marked: [...marked], at: item?.id ?? "" })); } catch { /* ignorar */ }
  }, [loaded, marked, item?.id]);

  const go = useCallback((d: number) => { setPos((p) => Math.max(0, Math.min(list.length, p + d))); setPhoto(0); }, [list.length]);
  const decide = useCallback((remove: boolean) => {
    if (!item) return;
    setMarked((m) => { const n = new Set(m); if (remove) n.add(item.id); else n.delete(item.id); return n; });
    go(1);
  }, [item, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); decide(false); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "x" || e.key === "X" || e.key === "Delete") { e.preventDefault(); decide(true); }
      else if (e.key === "f" || e.key === "F") setPhoto((p) => (item && item.images.length ? (p + 1) % item.images.length : 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, go, item]);

  const deleteMarked = async () => {
    const ids = [...marked];
    if (!ids.length) return;
    if (!window.confirm(`Se borrarán ${ids.length} productos para siempre: base de datos, tallas y fotos. No se puede deshacer. ¿Continuar?`)) return;
    setBusy(true);
    setMsg(null);
    let deleted = 0;
    let local = 0;
    const gone = new Set<string>();
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      const r = await removeProducts(chunk);
      if (!r.ok) { setMsg({ ok: false, text: `${r.error} (se borraron ${deleted} antes del error)` }); break; }
      deleted += r.deleted;
      local += r.localFolders;
      chunk.forEach((id) => gone.add(id));
    }
    if (gone.size) {
      // La lista se acorta: el producto actual queda en la misma posición relativa.
      const before = list.slice(0, pos).filter((i) => gone.has(i.id)).length;
      setAll((a) => a.filter((i) => !gone.has(i.id)));
      setMarked((m) => { const n = new Set(m); gone.forEach((id) => n.delete(id)); return n; });
      setPos((p) => Math.max(0, p - before));
      setMsg((cur) => cur ?? { ok: true, text: `Listo: ${deleted} productos borrados${local ? ` y ${local} carpetas de fotos quitadas del proyecto` : ""}.` });
    }
    setBusy(false);
  };

  const btn = "btn !min-h-14 text-base font-extrabold";
  const done = pos >= list.length;

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Limpiar catálogo</h1>
          <p className="mt-1 text-sm text-muted">Una foto a la vez. <strong>Eliminar</strong> lo marca y pasa al siguiente; <strong>Conservar</strong> solo pasa. No se borra nada hasta que pulses “Borrar marcados”.</p>
        </div>
        <label className="text-sm font-bold">Marca
          <select value={brand} onChange={(e) => { setBrand(e.target.value); setPos(0); setPhoto(0); }} className="mt-1 block h-11 rounded-xl border border-line bg-paper px-3 font-normal">
            <option value="">Todas ({all.length})</option>
            {brands.map((b) => <option key={b} value={b}>{b} ({all.filter((i) => i.brand === b).length})</option>)}
          </select>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-concrete px-4 py-3 text-sm font-semibold">
        <span>{Math.min(pos + 1, list.length)} de {list.length}</span>
        <span className="text-danger">{marked.size} marcados para borrar</span>
        <button type="button" onClick={deleteMarked} disabled={busy || marked.size === 0} className="btn btn-primary !min-h-10 ml-auto disabled:opacity-40">
          {busy ? "Borrando…" : `Borrar marcados (${marked.size})`}
        </button>
      </div>

      {msg && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${msg.ok ? "bg-concrete" : "bg-danger text-white"}`}>{msg.text}</p>}

      {list.length === 0 ? (
        <p className="mt-10 text-center text-muted">No quedan productos para revisar.</p>
      ) : done ? (
        <div className="mt-10 rounded-2xl bg-concrete p-8 text-center">
          <p className="text-xl font-extrabold">Terminaste la revisión</p>
          <p className="mt-2 text-muted">{marked.size ? `Hay ${marked.size} productos marcados. Pulsa “Borrar marcados” para sacarlos.` : "No marcaste ninguno para borrar."}</p>
          <button type="button" onClick={() => { setPos(0); setPhoto(0); }} className="btn btn-ghost mt-5">Volver al inicio</button>
        </div>
      ) : item && (
        <section aria-label="Producto a revisar" className="mt-5">
          <div className={`relative overflow-hidden rounded-2xl bg-concrete ring-4 ${isMarked ? "ring-danger" : "ring-transparent"}`}>
            {item.images.length ? (
              // eslint-disable-next-line @next/next/no-img-element -- revisión rápida de fotos del proyecto
              <img key={item.images[photo]} src={item.images[photo]} alt={`${item.brand} ${item.name}`} className="mx-auto block max-h-[68vh] w-full object-contain" />
            ) : (
              <div className="grid h-80 place-items-center text-muted">Sin foto</div>
            )}
            {isMarked && <span className="absolute left-3 top-3 rounded-full bg-danger px-4 py-1.5 text-sm font-extrabold text-white">Marcado para eliminar</span>}
            {item.images.length > 1 && (
              <button type="button" onClick={() => setPhoto((p) => (p + 1) % item.images.length)} className="absolute bottom-3 right-3 rounded-full bg-white/90 px-4 py-2 text-sm font-bold shadow">
                Foto {photo + 1}/{item.images.length} · cambiar
              </button>
            )}
          </div>
          {/* precarga la siguiente para que el paso sea inmediato */}
          {list[pos + 1]?.images[0] && (
            // eslint-disable-next-line @next/next/no-img-element -- precarga
            <img src={list[pos + 1].images[0]} alt="" aria-hidden className="hidden" />
          )}

          <div className="mt-4">
            <p className="text-xl font-extrabold">{item.name}</p>
            <p className="mt-1 text-sm text-muted">{item.brand} · {item.gender} · {money(item.price)} · <span className="font-mono">{item.sku}</span>{item.status !== "active" ? ` · ${item.status === "draft" ? "borrador" : "quitado"}` : ""}</p>
          </div>

          <div className="mt-5 grid grid-cols-[auto_1fr_1fr] gap-3">
            <button type="button" onClick={() => go(-1)} disabled={pos === 0} className={`${btn} btn-ghost disabled:opacity-40`} aria-label="Producto anterior">← Atrás</button>
            <button type="button" onClick={() => decide(true)} className={`${btn} bg-danger text-white`}>Eliminar</button>
            <button type="button" onClick={() => decide(false)} className={`${btn} btn-primary`}>Conservar →</button>
          </div>
          <p className="mt-3 text-center text-xs text-muted">Teclado: → conservar · X o Supr eliminar · ← atrás · F cambiar foto</p>
        </section>
      )}
    </div>
  );
}
