"use client";

import { useEffect } from "react";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";

/*
  El HUD: la capa de "sistema" que acompaña todo el recorrido. Muy poco
  contraste a propósito: se nota que está, no se lee de pasada.

    arriba, centro   la barra del reinicio reducida a una línea fina al 87 %,
                     SIN cifra (la cifra ya la dio la escena 01): aparece cuando
                     la barra grande ya se fue
    arriba, izq.     índice de escena «01 — 05» con una línea fina de progreso
    arriba, der.     reloj
    abajo, izq.      coordenadas
    abajo, der.      cinco marcas (una por escena) y la profundidad del scroll

  Todo es decorativo (aria-hidden). Los números que cambian con el scroll
  (índice, línea, marcas, profundidad) los escribe Recorrido.tsx directamente
  en estos nodos —sin estado de React—; aquí solo vive el reloj, una vez por
  segundo. Una vez abierto el sobre quedan solo las esquinas de abajo y el
  reloj: el formulario manda.
*/
const ESCENAS = 5;

export function Hud({ visible }: { visible: boolean }) {
  const { fase } = useVao();

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".vao-hud__reloj");
    if (!el) return;
    const pintar = () => {
      if (document.hidden) return;
      el.textContent = new Date().toLocaleTimeString("es-ES", { hour12: false });
    };
    pintar();
    const id = window.setInterval(pintar, 1000);
    return () => window.clearInterval(id);
  }, []);

  const ritual = fase === "sellado";

  return (
    <div className="vao-hud" aria-hidden data-ritual={ritual ? "true" : "false"}>
      <div className="vao-hud__centro" data-visible={visible && ritual ? "true" : "false"}>
        <span className="vao-hud__barra">
          <i />
        </span>
      </div>

      <div className="vao-hud__esq vao-hud__esq--ai vao-mono">
        <span className="vao-hud__n">01</span>
        <span className="vao-hud__linea">
          <i />
        </span>
        <span>{String(ESCENAS).padStart(2, "0")}</span>
      </div>

      <div className="vao-hud__esq vao-hud__esq--ad vao-mono">
        <span className="vao-hud__punto" />
        <span className="vao-hud__reloj">--:--:--</span>
      </div>

      <div className="vao-hud__esq vao-hud__esq--bi vao-mono">40°25′ N · 03°42′ W</div>

      <div className="vao-hud__esq vao-hud__esq--bd vao-mono">
        <span className="vao-hud__marcas">
          {Array.from({ length: ESCENAS }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        <span className="vao-hud__y">y 00000</span>
      </div>
    </div>
  );
}
