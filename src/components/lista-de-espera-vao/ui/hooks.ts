"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ── prefers-reduced-motion ──────────────────────────────────────────────────
   Con useSyncExternalStore: en el servidor y en la hidratación vale false (no
   hay diferencias entre el HTML y el primer render) y después sigue la
   preferencia real, también si cambia con la página abierta. */
const CONSULTA = "(prefers-reduced-motion: reduce)";

function suscribir(aviso: () => void) {
  const mq = window.matchMedia(CONSULTA);
  mq.addEventListener("change", aviso);
  return () => mq.removeEventListener("change", aviso);
}

export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  );
}

/* ── Entrada al aparecer en pantalla ─────────────────────────────────────────
   Marca el elemento con data-visto="true" la primera vez que entra (una sola
   vez: al volver hacia arriba no se repite, como en EntradaScroll de
   /lista-de-espera). El CSS decide CÓMO entra cada pieza; este hook solo dice
   CUÁNDO. */
export function useAparece<T extends Element>(margen = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: margen },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margen]);

  return [ref, visto] as const;
}

/* ── Escritura de consola ────────────────────────────────────────────────────
   Escribe `texto` letra a letra cuando `activo` pasa a true. El carácter que
   está entrando se "descifra" un instante (un glifo al azar antes del real):
   la misma idea de DecryptedText (/volver-al-origen), reducida a la cabeza de
   la escritura para que el texto siga leyéndose mientras aparece.

   Con movimiento reducido devuelve el texto entero desde el principio. */
const RUIDO = "アカサタナハマヤラワ0123456789#%&";

export function useEscritura(texto: string, activo: boolean, msPorLetra = 42) {
  const reducido = useMovimientoReducido();
  const [n, setN] = useState(0);
  const [ruido, setRuido] = useState("");

  useEffect(() => {
    if (!activo || reducido) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setN(i);
      setRuido(i < texto.length ? RUIDO[Math.floor(Math.random() * RUIDO.length)] : "");
      if (i >= texto.length) window.clearInterval(id);
    }, msPorLetra);
    return () => window.clearInterval(id);
  }, [activo, reducido, texto, msPorLetra]);

  if (reducido) return { escrito: activo ? texto : "", cabeza: "", terminado: activo };
  return {
    escrito: texto.slice(0, n),
    cabeza: ruido,
    terminado: activo && n >= texto.length,
  };
}
