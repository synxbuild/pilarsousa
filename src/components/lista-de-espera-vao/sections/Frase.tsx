"use client";

import { FRASE } from "@/components/lista-de-espera-vao/content";
import { useAparece } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTO 02 — La frase.

  Hasta el 10/12/2026 aquí iba la cuenta atrás: «13 · 03» en grande y el
  contador de días, horas, minutos y segundos. Pilar quitó el contador y la
  fecha; queda solo la frase, entre el reinicio y el sobre.
*/
export function Frase() {
  const [ref, visto] = useAparece<HTMLElement>();

  return (
    <section ref={ref} className="vao-momento vao-frase" data-visto={visto ? "true" : "false"}>
      <p className="vao-frase__texto">{FRASE.texto}</p>
    </section>
  );
}
