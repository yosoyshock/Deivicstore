/* eslint-disable @next/next/no-img-element -- imágenes temporales locales (ver lib/placeholders.ts) */
import Link from "next/link";
import { pickStyleImage } from "@/lib/placeholders";

export default function StyleTile({ href, label, img, index }: { href: string; label: string; img: string; index: number }) {
  return (
    <Link href={href} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-concrete">
        <img src={pickStyleImage(index, img)} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
      </div>
      <p className="mt-3 text-[12px] font-medium tracking-[0.2em] uppercase">{label}</p>
    </Link>
  );
}
