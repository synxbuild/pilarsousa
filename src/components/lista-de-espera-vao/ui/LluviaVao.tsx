"use client";

import { useEffect, useRef } from "react";
import { ambiente, cargaIntensa } from "@/components/lista-de-espera-vao/ui/carga";

/*
  Lluvia de código de fondo.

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
  · Unos pocos caracteres dorados apagados caen sueltos, como "alguna columna
    dorada" del brief.
  · Hasta el 10/12/2026 caía además una pista dorada (1 · 3 · - · 0 · 3) para
    la clave del sobre. Pilar quitó la clave y la fecha, y la pista con ellas.

  ── RENDIMIENTO ──
  24 fps, devicePixelRatio limitado a 2, una sola capa, parada con la pestaña
  oculta. Con prefers-reduced-motion se dibuja UN cuadro quieto.

  Decorativo (aria-hidden).
*/

const KATAKANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
const GLIFOS = (KATAKANA + "0123456789").split("");

const VERDE = "150, 230, 150"; // #96E696
const ORO_SUELTO = "168, 130, 47"; // #A8822F
const ORO_LLUVIA = [248, 227, 166]; // #F8E3A6: a donde vira la lluvia en la ceremonia
const VERDE_RGB = [150, 230, 150];

const FPS = 24;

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

    /* 0 = verde, 1 = dorado. Sigue a ambiente.oro con una inercia de ~1 s. */
    let tono = 0;
    const cuadro = () => {
      tono += (ambiente.oro - tono) * 0.09;
      if (Math.abs(ambiente.oro - tono) < 0.01) tono = ambiente.oro;
      const verde =
        tono === 0
          ? VERDE
          : VERDE_RGB.map((v, k) => Math.round(v + (ORO_LLUVIA[k] - v) * tono)).join(", ");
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
        /* En el centro, la mayoría de los pasos no pinta: la columna avanza
           igual, pero deja un rastro mucho más ralo. */
        if (y >= 0 && Math.random() < 0.3 + 0.7 * peso) {
          const cabeza = Math.random() > 0.9;
          const alfa = Math.min(1, ((cabeza ? 0.22 : 0.08) + (cabeza ? 0.62 : 0.5) * peso) * (1 + 0.6 * tono));
          if (Math.random() < 0.0035 * peso) {
            ctx.fillStyle = `rgba(${ORO_SUELTO}, ${0.55 * peso})`;
          } else {
            ctx.fillStyle = `rgba(${verde}, ${alfa})`;
          }
          ctx.fillText(azar(GLIFOS), i * celda + celda / 2, y * celda);
        }
        /* Al salir por abajo, la columna renace arriba al cabo de unos cuadros.
           (Antes, la línea siguiente pisaba este reinicio: cada columna caía UNA
           vez y la lluvia se apagaba a los pocos segundos de cargar la página.) */
        if (y * celda > H && Math.random() > 0.975 - 0.02 * (1 - peso)) {
          gotas[i] = -Math.floor(Math.random() * 8);
        } else {
          gotas[i] = y + 1;
        }
      }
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
      if (t - ultimo < (cargaIntensa.activa ? 125 : ambiente.lento ? 83 : 1000 / FPS)) return;
      ultimo = t;
      cuadro();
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
