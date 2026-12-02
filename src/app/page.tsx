import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import TopSeller from "@/components/TopSeller";
import Carousel from "@/components/Carousel";
import ShelfCard from "@/components/ShelfCard";
import StyleTile from "@/components/StyleTile";
import { getCatalog } from "@/lib/catalog";
import { STORE } from "@/lib/config";
import { pickHeroImage } from "@/lib/placeholders";

const CATS = [
  { cat: "lifestyle", href: "/tenis?cat=lifestyle", label: "Lifestyle" },
  { cat: "running", href: "/tenis?cat=running", label: "Running" },
  { cat: "retro", href: "/tenis?cat=retro", label: "Retro" },
  { cat: "botas", href: "/tenis?cat=botas", label: "Botas" },
];

const STEPS = [
  { n: "01", t: "Escoge tu par", d: "Navega por estilo, género, color y talla. Todo lo que ves está disponible." },
  { n: "02", t: "Arma tu carrito", d: "Agrega lo que te guste y llena tus datos. No pagas en la página." },
  { n: "03", t: "Cierra por WhatsApp", d: "Te llega todo escrito al chat. Confirmamos, pagas por Nequi o transferencia y te lo mandamos gratis." },
];

function Head({ id, title, href, cta }: { id: string; title: string; href?: string; cta?: string }) {
  return (
    <Reveal className="text-center">
      <h2 id={id} className="section-title">{title}</h2>
      {href && (
        <Link href={href} className="inline-block mt-4 text-[11px] font-medium tracking-[0.22em] uppercase border-b border-ink pb-0.5 hover:opacity-60">
          {cta ?? "Ver todo"}
        </Link>
      )}
    </Reveal>
  );
}

export default async function Home() {
  const { products } = await getCatalog();
  const news = products.filter((p) => p.isNew).slice(0, 10);
  const best = products.filter((p) => p.bestseller);
  const sale = products.filter((p) => p.salePrice).slice(0, 10);
  const heroImg = (news[0] ?? products[0])?.images[0];
  const wa = `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent("Hola Deivic Store, quiero que me ayuden a escoger unos tenis.")}`;

  return (
    <>
      {/* HERO: banner a ancho completo en 16:9, como la referencia. En móvil el texto va debajo de la imagen. */}
      <section className="relative">
        <div className="relative aspect-video bg-ink overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen temporal local (ver lib/placeholders.ts) */}
          <img src={pickHeroImage(heroImg)} alt="" fetchPriority="high" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
          <div aria-hidden className="hidden md:block absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        </div>
        <div className="hero-in text-center px-6 py-10 md:py-0 md:absolute md:inset-x-0 md:bottom-0 md:pb-14 text-ink md:text-white">
          <p className="eyebrow md:!text-white/80">Bogotá · Envío gratis</p>
          <h1 className="keep mt-4 text-[1.5rem] md:text-[2.5rem] lg:text-5xl font-light uppercase tracking-[0.1em] leading-[1.25] text-balance">
            Tenis con flow,<br />directo a tu casa
          </h1>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/tenis" className="btn btn-primary md:!bg-white md:!text-ink md:hover:!bg-white/85">Ver los tenis</Link>
            <Link href="/tenis?oferta=1" className="btn btn-ghost md:!border-white md:!text-white md:hover:!bg-white md:hover:!text-ink">Promociones</Link>
          </div>
        </div>
      </section>

      {/* ESTILOS */}
      <section className="container-x mt-24" aria-labelledby="cats">
        <Head id="cats" title="Escoge tu estilo" />
        <div className="mt-10">
          <Carousel label="Estilos">
            {CATS.filter((c) => products.some((p) => p.category === c.cat)).map((c, i) => <StyleTile key={c.href} href={c.href} label={c.label} img={products.find((p) => p.category === c.cat)!.images[0]} index={i} />)}
          </Carousel>
        </div>
      </section>

      {/* LOS MÁS PEDIDOS */}
      {best.length > 0 && (
        <section className="container-x mt-28" aria-labelledby="best">
          <Head id="best" title="Los más pedidos" />
          <TopSeller products={best} />
        </section>
      )}

      {/* CÓMO PEDIR */}
      <section className="mt-28 border-y border-line bg-sand" aria-labelledby="como">
        <div className="container-x py-20">
          <Head id="como" title="Pides en tres pasos" />
          <ol className="mt-14 grid md:grid-cols-3 gap-10 md:gap-16">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 90} className="text-center">
                <span className="block text-3xl font-light tracking-[0.1em] text-muted">{s.n}</span>
                <h3 className="mt-4 text-[13px] font-medium tracking-[0.2em] uppercase">{s.t}</h3>
                <p className="mt-3 text-[14px] text-muted leading-relaxed max-w-xs mx-auto">{s.d}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* RECIÉN LLEGADOS */}
      {news.length > 0 && (
        <section className="container-x mt-28" aria-labelledby="new">
          <Head id="new" title="Recién llegados" href="/tenis" />
          <div className="mt-10">
            <Carousel label="Recién llegados">
              {news.map((p, i) => <ShelfCard key={p.slug} p={p} index={i} />)}
            </Carousel>
          </div>
        </section>
      )}

      {/* PROMOCIONES */}
      {sale.length > 0 && (
        <section className="container-x mt-28" aria-labelledby="promo">
          <Head id="promo" title="Promociones" href="/tenis?oferta=1" cta="Ver todas" />
          <div className="mt-10">
            <Carousel label="Promociones">
              {sale.map((p, i) => <ShelfCard key={p.slug} p={p} index={i + 3} />)}
            </Carousel>
          </div>
        </section>
      )}

      {/* CIERRE */}
      <section className="container-x mt-28 text-center" aria-labelledby="ayuda">
        <Reveal>
          <Image src="/logo1.png" alt="" width={200} height={200} className="mx-auto h-40 w-auto -my-8" />
          <h2 id="ayuda" className="mt-8 text-2xl md:text-3xl font-light uppercase tracking-[0.18em] text-balance">¿No sabes cuál talla o cuál par?</h2>
          <p className="mt-4 text-muted text-[14px] max-w-md mx-auto">Escríbenos y te ayudamos a escoger. Respondemos por WhatsApp.</p>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-8">Escribir por WhatsApp</a>
        </Reveal>
      </section>
    </>
  );
}
