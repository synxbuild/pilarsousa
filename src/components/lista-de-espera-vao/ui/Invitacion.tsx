"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CONFIRMACION, INVITACION } from "@/components/lista-de-espera-vao/content";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { FormularioInvitacion } from "@/components/lista-de-espera-vao/ui/FormularioInvitacion";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTOS 04 y 05 — La invitación y la confirmación, en la MISMA tarjeta.

  ── CÓMO SALE DEL SOBRE ──
  La tarjeta que asoma del sobre y ésta son dos elementos (una vive entre las
  capas de papel, la otra en el flujo de la página). La continuidad se hace con
  la técnica FLIP: ésta nace exactamente en el rectángulo que ocupaba aquélla y
  se expande hasta su sitio y tamaño reales. El contenido entra después, para
  que no se vea estirado durante el viaje.

  ── LA CONFIRMACIÓN ──
  Al registrarse, el formulario se pliega (filas de rejilla 1fr → 0fr, como el
  Pliegue de neurometafisica-v1) y se despliega la confirmación con el número,
  que se "descifra" cifra a cifra. La barra del reinicio sube al 99 % a la vez
  (EstadoVao). El foco se mueve al título de cada estado para que el lector de
  pantalla los anuncie.
*/

const CIFRAS = "0123456789";

function CodigoDescifrado({ codigo }: { codigo: string }) {
  const reducido = useMovimientoReducido();
  const [visibles, setVisibles] = useState(0);
  const [ruido, setRuido] = useState(0);

  useEffect(() => {
    if (reducido) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setRuido(i);
      if (i % 3 === 0) setVisibles((v) => v + 1);
      if (i > codigo.length * 3 + 2) window.clearInterval(id);
    }, 55);
    return () => window.clearInterval(id);
  }, [codigo, reducido]);

  const n = reducido ? codigo.length : visibles;
  const texto = codigo
    .split("")
    .map((c, i) => (i < n || !/\d/.test(c) ? c : CIFRAS[(ruido * 7 + i * 3) % 10]))
    .join("");

  return (
    <p className="vao-confirmacion__codigo">
      <span className="sr-only">{codigo}</span>
      <span aria-hidden className="vao-oro-texto">
        {texto}
      </span>
    </p>
  );
}

export function Invitacion({ desde }: { desde: DOMRect | null }) {
  const { fase, codigo } = useVao();
  const reducido = useMovimientoReducido();
  const tarjeta = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tituloConfirmacion = useRef<HTMLParagraphElement>(null);
  const registrado = fase === "registrado";

  /* FLIP desde la tarjeta del sobre. */
  useLayoutEffect(() => {
    const el = tarjeta.current;
    const dentro = contenido.current;
    if (!el || !dentro) return;
    const fin = el.getBoundingClientRect();

    const enfocar = () => {
      titulo.current?.focus({ preventScroll: true });
      const y = window.scrollY + el.getBoundingClientRect().top - 56;
      window.scrollTo({ top: Math.max(0, y), behavior: reducido ? "auto" : "smooth" });
    };

    if (reducido || !desde || fin.width === 0) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: reducido ? 0.25 : 0.6, onComplete: enfocar });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.set(dentro.children, { opacity: 0, y: 14 });
      gsap
        .timeline({ onComplete: enfocar })
        .fromTo(
          el,
          {
            x: desde.left - fin.left,
            y: desde.top - fin.top,
            scaleX: desde.width / fin.width,
            scaleY: desde.height / fin.height,
            transformOrigin: "0 0",
          },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 1.05, ease: "power3.inOut", clearProps: "transform" },
        )
        .to(dentro.children, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: "power2.out" }, "-=0.25");
    });
    return () => ctx.revert();
    // Solo al montar: la tarjeta sale del sobre una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Confirmación: foco al título y la tarjeta a la vista. */
  useEffect(() => {
    if (!registrado) return;
    const id = window.setTimeout(() => {
      tituloConfirmacion.current?.focus({ preventScroll: true });
      tarjeta.current?.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "center" });
    }, reducido ? 0 : 450);
    return () => window.clearTimeout(id);
  }, [registrado, reducido]);

  return (
    <div ref={tarjeta} className="vao-invitacion" data-registrado={registrado ? "true" : "false"}>
      <span className="vao-invitacion__filete" aria-hidden />
      <div ref={contenido} className="vao-invitacion__contenido">
        <p className="vao-invitacion__sello vao-mono" aria-hidden>
          XIII
        </p>
        <h2 ref={titulo} tabIndex={-1} className="vao-invitacion__titulo">
          <span className="vao-oro-texto">{INVITACION.titulo[0]}</span>{" "}
          <span className="vao-oro-texto">{INVITACION.titulo[1]}</span>
        </h2>
        <p className="vao-invitacion__texto">{INVITACION.texto}</p>

        <div className="vao-pliegue" data-abierto={registrado ? "false" : "true"} inert={registrado}>
          <div className="vao-pliegue__dentro">
            <FormularioInvitacion />
          </div>
        </div>

        <div className="vao-pliegue" data-abierto={registrado ? "true" : "false"} inert={!registrado}>
          <div className="vao-pliegue__dentro">
            <div className="vao-confirmacion">
              <p ref={tituloConfirmacion} tabIndex={-1} className="vao-confirmacion__texto">
                <span className="vao-confirmacion__dentro">{CONFIRMACION.texto[0]}</span>{" "}
                {CONFIRMACION.texto[1]}
              </p>
              {codigo && <CodigoDescifrado key={codigo} codigo={codigo} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
