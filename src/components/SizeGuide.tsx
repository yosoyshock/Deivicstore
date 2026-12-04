import { SIZE_GUIDE_HOMBRES, SIZE_GUIDE_MUJERES, type SizeRow } from "@/lib/products";

function Table({ title, rows, usLabel }: { title: string; rows: SizeRow[]; usLabel: string }) {
  return (
    <div className="rounded-2xl border border-line overflow-hidden">
      <h3 className="bg-ink text-white text-sm font-extrabold uppercase tracking-wider px-4 py-2.5">{title}</h3>
      <table className="w-full text-sm text-center">
        <thead>
          <tr className="text-muted border-b border-line">
            <th className="py-2 font-semibold">EUR</th>
            <th className="font-semibold">Colombia</th>
            <th className="font-semibold">{usLabel}</th>
            <th className="font-semibold">Pie (cm)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.eur} className="border-b border-line/60 last:border-0 odd:bg-concrete/50">
              <td className="py-2.5 font-bold">{r.eur}</td>
              <td className="font-bold">{r.col}</td>
              <td>{r.us}</td>
              <td>{r.cm}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SizeGuide() {
  return (
    <div>
      <p className="text-ink-soft leading-relaxed">
        Guíate siempre por la medida <strong>EUR o FR</strong> que aparece en la lengüeta de tus zapatillas favoritas. Es la talla más exacta del mercado y la que usamos para enviarte tu pedido sin errores.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Table title="Hombres" rows={SIZE_GUIDE_HOMBRES} usLabel="US hombre" />
        <Table title="Mujeres" rows={SIZE_GUIDE_MUJERES} usLabel="US mujer" />
      </div>
      <p className="text-muted text-xs mt-3">La equivalencia EUR = Colombia es la de la tienda. US y centímetros son aproximados y pueden variar un poco según la marca y la horma.</p>

      <h3 className="mt-6 font-extrabold">Cómo medir tu pie</h3>
      <ol className="mt-2 list-decimal pl-5 space-y-1 text-ink-soft text-sm leading-relaxed">
        <li>Apoya el pie sobre una hoja pegada a la pared, con el talón contra la pared.</li>
        <li>Marca la punta del dedo más largo y mide en centímetros hasta la pared.</li>
        <li>Mide los dos pies y usa el más largo. Si quedas entre dos tallas, escoge la mayor.</li>
      </ol>

      <h3 className="mt-6 font-extrabold">Cambios</h3>
      <ul className="mt-2 space-y-1 text-ink-soft text-sm leading-relaxed">
        <li>👍 Realizamos cambios de talla.</li>
        <li>👎 Sujetos a disponibilidad de inventario.</li>
      </ul>
    </div>
  );
}
