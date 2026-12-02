"use client";
import { useEffect, useRef } from "react";

type Flake = { x: number; y: number; r: number; z: number; ph: number };

/**
 * Nieve en canvas. Interactúa con la página:
 *  - al hacer scroll los copos se desplazan en paralaje (los grandes, que están más cerca, se mueven más),
 *  - la velocidad del scroll acelera la caída y sopla un viento lateral según la dirección,
 *  - el puntero aparta los copos cercanos.
 * Se detiene cuando la pestaña no está visible. Sin eventos de puntero propios.
 */
export default function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let last = performance.now();
    let lastY = window.scrollY;
    let impulse = 0; // píxeles de scroll acumulados desde el último cuadro
    let scrollV = 0; // velocidad de scroll suavizada (px/s, con signo)
    const mouse = { x: -999, y: -999 };
    const flakes: Flake[] = [];

    const make = (anywhere: boolean): Flake => {
      const z = Math.random();
      return { x: Math.random() * w, y: anywhere ? Math.random() * h : -8, z, r: 1 + z * 2.6, ph: Math.random() * 6.283 };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(150, Math.max(45, (w * h) / 13000)));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    };

    const onScroll = () => {
      impulse += window.scrollY - lastY;
      lastY = window.scrollY;
    };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -999;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const imp = impulse;
      impulse = 0;
      scrollV += ((imp / Math.max(dt, 0.001)) - scrollV) * Math.min(1, dt * 7);
      const boost = 1 + Math.min(2.2, Math.abs(scrollV) / 1400);
      const wind = Math.sin(now / 2600) * 14 + Math.max(-110, Math.min(110, scrollV * 0.045));

      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const near = 0.35 + f.z * 0.65;
        f.y += (26 + f.z * 52) * boost * dt - imp * (0.2 + f.z * 0.55);
        f.x += (wind * near + Math.sin(now / 900 + f.ph) * 10 * near) * dt;

        const dx = f.x - mouse.x;
        const dy = f.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 9000 && d2 > 1) {
          const d = Math.sqrt(d2);
          const push = (1 - d / 95) * 260 * dt;
          f.x += (dx / d) * push;
          f.y += (dy / d) * push;
        }

        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        } else if (f.y < -8) {
          f.y = h + 8;
          f.x = Math.random() * w;
        }
        if (f.x > w + 8) f.x = -8;
        else if (f.x < -8) f.x = w + 8;

        // Azul hielo con borde fino: se ve sobre el fondo blanco de la tienda y sobre las secciones oscuras.
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.283);
        ctx.fillStyle = `rgba(214,230,248,${0.55 + f.z * 0.4})`;
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = `rgba(110,150,200,${0.25 + f.z * 0.3})`;
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      lastY = window.scrollY;
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[38] size-full" />;
}
