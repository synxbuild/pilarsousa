"use client";

import { useEffect, useState } from "react";
import { BarraSistema } from "@/components/lista-de-espera-vao/ui/BarraSistema";

/*
  La línea fija de arriba: la barra del reinicio en pequeño.

  Aparece cuando la barra grande de la apertura sale de pantalla y desaparece
  al volver arriba. Así el 87 % acompaña todo el recorrido y, al registrarse,
  el salto al 99 % se ve sin tener que subir: es la continuidad entre el
  momento 1 y el 5.

  Decorativa para lectores de pantalla: la barra grande ya está en el árbol.
*/
export function Hud() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const barra = document.querySelector(".vao-reinicio__barra");
    if (!barra) return;
    const io = new IntersectionObserver(([e]) =>
      setVisible(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(barra);
    return () => io.disconnect();
  }, []);

  return (
    <div className="vao-hud" data-visible={visible ? "true" : "false"} aria-hidden>
      <BarraSistema modo="fija" variante="hud" />
    </div>
  );
}
