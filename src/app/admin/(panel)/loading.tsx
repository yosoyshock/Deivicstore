export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-4">
      <div className="h-8 w-56 rounded-lg bg-concrete animate-pulse" />
      <div className="h-14 rounded-xl bg-concrete animate-pulse" />
      <div className="h-14 rounded-xl bg-concrete animate-pulse" />
      <div className="h-14 rounded-xl bg-concrete animate-pulse" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
