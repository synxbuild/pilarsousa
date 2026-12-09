"use client";

import { useEffect, useRef } from "react";
import { cargaIntensa } from "@/components/lista-de-espera-vao/ui/carga";

/*
  Lluvia de código de fondo, con la pista dorada de la clave.

  ── DE DÓNDE SALE ──
  Es la técnica de MatrixRain (bootcamp-v2) y LluviaCodigo (lista-de-espera):
  canvas a baja cadencia, el rastro se borra con `destination-out` en vez de
  pintar un velo oscuro, y se para cuando no se ve. Copiada y adaptada aquí,
  no importada (las landings no comparten componentes).

  ── LO NUEVO ──
  · Katakana y números en el verde de lluvia (#96E696).
  · DENSIDAD POR BORDES: cada columna tiene un peso según su distancia al
    centro. En los bordes cae casi toda la lluvia, con más opacidad; en el
    centro, donde se lee, casi no cae nada. El brief: "nunca compite con el
    texto".
  · LA PISTA: cada 7–9 s, por una columna de los bordes (alternando izquierda y
    derecha) caen EN ORDEN cinco caracteres dorados: 1 · 3 · - · 0 · 3. No es
    aleatorio: siempre la misma secuencia, despacio y quieta unos segundos, para
    que quien mire con atención pueda reconstruirla. Mientras dura, esa columna
    no pinta verde encima. Unos pocos caracteres dorados apagados caen sueltos
    como "alguna columna dorada" del brief; son más oscuros que la pista para
    no confundirla.

  ── RENDIMIENTO ──
  24 fps, devicePixelRatio limitado a 2, una sola capa, parada con la pestaña
  oculta. Con prefers-reduced-motion se dibuja UN cuadro quieto, con la pista
  fija en el borde izquierdo: sigue siendo descubrible sin movimiento.

  Decorativo (aria-hidden): la pista equivalente para quien no ve el canvas es
  la propia fecha "13 · 03" de la cuenta atrás.
*/

const KATAKANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
const GLIFOS = (KATAKANA + "0123456789").split("");
const PISTA = ["1", "3", "-", "0", "3"] as const;

const VERDE = "150, 230, 150"; // #96E696
const ORO_PISTA = "#F8E3A6";
const ORO_SUELTO = "168, 130, 47"; // #A8822F

const FPS = 24;
const VIDA_PISTA_MS = 3400;
const FUNDIDO_PISTA_MS = 1400;

type Dorado = { x: number; y: number; ch: string; t0: number; pista: boolean };

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const azar = <T,>(lista: readonly T[]) => lista[Math.floor(Math.random() * lista.length)];

