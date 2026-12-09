/*
  El lacre dorado con XIII, y su rotura.

  Cera, no medalla: borde irregular con "gotas", un disco interior hundido con
  doble anillo y el XIII estampado con relieve. La luz viene de arriba a la
  izquierda, como en el resto del sobre. (Base: el Sello de neurometafisica-v1,
  rehecho como cera.)

  ── CÓMO SE ROMPE (realista y barato) ──
  · Cinco GRIETAS salen de un punto de impacto hacia el borde. La primera ya
    aparece al soltarse el hilo (el lacre cede, pero aguanta hasta la clave);
    las otras cuatro se abren en el instante de la rotura.
  · El sello se parte en CINCO TROZOS irregulares, delimitados por esas grietas.
    Cada trozo es su propio <svg> (el mismo dibujo, recortado), así que se
    mueve como una capa de la GPU: solo `transform` y `opacity`, sin repintar
    nada mientras cae. Cada trozo lleva dibujada la cara de la fractura (un filo
    oscuro y uno claro), que es lo que hace que parezca cera partida y no un
    recorte.
  · Hasta el momento de la rotura se ve el sello entero; los trozos están
    encima, invisibles, encajados al píxel. Al romperse se intercambian.

  La coreografía (tiempos, caída con gravedad, giro 3D, migas, destello) está
  en Sobre.tsx.
*/

/* Contorno de cera: 16 puntos con radios fijos (el sello es siempre el mismo)
   unidos con curvas suaves. */
const BORDE = (() => {
  const radios = [52, 54.5, 51, 55, 52.5, 50, 54, 53, 51.5, 55.5, 52, 50.5, 54, 52.5, 51, 54.5];
  const pts = radios.map((r, i) => {
    const a = (i / radios.length) * Math.PI * 2 - Math.PI / 2;
    return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r];
  });
  const medio = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = pts.length;
  const ini = medio(pts[0], pts[1]);
  let d = `M${ini[0].toFixed(1)} ${ini[1].toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n];
    const fin = medio(c, pts[(i + 1) % n]);
    d += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${fin[0].toFixed(1)} ${fin[1].toFixed(1)}`;
  }
  return `${d} Z`;
})();

/* Punto de impacto y las cinco grietas (del impacto hacia fuera). */
const IMPACTO = [59, 61] as const;
export const GRIETAS: readonly (readonly [number, number])[][] = [
  [[59, 61], [57, 48], [63, 34], [58, 20], [61, 4], [60, -4]], // 0 arriba (la primera)
  [[59, 61], [71, 55], [84, 49], [95, 38], [110, 30], [126, 22]], // 1 arriba-derecha
  [[59, 61], [69, 72], [80, 80], [88, 95], [100, 108], [112, 126]], // 2 abajo-derecha
  [[59, 61], [50, 73], [44, 88], [33, 97], [24, 112], [16, 126]], // 3 abajo-izquierda
  [[59, 61], [47, 58], [34, 63], [22, 55], [8, 60], [-6, 57]], // 4 izquierda
];

const tramo = (g: readonly (readonly [number, number])[]) => g.map(([x, y]) => `${x},${y}`).join(" ");
const tramoInverso = (g: readonly (readonly [number, number])[]) =>
  [...g].reverse().map(([x, y]) => `${x},${y}`).join(" ");

/* Los cinco trozos, cada uno entre dos grietas consecutivas, cerrado por las
   esquinas de la caja. */
export const TROZOS: string[] = [
  `${tramoInverso(GRIETAS[0])} ${tramo(GRIETAS[1]).split(" ").slice(1).join(" ")} 126,-6 60,-6`,
  `${tramo(GRIETAS[1])} 126,126 ${tramoInverso(GRIETAS[2])}`,
  `${tramo(GRIETAS[2])} ${tramoInverso(GRIETAS[3])}`,
  `${tramo(GRIETAS[3])} -6,126 ${tramoInverso(GRIETAS[4])}`,
  `${tramo(GRIETAS[4])} -6,-6 60,-6 ${tramoInverso(GRIETAS[0]).split(" ").slice(0, -1).join(" ")}`,
];

