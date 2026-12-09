"use client";

import { CUENTA_ATRAS } from "@/components/lista-de-espera-vao/content";
import { useCuentaAtras } from "@/components/lista-de-espera-vao/cuentaAtras";
import { useAparece } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTO 02 — La cuenta atrás.

  Dos tipografías con dos papeles, como pide el brief:
  · "13 · 03" es EDITORIAL: Cormorant grande, en el dorado metálico. Es la
    primera pista (13 códigos, día 13, mes 3) y no se explica.
  · El contador es TÉCNICO: JetBrains Mono, cifras de ancho fijo para que nada
    se mueva cuando cambian, y etiquetas en mayúsculas con mucho espaciado.

  Entrada: la fecha se revela con una máscara que sube; las cuatro celdas
  entran escalonadas; la frase, la última.

  Accesibilidad: los dígitos van con aria-hidden (si no, un lector anunciaría
  cada segundo). Para lectores queda una descripción fija.
*/

const dos = (n: number) => String(n).padStart(2, "0");

function Celda({ valor, etiqueta, i }: { valor: string; etiqueta: string; i: number }) {
  return (
    <div className="vao-contador__celda" style={{ "--i": i } as React.CSSProperties}>
      <span className="vao-contador__valor">
        {valor.split("").map((d, k) => (
          /* La clave con el valor hace que solo la cifra que cambia vuelva a
             entrar (con su pequeño desliz), no la celda entera. */
          <span key={`${k}-${d}`} className="vao-contador__digito">
            {d}
          </span>
        ))}
      </span>
      <span className="vao-contador__etiqueta">{etiqueta}</span>
    </div>
  );
}

export function CuentaAtras() {
  const [ref, visto] = useAparece<HTMLElement>();
  const r = useCuentaAtras();
  const [dia, mes] = [CUENTA_ATRAS.fecha.dia, CUENTA_ATRAS.fecha.mes];
  const valores = r
    ? [dos(r.dias), dos(r.horas), dos(r.minutos), dos(r.segundos)]
    : ["--", "--", "--", "--"];

  return (
    <section
      ref={ref}
      className="vao-momento vao-cuenta"
      data-visto={visto ? "true" : "false"}
      aria-labelledby="vao-fecha"
    >
      <h2 id="vao-fecha" className="vao-fecha" aria-label="13 · 03">
        <span className="vao-fecha__mascara">
          <span className="vao-fecha__texto vao-oro-texto">
            {dia}
            <span className="vao-fecha__punto">·</span>
            {mes}
          </span>
        </span>
      </h2>

      <p className="sr-only">{CUENTA_ATRAS.descripcionSr}</p>
      <div className="vao-contador" aria-hidden>
        {CUENTA_ATRAS.unidades.map((u, i) => (
          <Celda key={u} valor={valores[i]} etiqueta={u} i={i} />
        ))}
      </div>

      <p className="vao-cuenta__frase">{CUENTA_ATRAS.frase}</p>
    </section>
  );
}
