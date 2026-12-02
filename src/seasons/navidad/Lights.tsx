"use client";

const COLORS = ["#d6322a", "#f0b429", "#2e9e63", "#ffe3a3"]; // rojo, dorado, verde, blanco cálido
const TILES = 44; // 44 × 67px cubre pantallas de hasta ~2900px

/** Cuerda de luces al pie de la cabecera (ocupa su propio espacio, no tapa el contenido), con algunos regalitos pendiendo del cable. Solo decoración. */
export default function Lights({ hidden = false }: { theme?: unknown; hidden?: boolean }) {
  if (hidden) return null;

  return (
    <div aria-hidden className="pointer-events-none relative h-[28px] overflow-hidden">
      <svg width="0" height="0" className="absolute">
        <defs>
          {COLORS.map((c, k) => (
            <radialGradient id={`xg${k}`} key={k}>
              <stop offset="0" stopColor={c} stopOpacity=".95" />
              <stop offset=".45" stopColor={c} stopOpacity=".35" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
      </svg>
      <div className="flex w-max">
        {Array.from({ length: TILES }, (_, i) => (
          <svg key={i} width="67.2" height="28" viewBox="0 0 96 40" className="block shrink-0">
            <path d="M0 4 Q48 24 96 4" fill="none" stroke="#7a7a76" strokeWidth="1.3" />
            {[0, 1, 2].map((b) => {
              const x = 24 * (b + 1);
              const y = b === 1 ? 14 : 11.5;
              const k = (i * 3 + b) % 4;
              const delay = `${(((i * 3 + b) * 7) % 11) * 0.27}s`;
              return (
                <g key={b}>
                  <circle className="xl-glow" cx={x} cy={y + 10} r="11" fill={`url(#xg${k})`} style={{ animationDelay: delay }} />
                  <rect x={x - 2} y={y - 1} width="4" height="5" rx="1" fill="#222" />
                  <path
                    className="xl-bulb"
                    d={`M${x - 3.4} ${y + 4} h6.8 q1.6 8 -3.4 12 q-5 -4 -3.4 -12z`}
                    fill={COLORS[k]}
                    style={{ animationDelay: delay }}
                  />
                </g>
              );
            })}
            {i % 5 === 2 && (
              <g className="xl-swing" style={{ transformOrigin: "6px 6.3px", animationDelay: `${(i % 3) * 0.6}s` }}>
                <line x1="6" y1="6.3" x2="6" y2="17" stroke="#7a7a76" strokeWidth=".8" />
                <rect x="1" y="17" width="10" height="9" rx="1" fill={i % 2 ? "#2e9e63" : "#d6322a"} />
                <rect x="5" y="17" width="2" height="9" fill="#f0b429" />
                <rect x="1" y="20.4" width="10" height="1.8" fill="#f0b429" />
                <path d="M6 17 q-4 -4 -4.5 -1 q1.5 1.8 4.5 1 q3 .8 4.5 -1 q-.5 -3 -4.5 1z" fill="#f0b429" />
              </g>
            )}
          </svg>
        ))}
      </div>
    </div>
  );
}
