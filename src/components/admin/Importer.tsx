"use client";
import { useState } from "react";
import { importProducts } from "@/app/admin/actions";
import { readSheet } from "read-excel-file/browser";
import { createClient } from "@/lib/supabase/client";
import { photoTarget, toWebp } from "@/lib/image-client";
import { photoName } from "@/lib/admin-types";
import { CSV_COLUMNS, parseCsv, rowsToProducts, type ParsedRow } from "@/lib/csv";

export default function Importer() {
  const [items, setItems] = useState<ParsedRow[]>([]);
  const [headerError, setHeaderError] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<{ sku: string; error?: string }[] | null>(null);
  const [fatal, setFatal] = useState("");
  const [fotos, setFotos] = useState<Map<string, File[]>>(new Map());
  const [progress, setProgress] = useState("");

  // Carpeta con subcarpetas por SKU: <SKU>/1.jpg, 2.jpg... (la 1 es la principal). Se acepta también la carpeta "fotos" que la contiene.
  const onFolder = (list: FileList | null) => {
    const m = new Map<string, File[]>();
    for (const f of Array.from(list ?? [])) {
      if (!/\.(jpe?g|png|webp|avif)$/i.test(f.name)) continue;
      const parts = ((f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name).split("/");
      const sku = parts.length >= 2 ? parts[parts.length - 2] : "";
      if (!sku) continue;
      m.set(sku, [...(m.get(sku) ?? []), f]);
    }
    for (const [k, v] of m) m.set(k, v.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })));
    setFotos(m);
  };

  const onFile = async (f: File | undefined) => {
    setReport(null);
    setFatal("");
    if (!f) return;
    let rows: string[][];
    try {
      if (/\.xlsx$/i.test(f.name)) {
        const data = await readSheet(f);
        rows = data.map((row) => row.map((c) => (c === null || c === undefined ? "" : typeof c === "boolean" ? (c ? "sí" : "no") : String(c))));
      } else {
        rows = parseCsv(await f.text());
      }
    } catch {
      setItems([]);
      setHeaderError("No pude leer el archivo. Usa la plantilla de Excel (.xlsx) o un CSV.");
      return;
    }
    const r = rowsToProducts(rows);
    setHeaderError(r.headerError ?? "");
    setItems(r.items);
  };

  const valid = items.filter((i) => !i.error);
  const run = async () => {
    setBusy(true);
    setFatal("");
    const all: { sku: string; error?: string }[] = [];
    const supabase = createClient();
    const prods = valid.map((v) => v.product);
    for (let n = 0; n < prods.length; n++) {
      const pr = prods[n];
      const files = fotos.get(pr.sku);
      if (!files?.length) continue;
      setProgress(`Subiendo fotos ${n + 1} de ${prods.length}: ${pr.name}`);
      try {
        const paths: string[] = [];
        const { folder, taken } = await photoTarget(supabase, pr);
        for (let i = 0; i < files.length; i++) {
          const blob = await toWebp(files[i]);
          const file = photoName(i + 1, taken);
          taken.add(file);
          const path = `${folder}/${file}`;
          const { error: e } = await supabase.storage.from("catalog").upload(path, blob, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
          if (e) throw e;
          paths.push(path);
        }
        pr.images = paths;
      } catch (e) {
        setFatal(`No se pudieron subir las fotos de ${pr.sku}: ${e instanceof Error ? e.message : "error"}`);
        setBusy(false); setProgress("");
        return;
      }
    }
    setProgress("Guardando productos…");
    for (let i = 0; i < prods.length; i += 25) {
      const r = await importProducts(prods.slice(i, i + 25));
      if (!r.ok) { setFatal(r.error ?? "Error al importar."); break; }
      all.push(...r.results);
    }
    setReport(all);
    setProgress("");
    setBusy(false);
  };

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">Importar catálogo</h1>
        <p className="mt-2 text-ink-soft">Descarga la plantilla de Excel, llénala (una fila por par y color) y súbela aquí. Si el SKU ya existe, se actualiza ese producto; si no, se crea.</p>
        <a href="/plantilla-catalogo.xlsx" download className="btn btn-primary !min-h-11 mt-4">Descargar plantilla de Excel</a>
      </div>

      <details className="rounded-2xl bg-concrete p-5 text-sm">
        <summary className="font-bold cursor-pointer">¿Qué lleva cada columna?</summary>
        <ul className="mt-3 grid sm:grid-cols-2 gap-x-8 gap-y-1.5">
          <li><strong>SKU, Nombre, Precio</strong>: obligatorias.</li>
          <li><strong>Marca / línea</strong>: para filtrar por marca.</li>
          <li><strong>Género</strong>: hombre, mujer, unisex.</li>
          <li><strong>Estilo</strong>: lifestyle, running, botas, retro.</li>
          <li><strong>Color</strong>, <strong>Grupo de color</strong> (filtro) y <strong>Tono (hex)</strong>.</li>
          <li><strong>Precio promo</strong>: opcional, menor al precio.</li>
          <li><strong>Nuevo</strong> y <strong>Más pedido</strong>: Sí / No.</li>
          <li><strong>Estado</strong>: publicado, borrador, archivado.</li>
          <li><strong>T35 a T44</strong>: pares disponibles por talla.</li>
          <li><strong>Fotos</strong>: opcional (enlaces con |). Mejor súbelas desde cada producto.</li>
        </ul>
        <p className="mt-3 text-muted">Columnas: {CSV_COLUMNS.join(", ")}. También se acepta un CSV con esas mismas columnas.</p>
      </details>

      <div>
        <label htmlFor="csv" className="block text-sm font-bold mb-2">Archivo de Excel (.xlsx) o CSV</label>
        <input id="csv" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => onFile(e.target.files?.[0])} className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-5 file:py-3 file:font-bold file:text-white" />
      </div>

      <div>
        <label htmlFor="fotos" className="block text-sm font-bold mb-2">Carpeta de fotos (opcional): una subcarpeta por SKU</label>
        <input id="fotos" type="file" multiple {...({ webkitdirectory: "" } as object)} onChange={(e) => onFolder(e.target.files)} className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-5 file:py-3 file:font-bold file:text-white" />
        {fotos.size > 0 && <p className="mt-2 text-sm text-muted">{fotos.size} productos con fotos ({[...fotos.values()].reduce((n, a) => n + a.length, 0)} imágenes). La foto 1 de cada carpeta es la principal.</p>}
      </div>

      {headerError && <p role="alert" className="text-danger font-semibold">{headerError}</p>}

      {items.length > 0 && (
        <section aria-label="Vista previa">
          <p className="font-bold">{valid.length} listos para importar{items.length - valid.length > 0 && <span className="text-danger"> · {items.length - valid.length} con errores (se omiten)</span>}</p>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-muted border-b border-line"><th className="p-2">Fila</th><th>SKU</th><th>Marca</th><th>Nombre</th><th>Color</th><th>Precio</th><th>Stock</th><th>Resultado</th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.line} className="border-b border-line/60">
                    <td className="p-2">{i.line}</td><td className="font-mono">{i.product.sku}</td><td>{i.product.brand}</td><td>{i.product.name}</td><td>{i.product.color_name}</td>
                    <td>{i.product.price_cop.toLocaleString("es-CO")}</td><td>{i.product.sizes.reduce((n, s) => n + s.stock, 0)}</td>
                    <td className={i.error ? "text-danger font-semibold" : "text-ok font-semibold"}>{i.error ?? "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={run} disabled={busy || valid.length === 0} className="btn btn-primary mt-5">{busy ? "Importando…" : `Importar ${valid.length} productos`}</button>
          {progress && <p className="mt-3 text-sm font-semibold" role="status">{progress}</p>}
        </section>
      )}

      {fatal && <p role="alert" className="text-danger font-semibold">{fatal}</p>}
      {report && (
        <section aria-label="Resultado" className="rounded-2xl bg-concrete p-5">
          <p className="font-extrabold">Listo: {report.filter((r) => !r.error).length} importados, {report.filter((r) => r.error).length} con error.</p>
          <ul className="mt-2 text-sm space-y-1">{report.filter((r) => r.error).map((r) => <li key={r.sku} className="text-danger">{r.sku}: {r.error}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
