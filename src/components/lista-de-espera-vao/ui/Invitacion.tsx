"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { CONFIRMACION, INVITACION } from "@/components/lista-de-espera-vao/content";
import { BarraSistema } from "@/components/lista-de-espera-vao/ui/BarraSistema";
import { ambiente, cargaIntensa } from "@/components/lista-de-espera-vao/ui/carga";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { LacreEntero } from "@/components/lista-de-espera-vao/ui/Lacre";
import { FormularioInvitacion } from "@/components/lista-de-espera-vao/ui/FormularioInvitacion";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  MOMENTOS 04 y 05 — La invitación y la confirmación, en la MISMA tarjeta.

  ── CÓMO SALE DEL SOBRE: UN SOLO OBJETO ──
  Esta tarjeta se monta (oculta e inerte) en cuanto el hilo se suelta, en la
  misma celda de rejilla que el sobre (Sobre.tsx): ya tiene su tamaño y su
  sitio definitivos, así que la sección no cambia de alto en ningún momento.

  Cuando el sobre termina (la tarjeta del sobre flota sola, el papel ya se ha
  ido), ésta la RELEVA en el mismo cuadro, con su mismo aspecto: el papel ocupa
  el rectángulo de aquélla, con su degradado y sus esquinas; el título y el
  sello se colocan encima de los suyos (FLIP), y el brillo dorado del título se
  ajusta para caer igual sobre las letras. La del sobre se oculta y nada cambia
  en pantalla. A partir de ahí es una sola tarjeta que:

    0,00  baja a su sitio y se ensancha; el título y el sello crecen con ella
    0,18  se despliega hacia abajo como un pergamino (el papel crece de verdad:
          sin escalar, el borde y las esquinas se ven siempre nítidos)
    ~0,4  cada fila (texto, campos, botón) aparece cuando el borde la alcanza
    0,60  la tarjeta ya no tapa el texto de arriba, que vuelve a encenderse
    ~1,9  todo en su sitio: deja de ser inerte, el foco va al título y el
          sobre (invisible desde el relevo) se desmonta. Al final y no antes:
          desmontarlo cuesta un instante de trabajo que, con la tarjeta en
          movimiento, se veía como un tirón.

  Nada de esto desplaza la página: la tarjeta crece hacia abajo desde donde
  está y el scroll es siempre de la persona.

  ── RENDIMIENTO ──
  El papel es una capa sin hijos (su geometría se recalcula sola, barato); la
  sombra grande va en otra capa que solo se escala; las filas entran con
  transform y opacity. Mientras dura, la lluvia baja su cadencia (carga.ts).

  ── LA CONFIRMACIÓN ──
  Al registrarse, el formulario se pliega (filas de rejilla 1fr → 0fr, como el
  Pliegue de neurometafisica-v1) y se despliega la confirmación con el número,
  que se "descifra" cifra a cifra. La barra del reinicio sube al 99 % a la vez
  (EstadoVao). El foco se mueve al título de cada estado para que el lector de
  pantalla los anuncie.
*/

const CIFRAS = "0123456789";

/* El despliegue. Asentar: baja a su sitio y se ensancha. Desplegar: crece hacia
   abajo, algo después, como un papel que se desenrolla. */
const ASENTAR = { duracion: 0.95, curva: "power2.inOut" } as const;
const DESPLEGAR = { inicio: 0.18, duracion: 1.35, curva: "power3.inOut" } as const;
const SUBIDA = 14; // px desde los que sube cada fila al aparecer
const DESPEJE = 0.6; // la tarjeta ya no tapa el texto de arriba: vuelve a encenderse

type Etapa = "espera" | "desplegando" | "lista";

type Props = {
  /** La tarjeta que asoma del sobre: ésta nace exactamente encima de ella. */
  origen: RefObject<HTMLDivElement | null>;
  /** El sobre terminó de abrirse y su tarjeta flota sola, fuera. */
  arrancar: boolean;
  /** El sobre ya no hace falta: Sobre.tsx pasa a la fase "invitacion". */
  alRelevar: () => void;
};

/* El número de la invitación («VAO · 0347» → «Nº 0347»), que se "descifra" cifra
   a cifra. Espera a que el sello se estampe (RETRASO_NUMERO) para empezar. */
const RETRASO_NUMERO = 1000;

