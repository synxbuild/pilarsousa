"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { INVITACION, SOBRE } from "@/components/lista-de-espera-vao/content";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { Clave } from "@/components/lista-de-espera-vao/ui/Clave";
import { Hilo } from "@/components/lista-de-espera-vao/ui/Hilo";
import { Lacre } from "@/components/lista-de-espera-vao/ui/Lacre";

/* ── CARGA BAJO DEMANDA ──
   La invitación arrastra el formulario de teléfono (react-phone-number-input:
   banderas + metadatos, ~440 KB) y GSAP solo se usa en la apertura. Ninguno
   hace falta para ver la página, así que no van en la carga inicial: se piden
   en cuanto el hilo se suelta (fase "clave"), mientras la persona busca y
   escribe la clave, y están listos cuando el sobre se abre. */
const Invitacion = dynamic(
  () => import("@/components/lista-de-espera-vao/ui/Invitacion").then((m) => m.Invitacion),
  { ssr: false },
);
const precargar = () => {
  void import("gsap");
  void import("@/components/lista-de-espera-vao/ui/Invitacion");
};
import { SobreBolsillo, SobreSolapa, SobreTrasera } from "@/components/lista-de-espera-vao/ui/SobreCapas";
import { NUDO, pctX, pctY } from "@/components/lista-de-espera-vao/ui/geometria";
import { useAparece, useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTOS 03 y 04 — El sobre sellado y su apertura.

  Coreografía (aprobada en el plan):
    1. sellado     el hilo ata el sobre; se tira de él (Hilo.tsx)
    2. clave       el hilo se ha soltado; el lacre aguanta con una grieta y la
                   consola pide la clave donde colgaba el cabo (Clave.tsx)
    3. abriendo    clave correcta: el lacre se parte en tres, la solapa gira y
                   la tarjeta sube (esta línea de tiempo, con GSAP)
    4. invitacion  la tarjeta se convierte en la invitación con el formulario
                   (Invitacion.tsx)

  La invitación no existe en el DOM hasta el paso 4: no hay forma de ver el
  formulario sin pasar por el hilo y la clave desde la interfaz.

  La luz dorada de debajo del sobre crece con el progreso del hilo (--brillo,
  que escribe Hilo.tsx) y estalla al romperse el lacre.
*/

export function Sobre() {
  const { fase, despachar, sonar } = useVao();
  const reducido = useMovimientoReducido();
  const [refSeccion, visto] = useAparece<HTMLElement>();
  const escena = useRef<HTMLDivElement>(null);
  const solapa = useRef<HTMLDivElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const lacre = useRef<SVGSVGElement>(null);
  const polvo = useRef<HTMLDivElement>(null);
  const [desde, setDesde] = useState<DOMRect | null>(null);

  const alSoltarse = useCallback(() => despachar({ tipo: "hilo-suelto" }), [despachar]);

  useEffect(() => {
    if (fase === "clave") precargar();
  }, [fase]);

  /* La apertura. */
  useEffect(() => {
    if (fase !== "abriendo") return;
    const terminar = () => {
      setDesde(tarjeta.current?.getBoundingClientRect() ?? null);
      despachar({ tipo: "apertura-terminada" });
    };
    sonar("lacre");

    if (reducido) {
      const id = window.setTimeout(terminar, 350);
      return () => window.clearTimeout(id);
    }

    const trozos = lacre.current?.querySelectorAll<SVGGElement>(".vao-lacre__trozo") ?? [];
    const motas = polvo.current?.children ?? [];
    let cancelado = false;
    let ctx: { revert: () => void } | null = null;
    /* Normalmente GSAP ya llegó (se precargó en la fase "clave"). */
    void import("gsap").then(({ gsap }) => {
      if (cancelado) return;
      ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: terminar });
      const destinos = [
        { x: -34, y: -16, rotation: -34 },
        { x: 34, y: -10, rotation: 28 },
        { x: 4, y: 38, rotation: 12 },
      ];
      trozos.forEach((t, i) => {
        tl.to(t, { ...destinos[i], opacity: 0, duration: 0.9, ease: "power2.in", svgOrigin: "60 60" }, 0);
      });
      tl.fromTo(
        motas,
        { x: 0, y: 0, opacity: 1, scale: 1 },
        {
          x: () => gsap.utils.random(-90, 90),
          y: () => gsap.utils.random(-80, 50),
          opacity: 0,
          scale: () => gsap.utils.random(0.3, 1),
          duration: () => gsap.utils.random(0.8, 1.4),
          ease: "power3.out",
        },
        0,
      )
        .to(escena.current, { "--destello": 1, duration: 0.18, ease: "power2.out" }, 0)
        .to(escena.current, { "--destello": 0, duration: 1.4, ease: "power2.inOut" }, 0.2)
        .to(
          solapa.current,
          {
            rotationX: 180,
            duration: 1.05,
            ease: "power2.inOut",
            onUpdate() {
              /* Pasado el giro a la mitad, la solapa queda DETRÁS de la tarjeta. */
              if (solapa.current) solapa.current.style.zIndex = this.progress() > 0.5 ? "1" : "";
            },
          },
          0.3,
        )
        .to(tarjeta.current, { yPercent: -54, duration: 1.1, ease: "power3.out" }, 1.15)
        /* El papel se retira hacia abajo y deja sola a la tarjeta, que en el
           siguiente paso se convierte en la invitación. */
        .to(
          escena.current?.querySelectorAll(".vao-sobre__capa, .vao-sobre__solapa, .vao-escena__luz") ?? [],
          { opacity: 0, y: 36, duration: 0.55, ease: "power2.in" },
          2.05,
        );
      });
    });
    return () => {
      cancelado = true;
      ctx?.revert();
    };
  }, [fase, reducido, despachar, sonar]);

  const enEscena = fase === "sellado" || fase === "clave" || fase === "abriendo";

  return (
    <section
      ref={refSeccion}
      className="vao-momento vao-sobre-seccion"
      data-visto={visto ? "true" : "false"}
      data-fase={fase}
      aria-labelledby="vao-sobre-texto"
    >
      <h2 id="vao-sobre-texto" className="vao-sobre-seccion__texto">
        <span>{SOBRE.texto[0]}</span> <em className="vao-oro-texto">{SOBRE.texto[1]}</em>
      </h2>

      {enEscena && (
        <div ref={escena} className="vao-escena" data-fase={fase}>
          <div className="vao-escena__luz" aria-hidden />
          <div className="vao-sobre">
            <SobreTrasera />
            <div ref={tarjeta} className="vao-tarjeta-sobre" aria-hidden>
              <span className="vao-tarjeta-sobre__sello vao-mono">XIII</span>
              <span className="vao-tarjeta-sobre__titulo vao-oro-texto">
                {INVITACION.titulo[0]}
                <br />
                {INVITACION.titulo[1]}
              </span>
            </div>
            <SobreBolsillo />
            <SobreSolapa ref={solapa} />
          </div>

          {fase === "sellado" && <Hilo alSoltarse={alSoltarse} />}

          <div className="vao-lacre" style={{ left: pctX(NUDO.x), top: pctY(NUDO.y) }}>
            <Lacre ref={lacre} className="vao-lacre__svg" />
            <div ref={polvo} className="vao-lacre__polvo" aria-hidden>
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          </div>

          {fase === "clave" && <Clave />}
        </div>
      )}

      {!enEscena && <Invitacion desde={desde} />}
    </section>
  );
}