export function LluviaVao() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mono =
      getComputedStyle(canvas).getPropertyValue("--vao-fuente-mono").trim() || "monospace";

    let W = 0;
    let H = 0;
    let celda = 16;
    let columnas = 0;
    let filas = 0;
    let gotas: number[] = [];
    let pesos: number[] = [];
    let dorados: Dorado[] = [];
    let columnaReservada = -1;
    let reservadaHasta = 0;
    let lado = 0;
    let pista: { col: number; fila: number; i: number; tick: number } | null = null;
    let proximaPista = performance.now() + 2600;

    const medir = () => {
      /* Resolución: 1,5× en móvil (en un iPhone a 3× el lienzo pesaría 4 veces
         más sin que se note: es una textura de fondo), 2× en escritorio. */
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2);
      /* Se mide el propio canvas (100lvh por CSS), no innerHeight: el alto
         "grande" del viewport no cambia cuando la barra de direcciones del
         móvil aparece o se esconde, así que los glifos no se estiran. */
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      celda = W < 640 ? 15 : 17;
      const nuevas = Math.ceil(W / celda);
      filas = Math.ceil(H / celda);
      gotas = Array.from({ length: nuevas }, (_, i) =>
        gotas[i] ?? -Math.floor(((i * 53) % 97) * 0.4),
      );
      columnas = nuevas;
      /* Peso 0 en el centro, 1 en los bordes. En móvil la franja tranquila es
         más estrecha en proporción: la pantalla ya es estrecha de por sí. */
      const umbral = W < 640 ? 0.42 : 0.34;
      pesos = Array.from({ length: columnas }, (_, i) => {
        const d = Math.abs((i + 0.5) / columnas - 0.5) * 2;
        return suave(umbral, 0.97, d);
      });
    };

    const fuente = (px: number, peso = 400) => `${peso} ${px}px ${mono}`;

    const columnaDeBorde = () => {
      /* La pista cae por la franja exterior, lejos del texto. */
      const banda = Math.max(2, Math.floor(columnas * 0.12));
      lado = 1 - lado;
      return lado === 0
        ? 1 + Math.floor(Math.random() * (banda - 1))
        : columnas - 2 - Math.floor(Math.random() * (banda - 1));
    };

    const dibujarDorados = (ahora: number) => {
      dorados = dorados.filter((d) => ahora - d.t0 < VIDA_PISTA_MS + FUNDIDO_PISTA_MS);
      for (const d of dorados) {
        const edad = ahora - d.t0;
        const alfa = edad < VIDA_PISTA_MS ? 1 : 1 - (edad - VIDA_PISTA_MS) / FUNDIDO_PISTA_MS;
        if (d.pista) {
          /* Halo SIN shadowBlur (que en canvas es carísimo, y más en móvil):
             el mismo glifo más grande y translúcido detrás, y el nítido encima. */
          const a = Math.max(0, alfa);
          ctx.globalAlpha = a * 0.28;
          ctx.fillStyle = "#D6B25E";
          ctx.font = fuente(Math.round(celda * 1.5), 700);
          ctx.fillText(d.ch, d.x, d.y - celda * 0.2);
          ctx.globalAlpha = a;
          ctx.fillStyle = ORO_PISTA;
          ctx.font = fuente(Math.round(celda * 1.12), 700);
          ctx.fillText(d.ch, d.x, d.y);
          ctx.globalAlpha = 1;
        }
      }
    };

    const cuadro = (ahora: number) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.11)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = fuente(celda);

      for (let i = 0; i < columnas; i++) {
        const peso = pesos[i];
        const y = gotas[i];
        const reservada = i === columnaReservada && ahora < reservadaHasta;
        /* En el centro, la mayoría de los pasos no pinta: la columna avanza
           igual, pero deja un rastro mucho más ralo. */
        if (!reservada && y >= 0 && Math.random() < 0.3 + 0.7 * peso) {
          const cabeza = Math.random() > 0.9;
          const alfa = (cabeza ? 0.22 : 0.08) + (cabeza ? 0.62 : 0.5) * peso;
          if (Math.random() < 0.0035 * peso) {
            ctx.fillStyle = `rgba(${ORO_SUELTO}, ${0.55 * peso})`;
          } else {
            ctx.fillStyle = `rgba(${VERDE}, ${alfa})`;
          }
          ctx.fillText(azar(GLIFOS), i * celda + celda / 2, y * celda);
        }
        if (y * celda > H && Math.random() > 0.975 - 0.02 * (1 - peso)) {
          gotas[i] = -Math.floor(Math.random() * 8);
        }
        gotas[i] = y + 1;
      }

      /* La pista: un carácter cada dos pasos, en orden, en la misma columna. */
      if (!pista && ahora >= proximaPista && columnas > 6) {
        const col = columnaDeBorde();
        pista = { col, fila: 2 + Math.floor(Math.random() * Math.max(1, filas * 0.35)), i: 0, tick: 0 };
        columnaReservada = col;
        reservadaHasta = ahora + 60_000;
      }
      if (pista && pista.tick++ % 3 === 0) {
        const { col, fila, i } = pista;
        dorados.push({
          x: col * celda + celda / 2,
          y: (fila + i * 1.25) * celda,
          ch: PISTA[i],
          t0: ahora,
          pista: true,
        });
        pista.i++;
        if (pista.i >= PISTA.length) {
          reservadaHasta = ahora + VIDA_PISTA_MS + FUNDIDO_PISTA_MS;
          pista = null;
          proximaPista = ahora + 7000 + Math.random() * 2000;
        }
      }
      dibujarDorados(ahora);
    };

    const cuadroQuieto = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = fuente(celda);
      for (let i = 0; i < columnas; i++) {
        const peso = pesos[i];
        for (let f = 0; f < filas; f++) {
          if (Math.random() < 0.12 + 0.5 * peso) {
            ctx.fillStyle = `rgba(${VERDE}, ${0.04 + 0.3 * peso * Math.random()})`;
            ctx.fillText(azar(GLIFOS), i * celda + celda / 2, f * celda);
          }
        }
      }
      const col = Math.max(1, Math.floor(columnas * 0.08));
      const x = col * celda + celda / 2;
      ctx.clearRect(col * celda, 0, celda, H);
      const ahora = performance.now();
      dorados = PISTA.map((ch, i) => ({ x, y: (4 + i * 1.25) * celda, ch, t0: ahora, pista: true }));
      dibujarDorados(ahora);
    };

    medir();

    if (reducido) {
      cuadroQuieto();
      let espera = 0;
      const alCambiar = () => {
        clearTimeout(espera);
        espera = window.setTimeout(() => {
          medir();
          cuadroQuieto();
        }, 150);
      };
      window.addEventListener("resize", alCambiar);
      return () => {
        clearTimeout(espera);
        window.removeEventListener("resize", alCambiar);
      };
    }

    let raf = 0;
    let ultimo = 0;
    let corriendo = false;
    const bucle = (t: number) => {
      if (!corriendo) return;
      raf = requestAnimationFrame(bucle);
      /* Mientras se tira del hilo o se abre el sobre, la lluvia baja a ~8 fps:
         sigue viva, pero deja la CPU/GPU para lo que se está mirando. */
      if (t - ultimo < (cargaIntensa.activa ? 125 : 1000 / FPS)) return;
      ultimo = t;
      cuadro(t);
    };
    const arrancar = () => {
      if (corriendo) return;
      corriendo = true;
      raf = requestAnimationFrame(bucle);
    };
    const parar = () => {
      corriendo = false;
      cancelAnimationFrame(raf);
    };
    const alVisibilidad = () => (document.hidden ? parar() : arrancar());

    /* Sólo se recalcula si el canvas cambió de verdad (giro del móvil, ventana
       redimensionada): `resize` también salta con la barra de direcciones. */
    let espera = 0;
    const alCambiar = () => {
      clearTimeout(espera);
      espera = window.setTimeout(() => {
        if (canvas.clientWidth !== W || canvas.clientHeight !== H) medir();
      }, 150);
    };

    /* No arranca hasta que el navegador queda libre tras la carga: la lluvia es
       atmósfera y no debe competir con la hidratación ni con el primer pintado
       del logo. requestIdleCallback no existe en Safari: allí, un retraso fijo. */
    const conIdle = typeof window.requestIdleCallback === "function";
    const inicio = conIdle
      ? window.requestIdleCallback(() => !document.hidden && arrancar(), { timeout: 1500 })
      : window.setTimeout(() => !document.hidden && arrancar(), 700);
    document.addEventListener("visibilitychange", alVisibilidad);
    window.addEventListener("resize", alCambiar);
    return () => {
      parar();
      if (conIdle) window.cancelIdleCallback(inicio);
      else clearTimeout(inicio);
      clearTimeout(espera);
      document.removeEventListener("visibilitychange", alVisibilidad);
      window.removeEventListener("resize", alCambiar);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="vao-lluvia pointer-events-none fixed inset-0 h-lvh w-full"
    />
  );
}