/* Centro de cada trozo (solo la parte que cae dentro de la cera), como
   porcentaje de la caja: es el punto sobre el que gira al caer. */
export const CENTROS: [number, number][] = TROZOS.map((p) => {
  const v = p.split(" ").map((s) => s.split(",").map(Number));
  let sx = IMPACTO[0];
  let sy = IMPACTO[1];
  let n = 1;
  for (const [x, y] of v) {
    const dx = x - 60;
    const dy = y - 60;
    const r = Math.hypot(dx, dy);
    const k = r > 50 ? 50 / r : 1; // los vértices de fuera se traen al borde
    sx += 60 + dx * k;
    sy += 60 + dy * k;
    n++;
  }
  return [((sx / n) / 120) * 100, ((sy / n) / 120) * 100];
});

const ESTILO_XIII = {
  fontFamily: "var(--vao-fuente-titulo)",
  fontSize: "31px",
  fontWeight: 600,
  letterSpacing: "0.02em",
} as const;

/** El sello entero, con sus definiciones (las usan también los trozos). */
export function LacreEntero() {
  return (
    <svg viewBox="0 0 120 120" className="vao-lacre__entero" aria-hidden>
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
        <clipPath id="vl-forma">
          <path d={BORDE} />
        </clipPath>
        <g id="vl-sello">
          <path d={BORDE} fill="url(#vl-cera)" />
          <circle cx="60" cy="60" r="37" fill="url(#vl-hondo)" />
          <circle cx="60" cy="60" r="37" fill="none" stroke="#6E5119" strokeOpacity="0.55" strokeWidth="2.2" />
          <circle cx="60.8" cy="60.8" r="36.6" fill="none" stroke="#FFF3CF" strokeOpacity="0.35" strokeWidth="0.9" />
          <circle cx="60" cy="60" r="31" fill="none" stroke="#6E5119" strokeOpacity="0.45" strokeWidth="0.8" strokeDasharray="1.2 2.4" />
          <text x="60.9" y="71.4" textAnchor="middle" fill="#FFF1C8" fillOpacity="0.55" style={ESTILO_XIII}>
            XIII
          </text>
          <text x="60" y="70.5" textAnchor="middle" fill="#6B4E18" style={ESTILO_XIII}>
            XIII
          </text>
          <ellipse cx="40" cy="30" rx="20" ry="9" fill="url(#vl-brillo)" transform="rotate(-28 40 30)" />
        </g>
      </defs>

      <use href="#vl-sello" />

      {/* Grietas: cada una, un trazo oscuro (la hendidura) y uno claro (el filo
          que recibe la luz). Se "dibujan" con stroke-dashoffset. */}
      <g clipPath="url(#vl-forma)">
        {GRIETAS.map((g, i) => (
          <g key={i} className="vao-grieta" data-grieta={i}>
            <polyline points={tramo(g)} pathLength={1} className="vao-grieta__hendidura" />
            <polyline points={tramo(g)} pathLength={1} className="vao-grieta__filo" transform="translate(0.7 0.7)" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Los cinco trozos, encajados encima del sello e invisibles hasta la rotura. */
export function LacreTrozos() {
  return (
    <>
      {TROZOS.map((puntos, i) => (
        <svg
          key={i}
          viewBox="0 0 120 120"
          className="vao-lacre__trozo"
          data-trozo={i}
          style={{ transformOrigin: `${CENTROS[i][0].toFixed(1)}% ${CENTROS[i][1].toFixed(1)}%` }}
          aria-hidden
        >
          <defs>
            <clipPath id={`vl-trozo-${i}`}>
              <polygon points={puntos} />
            </clipPath>
          </defs>
          <g clipPath={`url(#vl-trozo-${i})`}>
            <use href="#vl-sello" />
            {/* La cara de la fractura, solo dentro de la cera. */}
            <g clipPath="url(#vl-forma)">
              <polygon points={puntos} fill="none" stroke="#3B2808" strokeOpacity="0.9" strokeWidth="2.2" />
              <polygon points={puntos} fill="none" stroke="#FFF1C8" strokeOpacity="0.4" strokeWidth="0.7" transform="translate(0.9 0.9)" />
            </g>
          </g>
        </svg>
      ))}
    </>
  );
}
