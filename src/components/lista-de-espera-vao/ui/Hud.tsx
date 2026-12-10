"use client";

import { useEffect, useState } from "react";
import { BarraSistema } from "@/components/lista-de-espera-vao/ui/BarraSistema";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";

/*
  La línea fija de arriba, solo en móvil: la barra del reinicio en pequeño.

  Aparece cuando la barra grande de la apertura sale de pantalla y desaparece
  al volver arriba. Al registrarse también se oculta: la confirmación ya tiene
  su propia barra con el salto al 99 %. En PC queda solo la barra del reinicio
  en su posición original (el CSS oculta este HUD).

  Decorativa para lectores de pantalla: la barra grande ya está en el árbol.
*/
export function Hud() {
  const { fase } = useVao();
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
    <div className="vao-hud" data-visible={visible && fase !== "registrado" ? "true" : "false"} aria-hidden>
      <BarraSistema modo="fija" variante="hud" />
    </div>
  );
}
