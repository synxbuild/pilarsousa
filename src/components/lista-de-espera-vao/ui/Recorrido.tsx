"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ambiente } from "@/components/lista-de-espera-vao/ui/carga";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { Hud } from "@/components/lista-de-espera-vao/ui/Hud";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  EL RECORRIDO — cinco escenas a pantalla completa, movidas por el scroll.

  ── CÓMO FUNCIONA ──
  Una pista alta (LARGO + 1 pantallas) con un escenario `position: sticky` de
  100svh. El scroll es el NATIVO: nada de secuestrar la rueda ni de saltos
  forzados. Un único oyente (pasivo, un cuadro como mucho) convierte el scroll
  en "pantallas recorridas" (s) y escribe transform/opacity/filter DIRECTAMENTE
  en cada pieza; sin estado de React por cuadro, sin variables CSS heredadas.

    01 Reinicio   ya está en pantalla; sale (se aleja, como si la cámara avanzara)
    02 Frase      sus palabras suben una a una desde una máscara, desenfocadas
    03 Promesa    «Hay algo que todavía no podemos contarte.»
    04 Promesa    «Pero puedes ser de las primeras personas en recibirlo.»
    05 El sobre   el clímax: el mundo se oscurece, un foco lo ilumina, queda solo

  Cada escena ENTRA y SALE de forma distinta: entra palabra a palabra, de abajo
  a arriba, de borroso a nítido; sale todo junto, hacia arriba, desenfocándose,
  mientras la escena entera crece un poco (la cámara atraviesa el texto).
  Detrás, tres capas con velocidades distintas dan profundidad: la lluvia (fondo
  lejano, hace zoom), dos luces suaves (dorada y verde) que se desplazan a
  ritmos propios y respiran, y el texto delante.

  ── ABRIR EL SOBRE: SOLO QUEDA EL FORMULARIO ──
  El hilo se suelta (fase "abriendo") y el recorrido deja de ser alto: las
  escenas anteriores se desmontan y el escenario pasa a flujo normal. Para que
  el sobre NO se mueva ni un píxel, se mide dónde estaba (fijarArriba) y el
  escenario reserva exactamente ese hueco arriba (--vao-arriba); y el scroll se
  reinicia en el mismo cuadro en que cambia el diseño (useLayoutEffect, antes
  de pintar). Cuando la invitación termina de desplegarse (fase "invitacion")
  la tarjeta se centra en la pantalla: se mide dónde queda y se anima desde
  donde estaba (FLIP), de modo que se desliza a su sitio en vez de saltar.

  ── ACCESIBILIDAD ──
  Las escenas fuera de turno solo tienen opacidad 0 (siguen en el árbol de
  accesibilidad y el teclado las alcanza): si el foco entra en el sobre antes de
  tiempo, la página baja hasta él. Con movimiento reducido cada escena
  simplemente aparece y desaparece, sin desplazamiento, escala ni desenfoque.
*/

/** Pantallas de scroll que dura el recorrido (la pista mide LARGO + 1). */
export const LARGO = 5.2;

type Rango = readonly [number, number];
type Def = { entra: Rango | null; sale: Rango | null };

/* Cuándo entra y sale cada escena, en pantallas de scroll. Las salidas y las
   entradas se solapan un poco (la siguiente empieza justo antes de que la
   anterior termine): un solo gesto, no una cola. */
const DEFS: readonly Def[] = [
  { entra: null, sale: [0.3, 0.75] },
  { entra: [0.65, 1.1], sale: [1.45, 1.9] },
  { entra: [1.8, 2.25], sale: [2.6, 3.05] },
  { entra: [2.95, 3.4], sale: [3.8, 4.25] },
  { entra: [4.15, 4.7], sale: null },
];
const N = DEFS.length;
const SOBRE_I = N - 1;

/* Con movimiento reducido: la escena k está desde CORTES[k] hasta CORTES[k+1]. */
const CORTES = [
  -Infinity,
  ...DEFS.slice(1).map((d, i) => ((DEFS[i].sale as Rango)[1] + (d.entra as Rango)[0]) / 2),
  Infinity,
];

