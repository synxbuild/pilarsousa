"use client";

import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { PROGRESO_INICIAL } from "@/components/lista-de-espera-vao/config";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  La barra dorada del "reinicio": avanza a tirones hasta el 87 % y se queda
  ahí. Al registrarse, sube al 99 % y vuelve a detenerse.

  La misma pieza en dos tamaños: la grande de la apertura y la fina de la línea
  fija de arriba. Las dos leen el progreso del estado compartido, así que el
  salto al 99 % ocurre a la vez en ambas.

  Se anima tocando el DOM por refs (transform y textContent), no con estado de
  React: así no hay un render por cuadro durante los segundos que dura.
*/

/* La carga del 0 al 87: rápida, se atasca, vuelve a avanzar, se atasca otra vez
   y llega al 87 sin terminar. [fracción del tiempo, porcentaje] */
const TRAMOS: [number, number][] = [
  [0, 0],
  [0.28, 34],
  [0.42, 34],
  [0.7, 61],
  [0.8, 61],
  [1, PROGRESO_INICIAL],
];
const DURACION_CARGA = 2800;

const facil = (t: number) => 1 - Math.pow(1 - t, 3);

function enTramo(t: number): number {
  for (let i = 1; i < TRAMOS.length; i++) {
    const [t1, v1] = TRAMOS[i];
    const [t0, v0] = TRAMOS[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * facil((t - t0) / (t1 - t0 || 1));
  }
  return PROGRESO_INICIAL;
}

type Props = {
  /** "carga": arranca en 0 y avanza cuando `arrancar` pasa a true. "fija": nace en 87. */
  modo: "carga" | "fija";
  arrancar?: boolean;
  variante: "grande" | "hud";
  className?: string;
};

export function BarraSistema({ modo, arrancar = true, variante, className }: Props) {
  const { progreso } = useVao();
  const reducido = useMovimientoReducido();
  const relleno = useRef<HTMLSpanElement>(null);
  const cifra = useRef<HTMLSpanElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const valor = useRef(modo === "fija" ? PROGRESO_INICIAL : 0);

  const pintar = useCallback((v: number) => {
    valor.current = v;
    if (relleno.current) relleno.current.style.transform = `scaleX(${v / 100})`;
    if (cifra.current) cifra.current.textContent = `${Math.round(v)} %`;
  }, []);

  /* Carga inicial 0 → 87 */
  useEffect(() => {
    if (modo !== "carga" || !arrancar || valor.current >= PROGRESO_INICIAL) return;
    if (reducido) {
      pintar(PROGRESO_INICIAL);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const paso = (t: number) => {
      const f = Math.min(1, (t - t0) / DURACION_CARGA);
      pintar(enTramo(f));
      if (f < 1) raf = requestAnimationFrame(paso);
      else raiz.current?.setAttribute("data-detenida", "true");
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [modo, arrancar, reducido, pintar]);

  /* 87 → 99 al registrarse (o a lo que marque el estado) */
  useEffect(() => {
    if (progreso <= valor.current) return;
    if (modo === "carga" && valor.current < PROGRESO_INICIAL && !arrancar) return;
    const desde = valor.current;
    raiz.current?.setAttribute("data-detenida", "false");
    if (reducido) {
      pintar(progreso);
      raiz.current?.setAttribute("data-detenida", "true");
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const paso = (t: number) => {
      const f = Math.min(1, (t - t0) / 1800);
      pintar(desde + (progreso - desde) * facil(f));
      if (f < 1) raf = requestAnimationFrame(paso);
      else raiz.current?.setAttribute("data-detenida", "true");
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [progreso, modo, arrancar, reducido, pintar]);

  const inicial = modo === "fija" ? PROGRESO_INICIAL : 0;

  return (
    <div
      ref={raiz}
      className={cn("vao-barra", `vao-barra--${variante}`, className)}
      data-detenida={modo === "fija" ? "true" : "false"}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progreso}
      aria-label="Reinicio"
    >
      <span className="vao-barra__pista" aria-hidden>
        <span
          ref={relleno}
          className="vao-barra__relleno"
          style={{ transform: `scaleX(${inicial / 100})` }}
        />
      </span>
      <span ref={cifra} className="vao-barra__cifra" aria-hidden>
        {`${inicial} %`}
      </span>
    </div>
  );
}