function CodigoDescifrado({ codigo }: { codigo: string }) {
  const reducido = useMovimientoReducido();
  const [visibles, setVisibles] = useState(0);
  const [ruido, setRuido] = useState(0);
  const numero = codigo.match(/\d+/)?.[0] ?? codigo;

  useEffect(() => {
    if (reducido) return;
    let i = 0;
    let id = 0;
    const inicio = window.setTimeout(() => {
      id = window.setInterval(() => {
        i += 1;
        setRuido(i);
        if (i % 3 === 0) setVisibles((v) => v + 1);
        if (i > numero.length * 3 + 2) window.clearInterval(id);
      }, 55);
    }, RETRASO_NUMERO);
    return () => {
      window.clearTimeout(inicio);
      window.clearInterval(id);
    };
  }, [numero, reducido]);

  const n = reducido ? numero.length : visibles;
  const texto = numero
    .split("")
    .map((c, i) => (i < n || !/\d/.test(c) ? c : CIFRAS[(ruido * 7 + i * 3) % 10]))
    .join("");

  return (
    <p className="vao-confirmacion__codigo">
      <span className="sr-only">{`Nº ${numero}`}</span>
      <span aria-hidden className="vao-oro-texto">
        {`Nº ${texto}`}
      </span>
    </p>
  );
}

/* «ana maría» → «Ana» (solo la primera palabra; con guion, «Ana-Belén»). */
function primerNombre(nombre: string): string {
  const primero = nombre.trim().split(/\s+/)[0] ?? "";
  return primero
    .split("-")
    .map((p) => (p ? p.charAt(0).toLocaleUpperCase("es") + p.slice(1).toLocaleLowerCase("es") : p))
    .join("-");
}

/* Su respuesta, sin saltos de línea y recortada (en una palabra entera) para que
   quepa como una carta corta. El CSS añade un tope de líneas por si acaso. */
