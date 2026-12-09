"use client";

import { SONIDO } from "@/components/lista-de-espera-vao/content";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";

/*
  Interruptor discreto del sonido, abajo a la derecha. Apagado al entrar: el
  audio solo existe después de que la persona lo encienda (ver sonido.ts).
*/
export function InterruptorSonido() {
  const { sonidoActivo, alternarSonido } = useVao();
  return (
    <button
      type="button"
      onClick={alternarSonido}
      aria-pressed={sonidoActivo}
      className="vao-sonido"
    >
      <span className="vao-sonido__ondas" data-activo={sonidoActivo ? "true" : "false"} aria-hidden>
        <i />
        <i />
        <i />
      </span>
      {SONIDO.etiqueta}
      <span aria-hidden> · {sonidoActivo ? SONIDO.activado : SONIDO.desactivado}</span>
    </button>
  );
}