const lim = (x: number) => Math.min(1, Math.max(0, x));
const suave = (x: number) => x * x * (3 - 2 * x);
const salida = (x: number) => 1 - Math.pow(1 - x, 3);

type Modo = "recorrido" | "abierta" | "final";

type Ctx = {
  /** El sobre está cerca: ya conviene precargar la invitación. */
  sobreCerca: boolean;
  /** Anota dónde está el sobre en pantalla, justo antes de abrirse. */
  fijarArriba: () => void;
};
const RecorridoCtx = createContext<Ctx>({ sobreCerca: false, fijarArriba: () => undefined });
export const useRecorrido = () => useContext(RecorridoCtx);

type Props = {
  reinicio: ReactNode;
  frase: ReactNode;
  promesaUno: ReactNode;
  promesaDos: ReactNode;
  sobre: ReactNode;
};

export function Recorrido({ reinicio, frase, promesaUno, promesaDos, sobre }: Props) {
  const { fase } = useVao();
  const reducido = useMovimientoReducido();
  const modo: Modo = fase === "sellado" ? "recorrido" : fase === "abriendo" ? "abierta" : "final";

  const raiz = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const destello = useRef<HTMLDivElement>(null);
  /** Distancia del sobre al borde de arriba de la pantalla (px). */
  const arriba = useRef(0);
  const [sobreCerca, setSobreCerca] = useState(false);
  const [hudVisible, setHudVisible] = useState(false);

  const fijarArriba = useCallback(() => {
    const celda = raiz.current?.querySelector(".vao-sobre-seccion__escenario");
    if (celda) arriba.current = celda.getBoundingClientRect().top;
  }, []);

  /* ── El scroll → las escenas ─────────────────────────────────────────────── */
  useEffect(() => {
    if (modo !== "recorrido") return;
    const el = raiz.current;
    if (!el) return;
    const capas = Array.from(el.querySelectorAll<HTMLElement>("[data-capa]"));
    const escenario = el.querySelector<HTMLElement>(".vao-recorrido__escenario");
    if (capas.length !== N || !escenario) return;

    const piezas = capas.map((capa) => ({
      capa,
      palabras: Array.from(capa.querySelectorAll<HTMLElement>(".vao-pal__in")),
      regla: capa.querySelector<HTMLElement>(".vao-gran__regla"),
      foco: capa.querySelector<HTMLElement>(".vao-capa__foco"),
      firma: "",
      firmas: [] as string[],
      activa: false,
      brillo: false,
    }));
    const lluvia = document.querySelector<HTMLElement>(".vao-lluvia");
    const luzOro = el.querySelector<HTMLElement>(".vao-atmos__capa--oro");
    const luzVerde = el.querySelector<HTMLElement>(".vao-atmos__capa--verde");
    const hudN = el.querySelector<HTMLElement>(".vao-hud__n");
    const hudLinea = el.querySelector<HTMLElement>(".vao-hud__linea i");
    const hudMarcas = Array.from(el.querySelectorAll<HTMLElement>(".vao-hud__marcas i"));
    const hudY = el.querySelector<HTMLElement>(".vao-hud__y");

    let alto = escenario.clientHeight || window.innerHeight;
    let raf = 0;
    let cerca = false;
    let hud = false;
    let texto = false;
    let foco = false;
    let indice = -1;
    let ultimaY = "";
    let ultimaLinea = "";

    const aplicar = () => {
      raf = 0;
      /* El cambio de modo ya está en el DOM, pero la limpieza de este efecto
         (pasivo) llega después: el scroll a 0 de la apertura dispara un cuadro
         que, sin esta guarda, volvería a escribir estilos de "escena 0". */
      if (el.dataset.modo !== "recorrido") return;
      const y = window.scrollY;
      const s = Math.min(LARGO, Math.max(0, y / alto));

      piezas.forEach((p, i) => {
        const def = DEFS[i];
        const rIn = def.entra ? lim((s - def.entra[0]) / (def.entra[1] - def.entra[0])) : 1;
        const rOut = def.sale ? lim((s - def.sale[0]) / (def.sale[1] - def.sale[0])) : 0;
        const tIn = suave(rIn);
        const tOut = suave(rOut);
        const conPalabras = p.palabras.length > 0;

        let o: number;
        let esc = 1;
        let desp = 0;
        if (reducido) {
          o = s >= CORTES[i] && s < CORTES[i + 1] ? 1 : 0;
        } else if (conPalabras) {
          /* La escena entera: se acerca al entrar (0,93 → 1) y, al salir,
             crece y se difumina: la cámara pasa a través. */
          o = Math.min(1, tIn * 2.5) * (1 - Math.max(0, (tOut - 0.7) / 0.3));
          esc = 0.93 + 0.07 * tIn + 0.09 * tOut;
        } else {
          o = tIn * (1 - tOut);
          esc = 0.95 + 0.05 * tIn + 0.08 * tOut;
          desp = (1 - tIn) * 30;
        }

        const firma = `${o.toFixed(3)}|${esc.toFixed(3)}|${desp.toFixed(1)}`;
        if (firma !== p.firma) {
          p.firma = firma;
          p.capa.style.opacity = o.toFixed(3);
          p.capa.style.transform = reducido ? "none" : `translate3d(0, ${desp.toFixed(1)}px, 0) scale(${esc.toFixed(4)})`;
        }
        /* Solo recibe toques la escena que está del todo a la vista. */
        const activa = i === SOBRE_I ? tIn >= 0.995 : o > 0.95;
        if (activa !== p.activa) {
          p.activa = activa;
          p.capa.dataset.activa = activa ? "true" : "false";
        }

        if (conPalabras && !reducido) {
          const n = p.palabras.length;
          p.palabras.forEach((w, k) => {
            const f = n > 1 ? k / (n - 1) : 0;
            /* Entrada: escalonada y no uniforme (las primeras palabras, más
               juntas); salida: casi a la vez, de arriba a abajo. */
            const wIn = salida(lim((rIn - 0.55 * Math.pow(f, 0.85)) / 0.45));
            const wOut = suave(lim((rOut - 0.28 * f) / 0.72));
            const ty = (1 - wIn) * 112 - wOut * 46;
            const blur = (1 - wIn) * 10 + wOut * 9;
            const op = wIn * (1 - wOut);
            const f2 = `${ty.toFixed(1)}|${blur.toFixed(1)}|${op.toFixed(2)}`;
            if (f2 !== p.firmas[k]) {
              p.firmas[k] = f2;
              w.style.transform = `translate3d(0, ${ty.toFixed(1)}%, 0)`;
              w.style.opacity = op.toFixed(2);
              w.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : "none";
            }
          });
          /* El destello del dorado: una pasada cuando la frase queda leíble. */
          const brillo = tIn > 0.85 && tOut < 0.05;
          if (brillo !== p.brillo) {
            p.brillo = brillo;
            p.capa.dataset.brillo = brillo ? "true" : "false";
          }
          if (p.regla) p.regla.style.transform = `scaleX(${(tIn * (1 - tOut)).toFixed(3)})`;
        }
        if (p.foco) p.foco.style.opacity = tIn.toFixed(3);
      });

      /* Profundidad: tres velocidades. */
      if (!reducido) {
        if (luzOro) {
          luzOro.style.transform = `translate3d(-50%, -50%, 0) translate3d(0, ${((2.6 - s) * 34).toFixed(1)}px, 0) scale(${(1 + s * 0.045).toFixed(3)})`;
        }
        if (luzVerde) {
          luzVerde.style.transform = `translate3d(0, ${(-s * 52).toFixed(1)}px, 0) scale(${(1 + s * 0.03).toFixed(3)})`;
        }
        if (lluvia) {
          lluvia.style.transform = `scale(${(1.02 + s * 0.02).toFixed(3)}) translate3d(0, ${(-s * 7).toFixed(1)}px, 0)`;
        }
      }

      /* Estados que cambian pocas veces: solo se escriben al cruzar el umbral. */
      const nuevoTexto = s >= 0.7 && s < 4.15;
      const nuevoFoco = s >= 4.3;
      if (nuevoTexto !== texto) {
        texto = nuevoTexto;
        el.dataset.texto = texto ? "true" : "false";
      }
      if (nuevoFoco !== foco) {
        foco = nuevoFoco;
        el.dataset.foco = foco ? "true" : "false";
        ambiente.lento = foco;
      }
      const nuevoCerca = s >= 2.7;
      if (nuevoCerca !== cerca) {
        cerca = nuevoCerca;
        setSobreCerca(cerca);
      }
      const nuevoHud = s >= 0.8;
      if (nuevoHud !== hud) {
        hud = nuevoHud;
        setHudVisible(hud);
      }

      /* HUD: índice, línea de progreso, marcas, profundidad. */
      let k = 0;
      while (k < N && s >= CORTES[k + 1]) k += 1;
      if (k !== indice) {
        indice = k;
        if (hudN) hudN.textContent = String(k + 1).padStart(2, "0");
        hudMarcas.forEach((m, j) => (m.dataset.activo = j === k ? "true" : "false"));
      }
      const linea = `scaleX(${(s / LARGO).toFixed(3)})`;
      if (hudLinea && linea !== ultimaLinea) {
        ultimaLinea = linea;
        hudLinea.style.transform = linea;
      }
      const profundidad = `y ${String(Math.round(y)).padStart(5, "0")}`;
      if (hudY && profundidad !== ultimaY) {
        ultimaY = profundidad;
        hudY.textContent = profundidad;
      }
    };

    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(aplicar);
    };
    const alCambiar = () => {
      alto = escenario.clientHeight || window.innerHeight;
      pedir();
    };
    /* Si el teclado llega al sobre antes de tiempo, la página baja hasta él. */
    const alEnfocar = (e: FocusEvent) => {
      const dentro = (e.target as Element | null)?.closest("[data-capa]");
      if (dentro === capas[SOBRE_I] && window.scrollY / alto < (DEFS[SOBRE_I].entra as Rango)[1] - 0.01) {
        window.scrollTo({ top: LARGO * alto, left: 0, behavior: "instant" });
      }
    };

    aplicar();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", alCambiar);
    el.addEventListener("focusin", alEnfocar);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", alCambiar);
      el.removeEventListener("focusin", alEnfocar);
      ambiente.lento = false;
    };
  }, [modo, reducido]);

  /* ── Al abrirse el sobre: solo queda el formulario ───────────────────────── */
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el || modo === "recorrido") return;

    /* Fuera lo que escribió el recorrido: ahora manda el CSS. */
    el.querySelectorAll<HTMLElement>("[data-capa], .vao-capa__foco, .vao-atmos__capa").forEach((n) => {
      n.style.opacity = "";
      n.style.transform = "";
    });
    el.dataset.texto = "false";
    el.dataset.foco = "false";
    ambiente.lento = false;

    if (modo === "abierta") {
      /* El escenario reserva el hueco de arriba y el scroll vuelve a 0 en el
         MISMO cuadro: el sobre no se mueve. */
      el.style.setProperty("--vao-arriba", `${arriba.current}px`);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      arriba.current = el.querySelector(".vao-sobre-seccion__escenario")?.getBoundingClientRect().top ?? arriba.current;
      /* El estallido de luz sale del lacre. */
      const lacre = el.querySelector<HTMLElement>(".vao-lacre");
      const luz = destello.current;
      if (lacre && luz) {
        const r = lacre.getBoundingClientRect();
        luz.style.left = `${r.left + r.width / 2}px`;
        luz.style.top = `${r.top + r.height / 2}px`;
      }
      return;
    }

    /* Final: la tarjeta se centra; se desliza desde donde estaba (FLIP). */
    const celda = el.querySelector(".vao-sobre-seccion__escenario");
    const capa = el.querySelector<HTMLElement>(".vao-capa--sobre");
    el.style.removeProperty("--vao-arriba");
    if (!celda || !capa || reducido) return;
    const delta = arriba.current - celda.getBoundingClientRect().top;
    if (Math.abs(delta) < 1.5) return;
    const anim = capa.animate(
      [{ transform: `translate3d(0, ${delta}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
      { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => anim.cancel();
  }, [modo, reducido]);

  /* Mientras no es "recorrido", se sigue la posición del sobre por si la
     persona hace scroll durante la apertura (para el FLIP de después). */
  useEffect(() => {
    if (modo === "recorrido") return;
    const guardar = () => {
      const celda = raiz.current?.querySelector(".vao-sobre-seccion__escenario");
      if (celda) arriba.current = celda.getBoundingClientRect().top;
    };
    window.addEventListener("scroll", guardar, { passive: true });
    return () => window.removeEventListener("scroll", guardar);
  }, [modo]);

  /* ── Puntero fino (ratón): luz que sigue al cursor + botón magnético ─────── */
  useEffect(() => {
    const el = raiz.current;
    const luz = cursor.current;
    if (!el || !luz || reducido) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let raf = 0;
    let x = 0;
    let y = 0;
    const pintar = () => {
      raf = 0;
      luz.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    const alMover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(pintar);
      luz.dataset.activo = "true";
      /* Botón magnético: se inclina hacia el cursor (propiedad `translate`,
         independiente de `transform`, que usa el efecto de pulsado). */
      const boton = (e.target as Element | null)?.closest<HTMLElement>(".vao-aceptar");
      if (boton && !boton.matches(":disabled")) {
        const r = boton.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        boton.style.translate = `${(dx * 14).toFixed(1)}px ${(dy * 9).toFixed(1)}px`;
      }
    };
    const alSalir = (e: PointerEvent) => {
      const boton = (e.target as Element | null)?.closest<HTMLElement>(".vao-aceptar");
      if (boton) boton.style.translate = "";
    };
    const alIrse = () => {
      luz.dataset.activo = "false";
    };
    window.addEventListener("pointermove", alMover, { passive: true });
    el.addEventListener("pointerout", alSalir);
    document.documentElement.addEventListener("pointerleave", alIrse);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", alMover);
      el.removeEventListener("pointerout", alSalir);
      document.documentElement.removeEventListener("pointerleave", alIrse);
    };
  }, [reducido]);

  const valor = useMemo<Ctx>(() => ({ sobreCerca, fijarArriba }), [sobreCerca, fijarArriba]);
  const enRecorrido = modo === "recorrido";

  return (
    <RecorridoCtx.Provider value={valor}>
      <div
        ref={raiz}
        className="vao-recorrido"
        data-modo={modo}
        data-texto="false"
        data-foco="false"
        style={{ "--vao-largo": LARGO } as CSSProperties}
      >
        {/* Las capas de profundidad (fijas, detrás del contenido). */}
        <div className="vao-atmos" aria-hidden>
          <div className="vao-atmos__capa vao-atmos__capa--oro">
            <i />
          </div>
          <div className="vao-atmos__capa vao-atmos__capa--verde">
            <i />
          </div>
          <div ref={cursor} className="vao-atmos__cursor" data-activo="false" />
        </div>
        <div ref={destello} className="vao-estallido" aria-hidden />
        <Hud visible={hudVisible} />

        <div className="vao-recorrido__pista">
          <div className="vao-recorrido__escenario">
            {enRecorrido && (
              <>
                <div data-capa className="vao-capa vao-capa--reinicio" data-activa="true">
                  {reinicio}
                </div>
                <div data-capa className="vao-capa vao-capa--texto" data-activa="false" data-brillo="false">
                  <span className="vao-gran__regla" aria-hidden />
                  {frase}
                </div>
                <div data-capa className="vao-capa vao-capa--texto" data-activa="false" data-brillo="false">
                  <span className="vao-gran__regla" aria-hidden />
                  {promesaUno}
                </div>
                <div data-capa className="vao-capa vao-capa--texto" data-activa="false" data-brillo="false">
                  <span className="vao-gran__regla" aria-hidden />
                  {promesaDos}
                </div>
              </>
            )}
            <div data-capa className="vao-capa vao-capa--sobre" data-activa="false">
              <div className="vao-capa__foco" aria-hidden>
                <i />
              </div>
              {sobre}
            </div>
          </div>
        </div>
      </div>
    </RecorridoCtx.Provider>
  );
}
