"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PUNTADAS } from "@/components/lista-de-espera-vao/config";
import { SOBRE } from "@/components/lista-de-espera-vao/content";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { ESCENA, NUDO, PUNTADAS_XY, REPOSO, pctX, pctY } from "@/components/lista-de-espera-vao/ui/geometria";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  EL HILO DORADO — la interacción central.

  Dibujo: dos vueltas de hilo (horizontal y vertical) cruzan el sobre y se
  anudan bajo el lacre; de ahí cuelga un cabo que termina en un tirador. Cinco
  puntadas sujetan las vueltas al papel.

  ── EL GESTO ──
  · Se tira del tirador con el dedo o el ratón (Pointer Events + captura del
    puntero: el gesto sigue aunque el dedo se salga del tirador). Cuenta tirar
    hacia ABAJO o hacia un LADO; hacia arriba no.
  · RESISTENCIA: el tirador se mueve menos que el dedo y cada vez menos (curva
    de goma), y el hilo se tensa y brilla más cuanto más se tira.
  · Cada tramo de recorrido hace saltar UNA puntada, con un destello dorado (y
    un tic si el sonido está activo, y una vibración mínima en Android).
  · Si se suelta antes: el tirador vuelve con un muelle, PERO las puntadas que
    ya saltaron no vuelven. Lo avanzado no se pierde del todo; solo el tramo en
    curso. Nunca se queda trabado.
  · Al saltar la quinta, las vueltas se deslizan hacia el nudo y el cabo cae.

  ── TECLADO ──
  Con el tirador enfocado, MANTENER la barra espaciadora tira a ritmo fijo
  (~0,55 s por puntada) y soltarla es soltar el hilo: el mismo gesto, no un
  atajo. La barra solo se intercepta en este botón.

  ── SCROLL EN MÓVIL ──
  touch-action: none SOLO en el tirador. El resto de la página hace scroll
  con normalidad, incluida la zona del sobre.

  ── RENDIMIENTO ──
  Todo el movimiento va por refs y requestAnimationFrame. React solo se entera
  cuando salta una puntada (5 veces en total).
*/

type Props = {
  alSoltarse: () => void;
};

const L_MAX = 64; // desplazamiento visual máximo del tirador (unidades viewBox)
const RITMO_TECLADO = 0.55; // segundos por puntada con la barra espaciadora

/* El escenario (recibe --tension y --brillo para la luz y el lacre) se busca
   desde el propio SVG del hilo, en vez de recibirlo como prop. */
function escenaDe(el: Element | null): HTMLElement | null {
  return el?.closest<HTMLElement>(".vao-escena") ?? null;
}

