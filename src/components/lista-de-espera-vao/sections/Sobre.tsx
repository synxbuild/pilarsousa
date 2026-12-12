"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { INVITACION, SOBRE } from "@/components/lista-de-espera-vao/content";
import { cargaIntensa } from "@/components/lista-de-espera-vao/ui/carga";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { abrirSobre } from "@/components/lista-de-espera-vao/ui/apertura";
import { Hilo } from "@/components/lista-de-espera-vao/ui/Hilo";
import { LacreEntero, LacreTrozos } from "@/components/lista-de-espera-vao/ui/Lacre";
import {
  SobreBolsillo,
  SobreSolapa,
  SobreSombraSolapa,
  SobreSuelo,
  SobreTrasera,
} from "@/components/lista-de-espera-vao/ui/SobreCapas";
import { NUDO, pctX, pctY } from "@/components/lista-de-espera-vao/ui/geometria";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";
import { useRecorrido } from "@/components/lista-de-espera-vao/ui/Recorrido";

/* ── CARGA BAJO DEMANDA ──
   La invitación arrastra el formulario de teléfono (react-phone-number-input:
   banderas + metadatos, ~440 KB) y GSAP solo se usa en la apertura. Se piden
   en cuanto el sobre está a la vista, mientras la persona tira del hilo, y
   están listos cuando el sobre se abre.

   Sin next/dynamic a propósito: un componente perezoso se SUSPENDE siempre la
   primera vez que se pinta (aunque su código ya esté descargado) y React
   retrasa ~300 ms la aparición de lo suspendido. Montado justo al terminar la
   apertura, eso dejaba la sección vacía: la página se acortaba, el navegador
   subía el scroll y volvía a verse la cuenta atrás. Aquí el componente se
   guarda en cuanto llega y se pinta en el acto, sin Suspense. */
type ComponenteInvitacion = typeof import("@/components/lista-de-espera-vao/ui/Invitacion").Invitacion;
let invitacionCargada: ComponenteInvitacion | null = null;
let cargandoInvitacion: Promise<ComponenteInvitacion> | null = null;
const cargarInvitacion = () =>
  (cargandoInvitacion ??= import("@/components/lista-de-espera-vao/ui/Invitacion").then(
    (m) => (invitacionCargada = m.Invitacion),
  ));
const precargar = () => {
  void import("gsap");
  void cargarInvitacion();
};

/*
  MOMENTOS 03 y 04 — El sobre sellado y su apertura.

    1. sellado     el hilo ata el sobre; se tira de él (Hilo.tsx)
    2. abriendo    el hilo se soltó: la coreografía de abajo
    3. invitacion  la tarjeta se despliega y es la invitación (Invitacion.tsx)

  Hasta el 10/12/2026, entre el hilo y la apertura había una clave. Pilar la
  quitó por fricción: tirar del hilo ya es suficiente.

  La invitación no existe en el DOM hasta que el hilo se suelta: no hay forma
  de ver el formulario sin pasar por el hilo desde la interfaz.

  ── UNA SOLA ESCENA ──
  El sobre y la invitación comparten la MISMA celda de rejilla
  (.vao-sobre-seccion__escenario): la invitación se monta oculta e inerte al
  empezar la apertura, ya con su tamaño final, así que la sección nunca cambia
  de alto (ni se acorta la página ni salta el scroll). Cuando el sobre termina,
  la invitación releva a su tarjeta en el mismo cuadro y se despliega; después
  avisa (alRelevar) y el sobre, ya invisible, se desmonta.

  ── LA APERTURA (~2,7 s) ──
    0,00  el lacre tiembla bajo la tensión
    0,12  las otras cuatro grietas se propagan desde el punto de impacto
    0,32  ROTURA: destello, golpe de luz bajo el sobre y sonido; los cinco
          trozos saltan un instante hacia fuera…
    0,46  …y caen con gravedad (aceleran), girando también en 3D, mientras las
          migas de cera se dispersan y caen
    0,55  la sombra de la solapa se apaga y la solapa gira hacia atrás
    1,35  la tarjeta sube, con una leve inclinación que se endereza
    2,20  el papel se retira y deja sola a la tarjeta → la invitación la releva

  ── RENDIMIENTO ──
  Todo lo que se mueve lo hace con transform y opacity (la GPU compone, nada se
  repinta): cada trozo del lacre es una capa propia; la solapa, la tarjeta, la
  luz y las migas también. Mientras dura, la lluvia de fondo baja su cadencia.
*/

