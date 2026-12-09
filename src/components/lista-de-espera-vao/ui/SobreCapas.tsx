import { forwardRef } from "react";

/*
  Las capas de papel del sobre, de atrás hacia delante:

    Trasera   cuerpo + el interior oscuro que se ve al abrir la solapa
    (tarjeta) — va entre estas dos, la pone Sobre.tsx
    Bolsillo  las tres pestañas de delante (laterales y la de abajo)
    Solapa    la de arriba; gira en 3D al abrirse, con cara exterior e interior

  Como un sobre de verdad: las pestañas laterales nacen en las esquinas de
  ARRIBA y se juntan en el centro, así que con la solapa cerrada no queda
  ningún hueco; al abrirla solo se ve el triángulo central, por donde sale la
  tarjeta.

  Material: un verde casi negro (el sobre es OSCURO; lo más claro de la escena
  es la tarjeta de dentro, en el verde de marca #0E3C26), grano de papel
  (feTurbulence, estático: se calcula una vez) y filos dorados muy tenues donde
  los pliegues reciben la luz, que viene de arriba a la izquierda.
*/

const VERTICE = 172; // punto donde se juntan las pestañas laterales

function Grano({ id }: { id: string }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.92" numOctaves="2" seed="7" stitchTiles="stitch" />
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 0.92  0 0 0 0.07 0" />
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
  );
}

export function SobreTrasera() {
  return (
    <svg viewBox="0 0 400 280" className="vao-sobre__capa vao-sobre__trasera" aria-hidden>
      <defs>
        <linearGradient id="vs-cuerpo" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#0A2A1B" />
          <stop offset="1" stopColor="#04100A" />
        </linearGradient>
        <linearGradient id="vs-interior" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#010604" />
          <stop offset="1" stopColor="#06170F" />
        </linearGradient>
        <Grano id="vs-grano-t" />
      </defs>
      <rect width="400" height="280" rx="9" fill="url(#vs-cuerpo)" />
      <path d={`M9 0 H391 L200 ${VERTICE} Z`} fill="url(#vs-interior)" />
      <rect width="400" height="280" rx="9" fill="#fff" filter="url(#vs-grano-t)" />
    </svg>
  );
}

export function SobreBolsillo() {
  const forma = `M0 0 L200 ${VERTICE} L400 0 V271 Q400 280 391 280 H9 Q0 280 0 271 Z`;
  return (
    <svg viewBox="0 0 400 280" className="vao-sobre__capa vao-sobre__bolsillo" aria-hidden>
      <defs>
        <linearGradient id="vs-lado-i" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor="#0C3121" />
          <stop offset="1" stopColor="#082417" />
        </linearGradient>
        <linearGradient id="vs-lado-d" x1="1" y1="0" x2="0" y2="0.5">
          <stop offset="0" stopColor="#071D13" />
          <stop offset="1" stopColor="#05170E" />
        </linearGradient>
        <linearGradient id="vs-abajo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B2D1E" />
          <stop offset="1" stopColor="#061B11" />
        </linearGradient>
        <linearGradient id="vs-filo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F8E3A6" stopOpacity="0.3" />
          <stop offset="0.5" stopColor="#D6B25E" stopOpacity="0.13" />
          <stop offset="1" stopColor="#A8822F" stopOpacity="0.05" />
        </linearGradient>
        <clipPath id="vs-forma-bolsillo">
          <path d={forma} />
        </clipPath>
        <Grano id="vs-grano-b" />
      </defs>
      <g clipPath="url(#vs-forma-bolsillo)">
        <path d={`M0 0 L200 ${VERTICE} L0 280 Z`} fill="url(#vs-lado-i)" />
        <path d={`M400 0 L200 ${VERTICE} L400 280 Z`} fill="url(#vs-lado-d)" />
        <path d="M0 280 L200 160 L400 280 Z" fill="url(#vs-abajo)" />
        {/* Sombra que la pestaña de abajo proyecta sobre las laterales. */}
        <path d="M0 280 L200 160 L400 280" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="5" transform="translate(0 -2)" />
        <path d="M0 280 L200 160 L400 280" fill="none" stroke="url(#vs-filo)" strokeWidth="0.9" />
        <rect width="400" height="280" fill="#fff" filter="url(#vs-grano-b)" />
      </g>
      <path d={`M0 0 L200 ${VERTICE} L400 0`} fill="none" stroke="url(#vs-filo)" strokeWidth="0.9" />
    </svg>
  );
}

/** La solapa: dos caras para el giro 3D (la de dentro, más oscura). */
export const SobreSolapa = forwardRef<HTMLDivElement>(function SobreSolapa(_, ref) {
  const forma = "M5 0 H395 Q401 0 397 5 L216 152 Q200 164 184 152 L3 5 Q-1 0 5 0 Z";
  return (
    <div ref={ref} className="vao-sobre__solapa" aria-hidden>
      <svg viewBox="0 0 400 190" className="vao-solapa__cara">
        <defs>
          <linearGradient id="vs-solapa" x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0" stopColor="#0F3826" />
            <stop offset="1" stopColor="#09271A" />
          </linearGradient>
          <linearGradient id="vs-filo-s" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#F8E3A6" stopOpacity="0.42" />
            <stop offset="0.5" stopColor="#D6B25E" stopOpacity="0.2" />
            <stop offset="1" stopColor="#A8822F" stopOpacity="0.08" />
          </linearGradient>
          <clipPath id="vs-forma-solapa">
            <path d={forma} />
          </clipPath>
          <Grano id="vs-grano-s" />
        </defs>
        <path d={forma} fill="url(#vs-solapa)" />
        <g clipPath="url(#vs-forma-solapa)">
          <rect width="400" height="190" fill="#fff" filter="url(#vs-grano-s)" />
        </g>
        <path d="M3 5 L184 152 Q200 164 216 152 L397 5" fill="none" stroke="url(#vs-filo-s)" strokeWidth="1" />
      </svg>
      <svg viewBox="0 0 400 190" className="vao-solapa__cara vao-solapa__cara--dentro">
        <path d={forma} fill="#082016" />
        <path d={forma} fill="none" stroke="#D6B25E" strokeOpacity="0.14" strokeWidth="1" />
      </svg>
    </div>
  );
});
