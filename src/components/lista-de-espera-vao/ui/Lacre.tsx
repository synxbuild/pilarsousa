import { forwardRef } from "react";

/*
  El lacre dorado con XIII.

  Cera, no medalla: borde irregular con "gotas", un disco interior hundido con
  doble anillo, y el XIII estampado con relieve (una copia clara desplazada
  hacia la luz y la oscura encima). La luz viene de arriba a la izquierda, como
  en el resto del sobre.

  El mismo sello se dibuja TRES veces, cada una recortada por un trozo (A, B,
  C) cuyos bordes siguen las grietas. Juntos se ven como un sello entero; al
  abrirse, la escena separa los tres trozos (ver Sobre.tsx). La grieta de
  arriba se dibuja antes, al soltarse el hilo: el lacre "cede" pero aguanta
  hasta la clave.

  La base del dibujo es el Sello de neurometafisica-v1 (anillos + romanos),
  rehecho como cera.
*/

const BORDE = (() => {
  /* Contorno de cera: 16 puntos con radios fijos (no aleatorios: el sello es
     siempre el mismo) unidos con curvas suaves. */
  const radios = [52, 54.5, 51, 55, 52.5, 50, 54, 53, 51.5, 55.5, 52, 50.5, 54, 52.5, 51, 54.5];
  const pts = radios.map((r, i) => {
    const a = (i / radios.length) * Math.PI * 2 - Math.PI / 2;
    return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r];
  });
  let d = "";
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    d += i === 0 ? `M${mx.toFixed(1)} ${my.toFixed(1)}` : "";
    d += ` Q${x1.toFixed(1)} ${y1.toFixed(1)} ${(((x1 + pts[(i + 2) % pts.length][0]) / 2)).toFixed(1)} ${(((y1 + pts[(i + 2) % pts.length][1]) / 2)).toFixed(1)}`;
  }
  return `${d} Z`;
})();

const TROZOS = [
  "-2,-2 60,-2 57,18 63,32 58,46 60,60 48,70 40,86 28,96 14,122 -2,122",
  "60,-2 122,-2 122,122 106,122 92,98 78,88 71,72 60,60 58,46 63,32 57,18",
  "14,122 28,96 40,86 48,70 60,60 71,72 78,88 92,98 106,122",
];

type Props = { className?: string };

export const Lacre = forwardRef<SVGSVGElement, Props>(function Lacre({ className }, ref) {
  return (
    <svg ref={ref} viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id="vl-cera" cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#FCEFC6" />
          <stop offset="0.28" stopColor="#E9C977" />
          <stop offset="0.6" stopColor="#C99E48" />
          <stop offset="0.86" stopColor="#9B7329" />
          <stop offset="1" stopColor="#6B4E18" />
        </radialGradient>
        <radialGradient id="vl-hondo" cx="0.58" cy="0.62" r="0.7">
          <stop offset="0" stopColor="#E2BE68" />
          <stop offset="0.7" stopColor="#B8903C" />
          <stop offset="1" stopColor="#8E6A24" />
        </radialGradient>
        <linearGradient id="vl-brillo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFBEA" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFFBEA" stopOpacity="0" />
        </linearGradient>
        {TROZOS.map((p, i) => (
          <clipPath key={i} id={`vl-trozo-${i}`}>
            <polygon points={p} />
          </clipPath>
        ))}
        <g id="vl-sello">
          <path d={BORDE} fill="url(#vl-cera)" />
          {/* Disco hundido: sombra arriba-izquierda, luz abajo-derecha. */}
          <circle cx="60" cy="60" r="37" fill="url(#vl-hondo)" />
          <circle cx="60" cy="60" r="37" fill="none" stroke="#6E5119" strokeOpacity="0.55" strokeWidth="2.2" />
          <circle cx="60.8" cy="60.8" r="36.6" fill="none" stroke="#FFF3CF" strokeOpacity="0.35" strokeWidth="0.9" />
          <circle cx="60" cy="60" r="31" fill="none" stroke="#6E5119" strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="1.2 2.4" />
          <text
            x="60.9"
            y="71.4"
            textAnchor="middle"
            fill="#FFF1C8"
            fillOpacity="0.55"
            style={{ fontFamily: "var(--vao-fuente-titulo)", fontSize: "31px", fontWeight: 600, letterSpacing: "0.02em" }}
          >
            XIII
          </text>
          <text
            x="60"
            y="70.5"
            textAnchor="middle"
            fill="#6B4E18"
            style={{ fontFamily: "var(--vao-fuente-titulo)", fontSize: "31px", fontWeight: 600, letterSpacing: "0.02em" }}
          >
            XIII
          </text>
          {/* Reflejo de la cera, arriba a la izquierda. */}
          <ellipse cx="40" cy="30" rx="20" ry="9" fill="url(#vl-brillo)" transform="rotate(-28 40 30)" />
        </g>
      </defs>

      {TROZOS.map((_, i) => (
        <g key={i} className="vao-lacre__trozo" data-trozo={i} clipPath={`url(#vl-trozo-${i})`}>
          <use href="#vl-sello" />
        </g>
      ))}

      <g className="vao-lacre__grieta">
        <path d="M60 7 L57 18 L63 32 L58 46 L60 57" pathLength={1} stroke="#4A3410" strokeWidth="1.3" fill="none" />
        <path d="M60.8 7 L57.8 18 L63.8 32 L58.8 46 L60.8 57" pathLength={1} stroke="#FFF1C8" strokeOpacity="0.45" strokeWidth="0.6" fill="none" />
      </g>
    </svg>
  );
});
