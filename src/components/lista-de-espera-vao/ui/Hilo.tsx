"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PUNTADAS } from "@/components/lista-de-espera-vao/config";
import { SOBRE } from "@/components/lista-de-espera-vao/content";
import { cargaIntensa } from "@/components/lista-de-espera-vao/ui/carga";
import { useVao } from "@/components/lista-de-espera-vao/ui/EstadoVao";
import { ESCENA, NUDO, PUNTADAS_XY, REPOSO, pctX, pctY } from "@/components/lista-de-espera-vao/ui/geometria";
import { useMovimientoReducido } from "@/components/lista-de-espera-vao/ui/hooks";

/*
  EL HILO DORADO — la interacción central.

  Dibujo: dos vueltas de hilo (horizontal y vertical) cruzan el sobre y se
  anudan bajo el lacre; de ahí cuelga un cabo con una cuenta y una borla.
  Cinco puntadas sujetan las vueltas al papel.

  ── EL GESTO ──
  · Se tira de la cuenta con el dedo o el ratón (Pointer Events + captura: el
    gesto sigue aunque el dedo se salga). Cuenta tirar hacia ABAJO o hacia un
    LADO; hacia arriba no.
  · RESISTENCIA: la cuenta se mueve menos que el dedo (curva de goma) y el hilo
    brilla más cuanto más se tensa.
  · Cada tramo hace saltar UNA puntada: destello dorado, el tramo de hilo que
    sujetaba se AFLOJA, el cabo da un pequeño tirón (se nota que algo cede), tic
    si hay sonido y vibración mínima en Android.
  · Si se suelta antes: vuelve con un muelle (con un leve latigazo del cabo),
    pero las puntadas saltadas no vuelven. Nunca se queda trabado.
  · Al saltar la quinta, las vueltas se recogen hacia el nudo y el cabo cae.

  ── TECLADO ──
  Con la cuenta enfocada, MANTENER la barra espaciadora tira a ritmo fijo; el
  mismo gesto, no un atajo. Solo se intercepta en este botón.

  ── RENDIMIENTO (pensado para Safari iOS) ──
  · Tres capas: las vueltas y puntadas (se pintan solo cuando salta una
    puntada), su brillo (otra capa a la que solo se le cambia la OPACIDAD, que
    compone la GPU) y el cabo, lo único que se redibuja al tirar.
  · Los eventos del dedo (hasta 120/s en iPhone) solo guardan la posición; se
    dibuja una vez por cuadro con requestAnimationFrame.
  · Nada de variables CSS ni filtros: la luz de debajo y el lacre se actualizan
    escribiendo transform/opacity directamente en esos elementos.
  · Mientras se tira, la lluvia de fondo baja su cadencia (carga.ts).
*/

type Props = { alSoltarse: () => void };

const L_MAX = 64; // desplazamiento visual máximo de la cuenta (unidades viewBox)
const RITMO_TECLADO = 0.55; // segundos por puntada con la barra espaciadora

/* Los cuatro tramos van del borde al nudo (así se recogen HACIA el nudo).
   Tensos son rectos; cuando su puntada salta, se aflojan en una leve comba. */
