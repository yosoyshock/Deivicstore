"use client";
import { OPEN_PROMO_EVENT } from "./events";

type G = { w: number; h: number; body: string; ribbon: string };
const GIFTS: G[] = [
  { w: 34, h: 30, body: "#d6322a", ribbon: "#f0b429" },
  { w: 44, h: 44, body: "#2e9e63", ribbon: "#ffe3a3" },
  { w: 30, h: 26, body: "#f0b429", ribbon: "#d6322a" },
  { w: 40, h: 52, body: "#111111", ribbon: "#f0b429" },
  { w: 34, h: 34, body: "#d6322a", ribbon: "#ffe3a3" },
];

function Gift({ w, h, body, ribbon, i }: G & { i: number }) {
  const lid = Math.max(8, h * 0.22);
  return (
    <svg width={w} height={h + 9} viewBox={`0 0 ${w} ${h + 9}`} className="xg-box block" style={{ transitionDelay: `${i * 40}ms` }}>
      <rect x="0" y={9 + lid} width={w} height={h - lid} fill={body} />
      <rect x="-1.5" y="9" width={w + 3} height={lid} rx="1.5" fill={body} />
      <rect x="-1.5" y="9" width={w + 3} height={lid} rx="1.5" fill="#fff" opacity=".14" />
      <rect x={w / 2 - 2.5} y="9" width="5" height={h} fill={ribbon} />
      <path
        d={`M${w / 2} 9 C${w / 2 - 14} -3 ${w / 2 - 15} 8 ${w / 2} 9 C${w / 2 + 14} -3 ${w / 2 + 15} 8 ${w / 2} 9z`}
        fill={ribbon}
        stroke="#00000022"
        strokeWidth=".6"
      />
    </svg>
  );
}

/** Regalos sobre el borde del pie de página. Al tocarlos se abre la sorpresa de Navidad. */
export default function Gifts() {
  return (
    <div className="container-x pointer-events-none absolute inset-x-0 bottom-full flex justify-end">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_PROMO_EVENT))}
        aria-label="Ver el regalo de Navidad"
        className="xg-row pointer-events-auto flex items-end gap-1.5 md:gap-2 pr-1"
      >
        {GIFTS.map((g, i) => (
          <Gift key={i} i={i} {...g} />
        ))}
      </button>
    </div>
  );
}