/* Hacia dónde salta y cae cada trozo (en % de su propio tamaño, así escala
   con el sello) y cuánto gira. ex/ey: el salto inicial; x/y: dónde acaba. */
const CAIDA = [
  { ex: 10, ey: -12, x: 55, y: 230, r: 42, rx: 35, ry: -20 },
  { ex: 14, ey: 2, x: 88, y: 265, r: 74, rx: -25, ry: 30 },
  { ex: 2, ey: 12, x: 8, y: 295, r: -28, rx: 40, ry: 10 },
  { ex: -12, ey: 6, x: -82, y: 255, r: -66, rx: -30, ry: -25 },
  { ex: -10, ey: -10, x: -52, y: 220, r: -40, rx: 25, ry: 20 },
];

/* Polvo dorado que flota alrededor del sobre mientras espera (CSS puro: solo
   transform y opacidad, 14 motas fijas). Posiciones deterministas: nada de
   Math.random en el render, para que el servidor y el cliente coincidan.
   [x %, y %, tamaño px, duración s, retraso s, deriva px, opacidad] */
const MOTAS: readonly (readonly number[])[] = [
  [8, 62, 3, 9, 0, 18, 0.7],
  [18, 80, 2, 11, 2.2, -14, 0.5],
  [27, 70, 4, 10, 4.1, 22, 0.6],
  [36, 90, 2, 8, 1.1, -10, 0.5],
  [46, 76, 3, 12, 5.3, 16, 0.55],
  [55, 92, 2, 9, 3.2, -20, 0.45],
  [64, 68, 4, 11, 0.7, 12, 0.65],
  [73, 84, 2, 10, 6.4, -16, 0.5],
  [82, 72, 3, 12, 2.9, 20, 0.6],
  [91, 88, 2, 9, 4.8, -12, 0.45],
  [14, 48, 2, 13, 7.1, 10, 0.4],
  [88, 52, 3, 12, 1.6, -18, 0.5],
  [50, 58, 2, 14, 8.2, 14, 0.4],
  [34, 40, 2, 13, 3.7, -12, 0.35],
];