function tramos(saltadas: number) {
  const suelta = (i: number) => saltadas > i;
  const { x: nx, y: ny } = NUDO;
  return [
    suelta(0) ? `M-6 ${ny + 5} Q90 ${ny + 13} ${nx} ${ny}` : `M-6 ${ny} H${nx}`,
    suelta(4)
      ? `M406 ${ny + 6} Q300 ${ny + 16} ${nx} ${ny}`
      : suelta(1)
        ? `M406 ${ny + 5} Q336 ${ny + 11} 286 ${ny} L${nx} ${ny}`
        : `M406 ${ny} H${nx}`,
    suelta(2) ? `M${nx + 4} -6 Q${nx - 9} 70 ${nx} ${ny}` : `M${nx} -6 V${ny}`,
    suelta(3) ? `M${nx - 3} 286 Q${nx + 10} 220 ${nx} ${ny}` : `M${nx} 286 V${ny}`,
  ];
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
  const capaBrillo = useRef<SVGSVGElement>(null);
  const capaCabo = useRef<SVGSVGElement>(null);
  const cabo = useRef<SVGPathElement>(null);
  const caboSombra = useRef<SVGPathElement>(null);
  const tirador = useRef<SVGGElement>(null);
  const borla = useRef<SVGGElement>(null);

  /* Estado del gesto: refs, para no re-renderizar en cada cuadro. */
  const g = useRef({
    saltadas: 0,
    base: 0, // px ya "ganados" al empezar el gesto (puntadas saltadas × paso)
    d: 0, // px tirados en el gesto actual
    ox: 0, // desplazamiento visual de la cuenta (viewBox)
    oy: 0,
    vx: 0,
    vy: 0,
    px: 0, // posición del cuadro anterior (para el latigazo)
    py: 0,
    tiron: 0, // impulso extra cuando salta una puntada
    activo: false,
    teclado: false,
    inicio: { x: 0, y: 0 },
    dedo: { x: 0, y: 0 },
    pendiente: false,
    escala: 1, // px por unidad de viewBox
    paso: 24, // px por puntada (se recalcula al empezar cada gesto)
    raf: 0,
    ultimo: 0,
    terminado: false,
    luz: null as HTMLElement | null,
    lacre: null as HTMLElement | null,
    lacreBrillo: null as HTMLElement | null,
  });

  const enlazarEscena = useCallback(() => {
    const s = g.current;
    const escena = capaCabo.current?.closest<HTMLElement>(".vao-escena");
    if (!escena) return;
    s.luz = escena.querySelector<HTMLElement>(".vao-escena__luz");
    s.lacre = escena.querySelector<HTMLElement>(".vao-lacre__cuerpo");
    s.lacreBrillo = escena.querySelector<HTMLElement>(".vao-lacre__brillo");
    s.escala = escena.clientWidth / ESCENA.ancho;
    /* ~24 px por puntada en un móvil (~120 px las cinco), 34 px como mucho. */
    s.paso = Math.min(34, Math.max(20, escena.clientHeight * 0.065));
  }, []);

  /* ── Dibujar (una vez por cuadro como mucho) ─────────────────────────────── */
  const aplicar = useCallback(() => {
    const s = g.current;
    const ox = s.ox + s.tiron * (s.ox === 0 && s.oy === 0 ? 0 : s.ox / (Math.hypot(s.ox, s.oy) || 1));
    const oy = s.oy + s.tiron * (s.ox === 0 && s.oy === 0 ? 1 : s.oy / (Math.hypot(s.ox, s.oy) || 1));
    const hx = REPOSO.x + ox;
    const hy = REPOSO.y + oy;
    const tension = Math.min(1, Math.hypot(s.ox, s.oy) / L_MAX);

    /* Latigazo: el punto de control del cabo se queda atrás respecto del
       movimiento de la cuenta, como un hilo de verdad. */
    const lagX = Math.max(-14, Math.min(14, (s.px - hx) * 0.9));
    const lagY = Math.max(-14, Math.min(14, (s.py - hy) * 0.9));
    s.px = hx;
    s.py = hy;
    const cx = NUDO.x + (hx - NUDO.x) * 0.5 + (1 - tension) * 26 + lagX;
    const cy = NUDO.y + (hy - NUDO.y) * 0.5 + (1 - tension) * 18 + lagY;
    const d = `M${NUDO.x} ${NUDO.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`;
    cabo.current?.setAttribute("d", d);
    caboSombra.current?.setAttribute("d", d);
    tirador.current?.setAttribute("transform", `translate(${hx.toFixed(1)} ${hy.toFixed(1)})`);
    /* La borla cuelga en la dirección del cabo. */
    const ang = (Math.atan2(hy - cy, hx - cx) * 180) / Math.PI - 90;
    borla.current?.setAttribute("transform", `rotate(${ang.toFixed(1)})`);

    if (boton.current) {
      boton.current.style.transform = `translate(-50%, -50%) translate3d(${(ox * s.escala).toFixed(1)}px, ${(oy * s.escala).toFixed(1)}px, 0)`;
    }
    const brillo = Math.min(1, (s.saltadas + (s.activo ? Math.min(1, s.d / s.paso) : 0)) / PUNTADAS);
    if (capaBrillo.current) capaBrillo.current.style.opacity = (0.15 * brillo + 0.85 * tension).toFixed(3);
    /* La luz de debajo crece con el progreso y se intensifica pasada la mitad. */
    if (s.luz) s.luz.style.opacity = (0.1 + brillo * 0.45 + (brillo > 0.5 ? 0.18 : 0)).toFixed(3);
    if (s.lacre) s.lacre.style.transform = `translate3d(0, ${(tension * 3).toFixed(2)}px, 0)`;
    if (s.lacreBrillo) s.lacreBrillo.style.opacity = (0.2 + brillo * 0.8).toFixed(3);
  }, []);

  /* ── Puntadas ──────────────────────────────────────────────────────────── */
  const saltar = useCallback(
    (n: number) => {
      setSaltadas(n);
      setAviso(SOBRE.puntadaSr(n, PUNTADAS));
      sonar("puntada");
      g.current.tiron = 7; // el cabo cede un poco de golpe
      /* Vibración mínima (solo Android la admite), y solo tras un gesto real. */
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
    if (s.activo) cargaIntensa.salir();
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
      /* Curva de goma: cuanto más se tira, menos cede. */
      const mag = L_MAX * (1 - Math.exp(-(s.d / s.escala) / (L_MAX * 1.35)));
      s.ox = dirX * mag;
      s.oy = dirY * mag;
      s.tiron *= 0.82; // el tirón de la puntada se disipa en unos cuadros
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
    s.tiron = 0;
    cargaIntensa.salir();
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
    cancelAnimationFrame(s.raf);
    enlazarEscena();
    s.base = s.saltadas * s.paso;
    s.d = 0;
    s.activo = true;
    cargaIntensa.entrar();
    setAgarrado(true);
  }, [enlazarEscena]);

  /* ── Puntero (dedo y ratón) ────────────────────────────────────────────── */
  const pintarDedo = useCallback(() => {
    const s = g.current;
    s.pendiente = false;
    if (!s.activo || s.teclado) return;
    const dx = s.dedo.x - s.inicio.x;
    const dy = Math.max(0, s.dedo.y - s.inicio.y);
    const d = Math.hypot(dx, dy);
    if (d < 0.5) tirar(0, 0, 1);
    else tirar(d, dx / d, dy / d);
  }, [tirar]);

  const alBajar = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    /* Un segundo dedo mientras ya se tira no inicia otro gesto. */
    if (s.terminado || s.teclado || s.activo) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    empezar();
    s.inicio = { x: e.clientX, y: e.clientY };
    s.dedo = { x: e.clientX, y: e.clientY };
  };
  const alMover = (e: React.PointerEvent<HTMLButtonElement>) => {
    const s = g.current;
    if (!s.activo || s.teclado) return;
    s.dedo = { x: e.clientX, y: e.clientY };
    if (!s.pendiente) {
      s.pendiente = true;
      s.raf = requestAnimationFrame(pintarDedo);
    }
  };
  const alSubir = () => {
    const s = g.current;
    if (s.teclado) return;
    if (s.pendiente) {
      cancelAnimationFrame(s.raf);
      s.pendiente = false;
      pintarDedo(); // el último tramo del gesto también cuenta
    }
    soltar();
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
    enlazarEscena();
    aplicar();
    const s = g.current;
    return () => {
      cancelAnimationFrame(s.raf);
      if (s.activo) cargaIntensa.salir();
    };
  }, [aplicar, enlazarEscena]);

  const d = tramos(saltadas);
  const caja = `0 0 ${ESCENA.ancho} ${ESCENA.alto}`;

  return (
    <>
      {/* Capa 1: vueltas y puntadas (solo se repinta cuando salta una). */}
      <svg viewBox={caja} className="vao-hilo vao-hilo--base" data-suelto={suelto ? "true" : "false"} aria-hidden>
        <defs>
          <linearGradient id="vh-oro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#A8822F" />
            <stop offset="0.45" stopColor="#F8E3A6" />
            <stop offset="1" stopColor="#D6B25E" />
          </linearGradient>
          <radialGradient id="vh-cuenta" cx="0.35" cy="0.3" r="0.75">
            <stop offset="0" stopColor="#FFF4D2" />
            <stop offset="0.45" stopColor="#D6B25E" />
            <stop offset="1" stopColor="#7A5A1C" />
          </radialGradient>
        </defs>
        <g className="vao-hilo__vueltas">
          {d.map((tramo, i) => (
            <g key={i}>
              <path d={tramo} pathLength={1} className="vao-hilo__sombra" />
              <path d={tramo} pathLength={1} className="vao-hilo__trazo" />
            </g>
          ))}
        </g>
        {PUNTADAS_XY.map((p, i) => (
          <g
            key={i}
            className="vao-puntada"
            data-saltada={i < saltadas ? "true" : "false"}
            transform={`translate(${p.x} ${p.y})${p.x === NUDO.x ? " rotate(90)" : ""}`}
          >
            <line x1="-3.5" y1="-6" x2="3.5" y2="6" />
            <line x1="3.5" y1="-6" x2="-3.5" y2="6" />
          </g>
        ))}
      </svg>

      {/* Capa 2: brillo de tensión de las vueltas. Solo cambia su opacidad. */}
      <svg
        ref={capaBrillo}
        viewBox={caja}
        className="vao-hilo vao-hilo--brillo"
        data-suelto={suelto ? "true" : "false"}
        aria-hidden
      >
        {d.map((tramo, i) => (
          <g key={i}>
            <path d={tramo} className="vao-hilo__halo vao-hilo__halo--ancho" />
            <path d={tramo} className="vao-hilo__halo" />
          </g>
        ))}
      </svg>

      {/* Capa 3: el cabo y la cuenta, lo único que se redibuja al tirar. */}
      <svg ref={capaCabo} viewBox={caja} className="vao-hilo vao-hilo--cabo" data-suelto={suelto ? "true" : "false"} aria-hidden>
        <path ref={caboSombra} className="vao-hilo__sombra" />
        <path ref={cabo} className="vao-hilo__trazo vao-hilo__trazo--cabo" />
        <g ref={tirador}>
          <g ref={borla} className="vao-hilo__borla">
            <line x1="-2" y1="7" x2="-4" y2="19" />
            <line x1="0" y1="7" x2="0" y2="21" />
            <line x1="2" y1="7" x2="4" y2="19" />
          </g>
          <circle r="8" fill="url(#vh-cuenta)" />
          <circle r="8" fill="none" stroke="#FFF4D2" strokeOpacity="0.4" strokeWidth="0.8" />
        </g>
      </svg>

      {/* Destellos de las puntadas: capas HTML que la GPU anima sola. */}
      {PUNTADAS_XY.slice(0, saltadas).map((p, i) => (
        <span key={i} className="vao-destello" style={{ left: pctX(p.x), top: pctY(p.y) }} aria-hidden />
      ))}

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
