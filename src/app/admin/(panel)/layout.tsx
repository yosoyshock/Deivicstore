import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import LogoutButton from "@/components/admin/LogoutButton";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  await connection(); // se renderiza en cada visita (depende de la sesión)
  if (!supabaseConfigured) redirect("/admin/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/admin/login");
  const { data: isAdmin, error } = await supabase.rpc("is_admin");

  if (error || !isAdmin) {
    return (
      <div className="container-x py-14 max-w-xl">
        <h1 className="text-2xl font-extrabold">Tu cuenta aún no es administradora</h1>
        <p className="mt-3 text-ink-soft">
          Entraste como <strong>{data.user.email}</strong>. Para dar permiso, ejecuta en el SQL Editor de Supabase:
        </p>
        <pre className="mt-3 rounded-xl bg-concrete p-4 text-sm overflow-x-auto">{`insert into admin_emails (email) values ('${data.user.email}') on conflict do nothing;`}</pre>
        {error && <p className="mt-3 text-danger text-sm font-semibold">Aviso: {error.message}. Si dice que la función no existe, ejecuta primero 01-setup.sql.</p>}
        <div className="mt-6"><LogoutButton /></div>
      </div>
    );
  }

  return (
    <div className="container-x py-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line pb-4">
        <p className="font-extrabold text-lg">Administración</p>
        <nav aria-label="Administración" className="flex flex-wrap gap-5 text-[15px] font-semibold">
          <Link href="/admin/inventario" className="hover:text-gold">Inventario</Link>
          <Link href="/admin" className="hover:text-gold">Productos</Link>
          <Link href="/admin/productos/nuevo" className="hover:text-gold">Nuevo producto</Link>
          <Link href="/admin/importar" className="hover:text-gold">Importar Excel/CSV</Link>
          <Link href="/admin/buscar-foto" className="hover:text-gold">Buscar por foto</Link>
          <Link href="/admin/limpiar" className="hover:text-gold">Limpiar</Link>
          <Link href="/admin/convertir-fotos" className="hover:text-gold">Convertir fotos</Link>
          <Link href="/admin/pedidos" className="hover:text-gold">Pedidos</Link>
        </nav>
        <div className="ml-auto flex items-center gap-4 text-sm"><span className="text-muted hidden sm:inline">{data.user.email}</span><LogoutButton /></div>
      </div>
      <div className="pt-8">{children}</div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="container-x py-14" aria-busy="true">Cargando panel…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
