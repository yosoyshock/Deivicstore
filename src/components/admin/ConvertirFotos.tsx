"use client";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toWebp } from "@/lib/image-client";
import { imageUrl } from "@/lib/supabase/env";

/**
 * Convierte las fotos antiguas (.jpg/.png) del catálogo a .webp reducido (máx. 1400 px), igual que las que sube el Importador,
 * para que TODAS se sirvan igual (directo de Supabase) y no dependan del optimizador de Vercel.
 * Solo cambia la ruta de la foto (product_images.path): no toca precios, tallas ni nada más. Se puede repetir: salta lo ya convertido.
 * Las .jpg viejas quedan en el almacenamiento hasta que se revise todo (después se borran con "Limpiar").
 */
const ANTIGUA = /\.(jpe?g|png)$/i;
const PAGE = 1000;

export default function ConvertirFotos() {
  const [estado, setEstado] = useState("");
  const [pend, setPend] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const parar = useRef(false);

  async function pendientes() {
    const supabase = createClient();
    const rutas = new Set<string>();
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase.from("product_images").select("path").order("path").range(from, from + PAGE - 1);
      if (error) throw error;
      for (const r of data ?? []) if (ANTIGUA.test(r.path) && !/^https?:\/\//.test(r.path) && !r.path.startsWith("/")) rutas.add(r.path);
      if (!data || data.length < PAGE) break;
    }
    return [...rutas];
  }

  async function contar() {
    setEstado("Contando…");
    try { const r = await pendientes(); setPend(r.length); setEstado(r.length ? "" : "No hay fotos antiguas: todo está en webp."); }
    catch (e) { setEstado("Error: " + (e instanceof Error ? e.message : "desconocido")); }
  }

  async function convertir(limite: number) {
    parar.current = false; setBusy(true); setLog([]);
    const supabase = createClient();
    try {
      const todas = await pendientes(); setPend(todas.length);
      const lista = todas.slice(0, limite);
      let hechas = 0, fallos = 0, kbAntes = 0, kbDespues = 0;
      for (const path of lista) {
        if (parar.current) break;
        setEstado(`Convirtiendo ${hechas + fallos + 1} de ${lista.length}…`);
        try {
          const resp = await fetch(imageUrl(path), { cache: "no-store" });
          if (!resp.ok) throw new Error(`no se pudo leer (${resp.status})`);
          const orig = await resp.blob();
          const blob = await toWebp(new File([orig], "f", { type: orig.type || "image/jpeg" }));
          // Nunca se pisa una foto existente: si ya hay un .webp con ese nombre, se usa otro (-w, -w2…).
          let nuevo = path.replace(ANTIGUA, ".webp");
          for (let n = 1; ; n++) {
            const { error: e1 } = await supabase.storage.from("catalog").upload(nuevo, blob, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
            if (!e1) break;
            if (!/exists|duplicate/i.test(e1.message) || n > 5) throw e1;
            nuevo = path.replace(ANTIGUA, `-w${n === 1 ? "" : n}.webp`);
          }
          const { error: e2, count } = await supabase.from("product_images").update({ path: nuevo }, { count: "exact" }).eq("path", path);
          if (e2) throw e2;
          if (!count) throw new Error("no se actualizó ninguna fila (permisos)");
          kbAntes += orig.size / 1024; kbDespues += blob.size / 1024; hechas++;
        } catch (e) {
          fallos++; setLog((l) => [...l.slice(-30), `${path}: ${e instanceof Error ? e.message : "error"}`]);
          if (fallos >= 5) { setEstado("Se detuvo por 5 errores seguidos. Revisa el detalle."); break; }
        }
      }
      setEstado(`Listo: ${hechas} convertidas, ${fallos} con error. Peso ${Math.round(kbAntes / 1024)} MB → ${Math.round(kbDespues / 1024)} MB.`);
      setPend(todas.length - hechas);
    } catch (e) { setEstado("Error: " + (e instanceof Error ? e.message : "desconocido")); }
    setBusy(false);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-extrabold">Convertir fotos antiguas a webp</h1>
      <p className="mt-2 text-ink-soft">Deja todas las fotos del catálogo con el mismo formato (webp, máx. 1400 px), servidas directo desde Supabase. Solo cambia la ruta de la foto; precios y tallas no se tocan.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={contar} className="btn btn-ghost !min-h-11">Contar pendientes</button>
        <button type="button" disabled={busy} onClick={() => convertir(3)} className="btn btn-ghost !min-h-11">Probar con 3</button>
        <button type="button" disabled={busy} onClick={() => convertir(100000)} className="btn btn-primary !min-h-11">Convertir todas</button>
        {busy && <button type="button" onClick={() => (parar.current = true)} className="btn btn-ghost !min-h-11">Parar</button>}
      </div>
      {pend !== null && <p className="mt-4 font-semibold">Fotos antiguas pendientes: {pend}</p>}
      {estado && <p className="mt-2" role="status">{estado}</p>}
      {log.length > 0 && <pre className="mt-3 rounded-xl bg-concrete p-3 text-xs overflow-x-auto" role="alert">{log.join("\n")}</pre>}
    </div>
  );
}