const MAX_ECO = 190;
function eco(texto: string): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= MAX_ECO) return limpio;
  const corte = limpio.slice(0, MAX_ECO);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(" "), MAX_ECO * 0.7))}…`;
}

const centro = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const tamanoLetra = (el: Element) => parseFloat(getComputedStyle(el).fontSize) || 1;
/** El rectángulo de las letras (no de la caja que las contiene). */
const rectTexto = (nodo: Node) => {
  const r = document.createRange();
  r.selectNodeContents(nodo);
  return r.getBoundingClientRect();
};

/* Las sombras del papel: en el relevo, las de la tarjeta del sobre (borde de
   0,45 ENCIMA de una sombra hacia arriba); al desplegarse, las de la
   invitación. Mismo número y orden de sombras para poder interpolarlas. */
const SOMBRAS_SOBRE =
  "0px 0px 0px 1px rgba(214, 178, 94, 0.45), inset 0px 0px 0px 1px rgba(248, 227, 166, 0), 0px -10px 30px 0px rgba(0, 0, 0, 0.35)";
const SOMBRAS_PAPEL =
  "0px 0px 0px 1px rgba(214, 178, 94, 0.42), inset 0px 0px 0px 1px rgba(248, 227, 166, 0.05), 0px -10px 30px 0px rgba(0, 0, 0, 0)";

export function Invitacion({ origen, arrancar, alRelevar }: Props) {
  const { fase, codigo, nombre, porQueAhora } = useVao();
  const reducido = useMovimientoReducido();
  const [etapa, setEtapa] = useState<Etapa>("espera");
  const tarjeta = useRef<HTMLDivElement>(null);
  const sombra = useRef<HTMLDivElement>(null);
  const papel = useRef<HTMLDivElement>(null);
  const capaSobre = useRef<HTMLElement>(null);
  const filete = useRef<HTMLSpanElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const sello = useRef<HTMLParagraphElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tituloConfirmacion = useRef<HTMLParagraphElement>(null);
  const registrado = fase === "registrado";

  /* Lo que el efecto del relevo lee sin depender de ello: solo debe correr una
     vez, cuando el sobre termina, aunque cambien estas referencias. */
  const vivos = useRef({ reducido, alRelevar });
  useEffect(() => {
    vivos.current = { reducido, alRelevar };
  });

  /* ── El relevo y el despliegue ──
     useLayoutEffect: medir, colocar la tarjeta encima de la del sobre, ocultar
     ésta y hacer visible aquélla ocurre antes de que el navegador pinte. */
  useLayoutEffect(() => {
    if (!arrancar) return;
    const raiz = tarjeta.current;
    const hoja = papel.current;
    const capa = capaSobre.current;
    const halo = sombra.current;
    const borde = filete.current;
    const dentro = contenido.current;
    const marca = sello.current;
    const cabecera = titulo.current;
    if (!raiz || !hoja || !capa || !halo || !borde || !dentro || !marca || !cabecera) return;

    const { reducido: sinMovimiento, alRelevar: relevar } = vivos.current;
    const vieja = origen.current;
    let terminado = false;
    let relevado = false;
    const avisarRelevo = () => {
      if (relevado) return;
      relevado = true;
      relevar();
    };
    const acabar = () => {
      if (terminado) return;
      terminado = true;
      cargaIntensa.salir();
      avisarRelevo();
      setEtapa("lista");
    };

    cargaIntensa.entrar();
    setEtapa("desplegando"); // visible en este mismo cuadro (antes de pintar)

    /* Sin movimiento (o sin tarjeta de la que salir): aparece en su sitio con un
       fundido corto ENCIMA del sobre, y el sobre se retira debajo de ella. */
    if (sinMovimiento || !vieja) {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          raiz,
          { opacity: 0 },
          { opacity: 1, duration: sinMovimiento ? 0.3 : 0.6, ease: "power1.out", clearProps: "opacity", onComplete: acabar },
        );
      });
      return () => {
        ctx.revert();
        if (!terminado) cargaIntensa.salir();
      };
    }

    /* ── Medidas: todo en coordenadas de pantalla, en el mismo instante ── */
    const fin = raiz.getBoundingClientRect();
    const a = vieja.getBoundingClientRect();
    const tituloViejo = vieja.querySelector<HTMLElement>(".vao-tarjeta-sobre__titulo");
    const selloViejo = vieja.querySelector<HTMLElement>(".vao-tarjeta-sobre__sello");
    const lineas = Array.from(cabecera.querySelectorAll<HTMLElement>("span"));
    const selloTexto = marca.querySelector<HTMLElement>("span");
    const rayas = Array.from(marca.querySelectorAll<HTMLElement>("i"));
    const filas = Array.from(
      dentro.querySelectorAll<HTMLElement>(
        ".vao-invitacion__texto, .vao-formulario > .vao-campo, .vao-formulario > .vao-aceptar, .vao-formulario > .vao-formulario__legal",
      ),
    );

    /* El papel arranca en el rectángulo de la tarjeta del sobre TAL COMO SE VE.
       Aquélla va en una capa propia de la GPU (will-change durante la
       apertura) y el navegador ajusta al píxel su origen y su tamaño por
       separado; el papel no, y redondearía su borde de abajo a otro píxel. Se
       parte del rectángulo ya ajustado (en píxeles del dispositivo). */
    const dpr = window.devicePixelRatio || 1;
    const alPixel = (v: number) => Math.round(v * dpr) / dpr;
    const ancho = fin.width;
    const alto = fin.height;
    const x0 = alPixel(a.left) - fin.left;
    const y0 = alPixel(a.top) - fin.top;
    const ancho0 = alPixel(a.width);
    const alto0 = alPixel(a.height);

    /* Dónde está el borde de abajo del papel en cada instante (las mismas
       curvas que lo mueven): cada fila aparece cuando el borde la alcanza. */
    const curvaA = gsap.parseEase(ASENTAR.curva);
    const curvaD = gsap.parseEase(DESPLEGAR.curva);
    const entre = (v: number) => Math.min(1, Math.max(0, v));
    const bordeEn = (t: number) =>
      y0 * (1 - curvaA(entre(t / ASENTAR.duracion))) +
      alto0 +
      (alto - alto0) * curvaD(entre((t - DESPLEGAR.inicio) / DESPLEGAR.duracion));
    const finDespliegue = DESPLEGAR.inicio + DESPLEGAR.duracion;
    const momento = (y: number) => {
      for (let t = 0; t < finDespliegue; t += 1 / 120) if (bordeEn(t) >= y) return t;
      return finDespliegue;
    };
    /* Cuando el borde ya ha pasado la fila ENTERA (más los 14 px desde los que
       sube): así nunca asoma texto fuera del papel. */
    const entradas = filas.map((f) => {
      const r = f.getBoundingClientRect();
      return Math.max(0.3, momento(r.bottom - fin.top + SUBIDA));
    });

    /* Título: cada línea, encima de la suya en la tarjeta del sobre y a su
       tamaño. Por líneas (no el bloque entero) porque el interlineado de las
       dos tarjetas no es el mismo: así cada renglón coincide al píxel. Los
       centros son los del TEXTO (Range), y la escala parte de ahí. */
    const titulo0 = (() => {
      if (!tituloViejo) return null;
      const textos = Array.from(tituloViejo.childNodes).filter(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
      );
      if (textos.length !== lineas.length) return null;
      const escala = tamanoLetra(tituloViejo) / tamanoLetra(cabecera);
      /* El dorado (.vao-oro-texto) es un degradado a 105° al 240 % × 100 % de
         la caja que lo pinta, colocado al 30 %. En el sobre esa caja es el
         bloque de las DOS líneas, ajustado al texto; aquí cada línea tiene la
         suya, a todo el ancho. Para que cada letra tenga en el relevo el mismo
         color que allí, cada línea empieza con un tamaño y una posición de
         degradado calculados con su geometría (incluida la pequeña componente
         vertical del ángulo, que hace la segunda línea algo más clara), y
         vuelve a su 240 % / 30 % mientras crece. */
      const sen = Math.sin((105 * Math.PI) / 180);
      const cos = -Math.cos((105 * Math.PI) / 180);
      const rv = tituloViejo.getBoundingClientRect();
      const largoViejo = 2.4 * rv.width * sen + rv.height * cos; // largo de su línea de degradado
      return {
        escala,
        lineas: lineas.map((l, i) => {
          const caja = l.getBoundingClientRect();
          const rt = rectTexto(textos[i]);
          const cv = centro(rt);
          const cf = centro(rectTexto(l));
          const w = caja.width;
          /* Mismo gradiente por píxel de pantalla ⇒ largo = el de allí / escala. */
          const tam = (largoViejo / escala - caja.height * cos) / sen;
          /* Y el mismo color en el centro del texto de la línea. */
          const enViejo = (cv.x - rv.left - 0.78 * rv.width) * sen + (cv.y - rv.top - rv.height / 2) * cos;
          const pos =
            cf.x - caja.left - tam / 2 + ((cf.y - caja.top - caja.height / 2) * cos) / sen - enViejo / (sen * escala);
          return {
            x: cv.x - cf.x,
            y: cv.y - cf.y,
            origen: `${cf.x - caja.left}px ${cf.y - caja.top}px`,
            w,
            tam,
            pos,
          };
        }),
      };
    })();

    /* Sello: el «XIII», encima del de la tarjeta del sobre. Allí el espaciado
       es 0,5 em y aquí 0,55 em: empieza con el de allí y se abre al crecer. */
    const sello0 = (() => {
      if (!selloViejo || !selloTexto) return null;
      const caja = selloTexto.getBoundingClientRect();
      const letra = tamanoLetra(selloTexto);
      const cv = centro(rectTexto(selloViejo));
      const cf = centro(rectTexto(selloTexto));
      return {
        x: cv.x - cf.x,
        y: cv.y - cf.y,
        origen: `${cf.x - caja.left}px ${cf.y - caja.top}px`,
        escala: tamanoLetra(selloViejo) / letra,
        espacio0: 0.5 * letra,
        espacio: 0.55 * letra,
      };
    })();

    /* Si la pantalla cambia de ANCHO a mitad (girar el móvil), las medidas ya
       no valen: se termina al instante. La barra del navegador que entra y sale
       al hacer scroll solo cambia el alto y no cuenta. */
    let linea: gsap.core.Timeline | null = null;
    const anchoInicial = window.innerWidth;
    const alCambiar = () => {
      if (window.innerWidth !== anchoInicial) linea?.progress(1);
    };
    window.addEventListener("resize", alCambiar);

    const animados = [hoja, capa, halo, borde, cabecera, ...lineas, ...rayas, ...filas];
    if (selloTexto) animados.push(selloTexto);

    const ctx = gsap.context(() => {
      /* ── El relevo: el primer cuadro es idéntico a la tarjeta del sobre ── */
      /* autoRound: false — GSAP redondea a píxel entero las medidas que no son
         transform; aquí eso desplazaría el papel hasta 1 px de la tarjeta. */
      gsap.set(hoja, {
        left: x0,
        top: y0,
        width: ancho0,
        height: alto0,
        borderRadius: 6,
        boxShadow: SOMBRAS_SOBRE,
        autoRound: false,
      });
      gsap.set(capa, { opacity: 1 });
      gsap.set(halo, { x: x0, y: y0, scaleX: ancho0 / ancho, scaleY: alto0 / alto, opacity: 0 });
      gsap.set(borde, { opacity: 0 });
      gsap.set(filas, { opacity: 0, y: SUBIDA });
      if (titulo0) {
        titulo0.lineas.forEach((t, i) => {
          gsap.set(lineas[i], {
            x: t.x,
            y: t.y,
            scale: titulo0.escala,
            transformOrigin: t.origen,
            backgroundSize: `${t.tam}px 100%`,
            backgroundPosition: `${t.pos}px 50%`,
          });
        });
      } else {
        gsap.set(cabecera, { opacity: 0 });
      }
      if (sello0 && selloTexto) {
        gsap.set(selloTexto, {
          x: sello0.x,
          y: sello0.y,
          scale: sello0.escala,
          transformOrigin: sello0.origen,
          letterSpacing: `${sello0.espacio0}px`,
        });
      }
      gsap.set(rayas, { scaleX: 0, transformOrigin: (i: number) => (i === 0 ? "100% 50%" : "0% 50%") });
      vieja.style.visibility = "hidden";

      /* ── El despliegue ──
         En pausa hasta el cuadro siguiente: el reloj empieza cuando el relevo
         ya está pintado. Si contara desde aquí, el trabajo de este mismo cuadro
         (medir, montar) haría que el primer cuadro visible ya llegara movido. */
      const tl = gsap.timeline({
        paused: true,
        onComplete() {
          window.removeEventListener("resize", alCambiar);
          gsap.set(animados, { clearProps: "all" });
          acabar();
        },
      });
      linea = tl;

      /* Asentar: baja a su sitio y se ensancha (papel, sombra, título, sello). */
      const asentar = { duration: ASENTAR.duracion, ease: ASENTAR.curva };
      tl.to(hoja, { left: 0, top: 0, width: ancho, borderRadius: 14, autoRound: false, ...asentar }, 0)
        .to(halo, { x: 0, y: 0, scaleX: 1, ...asentar }, 0);
      if (titulo0) {
        /* …y el brillo vuelve a su 240 % / 30 % (en píxeles, para interpolar). */
        titulo0.lineas.forEach(({ w }, i) => {
          tl.to(
            lineas[i],
            {
              x: 0,
              y: 0,
              scale: 1,
              backgroundSize: `${2.4 * w}px 100%`,
              backgroundPosition: `${-0.42 * w}px 50%`,
              ...asentar,
            },
            0,
          );
        });
      } else {
        tl.to(cabecera, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0.35);
      }
      if (sello0 && selloTexto) {
        tl.to(selloTexto, { x: 0, y: 0, scale: 1, letterSpacing: `${sello0.espacio}px`, ...asentar }, 0);
      }

      /* Desplegar: el papel crece hacia abajo. */
      const desplegar = { duration: DESPLEGAR.duracion, ease: DESPLEGAR.curva };
      tl.to(hoja, { height: alto, autoRound: false, ...desplegar }, DESPLEGAR.inicio)
        .to(halo, { scaleY: 1, ...desplegar }, DESPLEGAR.inicio);

      /* El aspecto pasa del de la tarjeta del sobre al de la invitación. */
      tl.to(hoja, { boxShadow: SOMBRAS_PAPEL, duration: 0.7, ease: "power1.inOut" }, 0.15)
        .to(capa, { opacity: 0, duration: 0.7, ease: "power1.inOut" }, 0.15)
        .to(halo, { opacity: 1, duration: 0.9, ease: "power1.inOut" }, 0.25)
        .to(rayas, { scaleX: 1, duration: 0.8, ease: "power2.out" }, 0.55)
        .to(borde, { opacity: 1, duration: 0.6, ease: "power1.out" }, finDespliegue - 0.45);

      /* Cada fila, cuando el borde del papel llega a ella. */
      filas.forEach((f, i) => {
        tl.to(f, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, entradas[i]);
      });

      /* La tarjeta ya ha dejado libre el texto de arriba: vuelve a encenderse
         (CSS, con :has). Un atributo y no un estado de React: re-renderizar a
         mitad del movimiento costaba cuadros. */
      tl.call(() => raiz.setAttribute("data-despejada", ""), [], DESPEJE);
    });
    const arranque = requestAnimationFrame(() => linea?.play());

    return () => {
      cancelAnimationFrame(arranque);
      window.removeEventListener("resize", alCambiar);
      if (!terminado) raiz.removeAttribute("data-despejada");
      ctx.revert();
      vieja.style.visibility = "";
      if (!terminado) cargaIntensa.salir();
    };
    // Solo cuando el sobre termina: el relevo ocurre una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrancar]);

  /* Lista: el foco va al título (el lector de pantalla la anuncia). Sin
     desplazar la página. */
  useEffect(() => {
    if (etapa === "lista") titulo.current?.focus({ preventScroll: true });
  }, [etapa]);

  /* La ceremonia del sello. La lluvia vira al dorado cuando se estampa y
     vuelve al verde (LluviaVao interpola). Con movimiento reducido, no vira. */
  useEffect(() => {
    if (!registrado || reducido) return;
    const subir = window.setTimeout(() => (ambiente.oro = 1), 950);
    const bajar = window.setTimeout(() => (ambiente.oro = 0), 3400);
    return () => {
      window.clearTimeout(subir);
      window.clearTimeout(bajar);
      ambiente.oro = 0;
    };
  }, [registrado, reducido]);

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
    <div
      ref={tarjeta}
      className="vao-invitacion"
      data-etapa={etapa}
      data-registrado={registrado ? "true" : "false"}
      inert={etapa !== "lista"}
    >
      <div ref={sombra} className="vao-invitacion__sombra" aria-hidden />
      <div ref={papel} className="vao-invitacion__papel" aria-hidden>
        <i ref={capaSobre} className="vao-invitacion__papel-sobre" />
      </div>
      <span ref={filete} className="vao-invitacion__filete" aria-hidden />
      <div ref={contenido} className="vao-invitacion__contenido">
        <p ref={sello} className="vao-invitacion__sello vao-mono" aria-hidden>
          <i />
          <span>XIII</span>
          <i />
        </p>
        {/* Al registrarse, «Estás invitada…» y su texto se pliegan: la
            confirmación es lo único que queda. */}
        <div className="vao-cabecera" aria-hidden={registrado || undefined}>
          <div className="vao-cabecera__dentro">
            <h2 ref={titulo} tabIndex={-1} className="vao-invitacion__titulo">
              <span className="vao-oro-texto">{INVITACION.titulo[0]}</span>{" "}
              <span className="vao-oro-texto">{INVITACION.titulo[1]}</span>
            </h2>
            <p className="vao-invitacion__texto">{INVITACION.texto}</p>
          </div>
        </div>

        <div className="vao-pliegue" data-abierto={registrado ? "false" : "true"} inert={registrado}>
          <div className="vao-pliegue__dentro">
            <FormularioInvitacion />
          </div>
        </div>

        <div className="vao-pliegue" data-abierto={registrado ? "true" : "false"} inert={!registrado}>
          <div className="vao-pliegue__dentro">
            <div className="vao-confirmacion">
              {/* El sello: cera dorada que se estampa sobre la tarjeta, con su
                  número debajo. Solo existe una vez registrado (así sus
                  definiciones SVG no chocan con las del sobre). */}
              {registrado && (
                <div className="vao-confirmacion__sello" aria-hidden>
                  <span className="vao-confirmacion__resplandor" />
                  <LacreEntero />
                </div>
              )}
              {codigo && <CodigoDescifrado key={codigo} codigo={codigo} />}
              {/* El salto al 99 %, donde se está mirando (decorativa: la
                  barra grande ya está en el árbol de accesibilidad). */}
              <div className="vao-confirmacion__progreso" aria-hidden>
                <BarraSistema modo="fija" variante="tarjeta" />
              </div>
              <p ref={tituloConfirmacion} tabIndex={-1} className="vao-confirmacion__texto">
                <span className="vao-confirmacion__dentro">
                  {nombre.trim()
                    ? `${primerNombre(nombre)}, ${CONFIRMACION.texto[0].charAt(0).toLocaleLowerCase("es")}${CONFIRMACION.texto[0].slice(1)}`
                    : CONFIRMACION.texto[0]}
                </span>{" "}
                {CONFIRMACION.texto[1]}
              </p>
              {/* Lo que escribió, devuelto como una carta. React lo escapa. */}
              {porQueAhora.trim() && (
                <blockquote className="vao-confirmacion__eco">
                  <span className="vao-confirmacion__eco-etiqueta vao-mono">Escribiste:</span>
                  <p>{`«${eco(porQueAhora)}»`}</p>
                </blockquote>
              )}
              {/* La firma se escribe sola (revelado de izquierda a derecha).
                  Siempre en el DOM: así la tipografía ya está cargada cuando
                  empieza a dibujarse. */}
              <div className="vao-confirmacion__firma">
                <span className="vao-confirmacion__regla" aria-hidden />
                <span className="vao-confirmacion__trazo vao-oro-texto">Pilar Sousa</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