function Polvo() {
  return (
    <div className="vao-polvo" aria-hidden>
      {MOTAS.map(([x, y, t, d, r, dx, a], i) => (
        <i
          key={i}
          style={
            {
              left: `${x}%`,
              top: `${y}%`,
              width: t,
              height: t,
              animationDuration: `${d}s`,
              animationDelay: `-${r}s`,
              "--dx": `${dx}px`,
              "--a": a,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Sobre() {
  const { fase, despachar, sonar } = useVao();
  const reducido = useMovimientoReducido();
  /* El sobre está cerca en el recorrido (la escena 04 ya asoma): hora de
     precargar. Antes era un IntersectionObserver sobre esta sección. */
  const { sobreCerca: visto, fijarArriba } = useRecorrido();
  const escena = useRef<HTMLDivElement>(null);
  const solapa = useRef<HTMLDivElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const lacre = useRef<HTMLDivElement>(null);
  /* La apertura terminó: la tarjeta del sobre flota sola y puede relevarse. */
  const [sobreAbierto, setSobreAbierto] = useState(false);

  const alSoltarse = useCallback(() => {
    void abrirSobre();
    /* Antes de que el recorrido se pliegue: dónde está el sobre en pantalla. */
    fijarArriba();
    despachar({ tipo: "hilo-suelto" });
  }, [despachar, fijarArriba]);
  const alRelevar = useCallback(() => despachar({ tipo: "apertura-terminada" }), [despachar]);

  /* La invitación se monta en cuanto el hilo se suelta. Si su código aún no
     ha llegado (hilo soltado muy deprisa), se pide ahora y se monta al llegar:
     la apertura dura ~2,7 s y la tarjeta espera fuera del sobre si hace falta. */
  const conInvitacion = fase === "abriendo" || fase === "invitacion" || fase === "registrado";
  const [, alCargarse] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!conInvitacion || invitacionCargada) return;
    let vivo = true;
    void cargarInvitacion().then(() => vivo && alCargarse());
    return () => {
      vivo = false;
    };
  }, [conInvitacion]);
  const Invitacion = conInvitacion ? invitacionCargada : null;

  /* La precarga se hace cuando el sobre ya está a la vista (su entrada dura
     ~1 s) y el navegador está libre: interpretar ~440 KB de JavaScript a la
     vez que una animación producía un tirón visible en móvil. */
  useEffect(() => {
    if (!visto || fase !== "sellado") return;
    let idle = 0;
    const espera = window.setTimeout(() => {
      idle =
        typeof window.requestIdleCallback === "function"
          ? window.requestIdleCallback(precargar, { timeout: 2500 })
          : window.setTimeout(precargar, 0);
    }, 1200);
    return () => {
      window.clearTimeout(espera);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(idle);
    };
  }, [visto, fase]);

  /* La apertura. */
  useEffect(() => {
    if (fase !== "abriendo") return;
    const terminar = () => setSobreAbierto(true);

    if (reducido) {
      sonar("lacre");
      const id = window.setTimeout(terminar, 350);
      return () => window.clearTimeout(id);
    }

    const raiz = escena.current;
    const sello = lacre.current;
    if (!raiz || !sello) {
      terminar();
      return;
    }
    const q = <T extends Element>(sel: string) => Array.from(raiz.querySelectorAll<T>(sel));
    const cuerpo = sello.querySelector<HTMLElement>(".vao-lacre__cuerpo");
    const entero = sello.querySelector<SVGSVGElement>(".vao-lacre__entero");
    const trozos = q<SVGSVGElement>(".vao-lacre__trozo");
    const grietas = q<SVGPolylineElement>('.vao-grieta:not([data-grieta="0"]) polyline');
    const destello = sello.querySelector<HTMLElement>(".vao-lacre__destello");
    const halo = sello.querySelector<HTMLElement>(".vao-lacre__brillo");
    const migas = q<HTMLElement>(".vao-lacre__migas i");
    const luz = raiz.querySelector<HTMLElement>(".vao-escena__luz");
    const sombraSolapa = raiz.querySelector<HTMLElement>(".vao-sobre__sombra-solapa");
    const papel = q<Element>(".vao-sobre__capa, .vao-sobre__solapa, .vao-sobre__suelo, .vao-escena__luz");

    let cancelado = false;
    let ctx: { revert: () => void } | null = null;
    cargaIntensa.entrar();

    void import("gsap").then(({ gsap }) => {
      if (cancelado) return;
      ctx = gsap.context(() => {
        const r = gsap.utils.random;
        const tl = gsap.timeline({ onComplete: terminar });

        /* 0 · Tensión: el lacre tiembla un instante. */
        if (cuerpo) {
          tl.to(cuerpo, {
            keyframes: [
              { x: -1.3, rotation: -1.6, duration: 0.07 },
              { x: 1.1, rotation: 1.3, duration: 0.07 },
              { x: -0.7, rotation: -0.7, duration: 0.07 },
              { x: 0, rotation: 0, duration: 0.07 },
            ],
            ease: "none",
          }, 0);
        }

        /* 1 · Las grietas se propagan (trazos cortos, se pintan en 0,2 s). */
        /* Como estilo y no como atributo: el CSS fija stroke-dashoffset y, en
           SVG, una propiedad CSS gana a un atributo de presentación. */
        tl.to(grietas, { strokeDashoffset: 0, duration: 0.16, stagger: 0.025, ease: "power1.in" }, 0.12);

        /* 2 · Rotura. */
        tl.call(() => sonar("lacre"), [], 0.3);
        tl.set(entero, { opacity: 0 }, 0.32).set(trozos, { opacity: 1 }, 0.32);
        /* Sin sello, no queda halo: se apaga con la rotura. */
        if (halo) tl.to(halo, { opacity: 0, duration: 0.4, ease: "power1.out" }, 0.34);
        if (destello) {
          tl.fromTo(destello, { scale: 0.3, opacity: 0 }, { scale: 2.3, opacity: 1, duration: 0.16, ease: "power2.out" }, 0.32)
            .to(destello, { opacity: 0, duration: 0.55, ease: "power1.out" }, 0.48);
        }
        if (luz) {
          tl.to(luz, { opacity: 0.95, duration: 0.14, ease: "power2.out" }, 0.32)
            .to(luz, { opacity: 0.12, duration: 1.3, ease: "power2.inOut" }, 0.5);
        }

        /* 3 · Los trozos: un salto hacia fuera y después caen con gravedad
           (power2.in acelera, como algo que cae), girando en 3D. */
        trozos.forEach((t, i) => {
          const c = CAIDA[i];
          tl.to(t, { xPercent: c.ex, yPercent: c.ey, rotation: c.r * 0.2, duration: 0.14, ease: "power2.out" }, 0.32)
            .to(
              t,
              {
                xPercent: c.x,
                yPercent: c.y,
                rotation: c.r,
                rotationX: c.rx,
                rotationY: c.ry,
                duration: 0.95 + i * 0.05,
                ease: "power2.in",
              },
              0.46,
            )
            .to(t, { opacity: 0, duration: 0.3, ease: "power1.in" }, 1.12 + i * 0.05);
        });

        /* Migas de cera: estallan y caen. */
        tl.fromTo(
          migas,
          { x: 0, y: 0, opacity: 1, scale: () => r(0.5, 1.2) },
          { x: () => r(-75, 75), y: () => r(-55, 5), duration: 0.32, ease: "power2.out" },
          0.32,
        )
          .to(migas, { y: () => `+=${r(70, 150)}`, x: () => `+=${r(-15, 15)}`, duration: () => r(0.6, 0.9), ease: "power2.in" }, 0.64)
          .to(migas, { opacity: 0, duration: 0.3 }, 1.15);

        /* 4 · La solapa. */
        if (sombraSolapa) tl.to(sombraSolapa, { opacity: 0, duration: 0.35, ease: "power1.out" }, 0.55);
        let detras = false;
        tl.to(
          solapa.current,
          {
            rotationX: 180,
            duration: 1.05,
            ease: "power2.inOut",
            onUpdate() {
              /* Pasada la mitad del giro, la solapa queda DETRÁS de la tarjeta. */
              const ahora = this.progress() > 0.5;
              if (ahora !== detras && solapa.current) {
                detras = ahora;
                solapa.current.style.zIndex = ahora ? "1" : "";
              }
            },
          },
          0.6,
        );

        /* 5 · La tarjeta sube, ligeramente inclinada, y se endereza. */
        tl.fromTo(tarjeta.current, { yPercent: 0, rotation: 0 }, { yPercent: -54, rotation: -0.9, duration: 1.1, ease: "power3.out" }, 1.35)
          .to(tarjeta.current, { rotation: 0, duration: 0.6, ease: "power2.out" }, 2.05);

        /* 6 · El papel se retira y deja sola a la tarjeta. */
        tl.to(papel, { opacity: 0, y: 36, duration: 0.55, ease: "power2.in" }, 2.2);
      });
    });

    /* Al pasar a "invitacion" el sobre ya está desmontado: revertir aquí no
       devuelve nada a la pantalla. */
    return () => {
      cancelado = true;
      cargaIntensa.salir();
      ctx?.revert();
    };
  }, [fase, reducido, sonar]);

  const enEscena = fase === "sellado" || fase === "abriendo";

  return (
    <div className="vao-sobre-seccion" data-fase={fase}>
      <div className="vao-sobre-seccion__escenario">
        {enEscena && (
          <div ref={escena} className="vao-escena" data-fase={fase}>
            <div className="vao-escena__luz" aria-hidden />
            {fase === "sellado" && <Polvo />}
            <div className="vao-sobre">
              <SobreSuelo />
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
              <SobreSombraSolapa />
              <SobreSolapa ref={solapa} />
            </div>

            {fase === "sellado" && <Hilo alSoltarse={alSoltarse} />}

            <div ref={lacre} className="vao-lacre" style={{ left: pctX(NUDO.x), top: pctY(NUDO.y) }}>
              <div className="vao-lacre__brillo" aria-hidden />
              <div className="vao-lacre__cuerpo">
                <LacreEntero />
                <LacreTrozos />
              </div>
              <div className="vao-lacre__destello" aria-hidden />
              <div className="vao-lacre__migas" aria-hidden>
                {Array.from({ length: 14 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
            </div>
          </div>
        )}

        {Invitacion && <Invitacion origen={tarjeta} arrancar={sobreAbierto} alRelevar={alRelevar} />}
      </div>

      {/* La frase de filtro del brief, pequeña, entre el sobre y la invitación.
          Antes salía encima de la clave. Se apaga (sin desmontarse, para no
          mover la página) cuando la invitación ocupa la escena. */}
      <p className="vao-sobre-seccion__filtro" data-oculta={enEscena ? "false" : "true"}>
        {SOBRE.filtro}
      </p>
    </div>
  );
}
