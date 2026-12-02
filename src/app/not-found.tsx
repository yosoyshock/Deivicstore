import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="text-gold font-extrabold text-sm tracking-[0.2em]">404</p>
      <h1 className="mt-2 text-3xl md:text-4xl font-extrabold">Esta página no existe</h1>
      <p className="text-muted mt-2">Puede que el par ya no esté disponible.</p>
      <Link href="/tenis" className="btn btn-primary mt-6">Ver todos los tenis</Link>
    </div>
  );
}