export function Hilo({ alSoltarse }: Props) {
  const { sonar } = useVao();
  const reducido = useMovimientoReducido();
  const idAyuda = useId();
  const idIndicacion = useId();

  const [saltadas, setSaltadas] = useState(0);
  const [aviso, setAviso] = useState("");
  const [suelto, setSuelto] = useState(false);
  const [agarrado, setAgarrado] = useState(false);

  const boton = useRef<HTMLButtonElement>(null);
  const cabo = useRef<SVGPathElement>(null);
  const cabo2 = useRef<SVGPathElement>(null);
  const tirador = useRef<SVGGElement>(null);
  const lienzo = useRef<SVGSVGElement>(null);

  /* Estado del gesto: refs, para no re-renderizar en cada cuadro. */
  const g = useRef({
    saltadas: 0,
    base: 0, // px ya "ganados" al empezar el gesto (puntadas saltadas × paso)
    d: 0, // px tirados en el gesto actual
    dirX: 0,
    dirY: 1,
    ox: 0, // desplazamiento visual (viewBox)
    oy: 0,
    vx: 0,
    vy: 0,
    activo: false,
    teclado: false,
    inicio: { x: 0, y: 0 },
    escala: 1, // px por unidad de viewBox
    paso: 24, // px por puntada (se recalcula al empezar cada gesto)
    raf: 0,
    ultimo: 0,
    terminado: false,
  });

  /* ── Dibujar ───────────────────────────────────────────────────────────── */
  const aplicar = useCallback(() => {
    const s = g.current;
    const hx = REPOSO.x + s.ox;
    const hy = REPOSO.y + s.oy;
    const tension = Math.min(1, Math.hypot(s.ox, s.oy) / L_MAX);
    /* El cabo cuelga con comba en reposo y se tensa en línea recta al tirar. */
    const cx = NUDO.x + (hx - NUDO.x) * 0.5 + (1 - tension) * 26;
    const cy = NUDO.y + (hy - NUDO.y) * 0.5 + (1 - tension) * 18;
    const d = `M${NUDO.x} ${NUDO.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`;
    cabo.current?.setAttribute("d", d);
    cabo2.current?.setAttribute("d", d);
    tirador.current?.setAttribute("transform", `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`);
    if (boton.current) {
      boton.current.style.transform = `translate(-50%, -50%) translate(${(s.ox * s.escala).toFixed(1)}px, ${(s.oy * s.escala).toFixed(1)}px)`;
    }
    const brillo = Math.min(1, (s.saltadas + (s.activo ? Math.min(1, s.d / s.paso) : 0)) / PUNTADAS);
    const escena = escenaDe(lienzo.current);
    escena?.style.setProperty("--tension", tension.toFixed(3));
    escena?.style.setProperty("--brillo", brillo.toFixed(3));
  }, []);

  /* ── Puntadas ──────────────────────────────────────────────────────────── */
  const saltar = useCallback(
    (n: number) => {
      setSaltadas(n);
      setAviso(SOBRE.puntadaSr(n, PUNTADAS));
      sonar("puntada");
      /* Vibración mínima (solo Android la admite), y solo tras un gesto real:
         sin él el navegador la bloquea y deja un aviso en la consola. */
      if (!reducido && "vibrate" in navigator && navigator.userActivation?.hasBeenActive) {
        navigator.vibrate(12);
      }
    },
    [sonar, reducido],
  );

  const completar = useCallback(() => {
    const s = g.current;
    if (s.terminado) return;
    s.terminado = true;
    s.activo = false;
    cancelAnimationFrame(s.raf);
    setSuelto(true);
    setAviso(SOBRE.hiloSueltoSr);
    window.setTimeout(alSoltarse, reducido ? 250 : 1100);
  }, [alSoltarse, reducido]);

  /** Avanza el gesto `d` px en la dirección dada y hace saltar lo que toque. */
  const tirar = useCallback(
    (d: number, dirX: number, dirY: number) => {
      const s = g.current;
      if (s.terminado) return;
      s.d = Math.max(0, d);
      s.dirX = dirX;
      s.dirY = dirY;
      /* Curva de goma: cuanto más se tira, menos cede. */
      const mag = L_MAX * (1 - Math.exp(-(s.d / s.escala) / (L_MAX * 1.35)));
      s.ox = dirX * mag;
      s.oy = dirY * mag;
      const objetivo = Math.min(PUNTADAS, Math.floor((s.base + s.d) / s.paso));
      if (objetivo > s.saltadas) {
        for (let n = s.saltadas + 1; n <= objetivo; n++) saltar(n);
        s.saltadas = objetivo;
      }
      aplicar();
      if (s.saltadas >= PUNTADAS) completar();
    },
    [aplicar, saltar, completar],
  );

  /* ── Soltar: muelle de vuelta, las puntadas se quedan ──────────────────── */
  const soltar = useCallback(() => {
    const s = g.current;
    if (!s.activo || s.terminado) return;
    s.activo = false;
    s.teclado = false;
    s.d = 0;
    setAgarrado(false);
    cancelAnimationFrame(s.raf);
    if (reducido) {
      s.ox = s.oy = 0;
      aplicar();
      return;
    }
    s.vx = s.vy = 0;
    s.ultimo = performance.now();
    const muelle = (t: number) => {
      const dt = Math.min(0.032, (t - s.ultimo) / 1000);
      s.ultimo = t;
      /* Muelle algo subamortiguado: vuelve con un pequeño rebote, como un hilo. */
      const k = 210;
      const c = 15;
      s.vx += (-k * s.ox - c * s.vx) * dt;
      s.vy += (-k * s.oy - c * s.vy) * dt;
      s.ox += s.vx * dt;
      s.oy += s.vy * dt;
      aplicar();
      if (Math.abs(s.ox) + Math.abs(s.oy) + Math.abs(s.vx) + Math.abs(s.vy) > 0.05) {
        s.raf = requestAnimationFrame(muelle);
      } else {
        s.ox = s.oy = 0;
        aplicar();
      }
    };
    s.raf = requestAnimationFrame(muelle);
  }, [aplicar, reducido]);

  const empezar = useCallback(() => {
    const s = g.current;
    const el = escenaDe(lienzo.current);
    cancelAnimationFrame(s.raf);
    if (el) {
      s.escala = el.clientWidth / ESCENA.ancho;
      /* El recorrido por puntada escala con el escenario: ni eterno en una
         pantalla grande ni de un milímetro en un móvil pequeño. Ajustado tras
         probarlo en iPhone para que UN gesto corto del pulgar baste: ~24 px
         por puntada en un móvil (~120 px las cinco), 34 px como mucho. */
      s.paso = Math.min(34, Math.max(20, el.clientHeight * 0.065));
    }
    s.base = s.saltadas * s.paso;
    s.d = 0;
    s.activo = true;
    setAgarrado(true);
  }, []);

  /* ── Puntero (dedo y ratón) ────────────────────────────────────────────── */
  const alBajar = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (g.current.terminado || g.current.teclado) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    empezar();
    g.current.inicio = { x: e.clientX, y: e.clientY };
  };
  const alMover = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    if (!s.activo || s.teclado) return;
    const dx = e.clientX - s.inicio.x;
    const dy = Math.max(0, e.clientY - s.inicio.y);
    const d = Math.hypot(dx, dy);
    if (d < 0.5) return tirar(0, 0, 1);
    tirar(d, dx / d, dy / d);
  };
  const alSubir = () => {
    if (!g.current.teclado) soltar();
  };

  /* ── Teclado: mantener la barra espaciadora ────────────────────────────── */
  const alTecla = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.code !== "Space") return;
    e.preventDefault();
    const s = g.current;
    if (e.repeat || s.activo || s.terminado) return;
    empezar();
    s.teclado = true;
    s.ultimo = performance.now();
    const ritmo = s.paso / RITMO_TECLADO; // px por segundo
    const bucle = (t: number) => {
      if (!s.activo || !s.teclado) return;
      const dt = Math.min(0.05, (t - s.ultimo) / 1000);
      s.ultimo = t;
      tirar(s.d + ritmo * dt, 0, 1);
      if (!s.terminado) s.raf = requestAnimationFrame(bucle);
    };
    s.raf = requestAnimationFrame(bucle);
  };
  const alSoltarTecla = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.code !== "Space") return;
    e.preventDefault();
    if (g.current.teclado) {
      g.current.teclado = false;
      g.current.activo = true;
      soltar();
    }
  };
  const alPerderFoco = () => {
    if (g.current.teclado) {
      g.current.teclado = false;
      soltar();
    }
  };

  useEffect(() => {
    aplicar();
    const s = g.current;
    return () => cancelAnimationFrame(s.raf);
  }, [aplicar]);

  return (
    <>
      <svg
        ref={lienzo}
        viewBox={`0 0 ${ESCENA.ancho} ${ESCENA.alto}`}
        className="vao-hilo"
        data-suelto={suelto ? "true" : "false"}
        aria-hidden
      >
        <defs>
          <linearGradient id="vh-oro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#A8822F" />
            <stop offset="0.45" stopColor="#F8E3A6" />
            <stop offset="1" stopColor="#D6B25E" />
          </linearGradient>
          <radialGradient id="vh-destello">
            <stop offset="0" stopColor="#FFF8DF" stopOpacity="1" />
            <stop offset="0.35" stopColor="#F8E3A6" stopOpacity="0.8" />
            <stop offset="1" stopColor="#D6B25E" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="vh-cuenta" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#FFF4D2" />
            <stop offset="0.45" stopColor="#D6B25E" />
            <stop offset="1" stopColor="#7A5A1C" />
          </radialGradient>
        </defs>

        {/* Las dos vueltas, en cuatro tramos que van del borde al nudo: al
            soltarse se recogen hacia el nudo (stroke-dashoffset). */}
        <g className="vao-hilo__vueltas">
          {[
            `M-6 ${NUDO.y} H${NUDO.x}`,
            `M406 ${NUDO.y} H${NUDO.x}`,
            `M${NUDO.x} -6 V${NUDO.y}`,
            `M${NUDO.x} 286 V${NUDO.y}`,
          ].map((d) => (
            <g key={d}>
              <path d={d} pathLength={1} className="vao-hilo__sombra" />
              <path d={d} pathLength={1} className="vao-hilo__trazo" />
            </g>
          ))}
        </g>

        {PUNTADAS_XY.map((p, i) => {
          const vertical = p.x === NUDO.x;
          return (
            <g
              key={i}
              className="vao-puntada"
              data-saltada={i < saltadas ? "true" : "false"}
              transform={`translate(${p.x} ${p.y})`}
            >
              <circle className="vao-puntada__destello" r="22" fill="url(#vh-destello)" />
              <g className="vao-puntada__chispas">
                <line x1="0" y1="-8" x2="0" y2="-17" />
                <line x1="7" y1="5" x2="14" y2="11" />
                <line x1="-7" y1="5" x2="-14" y2="11" />
                <line x1="9" y1="-4" x2="17" y2="-7" />
              </g>
              <g className="vao-puntada__x" transform={vertical ? "rotate(90)" : undefined}>
                <line x1="-3.5" y1="-6" x2="3.5" y2="6" />
                <line x1="3.5" y1="-6" x2="-3.5" y2="6" />
              </g>
            </g>
          );
        })}

        <g className="vao-hilo__cabo">
          <path ref={cabo2} className="vao-hilo__sombra" />
          <path ref={cabo} className="vao-hilo__trazo vao-hilo__trazo--cabo" />
          <g ref={tirador} className="vao-hilo__tirador">
            <line x1="-2" y1="7" x2="-4" y2="19" />
            <line x1="0" y1="7" x2="0" y2="21" />
            <line x1="2" y1="7" x2="4" y2="19" />
            <circle r="8" fill="url(#vh-cuenta)" />
            <circle r="8" fill="none" stroke="#FFF4D2" strokeOpacity="0.4" strokeWidth="0.8" />
          </g>
        </g>
      </svg>

      {!suelto && (
        <>
          <button
            ref={boton}
            type="button"
            className="vao-hilo__agarre"
            data-agarrado={agarrado ? "true" : "false"}
            style={{ left: pctX(REPOSO.x), top: pctY(REPOSO.y) }}
            aria-labelledby={idIndicacion}
            aria-describedby={idAyuda}
            onPointerDown={alBajar}
            onPointerMove={alMover}
            onPointerUp={alSubir}
            onPointerCancel={alSubir}
            onLostPointerCapture={alSubir}
            onKeyDown={alTecla}
            onKeyUp={alSoltarTecla}
            onBlur={alPerderFoco}
            onContextMenu={(e) => e.preventDefault()}
          />
          <p
            id={idIndicacion}
            className="vao-hilo__indicacion"
            data-oculta={saltadas > 0 ? "true" : "false"}
            style={{ left: pctX(REPOSO.x), top: pctY(REPOSO.y + 44) }}
          >
            {SOBRE.indicacion}
          </p>
          <p id={idAyuda} className="sr-only">
            {SOBRE.hiloAyudaSr}
          </p>
        </>
      )}
      <p className="sr-only" role="status">
        {aviso}
      </p>
    </>
  );
}
