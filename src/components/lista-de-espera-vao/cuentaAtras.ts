"use client";

import { useEffect, useState } from "react";
import { FECHA_EVENTO, ZONA_HORARIA } from "@/components/lista-de-espera-vao/config";

/*
  El instante del 13·03 y el tiempo que falta.

  FECHA_EVENTO está en hora de Madrid. En vez de fijar el desfase (+01:00), se
  le pregunta a Intl qué hora marca Madrid en ese instante: si la fecha cae en
  horario de verano o cambia el año, sigue funcionando. Es el mismo cálculo de
  neurometafisica-v1/horario.ts, copiado aquí.

  useCuentaAtras es seguro para la hidratación (patrón de useCountdown de
  bootcamp-v2): devuelve null en el servidor y en el primer render, así el HTML
  nunca discrepa del navegador por Date.now().
*/

function desfaseZona(fechaUtc: Date, zona: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(fechaUtc);
  const valor = (t: string) => Number(partes.find((p) => p.type === t)?.value);
  const comoUtc = Date.UTC(
    valor("year"),
    valor("month") - 1,
    valor("day"),
    valor("hour") === 24 ? 0 : valor("hour"),
    valor("minute"),
    valor("second"),
  );
  return comoUtc - fechaUtc.getTime();
}

export function instanteEvento(): number {
  const { year, month, day, hour, minute } = FECHA_EVENTO;
  const ingenuo = Date.UTC(year, month - 1, day, hour, minute, 0);
  return ingenuo - desfaseZona(new Date(ingenuo), ZONA_HORARIA);
}

export type Restante = { dias: number; horas: number; minutos: number; segundos: number; cero: boolean };

function calcular(objetivo: number): Restante {
  const ms = objetivo - Date.now();
  /* Al llegar a cero: pendiente de decidir. Se queda en 00 (config.ts). */
  if (ms <= 0) return { dias: 0, horas: 0, minutos: 0, segundos: 0, cero: true };
  const s = Math.floor(ms / 1000);
  return {
    dias: Math.floor(s / 86400),
    horas: Math.floor((s % 86400) / 3600),
    minutos: Math.floor((s % 3600) / 60),
    segundos: s % 60,
    cero: false,
  };
}

export function useCuentaAtras(): Restante | null {
  const [restante, setRestante] = useState<Restante | null>(null);
  useEffect(() => {
    const objetivo = instanteEvento();
    const tic = () => setRestante(calcular(objetivo));
    const primero = window.setTimeout(tic, 0);
    /* Se alinea con el cambio de segundo del reloj, para que no salte dos de
       golpe ni se quede un segundo de más. */
    let id = 0;
    const alinear = window.setTimeout(() => {
      tic();
      id = window.setInterval(tic, 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      window.clearTimeout(primero);
      window.clearTimeout(alinear);
      window.clearInterval(id);
    };
  }, []);
  return restante;
}
